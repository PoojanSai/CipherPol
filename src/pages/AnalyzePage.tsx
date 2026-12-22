import { useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Link2, Lock } from 'lucide-react';
import { MultimodalComposer } from '../components/MultimodalComposer';
import type { ScenarioPrefill, UserAccount, VerificationReport } from '../types/verification';
import { isValidHttpUrl } from '../utils/verification';

interface AnalyzePageProps {
  initialTab?: 'media' | 'text' | 'url';
  user: UserAccount | null;
  prefill?: ScenarioPrefill | null;
  onClearPrefill?: () => void;
  onReportCreated: (report: VerificationReport) => void;
  onOpenSampleReport: (reportId: string) => void;
  onOpenScenarios: () => void;
  onOpenMethodology: () => void;
}

export function AnalyzePage({
  initialTab = 'media',
  user,
  prefill = null,
  onClearPrefill,
  onReportCreated,
  onOpenSampleReport,
  onOpenScenarios,
  onOpenMethodology,
}: AnalyzePageProps) {
  const [quickUrlBar, setQuickUrlBar] = useState('');
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);

  const handleQuickUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError(null);
    const clean = quickUrlBar.trim();
    if (!isValidHttpUrl(clean)) {
      setQuickError('Enter a valid public http:// or https:// URL.');
      return;
    }
    setQuickLoading(true);
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Verification failed (HTTP ${res.status})`);
      }
      onReportCreated(data.report);
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : 'Unable to verify URL right now.');
    } finally {
      setQuickLoading(false);
    }
  };

  return (
    <div className="bg-radar-grid hero-light-wash min-h-[calc(100vh-4rem)] py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {/* Heading */}
        <div className="text-center">
          <p className="text-xs font-medium text-indigo-700">
            {user
              ? `${user.name} · ${user.emailVerified ? 'Cloud Archive Active' : 'Verify Email to Sync Archive'} · Ten-Agent Live Pipeline`
              : 'Guest Mode · Free Ten-Agent Multimodal Verification'}
          </p>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl [text-wrap:balance]">
            Analyze Your <span className="gradient-brand-text">Content</span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Submit an image, caption, or URL — individually or in any combination — to watch all
            four verification stages and ten specialized agents investigate in real time.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs">
            <button
              type="button"
              onClick={onOpenScenarios}
              className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Try an educational misinformation scenario →
            </button>
          </div>
        </div>

        {/* Flexible 7-Combination Multimodal Composer with Live 10-Agent SSE Progress */}
        <div className="mt-8">
          <MultimodalComposer
            initialTab={initialTab}
            prefill={prefill}
            onClearPrefill={onClearPrefill}
            onReportCreated={onReportCreated}
            onOpenSampleReport={onOpenSampleReport}
          />
        </div>

        {/* 3 Trust Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              icon: CheckCircle2,
              title: 'Privacy',
              body: 'Guest checks run transiently without registration. Signed-in accounts keep verification history in private owner-only cloud storage.',
            },
            {
              icon: Lock,
              title: 'Security',
              body: 'All uploads are integrity-checked, URLs are guarded against private network access, and AI calls execute on isolated server routes.',
            },
            {
              icon: Clock,
              title: 'Live Transparency',
              body: 'Real-time Server-Sent Events stream honest completion status for all 10 specialized agents—never artificial timers or fake scores.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50/70 text-indigo-600">
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3.5 font-display text-sm font-bold text-slate-900">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.body}</p>
              </div>
            );
          })}
        </div>

        {/* Bottom Quick URL Analysis Bar */}
        <form
          onSubmit={(e) => void handleQuickUrlSubmit(e)}
          className="mt-5 flex flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="url"
              aria-label="Quick URL fact-check"
              value={quickUrlBar}
              onChange={(e) => setQuickUrlBar(e.target.value)}
              placeholder="https://... Paste any public news or article URL for instant verification"
              className="w-full rounded-xl bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-2 focus:outline-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={quickLoading}
            className="rounded-xl border border-slate-200 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            {quickLoading ? 'Checking...' : 'Verify URL'}
          </button>
        </form>
        {quickError && (
          <p role="alert" className="mt-2 text-center text-xs font-medium text-red-600">
            {quickError}
          </p>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          Evidence-support scores reflect evidence quality and consistency, not definitive proof.{' '}
          <button
            type="button"
            onClick={onOpenMethodology}
            className="font-semibold text-indigo-600 hover:underline"
          >
            Explore Methodology →
          </button>
        </p>
      </div>
    </div>
  );
}
