interface RadialScoreGaugeProps {
  label: string;
  displayValue: string;
  percentage: number;
  tone: 'amber' | 'crimson' | 'cyan' | 'indigo' | 'emerald';
}

const TONE_STROKE: Record<RadialScoreGaugeProps['tone'], { stroke: string; text: string }> = {
  amber: { stroke: '#D97706', text: 'text-amber-600' },
  crimson: { stroke: '#DC2626', text: 'text-red-600' },
  cyan: { stroke: '#0891B2', text: 'text-cyan-700' },
  indigo: { stroke: '#4F46E5', text: 'text-indigo-600' },
  emerald: { stroke: '#059669', text: 'text-emerald-600' },
};

export function RadialScoreGauge({
  label,
  displayValue,
  percentage,
  tone,
}: RadialScoreGaugeProps) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference - (clamped / 100) * circumference;
  const colors = TONE_STROKE[tone];

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/75 px-3 py-3.5 text-center">
      <span className="mb-2 text-[11px] font-medium text-slate-500">{label}</span>
      <div className="relative h-16 w-16">
        <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="5"
          />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={colors.stroke}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span
          className={`absolute inset-0 flex items-center justify-center font-mono text-sm font-semibold tabular-nums ${colors.text}`}
        >
          {displayValue}
        </span>
      </div>
    </div>
  );
}
