import React from 'react';
import { DollarSign, Globe } from 'lucide-react';
import type { DashboardSummary } from '../types';
import { formatAmount } from '../lib/i18n';

export type RouteKey =
  | 'home'
  | 'deposit-requests'
  | 'pending-deposits'
  | 'list-of-banks'
  | 'edit-bank'
  | 'withdrawal-requests'
  | 'pending-withdrawals'
  | 'payment-queries-processing'
  | 'payment-queries-agent';

interface HomePageProps {
  summary: DashboardSummary | null;
  onNavigate: (route: RouteKey) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ summary, onNavigate }) => {
  const cards: {
    route: RouteKey;
    title: string;
    icon: 'dollar' | 'globe';
    meta?: string;
  }[] = [
    {
      route: 'deposit-requests',
      title: 'DEPOSIT REQUESTS',
      icon: 'dollar',
      meta: summary ? `${summary.depositRequestsTotal} total` : undefined,
    },
    {
      route: 'pending-deposits',
      title: 'PENDING DEPOSIT REQUESTS',
      icon: 'dollar',
      meta: summary
        ? `${summary.pendingDepositsCount} pending · ${formatAmount(summary.pendingDepositsAmount)} ETB`
        : undefined,
    },
    {
      route: 'list-of-banks',
      title: 'LIST OF BANKS',
      icon: 'globe',
      meta: summary ? `${summary.banksCount} configured` : undefined,
    },
    {
      route: 'withdrawal-requests',
      title: 'WITHDRAWAL REQUESTS',
      icon: 'dollar',
      meta: summary ? `${summary.withdrawalRequestsTotal} total` : undefined,
    },
    {
      route: 'pending-withdrawals',
      title: 'PENDING WITHDRAWAL REQUESTS',
      icon: 'dollar',
      meta: summary
        ? `${summary.pendingWithdrawalsCount} pending · ${formatAmount(summary.pendingWithdrawalsAmount)} ETB`
        : undefined,
    },
    {
      route: 'payment-queries-processing',
      title: 'PAYMENT QUERIES PROCESSING NEW',
      icon: 'dollar',
      meta: summary ? `${summary.processingQueriesCount} tickets` : undefined,
    },
    {
      route: 'payment-queries-agent',
      title: 'LIST OF PAYMENT QUERIES AGENT NEW',
      icon: 'dollar',
      meta: summary ? `${summary.agentQueriesCount} records` : undefined,
    },
  ];

  return (
    <div className="p-5">
      <div className="bg-[#2c3a47] border border-[#3a4b5c] rounded-[2px] p-5">
        <h2 className="text-sm font-medium text-[#d9e2ec] mb-4">Last reports</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((card) => (
            <button
              key={card.route}
              type="button"
              onClick={() => onNavigate(card.route)}
              className="group relative h-[126px] bg-[#364655] hover:bg-[#00a3b4] border border-[#445768] hover:border-[#00b8cc] rounded-[2px] p-4 flex flex-col justify-between text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#22d3ee]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-wide text-[#e2ebf3] group-hover:text-white leading-snug">
                  {card.title}
                </span>
              </div>

              <div className="flex items-center justify-center flex-1">
                {card.icon === 'dollar' ? (
                  <DollarSign
                    className="w-12 h-12 text-[#00a3b4] group-hover:text-white transition-colors"
                    strokeWidth={2.6}
                  />
                ) : (
                  <Globe
                    className="w-12 h-12 text-[#00a3b4] group-hover:text-white transition-colors"
                    strokeWidth={2.2}
                  />
                )}
              </div>

              {card.meta && (
                <span className="text-[11px] text-[#9cb0c2] group-hover:text-white/90 tabular-nums">
                  {card.meta}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
