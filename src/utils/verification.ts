import type {
  GroundedSource,
  ModalityType,
  PrimaryVerdict,
  VerdictSeverity,
  VerificationReport,
} from '../types/verification.ts';

export function clampScore(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function extractDomain(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return rawUrl.slice(0, 40);
  }
}

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateAuthForm(input: {
  mode: 'login' | 'signup';
  name?: string;
  email: string;
  password: string;
}): { valid: boolean; errors: { name?: string; email?: string; password?: string } } {
  const errors: { name?: string; email?: string; password?: string } = {};
  const email = input.email.trim();
  const password = input.password;

  if (input.mode === 'signup') {
    const name = (input.name ?? '').trim();
    if (name.length < 2) {
      errors.name = 'Please enter your full name (at least 2 characters).';
    }
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address (e.g., name@domain.com).';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters long.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function classifySeverity(
  aiScore: number,
  misinformationScore: number,
  explicit?: string
): VerdictSeverity {
  if (explicit === 'high_risk' || explicit === 'caution' || explicit === 'verified') {
    return explicit;
  }
  const peak = Math.max(aiScore, misinformationScore);
  if (peak >= 65) return 'high_risk';
  if (peak >= 35) return 'caution';
  return 'verified';
}

export function describeEvidenceBand(score: number): string {
  if (score >= 75) return 'Strong supporting evidence';
  if (score >= 50) return 'Moderate or partial support';
  if (score >= 25) return 'Weak support / conflicting cues';
  return 'Contradicted by retrieved evidence';
}

export function describeRiskBand(score: number, kind: 'ai' | 'misinfo'): string {
  if (kind === 'ai') {
    if (score >= 75) return 'Strong synthetic indicators';
    if (score >= 45) return 'Moderate visual anomalies';
    if (score >= 20) return 'Minor editing or compression';
    return 'No strong synthetic signal';
  }
  if (score >= 75) return 'High misinformation risk';
  if (score >= 45) return 'Needs context or verification';
  if (score >= 20) return 'Low distortion risk';
  return 'Consistent with retrieved sources';
}

export function formatVerdictLabel(verdict: PrimaryVerdict): string {
  switch (verdict) {
    case 'TRUE':
      return 'TRUE';
    case 'MISLEADING':
      return 'MISLEADING';
    case 'FALSE':
      return 'FALSE';
    default:
      return 'INSUFFICIENT EVIDENCE';
  }
}

export function extractJsonFromModelText(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Empty model response');
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      const sliced = candidate.slice(start, end + 1);
      const parsed = JSON.parse(sliced);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    }
  }

  throw new Error('Model returned non-JSON analysis output');
}

export function deduplicateSources(sources: GroundedSource[]): GroundedSource[] {
  const seen = new Set<string>();
  const result: GroundedSource[] = [];
  for (const src of sources) {
    const cleanUrl = (src.url ?? '').trim();
    if (!isValidHttpUrl(cleanUrl) || seen.has(cleanUrl)) continue;
    seen.add(cleanUrl);
    const domain = extractDomain(cleanUrl);
    result.push({
      url: cleanUrl,
      title: (src.title ?? '').trim() || domain,
      publisher: (src.publisher ?? '').trim() || domain,
      publishedDate: src.publishedDate?.trim() || undefined,
      domain,
      snippet: src.snippet?.trim() || undefined,
      stance: src.stance,
    });
  }
  return result;
}

export function filterReports(
  reports: VerificationReport[],
  query: string,
  modalityFilter: 'all' | ModalityType
): VerificationReport[] {
  const q = query.trim().toLowerCase();
  return reports.filter((report) => {
    if (modalityFilter !== 'all' && report.modality !== modalityFilter) {
      return false;
    }
    if (!q) return true;
    return (
      report.id.toLowerCase().includes(q) ||
      report.contentLabel.toLowerCase().includes(q) ||
      report.verdict.toLowerCase().includes(q) ||
      report.verdictHeadline.toLowerCase().includes(q) ||
      report.summary.toLowerCase().includes(q) ||
      (report.submittedText ?? '').toLowerCase().includes(q) ||
      (report.submittedUrl ?? '').toLowerCase().includes(q)
    );
  });
}

export type ArchiveDateFilter = 'all' | 'today' | '7d' | '30d';
export type ArchiveSortOrder = 'newest' | 'oldest';

export function filterAndSortArchiveReports(
  reports: VerificationReport[],
  options: {
    query: string;
    verdict: 'all' | PrimaryVerdict;
    dateRange: ArchiveDateFilter;
    modality?: 'all' | ModalityType;
    sort: ArchiveSortOrder;
    nowMs?: number;
  }
): VerificationReport[] {
  const now = options.nowMs ?? Date.now();
  const base = filterReports(reports, options.query, options.modality ?? 'all');

  const filtered = base.filter((report) => {
    if (options.verdict !== 'all' && report.verdict !== options.verdict) {
      return false;
    }
    if (options.dateRange !== 'all') {
      const ts = new Date(report.createdAt).getTime();
      if (Number.isNaN(ts)) return false;
      const ageMs = now - ts;
      if (options.dateRange === 'today' && ageMs > 24 * 60 * 60 * 1000) return false;
      if (options.dateRange === '7d' && ageMs > 7 * 24 * 60 * 60 * 1000) return false;
      if (options.dateRange === '30d' && ageMs > 30 * 24 * 60 * 60 * 1000) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    const ta = new Date(a.createdAt).getTime() || 0;
    const tb = new Date(b.createdAt).getTime() || 0;
    return options.sort === 'newest' ? tb - ta : ta - tb;
  });
}

export function formatReportDate(isoString: string): { date: string; time: string } {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    return { date: 'December 22, 2026', time: '08:54 PM' };
  }
  const date = d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const time = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return { date, time };
}

export function buildMarkdownExport(report: VerificationReport): string {
  const { date, time } = formatReportDate(report.createdAt);
  const lines: string[] = [
    `# VeriRadar Multimodal Verification Report`,
    ``,
    `- **Report ID:** ${report.id}`,
    `- **Analyzed:** ${date} at ${time}`,
    `- **Input Combination:** ${report.stats.pipelineMode}`,
    `- **Subject:** ${report.contentLabel}`,
    `- **Primary Verdict:** ${report.verdict}`,
    `- **Headline:** ${report.verdictHeadline}`,
    `- **Evidence Support Score:** ${report.evidenceSupportScore}/100 (measures evidence quality, relevance & consistency — not a calibrated probability of authenticity)`,
    `- **Confidence Level:** ${report.confidenceLevel}`,
    ``,
    `## Executive Explanation`,
    report.summary,
    ``,
  ];

  if (report.submittedText) {
    lines.push(`## Submitted Caption / Text`);
    lines.push(`> ${report.submittedText}`);
    lines.push(``);
  }

  if (report.submittedUrl) {
    lines.push(`## Submitted URL`);
    lines.push(`- ${report.submittedUrl}`);
    if (report.urlAnalysis && !report.urlAnalysis.skipped) {
      lines.push(`- **Accessible:** ${report.urlAnalysis.accessible ? 'Yes' : 'No'}`);
      if (report.urlAnalysis.title) lines.push(`- **Page Title:** ${report.urlAnalysis.title}`);
      if (report.urlAnalysis.publisher) lines.push(`- **Publisher:** ${report.urlAnalysis.publisher}`);
      if (report.urlAnalysis.publishedDate) lines.push(`- **Published Date:** ${report.urlAnalysis.publishedDate}`);
      if (report.urlAnalysis.accessError) lines.push(`- **Access Error:** ${report.urlAnalysis.accessError}`);
    }
    lines.push(``);
  }

  if (report.imageAnalysis && !report.imageAnalysis.skipped) {
    lines.push(`## Image Analysis Findings`);
    lines.push(report.imageAnalysis.contextSummary);
    if (report.imageAnalysis.objectsAndScenes.length > 0) {
      lines.push(`- **Objects & Scenes:** ${report.imageAnalysis.objectsAndScenes.join(', ')}`);
    }
    if (report.imageAnalysis.extractedOcrText.length > 0) {
      lines.push(`- **Extracted OCR Text:** ${report.imageAnalysis.extractedOcrText.join(' | ')}`);
    }
    if (report.imageAnalysis.landmarksAndGeoClues.length > 0) {
      lines.push(`- **Landmarks & Geo Clues:** ${report.imageAnalysis.landmarksAndGeoClues.join(', ')}`);
    }
    if (report.imageAnalysis.visualInconsistencies.length > 0) {
      lines.push(`- **Visual Inconsistencies:** ${report.imageAnalysis.visualInconsistencies.join('; ')}`);
    }
    if (report.imageAnalysis.syntheticIndicators.length > 0) {
      lines.push(`- **Synthetic Indicators:** ${report.imageAnalysis.syntheticIndicators.join('; ')}`);
    }
    lines.push(`- **Metadata Findings:** ${report.metadataFindings.title} — ${report.metadataFindings.detail}`);
    lines.push(``);
  }

  if (report.historicalImageAnalysis && !report.historicalImageAnalysis.skipped) {
    lines.push(`## Historical Image Investigation`);
    lines.push(`- **Reuse Assessment:** ${report.historicalImageAnalysis.reuseAssessment}`);
    lines.push(`- **Similarity Info:** ${report.historicalImageAnalysis.similarityInfo}`);
    if (report.historicalImageAnalysis.historicalDates.length > 0) {
      lines.push(`- **Historical Dates:** ${report.historicalImageAnalysis.historicalDates.join(', ')}`);
    }
    lines.push(``);
  }

  if (report.geolocationAnalysis && !report.geolocationAnalysis.skipped) {
    lines.push(`## Geolocation Investigation`);
    lines.push(`- **GPS Metadata:** ${report.geolocationAnalysis.gpsSummary}`);
    if (report.geolocationAnalysis.claimedLocation) {
      lines.push(`- **Claimed Location:** ${report.geolocationAnalysis.claimedLocation}`);
    }
    lines.push(`- **Location Comparison:** ${report.geolocationAnalysis.locationComparison}`);
    if (report.geolocationAnalysis.inconsistencies.length > 0) {
      lines.push(`- **Inconsistencies:** ${report.geolocationAnalysis.inconsistencies.join('; ')}`);
    }
    lines.push(``);
  }

  if (report.crossVerification && !report.crossVerification.skipped) {
    lines.push(`## Cross-Verification`);
    lines.push(`- **Alignment:** ${report.crossVerification.imageMatchesCaption}`);
    lines.push(`- **Event Consistency:** ${report.crossVerification.eventConsistency}`);
    lines.push(`- **Location / Timeline Consistency:** ${report.crossVerification.locationTimelineConsistency}`);
    lines.push(`- **Out-of-Context Risk:** ${report.crossVerification.incorrectContextRisk}`);
    if (report.crossVerification.agreements && report.crossVerification.agreements.length > 0) {
      lines.push(`- **Agreements:** ${report.crossVerification.agreements.join('; ')}`);
    }
    if (report.crossVerification.contradictions && report.crossVerification.contradictions.length > 0) {
      lines.push(`- **Contradictions:** ${report.crossVerification.contradictions.join('; ')}`);
    }
    if (report.crossVerification.missingInformation && report.crossVerification.missingInformation.length > 0) {
      lines.push(`- **Missing Information:** ${report.crossVerification.missingInformation.join('; ')}`);
    }
    lines.push(``);
  }

  if (report.claims.length > 0) {
    lines.push(`## Claim Verification Breakdown`);
    for (const c of report.claims) {
      lines.push(`- **[${c.verdict} · ${c.confidence}%]** ${c.claim}`);
      lines.push(`  - ${c.explanation}`);
    }
    lines.push(``);
  }

  if (report.supportingEvidence.length > 0) {
    lines.push(`## Supporting Evidence`);
    for (const e of report.supportingEvidence) {
      lines.push(`- [${e.title}](${e.url}) — ${e.publisher}${e.publishedDate ? ` (${e.publishedDate})` : ''}: ${e.relevantInfo}`);
    }
    lines.push(``);
  }

  if (report.contradictingEvidence.length > 0) {
    lines.push(`## Contradicting Evidence`);
    for (const e of report.contradictingEvidence) {
      lines.push(`- [${e.title}](${e.url}) — ${e.publisher}${e.publishedDate ? ` (${e.publishedDate})` : ''}: ${e.relevantInfo}`);
    }
    lines.push(``);
  }

  if (report.groundedSources.length > 0) {
    lines.push(`## Retrieved Web Sources`);
    for (const s of report.groundedSources) {
      lines.push(`- [${s.title}](${s.url}) (${s.publisher || s.domain})`);
    }
    lines.push(``);
  }

  if (report.limitations.length > 0) {
    lines.push(`## Limitations & Methodology Notes`);
    for (const lim of report.limitations) {
      lines.push(`- ${lim}`);
    }
    lines.push(``);
  }

  lines.push(`---`);
  lines.push(`*Disclaimer: VeriRadar evidence-support scores reflect evidence quality, relevance, and consistency — not definitive legal proof.*`);
  return lines.join('\n');
}
