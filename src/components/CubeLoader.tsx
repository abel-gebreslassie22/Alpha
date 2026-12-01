import React from 'react';

export const BrandLogoMark: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect width="36" height="36" rx="1.5" fill="#dcebf7" />
    <path
      d="M0 18.5H6.5L11 26L18 9L24.5 26L29.5 18.5H36"
      stroke="#0d5b6e"
      strokeWidth="2.8"
      strokeLinecap="butt"
      strokeLinejoin="miter"
    />
  </svg>
);

export const CubeLoader: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex flex-col items-center justify-center py-12 gap-3 select-none" role="status" aria-live="polite">
    <svg
      width="74"
      height="74"
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Top-left cube */}
      <g className="wm-cube-1">
        <polygon points="24,18 39,10 54,18 39,26" fill="#e5edf4" />
        <polygon points="24,18 39,26 39,43 24,35" fill="#9fb0bf" />
        <polygon points="39,26 54,18 54,35 39,43" fill="#5e7182" />
      </g>
      {/* Top-right teal accent cube */}
      <g className="wm-cube-2">
        <polygon points="40,27 55,19 70,27 55,35" fill="#1ac4d8" />
        <polygon points="40,27 55,35 55,52 40,44" fill="#0093a6" />
        <polygon points="55,35 70,27 70,44 55,52" fill="#006b79" />
      </g>
      {/* Bottom cube */}
      <g className="wm-cube-3">
        <polygon points="24,36 39,28 54,36 39,44" fill="#d0dbe6" />
        <polygon points="24,36 39,44 39,61 24,53" fill="#8295a6" />
        <polygon points="39,44 54,36 54,53 39,61" fill="#465969" />
      </g>
    </svg>
    {label && <span className="text-xs text-[#9cb0c2]">{label}</span>}
  </div>
);
