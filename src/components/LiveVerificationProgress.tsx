import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MinusCircle,
  Radio,
} from 'lucide-react';
import type {
  AgentExecutionState,
  AnalysisJobStatus,
} from '../types/verification';

interface LiveVerificationProgressProps {
  job: AnalysisJobStatus;
  combinationLabel: string;
}

function stateBadgeStyle(status: AgentExecutionState): {
  label: string;
  classes: string;
  Icon: typeof Clock;
  spin?: boolean;
} {
  switch (status) {
    case 'completed':
      return {
        label: 'Completed',
        classes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        Icon: CheckCircle2,
      };
    case 'processing':
      return {
        label: 'Processing',
        classes: 'border-indigo-200 bg-indigo-50 text-indigo-700',
        Icon: Loader2,
        spin: true,
      };
    case 'failed':
      return {
        label: 'Failed',
        classes: 'border-red-200 bg-red-50 text-red-700',
        Icon: AlertCircle,
      };
    case 'skipped':
      return {
        label: 'Skipped',
        classes: 'border-slate-200 bg-slate-100 text-slate-500',
        Icon: MinusCircle,
      };
    default:
      return {
        label: 'Pending',
        classes: 'border-slate-200 bg-white text-slate-500',
        Icon: Clock,
      };
  }
}

export function LiveVerificationProgress({
  job,
  combinationLabel,
}: LiveVerificationProgressProps) {
  const completedCount = job.agents.filter((a) => a.status === 'completed').length;
  const skippedCount = job.agents.filter((a) => a.status === 'skipped').length;
  const processingCount = job.agents.filter((a) => a.status === 'processing').length;

  return (
    <div
      className="mt-6 rounded-2xl border border-indigo-200/90 bg-white p-5 text-left shadow-[0_14px_38px_-22px_rgba(37,99,235,0.18)] sm:p-7"
      aria-live="polite"
      data-testid="live-verification-progress"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
            <Loader2 className="h-5 w-5 animate-spin" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-700">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Radio className="h-3.5 w-3.5 text-cyan-600" />
                Live Server Stream
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-500">{job.id}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600">{combinationLabel}</span>
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-900 sm:text-xl">
              Ten-Agent Verification Pipeline Running
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">{job.stage}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-slate-600 tabular-nums shrink-0">
          <span>
            Completed: <strong className="text-emerald-700">{completedCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Active: <strong className="text-indigo-700">{processingCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Skipped: <strong className="text-slate-700">{skippedCount}</strong>
          </span>
        </div>
      </div>

      {/* Four Major Verification Stages */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {job.stages.map((st) => {
          const badge = stateBadgeStyle(st.status);
          const StageIcon = badge.Icon;
          const isCurrent = st.status === 'processing';
          return (
            <div
              key={st.stageNumber}
              className={`rounded-xl border p-3.5 transition-colors ${
                isCurrent
                  ? 'border-indigo-300 bg-indigo-50/45'
                  : st.status === 'completed'
                    ? 'border-emerald-200 bg-emerald-50/30'
                    : st.status === 'failed'
                      ? 'border-red-200 bg-red-50/40'
                      : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold text-slate-500">
                  Stage {st.stageNumber}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                >
                  <StageIcon className={`h-3 w-3 ${badge.spin ? 'animate-spin' : ''}`} />
                  {badge.label}
                </span>
              </div>
              <p className="mt-2 font-display text-xs font-bold text-slate-900 leading-snug">
                {st.title}
              </p>
            </div>
          );
        })}
      </div>

      {/* Ten Specialized Agents Execution Table */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <p className="font-display text-xs font-bold tracking-wide text-slate-700">
            Specialized Agent Execution Status (10 Agents)
          </p>
          <p className="text-[11px] text-slate-500">
            Statuses update directly from backend task completion events
          </p>
        </div>

        <div className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/40">
          {job.agents.map((agent) => {
            const badge = stateBadgeStyle(agent.status);
            const AgentIcon = badge.Icon;
            return (
              <div
                key={agent.id}
                className={`flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between ${
                  agent.status === 'processing' ? 'bg-indigo-50/50' : ''
                }`}
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="mt-0.5 font-mono text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                    {String(agent.order).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">
                      {agent.name}{' '}
                      <span className="font-normal text-slate-400">· Stage {agent.stageNumber}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">{agent.message}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pl-6 sm:pl-0 shrink-0">
                  {typeof agent.durationMs === 'number' && agent.status === 'completed' && (
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {agent.durationMs < 1000
                        ? `${agent.durationMs}ms`
                        : `${(agent.durationMs / 1000).toFixed(1)}s`}
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${badge.classes}`}
                  >
                    <AgentIcon className={`h-3 w-3 ${badge.spin ? 'animate-spin' : ''}`} />
                    {badge.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
