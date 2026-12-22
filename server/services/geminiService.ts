import { GoogleGenAI } from '@google/genai';
import type {
  GroundedSource,
  InputCombination,
  UrlAnalysisFindings,
} from '../../src/types/verification.ts';
import { deduplicateSources, extractDomain, extractJsonFromModelText } from '../../src/utils/verification.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractGroundedCitations(steps: unknown): GroundedSource[] {
  const found: GroundedSource[] = [];
  if (!Array.isArray(steps)) return found;

  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as Record<string, unknown>;
    if (s.type === 'model_output' && Array.isArray(s.content)) {
      for (const block of s.content) {
        if (!block || typeof block !== 'object') continue;
        const b = block as Record<string, unknown>;
        if (b.type === 'text' && Array.isArray(b.annotations)) {
          for (const ann of b.annotations) {
            if (!ann || typeof ann !== 'object') continue;
            const a = ann as Record<string, unknown>;
            if (a.type === 'url_citation' && typeof a.url === 'string' && a.url) {
              const domain = extractDomain(a.url);
              found.push({
                url: a.url,
                title: typeof a.title === 'string' && a.title.trim() ? a.title.trim() : domain,
                publisher: domain,
                domain,
              });
            }
          }
        }
      }
    }
  }

  return deduplicateSources(found);
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

const NO_SEARCH_GROUNDING_NOTICE = `

IMPORTANT SYSTEM NOTICE: Live Google Search grounding is temporarily unavailable because the active API key's search quota is exhausted.
STRICT NO-FABRICATION RULES:
- Return EMPTY arrays ([]) for "supportingEvidence", "contradictingEvidence", and "references".
- Return EMPTY arrays ([]) for "supportingSources" on every claim.
- NEVER invent, guess, or fabricate any external URLs, article titles, publication dates, or reverse-image matches.
- Set "earlierAppearancesFound" to false when investigating historical images without live web search.
- For recent, breaking, local, or event-specific claims that require live retrieval, set claim verdict to "Unverified" and clearly explain that live web search retrieval was unavailable.`;

function isQuotaExhaustedError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('exceeded your current quota') ||
    msg.includes('quota')
  );
}

function isTransientNetworkError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : '';
  return (
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('ECONNRESET')
  );
}

async function invokeGeminiJson(params: {
  contentBlocks: Array<Record<string, unknown>>;
  systemInstruction: string;
  useGoogleSearch?: boolean;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
}): Promise<{
  json: Record<string, unknown>;
  rawText: string;
  groundedSources: GroundedSource[];
  searchQuotaExceeded?: boolean;
}> {
  const ai = getGeminiClient();

  const executeCall = async (opts: {
    model: 'gemini-helium' | 'gemini-3.5-flash-lite';
    useGoogleSearch: boolean;
    systemInstruction: string;
    thinkingLevel: 'minimal' | 'low' | 'medium';
  }) => {
    const interaction = await ai.interactions.create({
      model: opts.model,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      input: params.contentBlocks as any,
      system_instruction: opts.systemInstruction,
      ...(opts.useGoogleSearch ? { tools: [{ type: 'google_search' }] } : {}),
      generation_config: {
        thinking_level: opts.model === 'gemini-3.5-flash-lite' ? 'minimal' : opts.thinkingLevel,
      },
      store: false,
    });

    const rawText = (interaction.output_text ?? '').trim();
    if (!rawText) {
      throw new Error('The verification engine returned an empty response. Please try again.');
    }

    const groundedSources = opts.useGoogleSearch
      ? extractGroundedCitations(interaction.steps)
      : [];
    const json = extractJsonFromModelText(rawText);
    return { json, rawText, groundedSources };
  };

  const runWithoutSearchFallback = async () => {
    const fallbackInstruction = `${params.systemInstruction}${NO_SEARCH_GROUNDING_NOTICE}`;
    try {
      const res = await executeCall({
        model: 'gemini-helium',
        useGoogleSearch: false,
        systemInstruction: fallbackInstruction,
        thinkingLevel: params.thinkingLevel ?? 'low',
      });
      return { ...res, groundedSources: [], searchQuotaExceeded: true };
    } catch (fallbackErr) {
      if (isQuotaExhaustedError(fallbackErr) || isTransientNetworkError(fallbackErr)) {
        await sleep(800);
        const liteRes = await executeCall({
          model: 'gemini-3.5-flash-lite',
          useGoogleSearch: false,
          systemInstruction: fallbackInstruction,
          thinkingLevel: 'minimal',
        });
        return { ...liteRes, groundedSources: [], searchQuotaExceeded: true };
      }
      throw fallbackErr;
    }
  };

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await executeCall({
        model: 'gemini-helium',
        useGoogleSearch: Boolean(params.useGoogleSearch),
        systemInstruction: params.systemInstruction,
        thinkingLevel: params.thinkingLevel ?? 'low',
      });
      return { ...res, searchQuotaExceeded: false };
    } catch (err) {
      lastError = err;

      if (isQuotaExhaustedError(err)) {
        if (params.useGoogleSearch) {
          return await runWithoutSearchFallback();
        }
        // Non-search call hit quota on gemini-helium -> retry once on gemini-3.5-flash-lite
        await sleep(800);
        const liteRes = await executeCall({
          model: 'gemini-3.5-flash-lite',
          useGoogleSearch: false,
          systemInstruction: params.systemInstruction,
          thinkingLevel: 'minimal',
        });
        return { ...liteRes, searchQuotaExceeded: false };
      }

      if (attempt < maxAttempts && isTransientNetworkError(err)) {
        await sleep(650 * attempt);
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gemini agent execution failed.');
}

// ---------------------------------------------------------------------------
// Agent 3: Visual Intelligence Agent (Stage 2)
// ---------------------------------------------------------------------------
export interface VisualAgentInput {
  base64Data: string;
  mimeType: string;
  fileName?: string;
  dimensions?: string;
  detectedFormat: string;
  metadataSummary: string;
}

export async function runVisualIntelligenceAgent(input: VisualAgentInput): Promise<{
  parsed: Record<string, unknown>;
}> {
  const systemInstruction = `You are the Visual Intelligence Agent inside an AI-Powered Multimodal Misinformation Detection and Fact Verification System.
Analyze ONLY what is visibly present in the submitted image. Be objective, cautious, and forensic.
Do NOT guess facts not visible in the image. Never declare an image "FALSE" from missing metadata alone.
Return ONLY valid JSON (no markdown fences):
{
  "objectsAndScenes": ["visible object or scene 1"],
  "contextSummary": "2-3 sentence objective visual description",
  "extractedOcrText": ["any readable text, signs, license plates, logos, or headlines"],
  "landmarksAndGeoClues": ["recognizable landmarks, architecture, climate, road markings, signage language"],
  "visualInconsistencies": ["lighting, shadow, reflection, or perspective anomalies if present"],
  "syntheticIndicators": ["possible AI generation or editing indicators if present, phrased cautiously"],
  "aiScore": 0-100,
  "regions": [
    {
      "label": "Region label",
      "suspicionScore": 0-100,
      "note": "Brief visual inspection note",
      "box": { "x": 15, "y": 15, "width": 30, "height": 30 }
    }
  ],
  "likelyOrigin": {
    "title": "Short visual origin assessment (e.g. Documentary Photograph / Digital Composite / Synthetic Indicators)",
    "detail": "1-sentence visual provenance note"
  },
  "artifactNotes": {
    "title": "Short forensic headline",
    "detail": "1-sentence artifact observation"
  },
  "note": "Brief forensic caveat"
}`;

  const result = await invokeGeminiJson({
    contentBlocks: [
      { type: 'image', mime_type: input.mimeType, data: input.base64Data },
      {
        type: 'text',
        text: `Inspect this image carefully.\nFilename: ${input.fileName || 'uploaded_image'}\nFormat: ${input.detectedFormat}${input.dimensions ? `\nDimensions: ${input.dimensions}` : ''}\nFile Header Findings: ${input.metadataSummary}`,
      },
    ],
    systemInstruction,
    useGoogleSearch: false,
    thinkingLevel: 'minimal',
  });

  return { parsed: result.json };
}

// ---------------------------------------------------------------------------
// Agent 4: NLP and Claim Extraction Agent (Stage 2)
// ---------------------------------------------------------------------------
export interface NlpAgentInput {
  captionText?: string;
  urlFindings?: UrlAnalysisFindings;
  urlExtractedText?: string;
}

export async function runNlpClaimExtractionAgent(input: NlpAgentInput): Promise<{
  parsed: Record<string, unknown>;
}> {
  const systemInstruction = `You are the NLP and Claim Extraction Agent inside an AI-Powered Multimodal Misinformation Detection and Fact Verification System.
Extract individual testable factual claims, named entities, misleading or sensational framing, and separate factual statements from subjective opinions.
Return ONLY valid JSON (no markdown fences):
{
  "statementSummary": "Concise 1-2 sentence summary of the submitted text/webpage claims",
  "extractedClaims": ["Individual testable claim 1", "Individual testable claim 2"],
  "entities": {
    "names": ["person names"],
    "dates": ["explicit or relative dates/timeframes"],
    "locations": ["cities, countries, landmarks, venues"],
    "organizations": ["institutions, agencies, brands, news outlets"],
    "numbers": ["statistics, percentages, distances, counts"]
  },
  "misleadingLanguage": ["urgency bait, unattributed superlatives, or sensational framing if present"],
  "factualStatements": ["objective testable factual assertions"],
  "opinionStatements": ["subjective commentary or opinions"],
  "urlClaimSummary": "Summary of primary claims extracted from the webpage if a URL was provided, else empty string",
  "searchQueries": ["focused web search query 1", "focused web search query 2"]
}`;

  const sections: string[] = [];
  if (input.captionText) {
    sections.push(`[SUBMITTED CAPTION / TEXT]\n"""\n${input.captionText}\n"""`);
  }
  if (input.urlFindings && !input.urlFindings.skipped && input.urlFindings.accessible) {
    sections.push(
      `[ACCESSIBLE WEBPAGE CONTENT]\nURL: ${input.urlFindings.finalUrl}\nTitle: ${input.urlFindings.title || 'Unknown'}\nPublisher: ${input.urlFindings.publisher || 'Unknown'}\nPublished Date: ${input.urlFindings.publishedDate || 'Unknown'}\nExcerpt:\n"""\n${(input.urlExtractedText || '').slice(0, 4000)}\n"""`
    );
  }

  const result = await invokeGeminiJson({
    contentBlocks: [{ type: 'text', text: sections.join('\n\n') }],
    systemInstruction,
    useGoogleSearch: false,
    thinkingLevel: 'minimal',
  });

  return { parsed: result.json };
}

// ---------------------------------------------------------------------------
// Agent 5: Web Research Agent (Stage 3) — Live Google Search Grounding
// ---------------------------------------------------------------------------
export interface WebResearchInput {
  combination: InputCombination;
  captionText?: string;
  extractedClaims: string[];
  visualSummary?: string;
  ocrText?: string[];
  urlFindings?: UrlAnalysisFindings;
}

export async function runWebResearchAgent(input: WebResearchInput): Promise<{
  parsed: Record<string, unknown>;
  groundedSources: GroundedSource[];
  searchQuotaExceeded: boolean;
}> {
  const systemInstruction = `You are the Web Research Agent inside an AI-Powered Multimodal Misinformation Detection and Fact Verification System.
Use live Google Search to verify each claim against authoritative official sources, primary agencies, wire services, academic journals, and reputable fact-checking organizations.
STRICT RULES:
- NEVER invent URLs, publishers, or dates. Only cite pages actually returned by Google Search or the accessible submitted URL.
- Classify source reliability honestly as "High" (official agency, peer-reviewed journal, major wire service, IFCN fact-checker), "Medium" (mainstream news/encyclopedic reference), or "Reference" (general secondary site).
- If search returns limited or no corroborating evidence, report that honestly.

Return ONLY valid JSON (no markdown fences):
{
  "claims": [
    {
      "claim": "Specific factual assertion checked",
      "verdict": "Verified" | "Misleading" | "False" | "Unverified",
      "confidence": 0-100,
      "explanation": "1-2 sentence explanation citing actual retrieved evidence",
      "supportingSources": ["domain.org"]
    }
  ],
  "supportingEvidence": [
    {
      "title": "Exact page title",
      "publisher": "Publisher name",
      "publishedDate": "YYYY-MM-DD if known",
      "url": "Exact URL from Google Search",
      "relevantInfo": "1-2 sentence summary of what this source confirms",
      "stance": "supports",
      "reliability": "High" | "Medium" | "Reference"
    }
  ],
  "contradictingEvidence": [
    {
      "title": "Exact page title",
      "publisher": "Publisher name",
      "publishedDate": "YYYY-MM-DD if known",
      "url": "Exact URL from Google Search",
      "relevantInfo": "1-2 sentence summary of what this source contradicts",
      "stance": "contradicts",
      "reliability": "High" | "Medium" | "Reference"
    }
  ],
  "webResearchSummary": "2-sentence summary of what live web verification found"
}`;

  const parts: string[] = [
    `Active Input Combination: ${input.combination}`,
    input.extractedClaims.length > 0
      ? `Extracted Claims to Verify:\n- ${input.extractedClaims.join('\n- ')}`
      : 'No explicit textual claims extracted; investigate visual/URL context if available.',
  ];
  if (input.captionText) parts.push(`Original Caption/Text: """${input.captionText}"""`);
  if (input.visualSummary) parts.push(`Visual Context Summary: ${input.visualSummary}`);
  if (input.ocrText && input.ocrText.length > 0) {
    parts.push(`Visible Text (OCR) in Image: ${input.ocrText.join(' | ')}`);
  }
  if (input.urlFindings && !input.urlFindings.skipped) {
    parts.push(
      input.urlFindings.accessible
        ? `Submitted Webpage: ${input.urlFindings.finalUrl} (${input.urlFindings.title || 'Untitled'})`
        : `Submitted Webpage (inaccessible): ${input.urlFindings.finalUrl} — ${input.urlFindings.accessError || 'Could not retrieve.'}`
    );
  }

  const result = await invokeGeminiJson({
    contentBlocks: [{ type: 'text', text: parts.join('\n\n') }],
    systemInstruction,
    useGoogleSearch: true,
    thinkingLevel: 'low',
  });

  if (result.searchQuotaExceeded) {
    const sanitizedParsed: Record<string, unknown> = {
      ...result.json,
      supportingEvidence: [],
      contradictingEvidence: [],
      claims: Array.isArray(result.json.claims)
        ? result.json.claims.map((c) =>
            c && typeof c === 'object'
              ? { ...(c as Record<string, unknown>), supportingSources: [] }
              : c
          )
        : [],
    };
    return { parsed: sanitizedParsed, groundedSources: [], searchQuotaExceeded: true };
  }

  return {
    parsed: result.json,
    groundedSources: result.groundedSources,
    searchQuotaExceeded: false,
  };
}

// ---------------------------------------------------------------------------
// Agent 6 & 7: Historical Image + Geolocation Investigation Agents (Stage 3)
// ---------------------------------------------------------------------------
export interface HistoricalAndGeoInput {
  hasImage: boolean;
  visualSummary: string;
  landmarksAndGeoClues: string[];
  ocrText: string[];
  exifGpsPresent: boolean;
  exifGpsSummary: string;
  exifDate?: string;
  claimedLocations: string[];
  claimedDates: string[];
  captionText?: string;
}

export async function runHistoricalImageAgent(input: HistoricalAndGeoInput): Promise<{
  parsed: Record<string, unknown>;
  groundedSources: GroundedSource[];
  searchQuotaExceeded: boolean;
}> {
  const systemInstruction = `You are the Historical Image Investigation Agent inside an AI-Powered Multimodal Misinformation Detection and Fact Verification System.
Use live Google Search to investigate whether the depicted scene, landmark, event, or caption corresponds to an older archived incident, stock/travel photograph, or recycled viral image.
STRICT RULES:
- Never fabricate reverse-image matches or fake archive URLs. Only cite real URLs returned by Google Search.
- If no exact prior publication of the image is found, state that honestly and explain what contextual timeline indicators exist.

Return ONLY valid JSON (no markdown fences):
{
  "earlierAppearancesFound": true | false,
  "reuseAssessment": "Concise 1-2 sentence assessment of whether the image appears recycled, older, synthetic, or consistent with the stated timeframe",
  "similarityInfo": "Description of any similar archived events, landmarks, or viral variants found via search (or note that pixel-level reverse index was not matched)",
  "historicalDates": ["YYYY or YYYY-MM-DD of relevant earlier events if retrieved"],
  "references": [
    {
      "title": "Exact retrieved article or archive title",
      "publisher": "Publisher",
      "date": "Publication date if known",
      "url": "Exact URL from Google Search",
      "note": "How this historical reference relates to the image or claim"
    }
  ]
}`;

  const prompt = [
    `Visual Scene Summary: ${input.visualSummary}`,
    input.landmarksAndGeoClues.length > 0
      ? `Landmarks & Geographic Clues: ${input.landmarksAndGeoClues.join('; ')}`
      : 'Landmarks: None explicitly identified.',
    input.ocrText.length > 0 ? `OCR Text: ${input.ocrText.join(' | ')}` : '',
    input.exifDate ? `EXIF Capture Date: ${input.exifDate}` : 'EXIF Date: Not embedded.',
    input.claimedDates.length > 0 ? `Claimed Dates/Timeframe: ${input.claimedDates.join(', ')}` : '',
    input.captionText ? `Caption: """${input.captionText}"""` : '',
    'Investigate via Google Search whether this depicted scene or viral claim matches an earlier event, recurring hoax, or older photograph.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const result = await invokeGeminiJson({
    contentBlocks: [{ type: 'text', text: prompt }],
    systemInstruction,
    useGoogleSearch: true,
    thinkingLevel: 'minimal',
  });

  if (result.searchQuotaExceeded) {
    return {
      parsed: {
        ...result.json,
        earlierAppearancesFound: false,
        references: [],
      },
      groundedSources: [],
      searchQuotaExceeded: true,
    };
  }

  return {
    parsed: result.json,
    groundedSources: result.groundedSources,
    searchQuotaExceeded: false,
  };
}

export async function runGeolocationAgent(input: HistoricalAndGeoInput): Promise<{
  parsed: Record<string, unknown>;
}> {
  const systemInstruction = `You are the Geolocation Investigation Agent inside an AI-Powered Multimodal Misinformation Detection and Fact Verification System.
Compare available EXIF GPS findings, visual landmarks, architectural style, signage, license plates, vegetation/climate cues, and any claimed locations in the text.
Return ONLY valid JSON (no markdown fences):
{
  "gpsAvailable": true | false,
  "gpsSummary": "Clear statement of embedded EXIF GPS findings",
  "identifiedClues": ["geographical or architectural clue 1", "clue 2"],
  "claimedLocation": "Location claimed in caption/text, or 'None specified'",
  "locationComparison": "2-sentence comparison of visual/GPS geographical cues against the claimed location",
  "inconsistencies": ["specific geographical mismatch if any, else empty array"]
}`;

  const prompt = [
    `EXIF GPS Present: ${input.exifGpsPresent ? 'Yes' : 'No'}`,
    `EXIF GPS Summary: ${input.exifGpsSummary}`,
    input.hasImage ? `Visual Scene Summary: ${input.visualSummary}` : 'No image provided.',
    input.landmarksAndGeoClues.length > 0
      ? `Visual Landmarks & Geo Clues: ${input.landmarksAndGeoClues.join('; ')}`
      : 'Visual Geo Clues: None detected.',
    input.ocrText.length > 0 ? `Visible Signage / OCR: ${input.ocrText.join(' | ')}` : '',
    input.claimedLocations.length > 0
      ? `Claimed Locations in Text: ${input.claimedLocations.join(', ')}`
      : 'Claimed Locations in Text: None specified.',
    input.captionText ? `Caption: """${input.captionText}"""` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const result = await invokeGeminiJson({
    contentBlocks: [{ type: 'text', text: prompt }],
    systemInstruction,
    useGoogleSearch: false,
    thinkingLevel: 'minimal',
  });

  return { parsed: result.json };
}

// ---------------------------------------------------------------------------
// Agent 8 & 9: Cross-Verification + Verdict & Reasoning Synthesis (Stage 4)
// ---------------------------------------------------------------------------
export interface SynthesisAgentInput {
  combination: InputCombination;
  hasImage: boolean;
  hasText: boolean;
  hasUrl: boolean;
  metadataSummary?: string;
  visualFindings?: Record<string, unknown>;
  nlpFindings?: Record<string, unknown>;
  webFindings?: Record<string, unknown>;
  historicalFindings?: Record<string, unknown>;
  geoFindings?: Record<string, unknown>;
  groundedSourceCount: number;
}

export async function runCrossVerificationAndVerdictAgent(input: SynthesisAgentInput): Promise<{
  parsed: Record<string, unknown>;
}> {
  const systemInstruction = `You are the Cross-Verification and Verdict Synthesis Agent inside an AI-Powered Multimodal Misinformation Detection and Fact Verification System.
Synthesize all prior agent findings into a calibrated, explainable final verdict.

STRICT CALIBRATION GUARDRAILS:
1. Choose EXACTLY ONE verdict:
   - "TRUE": Reliable independent evidence supports the claims and visual context.
   - "MISLEADING": Genuine elements are presented in incorrect context, exaggerated, missing crucial framing, wrong location/date, or partially false.
   - "FALSE": Reliable evidence directly contradicts the factual claims or proves fabricated context.
   - "INSUFFICIENT EVIDENCE": Evidence is unavailable, conflicting, unverifiable, or lacks testable claims.
2. NEVER classify an image as "FALSE" solely because EXIF/C2PA metadata is missing or because visual synthetic indicators exist without corroborating factual contradiction.
3. "evidenceSupportScore" (0-100) reflects the quality, relevance, and consistency of supporting evidence (NOT probability of truth).
4. Clearly separate agreements between agents, contradictions between findings, missing information, and unresolved claims.

Return ONLY valid JSON (no markdown fences):
{
  "verdict": "TRUE" | "MISLEADING" | "FALSE" | "INSUFFICIENT EVIDENCE",
  "verdictHeadline": "Concise 5-10 word verdict headline",
  "evidenceSupportScore": 0-100,
  "misinformationScore": 0-100,
  "confidenceLevel": "High" | "Medium" | "Low",
  "confidenceNote": "Brief 5-10 word explanation of confidence",
  "summary": "3-4 sentence clear, evidence-backed final explanation of why this verdict was reached.",
  "keySignals": ["Concise decisive finding 1", "Finding 2", "Finding 3"],
  "crossVerification": {
    "imageMatchesCaption": "Consistent" | "Partially Consistent" | "Inconsistent" | "Not Applicable",
    "eventConsistency": "Does visual evidence align with the described event?",
    "locationTimelineConsistency": "Do geographic and timeline clues align?",
    "unsupportedCaptionClaims": ["Unsupported claims in caption"],
    "incorrectContextRisk": "Risk assessment of out-of-context reuse",
    "agreements": ["Finding where multiple agents agree"],
    "contradictions": ["Specific contradiction between visual/geo/web/caption agents"],
    "missingInformation": ["Key missing data such as original file EXIF or named source"],
    "unresolvedClaims": ["Claims that could not be conclusively confirmed or refuted"]
  },
  "signalMatrix": [
    { "label": "Evidence Support Strength", "probability": 0-100, "category": "authentic" },
    { "label": "Factual / Context Distortion Risk", "probability": 0-100, "category": "risk" },
    { "label": "Visual / Synthetic Anomaly Signal", "probability": 0-100, "category": "neutral" }
  ],
  "modelCandidates": [
    { "name": "Verified / Organic Origin", "probability": 0-100 },
    { "name": "Out-of-Context / Misleading Framing", "probability": 0-100 },
    { "name": "Generative / Synthetic Manipulation", "probability": 0-100 }
  ],
  "limitations": ["Explicit limitation or uncertainty note 1", "Limitation 2"]
}`;

  const payloadSummary = JSON.stringify(
    {
      combination: input.combination,
      hasImage: input.hasImage,
      hasText: input.hasText,
      hasUrl: input.hasUrl,
      metadataSummary: input.metadataSummary,
      groundedSourceCount: input.groundedSourceCount,
      visualFindings: input.visualFindings ?? null,
      nlpFindings: input.nlpFindings ?? null,
      webFindings: input.webFindings ?? null,
      historicalFindings: input.historicalFindings ?? null,
      geoFindings: input.geoFindings ?? null,
    },
    null,
    2
  ).slice(0, 14000);

  const result = await invokeGeminiJson({
    contentBlocks: [
      {
        type: 'text',
        text: `Synthesize the following specialized agent outputs into a cross-verification assessment and final calibrated verdict:\n\n${payloadSummary}`,
      },
    ],
    systemInstruction,
    useGoogleSearch: false,
    thinkingLevel: 'low',
  });

  return { parsed: result.json };
}

// Backwards-compatible single-shot export (preserved for any direct callers)
export interface GeminiVerificationInput {
  combination: InputCombination;
  image?: VisualAgentInput;
  text?: string;
  urlFindings?: UrlAnalysisFindings;
  urlExtractedText?: string;
}

export async function runMultimodalVerification(input: GeminiVerificationInput) {
  const visual = input.image ? (await runVisualIntelligenceAgent(input.image)).parsed : {};
  const nlp =
    input.text || (input.urlFindings && input.urlFindings.accessible)
      ? (
          await runNlpClaimExtractionAgent({
            captionText: input.text,
            urlFindings: input.urlFindings,
            urlExtractedText: input.urlExtractedText,
          })
        ).parsed
      : {};
  const extractedClaims = Array.isArray(nlp.extractedClaims)
    ? nlp.extractedClaims.map((c) => String(c))
    : [];
  const web = await runWebResearchAgent({
    combination: input.combination,
    captionText: input.text,
    extractedClaims,
    visualSummary: typeof visual.contextSummary === 'string' ? visual.contextSummary : undefined,
    urlFindings: input.urlFindings,
  });
  const synthesis = await runCrossVerificationAndVerdictAgent({
    combination: input.combination,
    hasImage: Boolean(input.image),
    hasText: Boolean(input.text),
    hasUrl: Boolean(input.urlFindings && !input.urlFindings.skipped),
    metadataSummary: input.image?.metadataSummary,
    visualFindings: visual,
    nlpFindings: nlp,
    webFindings: web.parsed,
    groundedSourceCount: web.groundedSources.length,
  });
  return {
    rawText: JSON.stringify({
      ...synthesis.parsed,
      imageAnalysis: visual,
      captionAnalysis: nlp,
      claims: web.parsed.claims,
      supportingEvidence: web.parsed.supportingEvidence,
      contradictingEvidence: web.parsed.contradictingEvidence,
    }),
    groundedSources: web.groundedSources,
  };
}
