import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const BrandMark: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 128 128"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0"
    aria-hidden="true"
  >
    <rect width="128" height="128" rx="28" fill="#0B2D6B" />
    <circle cx="64" cy="62" r="34" fill="#1E90FF" fillOpacity="0.2" stroke="#1E90FF" strokeWidth="4" />
    <ellipse cx="64" cy="62" rx="16" ry="34" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="2.8" />
    <line x1="30" y1="62" x2="98" y2="62" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="2.8" />
    <path d="M35 45C45 50 83 50 93 45" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M35 79C45 74 83 74 93 79" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M21 76C36 92 84 82 108 42" stroke="#F4B400" strokeWidth="7" strokeLinecap="round" />
    <path d="M98 30C104 30 109 35 109 41" stroke="#F4B400" strokeWidth="4" strokeLinecap="round" />
    <path d="M94 22C106 22 116 32 116 44" stroke="#F4B400" strokeWidth="4" strokeLinecap="round" />
    <path
      d="M40 70C37 64 38 58 43 54L48 60C46 62 46 65 48 68C51 73 56 78 61 81C64 83 67 83 69 81L75 86C71 91 65 92 59 89C50 84 45 79 40 70Z"
      fill="#FFFFFF"
    />
  </svg>
);

export const LoadingScreen: React.FC<{ label?: string }> = ({ label = 'Loading Global Number Hub...' }) => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-[#07142B] text-slate-900 dark:text-slate-100 px-6">
    <BrandMark size={56} />
    <p className="mt-5 text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
    <div className="mt-4 w-44 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
      <div className="h-full w-1/2 bg-[#F4B400] animate-pulse rounded-full" />
    </div>
  </div>
);

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 rounded-lg bg-[#0B2D6B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0e3a8a] dark:bg-[#1E90FF] dark:hover:bg-[#1878d8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Install on iOS
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-xl bg-white dark:bg-[#0B1A36] border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Install on iPhone or iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari.<br />
                2. Scroll down and select <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#0B2D6B] py-2 text-sm font-semibold text-white hover:bg-[#0e3a8a]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline mode — cached pages available</span>
    </div>
  );
};
