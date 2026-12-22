export type ModalityType = 'image' | 'video' | 'text' | 'url' | 'multimodal';
export type PrimaryVerdict = 'TRUE' | 'MISLEADING' | 'FALSE' | 'INSUFFICIENT EVIDENCE';
export type VerdictSeverity = 'high_risk' | 'caution' | 'verified';
export type ConfidenceLevel = 'High' | 'Medium' | 'Low';
export type ClaimVerdict = 'False' | 'Misleading' | 'Unverified' | 'Verified';
export type SourceReliabilityTier = 'High' | 'Medium' | 'Reference';

export type InputCombination =
  | 'image_only'
  | 'image_caption'
  | 'caption_only'
  | 'url_only'
  | 'url_caption'
  | 'image_url'
  | 'image_url_caption';

export type AgentExecutionState = 'pending' | 'processing' | 'completed' | 'failed' | 'skipped';

export type PipelineStageNumber = 1 | 2 | 3 | 4;

export type AgentId =
  | 'input_extraction'
  | 'image_forensics'
  | 'visual_intelligence'
  | 'nlp_claim_extraction'
  | 'web_research'
  | 'historical_image'
  | 'geolocation'
  | 'cross_verification'
  | 'verdict_reasoning'
  | 'report_generation';

export interface PipelineStageRecord {
  stageNumber: PipelineStageNumber;
  title: string;
  description: string;
  status: AgentExecutionState;
  startedAt?: string;
  completedAt?: string;
}

export interface AgentExecutionRecord {
  id: AgentId;
  order: number;
  name: string;
  stageNumber: PipelineStageNumber;
  status: AgentExecutionState;
  message: string;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
}

export interface GroundedSource {
  title: string;
  publisher: string;
  publishedDate?: string;
  url: string;
  domain: string;
  snippet?: string;
  stance?: 'supports' | 'contradicts' | 'neutral';
  reliability?: SourceReliabilityTier;
}

export interface ClaimCheck {
  id: string;
  claim: string;
  verdict: ClaimVerdict;
  confidence: number;
  explanation: string;
  supportingSources: string[];
}

export interface DetectedRegion {
  id: string;
  label: string;
  suspicionScore: number;
  note: string;
  box?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface SignalMetric {
  label: string;
  probability: number;
  category: 'risk' | 'neutral' | 'authentic';
}

export interface ModelCandidate {
  name: string;
  probability: number;
}

export interface CrossCheckEngine {
  engine: string;
  status: string;
  score: number;
  summary: string;
}

export interface ImageAnalysisFindings {
  skipped: boolean;
  skipReason?: string;
  objectsAndScenes: string[];
  contextSummary: string;
  extractedOcrText: string[];
  landmarksAndGeoClues: string[];
  visualInconsistencies: string[];
  syntheticIndicators: string[];
  note: string;
}

export interface CaptionAnalysisFindings {
  skipped: boolean;
  skipReason?: string;
  statementSummary: string;
  extractedClaims: string[];
  entities: {
    names: string[];
    dates: string[];
    locations: string[];
    organizations: string[];
    numbers: string[];
  };
  misleadingLanguage: string[];
  factualStatements: string[];
  opinionStatements: string[];
}

export interface HistoricalImageFindings {
  skipped: boolean;
  skipReason?: string;
  earlierAppearancesFound: boolean;
  reuseAssessment: string;
  similarityInfo: string;
  historicalDates: string[];
  references: Array<{
    title: string;
    publisher: string;
    date?: string;
    url: string;
    note: string;
  }>;
}

export interface GeolocationFindings {
  skipped: boolean;
  skipReason?: string;
  gpsAvailable: boolean;
  gpsSummary: string;
  identifiedClues: string[];
  claimedLocation: string;
  locationComparison: string;
  inconsistencies: string[];
}

export interface CrossVerificationFindings {
  skipped: boolean;
  skipReason?: string;
  imageMatchesCaption: 'Consistent' | 'Partially Consistent' | 'Inconsistent' | 'Not Applicable';
  eventConsistency: string;
  locationTimelineConsistency: string;
  unsupportedCaptionClaims: string[];
  incorrectContextRisk: string;
  agreements?: string[];
  contradictions?: string[];
  missingInformation?: string[];
  unresolvedClaims?: string[];
}

export interface UrlAnalysisFindings {
  skipped: boolean;
  skipReason?: string;
  accessible: boolean;
  accessError?: string;
  finalUrl?: string;
  title?: string;
  publisher?: string;
  publishedDate?: string;
  extractedExcerpt?: string;
  ogImageUrl?: string;
  claimSummary?: string;
}

export interface EvidenceEntry {
  title: string;
  publisher: string;
  publishedDate?: string;
  url: string;
  relevantInfo: string;
  stance: 'supports' | 'contradicts' | 'neutral';
  reliability?: SourceReliabilityTier;
}

export interface ExifExtractedDetails {
  cameraMake?: string;
  cameraModel?: string;
  dateTimeOriginal?: string;
  gpsPresent?: boolean;
  gpsSummary?: string;
}

export interface VerificationReport {
  id: string;
  ownerId?: string;
  createdAt: string;
  status?: 'completed';
  inputCombination: InputCombination;
  modality: ModalityType;
  contentLabel: string;
  fileMeta?: {
    fileName?: string;
    fileSize?: string;
    dimensions?: string;
    mimeType?: string;
    detectedFormat?: string;
    sha256?: string;
    perceptualFingerprint?: string;
    hasExif?: boolean;
    hasXmp?: boolean;
    hasC2pa?: boolean;
    softwareHints?: string[];
    exifDetails?: ExifExtractedDetails;
  };
  mediaUrl?: string;
  submittedText?: string;
  submittedUrl?: string;
  verdict: PrimaryVerdict;
  verdictHeadline: string;
  verdictSeverity: VerdictSeverity;
  evidenceSupportScore: number;
  aiScore: number;
  misinformationScore: number;
  confidenceLevel: ConfidenceLevel;
  confidenceNote: string;
  summary: string;
  keySignals: string[];
  imageAnalysis: ImageAnalysisFindings;
  captionAnalysis: CaptionAnalysisFindings;
  historicalImageAnalysis?: HistoricalImageFindings;
  geolocationAnalysis?: GeolocationFindings;
  crossVerification: CrossVerificationFindings;
  urlAnalysis: UrlAnalysisFindings;
  claims: ClaimCheck[];
  supportingEvidence: EvidenceEntry[];
  contradictingEvidence: EvidenceEntry[];
  regions: DetectedRegion[];
  likelyOrigin: {
    title: string;
    detail: string;
  };
  metadataFindings: {
    title: string;
    detail: string;
  };
  artifactNotes: {
    title: string;
    detail: string;
  };
  signalMatrix: SignalMetric[];
  modelCandidates: ModelCandidate[];
  stats: {
    signalsEvaluated: number;
    sourcesCrossChecked: number;
    processingMs: number;
    pipelineMode: string;
  };
  multiSourceVerification: CrossCheckEngine[];
  agentExecutionLedger?: AgentExecutionRecord[];
  groundedSources: GroundedSource[];
  limitations: string[];
  externalSearchAvailable: boolean;
  isSample?: boolean;
  scenarioCategory?: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  providerId: string;
  plan: 'free' | 'pro';
  signedInAt: string;
}

export interface AnalyzeRequestPayload {
  modality?: ModalityType;
  text?: string;
  url?: string;
  fileName?: string;
  fileSize?: string;
  dimensions?: string;
  mimeType?: string;
  mediaBase64?: string;
  /** Optional PNG conversion for BMP/TIFF visual analysis while keeping original bytes for metadata inspection */
  modelImageBase64?: string;
  modelMimeType?: string;
  scenarioCategory?: string;
}

export interface AnalysisJobStatus {
  id: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  stage: string;
  activeStageNumber: PipelineStageNumber;
  stages: PipelineStageRecord[];
  agents: AgentExecutionRecord[];
  createdAt: string;
  completedAt?: string;
  error?: string;
  report?: VerificationReport;
}

export type ScenarioCategory =
  | 'Old Images as Recent Events'
  | 'Genuine Images with False Captions'
  | 'AI-Generated Images'
  | 'Manipulated Photographs'
  | 'Incorrect Locations'
  | 'Misleading News & Social Claims'
  | 'Out of Original Context';

export interface MisinformationScenario {
  id: string;
  title: string;
  category: ScenarioCategory;
  imageUrl?: string;
  imageFileName?: string;
  exampleCaption: string;
  exampleUrl?: string;
  explanation: string;
  whatToWatchFor: string[];
  inputCombinationLabel: string;
  isSimulatedExample: true;
}

export interface ScenarioPrefill {
  scenarioId: string;
  title: string;
  category: ScenarioCategory;
  imageUrl?: string;
  imageFileName?: string;
  caption?: string;
  url?: string;
}

export interface GuideArticle {
  id: string;
  category: string;
  readTime: string;
  date: string;
  title: string;
  excerpt: string;
  imageUrl: string;
  sections: Array<{
    heading: string;
    body: string;
  }>;
}
