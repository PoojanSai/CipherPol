import { ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (next: AppRoute) => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenInfoModal: (topic: 'privacy' | 'terms' | 'methodology' | 'contact' | 'extension') => void;
  sampleReportId: string;
}

export function Footer({
  onNavigate,
  onScrollToSection,
  onOpenInfoModal,
  sampleReportId,
}: FooterProps) {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="inline-flex items-center"
              aria-label="VeriRadar Home"
            >
              <BrandLogo size="md" />
            </button>
            <p className="max-w-xs text-sm leading-relaxed text-slate-500">
              AI-powered multimodal misinformation detection and live fact verification platform.
            </p>
            <div className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <ShieldCheck className="h-5 w-5 text-indigo-600 shrink-0" />
              <div className="text-left">
                <p className="text-[11px] font-medium text-slate-500 leading-tight">
                  C2PA &amp; Live Search Grounded
                </p>
                <p className="text-xs font-semibold text-slate-900 leading-tight">
                  Open Verification Standard
                </p>
              </div>
            </div>
          </div>

          {/* Product */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-xs font-semibold tracking-wider text-slate-900">
              Product
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'analyze', initialTab: 'media' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Analyze
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'scenarios' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Scenarios
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'result', reportId: sampleReportId })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Sample Report
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'methodology' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Methodology
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'extension' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Chrome Extension
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'guides' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Guides
                </button>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-xs font-semibold tracking-wider text-slate-900">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'login', mode: 'signup' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Sign Up
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'login', mode: 'login' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Log In
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'history' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Verification Archive
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'settings' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Account &amp; Settings
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onScrollToSection('pricing')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Pricing
                </button>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-xs font-semibold tracking-wider text-slate-900">
              Legal
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('privacy')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('terms')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'methodology' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Verification Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-xs font-semibold tracking-wider text-slate-900">
              Support
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'about' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  About System
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'guides' })}
                  className="hover:text-slate-900 transition-colors"
                >
                  Help Center
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('contact')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© 2026 VeriRadar · AI-Powered Multimodal Misinformation Detection and Fact Verification System.</p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'methodology' })}
            className="font-medium text-slate-600 hover:text-indigo-600 transition-colors whitespace-nowrap"
          >
            Results are analytical signals, not definitive proof →
          </button>
        </div>
      </div>
    </footer>
  );
}
