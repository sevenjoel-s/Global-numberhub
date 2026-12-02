import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandLogo';

export const Navbar: React.FC = () => {
  const { route, navigate, user, t } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: t.navMarketplace, path: '/marketplace' },
    { label: t.navCountries, path: '/countries' },
    { label: t.navPricing, path: '/pricing' },
    { label: t.navBusiness, path: '/business' },
    { label: t.navDevelopers, path: '/developers' },
  ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#07142B]/95 backdrop-blur-md">
      {/* Strict 3-Zone Top Bar Contract */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E90FF] rounded-lg"
        >
          <BrandMark size={30} />
          <span className="text-lg font-bold tracking-tight text-[#0B2D6B] dark:text-white">
            Global Number Hub
          </span>
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
          {navLinks.map((link) => {
            const active = route === link.path;
            return (
              <button
                key={link.path}
                type="button"
                onClick={() => handleNav(link.path)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#F4B400] text-[#0B2D6B] dark:text-white font-semibold'
                    : 'border-transparent hover:text-[#0B2D6B] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(user ? '/dashboard' : '/login')}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-semibold text-white dark:text-[#0B2D6B] hover:bg-[#0f3c8c] dark:hover:bg-[#ffc61a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? t.dashboard : t.getStarted}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#07142B] px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <button
              key={link.path}
              type="button"
              onClick={() => handleNav(link.path)}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('/help')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Help Center
          </button>
          <button
            type="button"
            onClick={() => handleNav(user ? '/dashboard' : '/login')}
            className="w-full mt-2 rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#0B2D6B]"
          >
            {user ? t.dashboard : t.getStarted}
          </button>
        </div>
      )}
    </header>
  );
};
