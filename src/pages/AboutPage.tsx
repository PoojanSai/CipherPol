import {
  AlertTriangle,
  ArrowRight,
  Chrome,
  Cpu,
  Layers,
  ShieldCheck,
} from 'lucide-react';

interface AboutPageProps {
  onStartAnalysis: () => void;
  onOpenMethodology: () => void;
  onOpenExtension: () => void;
}

const TEN_AGENTS = [
  '1. Image & Metadata Inspection Agent — validates file integrity, SHA-256 hash, structural fingerprint, EXIF headers, and C2PA provenance.',
  '2. Manipulation & Provenance Forensics Agent — inspects visual lighting, shadow consistency, edge blending, and potential synthetic indicators.',
  '3. Vision & Scene Intelligence Agent — identifies objects, scene context, visible OCR text, landmarks, and geographic clues.',
  '4. NLP Claim & Entity Extraction Agent — decomposes captions and webpage copy into verifiable claims, dates, entities, and sensational framing.',
  '5. Web Research & Source Verification Agent — retrieves live public news, official statements, and independent fact-checks via search grounding.',
  '6. Historical Image Investigation Agent — checks whether visual content reflects recycled archival events presented out of timeline.',
  '7. Geolocation Investigation Agent — compares visible architectural, linguistic, and environmental cues against claimed locations.',
  '8. Multimodal Cross-Verification Agent — audits image-to-caption alignment, agreements, contradictions, missing context, and unresolved claims.',
  '9. Verdict & Evidence-Support Scoring Agent — computes the 0–100 Evidence-Support Score and assigns TRUE, MISLEADING, FALSE, or INSUFFICIENT EVIDENCE.',
  '10. Explainable Report Assembly Agent — builds the structured A–J verification dossier, Markdown export, and downloadable PDF report.',
];

export function AboutPage({
  onStartAnalysis,
  onOpenMethodology,
  onOpenExtension,
}: AboutPageProps) {
  return (
    <div className="bg-radar-grid min-h-[calc(100vh-4rem)] py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {/* Official Project Header */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
          <p className="text-xs font-semibold tracking-wider text-indigo-600">
            Project Information &amp; System Architecture
          </p>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            AI-Powered Multimodal Misinformation Detection and Fact Verification System
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            VeriRadar is an explainable, evidence-first verification platform engineered to assist
            readers, journalists, researchers, and moderators in evaluating suspicious images,
            captions, social media claims, and news URLs through a transparent four-stage,
            ten-agent workflow.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartAnalysis}
              className="gradient-brand-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white"
            >
              Open Verification Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenMethodology}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Layers className="h-3.5 w-3.5 text-indigo-600" />
              Read Methodology
            </button>
            <button
              type="button"
              onClick={onOpenExtension}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Chrome className="h-3.5 w-3.5 text-indigo-600" />
              Chrome Extension
            </button>
          </div>
        </div>

        {/* 10 Required Subsections */}
        <div className="mt-6 space-y-5">
          {/* 1. Introduction */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <h2 className="font-display text-lg font-bold text-slate-900">1. Introduction</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Digital misinformation increasingly combines multiple modalities: an authentic archival
              photograph paired with an alarming false caption, a synthetic image shared alongside a
              fabricated breaking-news headline, or a misleading webpage linking unrelated events.
              The <strong className="font-semibold text-slate-900">AI-Powered Multimodal Misinformation Detection and Fact Verification System</strong>{' '}
              addresses this challenge by unifying byte-level media inspection, visual understanding,
              natural-language claim decomposition, live web search grounding, and structured
              cross-verification inside a single transparent web application and browser extension.
            </p>
          </section>

          {/* 2. Problem Statement */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <h2 className="font-display text-lg font-bold text-slate-900">2. Problem Statement</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Conventional fact-checking tools often examine only text claims or only image pixels in
              isolation. As a result, single-modality detectors frequently miss out-of-context
              misinformation—where an unedited photograph is genuinely real, yet the accompanying
              date, location, or causal claim is false. Conversely, opaque AI classifiers that return
              a single unlabeled percentage fail to show users why a conclusion was reached or which
              primary sources were checked.
            </p>
          </section>

          {/* 3. Objectives */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <h2 className="font-display text-lg font-bold text-slate-900">3. Objectives</h2>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
              <li>
                Support flexible multimodal submissions across any combination of uploaded images,
                captions/text claims, and public webpage URLs.
              </li>
              <li>
                Combine image forensics (EXIF, C2PA, hashing, manipulation cues) with visual scene
                intelligence, OCR text extraction, historical context checks, and geolocation analysis.
              </li>
              <li>
                Ground every factual claim in live external web evidence with clickable original
                source URLs and reliability ratings.
              </li>
              <li>
                Stream real-time progress across all four verification stages and ten agents without
                artificial timers or fabricated results.
              </li>
              <li>
                Provide private cloud verification archives for authenticated users, strict guest
                isolation, downloadable PDF dossiers, and a Manifest V3 Chrome extension.
              </li>
            </ul>
          </section>

          {/* 4. Proposed Solution */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <h2 className="font-display text-lg font-bold text-slate-900">4. Proposed Solution</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              The system implements a modular server-orchestrated pipeline where each investigative
              responsibility is assigned to a specialized agent. Submissions are validated on the
              backend, processed across four structured stages, and streamed live to the browser via
              Server-Sent Events (SSE). Rather than claiming absolute truth, the system presents an
              explainable A–J report detailing verified agreements, contradictions, missing context,
              clickable external citations, and explicit limitations.
            </p>
          </section>

          {/* 5. Main Features */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <h2 className="font-display text-lg font-bold text-slate-900">5. Main Features</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                '7 flexible input combinations (Image, Caption, URL, and all pairs/triplets)',
                'Real-time 4-stage / 10-agent SSE live verification progress tracker',
                'Comprehensive A–J verification dossier with interactive focal-region overlays',
                'One-click PDF (with embedded image) and Markdown report downloads',
                'Interactive Scenarios library covering 7 realistic misinformation categories',
                'Private owner-only Verification Archive with search, verdict/date filters & sorting',
                'Firebase Authentication (Email/Password, Google Sign-In, password reset, account deletion) + Guest Mode',
                'Manifest V3 Chrome Extension for right-click image & post verification on social platforms',
              ].map((feat) => (
                <div
                  key={feat}
                  className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700"
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 6. Ten-Agent Architecture */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-indigo-600" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                6. Ten-Agent Architecture
              </h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700">
              {TEN_AGENTS.map((line) => (
                <li
                  key={line}
                  className="rounded-xl border border-slate-200/70 bg-slate-50/60 px-3.5 py-2.5"
                >
                  {line}
                </li>
              ))}
            </ul>
          </section>

          {/* 7. Technology Stack */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <h2 className="font-display text-lg font-bold text-slate-900">7. Technology Stack</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <p className="font-semibold text-slate-900">Frontend &amp; Reporting</p>
                <p className="mt-1 text-slate-600">
                  React 19, TypeScript, Tailwind CSS, Vite, Lucide Icons, and client-side jsPDF
                  generation with embedded image support.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <p className="font-semibold text-slate-900">Backend &amp; Streaming</p>
                <p className="mt-1 text-slate-600">
                  Node.js, Express, Server-Sent Events (SSE), Multer upload handling, Node crypto
                  SHA-256 hashing, and SSRF-safe webpage extraction.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <p className="font-semibold text-slate-900">Multimodal AI &amp; Web Grounding</p>
                <p className="mt-1 text-slate-600">
                  Google Gemini via the official @google/genai SDK with server-side Interactions API
                  orchestration and live Google Search grounding.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <p className="font-semibold text-slate-900">Auth, Database &amp; Extension</p>
                <p className="mt-1 text-slate-600">
                  Firebase Authentication, Cloud Firestore with strict owner-only security rules,
                  and a Chrome Manifest V3 browser extension.
                </p>
              </div>
            </div>
          </section>

          {/* 8. Verification Workflow */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <h2 className="font-display text-lg font-bold text-slate-900">
              8. Verification Workflow
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              When a user submits content from the web application or Chrome extension, the server
              validates the file signature, text length, or public URL safety and returns a unique
              verification job ID. Stage 1 inspects binary metadata and visual forensic cues; Stage 2
              extracts scene/OCR details and textual factual claims in parallel; Stage 3 conducts
              external web research, historical image checks, and geolocation verification in
              parallel; and Stage 4 performs multimodal cross-verification, computes the
              Evidence-Support Score, and compiles the explainable report.
            </p>
          </section>

          {/* 9. Expected Applications */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <h2 className="font-display text-lg font-bold text-slate-900">
              9. Expected Applications
            </h2>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
              <li>
                <strong className="font-semibold text-slate-800">Journalism &amp; Newsrooms:</strong>{' '}
                Rapid triage of user-submitted photos, viral video stills, and breaking social claims
                prior to editorial review.
              </li>
              <li>
                <strong className="font-semibold text-slate-800">Academic &amp; OSINT Research:</strong>{' '}
                Structured capture of multimodal claims, metadata indicators, and retrieved web
                citations with exportable PDF/Markdown trails.
              </li>
              <li>
                <strong className="font-semibold text-slate-800">Media Literacy Education:</strong>{' '}
                Hands-on exploration of seven common misinformation tactics using clearly labeled
                educational scenarios.
              </li>
              <li>
                <strong className="font-semibold text-slate-800">Everyday Readers:</strong> Quick
                checking of forwarded posts and images directly from the web app or Chrome browser
                extension before resharing.
              </li>
            </ul>
          </section>

          {/* 10. Current Limitations */}
          <section className="rounded-2xl border border-amber-200/90 bg-amber-50/45 p-6 shadow-2xs">
            <div className="flex items-center gap-2 text-amber-900">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <h2 className="font-display text-lg font-bold">10. Current Limitations</h2>
            </div>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
              <li>
                Automated signals and Evidence-Support Scores are analytical aids—not definitive
                legal, forensic, or journalistic proof.
              </li>
              <li>
                Social media re-encoding routinely strips EXIF camera headers and C2PA provenance
                manifests from authentic photos, limiting metadata-only conclusions.
              </li>
              <li>
                Paywalled websites, private social media posts, and breaking events with sparse
                reporting may result in incomplete retrieval and an INSUFFICIENT EVIDENCE verdict.
              </li>
              <li>
                Historical image and geolocation investigations rely on visible landmarks, text, and
                publicly indexed web coverage rather than private reverse-image archives.
              </li>
              <li>
                Critical editorial, legal, or safety decisions should always be corroborated by
                qualified human fact-checkers and primary institutional sources.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
