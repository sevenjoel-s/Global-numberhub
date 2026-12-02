import React from 'react';
import { Moon, Sun, Globe } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark, PWAInstallButton } from './BrandLogo';
import type { CurrencyCode, LanguageCode } from '../types/hub';

export const Footer: React.FC = () => {
  const { navigate, theme, toggleTheme, language, setLanguage, currency, setCurrency, t, user, isAdmin } = useApp();

  const columns = [
    {
      title: 'Marketplace',
      links: [
        { label: 'Browse Numbers', path: '/marketplace' },
        { label: 'Countries Directory', path: '/countries' },
        { label: 'Number Types', path: '/number-types' },
        { label: 'Pricing Plans', path: '/pricing' },
        { label: 'How It Works', path: '/how-it-works' },
      ],
    },
    {
      title: 'Solutions & API',
      links: [
        { label: 'Business Solutions', path: '/business' },
        { label: 'Developer API', path: '/developers' },
        { label: 'Documentation', path: '/docs' },
        { label: 'Customer Dashboard', path: user ? '/dashboard' : '/login' },
        ...(isAdmin ? [{ label: 'Admin Console', path: '/admin' }] : []),
      ],
    },
    {
      title: 'Company & Support',
      links: [
        { label: 'About Us', path: '/about' },
        { label: 'Contact Us', path: '/contact' },
        { label: 'Help Center', path: '/help' },
        { label: 'FAQ', path: '/faq' },
        { label: 'Blog & News', path: '/blog' },
      ],
    },
    {
      title: 'Compliance & Legal',
      links: [
        { label: 'Telecom Compliance', path: '/legal/compliance' },
        { label: 'Privacy Policy', path: '/legal/privacy' },
        { label: 'Terms & Conditions', path: '/legal/terms' },
        { label: 'Acceptable Use Policy', path: '/legal/acceptable-use' },
        { label: 'Refund Policy', path: '/legal/refund' },
        { label: 'Cookie Policy', path: '/legal/cookies' },
      ],
    },
  ];

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050E20] text-slate-700 dark:text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10">
          <div className="lg:col-span-2 space-y-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <BrandMark size={34} />
              <span className="text-lg font-bold text-[#0B2D6B] dark:text-white">Global Number Hub</span>
            </button>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xs leading-relaxed">
              {t.tagline} Provisioned via authorized international telecom carriers with transparent regulatory KYC.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <PWAInstallButton />
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </button>
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title} className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                {col.title}
              </h3>
              <ul className="space-y-2 text-sm">
                {col.links.map((item) => (
                  <li key={item.path}>
                    <button
                      type="button"
                      onClick={() => navigate(item.path)}
                      className="text-slate-600 dark:text-slate-400 hover:text-[#0B2D6B] dark:hover:text-white transition-colors cursor-pointer text-left"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <p>© {new Date().getFullYear()} Global Number Hub. All rights reserved.</p>
            <p>
              Number availability, voice/SMS capabilities, and KYC requirements vary by country and carrier regulation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <Globe className="w-3.5 h-3.5 text-[#1E90FF]" />
              <select
                aria-label="Language selector"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1A36] px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                <option value="en">English (EN)</option>
                <option value="am">አማርኛ (AM)</option>
                <option value="ar">العربية (AR)</option>
                <option value="fr">Français (FR)</option>
                <option value="es">Español (ES)</option>
              </select>
            </label>

            <select
              aria-label="Currency selector"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1A36] px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 tabular-nums"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="ETB">ETB (Br)</option>
              <option value="AED">AED</option>
              <option value="CAD">CAD (C$)</option>
              <option value="JPY">JPY (¥)</option>
            </select>
          </div>
        </div>
      </div>
    </footer>
  );
};
