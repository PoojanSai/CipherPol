import type {
  AnalyzeRequestPayload,
  ExifExtractedDetails,
  GeolocationFindings,
  GroundedSource,
  HistoricalImageFindings,
  UrlAnalysisFindings,
  VerificationReport,
} from '../../src/types/verification.ts';
import { deduplicateSources, extractDomain, isValidHttpUrl } from '../../src/utils/verification.ts';
import { validateBase64Image } from './imageService.ts';
import { investigateExternalUrl, validateExternalUrlSyntax } from './urlService.ts';
import {
  runCrossVerificationAndVerdictAgent,
  runGeolocationAgent,
  runHistoricalImageAgent,
  runNlpClaimExtractionAgent,
  runVisualIntelligenceAgent,
  runWebResearchAgent,
} from './geminiService.ts';
import { buildStructuredReport, determineInputCombination } from './verdictService.ts';
import { completeJob, failJob, getJob, setAgentStatus } from './jobStore.ts';

const GEMINI_NATIVE_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export class PipelineValidationError extends Error {
  statusCode: number;
  urlFindings?: UrlAnalysisFindings;
  constructor(message: string, statusCode = 400, urlFindings?: UrlAnalysisFindings) {
    super(message);
    this.statusCode = statusCode;
    this.urlFindings = urlFindings;
  }
}

export function prevalidatePayload(payload: AnalyzeRequestPayload): {
  textInput: string;
  urlInput: string;
  mediaBase64: string;
  modelImageBase64: string;
  hasImage: boolean;
  hasText: boolean;
  hasUrl: boolean;
} {
  const textInput = typeof payload.text === 'string' ? payload.text.trim() : '';
  const urlInput = typeof payload.url === 'string' ? payload.url.trim() : '';
  const mediaBase64 = typeof payload.mediaBase64 === 'string' ? payload.mediaBase64.trim() : '';
  const modelImageBase64 =
    typeof payload.modelImageBase64 === 'string' ? payload.modelImageBase64.trim() : '';

  const hasImage = mediaBase64.length > 0;
  const hasText = textInput.length > 0;
  const hasUrl = urlInput.length > 0;

  if (!hasImage && !hasText && !hasUrl) {
    throw new PipelineValidationError(
      'Submit at least one input: upload an image, enter a caption/claim, or provide a URL.',
      400
    );
  }

  if (hasText && textInput.length > 6000) {
    throw new PipelineValidationError('Submitted text or caption must be 6,000 characters or fewer.', 400);
  }

  if (!hasImage && !hasUrl && hasText && textInput.length < 8) {
    throw new PipelineValidationError(
      'Please enter at least 8 characters of text or a factual claim to verify.',
      400
    );
  }

  if (hasUrl) {
    const syntaxCheck = validateExternalUrlSyntax(urlInput);
    if (!syntaxCheck.ok) {
      throw new PipelineValidationError(
        syntaxCheck.reason || 'Please submit a valid public http:// or https:// URL.',
        400
      );
    }
  }

  return { textInput, urlInput, mediaBase64, modelImageBase64, hasImage, hasText, hasUrl };
}

function mapProviderError(error: unknown): { status: number; message: string } {
  if (error instanceof PipelineValidationError) {
    return { status: error.statusCode, message: error.message };
  }
  const rawMsg = error instanceof Error ? error.message : 'Unexpected server error during verification.';
  if (rawMsg.includes('GEMINI_API_KEY')) {
    return { status: 503, message: 'Verification AI service is not configured on the server.' };
  }
  if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'The verification AI quota is temporarily exhausted on the active API key. Please try again shortly or switch to a billing-enabled GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMsg.includes('403') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID')) {
    return {
      status: 502,
      message: 'The configured Gemini API key was rejected by the provider. Please check Settings > Secrets.',
    };
  }
  return { status: 500, message: rawMsg };
}

function toStringArray(val: unknown, max = 8): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((v) => String(v ?? '').trim())
    .filter(Boolean)
    .slice(0, max);
}

/**
 * Executes the real 4-Stage, 10-Agent verification pipeline, emitting honest live SSE transitions
 * as each agent actually starts, completes, skips, or fails.
 */
export async function runTenAgentPipeline(
  reportId: string,
  payload: AnalyzeRequestPayload
): Promise<VerificationReport> {
  const startedAt = Date.now();

  try {
    // =========================================================================
    // STAGE 1: Image and Metadata Forensics
    // =========================================================================

    // Agent 1: Input and Content Extraction Agent
    setAgentStatus(reportId, 'input_extraction', 'processing', 'Validating inputs and extracting webpage content');
    const { textInput, urlInput, mediaBase64, modelImageBase64, hasImage, hasText, hasUrl } =
      prevalidatePayload(payload);

    let urlFindings: UrlAnalysisFindings = {
      skipped: true,
      skipReason: 'No webpage URL was provided; URL retrieval was skipped.',
      accessible: false,
    };
    let urlExtractedText = '';

    if (hasUrl) {
      const fetched = await investigateExternalUrl(urlInput);
      urlFindings = fetched.findings;
      urlExtractedText = fetched.extractedText;

      if (!urlFindings.accessible && urlFindings.accessError?.includes('Blocked URL')) {
        throw new PipelineValidationError(urlFindings.accessError, 400, urlFindings);
      }
      if (!hasImage && !hasText && !urlFindings.accessible) {
        const msg =
          urlFindings.accessError ||
          'The submitted webpage could not be accessed. Please check the URL or paste the claim text directly.';
        throw new PipelineValidationError(msg, 422, urlFindings);
      }
    }

    const combo = determineInputCombination({ hasImage, hasText, hasUrl });
    setAgentStatus(
      reportId,
      'input_extraction',
      'completed',
      `Validated ${combo.label}${hasUrl ? (urlFindings.accessible ? ' · Public webpage extracted' : ' · Webpage inaccessible') : ''}`
    );

    // Agent 2: Image Forensics Agent
    let verifiedImage:
      | {
          base64Data: string;
          mimeType: string;
          detectedFormat: string;
          sha256: string;
          perceptualFingerprint: string;
          hasExif: boolean;
          hasXmp: boolean;
          hasC2pa: boolean;
          softwareHints: string[];
          exifDetails: ExifExtractedDetails;
          summaryTitle: string;
          summaryDetail: string;
        }
      | undefined;

    if (hasImage) {
      setAgentStatus(
        reportId,
        'image_forensics',
        'processing',
        'Checking file signatures, SHA-256 hash, EXIF, and C2PA headers'
      );
      const check = validateBase64Image(mediaBase64);
      if (!check.valid || !check.detectedFormat || !check.canonicalMimeType || !check.metadata) {
        throw new PipelineValidationError(
          check.error || 'Uploaded image failed integrity validation.',
          400
        );
      }

      let aiBase64 = mediaBase64.includes(',') ? mediaBase64.split(',')[1] : mediaBase64;
      let aiMime = check.canonicalMimeType;
      if (!GEMINI_NATIVE_IMAGE_MIMES.has(check.canonicalMimeType)) {
        if (modelImageBase64) {
          const converted = validateBase64Image(modelImageBase64);
          if (
            converted.valid &&
            converted.canonicalMimeType &&
            GEMINI_NATIVE_IMAGE_MIMES.has(converted.canonicalMimeType)
          ) {
            aiBase64 = modelImageBase64.includes(',') ? modelImageBase64.split(',')[1] : modelImageBase64;
            aiMime = converted.canonicalMimeType;
          }
        } else {
          throw new PipelineValidationError(
            `${check.detectedFormat} image was validated, but could not be decoded for visual inspection. Please try re-saving as PNG or JPEG.`,
            400
          );
        }
      }

      verifiedImage = {
        base64Data: aiBase64,
        mimeType: aiMime,
        detectedFormat: check.detectedFormat,
        sha256: check.sha256 || '',
        perceptualFingerprint: check.perceptualFingerprint || '',
        ...check.metadata,
      };

      setAgentStatus(
        reportId,
        'image_forensics',
        'completed',
        `${verifiedImage.detectedFormat} verified · SHA-256 ${verifiedImage.sha256.slice(0, 10)}… · ${
          verifiedImage.hasC2pa ? 'C2PA found' : verifiedImage.hasExif ? 'EXIF found' : 'No EXIF/C2PA'
        }`
      );
    } else {
      setAgentStatus(reportId, 'image_forensics', 'skipped', 'Skipped — no image uploaded');
    }

    // =========================================================================
    // STAGE 2: Visual and Textual Intelligence (Agents 3 & 4 in parallel!)
    // =========================================================================
    let visualParsed: Record<string, unknown> = {};
    let nlpParsed: Record<string, unknown> = {};

    const stage2Tasks: Promise<void>[] = [];

    if (verifiedImage) {
      setAgentStatus(
        reportId,
        'visual_intelligence',
        'processing',
        'Inspecting scenes, objects, OCR text, landmarks, and visual anomalies'
      );
      stage2Tasks.push(
        runVisualIntelligenceAgent({
          base64Data: verifiedImage.base64Data,
          mimeType: verifiedImage.mimeType,
          fileName: payload.fileName,
          dimensions: payload.dimensions,
          detectedFormat: verifiedImage.detectedFormat,
          metadataSummary: `${verifiedImage.summaryTitle} — ${verifiedImage.summaryDetail}`,
        }).then((res) => {
          visualParsed = res.parsed;
          const objs = toStringArray(visualParsed.objectsAndScenes).length;
          const ocr = toStringArray(visualParsed.extractedOcrText).length;
          setAgentStatus(
            reportId,
            'visual_intelligence',
            'completed',
            `Identified ${objs} scene element${objs === 1 ? '' : 's'}${ocr > 0 ? ` and ${ocr} OCR text cue${ocr === 1 ? '' : 's'}` : ''}`
          );
        })
      );
    } else {
      setAgentStatus(reportId, 'visual_intelligence', 'skipped', 'Skipped — no image uploaded');
    }

    const hasAnalyzableText = hasText || (hasUrl && urlFindings.accessible && urlExtractedText.length > 0);
    if (hasAnalyzableText) {
      setAgentStatus(
        reportId,
        'nlp_claim_extraction',
        'processing',
        'Extracting factual claims, named entities, dates, and framing cues'
      );
      stage2Tasks.push(
        runNlpClaimExtractionAgent({
          captionText: hasText ? textInput : undefined,
          urlFindings: hasUrl ? urlFindings : undefined,
          urlExtractedText: hasUrl ? urlExtractedText : undefined,
        }).then((res) => {
          nlpParsed = res.parsed;
          const claimCount = toStringArray(nlpParsed.extractedClaims).length;
          setAgentStatus(
            reportId,
            'nlp_claim_extraction',
            'completed',
            `Extracted ${claimCount} testable factual claim${claimCount === 1 ? '' : 's'}`
          );
        })
      );
    } else {
      setAgentStatus(
        reportId,
        'nlp_claim_extraction',
        'skipped',
        'Skipped — no caption or accessible webpage text provided'
      );
    }

    await Promise.all(stage2Tasks);

    // =========================================================================
    // STAGE 3: Evidence Retrieval and Investigation (Agents 5, 6, 7 in parallel!)
    // =========================================================================
    const extractedClaims = toStringArray(nlpParsed.extractedClaims, 8);
    const visualSummary =
      typeof visualParsed.contextSummary === 'string' ? visualParsed.contextSummary : '';
    const ocrText = toStringArray(visualParsed.extractedOcrText, 6);
    const landmarksAndGeoClues = toStringArray(visualParsed.landmarksAndGeoClues, 6);
    const nlpEntities =
      nlpParsed.entities && typeof nlpParsed.entities === 'object'
        ? (nlpParsed.entities as Record<string, unknown>)
        : {};
    const claimedLocations = toStringArray(nlpEntities.locations, 6);
    const claimedDates = toStringArray(nlpEntities.dates, 6);

    let webParsed: Record<string, unknown> = {};
    let historicalParsed: Record<string, unknown> | undefined;
    let geoParsed: Record<string, unknown> | undefined;
    let searchQuotaExceeded = false;
    const allGroundedSources: GroundedSource[] = [];

    const stage3Tasks: Promise<void>[] = [];

    // Agent 5: Web Research Agent
    setAgentStatus(
      reportId,
      'web_research',
      'processing',
      'Querying live Google Search for authoritative supporting and contradicting sources'
    );
    stage3Tasks.push(
      runWebResearchAgent({
        combination: combo.combination,
        captionText: hasText ? textInput : undefined,
        extractedClaims,
        visualSummary: visualSummary || undefined,
        ocrText,
        urlFindings: hasUrl ? urlFindings : undefined,
      }).then((res) => {
        webParsed = res.parsed;
        if (res.searchQuotaExceeded) {
          searchQuotaExceeded = true;
        }
        allGroundedSources.push(...res.groundedSources);
        setAgentStatus(
          reportId,
          'web_research',
          'completed',
          res.searchQuotaExceeded
            ? 'Live Google Search quota exceeded on current API key — completed baseline claim review without external citations'
            : res.groundedSources.length > 0
              ? `Retrieved ${res.groundedSources.length} grounded web citation${res.groundedSources.length === 1 ? '' : 's'}`
              : 'Completed live web search (limited directly cited pages)'
        );
      })
    );

    // Agent 6: Historical Image Investigation Agent
    if (verifiedImage) {
      setAgentStatus(
        reportId,
        'historical_image',
        'processing',
        'Checking historical context, earlier appearances, and recycled-image indicators'
      );
      stage3Tasks.push(
        runHistoricalImageAgent({
          hasImage: true,
          visualSummary,
          landmarksAndGeoClues,
          ocrText,
          exifGpsPresent: Boolean(verifiedImage.exifDetails.gpsPresent),
          exifGpsSummary: verifiedImage.exifDetails.gpsSummary || '',
          exifDate: verifiedImage.exifDetails.dateTimeOriginal,
          claimedLocations,
          claimedDates,
          captionText: hasText ? textInput : undefined,
        }).then((res) => {
          historicalParsed = res.parsed;
          if (res.searchQuotaExceeded) {
            searchQuotaExceeded = true;
          }
          allGroundedSources.push(...res.groundedSources);
          const foundEarlier = Boolean(historicalParsed.earlierAppearancesFound);
          setAgentStatus(
            reportId,
            'historical_image',
            'completed',
            res.searchQuotaExceeded
              ? 'Live Google Search quota exceeded — completed visual timeline review without archive citations'
              : foundEarlier
                ? 'Identified historical context / potential prior appearance references'
                : 'Completed historical archive check (no exact prior upload matched)'
          );
        })
      );
    } else {
      setAgentStatus(reportId, 'historical_image', 'skipped', 'Skipped — no image uploaded');
    }

    // Agent 7: Geolocation Investigation Agent
    if (verifiedImage || claimedLocations.length > 0) {
      setAgentStatus(
        reportId,
        'geolocation',
        'processing',
        'Reconciling EXIF GPS, landmarks, signage, and claimed locations'
      );
      stage3Tasks.push(
        runGeolocationAgent({
          hasImage: Boolean(verifiedImage),
          visualSummary,
          landmarksAndGeoClues,
          ocrText,
          exifGpsPresent: Boolean(verifiedImage?.exifDetails.gpsPresent),
          exifGpsSummary:
            verifiedImage?.exifDetails.gpsSummary ||
            'No image EXIF GPS available for this submission.',
          exifDate: verifiedImage?.exifDetails.dateTimeOriginal,
          claimedLocations,
          claimedDates,
          captionText: hasText ? textInput : undefined,
        }).then((res) => {
          geoParsed = res.parsed;
          const issues = toStringArray(geoParsed.inconsistencies).length;
          setAgentStatus(
            reportId,
            'geolocation',
            'completed',
            issues > 0
              ? `Flagged ${issues} geographical inconsistenc${issues === 1 ? 'y' : 'ies'}`
              : 'Evaluated geographical clues and location alignment'
          );
        })
      );
    } else {
      setAgentStatus(
        reportId,
        'geolocation',
        'skipped',
        'Skipped — neither image nor location claims provided'
      );
    }

    await Promise.all(stage3Tasks);

    const dedupedSources = deduplicateSources(allGroundedSources);

    // =========================================================================
    // STAGE 4: Multimodal Reasoning and Verdict Synthesis (Agents 8, 9, 10)
    // =========================================================================

    // Agent 8: Cross-Verification Agent + Agent 9: Verdict and Reasoning Agent
    setAgentStatus(
      reportId,
      'cross_verification',
      'processing',
      'Comparing agreements, contradictions, missing info, and unresolved claims across agents'
    );

    const synthesisResult = await runCrossVerificationAndVerdictAgent({
      combination: combo.combination,
      hasImage,
      hasText,
      hasUrl,
      metadataSummary: verifiedImage
        ? `${verifiedImage.summaryTitle} — ${verifiedImage.summaryDetail}`
        : undefined,
      visualFindings: hasImage ? visualParsed : undefined,
      nlpFindings: hasAnalyzableText ? nlpParsed : undefined,
      webFindings: webParsed,
      historicalFindings: historicalParsed,
      geoFindings: geoParsed,
      groundedSourceCount: dedupedSources.length,
    });

    const synthParsed = synthesisResult.parsed;
    const crossObj =
      synthParsed.crossVerification && typeof synthParsed.crossVerification === 'object'
        ? (synthParsed.crossVerification as Record<string, unknown>)
        : {};
    const contradictionCount = toStringArray(crossObj.contradictions).length;

    setAgentStatus(
      reportId,
      'cross_verification',
      'completed',
      contradictionCount > 0
        ? `Cross-checked all agents · ${contradictionCount} contradiction${contradictionCount === 1 ? '' : 's'} surfaced`
        : 'Cross-checked all active agent outputs for consistency'
    );

    // Agent 9: Verdict and Reasoning Agent (Guardrail + Calibration)
    setAgentStatus(
      reportId,
      'verdict_reasoning',
      'processing',
      'Applying non-auto-fake guardrail and calibrating Evidence Support Score'
    );

    // Build Historical & Geolocation structured findings with real-URL verification
    const realUrlSet = new Set(dedupedSources.map((s) => s.url));
    const historicalImageAnalysis: HistoricalImageFindings | undefined = verifiedImage
      ? {
          skipped: false,
          earlierAppearancesFound: Boolean(historicalParsed?.earlierAppearancesFound),
          reuseAssessment: String(
            historicalParsed?.reuseAssessment ??
              'Evaluated visual context against indexed historical reporting.'
          ).slice(0, 500),
          similarityInfo: String(
            historicalParsed?.similarityInfo ??
              'Assessed visual scene descriptors and timeframe cues via web lookup.'
          ).slice(0, 500),
          historicalDates: toStringArray(historicalParsed?.historicalDates, 6),
          references: Array.isArray(historicalParsed?.references)
            ? historicalParsed.references
                .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
                .map((r) => {
                  const rawUrl = String(r.url ?? '').trim();
                  const matched =
                    isValidHttpUrl(rawUrl) && realUrlSet.has(rawUrl)
                      ? rawUrl
                      : dedupedSources.find((g) => g.domain === extractDomain(rawUrl))?.url || '';
                  return {
                    title: String(r.title ?? 'Reference').slice(0, 160),
                    publisher: String(r.publisher ?? extractDomain(matched)).slice(0, 100),
                    date: typeof r.date === 'string' && r.date.trim() ? r.date.trim().slice(0, 40) : undefined,
                    url: matched,
                    note: String(r.note ?? 'Historical context reference.').slice(0, 320),
                  };
                })
                .filter((r) => Boolean(r.url))
                .slice(0, 5)
            : [],
        }
      : {
          skipped: true,
          skipReason: 'No image was provided; historical image investigation was skipped.',
          earlierAppearancesFound: false,
          reuseAssessment: '',
          similarityInfo: '',
          historicalDates: [],
          references: [],
        };

    const geolocationAnalysis: GeolocationFindings =
      verifiedImage || claimedLocations.length > 0
        ? {
            skipped: false,
            gpsAvailable: Boolean(verifiedImage?.exifDetails.gpsPresent || geoParsed?.gpsAvailable),
            gpsSummary: String(
              geoParsed?.gpsSummary ??
                verifiedImage?.exifDetails.gpsSummary ??
                'No embedded EXIF GPS coordinates found.'
            ).slice(0, 320),
            identifiedClues:
              toStringArray(geoParsed?.identifiedClues, 6).length > 0
                ? toStringArray(geoParsed?.identifiedClues, 6)
                : landmarksAndGeoClues,
            claimedLocation: String(
              geoParsed?.claimedLocation ?? (claimedLocations.join(', ') || 'None specified')
            ).slice(0, 200),
            locationComparison: String(
              geoParsed?.locationComparison ??
                'Compared visual landmarks and metadata clues against any claimed location.'
            ).slice(0, 500),
            inconsistencies: toStringArray(geoParsed?.inconsistencies, 6),
          }
        : {
            skipped: true,
            skipReason:
              'Neither an image nor a geographical claim was submitted; geolocation investigation was skipped.',
            gpsAvailable: false,
            gpsSummary: '',
            identifiedClues: [],
            claimedLocation: 'None specified',
            locationComparison: '',
            inconsistencies: [],
          };

    let contentLabel = 'Multimodal Verification';
    if (hasImage && payload.fileName) {
      contentLabel = hasText
        ? `${payload.fileName} + Caption`
        : hasUrl
          ? `${payload.fileName} + ${extractDomain(urlInput)}`
          : payload.fileName;
    } else if (hasUrl) {
      contentLabel = urlFindings.title
        ? `${urlFindings.title}`
        : `${extractDomain(urlInput)} — URL Investigation`;
    } else if (hasText) {
      contentLabel = textInput.length > 72 ? `${textInput.slice(0, 69)}...` : textInput;
    }

    const mergedRawModelPayload = {
      ...synthParsed,
      aiScore: hasImage ? visualParsed.aiScore : 0,
      imageAnalysis: visualParsed,
      captionAnalysis: nlpParsed,
      urlAnalysis: {
        claimSummary:
          typeof nlpParsed.urlClaimSummary === 'string' ? nlpParsed.urlClaimSummary : undefined,
      },
      claims: webParsed.claims,
      supportingEvidence: webParsed.supportingEvidence,
      contradictingEvidence: webParsed.contradictingEvidence,
      regions: visualParsed.regions,
      likelyOrigin: visualParsed.likelyOrigin,
      artifactNotes: visualParsed.artifactNotes,
    };

    const previewReport = buildStructuredReport({
      id: reportId,
      rawModelText: JSON.stringify(mergedRawModelPayload),
      combination: combo.combination,
      modality: combo.modality,
      contentLabel,
      hasImage,
      hasText,
      hasUrl,
      urlFindings,
      imageMetadata: verifiedImage
        ? {
            detectedFormat: verifiedImage.detectedFormat,
            hasExif: verifiedImage.hasExif,
            hasXmp: verifiedImage.hasXmp,
            hasC2pa: verifiedImage.hasC2pa,
            softwareHints: verifiedImage.softwareHints,
            summaryTitle: verifiedImage.summaryTitle,
            summaryDetail: verifiedImage.summaryDetail,
          }
        : undefined,
      fileMeta: verifiedImage
        ? {
            fileName: payload.fileName,
            fileSize: payload.fileSize,
            dimensions: payload.dimensions,
            mimeType: verifiedImage.mimeType,
            detectedFormat: verifiedImage.detectedFormat,
            sha256: verifiedImage.sha256,
            perceptualFingerprint: verifiedImage.perceptualFingerprint,
            hasExif: verifiedImage.hasExif,
            hasXmp: verifiedImage.hasXmp,
            hasC2pa: verifiedImage.hasC2pa,
            softwareHints: verifiedImage.softwareHints,
            exifDetails: verifiedImage.exifDetails,
          }
        : undefined,
      submittedText: hasText ? textInput : undefined,
      submittedUrl: hasUrl ? urlInput : undefined,
      groundedSources: dedupedSources,
      processingMs: Date.now() - startedAt,
      historicalImageAnalysis,
      geolocationAnalysis,
      scenarioCategory: payload.scenarioCategory,
    });

    setAgentStatus(
      reportId,
      'verdict_reasoning',
      'completed',
      `Verdict: ${previewReport.verdict} · Evidence Support ${previewReport.evidenceSupportScore}/100 (${previewReport.confidenceLevel})`
    );

    // Agent 10: Report Generation Agent
    setAgentStatus(
      reportId,
      'report_generation',
      'processing',
      'Compiling Sections A–J, validating citations, and finalizing report'
    );

    const jobSnapshot = getJob(reportId);
    const completedLedger = (jobSnapshot?.agents ?? []).map((a) =>
      a.id === 'report_generation'
        ? {
            ...a,
            status: 'completed' as const,
            message: 'Structured multimodal verification report ready (Sections A–J)',
            completedAt: new Date().toISOString(),
          }
        : a
    );

    const searchQuotaLimitation =
      'Live Google Search grounding quota is currently exhausted on the active API key, so external web citations were not retrieved. Update or switch to a billing-enabled GEMINI_API_KEY in Settings > Secrets to enable live web search grounding.';

    const finalLimitations = searchQuotaExceeded
      ? [
          searchQuotaLimitation,
          ...previewReport.limitations.filter((item) => item !== searchQuotaLimitation),
        ]
      : previewReport.limitations;

    const finalReport: VerificationReport = {
      ...previewReport,
      externalSearchAvailable: searchQuotaExceeded ? false : previewReport.externalSearchAvailable,
      limitations: finalLimitations,
      stats: {
        ...previewReport.stats,
        processingMs: Math.max(300, Date.now() - startedAt),
      },
      agentExecutionLedger: completedLedger,
    };

    setAgentStatus(
      reportId,
      'report_generation',
      'completed',
      'Structured multimodal verification report ready (Sections A–J)'
    );
    completeJob(reportId, finalReport);
    return finalReport;
  } catch (err) {
    const mapped = mapProviderError(err);
    failJob(reportId, mapped.message);
    if (err instanceof PipelineValidationError) {
      throw err;
    }
    throw new PipelineValidationError(mapped.message, mapped.status);
  }
}
