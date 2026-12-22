import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  FileSearch,
  Globe,
  Info,
  Newspaper,
  Scale,
  Search,
  Share2,
  Shield,
  ShieldAlert,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { ASSETS, GUIDE_ARTICLES } from '../data/samples';
import type { VerificationReport } from '../types/verification';
import type { AppRoute } from '../components/Navbar';
import { MultimodalComposer } from '../components/MultimodalComposer';
import { RadialScoreGauge } from '../components/RadialScoreGauge';

interface LandingPageProps {
  sampleReport: VerificationReport;
  proUnlocked: boolean;
  onNavigate: (next: AppRoute) => void;
  onReportCreated: (report: VerificationReport) => void;
  onUnlockPro: () => void;
  onOpenInfoModal: (topic: 'privacy' | 'terms' | 'methodology' | 'contact' | 'extension') => void;
}

export function LandingPage({
  sampleReport,
  proUnlocked,
  onNavigate,
  onReportCreated,
  onUnlockPro,
  onOpenInfoModal,
}: LandingPageProps) {
  return (
    <div className="bg-radar-grid">
      {/* Hero Section */}
      <section className="hero-light-wash relative overflow-hidden pt-14 pb-20 sm:pt-18 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-4 text-xs font-medium tracking-wide text-indigo-700 [text-wrap:balance]">
              Multimodal AI Verification · Live Web Grounding
            </p>
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08] [text-wrap:balance]">
              Real or Misinformation?
              <span className="mt-1 block gradient-brand-text">Verify in seconds.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Upload an image, paste a caption or claim, or submit a news URL — individually or
              together — to detect manipulation and verify factual accuracy with live sources.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'analyze' })}
                className="gradient-brand-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white transition-all duration-150 active:scale-[0.98] whitespace-nowrap"
              >
                Full Analysis Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'result', reportId: sampleReport.id })}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap"
              >
                View Sample Report
              </button>
            </div>

            <div className="mx-auto mt-7 grid max-w-md grid-cols-3 divide-x divide-slate-200 text-center">
              <div className="px-2">
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums sm:text-base">
                  &lt;10s
                </p>
                <p className="text-[11px] text-slate-500 sm:text-xs">avg. check</p>
              </div>
              <div className="px-2">
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums sm:text-base">
                  7 Combos
                </p>
                <p className="text-[11px] text-slate-500 sm:text-xs">image · text · URL</p>
              </div>
              <div className="px-2">
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums sm:text-base">
                  Guest OK
                </p>
                <p className="text-[11px] text-slate-500 sm:text-xs">no sign-up needed</p>
              </div>
            </div>
          </div>

          {/* Live Homepage Verification Workbench (All 7 Input Combinations) */}
          <div id="home-verify" className="mx-auto mt-10 max-w-4xl">
            <MultimodalComposer
              compact
              onReportCreated={onReportCreated}
              onOpenSampleReport={(id) => onNavigate({ page: 'result', reportId: id })}
            />
          </div>

          {/* Interactive Forensic Scanner Preview Card */}
          <div className="mx-auto mt-12 max-w-4xl rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.14)] sm:p-6">
            {/* Visual Scanner Frame */}
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
              <div className="relative aspect-[16/9] w-full overflow-hidden">
                <img
                  src={ASSETS.heroScanner}
                  alt="Sample evening European bridge photograph undergoing multimodal forensic scan"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                {/* Scrim for guaranteed label legibility */}
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-slate-950/25"
                  aria-hidden="true"
                />

                {/* Forensic Reticle 1: Bridge Lighting Anomaly */}
                <div
                  className="pointer-events-none absolute left-[54%] top-[16%] h-[36%] w-[20%] rounded-md border border-amber-300/90 bg-amber-400/10"
                  aria-hidden="true"
                >
                  <span className="absolute -top-6 left-0 rounded bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-amber-300 whitespace-nowrap">
                    LIGHT ANOMALY
                  </span>
                </div>

                {/* Forensic Reticle 2: Foreground Context Check */}
                <div
                  className="pointer-events-none absolute left-[12%] top-[48%] h-[32%] w-[22%] rounded-md border border-cyan-300/90 bg-cyan-400/10"
                  aria-hidden="true"
                >
                  <span className="absolute -top-6 left-0 rounded bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-cyan-200 whitespace-nowrap">
                    SOURCE UNCERTAIN
                  </span>
                </div>
              </div>

              {/* Clean File Info Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950 px-4 py-2.5 font-mono text-[11px] text-slate-300">
                <span className="truncate">
                  paris_bridge_evening.jpg <span className="text-slate-500">·</span> 2.4 MB{' '}
                  <span className="text-slate-500">·</span> 4032×3024
                </span>
                <span className="text-cyan-300">MULTIMODAL FORENSICS · COMPLETE</span>
              </div>
            </div>

            {/* Alert Bar */}
            <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Strong AI Manipulation &amp; Misleading Claim Signals
                  </p>
                  <p className="text-xs text-slate-600">
                    Synthetic lighting inconsistency paired with an uncorroborated viral grid-failure
                    caption.
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-semibold text-indigo-700 whitespace-nowrap shrink-0">
                High Confidence
              </span>
            </div>

            {/* Scores & Metadata Row */}
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="grid grid-cols-3 gap-3 lg:col-span-5">
                <RadialScoreGauge
                  label="AI Score"
                  displayValue="0.84"
                  percentage={84}
                  tone="amber"
                />
                <RadialScoreGauge
                  label="Misinfo Risk"
                  displayValue="0.91"
                  percentage={91}
                  tone="crimson"
                />
                <RadialScoreGauge
                  label="Confidence"
                  displayValue="High"
                  percentage={92}
                  tone="indigo"
                />
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 px-4 py-3 text-sm lg:col-span-7">
                <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 py-2">
                  <span className="text-xs text-slate-500">Fact-check verdict</span>
                  <span className="text-right text-xs font-semibold text-red-700">
                    False — No Paris grid outage reported
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 py-2">
                  <span className="text-xs text-slate-500">Metadata &amp; provenance</span>
                  <span className="text-right text-xs font-semibold text-slate-800">
                    EXIF stripped · No C2PA manifest
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-2">
                  <span className="text-xs text-slate-500">Artifact detection</span>
                  <span className="text-right text-xs font-semibold text-slate-800">
                    Light inconsistency · 2 regions
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'analyze' })}
                className="gradient-brand-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 active:scale-[0.98]"
              >
                Analyze Your Own Content
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'result', reportId: sampleReport.id })}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                View Full Report
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section id="process" className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-wider text-indigo-600">Process</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Three steps,{' '}
              <span className="gradient-brand-text">clear result</span>
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {[
              {
                num: '01',
                icon: Upload,
                title: 'Upload or Paste',
                body: 'Drop a JPG, PNG, WEBP, GIF, or short video — or paste a viral text claim, screenshot, or news URL directly in seconds.',
              },
              {
                num: '02',
                icon: Cpu,
                title: 'Multimodal Analysis',
                body: 'Visual forensics inspect lighting, pixel textures, and metadata while live web search grounds every extracted factual claim.',
              },
              {
                num: '03',
                icon: Share2,
                title: 'Verify & Share',
                body: 'Review calibrated manipulation and misinformation scores alongside clickable source citations, or export a structured report.',
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-7 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50/70 text-indigo-600">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-2xl font-semibold text-slate-200 tabular-nums">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{step.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Methodology Section */}
      <section id="methodology" className="border-y border-slate-200/80 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-wider text-indigo-600">Methodology</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Results are signals,{' '}
              <span className="gradient-brand-text">not definitive proof</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              VeriRadar provides transparent, source-backed analytical signals — never an opaque
              black-box judgment. Calibrated language reflects our commitment to journalistic rigor.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: FileSearch,
                title: 'Visual & Metadata Forensics',
                body: 'Examines EXIF headers, C2PA provenance availability, lighting coherence, glyph integrity, and pixel-level generation artifacts.',
              },
              {
                icon: Globe,
                title: 'Live Fact & Claim Grounding',
                body: 'Extracts explicit and visual claims (via OCR), cross-checking dates, quotes, and events against authoritative live web sources.',
              },
              {
                icon: Scale,
                title: 'Calibrated Confidence Score',
                body: 'Reports both probability scores and confidence tiers so analysts know when evidence is decisive versus when primary review is needed.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/90 bg-slate-50/55 p-6"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-indigo-600 shadow-2xs">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.body}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-xs leading-relaxed text-slate-600 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <p>
                VeriRadar results are for informational and verification workflow purposes. Social
                re-compression, cropping, or rapidly breaking events may affect outcomes.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'methodology' })}
                className="font-semibold text-indigo-600 hover:underline whitespace-nowrap"
              >
                Full Methodology →
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'scenarios' })}
                className="font-semibold text-slate-700 hover:text-indigo-600 whitespace-nowrap"
              >
                Try Scenarios
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Who Uses It Section */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-wider text-indigo-600">Who uses it</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Built for digital literacy,{' '}
              <span className="gradient-brand-text">used by everyone</span>
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Designed to help newsrooms, researchers, trust teams, and everyday readers verify
              media before sharing.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Newspaper,
                title: 'Journalists',
                body: 'Visual verification and source confirmation before breaking-news publication.',
              },
              {
                icon: Search,
                title: 'Researchers',
                body: 'Structured multimodal studies on synthetic media and coordinated disinformation.',
              },
              {
                icon: Shield,
                title: 'Moderators',
                body: 'Fast pre-screening of flagged images, forwarded screenshots, and viral links.',
              },
              {
                icon: User,
                title: 'Individuals',
                body: 'Checking suspicious headlines, group-chat forwards, and viral social posts.',
              },
            ].map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.title}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6 text-center shadow-xs"
                >
                  <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50/70 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                    {role.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{role.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="border-y border-slate-200/80 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-wider text-indigo-600">Pricing</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Start free,{' '}
              <span className="gradient-brand-text">pay only for what you need</span>
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Free Tier */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/55 p-8">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">Free</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-extrabold text-slate-900 tabular-nums">
                    $0
                  </span>
                  <span className="text-sm text-slate-500">/mo</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  For occasional verification — registration optional.
                </p>

                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>5 multimodal analyses per day</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Image, text claim, and URL verification</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Live Google Search source citations</span>
                  </li>
                  <li className="flex items-center gap-2.5 text-slate-400">
                    <X className="h-4 w-4 shrink-0" />
                    <span>Full signal matrix &amp; model candidates</span>
                  </li>
                  <li className="flex items-center gap-2.5 text-slate-400">
                    <X className="h-4 w-4 shrink-0" />
                    <span>Multi-engine forensic comparison</span>
                  </li>
                  <li className="flex items-center gap-2.5 text-slate-400">
                    <X className="h-4 w-4 shrink-0" />
                    <span>Exportable PDF / Markdown reports</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onNavigate({ page: 'analyze' })}
                className="mt-8 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
              >
                Get Started
              </button>
            </div>

            {/* Pro Tier */}
            <div className="relative flex flex-col justify-between rounded-2xl border-2 border-indigo-500 bg-white p-8 shadow-[0_18px_40px_-24px_rgba(79,70,229,0.3)]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900">Pro</h3>
                <span className="font-mono text-xs font-semibold text-indigo-600">
                  Most Popular
                </span>
              </div>
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="font-display text-4xl font-extrabold text-slate-900 tabular-nums">
                    $9
                  </span>
                  <span className="text-sm text-slate-500">/mo</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  For newsrooms, researchers, and full technical forensic breakdowns.
                </p>

                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Unlimited multimodal analyses</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Video clip &amp; screenshot OCR forensics</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Full signal matrix &amp; generator candidates</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Multi-source verification ledger</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>One-click PDF &amp; Markdown report export</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Priority verification queue</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  onUnlockPro();
                  onNavigate({ page: 'result', reportId: sampleReport.id });
                }}
                className="gradient-brand-btn mt-8 w-full rounded-xl px-4 py-3 text-sm font-semibold text-white transition-all duration-150 active:scale-[0.98]"
              >
                {proUnlocked ? 'Pro Unlocked — View Full Report' : 'Activate Pro Preview'}
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            2 months free with annual billing · Cancel anytime · Transparent signal methodology
          </p>
        </div>
      </section>

      {/* Browser Extension Showcase */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-wider text-indigo-600">
                Browser Extension
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
                Check any post or image{' '}
                <span className="gradient-brand-text">without leaving the page.</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                Right-click any image, headline, or social thread on any site and get both synthetic
                media signals and live fact-check citations right in place — no downloads or tab
                switching.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'extension' })}
                  className="gradient-brand-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-all"
                >
                  Install Chrome Extension
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'analyze', initialTab: 'url' })}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Try URL Checker
                </button>
              </div>
            </div>

            {/* Clean Light Context Menu Preview */}
            <div className="lg:col-span-6">
              <div className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_20px_45px_-20px_rgba(15,23,42,0.16)]">
                <div className="space-y-1 text-sm text-slate-600">
                  <div className="rounded-lg px-3.5 py-2 text-slate-400">Save image as...</div>
                  <div className="rounded-lg px-3.5 py-2 text-slate-400">Copy image</div>
                  <div className="rounded-lg px-3.5 py-2 text-slate-400">Copy link address</div>
                  <div className="rounded-lg px-3.5 py-2 text-slate-400">Open image in new tab</div>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'result', reportId: sampleReport.id })}
                    className="flex w-full items-center gap-2.5 rounded-lg border border-indigo-200 bg-indigo-50/80 px-3.5 py-2.5 text-left font-medium text-indigo-800 transition-colors hover:bg-indigo-100/80"
                  >
                    <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Verify with VeriRadar — Fact &amp; AI Check</span>
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-amber-900">
                    Misleading Context &amp; AI Signals — 91%
                  </span>
                  <span className="font-mono text-[11px] text-amber-700 whitespace-nowrap">
                    3 sources
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* From the Guides Section */}
      <section className="border-y border-slate-200/80 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-wider text-indigo-600">From the guides</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              How verification actually{' '}
              <span className="gradient-brand-text">works</span>
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              We publish the reasoning behind every signal VeriRadar reports — visual forensics,
              C2PA provenance, and live claim grounding.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {GUIDE_ARTICLES.map((article) => (
              <article
                key={article.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all hover:border-indigo-200 hover:shadow-md"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <img
                    src={article.imageUrl}
                    alt={article.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-indigo-600">{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.date}</span>
                  </div>
                  <h3 className="mt-2.5 font-display text-lg font-bold leading-snug text-slate-900">
                    {article.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                    {article.excerpt}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'guides', articleId: article.id })}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Read guide
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'guides' })}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <BookOpen className="h-4 w-4 text-slate-500" />
              Read all guides
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="hero-light-wash py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <p className="text-xs font-semibold tracking-wider text-indigo-600">
            It&apos;s free to start
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Verify what you see online{' '}
            <span className="gradient-brand-text">today</span>
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            No registration required. Analyze images, videos, text claims, or web links right now.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'analyze' })}
              className="gradient-brand-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white transition-all active:scale-[0.98]"
            >
              Start Analysis
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login', mode: 'signup' })}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Create Account
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
