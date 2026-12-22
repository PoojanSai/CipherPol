import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Chrome,
  Copy,
  FileSearch,
  Globe,
  Lock,
  MousePointerClick,
  ShieldCheck,
} from 'lucide-react';

interface ExtensionPageProps {
  onStartAnalysis: () => void;
  onOpenMethodology: () => void;
}

export function ExtensionPage({ onStartAnalysis, onOpenMethodology }: ExtensionPageProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const backendOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  const handleCopyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(backendOrigin);
    } catch {
      // Clipboard may be restricted in iframe
    }
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="bg-radar-grid min-h-[calc(100vh-4rem)] py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-6">
        {/* Hero Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-indigo-600">
                <Chrome className="h-4 w-4" />
                Manifest V3 Browser Extension
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
                Verify Posts &amp; Images{' '}
                <span className="gradient-brand-text">Right Inside Chrome</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                The VeriRadar Manifest V3 Chrome Extension connects directly to this backend&apos;s
                ten-agent verification API. Right-click any image, pick media from a webpage, or
                extract visible social post text on Instagram, Facebook, LinkedIn, X/Twitter, and
                standard news articles.
              </p>
            </div>
            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 px-4 py-3 text-xs">
              <p className="font-semibold text-indigo-900">Extension Package Path</p>
              <p className="mt-1 font-mono font-bold text-indigo-700">/chrome-extension/</p>
              <p className="mt-1 text-[11px] text-slate-600">
                Ready for Chrome Developer Mode (Load Unpacked)
              </p>
            </div>
          </div>

          {/* Backend Endpoint Copy Box */}
          <div className="mt-6 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800">
                Verification Backend Origin (paste into the Extension Settings field)
              </p>
              <p className="mt-0.5 truncate font-mono text-xs text-indigo-700">{backendOrigin}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyOrigin()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied Origin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-500" />
                  Copy Backend URL
                </>
              )}
            </button>
          </div>
        </div>

        {/* Capabilities Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: MousePointerClick,
              title: 'Right-Click & On-Page Selection',
              body: 'Use the Chrome context menu ("Verify Image with VeriRadar") or click "Pick Image on Page" to select any image with an interactive highlight.',
            },
            {
              icon: Globe,
              title: 'Social & News Post Extraction',
              body: 'Best-effort extraction for Instagram, Facebook, LinkedIn, X/Twitter, and standard articles—plus manual edit fields whenever a platform restricts DOM access.',
            },
            {
              icon: FileSearch,
              title: 'Live 10-Agent Progress & Full Report',
              body: 'Streams real-time backend verification progress directly inside the popup, displays the verdict, score, and top findings, and links to the full web report.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-3.5 font-display text-base font-bold text-slate-900">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.body}</p>
              </div>
            );
          })}
        </div>

        {/* Step-by-Step Setup & Privacy Section */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Install in Google Chrome (Developer Mode)
            </h2>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-mono text-[11px] font-bold text-indigo-700">
                  1
                </span>
                <span>
                  Open <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">chrome://extensions</code> in Google Chrome and enable <strong>Developer mode</strong> in the top-right corner.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-mono text-[11px] font-bold text-indigo-700">
                  2
                </span>
                <span>
                  Click <strong>Load unpacked</strong> and select the{' '}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">chrome-extension</code>{' '}
                  folder from this project workspace.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-mono text-[11px] font-bold text-indigo-700">
                  3
                </span>
                <span>
                  Pin the VeriRadar icon to your Chrome toolbar, click it, and paste the backend
                  origin shown above into the extension&apos;s Backend URL field.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-mono text-[11px] font-bold text-indigo-700">
                  4
                </span>
                <span>
                  Right-click any image on a webpage or open the popup on a social media post to
                  edit the extracted caption/URL and launch live ten-agent verification.
                </span>
              </li>
            </ol>
          </section>

          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-5">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-indigo-600" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Privacy &amp; Minimal Permissions
              </h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>No background browsing tracking:</strong> Content extraction runs strictly
                  on demand when you right-click an image or click the extension popup.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Editable before sending:</strong> Review and edit the captured image URL,
                  caption text, and page link before anything is sent to the verification server.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Minimal MV3 permissions:</strong> Requests only{' '}
                  <code className="font-mono text-[11px]">activeTab</code>,{' '}
                  <code className="font-mono text-[11px]">contextMenus</code>,{' '}
                  <code className="font-mono text-[11px]">scripting</code>, and{' '}
                  <code className="font-mono text-[11px]">storage</code>.
                </span>
              </li>
            </ul>
          </section>
        </div>

        {/* Bottom CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p className="text-xs text-slate-600">
            Prefer verifying directly in the browser without installing an extension?
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onStartAnalysis}
              className="gradient-brand-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              Open Web Analyzer
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenMethodology}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Methodology
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
