import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { GUIDE_ARTICLES } from '../data/samples';

interface GuidesPageProps {
  selectedArticleId?: string;
  onSelectArticle: (articleId?: string) => void;
  onStartAnalysis: () => void;
}

export function GuidesPage({
  selectedArticleId,
  onSelectArticle,
  onStartAnalysis,
}: GuidesPageProps) {
  const activeArticle = selectedArticleId
    ? GUIDE_ARTICLES.find((a) => a.id === selectedArticleId)
    : undefined;

  if (activeArticle) {
    return (
      <article className="bg-radar-grid min-h-[calc(100vh-4rem)] py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onSelectArticle(undefined)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Verification Guides
          </button>

          <div className="mt-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-10">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-indigo-600">{activeArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.readTime}</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.date}</span>
            </div>

            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              {activeArticle.title}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">{activeArticle.excerpt}</p>

            <div className="mt-6 aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img
                src={activeArticle.imageUrl}
                alt={activeArticle.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="mt-8 space-y-7">
              {activeArticle.sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {section.heading}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700 sm:text-base">
                    {section.body}
                  </p>
                </section>
              ))}
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-display text-sm font-bold text-slate-900">
                  Put these verification signals into practice
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Test an image, screenshot, text claim, or article URL right now.
                </p>
              </div>
              <button
                type="button"
                onClick={onStartAnalysis}
                className="gradient-brand-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
              >
                Start Analysis
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="bg-radar-grid hero-light-wash min-h-[calc(100vh-4rem)] py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-wider text-indigo-600">
            Research &amp; Methodology Guides
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl [text-wrap:balance]">
            How verification actually <span className="gradient-brand-text">works</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Practical guides for journalists, moderators, and everyday readers on C2PA provenance,
            visual forensics, and multimodal claim grounding.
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
                  <span className="font-semibold text-indigo-600">{article.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readTime}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.date}</span>
                </div>
                <h2 className="mt-2.5 font-display text-lg font-bold leading-snug text-slate-900">
                  {article.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                  {article.excerpt}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectArticle(article.id)}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <BookOpen className="h-4 w-4" />
                  Read full guide
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
