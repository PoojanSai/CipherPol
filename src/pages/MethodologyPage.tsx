import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Eye,
  FileSearch,
  FileText,
  GitCompareArrows,
  Globe,
  History,
  Info,
  Layers,
  MapPin,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { TermTooltip } from '../components/TermTooltip';

interface MethodologyPageProps {
  onStartAnalysis: () => void;
  onOpenScenarios: () => void;
  onOpenAbout: () => void;
}

const STAGES = [
  {
    number: '01',
    title: 'Stage 1 — Media Forensics & Metadata Inspection',
    summary:
      'Validates submitted files at the byte level, computes cryptographic and structural fingerprints, inspects embedded provenance headers, and examines visual manipulation indicators.',
    agents: [
      {
        id: 'Agent 1',
        name: 'Image & Metadata Inspection Agent',
        icon: FileSearch,
        bullets: [
          'Magic-byte validation across JPG, PNG, WEBP, GIF, BMP, and TIFF formats.',
          'Computes SHA-256 cryptographic digest and 64-bit structural perceptual fingerprint.',
          'Inspects EXIF headers (camera make/model, capture timestamp, GPS markers) and C2PA provenance credentials.',
        ],
      },
      {
        id: 'Agent 2',
        name: 'Manipulation & Provenance Forensics Agent',
        icon: Cpu,
        bullets: [
          'Evaluates lighting coherence, shadow geometry, perspective alignment, and edge blending.',
          'Flags potential synthetic generation or compositing cues while accounting for social re-compression.',
          'Explicitly notes that missing EXIF or C2PA metadata alone is never proof of fabrication.',
        ],
      },
    ],
  },
  {
    number: '02',
    title: 'Stage 2 — Visual Intelligence & Claim Extraction',
    summary:
      'Runs visual understanding and natural-language claim extraction in parallel so image content and textual assertions can be audited independently before cross-checking.',
    agents: [
      {
        id: 'Agent 3',
        name: 'Vision & Scene Intelligence Agent',
        icon: Eye,
        bullets: [
          'Identifies objects, architectural features, weather, crowd density, and scene context.',
          'Performs Optical Character Recognition (OCR) on signs, chyrons, banners, and embedded text.',
          'Extracts visible landmarks, vehicle plates, uniforms, and script clues for geographic review.',
        ],
      },
      {
        id: 'Agent 4',
        name: 'NLP Claim & Entity Extraction Agent',
        icon: FileText,
        bullets: [
          'Decomposes captions, social posts, and extracted webpage text into testable factual claims.',
          'Separates verifiable statements from subjective commentary or opinion.',
          'Extracts dates, locations, named people, organizations, numerical claims, and sensational framing.',
        ],
      },
    ],
  },
  {
    number: '03',
    title: 'Stage 3 — External Research, Historical & Geolocation Investigation',
    summary:
      'Grounds extracted claims and visual clues against live external search, fact-checking organizations, historical image context, and geographic indicators.',
    agents: [
      {
        id: 'Agent 5',
        name: 'Web Research & Source Verification Agent',
        icon: Globe,
        bullets: [
          'Queries live web search for official reports, wire agencies, and independent fact-checkers.',
          'Categorizes retrieved pages into supporting versus contradicting evidence with reliability tiers.',
          'Preserves original clickable URLs and publication dates—never fabricating citations.',
        ],
      },
      {
        id: 'Agent 6',
        name: 'Historical Image Investigation Agent',
        icon: History,
        bullets: [
          'Searches for earlier online appearances of the same scene, event, or archival photograph.',
          'Flags out-of-context reuse where older disaster, protest, or weather photos are recycled as breaking news.',
          'Records honest uncertainty when reverse-context search returns no confirmed archival match.',
        ],
      },
      {
        id: 'Agent 7',
        name: 'Geolocation Investigation Agent',
        icon: MapPin,
        bullets: [
          'Cross-checks visible signage, architecture, terrain, road markings, and climate cues against claimed locations.',
          'Flags location mismatches when visual indicators point to a different city, country, or hemisphere.',
          'Reports location consistency status transparently when geographic clues are insufficient.',
        ],
      },
    ],
  },
  {
    number: '04',
    title: 'Stage 4 — Cross-Verification, Reasoning & Explainable Reporting',
    summary:
      'Synthesizes all upstream agent outputs into an auditable agreement/contradiction matrix, computes a transparent evidence-support score, and generates the structured report.',
    agents: [
      {
        id: 'Agent 8',
        name: 'Multimodal Cross-Verification Agent',
        icon: GitCompareArrows,
        bullets: [
          'Compares what is actually depicted in the image against what the caption or URL claims.',
          'Lists confirmed agreements, direct contradictions, missing information, and unresolved claims.',
          'Assesses out-of-context pairing risk even when an image itself is an unedited photograph.',
        ],
      },
      {
        id: 'Agent 9',
        name: 'Verdict & Evidence-Support Scoring Agent',
        icon: Scale,
        bullets: [
          'Assigns one of four primary verdicts: TRUE, MISLEADING, FALSE, or INSUFFICIENT EVIDENCE.',
          'Computes an Evidence-Support Score (0–100) reflecting retrieved evidence quality, relevance, and cross-source consistency.',
          'Applies strict epistemic safeguards: defaults to INSUFFICIENT EVIDENCE whenever external sources are unavailable or conflicting.',
        ],
      },
      {
        id: 'Agent 10',
        name: 'Explainable Report Assembly Agent',
        icon: Layers,
        bullets: [
          'Compiles Sections A through J with plain-language reasoning and transparent limitations.',
          'Records the execution ledger for all 10 agents (completed, skipped, or failed) with real durations.',
          'Formats data for interactive review, Markdown export, and downloadable PDF reporting.',
        ],
      },
    ],
  },
];

export function MethodologyPage({
  onStartAnalysis,
  onOpenScenarios,
  onOpenAbout,
}: MethodologyPageProps) {
  return (
    <div className="bg-radar-grid min-h-[calc(100vh-4rem)] py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Header */}
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-indigo-600">
            Verification Methodology
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Four Stages,{' '}
            <span className="gradient-brand-text">Ten Specialized Agents</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            VeriRadar avoids opaque black-box scores by breaking multimodal verification into four
            transparent stages executed by ten specialized analytical agents. Every skipped step,
            retrieved citation, and limitation is surfaced directly in the final report.
          </p>
        </div>

        {/* Visual Data-Flow Architecture Diagram */}
        <section
          aria-labelledby="workflow-diagram-heading"
          className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2
                id="workflow-diagram-heading"
                className="font-display text-base font-bold text-slate-900"
              >
                End-to-End Verification Workflow Diagram
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Real-time data flow across input ingestion, parallel forensic &amp; research agents,
                and explainable report synthesis
              </p>
            </div>
            <span className="font-mono text-[11px] font-semibold text-indigo-700">
              SSE Live Telemetry · 4 Stages · 10 Agents
            </span>
          </div>

          {/* Structured Accessible Visual Flow Diagram */}
          <div className="mt-6 space-y-3">
            {/* Input Row */}
            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                Input Ingestion (7 Supported Combinations)
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-white bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-2xs">
                  Image Upload (JPG, PNG, WEBP, GIF, BMP, TIFF)
                </div>
                <div className="rounded-lg border border-white bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-2xs">
                  Caption, Claim, or Social Post Text
                </div>
                <div className="rounded-lg border border-white bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-2xs">
                  Public Webpage / Article URL (SSRF-Guarded)
                </div>
              </div>
            </div>

            <div className="flex justify-center text-indigo-400" aria-hidden="true">
              <ArrowDown className="h-4 w-4" />
            </div>

            {/* Stage 1 + Stage 2 Parallel Row */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="font-mono text-[11px] font-bold text-indigo-700">
                  STAGE 1 · MEDIA FORENSICS
                </p>
                <div className="mt-2 space-y-1.5 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800">
                    1. Image &amp; Metadata Inspection (EXIF · SHA-256 · C2PA)
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800">
                    2. Manipulation &amp; Provenance Forensics
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="font-mono text-[11px] font-bold text-blue-700">
                  STAGE 2 · PARALLEL INTELLIGENCE EXTRACTION
                </p>
                <div className="mt-2 space-y-1.5 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800">
                    3. Vision &amp; Scene Intelligence (Objects · OCR · Landmarks)
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800">
                    4. NLP Claim &amp; Entity Extraction (Claims · Dates · Locations)
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-center text-indigo-400" aria-hidden="true">
              <ArrowDown className="h-4 w-4" />
            </div>

            {/* Stage 3 Parallel Research Row */}
            <div className="rounded-xl border border-cyan-200/80 bg-cyan-50/40 p-4">
              <p className="font-mono text-[11px] font-bold text-cyan-800">
                STAGE 3 · PARALLEL EXTERNAL INVESTIGATION &amp; GROUNDING
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-cyan-100 bg-white px-3 py-2 text-xs font-medium text-slate-800">
                  5. Web Research &amp; Fact-Checkers
                </div>
                <div className="rounded-lg border border-cyan-100 bg-white px-3 py-2 text-xs font-medium text-slate-800">
                  6. Historical Image Investigation
                </div>
                <div className="rounded-lg border border-cyan-100 bg-white px-3 py-2 text-xs font-medium text-slate-800">
                  7. Geolocation Investigation
                </div>
              </div>
            </div>

            <div className="flex justify-center text-indigo-400" aria-hidden="true">
              <ArrowDown className="h-4 w-4" />
            </div>

            {/* Stage 4 Synthesis Row */}
            <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-white">
              <p className="font-mono text-[11px] font-bold text-cyan-300">
                STAGE 4 · CROSS-VERIFICATION, SCORING &amp; REPORTING
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-medium text-slate-100">
                  8. Multimodal Cross-Verification
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-medium text-slate-100">
                  9. Verdict &amp; Evidence-Support Scoring
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-medium text-slate-100">
                  10. Structured A–J &amp; PDF Report
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Detailed 4-Stage Cards */}
        <div className="mt-8 space-y-6">
          {STAGES.map((stage) => (
            <section
              key={stage.number}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
                  {stage.title}
                </h2>
                <span className="font-mono text-xs font-bold text-indigo-600">
                  STAGE {stage.number}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{stage.summary}</p>

              <div
                className={`mt-5 grid grid-cols-1 gap-4 ${
                  stage.agents.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
                }`}
              >
                {stage.agents.map((agent) => {
                  const Icon = agent.icon;
                  return (
                    <div
                      key={agent.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-100 bg-white text-indigo-600 shadow-2xs">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="font-mono text-[11px] font-semibold text-indigo-600">
                            {agent.id}
                          </p>
                          <h3 className="font-display text-sm font-bold text-slate-900">
                            {agent.name}
                          </h3>
                        </div>
                      </div>
                      <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
                        {agent.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Verdict Definitions & Scoring Discipline */}
        <section className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Verdict Definitions &amp; Evidence-Support Scoring
            </h2>
            <TermTooltip
              term="Evidence-Support Score"
              explanation="A 0–100 summary reflecting how strongly retrieved reliable evidence supports or contradicts the submitted content. It is not a calibrated probability of authenticity."
            />
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Every verdict follows strict epistemic rules. When reliable evidence cannot be retrieved
            or sources conflict, VeriRadar refuses to guess and assigns{' '}
            <strong className="font-semibold text-slate-900">INSUFFICIENT EVIDENCE</strong>.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {[
              {
                label: 'TRUE',
                tone: 'border-emerald-200 bg-emerald-50/60 text-emerald-800',
                Icon: ShieldCheck,
                desc: 'Substantiated by independent, reliable external sources with consistent visual, temporal, and geographic context.',
              },
              {
                label: 'MISLEADING',
                tone: 'border-amber-200 bg-amber-50/60 text-amber-900',
                Icon: Info,
                desc: 'Contains genuine media or partial truths framed with inaccurate context, recycled dates, wrong locations, or exaggerated claims.',
              },
              {
                label: 'FALSE',
                tone: 'border-red-200 bg-red-50/60 text-red-800',
                Icon: ShieldAlert,
                desc: 'Directly contradicted by authoritative reporting, official records, or clear evidence of fabricated/manipulated claims.',
              },
              {
                label: 'INSUFFICIENT EVIDENCE',
                tone: 'border-slate-200 bg-slate-50 text-slate-800',
                Icon: CheckCircle2,
                desc: 'External sources are unavailable, inaccessible, or inconclusive—preventing an honest confirmation or refutation.',
              },
            ].map((v) => {
              const Icon = v.Icon;
              return (
                <div key={v.label} className={`rounded-xl border p-4 ${v.tone}`}>
                  <div className="flex items-center gap-2 font-mono text-xs font-bold">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{v.label}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-white p-6 shadow-2xs">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              See the ten-agent pipeline in action
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Submit your own content or test an educational misinformation scenario.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartAnalysis}
              className="gradient-brand-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white"
            >
              Start Verification
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenScenarios}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Browse Scenarios
            </button>
            <button
              type="button"
              onClick={onOpenAbout}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              About System
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
