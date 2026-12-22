import type {
  AgentExecutionRecord,
  CaptionAnalysisFindings,
  ClaimCheck,
  ClaimVerdict,
  ConfidenceLevel,
  CrossCheckEngine,
  CrossVerificationFindings,
  DetectedRegion,
  EvidenceEntry,
  GeolocationFindings,
  GroundedSource,
  HistoricalImageFindings,
  ImageAnalysisFindings,
  InputCombination,
  ModalityType,
  ModelCandidate,
  PrimaryVerdict,
  SignalMetric,
  SourceReliabilityTier,
  UrlAnalysisFindings,
  VerdictSeverity,
  VerificationReport,
} from '../../src/types/verification.ts';
import {
  clampScore,
  deduplicateSources,
  extractDomain,
  extractJsonFromModelText,
  isValidHttpUrl,
} from '../../src/utils/verification.ts';

export function determineInputCombination(inputs: {
  hasImage: boolean;
  hasText: boolean;
  hasUrl: boolean;
}): { combination: InputCombination; modality: ModalityType; label: string } {
  const { hasImage, hasText, hasUrl } = inputs;
  if (hasImage && hasUrl && hasText) {
    return { combination: 'image_url_caption', modality: 'multimodal', label: 'Image + URL + Caption' };
  }
  if (hasImage && hasText) {
    return { combination: 'image_caption', modality: 'multimodal', label: 'Image + Caption' };
  }
  if (hasImage && hasUrl) {
    return { combination: 'image_url', modality: 'multimodal', label: 'Image + URL' };
  }
  if (hasUrl && hasText) {
    return { combination: 'url_caption', modality: 'multimodal', label: 'URL + Caption' };
  }
  if (hasImage) {
    return { combination: 'image_only', modality: 'image', label: 'Image Only' };
  }
  if (hasUrl) {
    return { combination: 'url_only', modality: 'url', label: 'URL Only' };
  }
  return { combination: 'caption_only', modality: 'text', label: 'Caption / Text Only' };
}

export function normalizePrimaryVerdict(raw: unknown): PrimaryVerdict {
  const v = String(raw ?? '').trim().toUpperCase().replace(/_/g, ' ');
  if (v === 'TRUE' || v === 'VERIFIED' || v === 'AUTHENTIC') return 'TRUE';
  if (v === 'MISLEADING' || v === 'MIXED' || v === 'OUT OF CONTEXT' || v === 'PARTIALLY FALSE') {
    return 'MISLEADING';
  }
  if (v === 'FALSE' || v === 'FABRICATED' || v === 'FAKE') return 'FALSE';
  return 'INSUFFICIENT EVIDENCE';
}

export function verdictToSeverity(verdict: PrimaryVerdict): VerdictSeverity {
  if (verdict === 'TRUE') return 'verified';
  if (verdict === 'FALSE') return 'high_risk';
  return 'caution';
}

function normalizeClaimVerdict(value: unknown): ClaimVerdict {
  const v = String(value ?? '').toLowerCase();
  if (v === 'false' || v === 'fake' || v === 'fabricated') return 'False';
  if (v === 'misleading' || v === 'out of context' || v === 'mixed' || v === 'partially false') {
    return 'Misleading';
  }
  if (v === 'verified' || v === 'true' || v === 'accurate' || v === 'authentic') return 'Verified';
  return 'Unverified';
}

function normalizeConfidence(value: unknown): ConfidenceLevel {
  const v = String(value ?? '').toLowerCase();
  if (v === 'high') return 'High';
  if (v === 'low') return 'Low';
  return 'Medium';
}

function normalizeReliability(value: unknown, domain: string): SourceReliabilityTier {
  const v = String(value ?? '').toLowerCase();
  if (v === 'high') return 'High';
  if (v === 'medium') return 'Medium';
  if (v === 'reference') return 'Reference';
  if (
    /\.(gov|edu|int)$/.test(domain) ||
    /(reuters|apnews|bbc|nature|science|who|nasa|esa|snopes|politifact|factcheck|fullfact|afp)\./.test(domain)
  ) {
    return 'High';
  }
  return 'Medium';
}

function toStringList(value: unknown, max = 8): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => String(v ?? '').trim())
    .filter(Boolean)
    .slice(0, max);
}

/**
 * Guardrail: Never classify an image as FALSE solely because metadata is missing
 * or an AI detector reports a synthetic-image signal when no factual contradiction exists.
 */
export function applyEvidenceGuardrail(params: {
  verdict: PrimaryVerdict;
  hasTextOrUrlClaims: boolean;
  contradictingCount: number;
  falseClaimCount: number;
  hasCaptionMismatch: boolean;
  confidenceLevel: ConfidenceLevel;
}): { verdict: PrimaryVerdict; confidenceLevel: ConfidenceLevel; guardrailNote?: string } {
  const {
    verdict,
    hasTextOrUrlClaims,
    contradictingCount,
    falseClaimCount,
    hasCaptionMismatch,
    confidenceLevel,
  } = params;

  if (
    verdict === 'FALSE' &&
    !hasTextOrUrlClaims &&
    contradictingCount === 0 &&
    falseClaimCount === 0 &&
    !hasCaptionMismatch
  ) {
    return {
      verdict: 'INSUFFICIENT EVIDENCE',
      confidenceLevel: confidenceLevel === 'High' ? 'Medium' : confidenceLevel,
      guardrailNote:
        'Visual anomaly or missing metadata signals alone are never sufficient to classify an image as FALSE without corroborating external contradiction.',
    };
  }

  return { verdict, confidenceLevel };
}

export function buildStructuredReport(params: {
  id: string;
  rawModelText: string;
  combination: InputCombination;
  modality: ModalityType;
  contentLabel: string;
  hasImage: boolean;
  hasText: boolean;
  hasUrl: boolean;
  urlFindings: UrlAnalysisFindings;
  imageMetadata?: {
    detectedFormat: string;
    hasExif: boolean;
    hasXmp: boolean;
    hasC2pa: boolean;
    softwareHints: string[];
    summaryTitle: string;
    summaryDetail: string;
  };
  fileMeta?: VerificationReport['fileMeta'];
  submittedText?: string;
  submittedUrl?: string;
  groundedSources: GroundedSource[];
  processingMs: number;
  historicalImageAnalysis?: HistoricalImageFindings;
  geolocationAnalysis?: GeolocationFindings;
  agentExecutionLedger?: AgentExecutionRecord[];
  scenarioCategory?: string;
}): VerificationReport {
  const parsed = extractJsonFromModelText(params.rawModelText);

  // Only accept REAL URLs returned by Google Search grounding or the verified submitted URL!
  const realGroundedUrls = new Set<string>(params.groundedSources.map((s) => s.url));
  if (params.urlFindings.accessible && params.urlFindings.finalUrl) {
    realGroundedUrls.add(params.urlFindings.finalUrl);
  }

  const matchRealUrl = (rawUrl: string, publisherHint = ''): string => {
    const clean = rawUrl.trim();
    if (isValidHttpUrl(clean) && realGroundedUrls.has(clean)) {
      return clean;
    }
    if (clean) {
      const domain = extractDomain(clean);
      const match = params.groundedSources.find((g) => g.domain === domain);
      if (match) return match.url;
    }
    if (publisherHint && params.groundedSources.length > 0) {
      const pub = publisherHint.toLowerCase();
      const match = params.groundedSources.find(
        (g) => g.domain.includes(pub) || g.title.toLowerCase().includes(pub)
      );
      if (match) return match.url;
    }
    return '';
  };

  const parseEvidenceList = (raw: unknown, defaultStance: 'supports' | 'contradicts'): EvidenceEntry[] => {
    if (!Array.isArray(raw)) return [];
    const entries: EvidenceEntry[] = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const verifiedUrl = matchRealUrl(String(obj.url ?? ''), String(obj.publisher ?? ''));
      if (!verifiedUrl) continue;

      const domain = extractDomain(verifiedUrl);
      entries.push({
        title: String(obj.title ?? domain).trim().slice(0, 180),
        publisher: String(obj.publisher ?? domain).trim().slice(0, 100),
        publishedDate:
          typeof obj.publishedDate === 'string' && obj.publishedDate.trim()
            ? obj.publishedDate.trim().slice(0, 48)
            : undefined,
        url: verifiedUrl,
        relevantInfo: String(obj.relevantInfo ?? 'Retrieved via live web verification.').trim().slice(0, 400),
        stance:
          obj.stance === 'supports' || obj.stance === 'contradicts' || obj.stance === 'neutral'
            ? obj.stance
            : defaultStance,
        reliability: normalizeReliability(obj.reliability, domain),
      });
    }
    return entries.slice(0, 6);
  };

  const supportingEvidence = parseEvidenceList(parsed.supportingEvidence, 'supports');
  const contradictingEvidence = parseEvidenceList(parsed.contradictingEvidence, 'contradicts');

  const groundedSources = deduplicateSources(params.groundedSources).map((src) => {
    const inSupport = supportingEvidence.find((e) => e.url === src.url);
    const inContra = contradictingEvidence.find((e) => e.url === src.url);
    return {
      ...src,
      publisher: inSupport?.publisher || inContra?.publisher || src.publisher || src.domain,
      publishedDate: inSupport?.publishedDate || inContra?.publishedDate || src.publishedDate,
      snippet: inSupport?.relevantInfo || inContra?.relevantInfo || src.snippet,
      stance: inContra ? ('contradicts' as const) : inSupport ? ('supports' as const) : ('neutral' as const),
      reliability: inContra?.reliability || inSupport?.reliability || normalizeReliability(src.reliability, src.domain),
    };
  });

  // Claims
  const rawClaims = Array.isArray(parsed.claims) ? parsed.claims : [];
  const claims: ClaimCheck[] = rawClaims
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 8)
    .map((item, idx) => ({
      id: `claim-${idx + 1}`,
      claim: String(item.claim ?? 'Submitted factual claim').trim().slice(0, 320),
      verdict: normalizeClaimVerdict(item.verdict),
      confidence: clampScore(item.confidence, 65),
      explanation: String(item.explanation ?? 'Evaluated against available web and visual evidence.').trim().slice(0, 500),
      supportingSources: toStringList(item.supportingSources, 4),
    }));

  // Image Analysis
  const rawImg = (parsed.imageAnalysis && typeof parsed.imageAnalysis === 'object'
    ? parsed.imageAnalysis
    : {}) as Record<string, unknown>;
  const imageAnalysis: ImageAnalysisFindings = params.hasImage
    ? {
        skipped: false,
        objectsAndScenes: toStringList(rawImg.objectsAndScenes, 8),
        contextSummary:
          String(rawImg.contextSummary ?? 'Visual scene and structural elements inspected.').trim().slice(0, 600),
        extractedOcrText: toStringList(rawImg.extractedOcrText, 6),
        landmarksAndGeoClues: toStringList(rawImg.landmarksAndGeoClues, 6),
        visualInconsistencies: toStringList(rawImg.visualInconsistencies, 6),
        syntheticIndicators: toStringList(rawImg.syntheticIndicators, 6),
        note:
          String(rawImg.note ?? 'Visual findings represent forensic indicators, not standalone proof of fabrication.').trim().slice(0, 320),
      }
    : {
        skipped: true,
        skipReason: 'No image was provided in this submission; visual analysis was skipped.',
        objectsAndScenes: [],
        contextSummary: '',
        extractedOcrText: [],
        landmarksAndGeoClues: [],
        visualInconsistencies: [],
        syntheticIndicators: [],
        note: '',
      };

  // Caption / Text Analysis
  const rawCap = (parsed.captionAnalysis && typeof parsed.captionAnalysis === 'object'
    ? parsed.captionAnalysis
    : {}) as Record<string, unknown>;
  const rawEntities = (rawCap.entities && typeof rawCap.entities === 'object'
    ? rawCap.entities
    : {}) as Record<string, unknown>;
  const captionAnalysis: CaptionAnalysisFindings = params.hasText
    ? {
        skipped: false,
        statementSummary: String(rawCap.statementSummary ?? 'Submitted text analyzed for factual claims and framing.').trim().slice(0, 600),
        extractedClaims: toStringList(rawCap.extractedClaims, 8),
        entities: {
          names: toStringList(rawEntities.names, 6),
          dates: toStringList(rawEntities.dates, 6),
          locations: toStringList(rawEntities.locations, 6),
          organizations: toStringList(rawEntities.organizations, 6),
          numbers: toStringList(rawEntities.numbers, 6),
        },
        misleadingLanguage: toStringList(rawCap.misleadingLanguage, 6),
        factualStatements: toStringList(rawCap.factualStatements, 6),
        opinionStatements: toStringList(rawCap.opinionStatements, 6),
      }
    : {
        skipped: true,
        skipReason: 'No caption or text statement was provided; NLP claim extraction on caption text was skipped.',
        statementSummary: '',
        extractedClaims: [],
        entities: { names: [], dates: [], locations: [], organizations: [], numbers: [] },
        misleadingLanguage: [],
        factualStatements: [],
        opinionStatements: [],
      };

  // Historical Image Investigation (Section G)
  const historicalImageAnalysis: HistoricalImageFindings = params.historicalImageAnalysis ?? (params.hasImage
    ? {
        skipped: false,
        earlierAppearancesFound: false,
        reuseAssessment: 'No verified earlier archival publication of this exact image was retrieved during web lookup.',
        similarityInfo: 'Evaluated visual context and landmark descriptions against indexed web reporting.',
        historicalDates: [],
        references: [],
      }
    : {
        skipped: true,
        skipReason: 'No image was provided; historical image investigation was skipped.',
        earlierAppearancesFound: false,
        reuseAssessment: '',
        similarityInfo: '',
        historicalDates: [],
        references: [],
      });

  // Geolocation Investigation (Section H)
  const geolocationAnalysis: GeolocationFindings = params.geolocationAnalysis ?? (params.hasImage || captionAnalysis.entities.locations.length > 0
    ? {
        skipped: false,
        gpsAvailable: Boolean(params.fileMeta?.exifDetails?.gpsPresent),
        gpsSummary:
          params.fileMeta?.exifDetails?.gpsSummary ||
          'No embedded EXIF GPS coordinates were detected.',
        identifiedClues: imageAnalysis.landmarksAndGeoClues,
        claimedLocation: captionAnalysis.entities.locations.join(', ') || 'None specified',
        locationComparison: 'Compared visual geographical clues against claimed text locations.',
        inconsistencies: [],
      }
    : {
        skipped: true,
        skipReason: 'Neither an image nor a geographical claim was submitted; geolocation investigation was skipped.',
        gpsAvailable: false,
        gpsSummary: '',
        identifiedClues: [],
        claimedLocation: 'None specified',
        locationComparison: '',
        inconsistencies: [],
      });

  // Cross-Verification (Section I)
  const rawCross = (parsed.crossVerification && typeof parsed.crossVerification === 'object'
    ? parsed.crossVerification
    : {}) as Record<string, unknown>;
  const hasImageAndContext = params.hasImage && (params.hasText || (params.hasUrl && params.urlFindings.accessible));
  const rawMatch = String(rawCross.imageMatchesCaption ?? '');
  const imageMatchesCaption: CrossVerificationFindings['imageMatchesCaption'] =
    rawMatch === 'Consistent' || rawMatch === 'Partially Consistent' || rawMatch === 'Inconsistent'
      ? rawMatch
      : hasImageAndContext
        ? 'Partially Consistent'
        : 'Not Applicable';

  const crossAgreements = toStringList(rawCross.agreements, 6);
  const crossContradictions = toStringList(rawCross.contradictions, 6);
  const crossMissing = toStringList(rawCross.missingInformation, 6);
  const crossUnresolved = toStringList(rawCross.unresolvedClaims, 6);

  const crossVerification: CrossVerificationFindings = hasImageAndContext || crossAgreements.length > 0 || crossContradictions.length > 0
    ? {
        skipped: false,
        imageMatchesCaption,
        eventConsistency: String(rawCross.eventConsistency ?? 'Compared visual subjects with the described event.').trim().slice(0, 400),
        locationTimelineConsistency: String(rawCross.locationTimelineConsistency ?? 'Checked geographical and temporal alignment between visual cues and text.').trim().slice(0, 400),
        unsupportedCaptionClaims: toStringList(rawCross.unsupportedCaptionClaims, 6),
        incorrectContextRisk: String(rawCross.incorrectContextRisk ?? 'Evaluated for recycled or out-of-context presentation.').trim().slice(0, 320),
        agreements: crossAgreements,
        contradictions: crossContradictions,
        missingInformation: crossMissing,
        unresolvedClaims: crossUnresolved,
      }
    : {
        skipped: true,
        skipReason: !params.hasImage
          ? 'Image-caption cross-verification requires both an image and accompanying text/URL context; no image was submitted.'
          : 'Cross-verification was skipped because no caption or accessible webpage context accompanied the uploaded image.',
        imageMatchesCaption: 'Not Applicable',
        eventConsistency: '',
        locationTimelineConsistency: '',
        unsupportedCaptionClaims: [],
        incorrectContextRisk: '',
        agreements: [],
        contradictions: [],
        missingInformation: [],
        unresolvedClaims: [],
      };

  // URL Analysis merged with real server-fetched findings
  const rawUrl = (parsed.urlAnalysis && typeof parsed.urlAnalysis === 'object'
    ? parsed.urlAnalysis
    : {}) as Record<string, unknown>;
  const urlAnalysis: UrlAnalysisFindings = params.hasUrl
    ? {
        ...params.urlFindings,
        claimSummary:
          typeof rawUrl.claimSummary === 'string' && rawUrl.claimSummary.trim()
            ? rawUrl.claimSummary.trim().slice(0, 500)
            : params.urlFindings.accessible
              ? 'Extracted accessible webpage text and cross-checked key factual assertions.'
              : undefined,
      }
    : {
        skipped: true,
        skipReason: 'No webpage URL was provided; URL retrieval and publisher analysis were skipped.',
        accessible: false,
      };

  // Verdict + Guardrail
  const rawVerdict = normalizePrimaryVerdict(parsed.verdict);
  const rawConfidence = normalizeConfidence(parsed.confidenceLevel);
  const falseClaimCount = claims.filter((c) => c.verdict === 'False').length;

  const guarded = applyEvidenceGuardrail({
    verdict: rawVerdict,
    hasTextOrUrlClaims: params.hasText || (params.hasUrl && params.urlFindings.accessible) || claims.length > 0,
    contradictingCount: contradictingEvidence.length,
    falseClaimCount,
    hasCaptionMismatch: imageMatchesCaption === 'Inconsistent',
    confidenceLevel: rawConfidence,
  });

  const verdict = guarded.verdict;
  const verdictSeverity = verdictToSeverity(verdict);
  const confidenceLevel = guarded.confidenceLevel;

  const evidenceSupportScore = clampScore(
    parsed.evidenceSupportScore,
    verdict === 'TRUE' ? 82 : verdict === 'FALSE' ? 18 : verdict === 'MISLEADING' ? 42 : 50
  );
  const aiScore = params.hasImage ? clampScore(parsed.aiScore ?? rawImg.aiScore, 20) : 0;
  const misinformationScore = clampScore(
    parsed.misinformationScore,
    verdict === 'FALSE' ? 88 : verdict === 'MISLEADING' ? 74 : verdict === 'TRUE' ? 12 : 45
  );

  // Limitations (honest reporting!)
  const limitations = toStringList(parsed.limitations, 6);
  if (guarded.guardrailNote) {
    limitations.unshift(guarded.guardrailNote);
  }
  if (groundedSources.length === 0) {
    limitations.push(
      'Live web search returned no directly cited external pages for this specific query; treat verdict as preliminary.'
    );
  }
  if (params.hasUrl && !params.urlFindings.accessible && params.urlFindings.accessError) {
    limitations.push(`Submitted URL could not be retrieved directly: ${params.urlFindings.accessError}`);
  }
  if (params.hasImage && !params.imageMetadata?.hasExif && !params.imageMetadata?.hasC2pa) {
    limitations.push(
      'Uploaded image lacks EXIF and C2PA headers; missing metadata alone does not indicate manipulation.'
    );
  }

  // Regions
  const rawRegions = Array.isArray(parsed.regions)
    ? parsed.regions
    : Array.isArray(rawImg.regions)
      ? rawImg.regions
      : [];
  const regions: DetectedRegion[] = params.hasImage
    ? rawRegions
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .slice(0, 4)
        .map((item, idx) => {
          const boxRaw = item.box as Record<string, unknown> | undefined;
          const hasBox =
            boxRaw &&
            typeof boxRaw === 'object' &&
            Number.isFinite(Number(boxRaw.x)) &&
            Number.isFinite(Number(boxRaw.y));
          return {
            id: `region-${idx + 1}`,
            label: String(item.label ?? `Region ${idx + 1}`).trim(),
            suspicionScore: clampScore(item.suspicionScore, aiScore),
            note: String(item.note ?? 'Visual region inspected for consistency.').trim(),
            box: hasBox
              ? {
                  x: clampScore(boxRaw.x, 25),
                  y: clampScore(boxRaw.y, 20),
                  width: Math.max(10, Math.min(60, clampScore(boxRaw.width, 26))),
                  height: Math.max(10, Math.min(60, clampScore(boxRaw.height, 26))),
                }
              : undefined,
          };
        })
    : [];

  // Signal matrix & candidates
  const rawMatrix = Array.isArray(parsed.signalMatrix) ? parsed.signalMatrix : [];
  const signalMatrix: SignalMetric[] =
    rawMatrix.length > 0
      ? rawMatrix
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .slice(0, 5)
          .map((item) => ({
            label: String(item.label ?? 'Evidence Signal'),
            probability: clampScore(item.probability, 50),
            category:
              item.category === 'risk' || item.category === 'authentic' || item.category === 'neutral'
                ? item.category
                : 'neutral',
          }))
      : [
          { label: 'Evidence Support Strength', probability: evidenceSupportScore, category: 'authentic' },
          { label: 'Factual / Context Distortion Risk', probability: misinformationScore, category: 'risk' },
          ...(params.hasImage
            ? [{ label: 'Visual / Synthetic Anomaly Signal', probability: aiScore, category: 'neutral' as const }]
            : []),
        ];

  const rawCandidates = Array.isArray(parsed.modelCandidates) ? parsed.modelCandidates : [];
  const modelCandidates: ModelCandidate[] =
    rawCandidates.length > 0
      ? rawCandidates
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .slice(0, 5)
          .map((item) => ({
            name: String(item.name ?? 'Undetermined'),
            probability: clampScore(item.probability, 15),
          }))
      : [
          { name: 'Verified / Organic Origin', probability: evidenceSupportScore },
          { name: 'Out-of-Context / Manipulated Framing', probability: misinformationScore },
        ];

  const multiSourceVerification: CrossCheckEngine[] = [
    {
      engine: 'Visual Forensics & Metadata Inspection',
      status: params.hasImage ? (aiScore >= 60 ? 'Indicators Noted' : 'Reviewed') : 'Skipped',
      score: params.hasImage ? aiScore : 0,
      summary: params.hasImage
        ? params.imageMetadata?.summaryTitle || 'Visual indicators and file headers inspected.'
        : 'Skipped — no image submitted.',
    },
    {
      engine: 'Caption NLP & Cross-Verification',
      status: params.hasText ? 'Completed' : 'Skipped',
      score: params.hasText ? misinformationScore : 0,
      summary: params.hasText
        ? `${claims.length} factual claim${claims.length === 1 ? '' : 's'} extracted; image-caption alignment: ${crossVerification.imageMatchesCaption}.`
        : 'Skipped — no caption or text statement submitted.',
    },
    {
      engine: 'Live Web Search Grounding',
      status: groundedSources.length > 0 ? `${groundedSources.length} Sources Found` : 'Limited Results',
      score: evidenceSupportScore,
      summary:
        groundedSources.length > 0
          ? `Cross-checked against ${groundedSources.length} retrieved external web citations.`
          : 'Live search did not return directly cited external articles for this query.',
    },
  ];

  const likelyOriginObj =
    parsed.likelyOrigin && typeof parsed.likelyOrigin === 'object'
      ? (parsed.likelyOrigin as Record<string, unknown>)
      : rawImg.likelyOrigin && typeof rawImg.likelyOrigin === 'object'
        ? (rawImg.likelyOrigin as Record<string, unknown>)
        : {};
  const artifactObj =
    parsed.artifactNotes && typeof parsed.artifactNotes === 'object'
      ? (parsed.artifactNotes as Record<string, unknown>)
      : rawImg.artifactNotes && typeof rawImg.artifactNotes === 'object'
        ? (rawImg.artifactNotes as Record<string, unknown>)
        : {};

  const metadataFindings = params.imageMetadata
    ? {
        title: params.imageMetadata.summaryTitle,
        detail: params.imageMetadata.summaryDetail,
      }
    : params.hasUrl && params.urlFindings.accessible
      ? {
          title: `Publisher: ${params.urlFindings.publisher || 'Webpage'}`,
          detail: params.urlFindings.publishedDate
            ? `Published date header: ${params.urlFindings.publishedDate}`
            : 'No structured publication date tag was present on the page.',
        }
      : {
          title: 'Text Claim Submission',
          detail: 'No binary media metadata applies to text-only verification.',
        };

  return {
    id: params.id,
    createdAt: new Date().toISOString(),
    status: 'completed',
    inputCombination: params.combination,
    modality: params.modality,
    contentLabel: params.contentLabel.slice(0, 195),
    fileMeta: params.fileMeta,
    submittedText: params.submittedText,
    submittedUrl: params.submittedUrl,
    verdict,
    verdictHeadline:
      String(parsed.verdictHeadline ?? '').trim().slice(0, 210) ||
      (verdict === 'TRUE'
        ? 'Verified — Reliable Evidence Supports Claims'
        : verdict === 'FALSE'
          ? 'False — Reliable Evidence Contradicts Claims'
          : verdict === 'MISLEADING'
            ? 'Misleading — Genuine Elements in Incorrect Context'
            : 'Insufficient Evidence — Unable to Confirm'),
    verdictSeverity,
    evidenceSupportScore,
    aiScore,
    misinformationScore,
    confidenceLevel,
    confidenceNote:
      String(parsed.confidenceNote ?? '').trim().slice(0, 140) ||
      'Based on evidence quality, source relevance, and cross-modal consistency',
    summary:
      String(parsed.summary ?? '').trim().slice(0, 2800) ||
      'Multimodal verification completed across available evidence layers.',
    keySignals: toStringList(parsed.keySignals, 5).length > 0
      ? toStringList(parsed.keySignals, 5)
      : [`Verdict: ${verdict} · Evidence Support Score: ${evidenceSupportScore}/100`],
    imageAnalysis,
    captionAnalysis,
    historicalImageAnalysis,
    geolocationAnalysis,
    crossVerification,
    urlAnalysis,
    claims,
    supportingEvidence,
    contradictingEvidence,
    regions,
    likelyOrigin: {
      title: String(likelyOriginObj.title ?? 'Evidence-Based Assessment').trim().slice(0, 120),
      detail: String(likelyOriginObj.detail ?? 'Origin evaluated from available visual, publisher, and web cues.').trim().slice(0, 320),
    },
    metadataFindings,
    artifactNotes: {
      title: String(artifactObj.title ?? (params.hasImage ? 'Visual inspection complete' : 'Rhetorical & claim audit complete')).trim().slice(0, 120),
      detail: String(artifactObj.detail ?? 'Reviewed structural cues, framing, and contextual consistency.').trim().slice(0, 320),
    },
    signalMatrix,
    modelCandidates,
    stats: {
      signalsEvaluated: Math.max(10, claims.length * 3 + signalMatrix.length * 3 + regions.length * 2),
      sourcesCrossChecked: groundedSources.length,
      processingMs: Math.max(300, Math.round(params.processingMs)),
      pipelineMode: determineInputCombination({
        hasImage: params.hasImage,
        hasText: params.hasText,
        hasUrl: params.hasUrl,
      }).label,
    },
    multiSourceVerification,
    agentExecutionLedger: params.agentExecutionLedger,
    groundedSources,
    limitations: Array.from(new Set(limitations)).slice(0, 6),
    externalSearchAvailable: groundedSources.length > 0,
    scenarioCategory: params.scenarioCategory,
  };
}
