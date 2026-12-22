import { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface TermTooltipProps {
  term: string;
  explanation: string;
}

export function TermTooltip({ term, explanation }: TermTooltipProps) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)}
        aria-label={`Explain ${term}`}
        aria-expanded={open}
        className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition-colors hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-500"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-30 mb-2 w-60 -translate-x-1/2 rounded-xl border border-slate-200 bg-slate-900 px-3 py-2 text-left text-[11px] font-normal leading-relaxed text-slate-100 shadow-lg"
        >
          <strong className="block font-semibold text-cyan-300">{term}</strong>
          <span className="mt-0.5 block">{explanation}</span>
        </span>
      )}
    </span>
  );
}
