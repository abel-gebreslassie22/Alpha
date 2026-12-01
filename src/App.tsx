import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronUp,
  DollarSign,
  LogOut,
  Menu,
  Search,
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
  const [sidebarSearch, setSidebarSearch] = useState('');

  const initialParsed = routeFromPathname(window.location.pathname);
  const [route, setRoute] = useState<RouteKey>(initialParsed.route);
  const [bankTransferExpanded, setBankTransferExpanded] = useState(initialParsed.route !== 'home');
  const [editingBankId, setEditingBankId] = useState<string | null>(initialParsed.bankId);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [banks, setBanks] = useState<BankRecord[]>([]);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const onPopState = () => {
      const parsed = routeFromPathname(window.location.pathname);
      setRoute(parsed.route);
      setEditingBankId(parsed.bankId);
      if (parsed.route !== 'home') {
        setBankTransferExpanded(true);
      }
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
    setBankTransferExpanded(false);
    window.history.pushState({}, '', '/en/admin/login');
  };

  const navigate = (nextRoute: RouteKey, bankId?: string | null) => {
    const nextBankId = nextRoute === 'edit-bank' ? bankId ?? editingBankId : null;
    setEditingBankId(nextBankId);
    setRoute(nextRoute);
    if (nextRoute !== 'home') {
      setBankTransferExpanded(true);
    }
    const nextPath = pathnameFromRoute(nextRoute, nextBankId);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#34424f] flex items-center justify-center">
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
          setBankTransferExpanded(target !== 'home');
          navigate(target);
        }}
      />
    );
  }

  const getBreadcrumbs = (): { label: string; route?: RouteKey }[] => {
    switch (route) {
      case 'home':
        return [{ label: t.homePage, route: 'home' }];
      case 'deposit-requests':
        return [
          { label: t.homePage, route: 'home' },
          { label: 'Bank transfer', route: 'home' },
          { label: t.depositRequests },
        ];
      case 'pending-deposits':
        return [
          { label: t.homePage, route: 'home' },
          { label: 'Bank transfer', route: 'home' },
          { label: t.pendingDepositRequests },
        ];
      case 'list-of-banks':
        return [
          { label: t.homePage, route: 'home' },
          { label: 'Bank transfer', route: 'home' },
          { label: t.listOfBanks },
        ];
      case 'edit-bank':
        return [
          { label: t.homePage, route: 'home' },
          { label: t.listOfBanks, route: 'list-of-banks' },
          { label: 'Edit' },
        ];
      case 'withdrawal-requests':
        return [
          { label: t.homePage, route: 'home' },
          { label: 'Bank transfer', route: 'home' },
          { label: t.withdrawalRequests },
        ];
      case 'pending-withdrawals':
        return [
          { label: t.homePage, route: 'home' },
          { label: 'Bank transfer', route: 'home' },
          { label: t.pendingWithdrawalRequests },
        ];
      case 'payment-queries-processing':
        return [
          { label: t.homePage, route: 'home' },
          { label: 'Bank transfer', route: 'home' },
          { label: t.paymentQueriesProcessing },
        ];
      case 'payment-queries-agent':
        return [
          { label: t.homePage, route: 'home' },
          { label: 'Bank transfer', route: 'home' },
          { label: t.listOfPaymentQueriesAgent },
        ];
    }
  };

  const breadcrumbs = getBreadcrumbs();

  const navItems: {
    route: RouteKey;
    label: string;
    activeMatches: RouteKey[];
    badgeCount?: number;
  }[] = [
    {
      route: 'list-of-banks',
      label: t.listOfBanks,
      activeMatches: ['list-of-banks', 'edit-bank'],
    },
    {
      route: 'deposit-requests',
      label: t.depositRequests,
      activeMatches: ['deposit-requests'],
    },
    {
      route: 'pending-deposits',
      label: t.pendingDepositRequests,
      activeMatches: ['pending-deposits'],
      badgeCount: summary?.pendingDepositsCount,
    },
    {
      route: 'withdrawal-requests',
      label: t.withdrawalRequests,
      activeMatches: ['withdrawal-requests'],
    },
    {
      route: 'pending-withdrawals',
      label: t.pendingWithdrawalRequests,
      activeMatches: ['pending-withdrawals'],
      badgeCount: summary?.pendingWithdrawalsCount,
    },
    {
      route: 'payment-queries-processing',
      label: t.paymentQueriesProcessing,
      activeMatches: ['payment-queries-processing'],
    },
    {
      route: 'payment-queries-agent',
      label: t.listOfPaymentQueriesAgent,
      activeMatches: ['payment-queries-agent'],
    },
  ];

  const normalizedSearch = sidebarSearch.trim().toLowerCase();
  const visibleNavItems = normalizedSearch
    ? navItems.filter((item) => item.label.toLowerCase().includes(normalizedSearch))
    : navItems;
  const showExpandedMenu = bankTransferExpanded || normalizedSearch.length > 0;
  const isBankTransferSectionActive = route !== 'home' || bankTransferExpanded;

  return (
    <div className="min-h-screen flex bg-[#34424f] text-[#e2ebf3]">
      {/* Left Sidebar matching screenshots */}
      {sidebarOpen && (
        <aside className="w-[228px] shrink-0 bg-[#47586b] flex flex-col select-none">
          <div className="h-14 flex items-stretch">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex-1 bg-[#3a4856] px-3.5 flex items-center gap-2 cursor-pointer min-w-0"
            >
              <BrandLogoMark size={28} />
              <span className="text-[13px] font-display tracking-wide whitespace-nowrap">
                <span className="text-white font-semibold">WEB</span>
                <span className="text-[#19b5c8] font-light">MANAGEMENT</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="w-8 bg-[#536477] hover:bg-[#5f7287] text-[#9fb1c4] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Collapse sidebar"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
          </div>

          {/* 3-Icon Quick Bar */}
          <div className="grid grid-cols-3 bg-[#47586b] border-b border-[#56687c]">
            <button
              type="button"
              onClick={() => navigate('home')}
              title="Reports"
              className={`h-10 flex items-center justify-center border-r border-[#56687c] cursor-pointer transition-colors ${
                route === 'home' ? 'text-[#19b5c8]' : 'text-[#cfd9e3] hover:text-white'
              }`}
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('list-of-banks')}
              title="Bank Settings"
              className={`h-10 flex items-center justify-center border-r border-[#56687c] cursor-pointer transition-colors ${
                route === 'list-of-banks' || route === 'edit-bank'
                  ? 'text-[#19b5c8]'
                  : 'text-white hover:text-[#19b5c8]'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="h-10 flex items-center justify-center text-[#19b5c8] hover:text-white cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {/* REPORTS search strip */}
          <div className="bg-[#56687c] border-b border-[#4c5d70] px-3 h-9 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[#8ea1b4] shrink-0" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="REPORTS"
              aria-label="Filter reports"
              className="w-full bg-transparent text-[11px] uppercase tracking-wider text-white placeholder-[#9cb0c2] focus:outline-none"
            />
          </div>

          <nav className="flex-1 overflow-y-auto text-xs">
            <button
              type="button"
              onClick={() => setBankTransferExpanded((v) => !v)}
              className={`w-full px-3.5 py-3 font-semibold flex items-center justify-between text-left transition-colors cursor-pointer ${
                isBankTransferSectionActive && showExpandedMenu
                  ? 'bg-[#00a6b8] text-white'
                  : 'bg-[#47586b] hover:bg-[#4f6175] text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <DollarSign
                  className={`w-4 h-4 shrink-0 ${
                    isBankTransferSectionActive && showExpandedMenu ? 'text-white' : 'text-[#00a6b8]'
                  }`}
                  strokeWidth={2.5}
                />
                <span className="truncate uppercase tracking-wide text-[11.5px]">{t.bankTransfer}</span>
              </span>
              {showExpandedMenu ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0 text-[#b8c7d4]" />
              )}
            </button>

            {showExpandedMenu && (
              <div className="bg-[#56697d] py-1.5">
                {visibleNavItems.map((item) => {
                  const isActive = item.activeMatches.includes(route);
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => navigate(item.route)}
                      className={`w-full pl-5 pr-3.5 py-2 flex items-center justify-between text-left transition-colors cursor-pointer ${
                        isActive ? 'text-[#2ad1e6]' : 'text-[#eef3f8] hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-start gap-2.5 min-w-0">
                        <span className="mt-1.5 shrink-0">
                          {isActive ? (
                            <span className="w-2.5 h-2.5 rounded-full border-2 border-[#2ad1e6] flex items-center justify-center">
                              <span className="w-1 h-1 rounded-full bg-white" />
                            </span>
                          ) : (
                            <span className="block w-1 h-1 rounded-full bg-[#b8c7d4] ml-0.5" />
                          )}
                        </span>
                        <span className="leading-snug">{item.label}</span>
                      </span>
                      {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                        <span className="font-mono tabular-nums text-[11px] font-bold text-[#ef4444] ml-2 shrink-0">
                          {item.badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </nav>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 px-6 bg-[#34424f] flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="w-8 h-8 flex items-center justify-center text-[#b8c7d4] hover:text-white bg-[#47586b] hover:bg-[#536477] rounded-[2px] transition-colors cursor-pointer shrink-0"
                aria-label="Expand sidebar"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            )}

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] truncate">
              {breadcrumbs.map((crumb, idx) => {
                const isClickable = Boolean(crumb.route) && (breadcrumbs.length === 1 || idx < breadcrumbs.length - 1);
                return (
                  <React.Fragment key={idx}>
                    {idx > 0 && <span className="text-[#8a9fb3]">/</span>}
                    {isClickable ? (
                      <button
                        type="button"
                        onClick={() => navigate(crumb.route!)}
                        className="text-[#e2ebf3] hover:text-white underline underline-offset-2 whitespace-nowrap cursor-pointer"
                      >
                        {crumb.label}
                      </button>
                    ) : (
                      <span className="text-[#d9e2ec] whitespace-nowrap truncate">{crumb.label}</span>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[13px] text-[#9fb1c4] hover:text-white px-2 py-1 cursor-pointer"
              >
                <FlagBadge code={language} />
                <span>{language}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {langMenuOpen && (
                <div className="absolute right-0 top-8 w-24 bg-[#2a3642] border border-[#47586b] rounded shadow-lg py-1 z-30">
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
                          ? 'bg-[#00a6b8]/20 text-[#22d3ee] font-semibold'
                          : 'text-[#c9d6e2] hover:bg-[#3a4856]'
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
