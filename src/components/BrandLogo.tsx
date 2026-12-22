interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  const iconBox =
    size === 'lg'
      ? 'h-10 w-10 rounded-xl'
      : size === 'sm'
        ? 'h-7 w-7 rounded-lg'
        : 'h-8 w-8 rounded-lg';

  const textSize =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className={`${iconBox} relative inline-flex items-center justify-center bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white shadow-sm shadow-indigo-500/25 -rotate-6`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 rotate-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="7.5" strokeOpacity="0.45" />
          <path d="M12 4.5a7.5 7.5 0 0 1 7.5 7.5" />
          <path d="M9.5 12.2l1.8 1.8 3.6-4" />
        </svg>
      </span>
      <span className={`${textSize} font-display font-bold tracking-tight text-slate-900`}>
        Veri<span className="gradient-brand-text">Radar</span>
      </span>
    </span>
  );
}
