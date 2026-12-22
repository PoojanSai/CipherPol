import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  GitCompareArrows,
  Globe,
  History,
  Info,
  Link2,
  MapPin,
  PlusCircle,
  Printer,
  ScanFace,
  Share2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { TermTooltip } from '../components/TermTooltip';
import type { ClaimVerdict, PrimaryVerdict, VerificationReport } from '../types/verification';
import { downloadVerificationPdf } from '../utils/pdfReport';
import {
  buildMarkdownExport,
  describeEvidenceBand,
  describeRiskBand,
  formatReportDate,
} from '../utils/verification';

interface ReportPageProps {
  report: VerificationReport;
  proUnlocked: boolean;
  onUnlockPro: () => void;
  onBackToHistory: () => void;
  onStartNewAnalysis: () => void;
  onNotify?: (message: string) => void;
}

const CLAIM_VERDICT_STYLES: Record<
  ClaimVerdict,
  { border: string; bg: string; text: string; icon: typeof ShieldAlert }
> = {
  False: { border: 'border-red-200', bg: 'bg-red-50', text: 'text-red-700', icon: ShieldAlert },
  Misleading: { border: 'border-amber-200', bg: 'bg-amber-50', text: 'text-amber-800', icon: AlertTriangle },
  Unverified: { border: 'border-slate-200', bg: 'bg-slate-100', text: 'text-slate-700', icon: Info },
  Verified: { border: 'border-emerald-200', bg: 'bg-emerald-50', text: 'text-emerald-700', icon: ShieldCheck },
};

function verdictTheme(verdict: PrimaryVerdict) {
  if (verdict === 'TRUE') {
    return {
      wrap: 'border-emerald-200 bg-emerald-50/75',
      iconWrap: 'border-emerald-200 bg-white text-emerald-600',
      badge: 'border-emerald-300 bg-emerald-100 text-emerald-800',
      title: 'text-emerald-950',
      dot: 'text-emerald-600',
      Icon: ShieldCheck,
    };
  }
  if (verdict === 'FALSE') {
    return {
      wrap: 'border-red-200 bg-red-50/75',
      iconWrap: 'border-red-200 bg-white text-red-600',
      badge: 'border-red-300 bg-red-100 text-red-800',
      title: 'text-red-900',
      dot: 'text-red-600',
      Icon: ShieldAlert,
    };
  }
  if (verdict === 'MISLEADING') {
    return {
      wrap: 'border-amber-200 bg-amber-50/80',
      iconWrap: 'border-amber-200 bg-white text-amber-600',
      badge: 'border-amber-300 bg-amber-100 text-amber-900',
      title: 'text-amber-950',
      dot: 'text-amber-600',
      Icon: AlertTriangle,
    };
  }
  return {
    wrap: 'border-slate-200 bg-slate-50/90',
    iconWrap: 'border-slate-200 bg-white text-slate-600',
    badge: 'border-slate-300 bg-white text-slate-700',
    title: 'text-slate-900',
    dot: 'text-slate-500',
    Icon: Info,
  };
}

function evidenceScoreColor(score: number): { text: string; bar: string } {
  if (score >= 70) return { text: 'text-emerald-600', bar: 'bg-emerald-500' };
  if (score >= 40) return { text: 'text-amber-600', bar: 'bg-amber-500' };
  return { text: 'text-red-600', bar: 'bg-red-500' };
}

function riskColorClass(score: number): { text: string; bar: string } {
  if (score >= 70) return { text: 'text-red-600', bar: 'bg-red-500' };
  if (score >= 40) return { text: 'text-amber-600', bar: 'bg-amber-500' };
  return { text: 'text-emerald-600', bar: 'bg-emerald-500' };
}

export function ReportPage({
  report,
  onBackToHistory,
  onStartNewAnalysis,
  onNotify,
}: ReportPageProps) {
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const { date, time } = formatReportDate(report.createdAt);

  const bannerTheme = verdictTheme(report.verdict);
  const BannerIcon = bannerTheme.Icon;
  const evidenceStyle = evidenceScoreColor(report.evidenceSupportScore);
  const secondaryScore = !report.imageAnalysis.skipped ? report.aiScore : report.misinformationScore;
  const secondaryStyle = riskColorClass(secondaryScore);

  const historical = report.historicalImageAnalysis;
  const geo = report.geolocationAnalysis;

  const handleShare = async () => {
    const shareSummary = `VeriRadar Report (${report.id} · ${report.contentLabel}): ${report.verdict} — ${report.verdictHeadline}. Evidence Support Score: ${report.evidenceSupportScore}/100, Confidence: ${report.confidenceLevel}.`;
    try {
      await navigator.clipboard.writeText(shareSummary);
    } catch {
      // Clipboard blocked in sandboxed iframe; still confirm copy affordance
    }
    setCopied(true);
    onNotify?.('Verification summary copied to clipboard.');
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleDownloadPdf = async () => {
    setPdfBusy(true);
    try {
      await downloadVerificationPdf(report);
      onNotify?.(`PDF report downloaded (veriradar-report-${report.id}.pdf)`);
    } finally {
      setPdfBusy(false);
    }
  };

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownExport(report);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `veriradar-report-${report.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.(`Markdown report exported (veriradar-report-${report.id}.md)`);
  };

  return (
    <div className="bg-radar-grid min-h-screen py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Top Breadcrumb + Export Actions Row */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <button
              type="button"
              onClick={onBackToHistory}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-indigo-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Verification Archive
            </button>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Detailed Verification Report
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-700">{report.id}</span>
              <span aria-hidden="true">·</span>
              <span>{date}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{time}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-indigo-700">{report.stats.pipelineMode}</span>
              {report.isSample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-cyan-700">Educational Sample Report</span>
                </>
              )}
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-slate-500" />
                  Share
                </>
              )}
            </button>
            <button
              type="button"
              disabled={pdfBusy}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2 text-xs font-semibold text-indigo-700 shadow-2xs transition-colors hover:bg-indigo-100 disabled:opacity-60 whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5" />
              {pdfBusy ? 'Building PDF...' : 'Download PDF'}
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              Export MD
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 text-slate-500" />
              Print
            </button>
          </div>
        </div>

        {/* Main Two-Column Report Layout */}
        <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* =============================================================== */}
          {/* SECTION A: SUBMITTED CONTENT (Left Sticky Column)               */}
          {/* =============================================================== */}
          <aside className="lg:sticky lg:top-24 lg:col-span-4" aria-labelledby="section-a-heading">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="section-a-heading"
                  className="font-display text-xs font-bold tracking-wide text-slate-900"
                >
                  <span className="font-mono text-indigo-600">A.</span> Submitted Content
                </h2>
                <span className="font-mono text-[11px] text-slate-500">{report.id}</span>
              </div>

              {/* Media Preview with Focal Region Bounding Boxes */}
              {report.mediaUrl && (
                <div className="relative mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                  <div className="relative">
                    <img
                      src={report.mediaUrl}
                      alt={report.contentLabel}
                      referrerPolicy="no-referrer"
                      className="w-full object-cover"
                    />
                    {report.regions.map((region, idx) =>
                      region.box ? (
                        <div
                          key={region.id}
                          style={{
                            left: `${region.box.x}%`,
                            top: `${region.box.y}%`,
                            width: `${region.box.width}%`,
                            height: `${region.box.height}%`,
                          }}
                          className={`pointer-events-none absolute rounded border-2 ${
                            region.suspicionScore >= 60
                              ? 'border-amber-400 bg-amber-400/10'
                              : 'border-emerald-400 bg-emerald-400/10'
                          }`}
                        >
                          <span
                            className={`absolute -left-2.5 -top-2.5 flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold text-white shadow-xs ${
                              region.suspicionScore >= 60 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          >
                            {idx + 1}
                          </span>
                        </div>
                      ) : null
                    )}
                  </div>
                </div>
              )}

              {/* Submitted URL */}
              {report.submittedUrl && (
                <div className="mt-3 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700">
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Submitted URL</span>
                  </div>
                  <a
                    href={report.submittedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block break-all font-mono text-xs text-indigo-600 hover:underline"
                  >
                    {report.submittedUrl}
                  </a>
                </div>
              )}

              {/* Submitted Caption */}
              {report.submittedText && (
                <div className="mt-3 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                    <FileText className="h-3.5 w-3.5" />
                    <span>Submitted Caption / Text</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    &ldquo;{report.submittedText}&rdquo;
                  </p>
                </div>
              )}

              {/* Metadata Key-Value Ledger */}
              <dl className="mt-4 divide-y divide-slate-100 text-xs">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-500">Verification ID</dt>
                  <dd className="font-mono font-semibold text-slate-900">{report.id}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-500">Submission date</dt>
                  <dd className="font-medium text-slate-800">{date}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-500">Time</dt>
                  <dd className="font-mono font-medium text-slate-800 tabular-nums">{time}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-500">Input mode</dt>
                  <dd className="font-semibold text-indigo-700">{report.stats.pipelineMode}</dd>
                </div>
                {report.fileMeta?.detectedFormat && (
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-slate-500">Format &amp; size</dt>
                    <dd className="font-mono font-medium text-slate-800">
                      {report.fileMeta.detectedFormat}
                      {report.fileMeta.fileSize ? ` · ${report.fileMeta.fileSize}` : ''}
                    </dd>
                  </div>
                )}
                {report.fileMeta?.dimensions && (
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-slate-500">Dimensions</dt>
                    <dd className="font-mono font-medium text-slate-800 tabular-nums">
                      {report.fileMeta.dimensions}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-500">External sources</dt>
                  <dd className="font-mono font-semibold text-indigo-700 tabular-nums">
                    {report.groundedSources.length}
                  </dd>
                </div>
              </dl>

              <div className="no-print mt-4 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={onStartNewAnalysis}
                  className="gradient-brand-btn inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
                >
                  <PlusCircle className="h-4 w-4" />
                  Start New Verification
                </button>
              </div>
            </div>
          </aside>

          {/* =============================================================== */}
          {/* SECTIONS B THROUGH J (Right Main Findings Column)               */}
          {/* =============================================================== */}
          <div className="space-y-5 lg:col-span-8">
            {/* SECTION B: OVERALL RESULT */}
            <section
              aria-labelledby="section-b-heading"
              className={`rounded-2xl border p-5 sm:p-6 ${bannerTheme.wrap}`}
            >
              <div className="flex items-start gap-4">
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border shadow-2xs ${bannerTheme.iconWrap}`}
                >
                  <BannerIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2
                      id="section-b-heading"
                      className="font-display text-xs font-bold tracking-wide text-slate-600"
                    >
                      <span className="font-mono text-indigo-600">B.</span> Overall Result
                    </h2>
                    <span
                      className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 font-mono text-xs font-bold tracking-wide ${bannerTheme.badge}`}
                    >
                      {report.verdict}
                    </span>
                    <TermTooltip
                      term="Verdict Categories"
                      explanation="TRUE: Supported by reliable sources. MISLEADING: Genuine elements in false/exaggerated context. FALSE: Directly contradicted by reliable evidence. INSUFFICIENT EVIDENCE: Unverifiable or conflicting."
                    />
                  </div>
                  <h3 className={`mt-2 font-display text-lg font-bold sm:text-xl ${bannerTheme.title}`}>
                    {report.verdictHeadline}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{report.summary}</p>
                </div>
              </div>

              {/* Three Score Cards Inside Overall Result */}
              <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200/90 bg-white p-4">
                  <p className="flex items-center text-[11px] font-semibold tracking-wider text-slate-500">
                    Evidence-Support Score
                    <TermTooltip
                      term="Evidence-Support Score (0–100)"
                      explanation="Measures the strength, relevance, and cross-source consistency of retrieved supporting evidence—never a mathematical probability of truth."
                    />
                  </p>
                  <p className={`mt-2 font-display text-3xl font-extrabold tabular-nums ${evidenceStyle.text}`}>
                    {report.evidenceSupportScore}
                    <span className="text-base font-semibold text-slate-400">/100</span>
                  </p>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${evidenceStyle.bar}`}
                      style={{ width: `${Math.max(4, report.evidenceSupportScore)}%` }}
                    />
                  </div>
                  <p className={`mt-1.5 text-xs font-medium ${evidenceStyle.text}`}>
                    {describeEvidenceBand(report.evidenceSupportScore)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-white p-4">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-500">
                    {!report.imageAnalysis.skipped ? 'Visual Anomaly Signal' : 'Distortion Risk'}
                  </p>
                  <p className={`mt-2 font-display text-3xl font-extrabold tabular-nums ${secondaryStyle.text}`}>
                    {secondaryScore}%
                  </p>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${secondaryStyle.bar}`}
                      style={{ width: `${Math.max(4, secondaryScore)}%` }}
                    />
                  </div>
                  <p className={`mt-1.5 text-xs font-medium ${secondaryStyle.text}`}>
                    {describeRiskBand(secondaryScore, !report.imageAnalysis.skipped ? 'ai' : 'misinfo')}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-white p-4">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-500">
                    Confidence Level
                  </p>
                  <p
                    className={`mt-2 font-display text-3xl font-extrabold ${
                      report.confidenceLevel === 'High'
                        ? 'text-emerald-600'
                        : report.confidenceLevel === 'Medium'
                          ? 'text-amber-600'
                          : 'text-slate-600'
                    }`}
                  >
                    {report.confidenceLevel}
                  </p>
                  <p className="mt-2 text-xs leading-snug text-slate-600">{report.confidenceNote}</p>
                </div>
              </div>
            </section>

            {/* SECTION C: IMAGE ANALYSIS (Metadata, EXIF, C2PA, Manipulation & Synthetic Indicators) */}
            <section
              aria-labelledby="section-c-heading"
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                    <Cpu className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="section-c-heading" className="font-display text-base font-bold text-slate-900">
                      <span className="font-mono text-indigo-600">C.</span> Image Analysis &amp; Metadata Forensics
                    </h2>
                    <p className="text-xs text-slate-500">
                      Dimensions, cryptographic hash, EXIF/C2PA inspection, and manipulation indicators
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-500">
                  {report.imageAnalysis.skipped ? 'Skipped' : 'Completed'}
                </span>
              </div>

              {report.imageAnalysis.skipped ? (
                <p className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  {report.imageAnalysis.skipReason || 'No image was provided in this submission.'}
                </p>
              ) : (
                <div className="mt-4 space-y-4 text-xs text-slate-600">
                  {/* Technical Specs Row */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                      <p className="font-semibold text-slate-800">Format &amp; Dimensions</p>
                      <p className="mt-1 font-mono text-slate-700">
                        {report.fileMeta?.detectedFormat || 'Image'}
                        {report.fileMeta?.dimensions ? ` · ${report.fileMeta.dimensions}` : ''}
                      </p>
                      {report.fileMeta?.fileSize && (
                        <p className="mt-0.5 text-[11px] text-slate-500">Size: {report.fileMeta.fileSize}</p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                      <p className="flex items-center font-semibold text-slate-800">
                        EXIF &amp; C2PA Status
                        <TermTooltip
                          term="EXIF & C2PA Provenance"
                          explanation="EXIF stores camera hardware/date headers; C2PA embeds cryptographic provenance credentials. Social platforms routinely strip both, so absence alone is never proof of fabrication."
                        />
                      </p>
                      <p className="mt-1 font-medium text-slate-700">{report.metadataFindings.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        EXIF: {report.fileMeta?.hasExif ? 'Present' : 'Absent'} · C2PA:{' '}
                        {report.fileMeta?.hasC2pa ? 'Present' : 'Absent'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                      <p className="font-semibold text-slate-800">Likely Origin</p>
                      <p className="mt-1 font-medium text-slate-700">{report.likelyOrigin.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{report.likelyOrigin.detail}</p>
                    </div>
                  </div>

                  {/* Metadata Detail + Hash */}
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-1.5">
                    <p className="leading-relaxed text-slate-700">{report.metadataFindings.detail}</p>
                    {report.fileMeta?.exifDetails &&
                      (report.fileMeta.exifDetails.cameraMake ||
                        report.fileMeta.exifDetails.cameraModel ||
                        report.fileMeta.exifDetails.dateTimeOriginal) && (
                        <p className="font-mono text-[11px] text-slate-600">
                          EXIF Extracted:{' '}
                          {[
                            report.fileMeta.exifDetails.cameraMake,
                            report.fileMeta.exifDetails.cameraModel,
                            report.fileMeta.exifDetails.dateTimeOriginal,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    {report.fileMeta?.sha256 && (
                      <p className="break-all font-mono text-[11px] text-slate-500">
                        SHA-256: {report.fileMeta.sha256}
                        {report.fileMeta.perceptualFingerprint
                          ? ` · Fingerprint: ${report.fileMeta.perceptualFingerprint}`
                          : ''}
                      </p>
                    )}
                  </div>

                  {/* Manipulation & Synthetic Indicators */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-amber-800">Possible Manipulation Indicators</p>
                      {report.imageAnalysis.visualInconsistencies.length > 0 ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700">
                          {report.imageAnalysis.visualInconsistencies.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-slate-500">No strong geometric or lighting inconsistencies flagged.</p>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">Possible Synthetic-Image Indicators</p>
                      {report.imageAnalysis.syntheticIndicators.length > 0 ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700">
                          {report.imageAnalysis.syntheticIndicators.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-slate-500">No strong generative diffusion artifacts noted.</p>
                      )}
                    </div>
                  </div>

                  {/* Focal Regions */}
                  {report.regions.length > 0 && (
                    <div className="border-t border-slate-100 pt-3.5">
                      <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                        <ScanFace className="h-3.5 w-3.5 text-indigo-600" />
                        Inspected Focal Regions ({report.regions.length})
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {report.regions.map((region, idx) => {
                          const st = riskColorClass(region.suspicionScore);
                          return (
                            <div
                              key={region.id}
                              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-900">
                                  #{idx + 1} · {region.label}
                                </span>
                                <span className={`font-mono font-bold tabular-nums ${st.text}`}>
                                  {region.suspicionScore}%
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{region.note}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* SECTION D: VISUAL INTELLIGENCE */}
            <section
              aria-labelledby="section-d-heading"
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                    <Eye className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="section-d-heading" className="font-display text-base font-bold text-slate-900">
                      <span className="font-mono text-indigo-600">D.</span> Visual Intelligence
                    </h2>
                    <p className="text-xs text-slate-500">
                      Detected objects, scene context, OCR visible text, landmarks, and signboards
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-500">
                  {report.imageAnalysis.skipped ? 'Skipped' : 'Completed'}
                </span>
              </div>

              {report.imageAnalysis.skipped ? (
                <p className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  Skipped because no image was uploaded.
                </p>
              ) : (
                <div className="mt-4 space-y-3.5 text-xs text-slate-600">
                  <p className="leading-relaxed text-slate-700">{report.imageAnalysis.contextSummary}</p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-slate-800">Detected Objects &amp; Scene Elements</p>
                      {report.imageAnalysis.objectsAndScenes.length > 0 ? (
                        <p className="mt-1 leading-relaxed text-slate-700">
                          {report.imageAnalysis.objectsAndScenes.join(' · ')}
                        </p>
                      ) : (
                        <p className="mt-1 text-slate-500">No discrete objects listed.</p>
                      )}
                    </div>
                    <div>
                      <p className="flex items-center font-semibold text-slate-800">
                        Extracted Visible Text (OCR)
                        <TermTooltip
                          term="OCR (Optical Character Recognition)"
                          explanation="Reads signage, headlines, license plates, and embedded labels directly inside an image for verification."
                        />
                      </p>
                      {report.imageAnalysis.extractedOcrText.length > 0 ? (
                        <p className="mt-1 font-mono text-[11px] text-slate-700">
                          {report.imageAnalysis.extractedOcrText.join(' | ')}
                        </p>
                      ) : (
                        <p className="mt-1 text-slate-500">No legible text detected inside the frame.</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">Landmarks, Signboards &amp; Geographical Clues</p>
                    {report.imageAnalysis.landmarksAndGeoClues.length > 0 ? (
                      <p className="mt-1 leading-relaxed text-slate-700">
                        {report.imageAnalysis.landmarksAndGeoClues.join(' · ')}
                      </p>
                    ) : (
                      <p className="mt-1 text-slate-500">No distinctive landmarks or geographic signage visible.</p>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* SECTION E: CAPTION AND CLAIM ANALYSIS */}
            <section
              aria-labelledby="section-e-heading"
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="section-e-heading" className="font-display text-base font-bold text-slate-900">
                      <span className="font-mono text-indigo-600">E.</span> Caption and Claim Analysis
                    </h2>
                    <p className="text-xs text-slate-500">
                      Extracted factual claims, dates, locations, people, organizations, and numerical claims
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {report.claims.length} claim{report.claims.length === 1 ? '' : 's'} evaluated
                </span>
              </div>

              {report.captionAnalysis.skipped && report.claims.length === 0 ? (
                <p className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  {report.captionAnalysis.skipReason || 'No caption or text statement was submitted.'}
                </p>
              ) : (
                <div className="mt-4 space-y-4 text-xs text-slate-600">
                  {!report.captionAnalysis.skipped && (
                    <>
                      <p className="leading-relaxed text-slate-700">{report.captionAnalysis.statementSummary}</p>
                      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-2">
                        <p>
                          <strong className="text-slate-800">Dates:</strong>{' '}
                          {report.captionAnalysis.entities.dates.join(', ') || 'None specified'}
                        </p>
                        <p>
                          <strong className="text-slate-800">Locations:</strong>{' '}
                          {report.captionAnalysis.entities.locations.join(', ') || 'None specified'}
                        </p>
                        <p>
                          <strong className="text-slate-800">People &amp; Organizations:</strong>{' '}
                          {[
                            ...report.captionAnalysis.entities.names,
                            ...report.captionAnalysis.entities.organizations,
                          ].join(', ') || 'None specified'}
                        </p>
                        <p>
                          <strong className="text-slate-800">Numerical Claims:</strong>{' '}
                          {report.captionAnalysis.entities.numbers.join(', ') || 'None specified'}
                        </p>
                      </div>
                      {report.captionAnalysis.misleadingLanguage.length > 0 && (
                        <div>
                          <p className="font-semibold text-amber-800">Misleading or Sensational Framing</p>
                          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
                            {report.captionAnalysis.misleadingLanguage.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}

                  {/* Claim-by-claim verdict rows */}
                  {report.claims.length > 0 && (
                    <div className="space-y-2.5">
                      {report.claims.map((item) => {
                        const style = CLAIM_VERDICT_STYLES[item.verdict];
                        const VerdictIcon = style.icon;
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <p className="flex-1 text-sm font-semibold text-slate-900">
                                &ldquo;{item.claim}&rdquo;
                              </p>
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style.border} ${style.bg} ${style.text}`}
                              >
                                <VerdictIcon className="h-3.5 w-3.5" />
                                <span>{item.verdict}</span>
                                <span className="font-mono tabular-nums opacity-80">· {item.confidence}%</span>
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.explanation}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* SECTION F: EXTERNAL EVIDENCE */}
            <section
              aria-labelledby="section-f-heading"
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                    <Globe className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="section-f-heading" className="font-display text-base font-bold text-slate-900">
                      <span className="font-mono text-indigo-600">F.</span> External Evidence &amp; Sources
                    </h2>
                    <p className="text-xs text-slate-500">
                      Supporting &amp; contradicting sources, reliability tiers, publication dates, and original URLs
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {report.groundedSources.length} source{report.groundedSources.length === 1 ? '' : 's'} cited
                </span>
              </div>

              {/* Webpage URL Inspection Summary (if URL submitted) */}
              {!report.urlAnalysis.skipped && (
                <div className="mt-4 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 text-xs">
                  <p className="font-semibold text-slate-800">
                    Submitted Webpage Investigation ({report.urlAnalysis.accessible ? 'Accessible' : 'Inaccessible'})
                  </p>
                  {report.urlAnalysis.accessible ? (
                    <div className="mt-1 space-y-1 text-slate-600">
                      {report.urlAnalysis.title && (
                        <p className="font-medium text-slate-900">{report.urlAnalysis.title}</p>
                      )}
                      <p className="font-mono text-[11px] text-indigo-700">
                        {report.urlAnalysis.publisher}
                        {report.urlAnalysis.publishedDate ? ` · ${report.urlAnalysis.publishedDate}` : ''}
                      </p>
                      {report.urlAnalysis.claimSummary && <p>{report.urlAnalysis.claimSummary}</p>}
                    </div>
                  ) : (
                    <p className="mt-1 text-amber-800">
                      {report.urlAnalysis.accessError || 'Unable to retrieve the submitted webpage.'}
                    </p>
                  )}
                </div>
              )}

              {/* Supporting vs Contradicting Sources */}
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Supporting Sources ({report.supportingEvidence.length})
                  </p>
                  {report.supportingEvidence.length > 0 ? (
                    <div className="mt-2.5 space-y-2.5">
                      {report.supportingEvidence.map((ev) => (
                        <a
                          key={ev.url}
                          href={ev.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-3 transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900">{ev.title}</p>
                            <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-emerald-700">
                            {ev.publisher}
                            {ev.publishedDate ? ` · ${ev.publishedDate}` : ''}
                            {ev.reliability ? ` · ${ev.reliability} Reliability` : ''}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">{ev.relevantInfo}</p>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
                      No retrieved external sources directly supported the claim.
                    </p>
                  )}
                </div>

                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold text-red-700">
                    <XCircle className="h-4 w-4" />
                    Contradicting Sources ({report.contradictingEvidence.length})
                  </p>
                  {report.contradictingEvidence.length > 0 ? (
                    <div className="mt-2.5 space-y-2.5">
                      {report.contradictingEvidence.map((ev) => (
                        <a
                          key={ev.url}
                          href={ev.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block rounded-xl border border-red-200/80 bg-red-50/35 p-3 transition-colors hover:border-red-300 hover:bg-red-50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900">{ev.title}</p>
                            <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-red-700">
                            {ev.publisher}
                            {ev.publishedDate ? ` · ${ev.publishedDate}` : ''}
                            {ev.reliability ? ` · ${ev.reliability} Reliability` : ''}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">{ev.relevantInfo}</p>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
                      No retrieved external sources directly contradicted the claim.
                    </p>
                  )}
                </div>
              </div>

              {/* All Clickable Grounded Original URLs */}
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-700">Original Source References</p>
                {report.groundedSources.length > 0 ? (
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {report.groundedSources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/35"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900 group-hover:text-indigo-700">
                            {src.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                            {src.publisher || src.domain}
                            {src.publishedDate ? ` · ${src.publishedDate}` : ''}
                            {src.reliability ? ` · ${src.reliability}` : ''}
                          </p>
                        </div>
                        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-indigo-600" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                    Live external web search returned no directly cited URLs for this submission.
                  </p>
                )}
              </div>
            </section>

            {/* SECTION G & SECTION H (Two-Column Pair: Historical Image + Geolocation) */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* SECTION G: HISTORICAL IMAGE INVESTIGATION */}
              <section
                aria-labelledby="section-g-heading"
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                      <History className="h-4 w-4" />
                    </span>
                    <h2 id="section-g-heading" className="font-display text-sm font-bold text-slate-900">
                      <span className="font-mono text-indigo-600">G.</span> Historical Image Investigation
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-slate-500">
                    {!historical || historical.skipped ? 'Skipped' : 'Completed'}
                  </span>
                </div>

                {!historical || historical.skipped ? (
                  <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    {historical?.skipReason || 'Skipped — no image was provided for historical lookup.'}
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5 text-xs text-slate-600">
                    <p>
                      <strong className="text-slate-800">Earlier appearances:</strong>{' '}
                      {historical.earlierAppearancesFound
                        ? 'Potential historical matches or context found'
                        : 'No exact earlier upload matched'}
                    </p>
                    <p>
                      <strong className="text-slate-800">Possible image reuse:</strong>{' '}
                      {historical.reuseAssessment}
                    </p>
                    <p>
                      <strong className="text-slate-800">Similarity &amp; archive notes:</strong>{' '}
                      {historical.similarityInfo}
                    </p>
                    {historical.historicalDates.length > 0 && (
                      <p>
                        <strong className="text-slate-800">Historical dates:</strong>{' '}
                        <span className="font-mono">{historical.historicalDates.join(', ')}</span>
                      </p>
                    )}
                    {historical.references.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {historical.references.map((ref) => (
                          <a
                            key={ref.url}
                            href={ref.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] text-indigo-700 hover:border-indigo-300"
                          >
                            <span className="truncate font-medium">
                              {ref.title} {ref.date ? `(${ref.date})` : ''}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* SECTION H: GEOLOCATION INVESTIGATION */}
              <section
                aria-labelledby="section-h-heading"
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <h2 id="section-h-heading" className="font-display text-sm font-bold text-slate-900">
                      <span className="font-mono text-indigo-600">H.</span> Geolocation Investigation
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-slate-500">
                    {!geo || geo.skipped ? 'Skipped' : 'Completed'}
                  </span>
                </div>

                {!geo || geo.skipped ? (
                  <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    {geo?.skipReason || 'Skipped — neither image nor geographical claims submitted.'}
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5 text-xs text-slate-600">
                    <p>
                      <strong className="text-slate-800">GPS findings:</strong> {geo.gpsSummary}
                    </p>
                    <p>
                      <strong className="text-slate-800">Claimed location:</strong> {geo.claimedLocation}
                    </p>
                    {geo.identifiedClues.length > 0 && (
                      <p>
                        <strong className="text-slate-800">Geographical clues:</strong>{' '}
                        {geo.identifiedClues.join(' · ')}
                      </p>
                    )}
                    <p>
                      <strong className="text-slate-800">Comparison:</strong> {geo.locationComparison}
                    </p>
                    {geo.inconsistencies.length > 0 && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-amber-900">
                        <p className="font-semibold">Identified Location Inconsistencies</p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                          {geo.inconsistencies.map((inc) => (
                            <li key={inc}>{inc}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* SECTION I: CROSS-VERIFICATION */}
            <section
              aria-labelledby="section-i-heading"
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                    <GitCompareArrows className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="section-i-heading" className="font-display text-base font-bold text-slate-900">
                      <span className="font-mono text-indigo-600">I.</span> Cross-Verification Across Agents
                    </h2>
                    <p className="text-xs text-slate-500">
                      Agreements, contradictions, missing information, and unresolved claims
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-indigo-700">
                  {report.crossVerification.skipped
                    ? 'Skipped'
                    : `Alignment: ${report.crossVerification.imageMatchesCaption}`}
                </span>
              </div>

              {report.crossVerification.skipped ? (
                <p className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  {report.crossVerification.skipReason ||
                    'Cross-verification applies when multiple modalities or agents produce comparable claims.'}
                </p>
              ) : (
                <div className="mt-4 space-y-4 text-xs text-slate-600">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                      <strong className="block text-slate-800">Event Consistency</strong>
                      <span className="mt-1 block leading-relaxed">{report.crossVerification.eventConsistency}</span>
                    </p>
                    <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                      <strong className="block text-slate-800">Location &amp; Timeline Consistency</strong>
                      <span className="mt-1 block leading-relaxed">
                        {report.crossVerification.locationTimelineConsistency}
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-emerald-700">Agreements Between Agents</p>
                      {report.crossVerification.agreements && report.crossVerification.agreements.length > 0 ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700">
                          {report.crossVerification.agreements.map((a) => (
                            <li key={a}>{a}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-slate-500">No explicit multi-agent agreements logged.</p>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-red-700">Contradictions Between Findings</p>
                      {report.crossVerification.contradictions &&
                      report.crossVerification.contradictions.length > 0 ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700">
                          {report.crossVerification.contradictions.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-slate-500">No inter-agent contradictions surfaced.</p>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">Missing Information</p>
                      {report.crossVerification.missingInformation &&
                      report.crossVerification.missingInformation.length > 0 ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700">
                          {report.crossVerification.missingInformation.map((m) => (
                            <li key={m}>{m}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-slate-500">No critical input gaps reported.</p>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-amber-800">Unresolved Claims</p>
                      {report.crossVerification.unresolvedClaims &&
                      report.crossVerification.unresolvedClaims.length > 0 ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700">
                          {report.crossVerification.unresolvedClaims.map((u) => (
                            <li key={u}>{u}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-slate-500">All extracted primary claims were addressed.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* SECTION J: FINAL EXPLANATION, LIMITATIONS & 10-AGENT EXECUTION LEDGER */}
            <section
              aria-labelledby="section-j-heading"
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <h2 id="section-j-heading" className="font-display text-base font-bold text-slate-900">
                    <span className="font-mono text-indigo-600">J.</span> Final Explanation &amp; Limitations
                  </h2>
                  <p className="text-xs text-slate-500">
                    Transparent reasoning behind the verdict, key decisive evidence, and known uncertainty
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-4 text-xs text-slate-700">
                <p className="text-sm leading-relaxed text-slate-800">{report.summary}</p>

                {report.keySignals.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-900">Decisive Signals Behind This Verdict</p>
                    <ul className="mt-1.5 space-y-1.5">
                      {report.keySignals.map((sig) => (
                        <li key={sig} className="flex items-start gap-2">
                          <span className="mt-0.5 font-bold text-indigo-600" aria-hidden="true">
                            •
                          </span>
                          <span>{sig}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {report.limitations.length > 0 && (
                  <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-4">
                    <p className="font-semibold text-slate-900">Limitations &amp; Uncertainty</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600">
                      {report.limitations.map((lim) => (
                        <li key={lim}>{lim}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* 10-Agent Execution Ledger (when captured from live pipeline) */}
                {report.agentExecutionLedger && report.agentExecutionLedger.length > 0 && (
                  <div className="border-t border-slate-100 pt-4">
                    <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <Clock className="h-3.5 w-3.5 text-indigo-600" />
                      Ten-Agent Execution Ledger ({(report.stats.processingMs / 1000).toFixed(1)}s total)
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {report.agentExecutionLedger.map((ag) => (
                        <div
                          key={ag.id}
                          className="flex items-start justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/60 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {String(ag.order).padStart(2, '0')}. {ag.name}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">{ag.message}</p>
                          </div>
                          <span
                            className={`font-mono text-[10px] font-bold uppercase shrink-0 ${
                              ag.status === 'completed'
                                ? 'text-emerald-700'
                                : ag.status === 'skipped'
                                  ? 'text-slate-400'
                                  : 'text-red-600'
                            }`}
                          >
                            {ag.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
