import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Cloud,
  FileDown,
  FileText,
  Image as ImageIcon,
  Info,
  Layers,
  Link2,
  Lock,
  PlusCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Video,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { PrimaryVerdict, UserAccount, VerificationReport } from '../types/verification';
import { downloadVerificationPdf } from '../utils/pdfReport';
import {
  filterAndSortArchiveReports,
  formatReportDate,
  type ArchiveDateFilter,
  type ArchiveSortOrder,
} from '../utils/verification';

interface HistoryPageProps {
  reports: VerificationReport[];
  user: UserAccount | null;
  loadingCloud: boolean;
  onOpenReport: (reportId: string) => void;
  onDeleteReport: (reportId: string) => void;
  onStartNewAnalysis: () => void;
  onSignIn: () => void;
  onNotify?: (message: string) => void;
}

const VERDICT_OPTIONS: Array<{ id: 'all' | PrimaryVerdict; label: string }> = [
  { id: 'all', label: 'All Verdicts' },
  { id: 'TRUE', label: 'TRUE' },
  { id: 'MISLEADING', label: 'MISLEADING' },
  { id: 'FALSE', label: 'FALSE' },
  { id: 'INSUFFICIENT EVIDENCE', label: 'INSUFFICIENT' },
];

const DATE_OPTIONS: Array<{ id: ArchiveDateFilter; label: string }> = [
  { id: 'all', label: 'All Dates' },
  { id: 'today', label: 'Last 24 Hours' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
];

function verdictBadgeMeta(verdict: PrimaryVerdict) {
  if (verdict === 'TRUE') {
    return { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', Icon: ShieldCheck };
  }
  if (verdict === 'FALSE') {
    return { text: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', Icon: ShieldAlert };
  }
  if (verdict === 'MISLEADING') {
    return { text: 'text-amber-800', bg: 'bg-amber-50', border: 'border-amber-200', Icon: AlertTriangle };
  }
  return { text: 'text-slate-700', bg: 'bg-slate-100', border: 'border-slate-200', Icon: Info };
}

export function HistoryPage({
  reports,
  user,
  loadingCloud,
  onOpenReport,
  onDeleteReport,
  onStartNewAnalysis,
  onSignIn,
  onNotify,
}: HistoryPageProps) {
  const [query, setQuery] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<'all' | PrimaryVerdict>('all');
  const [dateFilter, setDateFilter] = useState<ArchiveDateFilter>('all');
  const [sortOrder, setSortOrder] = useState<ArchiveSortOrder>('newest');
  const [pendingDelete, setPendingDelete] = useState<VerificationReport | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const filtered = filterAndSortArchiveReports(reports, {
    query,
    verdict: verdictFilter,
    dateRange: dateFilter,
    sort: sortOrder,
  });

  const handleQuickPdf = async (rep: VerificationReport) => {
    setDownloadingId(rep.id);
    try {
      await downloadVerificationPdf(rep);
      onNotify?.(`Downloaded PDF report for ${rep.id}`);
    } finally {
      setDownloadingId(null);
    }
  };

  const hasActiveFilters = Boolean(query || verdictFilter !== 'all' || dateFilter !== 'all');

  return (
    <div className="bg-radar-grid min-h-[calc(100vh-4rem)] py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-indigo-600">
              {user ? 'Private Cloud Archive' : 'Guest Session Archive'}
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-slate-900">
              Verification Archive
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {user
                ? `Private verification reports synced for ${user.email}. Only your account can access these records.`
                : 'Showing educational sample reports and analyses run in this guest browser session.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="gradient-brand-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-all whitespace-nowrap shrink-0"
          >
            <PlusCircle className="h-4 w-4" />
            New Analysis
          </button>
        </div>

        {/* Account Isolation Banner */}
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 text-xs shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-slate-700">
            {user ? (
              <>
                <Cloud className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>
                  {user.emailVerified
                    ? 'Private cloud sync active — Firestore security rules restrict archive reads and deletes strictly to your UID.'
                    : 'Verify your email address to store and retrieve permanent cloud verification records.'}
                </span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                <span>
                  Guest Mode isolates session analyses in your browser and cannot view any
                  registered user&apos;s private archive.
                </span>
              </>
            )}
          </div>
          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              Sign in for cloud archive →
            </button>
          )}
        </div>

        {/* Search, Verdict Filter, Date Filter & Sort Toolbar */}
        <div className="mt-5 space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Search verification archive"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by verification ID, caption, URL, filename, or verdict..."
                className="w-full rounded-xl bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-2 focus:outline-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="archive-date-filter">
                Filter by date range
              </label>
              <select
                id="archive-date-filter"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as ArchiveDateFilter)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:bg-white"
              >
                {DATE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
                aria-label={`Sort analyses (currently ${sortOrder === 'newest' ? 'Newest first' : 'Oldest first'})`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-indigo-600" />
                {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div
              role="group"
              aria-label="Filter by verdict"
              className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
            >
              {VERDICT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVerdictFilter(opt.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    verdictFilter === opt.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <span className="font-mono text-xs text-slate-500 tabular-nums">
              Showing {filtered.length} of {reports.length}
            </span>
          </div>
        </div>

        {/* Report Cards List */}
        {loadingCloud ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading your private verification archive...
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <p className="font-display text-lg font-bold text-slate-900">
              No matching verification records
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              {hasActiveFilters
                ? 'Try adjusting your search query, verdict filter, or date window.'
                : 'Run your first multimodal verification to populate your archive.'}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setVerdictFilter('all');
                    setDateFilter('all');
                    setSortOrder('newest');
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={onStartNewAnalysis}
                className="gradient-brand-btn rounded-xl px-5 py-2 text-sm font-semibold text-white"
              >
                Start Analysis
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-3.5" data-testid="history-list">
            {filtered.map((rep) => {
              const { date, time } = formatReportDate(rep.createdAt);
              const ModalityIcon =
                rep.modality === 'multimodal'
                  ? Layers
                  : rep.modality === 'image'
                    ? ImageIcon
                    : rep.modality === 'video'
                      ? Video
                      : rep.modality === 'url'
                        ? Link2
                        : FileText;

              const vMeta = verdictBadgeMeta(rep.verdict);
              const VIcon = vMeta.Icon;

              return (
                <div
                  key={rep.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-colors hover:border-indigo-200 sm:flex-row sm:items-center sm:p-5"
                >
                  {/* Thumbnail or Modality Tile */}
                  <div className="h-24 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-22 sm:w-30 shrink-0">
                    {rep.mediaUrl ? (
                      <img
                        src={rep.mediaUrl}
                        alt={rep.contentLabel}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-50 text-indigo-600">
                        <ModalityIcon className="h-5 w-5" />
                        <span className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                          {rep.modality}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Main Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-700">{rep.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-indigo-700">{rep.stats.pipelineMode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{time}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-emerald-700 capitalize">
                        {rep.status || 'completed'}
                      </span>
                      {rep.isSample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-500">Sample</span>
                        </>
                      )}
                    </div>

                    <h2 className="mt-1 truncate font-display text-base font-bold text-slate-900">
                      {rep.verdictHeadline}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-slate-600">
                      {rep.submittedText || rep.submittedUrl || rep.contentLabel}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${vMeta.border} ${vMeta.bg} ${vMeta.text}`}
                      >
                        <VIcon className="h-3.5 w-3.5" />
                        {rep.verdict}
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        Evidence Support:{' '}
                        <strong className="text-slate-900">{rep.evidenceSupportScore}/100</strong>
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        Sources: <strong className="text-slate-900">{rep.groundedSources.length}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenReport(rep.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 whitespace-nowrap"
                    >
                      Open Report
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={downloadingId === rep.id}
                      onClick={() => void handleQuickPdf(rep)}
                      aria-label={`Download PDF report for ${rep.id}`}
                      title="Download PDF report"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50"
                    >
                      <FileDown className="h-4 w-4" />
                    </button>
                    {!rep.isSample && (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(rep)}
                        aria-label={`Delete analysis "${rep.contentLabel}"`}
                        title="Delete report"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* In-app Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Verification Report?"
        description={
          pendingDelete
            ? `This will permanently remove report ${pendingDelete.id} ("${pendingDelete.contentLabel}") from your ${
                user ? 'private cloud archive' : 'guest browser session'
              }. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Report"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteReport(pendingDelete.id);
            onNotify?.(`Deleted report ${pendingDelete.id}`);
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
