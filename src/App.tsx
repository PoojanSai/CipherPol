import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, MailWarning, RefreshCw, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { InfoModal, type InfoModalTopic } from './components/InfoModal';
import { Navbar, type AppRoute } from './components/Navbar';
import { SEED_REPORTS } from './data/samples';
import { AboutPage } from './pages/AboutPage';
import { AnalyzePage } from './pages/AnalyzePage';
import { ExtensionPage } from './pages/ExtensionPage';
import { GuidesPage } from './pages/GuidesPage';
import { HistoryPage } from './pages/HistoryPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MethodologyPage } from './pages/MethodologyPage';
import { ReportPage } from './pages/ReportPage';
import { ScenariosPage } from './pages/ScenariosPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  deleteAccountUser,
  formatFirebaseAuthError,
  mapFirebaseUser,
  refreshEmailVerificationStatus,
  resendVerificationEmail,
  signOutAccount,
  subscribeToAuthState,
  updateAccountDisplayName,
} from './services/authService';
import {
  deleteAllUserAnalyses,
  deleteUserAccountData,
  deleteUserAnalysis,
  ensureUserProfile,
  listUserAnalyses,
  saveAnalysisReport,
  updateUserDisplayNameInFirestore,
  updateUserPlanInFirestore,
} from './services/firestoreService';
import type {
  ScenarioPrefill,
  UserAccount,
  VerificationReport,
} from './types/verification';
import {
  loadGuestReports,
  loadProUnlocked,
  saveGuestReports,
  saveProUnlocked,
} from './utils/storage';

function parseRouteFromLocation(): AppRoute {
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    return { page: 'analyze' };
  }
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/analyze') return { page: 'analyze' };
  if (path === '/scenarios') return { page: 'scenarios' };
  if (path === '/history' || path === '/analyses' || path === '/archive') return { page: 'history' };
  if (path === '/methodology') return { page: 'methodology' };
  if (path === '/about') return { page: 'about' };
  if (path === '/settings' || path === '/account') return { page: 'settings' };
  if (path === '/extension') return { page: 'extension' };
  if (path === '/login') return { page: 'login', mode: 'login' };
  if (path === '/signup' || path === '/register') return { page: 'login', mode: 'signup' };
  if (path === '/guides') return { page: 'guides' };
  if (path.startsWith('/guides/')) {
    return { page: 'guides', articleId: decodeURIComponent(path.slice('/guides/'.length)) };
  }
  if (path.startsWith('/result/')) {
    return { page: 'result', reportId: decodeURIComponent(path.slice('/result/'.length)) };
  }
  return { page: 'home' };
}

function parseExtensionPrefillFromQuery(): ScenarioPrefill | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const caption = params.get('caption')?.trim() || undefined;
  const url = params.get('url')?.trim() || undefined;
  const imageUrl = params.get('imageUrl')?.trim() || undefined;
  if (!caption && !url && !imageUrl) return null;
  return {
    scenarioId: 'extension-capture',
    title: 'Imported from Chrome Extension',
    category: 'Misleading News & Social Claims',
    caption,
    url,
    imageUrl,
  };
}

function routeToPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'analyze':
      return '/analyze';
    case 'scenarios':
      return '/scenarios';
    case 'history':
      return '/history';
    case 'methodology':
      return '/methodology';
    case 'about':
      return '/about';
    case 'settings':
      return '/settings';
    case 'extension':
      return '/extension';
    case 'login':
      return route.mode === 'signup' ? '/signup' : '/login';
    case 'guides':
      return route.articleId ? `/guides/${encodeURIComponent(route.articleId)}` : '/guides';
    case 'result':
      return `/result/${encodeURIComponent(route.reportId)}`;
  }
}

function VeriRadarShell() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [guestReports, setGuestReports] = useState<VerificationReport[]>(() => loadGuestReports());
  const [cloudReports, setCloudReports] = useState<VerificationReport[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);

  const [user, setUser] = useState<UserAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [scenarioPrefill, setScenarioPrefill] = useState<ScenarioPrefill | null>(() =>
    parseExtensionPrefillFromQuery()
  );

  const [proUnlocked, setProUnlocked] = useState<boolean>(() => loadProUnlocked());
  const [infoModal, setInfoModal] = useState<InfoModalTopic | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Fetch report from backend job store if opened directly via /result/<id> (e.g. from Chrome Extension)
  useEffect(() => {
    if (route.page !== 'result') return;
    const allKnown = user ? [...cloudReports, ...SEED_REPORTS] : guestReports;
    if (allKnown.some((r) => r.id === route.reportId)) return;

    let active = true;
    void (async () => {
      try {
        const res = await fetch(`/api/analyses/${encodeURIComponent(route.reportId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.report) {
          setGuestReports((prev) => [data.report, ...prev.filter((r) => r.id !== data.report.id)]);
        }
      } catch {
        // Non-blocking lookup
      }
    })();

    return () => {
      active = false;
    };
  }, [route, user, cloudReports, guestReports]);

  // Persist guest reports locally (strictly isolated from registered users' archives)
  useEffect(() => {
    saveGuestReports(guestReports);
  }, [guestReports]);

  useEffect(() => {
    saveProUnlocked(proUnlocked);
  }, [proUnlocked]);

  // Listen to real Firebase Auth session state
  useEffect(() => {
    const unsubscribe = subscribeToAuthState((firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setCloudReports([]);
        setLoadingCloud(false);
        setAuthReady(true);
        return;
      }

      const mapped = mapFirebaseUser(firebaseUser);
      setUser(mapped);
      setAuthReady(true);

      if (mapped.emailVerified) {
        setLoadingCloud(true);
        void (async () => {
          try {
            const plan = await ensureUserProfile(mapped);
            setUser((prev) => (prev ? { ...prev, plan } : prev));
            if (plan === 'pro') setProUnlocked(true);
            const saved = await listUserAnalyses(mapped.id);
            setCloudReports(saved);
          } catch (err) {
            console.error('[VeriRadar Cloud Sync Error]', err);
            setAuthNotice(
              'Signed in, but could not load your cloud archive right now. New analyses will still display immediately.'
            );
          } finally {
            setLoadingCloud(false);
          }
        })();
      } else {
        setCloudReports([]);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    const nextPath = routeToPath(next);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (sectionId: string) => {
    if (route.page !== 'home') {
      navigate({ page: 'home' });
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Active report list strictly respects user isolation:
  // Registered verified users see ONLY their private cloud reports + public sample reports.
  // Guests see ONLY guest session reports + public sample reports.
  const visibleReports: VerificationReport[] = user
    ? [...cloudReports, ...SEED_REPORTS]
    : guestReports;

  const handleReportCreated = (report: VerificationReport) => {
    if (user) {
      const ownedReport: VerificationReport = { ...report, ownerId: user.id };
      setCloudReports((prev) => [ownedReport, ...prev.filter((r) => r.id !== ownedReport.id)]);
      if (user.emailVerified) {
        void saveAnalysisReport(user, ownedReport).catch((err) => {
          console.error('[VeriRadar Save Analysis Error]', err);
          setAuthNotice('Report generated, but saving to your cloud archive failed.');
        });
      }
    } else {
      setGuestReports((prev) => [report, ...prev.filter((r) => r.id !== report.id)]);
    }
    setScenarioPrefill(null);
    showToast(`Verification complete — ${report.verdict}`);
    navigate({ page: 'result', reportId: report.id });
  };

  const handleSelectScenario = (prefill: ScenarioPrefill) => {
    setScenarioPrefill(prefill);
    showToast(`Loaded scenario: ${prefill.title}`);
    navigate({ page: 'analyze', initialTab: prefill.imageUrl ? 'media' : 'text' });
  };

  const handleDeleteReport = (reportId: string) => {
    if (user) {
      setCloudReports((prev) => prev.filter((r) => r.id !== reportId));
      if (user.emailVerified) {
        void deleteUserAnalysis(user.id, reportId).catch((err) => {
          console.error('[VeriRadar Delete Error]', err);
        });
      }
    } else {
      setGuestReports((prev) => prev.filter((r) => r.id !== reportId));
    }
  };

  const handleAuthSuccess = (account: UserAccount, notice?: string) => {
    setUser(account);
    if (notice) setAuthNotice(notice);
    showToast(`Signed in as ${account.name}`);
    navigate({ page: 'analyze' });
  };

  const handleSignOut = async () => {
    try {
      await signOutAccount();
      setUser(null);
      setCloudReports([]);
      setAuthNotice(null);
      showToast('Signed out successfully.');
      navigate({ page: 'home' });
    } catch (err) {
      setAuthNotice(formatFirebaseAuthError(err));
    }
  };

  const handleUpdateDisplayName = async (newName: string) => {
    const updated = await updateAccountDisplayName(newName);
    setUser((prev) => (prev ? { ...updated, plan: prev.plan } : updated));
    if (updated.emailVerified) {
      await updateUserDisplayNameInFirestore(updated, newName);
    }
  };

  const handleClearSavedHistory = async () => {
    if (!user) return;
    if (user.emailVerified) {
      await deleteAllUserAnalyses(user.id);
    }
    setCloudReports([]);
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    if (user.emailVerified) {
      await deleteUserAccountData(user.id);
    }
    await deleteAccountUser();
    setUser(null);
    setCloudReports([]);
    setAuthNotice(null);
    showToast('Your account and saved verification archive have been permanently deleted.');
    navigate({ page: 'home' });
  };

  const handleUnlockPro = () => {
    setProUnlocked(true);
    if (user) {
      const updated: UserAccount = { ...user, plan: 'pro' };
      setUser(updated);
      if (user.emailVerified) {
        void updateUserPlanInFirestore(updated, 'pro').catch(() => {
          // Non-blocking plan sync
        });
      }
    }
  };

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      setAuthNotice('Verification email sent! Check your inbox and then click Refresh Status.');
    } catch (err) {
      setAuthNotice(formatFirebaseAuthError(err));
    }
  };

  const handleRefreshVerification = async () => {
    try {
      const refreshed = await refreshEmailVerificationStatus();
      if (refreshed) {
        setUser(refreshed);
        if (refreshed.emailVerified) {
          setAuthNotice('Email verified! Your private cloud verification archive is now active.');
          await ensureUserProfile(refreshed);
          const saved = await listUserAnalyses(refreshed.id);
          setCloudReports(saved);
        } else {
          setAuthNotice('Email is not verified yet. Please open the link sent to your inbox first.');
        }
      }
    } catch (err) {
      setAuthNotice(formatFirebaseAuthError(err));
    }
  };

  const sampleReport = SEED_REPORTS[0];
  const activeReport =
    route.page === 'result'
      ? visibleReports.find((r) => r.id === route.reportId) ??
        SEED_REPORTS.find((r) => r.id === route.reportId) ??
        sampleReport
      : sampleReport;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar
        route={route}
        user={user}
        reportCount={visibleReports.length}
        onNavigate={navigate}
        onScrollToSection={scrollToSection}
        onSignOut={() => void handleSignOut()}
      />

      {/* Email Verification / Auth Notice Banner (only shown when relevant) */}
      {authReady && (authNotice || (user && !user.emailVerified)) && (
        <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MailWarning className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {authNotice ||
                  `Please verify ${user?.email} to save your verification history securely in the cloud.`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {user && !user.emailVerified && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleResendVerification()}
                    className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    Resend email
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRefreshVerification()}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-2.5 py-1 font-semibold text-white hover:bg-amber-800"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh Status
                  </button>
                </>
              )}
              {authNotice && (
                <button
                  type="button"
                  onClick={() => setAuthNotice(null)}
                  aria-label="Dismiss notice"
                  className="rounded p-1 text-amber-700 hover:bg-amber-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {route.page === 'home' && (
          <LandingPage
            sampleReport={sampleReport}
            proUnlocked={proUnlocked}
            onNavigate={navigate}
            onReportCreated={handleReportCreated}
            onUnlockPro={handleUnlockPro}
            onOpenInfoModal={setInfoModal}
          />
        )}

        {route.page === 'analyze' && (
          <AnalyzePage
            initialTab={route.initialTab}
            user={user}
            prefill={scenarioPrefill}
            onClearPrefill={() => setScenarioPrefill(null)}
            onReportCreated={handleReportCreated}
            onOpenSampleReport={(id) => navigate({ page: 'result', reportId: id })}
            onOpenScenarios={() => navigate({ page: 'scenarios' })}
            onOpenMethodology={() => navigate({ page: 'methodology' })}
          />
        )}

        {route.page === 'scenarios' && (
          <ScenariosPage
            onStartScenario={handleSelectScenario}
            onGoToAnalyze={() => {
              setScenarioPrefill(null);
              navigate({ page: 'analyze' });
            }}
          />
        )}

        {route.page === 'result' && (
          <ReportPage
            report={activeReport}
            proUnlocked={proUnlocked}
            onUnlockPro={handleUnlockPro}
            onBackToHistory={() => navigate({ page: 'history' })}
            onStartNewAnalysis={() => navigate({ page: 'analyze' })}
            onNotify={showToast}
          />
        )}

        {route.page === 'history' && (
          <HistoryPage
            reports={visibleReports}
            user={user}
            loadingCloud={loadingCloud}
            onOpenReport={(reportId) => navigate({ page: 'result', reportId })}
            onDeleteReport={handleDeleteReport}
            onStartNewAnalysis={() => navigate({ page: 'analyze' })}
            onSignIn={() => navigate({ page: 'login', mode: 'login' })}
            onNotify={showToast}
          />
        )}

        {route.page === 'methodology' && (
          <MethodologyPage
            onStartAnalysis={() => navigate({ page: 'analyze' })}
            onOpenScenarios={() => navigate({ page: 'scenarios' })}
            onOpenAbout={() => navigate({ page: 'about' })}
          />
        )}

        {route.page === 'about' && (
          <AboutPage
            onStartAnalysis={() => navigate({ page: 'analyze' })}
            onOpenMethodology={() => navigate({ page: 'methodology' })}
            onOpenExtension={() => navigate({ page: 'extension' })}
          />
        )}

        {route.page === 'settings' && (
          <SettingsPage
            user={user}
            savedReportCount={cloudReports.length}
            onUpdateDisplayName={handleUpdateDisplayName}
            onResendVerification={handleResendVerification}
            onRefreshVerification={handleRefreshVerification}
            onClearSavedHistory={handleClearSavedHistory}
            onDeleteAccount={handleDeleteAccount}
            onSignOut={handleSignOut}
            onOpenArchive={() => navigate({ page: 'history' })}
            onSignIn={() => navigate({ page: 'login', mode: 'login' })}
            onNotify={showToast}
          />
        )}

        {route.page === 'extension' && (
          <ExtensionPage
            onStartAnalysis={() => navigate({ page: 'analyze' })}
            onOpenMethodology={() => navigate({ page: 'methodology' })}
          />
        )}

        {route.page === 'guides' && (
          <GuidesPage
            selectedArticleId={route.articleId}
            onSelectArticle={(articleId) => navigate({ page: 'guides', articleId })}
            onStartAnalysis={() => navigate({ page: 'analyze' })}
          />
        )}

        {route.page === 'login' && (
          <LoginPage
            initialMode={route.mode}
            onAuthSuccess={handleAuthSuccess}
            onContinueAsGuest={() => navigate({ page: 'analyze' })}
          />
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onScrollToSection={scrollToSection}
        onOpenInfoModal={setInfoModal}
        sampleReportId={sampleReport.id}
      />

      <InfoModal
        topic={infoModal}
        onClose={() => setInfoModal(null)}
        onGoToAnalyze={() => navigate({ page: 'analyze' })}
      />

      {/* Global Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />
          <span className="flex-1">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VeriRadarShell />
    </ErrorBoundary>
  );
}
