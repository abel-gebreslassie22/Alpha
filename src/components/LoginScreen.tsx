import React, { useState } from 'react';
import { ChevronDown, Lock, User } from 'lucide-react';
import type { AuthUser, LanguageCode } from '../types';
import { BrandLogoMark } from './CubeLoader';
import loginDeskBackdrop from '../assets/images/login_desk_backdrop_1796133590348.jpg';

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
  const [imgFailed, setImgFailed] = useState(false);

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
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center bg-[#1b222a]">
      {!imgFailed && (
        <img
          src={loginDeskBackdrop}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Subtle atmospheric dark slate scrim */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: imgFailed
            ? 'radial-gradient(circle at 50% 40%, #2f3b47 0%, #171d24 100%)'
            : 'rgba(18, 24, 30, 0.35)',
        }}
      />

      {/* Centered Login Card */}
      <div className="relative z-10 w-full max-w-[396px] mx-4 bg-[#2a333e]/92 rounded-[2px] shadow-2xl px-10 pt-5 pb-9">
        {/* Language selector at top-right */}
        <div className="flex justify-end mb-3 relative">
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-white hover:text-[#dcebf7] px-1 py-0.5 rounded transition-colors cursor-pointer"
          >
            <FlagBadge code={language} />
            <span>{language}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#cbd5e1]" />
          </button>
          {langMenuOpen && (
            <div className="absolute right-0 top-7 w-24 bg-[#1f2b37] border border-[#3a4d5f] rounded shadow-lg py-1 z-20">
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
        <div className="flex items-center justify-center gap-3 mb-7">
          <BrandLogoMark size={38} />
          <div className="text-[20px] tracking-wide font-display whitespace-nowrap select-none">
            <span className="text-white font-semibold">WEB</span>
            <span className="text-[#19b5c8] font-light">MANAGEMENT</span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 px-3 py-2 text-xs rounded-[2px] bg-[#5c2329] border border-[#8e363f] text-[#ffd7db]"
          >
            {error}
          </div>
        )}

        {step === 'credentials' ? (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div className="flex items-center bg-white rounded-[2px] overflow-hidden focus-within:ring-2 focus-within:ring-[#00a6b8]">
              <div className="pl-3 pr-2.5 h-10 flex items-center justify-center text-[#36414d] shrink-0">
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
                className="w-full h-10 pr-3 text-[13px] text-[#1f2933] placeholder-[#7b8794] bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center bg-white rounded-[2px] overflow-hidden focus-within:ring-2 focus-within:ring-[#00a6b8]">
              <div className="pl-3 pr-2.5 h-10 flex items-center justify-center text-[#36414d] shrink-0">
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
                className="w-full h-10 pr-3 text-[13px] text-[#1f2933] placeholder-[#7b8794] bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 mt-2 bg-[#1c707e] hover:bg-[#00a6b8] disabled:opacity-70 text-[#b7e2e8] hover:text-white text-[12px] font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              {loading ? 'VERIFYING...' : 'LOG IN'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifySubmit} className="space-y-4">
            <div className="flex items-center bg-white rounded-[2px] overflow-hidden focus-within:ring-2 focus-within:ring-[#00a6b8]">
              <div className="pl-3 pr-2.5 h-10 flex items-center justify-center text-[#36414d] shrink-0">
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
                className="w-full h-10 pr-3 text-[13px] text-[#1f2933] placeholder-[#7b8794] bg-white focus:outline-none"
              />
            </div>

            {loading ? (
              <div className="flex justify-center py-2" aria-label="Verifying confirmation code">
                <span className="w-6 h-6 border-2 border-white/25 border-t-white rounded-full animate-spin" />
              </div>
            ) : (
              <button
                type="submit"
                className="w-full h-10 bg-[#00a6b8] hover:bg-[#0093a6] text-white text-[12px] font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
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
