import React from 'react';
import type { DashboardSummary } from '../types';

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

const BoldDollarGlyph: React.FC = () => (
  <svg
    viewBox="0 0 48 56"
    className="w-11 h-12 text-[#00a6b8] group-hover:text-white transition-colors"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M22.2 4h3.6v5.2c4.9.5 8.5 3.1 9.1 7.7h-6c-.4-1.9-1.9-3.1-4.6-3.1-2.8 0-4.4 1.1-4.4 2.8 0 1.8 1.5 2.6 5.6 3.5 6.4 1.4 10.1 3.6 10.1 9.1 0 4.9-3.6 8.3-9.8 9.1V44h-3.6v-5.6c-5.7-.6-9.6-3.6-10.2-8.7h6.1c.5 2.4 2.3 3.9 5.5 3.9 3.2 0 5.1-1.3 5.1-3.3 0-1.9-1.5-2.8-5.9-3.8-6.1-1.4-9.8-3.6-9.8-8.8 0-4.6 3.5-7.8 9.2-8.5V4z" />
  </svg>
);

const SolidGlobeGlyph: React.FC = () => (
  <svg
    viewBox="0 0 48 48"
    className="w-12 h-12 text-[#00a6b8] group-hover:text-white transition-colors"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M24 4C12.95 4 4 12.95 4 24s8.95 20 20 20 20-8.95 20-20S35.05 4 24 4zm-2 4.1c-4.9.6-9.1 3.4-11.6 7.4l4.1 2.5c1.3.8 2.9-.2 2.9-1.7v-1.2c0-1.1.9-2 2-2h2.6V8.1zm8.4 1.3c2.8 1.5 5.1 3.7 6.7 6.5l-2.8 1.2c-1.4.6-2.8-.4-2.8-1.9v-1c0-.9-.7-1.7-1.6-1.9l.5-2.9zM8.1 24c0-1.4.2-2.8.6-4.1l4.8 3c1.2.8 2.8.1 3.1-1.3l.4-2.1c.3-1.4 1.7-2.2 3.1-1.7l2.5.9c1.3.5 2.8-.3 3.1-1.6l.6-2.5 3.2 1.8c1 .6 1.5 1.8 1.2 2.9l-.7 2.4c-.3 1.1.2 2.2 1.2 2.7l3.3 1.7c1 .5 1.5 1.7 1.1 2.8l-1.5 4.2c-.5 1.4-1.9 2.2-3.4 1.9l-2.6-.5c-1.1-.2-2.1.4-2.5 1.4l-.8 2.1c-.4 1-.3 2.1.2 3-.6.1-1.2.1-1.8.1-8.8 0-15.9-7.2-15.9-16zm24.4 13.7c3-1.9 5.3-4.8 6.5-8.2l-2.3-.9c-.8-.3-1.7.1-2 .9l-2.2 8.2z"
    />
  </svg>
);

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const cards: {
    route: RouteKey;
    title: string;
    icon: 'dollar' | 'globe';
  }[] = [
    {
      route: 'payment-queries-processing',
      title: 'PAYMENT QUERIES PROCESSING NEW',
      icon: 'dollar',
    },
    {
      route: 'list-of-banks',
      title: 'LIST OF BANKS',
      icon: 'globe',
    },
    {
      route: 'deposit-requests',
      title: 'DEPOSIT REQUESTS',
      icon: 'dollar',
    },
    {
      route: 'pending-deposits',
      title: 'PENDING DEPOSIT REQUESTS',
      icon: 'dollar',
    },
    {
      route: 'withdrawal-requests',
      title: 'WITHDRAWAL REQUESTS',
      icon: 'dollar',
    },
    {
      route: 'pending-withdrawals',
      title: 'PENDING WITHDRAWAL REQUESTS',
      icon: 'dollar',
    },
    {
      route: 'payment-queries-agent',
      title: 'LIST OF PAYMENT QUERIES AGENT NEW',
      icon: 'dollar',
    },
  ];

  return (
    <div className="px-6 pt-3 pb-8">
      <h2 className="text-[19px] font-normal text-[#e6edf4] mb-5">Last reports</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card) => (
          <button
            key={card.route}
            type="button"
            onClick={() => onNavigate(card.route)}
            className="group relative h-[132px] bg-[#4b5c6e] hover:bg-[#00a6b8] rounded-none px-4 pt-3.5 pb-4 flex flex-col justify-between text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#22d3ee]"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wide text-white leading-snug uppercase">
                {card.title}
              </span>
            </div>

            <div className="flex items-center justify-center flex-1">
              {card.icon === 'dollar' ? <BoldDollarGlyph /> : <SolidGlobeGlyph />}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
