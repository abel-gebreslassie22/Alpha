import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  DollarSign,
  LogOut,
  Menu,
  Settings,
} from 'lucide-react';
import type { AuthUser, BankRecord, DashboardSummary, LanguageCode } from './types';
import { TRANSLATIONS } from './lib/i18n';
import { BrandLogoMark, CubeLoader } from './components/CubeLoader';
import { LoginScreen } from './components/LoginScreen';
import { HomePage, type RouteKey } from './components/HomePage';
import { TransferRequestsView } from './components/TransferRequestsView';
import { BanksView } from './components/BanksView';
import { PaymentQueriesView } from './components/PaymentQueriesView';

const LANGUAGES: LanguageCode[] = ['EN', 'AM', 'FR', 'RU'];

const FlagBadge: React.FC<{ code: LanguageCode }> = ({ code }) => {
  if (code === 'EN') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 rounded-full shrink-0" aria-hidden="true">
        <clipPath id="ukClipTop">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#ukClipTop)">
          <rect width="24" height="24" fill="#012169" />
          <path d="M0 0L24 24M24 0L0 24" stroke="#ffffff" strokeWidth="4.2" />
          <path d="M0 0L24 24M24 0L0 24" stroke="#C8102E" strokeWidth="2.2" />
          <path d="M12 0V24M0 12H24" stroke="#ffffff" strokeWidth="6.5" />
          <path d="M12 0V24M0 12H24" stroke="#C8102E" strokeWidth="3.8" />
        </g>
      </svg>
    );
  }
  if (code === 'AM') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 rounded-full shrink-0" aria-hidden="true">
        <clipPath id="etClipTop">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#etClipTop)">
          <rect width="24" height="8" y="0" fill="#078930" />
          <rect width="24" height="8" y="8" fill="#FCDD09" />
          <rect width="24" height="8" y="16" fill="#DA121A" />
          <circle cx="12" cy="12" r="4" fill="#0F47AF" />
        </g>
      </svg>
    );
  }
  if (code === 'FR') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 rounded-full shrink-0" aria-hidden="true">
        <clipPath id="frClipTop">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#frClipTop)">
          <rect width="8" height="24" x="0" fill="#0055A4" />
          <rect width="8" height="24" x="8" fill="#FFFFFF" />
          <rect width="8" height="24" x="16" fill="#EF4135" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 rounded-full shrink-0" aria-hidden="true">
      <clipPath id="ruClipTop">
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      <g clipPath="url(#ruClipTop)">
        <rect width="24" height="8" y="0" fill="#FFFFFF" />
        <rect width="24" height="8" y="8" fill="#0039A6" />
        <rect width="24" height="8" y="16" fill="#D52B1E" />
      </g>
    </svg>
  );
};

function routeFromPathname(pathname: string): { route: RouteKey; bankId: string | null } {
  if (pathname.includes('/pendingrequestrefill')) return { route: 'pending-deposits', bankId: null };
  if (pathname.includes('/requestrefill') || pathname.includes('/requestedfill')) {
    return { route: 'deposit-requests', bankId: null };
  }
  if (pathname.includes('/pendingrequestwithdrawal')) return { route: 'pending-withdrawals', bankId: null };
  if (pathname.includes('/requestwithdrawal')) return { route: 'withdrawal-requests', bankId: null };
  if (pathname.includes('/banktransfer/edit/')) {
    const id = pathname.split('/banktransfer/edit/')[1]?.split('/')[0] || null;
    return { route: 'edit-bank', bankId: id };
  }
  if (pathname.includes('/banktransfer/ListPaymentReferencesAgent')) {
    return { route: 'payment-queries-agent', bankId: null };
  }
  if (pathname.includes('/banktransfer')) return { route: 'list-of-banks', bankId: null };
  if (pathname.includes('/ProcessingPaymentReference')) {
    return { route: 'payment-queries-processing', bankId: null };
  }
  return { route: 'home', bankId: null };
}

function pathnameFromRoute(route: RouteKey, bankId?: string | null): string {
  switch (route) {
    case 'pending-deposits':
      return '/en/admin/report/pendingrequestrefill';
    case 'deposit-requests':
      return '/en/admin/report/requestrefill';
    case 'pending-withdrawals':
      return '/en/admin/report/pendingrequestwithdrawal';
    case 'withdrawal-requests':
      return '/en/admin/report/requestwithdrawal';
    case 'list-of-banks':
      return '/en/admin/banktransfer';
    case 'edit-bank':
      return `/en/admin/banktransfer/edit/${bankId || ''}`;
    case 'payment-queries-processing':
      return '/en/admin/ticketsystem/ProcessingPaymentReferenceOld';
    case 'payment-queries-agent':
      return '/en/admin/banktransfer/ListPaymentReferencesAgentOld';
    default:
      return '/en/admin';
  }
}

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [language, setLanguage] = useState<LanguageCode>('EN');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [bankTransferExpanded, setBankTransferExpanded] = useState(true);

  const initialParsed = routeFromPathname(window.location.pathname);
  const [route, setRoute] = useState<RouteKey>(initialParsed.route);
  const [editingBankId, setEditingBankId] = useState<string | null>(initialParsed.bankId);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [banks, setBanks] = useState<BankRecord[]>([]);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const onPopState = () => {
      const parsed = routeFromPathname(window.location.pathname);
      setRoute(parsed.route);
      setEditingBankId(parsed.bankId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const checkAuthStatus = useCallback(async () => {
    try {
      await fetch('/api/auth/status');
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  const loadWorkspaceMeta = useCallback(async () => {
    if (!token) return;
    try {
      const [sumRes, banksRes] = await Promise.all([
        fetch('/api/dashboard/summary', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/banks', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (sumRes.ok) {
        setSummary(await sumRes.json());
      }
      if (banksRes.ok) {
        const bData = await banksRes.json();
        setBanks(bData.items || []);
      }
    } catch {
      // Handled per-view
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      loadWorkspaceMeta();
    }
  }, [token, loadWorkspaceMeta]);

  const handleSignOut = async () => {
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
    setUser(null);
    setRoute('home');
    setEditingBankId(null);
    window.history.pushState({}, '', '/en/admin/login');
  };

  const navigate = (nextRoute: RouteKey, bankId?: string | null) => {
    const nextBankId = nextRoute === 'edit-bank' ? bankId ?? editingBankId : null;
    setEditingBankId(nextBankId);
    setRoute(nextRoute);
    const nextPath = pathnameFromRoute(nextRoute, nextBankId);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#23303d] flex items-center justify-center">
        <CubeLoader />
      </div>
    );
  }

  if (!token || !user) {
    return (
      <LoginScreen
        language={language}
        onLanguageChange={setLanguage}
        onAuthenticated={(newToken, authUser) => {
          setToken(newToken);
          setUser(authUser);
          const target =
            window.location.pathname.includes('/login') || window.location.pathname === '/'
              ? 'home'
              : routeFromPathname(window.location.pathname).route;
          navigate(target);
        }}
      />
    );
  }

  const getBreadcrumbs = (): { label: string; route?: RouteKey }[] => {
    switch (route) {
      case 'home':
        return [{ label: t.homePage, route: 'home' }, { label: t.lastReports }];
      case 'deposit-requests':
        return [
          { label: t.homePage, route: 'home' },
          { label: t.bankTransfer },
          { label: t.depositRequests },
        ];
      case 'pending-deposits':
        return [
          { label: t.homePage, route: 'home' },
          { label: t.bankTransfer },
          { label: t.pendingDepositRequests },
        ];
      case 'list-of-banks':
        return [{ label: t.homePage, route: 'home' }, { label: t.listOfBanks }];
      case 'edit-bank':
        return [
          { label: t.homePage, route: 'home' },
          { label: t.listOfBanks, route: 'list-of-banks' },
          { label: 'Edit' },
        ];
      case 'withdrawal-requests':
        return [
          { label: t.homePage, route: 'home' },
          { label: t.bankTransfer },
          { label: t.withdrawalRequests },
        ];
      case 'pending-withdrawals':
        return [
          { label: t.homePage, route: 'home' },
          { label: t.bankTransfer },
          { label: t.pendingWithdrawalRequests },
        ];
      case 'payment-queries-processing':
        return [{ label: t.homePage, route: 'home' }, { label: t.paymentQueriesProcessing }];
      case 'payment-queries-agent':
        return [{ label: t.homePage, route: 'home' }, { label: t.listOfPaymentQueriesAgent }];
    }
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <div className="min-h-screen flex bg-[#23303d] text-[#d9e2ec]">
      {/* Left Sidebar matching screenshot */}
      {sidebarOpen && (
        <aside className="w-[238px] shrink-0 bg-[#324252] border-r border-[#3f5264] flex flex-col select-none">
          <div className="h-12 px-4 flex items-center justify-between border-b border-[#3f5264]">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <BrandLogoMark size={26} />
              <span className="text-xs font-display font-bold tracking-wider whitespace-nowrap">
                <span className="text-white">WEB</span>
                <span className="text-[#17a2b8]">MANAGEMENT</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="text-[#9cb0c2] hover:text-white cursor-pointer"
              aria-label="Collapse sidebar"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
          </div>

          {/* 3-Icon Quick Bar */}
          <div className="grid grid-cols-3 border-b border-[#3f5264] bg-[#2c3a47]">
            <button
              type="button"
              onClick={() => navigate('home')}
              title="Reports"
              className={`h-9 flex items-center justify-center border-r border-[#3f5264] cursor-pointer ${
                route === 'home' ? 'bg-[#364859] text-white' : 'text-[#b8c7d4] hover:text-white'
              }`}
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('list-of-banks')}
              title="Bank Settings"
              className={`h-9 flex items-center justify-center border-r border-[#3f5264] cursor-pointer ${
                route === 'list-of-banks' || route === 'edit-bank'
                  ? 'bg-[#364859] text-white'
                  : 'text-[#b8c7d4] hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="h-9 flex items-center justify-center text-[#b8c7d4] hover:text-white cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {/* REPORTS search/label bar */}
          <div className="px-4 py-2 text-[11px] uppercase tracking-wider text-[#9cb0c2] border-b border-[#3f5264]">
            REPORTS
          </div>

          <nav className="flex-1 overflow-y-auto text-xs">
            <button
              type="button"
              onClick={() => setBankTransferExpanded((v) => !v)}
              className="w-full px-4 py-2.5 bg-[#00a3b4] text-white font-semibold flex items-center justify-between text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <DollarSign className="w-4 h-4 shrink-0" />
                <span className="truncate uppercase tracking-wide">{t.bankTransfer}</span>
              </span>
              {bankTransferExpanded ? (
                <ChevronUpIcon />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>

            {bankTransferExpanded && (
              <div className="bg-[#3b4b5c] py-1">
                <button
                  type="button"
                  onClick={() => navigate('list-of-banks')}
                  className={`w-full pl-8 pr-4 py-2 flex items-center gap-2 text-left transition-colors cursor-pointer ${
                    route === 'list-of-banks' || route === 'edit-bank'
                      ? 'text-white font-semibold'
                      : 'text-[#d9e2ec] hover:text-white'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9cb0c2]" />
                  <span>{t.listOfBanks}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('deposit-requests')}
                  className={`w-full pl-8 pr-4 py-2 flex items-center gap-2 text-left transition-colors cursor-pointer ${
                    route === 'deposit-requests'
                      ? 'text-white font-semibold'
                      : 'text-[#d9e2ec] hover:text-white'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9cb0c2]" />
                  <span>{t.depositRequests}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('pending-deposits')}
                  className={`w-full pl-8 pr-4 py-2 flex items-center justify-between text-left transition-colors cursor-pointer ${
                    route === 'pending-deposits'
                      ? 'text-white font-semibold'
                      : 'text-[#d9e2ec] hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full border ${
                        route === 'pending-deposits'
                          ? 'border-[#17a2b8] bg-[#17a2b8]/30'
                          : 'border-[#9cb0c2]'
                      }`}
                    />
                    <span className="truncate">{t.pendingDepositRequests}</span>
                  </span>
                  {summary && summary.pendingDepositsCount > 0 && (
                    <span className="font-mono tabular-nums text-[11px] font-bold text-[#ef4444] ml-2">
                      {summary.pendingDepositsCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('withdrawal-requests')}
                  className={`w-full pl-8 pr-4 py-2 flex items-center gap-2 text-left transition-colors cursor-pointer ${
                    route === 'withdrawal-requests'
                      ? 'text-white font-semibold'
                      : 'text-[#d9e2ec] hover:text-white'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9cb0c2]" />
                  <span>{t.withdrawalRequests}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('pending-withdrawals')}
                  className={`w-full pl-8 pr-4 py-2 flex items-center justify-between text-left transition-colors cursor-pointer ${
                    route === 'pending-withdrawals'
                      ? 'text-white font-semibold'
                      : 'text-[#d9e2ec] hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full border ${
                        route === 'pending-withdrawals'
                          ? 'border-[#17a2b8] bg-[#17a2b8]/30'
                          : 'border-[#9cb0c2]'
                      }`}
                    />
                    <span className="truncate">{t.pendingWithdrawalRequests}</span>
                  </span>
                  {summary && summary.pendingWithdrawalsCount > 0 && (
                    <span className="font-mono tabular-nums text-[11px] font-bold text-[#ef4444] ml-2">
                      {summary.pendingWithdrawalsCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('payment-queries-processing')}
                  className={`w-full pl-8 pr-4 py-2 flex items-center gap-2 text-left transition-colors cursor-pointer ${
                    route === 'payment-queries-processing'
                      ? 'text-white font-semibold'
                      : 'text-[#d9e2ec] hover:text-white'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9cb0c2]" />
                  <span>{t.paymentQueriesProcessing}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('payment-queries-agent')}
                  className={`w-full pl-8 pr-4 py-2 flex items-center gap-2 text-left transition-colors cursor-pointer ${
                    route === 'payment-queries-agent'
                      ? 'text-white font-semibold'
                      : 'text-[#d9e2ec] hover:text-white'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9cb0c2]" />
                  <span>{t.listOfPaymentQueriesAgent}</span>
                </button>
              </div>
            )}
          </nav>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-12 px-4 bg-[#2c3a47] border-b border-[#394b5c] flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="p-1 text-[#b8c7d4] hover:text-white hover:bg-[#364655] rounded transition-colors cursor-pointer shrink-0"
                aria-label="Expand sidebar"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            )}

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs truncate">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-[#6f8599]">/</span>}
                  {crumb.route && idx < breadcrumbs.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => navigate(crumb.route!)}
                      className="text-[#38bdf8] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {crumb.label}
                    </button>
                  ) : (
                    <span className="text-[#d9e2ec] whitespace-nowrap truncate">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs text-[#c9d6e2] hover:text-white px-2 py-1 cursor-pointer"
              >
                <FlagBadge code={language} />
                <span>{language}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {langMenuOpen && (
                <div className="absolute right-0 top-8 w-24 bg-[#1f2b37] border border-[#3a4d5f] rounded shadow-lg py-1 z-30">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setLanguage(lang);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2 text-left px-3 py-1.5 text-xs cursor-pointer ${
                        lang === language
                          ? 'bg-[#17a2b8]/20 text-[#22d3ee] font-semibold'
                          : 'text-[#c9d6e2] hover:bg-[#2c3b49]'
                      }`}
                    >
                      <FlagBadge code={lang} />
                      <span>{lang}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          {route === 'home' && <HomePage summary={summary} onNavigate={navigate} />}

          {(route === 'pending-deposits' ||
            route === 'deposit-requests' ||
            route === 'pending-withdrawals' ||
            route === 'withdrawal-requests') && (
            <TransferRequestsView
              mode={route}
              token={token}
              banks={banks}
              onDataMutated={loadWorkspaceMeta}
            />
          )}

          {(route === 'list-of-banks' || route === 'edit-bank') && (
            <BanksView
              token={token}
              editingBankId={route === 'edit-bank' ? editingBankId : null}
              onOpenEdit={(bankId) => navigate('edit-bank', bankId)}
              onBackToList={() => navigate('list-of-banks')}
              onBanksUpdated={loadWorkspaceMeta}
            />
          )}

          {route === 'payment-queries-processing' && (
            <PaymentQueriesView mode="processing" token={token} />
          )}

          {route === 'payment-queries-agent' && (
            <PaymentQueriesView mode="agent" token={token} />
          )}
        </main>
      </div>
    </div>
  );
}

const ChevronUpIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M18 15l-6-6-6 6" />
  </svg>
);
