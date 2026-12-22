import { useState } from 'react';
import { ArrowRight, BookOpen, Eye, Info, Sparkles } from 'lucide-react';
import { MISINFORMATION_SCENARIOS } from '../data/scenarios';
import type { MisinformationScenario, ScenarioCategory, ScenarioPrefill } from '../types/verification';

interface ScenariosPageProps {
  onStartScenario: (prefill: ScenarioPrefill) => void;
  onGoToAnalyze: () => void;
}

const CATEGORIES: Array<'All' | ScenarioCategory> = [
  'All',
  'Old Images as Recent Events',
  'Genuine Images with False Captions',
  'AI-Generated Images',
  'Manipulated Photographs',
  'Incorrect Locations',
  'Misleading News & Social Claims',
  'Out of Original Context',
];

export function ScenariosPage({ onStartScenario, onGoToAnalyze }: ScenariosPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ScenarioCategory>('All');

  const visibleScenarios =
    selectedCategory === 'All'
      ? MISINFORMATION_SCENARIOS
      : MISINFORMATION_SCENARIOS.filter((s) => s.category === selectedCategory);

  const handleLaunch = (scenario: MisinformationScenario) => {
    onStartScenario({
      scenarioId: scenario.id,
      title: scenario.title,
      category: scenario.category,
      imageUrl: scenario.imageUrl,
      imageFileName: scenario.imageFileName,
      caption: scenario.exampleCaption,
      url: scenario.exampleUrl,
    });
  };

  return (
    <div className="bg-radar-grid hero-light-wash min-h-[calc(100vh-4rem)] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-wider text-indigo-600">
              Educational Verification Benchmarks
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Misinformation <span className="gradient-brand-text">Scenarios</span>
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              Explore realistic misinformation patterns across seven common manipulation categories.
              Select any scenario to automatically load its image and caption into the live
              ten-agent verification pipeline.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToAnalyze}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-2xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 whitespace-nowrap shrink-0"
          >
            Submit Your Own Content
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Educational Disclaimer Banner */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-cyan-200/90 bg-cyan-50/70 px-4 py-3.5 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-slate-900">
              Educational Examples — Simulated Scenarios:
            </strong>{' '}
            Every scenario below is a constructed educational case designed to demonstrate how
            multimodal forensics, geolocation, and live web search operate. Clicking{' '}
            <strong className="font-semibold text-slate-900">Start Verification</strong> runs the
            real backend AI and live search pipeline—results are never pre-baked or hardcoded.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="group"
          aria-label="Filter scenarios by misinformation category"
          className="mt-6 flex flex-wrap items-center gap-1.5"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Scenarios Grid */}
        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" data-testid="scenarios-grid">
          {visibleScenarios.map((scenario) => (
            <article
              key={scenario.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition-colors hover:border-indigo-200"
            >
              {/* Sample Image */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                {scenario.imageUrl ? (
                  <img
                    src={scenario.imageUrl}
                    alt={scenario.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
                    <Eye className="h-8 w-8" />
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent px-4 pb-3 pt-8">
                  <p className="font-mono text-[11px] font-medium text-cyan-200">
                    Simulated Educational Scenario · {scenario.inputCombinationLabel}
                  </p>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold text-indigo-600">{scenario.category}</p>
                <h2 className="mt-1 font-display text-base font-bold leading-snug text-slate-900">
                  {scenario.title}
                </h2>

                <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold text-slate-500">Example Caption</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-800">
                    &ldquo;{scenario.exampleCaption}&rdquo;
                  </p>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  {scenario.explanation}
                </p>

                <div className="mt-3.5 border-t border-slate-100 pt-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                    What the agents inspect
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-slate-500">
                    {scenario.whatToWatchFor.map((cue) => (
                      <li key={cue} className="flex items-start gap-1.5">
                        <span className="mt-0.5 text-indigo-500" aria-hidden="true">
                          •
                        </span>
                        <span>{cue}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-auto pt-5">
                  <button
                    type="button"
                    onClick={() => handleLaunch(scenario)}
                    className="gradient-brand-btn inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all active:scale-[0.98]"
                  >
                    <Sparkles className="h-4 w-4" />
                    Start Verification
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
