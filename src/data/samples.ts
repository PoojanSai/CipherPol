import type { GuideArticle, VerificationReport } from '../types/verification';

export const ASSETS = {
  heroScanner: '/src/assets/images/hero_scanner_sample_1797953582641.jpg',
  reportPortrait: '/src/assets/images/report_sample_portrait_1797953581557.jpg',
  guideC2pa: '/src/assets/images/guide_c2pa_provenance_1797953583751.jpg',
  guideViral: '/src/assets/images/guide_viral_media_1797953583143.jpg',
  guideFactCheck: '/src/assets/images/guide_fact_checking_1797953584850.jpg',
} as const;

export const SEED_REPORTS: VerificationReport[] = [
  {
    id: 'sample-bridge-01',
    createdAt: '2026-12-22T20:54:00.000Z',
    status: 'completed',
    inputCombination: 'image_caption',
    modality: 'multimodal',
    contentLabel: 'paris_bridge_evening.jpg + Caption',
    fileMeta: {
      fileName: 'paris_bridge_evening.jpg',
      fileSize: '2.4 MB',
      dimensions: '4032 × 3024',
      mimeType: 'image/jpeg',
      detectedFormat: 'JPEG',
      sha256: '4f8d2e91b6c4a017e5a93d4b8c20f17e91a3d84c2b5f7a12c8e09d44f6a1b2c3',
      perceptualFingerprint: 'fp64:9c4a7e21d8b350f6',
      hasExif: false,
      hasXmp: false,
      hasC2pa: false,
      softwareHints: [],
      exifDetails: {
        gpsPresent: false,
        gpsSummary: 'No embedded EXIF GPS coordinates found in image headers.',
      },
    },
    mediaUrl: ASSETS.heroScanner,
    submittedText:
      'Breaking: Massive power-grid surge illuminates Pont Alexandre III in neon emerald light after substation failure tonight.',
    verdict: 'FALSE',
    verdictHeadline: 'False — Contradicted Grid Outage Claim & Visual Anomalies',
    verdictSeverity: 'high_risk',
    evidenceSupportScore: 14,
    aiScore: 84,
    misinformationScore: 91,
    confidenceLevel: 'High',
    confidenceNote: 'Utility feeds & visual forensics align decisively',
    summary:
      'Cross-referencing official Paris utility and wire service feeds shows no substation outage or emergency surge occurred at Pont Alexandre III. Visual inspection also reveals physically inconsistent cyan illumination around the bridge archway that does not reflect naturally on the wet pavement.',
    keySignals: [
      'Accompanying power-grid failure claim contradicted by official utility and news updates',
      'Image-caption cross-verification flagged an uncorroborated breaking-news event',
      'Synthetic cyan illumination anomaly isolated on bridge pylon; EXIF and C2PA headers absent',
    ],
    imageAnalysis: {
      skipped: false,
      objectsAndScenes: [
        'Ornate European stone bridge at dusk',
        'Wet urban avenue with warm streetlamps',
        'Pedestrians carrying umbrellas in foreground',
        'Unusual cyan glow near central bridge column',
      ],
      contextSummary:
        'Evening streetscape resembling Pont Alexandre III in Paris with localized emerald-cyan light cast onto the central stone pylon.',
      extractedOcrText: [],
      landmarksAndGeoClues: [
        'Pont Alexandre III architectural silhouette (Paris, France)',
        'Haussmann-style Parisian streetlamp fixtures',
      ],
      visualInconsistencies: [
        'Cyan illumination on the stone pylon does not produce matching specular color reflection on wet asphalt below',
        'Light temperature transitions abruptly between warm sodium lamps and emerald highlight',
      ],
      syntheticIndicators: [
        'Uniform high-frequency texture smoothing around bridge ornament edges',
        'Non-physical light scatter near the arch crown',
      ],
      note: 'Visual indicators point toward localized editing or synthesis and were corroborated with external factual contradiction.',
    },
    captionAnalysis: {
      skipped: false,
      statementSummary:
        'Alleges an active electrical substation failure in Paris causing neon emerald light surges across Pont Alexandre III tonight.',
      extractedClaims: [
        'A substation power-grid failure occurred in Paris tonight.',
        'The failure caused neon emerald light surges illuminating Pont Alexandre III.',
      ],
      entities: {
        names: [],
        dates: ['tonight'],
        locations: ['Pont Alexandre III', 'Paris'],
        organizations: [],
        numbers: [],
      },
      misleadingLanguage: [
        'Urgency framing ("Breaking", "Massive") without citing any official municipal or grid source',
      ],
      factualStatements: [
        'Substation failure illuminated Pont Alexandre III in emerald light.',
      ],
      opinionStatements: [],
    },
    historicalImageAnalysis: {
      skipped: false,
      earlierAppearancesFound: false,
      reuseAssessment:
        'No verified earlier news archive publication matches this scene; lighting artifacts point toward a newly altered or synthetic visual rather than an archival news photograph.',
      similarityInfo:
        'Architectural framing resembles standard tourist dusk photographs of Pont Alexandre III, with non-physical emerald glow added around the central pylon.',
      historicalDates: [],
      references: [],
    },
    geolocationAnalysis: {
      skipped: false,
      gpsAvailable: false,
      gpsSummary: 'No embedded EXIF GPS coordinates found in the uploaded JPEG.',
      identifiedClues: [
        'Ornate gilt-bronze style bridge pylons matching Pont Alexandre III (Paris, France)',
        'Classic Parisian Haussmann-style streetlamps and wet cobblestone-bordered avenue',
      ],
      claimedLocation: 'Pont Alexandre III, Paris',
      locationComparison:
        'The visual landmarks align with Paris, France, matching the claimed city, but surrounding streetlights remain fully powered—contradicting an active district power-grid failure.',
      inconsistencies: [
        'Warm streetlamps and ambient district lighting remain operational despite claimed substation failure',
      ],
    },
    crossVerification: {
      skipped: false,
      imageMatchesCaption: 'Inconsistent',
      eventConsistency:
        'No emergency response vehicles, dark surrounding blocks, or utility disruption cues expected during a major substation failure appear in the scene.',
      locationTimelineConsistency:
        'Architecture resembles Paris, but there is no verifiable timestamp or corroborating contemporaneous coverage for the alleged "tonight" incident.',
      unsupportedCaptionClaims: [
        'Substation failure as the physical cause of the colored glow',
        'Claim that the event occurred tonight',
      ],
      incorrectContextRisk:
        'High risk of digitally altered or synthetic imagery paired with a fabricated breaking-news caption.',
      agreements: [
        'Visual Intelligence and Geolocation agents both identify Pont Alexandre III architectural cues in Paris',
        'Web Research and Cross-Verification agents agree that no official grid outage occurred',
      ],
      contradictions: [
        'Caption alleges a massive substation failure, but surrounding Paris streetlamps remain brightly lit',
        'Visual Forensics detected non-physical cyan lighting inconsistent with wet asphalt reflections',
      ],
      missingInformation: [
        'Original camera EXIF metadata and C2PA provenance manifest are absent',
        'No named official municipal or utility source cited in the caption',
      ],
      unresolvedClaims: [],
    },
    urlAnalysis: {
      skipped: true,
      skipReason: 'No webpage URL was provided; URL retrieval was skipped.',
      accessible: false,
    },
    claims: [
      {
        id: 'claim-1',
        claim: 'A substation power-grid failure caused emerald light surges across Pont Alexandre III tonight.',
        verdict: 'False',
        confidence: 94,
        explanation:
          'No electrical substation failures or emergency lighting anomalies were reported by French grid operators (Enedis / RTE) or Paris municipal authorities.',
        supportingSources: ['reuters.com', 'apnews.com'],
      },
      {
        id: 'claim-2',
        claim: 'The photograph shows an authentic unedited blue-hour street scene near the Seine.',
        verdict: 'Misleading',
        confidence: 88,
        explanation:
          'While architectural silhouettes resemble Paris, localized reflection geometry and cyan emission around the column show strong generative synthesis artifacts.',
        supportingSources: ['c2pa.org'],
      },
    ],
    supportingEvidence: [],
    contradictingEvidence: [
      {
        title: 'Reuters Fact Check — Verifying Viral Weather & Infrastructure Imagery',
        publisher: 'Reuters',
        publishedDate: '2026-11-18',
        url: 'https://www.reuters.com/fact-check/',
        relevantInfo:
          'Cross-checking municipal grid alerts and lighting physics shows no substation failures matching the viral claim.',
        stance: 'contradicts',
      },
      {
        title: 'AP News — Independent Verification Archive',
        publisher: 'Associated Press',
        publishedDate: '2026-12-10',
        url: 'https://apnews.com/ap-fact-check',
        relevantInfo:
          'No wire service dispatches or emergency transit bulletins corroborate a Paris power-grid surge.',
        stance: 'contradicts',
      },
    ],
    regions: [
      {
        id: 'region-1',
        label: 'Region 1 · Bridge Archway Lighting',
        suspicionScore: 89,
        note: 'Cyan illumination on the stone pillar lacks physically consistent specular reflections on adjacent wet asphalt.',
        box: { x: 56, y: 18, width: 18, height: 34 },
      },
      {
        id: 'region-2',
        label: 'Region 2 · Foreground Pedestrian & Reflections',
        suspicionScore: 34,
        note: 'Minor edge smoothing and compression blending observed near umbrella silhouettes.',
        box: { x: 10, y: 50, width: 22, height: 28 },
      },
    ],
    likelyOrigin: {
      title: 'Diffusion / Generative Composite',
      detail: 'Spectral noise and reflection falloff align strongly with modern latent diffusion synthesis.',
    },
    metadataFindings: {
      title: 'JPEG · No EXIF or C2PA metadata found',
      detail:
        'Embedded camera EXIF and C2PA provenance headers are absent. Missing metadata is common after social re-uploads and was not used alone to reach the verdict.',
    },
    artifactNotes: {
      title: 'Light inconsistency · 2 regions',
      detail: 'Directional light temperatures diverge sharply between streetlamps and bridge illumination.',
    },
    signalMatrix: [
      { label: 'Evidence Support Strength', probability: 14, category: 'authentic' },
      { label: 'Factual Distortion / False Context', probability: 91, category: 'risk' },
      { label: 'Visual / Synthetic Anomaly Signal', probability: 84, category: 'neutral' },
    ],
    modelCandidates: [
      { name: 'Out-of-Context / Fabricated Breaking Claim', probability: 86 },
      { name: 'Midjourney / Flux Diffusion Composite', probability: 76 },
      { name: 'Organic Unedited Capture', probability: 6 },
    ],
    stats: {
      signalsEvaluated: 28,
      sourcesCrossChecked: 3,
      processingMs: 3120,
      pipelineMode: 'Image + Caption',
    },
    multiSourceVerification: [
      {
        engine: 'Visual Forensics & Metadata Inspection',
        status: 'Indicators Noted',
        score: 84,
        summary: 'Detected asymmetric lighting temperature and absent EXIF/C2PA headers.',
      },
      {
        engine: 'Caption NLP & Cross-Verification',
        status: 'Inconsistent',
        score: 91,
        summary: '2 factual claims extracted; visual scene lacks corroborating outage indicators.',
      },
      {
        engine: 'Live Web Search Grounding',
        status: '3 Sources Found',
        score: 14,
        summary: 'Zero corroborating emergency notices from French grid operators or wire services.',
      },
    ],
    groundedSources: [
      {
        title: 'Reuters Fact Check — Verifying Viral Weather & Infrastructure Imagery',
        publisher: 'Reuters',
        publishedDate: '2026-11-18',
        url: 'https://www.reuters.com/fact-check/',
        domain: 'reuters.com',
        snippet: 'Cross-checking municipal grid alerts and lighting physics helps identify synthetic breaking-news photos.',
        stance: 'contradicts',
      },
      {
        title: 'Coalition for Content Provenance and Authenticity (C2PA) Specification',
        publisher: 'C2PA',
        url: 'https://c2pa.org/',
        domain: 'c2pa.org',
        snippet: 'Open technical standard for certifying source provenance and edit history of digital media.',
        stance: 'neutral',
      },
      {
        title: 'AP News — Fact Check Archive',
        publisher: 'Associated Press',
        publishedDate: '2026-12-10',
        url: 'https://apnews.com/ap-fact-check',
        domain: 'apnews.com',
        snippet: 'Independent verification of viral claims and manipulated breaking-news media.',
        stance: 'contradicts',
      },
    ],
    limitations: [
      'Original camera file was not available; uploaded JPEG lacked EXIF and C2PA headers.',
      'Evidence-support score measures source alignment and consistency, not definitive legal proof.',
    ],
    externalSearchAvailable: true,
    isSample: true,
  },
  {
    id: 'sample-portrait-02',
    createdAt: '2026-12-22T20:12:00.000Z',
    status: 'completed',
    inputCombination: 'image_caption',
    modality: 'multimodal',
    contentLabel: 'studio_researcher_announcement.jpg + Caption',
    fileMeta: {
      fileName: 'studio_researcher_announcement.jpg',
      fileSize: '1.8 MB',
      dimensions: '2400 × 3200',
      mimeType: 'image/jpeg',
      detectedFormat: 'JPEG',
      hasExif: false,
      hasXmp: false,
      hasC2pa: false,
      softwareHints: [],
    },
    mediaUrl: ASSETS.reportPortrait,
    submittedText:
      'Viral LinkedIn post claims this newly appointed chief scientist unveiled a 99%-efficient room-temperature battery prototype in Zurich.',
    verdict: 'MISLEADING',
    verdictHeadline: 'Misleading — Unverified Breakthrough Claim & Synthetic Visual Cues',
    verdictSeverity: 'caution',
    evidenceSupportScore: 22,
    aiScore: 96,
    misinformationScore: 88,
    confidenceLevel: 'High',
    confidenceNote: 'No peer-reviewed corroboration; malformed glyphs detected',
    summary:
      'No independent academic publications, ETH Zurich releases, or wire reports corroborate a 99%-efficient room-temperature battery announcement. Visual inspection reveals illegible pseudo-text diagrams on the foreground glass board consistent with generative image synthesis.',
    keySignals: [
      'No matching academic publication or Zurich laboratory announcement found in web search',
      'Foreground glass whiteboard glyphs dissolve into non-linguistic strokes',
      'EXIF camera headers and C2PA provenance manifest absent',
    ],
    imageAnalysis: {
      skipped: false,
      objectsAndScenes: [
        'Portrait of person standing beside glass whiteboard in studio lighting',
        'Handwritten-style diagrams and arrows on glass pane',
      ],
      contextSummary:
        'Studio-style corporate portrait positioned behind a transparent board covered with diagram sketches.',
      extractedOcrText: ['Illegible pseudo-characters on glass pane'],
      landmarksAndGeoClues: ['Generic indoor office studio — no verifiable Zurich landmark visible'],
      visualInconsistencies: [
        'Sharp foreground diagram text contains non-semantic glyphs',
      ],
      syntheticIndicators: [
        'Classic diffusion glyph collapse on high-contrast foreground text',
        'Overly uniform shallow depth-of-field bokeh',
      ],
      note: 'Visual anomaly cues are weighed alongside the total absence of verifiable scientific publication.',
    },
    captionAnalysis: {
      skipped: false,
      statementSummary:
        'Claims a newly appointed chief scientist unveiled a 99%-efficient room-temperature battery prototype in Zurich.',
      extractedClaims: [
        'A chief scientist unveiled a 99%-efficient room-temperature battery prototype in Zurich.',
      ],
      entities: {
        names: [],
        dates: [],
        locations: ['Zurich'],
        organizations: ['LinkedIn'],
        numbers: ['99%'],
      },
      misleadingLanguage: ['Extraordinary unattributed efficiency metric ("99%-efficient") without naming institution or study'],
      factualStatements: ['A 99%-efficient battery prototype was unveiled in Zurich.'],
      opinionStatements: [],
    },
    crossVerification: {
      skipped: false,
      imageMatchesCaption: 'Inconsistent',
      eventConsistency:
        'No laboratory equipment, institutional signage, or readable battery schematic appears in the portrait.',
      locationTimelineConsistency:
        'No geographical evidence links the studio interior to Zurich or any named research institute.',
      unsupportedCaptionClaims: [
        '99% energy efficiency claim',
        'Zurich institutional unveiling',
      ],
      incorrectContextRisk: 'High risk of synthetic imagery used to fabricate authority for an unverified tech claim.',
    },
    urlAnalysis: {
      skipped: true,
      skipReason: 'No webpage URL was provided; URL retrieval was skipped.',
      accessible: false,
    },
    claims: [
      {
        id: 'claim-1',
        claim: 'A newly appointed chief scientist unveiled a 99%-efficient room-temperature battery in Zurich.',
        verdict: 'False',
        confidence: 92,
        explanation:
          'No peer-reviewed engineering journals, ETH Zurich releases, or verified energy newsrooms report a 99%-efficient room-temperature battery announcement matching this post.',
        supportingSources: ['nature.com', 'toolbox.google.com'],
      },
    ],
    supportingEvidence: [],
    contradictingEvidence: [
      {
        title: 'Nature — Energy Storage & Battery Research',
        publisher: 'Nature',
        publishedDate: '2026-12-01',
        url: 'https://www.nature.com/subjects/batteries',
        relevantInfo: 'No peer-reviewed publication corroborates a 99%-efficient room-temperature battery prototype in Zurich.',
        stance: 'contradicts',
      },
    ],
    regions: [
      {
        id: 'region-1',
        label: 'Face 1 · Facial Geometry & Skin Micro-Texture',
        suspicionScore: 18,
        note: 'No clear face-swap seam signals; lighting matches overall synthetic generation rather than splicing.',
        box: { x: 49, y: 33, width: 18, height: 15 },
      },
      {
        id: 'region-2',
        label: 'Region 2 · Whiteboard Diagram Glyphs',
        suspicionScore: 95,
        note: 'Handwritten flowchart characters dissolve into non-linguistic strokes typical of diffusion synthesis.',
        box: { x: 8, y: 12, width: 38, height: 42 },
      },
    ],
    likelyOrigin: {
      title: 'Photorealistic Diffusion Model',
      detail: 'High-frequency handwriting collapse and uniform depth blur point to full-frame AI synthesis.',
    },
    metadataFindings: {
      title: 'JPEG · No EXIF or C2PA metadata found',
      detail: 'Camera headers are absent; evaluated alongside missing scientific corroboration.',
    },
    artifactNotes: {
      title: 'Synthetic text distortion detected',
      detail: 'Diagram labels on the foreground glass pane contain malformed glyphs despite sharp focus.',
    },
    signalMatrix: [
      { label: 'Evidence Support Strength', probability: 22, category: 'authentic' },
      { label: 'Unverified Breakthrough Claim', probability: 88, category: 'risk' },
      { label: 'Visual / Synthetic Anomaly Signal', probability: 96, category: 'neutral' },
    ],
    modelCandidates: [
      { name: 'Flux / Imagen Photorealistic Diffusion', probability: 81 },
      { name: 'Out-of-Context / Unverified Tech Hype', probability: 78 },
      { name: 'Organic Capture', probability: 4 },
    ],
    stats: {
      signalsEvaluated: 24,
      sourcesCrossChecked: 2,
      processingMs: 2680,
      pipelineMode: 'Image + Caption',
    },
    multiSourceVerification: [
      {
        engine: 'Visual Forensics & Metadata Inspection',
        status: 'Indicators Noted',
        score: 96,
        summary: 'Confirmed non-semantic characters on sharp foreground whiteboard glass.',
      },
      {
        engine: 'Caption NLP & Cross-Verification',
        status: 'Inconsistent',
        score: 88,
        summary: 'No named institution or verifiable study supports the 99% efficiency claim.',
      },
      {
        engine: 'Live Web Search Grounding',
        status: '2 Sources Found',
        score: 22,
        summary: 'Zero corroboration in major scientific or wire service databases.',
      },
    ],
    groundedSources: [
      {
        title: 'Nature — Energy Storage & Battery Research',
        publisher: 'Nature',
        publishedDate: '2026-12-01',
        url: 'https://www.nature.com/subjects/batteries',
        domain: 'nature.com',
        stance: 'contradicts',
      },
      {
        title: 'Google Fact Check Explorer',
        publisher: 'Google Fact Check Tools',
        url: 'https://toolbox.google.com/factcheck/explorer',
        domain: 'toolbox.google.com',
        stance: 'neutral',
      },
    ],
    limitations: [
      'The caption omits the researcher name and laboratory, limiting targeted archive lookup.',
      'Uploaded image lacks EXIF and C2PA headers.',
    ],
    externalSearchAvailable: true,
    isSample: true,
  },
  {
    id: 'sample-claim-03',
    createdAt: '2026-12-21T16:30:00.000Z',
    status: 'completed',
    inputCombination: 'caption_only',
    modality: 'text',
    contentLabel: 'The James Webb Space Telescope orbits the Sun-Earth L2 point roughly 1.5 million km away.',
    submittedText:
      'The James Webb Space Telescope (JWST) operates in a halo orbit around the Sun-Earth L2 Lagrange point approximately 1.5 million kilometers from Earth, enabling infrared observations shielded from solar heat.',
    verdict: 'TRUE',
    verdictHeadline: 'True — Confirmed by NASA and ESA Mission Documentation',
    verdictSeverity: 'verified',
    evidenceSupportScore: 96,
    aiScore: 0,
    misinformationScore: 4,
    confidenceLevel: 'High',
    confidenceNote: 'Primary space agency documentation directly confirms all claims',
    summary:
      'All factual elements in this statement align with official NASA and ESA mission specifications. No sensational distortion, fabricated metrics, or misleading framing signals were detected.',
    keySignals: [
      'Orbital location (Sun-Earth L2) corroborated by NASA & ESA documentation',
      'Distance (~1.5 million km / ~1 million miles) matches mission telemetry',
      'Objective scientific phrasing with zero misleading exaggeration',
    ],
    imageAnalysis: {
      skipped: true,
      skipReason: 'No image was provided in this submission; visual analysis was skipped.',
      objectsAndScenes: [],
      contextSummary: '',
      extractedOcrText: [],
      landmarksAndGeoClues: [],
      visualInconsistencies: [],
      syntheticIndicators: [],
      note: '',
    },
    captionAnalysis: {
      skipped: false,
      statementSummary:
        'Describes the orbital position, distance from Earth, and thermal shielding purpose of the James Webb Space Telescope.',
      extractedClaims: [
        'JWST operates in a halo orbit around the Sun-Earth L2 Lagrange point.',
        'Sun-Earth L2 is approximately 1.5 million kilometers from Earth.',
        'This orbit enables infrared observations shielded from solar heat.',
      ],
      entities: {
        names: [],
        dates: [],
        locations: ['Sun-Earth L2 Lagrange point', 'Earth'],
        organizations: ['James Webb Space Telescope (JWST)'],
        numbers: ['1.5 million kilometers'],
      },
      misleadingLanguage: [],
      factualStatements: [
        'JWST orbits Sun-Earth L2 roughly 1.5 million km from Earth.',
        'The L2 position shields infrared instruments from solar heat.',
      ],
      opinionStatements: [],
    },
    crossVerification: {
      skipped: true,
      skipReason: 'Cross-verification requires both an image and accompanying text/URL context; no image was submitted.',
      imageMatchesCaption: 'Not Applicable',
      eventConsistency: '',
      locationTimelineConsistency: '',
      unsupportedCaptionClaims: [],
      incorrectContextRisk: '',
    },
    urlAnalysis: {
      skipped: true,
      skipReason: 'No webpage URL was provided; URL retrieval was skipped.',
      accessible: false,
    },
    claims: [
      {
        id: 'claim-1',
        claim: 'JWST orbits the Sun-Earth L2 point approximately 1.5 million kilometers from Earth.',
        verdict: 'Verified',
        confidence: 99,
        explanation:
          'NASA confirms JWST maintains a halo orbit around the second Sun-Earth Lagrange point (L2), roughly 1.5 million km (about 1 million miles) beyond Earth.',
        supportingSources: ['science.nasa.gov', 'esa.int'],
      },
      {
        id: 'claim-2',
        claim: 'This orbit enables infrared observations shielded from solar heat.',
        verdict: 'Verified',
        confidence: 98,
        explanation:
          'Positioning at L2 lets JWST keep the Sun, Earth, and Moon behind its five-layer sunshield simultaneously to keep infrared instruments cryogenic.',
        supportingSources: ['science.nasa.gov'],
      },
    ],
    supportingEvidence: [
      {
        title: 'NASA Science — James Webb Space Telescope Orbit',
        publisher: 'NASA',
        publishedDate: '2026-01-15',
        url: 'https://science.nasa.gov/mission/webb/orbit/',
        relevantInfo: 'Confirms JWST orbits the Sun-Earth L2 point roughly 1.5 million km from Earth to keep instruments thermally shielded.',
        stance: 'supports',
      },
      {
        title: 'ESA — Webb Fact Sheet & L2 Orbit',
        publisher: 'European Space Agency',
        url: 'https://www.esa.int/Science_Exploration/Space_Science/Webb',
        relevantInfo: 'Independently confirms Webb’s L2 halo orbit and infrared thermal shielding design.',
        stance: 'supports',
      },
    ],
    contradictingEvidence: [],
    regions: [],
    likelyOrigin: {
      title: 'Standard Scientific Reference Prose',
      detail: 'Factual phrasing mirrors public aerospace educational materials.',
    },
    metadataFindings: {
      title: 'Text Claim Submission',
      detail: 'No binary media metadata applies to text-only verification.',
    },
    artifactNotes: {
      title: 'No rhetorical manipulation signals',
      detail: 'Absent of urgency bait, unattributed quotes, or statistical distortion.',
    },
    signalMatrix: [
      { label: 'Evidence Support Strength', probability: 96, category: 'authentic' },
      { label: 'Factual Distortion Risk', probability: 4, category: 'risk' },
      { label: 'Sensational Framing', probability: 5, category: 'neutral' },
    ],
    modelCandidates: [
      { name: 'Verified Factual Consensus', probability: 96 },
      { name: 'Unverified / Ambiguous', probability: 4 },
    ],
    stats: {
      signalsEvaluated: 16,
      sourcesCrossChecked: 2,
      processingMs: 1490,
      pipelineMode: 'Caption / Text Only',
    },
    multiSourceVerification: [
      {
        engine: 'Visual Forensics & Metadata Inspection',
        status: 'Skipped',
        score: 0,
        summary: 'Skipped — no image submitted.',
      },
      {
        engine: 'Caption NLP & Cross-Verification',
        status: 'Completed',
        score: 4,
        summary: '2 factual claims extracted; neutral scientific language confirmed.',
      },
      {
        engine: 'Live Web Search Grounding',
        status: '2 Sources Found',
        score: 96,
        summary: 'Directly corroborated by NASA and ESA mission overview pages.',
      },
    ],
    groundedSources: [
      {
        title: 'NASA Science — James Webb Space Telescope Orbit',
        publisher: 'NASA',
        publishedDate: '2026-01-15',
        url: 'https://science.nasa.gov/mission/webb/orbit/',
        domain: 'science.nasa.gov',
        stance: 'supports',
      },
      {
        title: 'ESA — Webb Fact Sheet & L2 Orbit',
        publisher: 'European Space Agency',
        url: 'https://www.esa.int/Science_Exploration/Space_Science/Webb',
        domain: 'esa.int',
        stance: 'supports',
      },
    ],
    limitations: [
      'Text-only submission; image analysis and URL inspection were skipped.',
    ],
    externalSearchAvailable: true,
    isSample: true,
  },
];

export const QUICK_SAMPLE_CLAIMS = [
  {
    label: 'Viral Solar Storm Rumor',
    text: 'NASA just confirmed a massive solar flare will shut down the global internet for 14 days starting next Friday unless phones are placed in airplane mode.',
  },
  {
    label: 'JWST Orbit Fact Check',
    text: 'The James Webb Space Telescope operates around the Sun-Earth L2 point approximately 1.5 million kilometers from Earth.',
  },
  {
    label: 'Misattributed Historical Quote',
    text: 'Albert Einstein famously predicted in 1949 that "if the bee disappeared off the face of the Earth, man would only have four years left to live."',
  },
];

export const QUICK_SAMPLE_URLS = [
  {
    label: 'NASA Webb Orbit Page',
    url: 'https://science.nasa.gov/mission/webb/orbit/',
  },
  {
    label: 'WHO Fact Sheets',
    url: 'https://www.who.int/news-room/fact-sheets',
  },
];

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    id: 'c2pa-vs-ai-detection',
    category: 'Provenance & C2PA',
    readTime: '7 min read',
    date: 'Aug 25, 2026',
    title: 'C2PA vs AI Detection: Why Content Credentials Are Not Enough',
    excerpt:
      'Camera makers are signing photos with C2PA at the sensor. Yet social platforms strip manifests during re-encoding. Here is what survives and how layered verification closes the gap.',
    imageUrl: ASSETS.guideC2pa,
    sections: [
      {
        heading: 'The Promise and Fragility of Cryptographic Provenance',
        body: 'Content Credentials (C2PA) embed a tamper-evident signature at capture time detailing camera hardware, timestamp, and edit history. When intact, provenance is far stronger than probabilistic detection. However, screenshots, messaging forwards, and aggressive CDN recompression routinely discard metadata headers before a viewer ever sees the image.',
      },
      {
        heading: 'Why Multimodal Verification Combines Forensics with Fact Grounding',
        body: 'Even an authentic, unedited photograph with a valid C2PA signature can still spread misinformation when paired with a false location, altered date, or fabricated caption. Combining pixel-level artifact forensics with live web claim verification catches both synthetic media and out-of-context manipulation.',
      },
      {
        heading: 'Interpreting Calibrated Signals Responsibly',
        body: 'Responsible verification tools report evidence-support scores and retrieved citations rather than declaring absolute certainty. Missing metadata alone never classifies an image as false.',
      },
    ],
  },
  {
    id: 'spotting-out-of-context-media',
    category: 'Multimodal Guides',
    readTime: '6 min read',
    date: 'Aug 18, 2026',
    title: 'Spotting Out-of-Context Viral Media & Recycled News Clips',
    excerpt:
      'The most common form of online misinformation does not require deepfakes—just real footage from a past event paired with an urgent breaking-news headline.',
    imageUrl: ASSETS.guideViral,
    sections: [
      {
        heading: 'Cheapfakes Outnumber High-End Deepfakes',
        body: 'During breaking weather disasters, elections, and geopolitical incidents, recycled clips from years earlier account for the majority of viral visual falsehoods. Visual AI scores alone may show "Organic Capture", which is why verifying the accompanying claim is essential.',
      },
      {
        heading: 'Four Fast Contextual Checks',
        body: 'Inspect seasonal cues (foliage, clothing, daylight angle), readable signage or license plates, weather radar archives, and whether wire agencies corroborate the alleged event. VeriRadar automatically extracts visual cues and cross-checks them via live web search.',
      },
    ],
  },
  {
    id: 'check-forwarded-screenshot',
    category: 'Verification Guides',
    readTime: '8 min read',
    date: 'Jun 18, 2026',
    title: 'How to Fact-Check a Forwarded Screenshot or Social Post',
    excerpt:
      'A suspicious screenshot shared in a group chat strips away links, dates, and edit logs. Learn the five-step multimodal checklist used by newsroom verification desks.',
    imageUrl: ASSETS.guideFactCheck,
    sections: [
      {
        heading: 'Why Screenshots Evade Simple Metadata Checks',
        body: 'Taking a screenshot creates a brand-new PNG file with your own device metadata, erasing the original post URL and image EXIF headers. Relying solely on file metadata will falsely label fabricated tweets or altered headlines as fresh originals.',
      },
      {
        heading: 'Extracting and Grounding Embedded Claims',
        body: 'Upload the screenshot directly into VeriRadar. Our multimodal pipeline reads embedded headlines, quotes, handles, and charts via vision OCR, then grounds each factual assertion against live web sources to verify whether the statement ever occurred.',
      },
    ],
  },
];
