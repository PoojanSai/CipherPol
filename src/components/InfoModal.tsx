import { CheckCircle2, X } from 'lucide-react';

export type InfoModalTopic = 'privacy' | 'terms' | 'methodology' | 'contact' | 'extension';

interface InfoModalProps {
  topic: InfoModalTopic | null;
  onClose: () => void;
  onGoToAnalyze: () => void;
}

const MODAL_CONTENT: Record<
  InfoModalTopic,
  { title: string; subtitle: string; paragraphs: string[]; ctaLabel?: string }
> = {
  privacy: {
    title: 'Privacy & Retention Policy',
    subtitle: 'Transparent handling of submitted images, claims, and URLs',
    paragraphs: [
      'VeriRadar processes verification payloads transiently using stateless server-side requests (store: false) so your uploaded media and text claims are not retained for model training.',
      'Your saved analysis history is stored locally in your browser so you can review or permanently delete individual reports at any time.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'Responsible use of probabilistic verification signals',
    paragraphs: [
      'VeriRadar provides calibrated AI manipulation indicators and live web fact-checking citations for journalistic, educational, and personal digital-literacy workflows.',
      'Automated signals are analytical aids rather than definitive legal proof. Always corroborate critical claims with primary sources before formal publication or enforcement.',
    ],
  },
  methodology: {
    title: 'Multimodal Verification Methodology',
    subtitle: 'How VeriRadar combines visual forensics with live web grounding',
    paragraphs: [
      'Layer 1 — Visual & Metadata Forensics: Evaluates lighting consistency, shadow geometry, glyph integrity, face-swap cues, and EXIF/C2PA provenance availability.',
      'Layer 2 — Live Search Fact Grounding: Extracts explicit claims from text, URLs, or embedded image OCR and cross-references them against live web sources.',
      'Layer 3 — Calibrated Confidence Reporting: Outputs transparent probability bands and confidence tiers so analysts clearly see when signals are decisive versus uncertain.',
    ],
    ctaLabel: 'Try Live Verification',
  },
  contact: {
    title: 'Contact & Research Desk',
    subtitle: 'Newsroom partnerships, academic benchmarks, and support',
    paragraphs: [
      'For newsroom verification desk onboarding, academic evaluation datasets, or bug reports, reach the VeriRadar team at verification@veriradar.org.',
      'You can also test any multimodal claim immediately using the Analyze workspace without creating an account.',
    ],
    ctaLabel: 'Open Analyze Workspace',
  },
  extension: {
    title: 'VeriRadar Chrome Extension',
    subtitle: 'Right-click any image, screenshot, or headline directly on the web',
    paragraphs: [
      'The VeriRadar browser extension brings one-click visual forensics and live web fact-checking directly into your browser context menu.',
      'While the extension is packaged for Chromium browsers, you can use the exact same multimodal URL and clipboard-paste (Ctrl/Cmd+V) engine right now inside the web Analyze workspace.',
    ],
    ctaLabel: 'Paste Screenshot or URL Now',
  },
};

export function InfoModal({ topic, onClose, onGoToAnalyze }: InfoModalProps) {
  if (!topic) return null;
  const content = MODAL_CONTENT[topic];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="info-modal-title"
              className="font-display text-xl font-bold tracking-tight text-slate-900"
            >
              {content.title}
            </h2>
            <p className="mt-1 text-xs text-slate-500">{content.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-slate-600">
          {content.paragraphs.map((p) => (
            <p key={p} className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-indigo-600" />
              <span>{p}</span>
            </p>
          ))}
        </div>

        <div className="mt-7 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          {content.ctaLabel && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToAnalyze();
              }}
              className="gradient-brand-btn rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              {content.ctaLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
