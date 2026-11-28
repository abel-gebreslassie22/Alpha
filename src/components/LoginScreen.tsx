import React, { useState } from 'react';
import { ChevronDown, Lock, User } from 'lucide-react';
import type { AuthUser, LanguageCode } from '../types';
import { BrandLogoMark } from './CubeLoader';

interface LoginScreenProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

const LANGUAGES: LanguageCode[] = ['EN', 'AM', 'FR', 'RU'];

const FlagBadge: React.FC<{ code: LanguageCode }> = ({ code }) => {
  if (code === 'EN') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 rounded-full shrink-0" aria-hidden="true">
        <clipPath id="ukClipLogin">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#ukClipLogin)">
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
        <clipPath id="etClipLogin">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#etClipLogin)">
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
        <clipPath id="frClipLogin">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#frClipLogin)">
          <rect width="8" height="24" x="0" fill="#0055A4" />
          <rect width="8" height="24" x="8" fill="#FFFFFF" />
          <rect width="8" height="24" x="16" fill="#EF4135" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 rounded-full shrink-0" aria-hidden="true">
      <clipPath id="ruClipLogin">
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      <g clipPath="url(#ruClipLogin)">
        <rect width="24" height="8" y="0" fill="#FFFFFF" />
        <rect width="24" height="8" y="8" fill="#0039A6" />
        <rect width="24" height="8" y="16" fill="#D52B1E" />
      </g>
    </svg>
  );
};

export const LoginScreen: React.FC<LoginScreenProps> = ({
  language,
  onLanguageChange,
  onAuthenticated,
}) => {
  const [step, setStep] = useState<'credentials' | 'confirm'>('credentials');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [challengeId, setChallengeId] = useState('');
  const [confirmationCode, setConfirmationCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials.');
        return;
      }
      setChallengeId(data.challengeId);
      setConfirmationCode('');
      setStep('confirm');
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId, code: confirmationCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid confirmation code.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setError('Verification request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center bg-[#18212b]">
      {/* Atmospheric flat-lay workstation desk backdrop matching the video */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="deskLamp" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor="#3c4e60" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#121921" stopOpacity="0.96" />
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#deskLamp)" />
        {/* Top monitor stand */}
        <rect x="290" y="-40" width="860" height="190" rx="8" fill="#10161d" stroke="#263340" strokeWidth="2" />
        <rect x="520" y="150" width="400" height="24" rx="4" fill="#18222c" />
        {/* Desk mat */}
        <rect x="260" y="210" width="920" height="580" rx="14" fill="#1c2733" stroke="#2c3c4c" strokeWidth="2" />
        {/* Tablet left */}
        <rect x="75" y="420" width="165" height="240" rx="14" fill="#111820" stroke="#2f4052" strokeWidth="2" />
        <rect x="89" y="438" width="137" height="204" rx="4" fill="#202d3a" />
        {/* Notebook right */}
        <rect x="1140" y="340" width="210" height="280" rx="6" fill="#273645" stroke="#394c5f" strokeWidth="2" />
        <line x1="1165" y1="380" x2="1320" y2="380" stroke="#3b4f63" strokeWidth="2" />
        <line x1="1165" y1="415" x2="1320" y2="415" stroke="#3b4f63" strokeWidth="2" />
        <line x1="1165" y1="450" x2="1280" y2="450" stroke="#3b4f63" strokeWidth="2" />
        {/* Keyboard */}
        <rect x="440" y="710" width="560" height="145" rx="8" fill="#1b2631" stroke="#304152" strokeWidth="2" />
        {Array.from({ length: 12 }).map((_, idx) => (
          <rect
            key={`r1-${idx}`}
            x={462 + idx * 44}
            y={732}
            width="34"
            height="28"
            rx="4"
            fill="#283746"
          />
        ))}
        {Array.from({ length: 11 }).map((_, idx) => (
          <rect
            key={`r2-${idx}`}
            x={476 + idx * 44}
            y={768}
            width="34"
            height="28"
            rx="4"
            fill="#283746"
          />
        ))}
        <rect x="570" y="806" width="290" height="28" rx="4" fill="#283746" />
        {/* Mouse */}
        <rect x="1040" y="730" width="76" height="118" rx="38" fill="#1b2631" stroke="#304152" strokeWidth="2" />
      </svg>

      {/* Dark scrim */}
      <div className="pointer-events-none absolute inset-0 bg-[#121a22]/55" />

      {/* Centered Login Card matching the video */}
      <div className="relative z-10 w-full max-w-[356px] mx-4 bg-[#273340]/92 border border-[#364758]/70 rounded-[2px] shadow-2xl px-7 pt-4 pb-6">
        {/* Language selector at top-right */}
        <div className="flex justify-end mb-2 relative">
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#d9e2ec] hover:text-white px-1.5 py-0.5 rounded transition-colors cursor-pointer"
          >
            <FlagBadge code={language} />
            <span>{language}</span>
            <ChevronDown className="w-3 h-3 text-[#9fb3c8]" />
          </button>
          {langMenuOpen && (
            <div className="absolute right-0 top-6 w-24 bg-[#1f2b37] border border-[#3a4d5f] rounded shadow-lg py-1 z-20">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    onLanguageChange(lang);
                    setLangMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 text-left px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                    lang === language
                      ? 'bg-[#00a3b4]/20 text-[#22d3ee] font-semibold'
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

        {/* Brand Header */}
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <BrandLogoMark size={38} />
          <div className="text-[19px] tracking-wider font-display whitespace-nowrap select-none">
            <span className="text-white font-bold">WEB</span>
            <span className="text-[#17a2b8] font-light">MANAGEMENT</span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-3.5 px-3 py-2 text-xs rounded-[2px] bg-[#5c2329] border border-[#8e363f] text-[#ffd7db]"
          >
            {error}
          </div>
        )}

        {step === 'credentials' ? (
          <form onSubmit={handleCredentialsSubmit} className="space-y-3">
            <div className="flex items-center bg-white rounded-[2px] overflow-hidden border border-[#cfd8e3] focus-within:ring-1 focus-within:ring-[#17a2b8]">
              <div className="w-9 h-9 flex items-center justify-center bg-[#e8ecf0] border-r border-[#dce4ec] text-[#465666] shrink-0">
                <User className="w-4 h-4" />
              </div>
              <input
                id="username"
                name="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                required
                autoComplete="username"
                className="w-full h-9 px-3 text-[13px] text-[#1f2933] placeholder-[#7b8794] bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center bg-white rounded-[2px] overflow-hidden border border-[#cfd8e3] focus-within:ring-1 focus-within:ring-[#17a2b8]">
              <div className="w-9 h-9 flex items-center justify-center bg-[#e8ecf0] border-r border-[#dce4ec] text-[#465666] shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                autoComplete="current-password"
                className="w-full h-9 px-3 text-[13px] text-[#1f2933] placeholder-[#7b8794] bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-9 mt-1 bg-[#0e8699] hover:bg-[#139bb0] disabled:opacity-70 text-white text-[11px] font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              {loading ? 'VERIFYING...' : 'LOG IN'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifySubmit} className="space-y-3.5">
            <div className="flex items-center bg-white rounded-[2px] overflow-hidden border border-[#cfd8e3] focus-within:ring-1 focus-within:ring-[#17a2b8]">
              <div className="w-9 h-9 flex items-center justify-center bg-[#e8ecf0] border-r border-[#dce4ec] text-[#465666] shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="confirmationCode"
                name="confirmationCode"
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={confirmationCode}
                onChange={(e) => setConfirmationCode(e.target.value)}
                placeholder="Enter confirmation code"
                required
                autoFocus
                className="w-full h-9 px-3 text-[13px] text-[#1f2933] placeholder-[#7b8794] bg-white focus:outline-none"
              />
            </div>

            {loading ? (
              <div className="flex justify-center py-2" aria-label="Verifying confirmation code">
                <span className="w-6 h-6 border-2 border-white/25 border-t-white rounded-full animate-spin" />
              </div>
            ) : (
              <button
                type="submit"
                className="w-full h-9 bg-[#0e8699] hover:bg-[#139bb0] text-white text-[11px] font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
              >
                SEND
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
