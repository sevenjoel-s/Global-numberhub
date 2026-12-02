import React, { useEffect, useState } from 'react';
import {
  Search,
  PhoneCall,
  MessageSquare,
  ShieldCheck,
  Code2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../i18n/translations';
import { GlobalNetworkVisual } from '../components/GlobalNetworkVisual';
import { CheckoutModal } from '../components/CheckoutModal';
import type { CountryMetadata, MarketplaceNumber, ProviderStatusInfo } from '../types/hub';
import { SUBSCRIPTION_PLANS } from '../types/hub';

export const HomePage: React.FC = () => {
  const { navigate, currency, t, user } = useApp();
  const [countries, setCountries] = useState<CountryMetadata[]>([]);
  const [popularNumbers, setPopularNumbers] = useState<MarketplaceNumber[]>([]);
  const [providers, setProviders] = useState<ProviderStatusInfo[]>([]);
  const [countrySearch, setCountrySearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedNumber, setSelectedNumber] = useState<MarketplaceNumber | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/marketplace/countries').then((r) => r.json()),
      fetch('/api/marketplace/numbers?sort=most_popular&pageSize=6').then((r) => r.json()),
      fetch('/api/marketplace/providers').then((r) => r.json()),
    ])
      .then(([cRes, nRes, pRes]) => {
        if (!active) return;
        setCountries(cRes.countries || []);
        setPopularNumbers(nRes.items || []);
        setProviders(pRes.providers || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredCountries = countries.filter((c) => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.dialCode.includes(q)
    );
  });

  const faqs = [
    {
      q: 'How quickly is a virtual phone number activated after purchase?',
      a: 'Numbers in countries without local document mandates (such as the United States and Canada) are provisioned immediately after payment confirmation. Countries with telecom KYC mandates (such as Germany, UK, France, UAE, or Japan) require approved verification first.',
    },
    {
      q: 'Do virtual numbers guarantee compatibility with third-party OTP or banking apps?',
      a: 'No. We never claim guaranteed third-party OTP compatibility. Many financial and social platforms restrict or block VoIP and virtual numbers under their own security policies.',
    },
    {
      q: 'How does Global Number Hub verify carrier availability and pricing?',
      a: 'Every listing is retrieved from our connected carrier adapters (or clearly labeled Sandbox Mode when carrier API keys are not yet configured) and re-verified at checkout prior to payment authorization.',
    },
    {
      q: 'Can I port an existing business number into Global Number Hub?',
      a: 'Yes. Participating countries and carriers support inbound number portability through the Verification & Porting module in your dashboard.',
    },
  ];

  return (
    <div className="bg-white dark:bg-[#07142B] text-slate-900 dark:text-slate-100">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-[#0B2D6B] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-semibold tracking-wider text-[#F4B400] uppercase">
              Global Number Hub · International Carrier Marketplace
            </p>
            <h1 className="text-[clamp(2.15rem,4vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-balance">
              {t.heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-xl leading-relaxed">
              {t.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/marketplace')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#F4B400] px-5 py-3 text-sm font-bold text-[#0B2D6B] hover:bg-[#ffc61a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.browseNumbers}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/pricing')}
                className="inline-flex items-center rounded-lg border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.explorePricing}
              </button>
              {!user && (
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center rounded-lg px-4 py-3 text-sm font-semibold text-[#1E90FF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.createAccount}
                </button>
              )}
            </div>

            <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-6 text-xs">
              <div>
                <span className="text-2xl font-bold text-white tabular-nums block">15+</span>
                <span className="text-slate-300 mt-0.5 block">Core Markets Ready</span>
              </div>
              <div>
                <span className="text-2xl font-bold text-white tabular-nums block">6</span>
                <span className="text-slate-300 mt-0.5 block">Carrier Adapters</span>
              </div>
              <div>
                <span className="text-2xl font-bold text-white tabular-nums block">100%</span>
                <span className="text-slate-300 mt-0.5 block">KYC-Compliant Flow</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex items-center">
            <div className="w-full">
              <GlobalNetworkVisual onSelectCountry={(code) => navigate(`/marketplace?country=${code}`)} />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Country Search Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2D6B] dark:text-white tracking-tight">
              {t.popularCountriesTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Explore real regional availability, dialing codes, supported voice/SMS features, and regulatory requirements.
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder={t.searchCountryPlaceholder}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1A36] pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1E90FF]"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-28 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {filteredCountries.slice(0, 15).map((country) => (
              <button
                key={country.code}
                type="button"
                onClick={() => navigate(`/marketplace?country=${country.code}`)}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 hover:border-[#1E90FF] transition-colors cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl" aria-hidden="true">{country.flag}</span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#1E90FF] transition-colors">
                        {country.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {country.dialCode} · {country.availableCount} available
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-[#0B2D6B] dark:text-[#F4B400] font-mono tabular-nums">
                    {formatCurrency(country.startingPrice, currency)}/mo
                  </span>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>{country.supportedFeatures.map((f) => f.toUpperCase()).join(' · ')}</span>
                  <span>{country.regulatoryRequired ? 'KYC Required' : 'Instant Setup'}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 3. How It Works */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050E20] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2D6B] dark:text-white tracking-tight">
              {t.howItWorksTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              End-to-end carrier provisioning from country selection to real-time call and SMS routing.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { step: '01. Choose a Country', desc: 'Compare dialing codes, carrier features, and regulatory requirements across 15+ international markets.' },
              { step: '02. Select a Number', desc: 'Filter live and sandbox carrier listings by city, area code, number type, and monthly fee.' },
              { step: '03. Complete Verification', desc: 'Submit identity or corporate address proof in our encrypted Verification Center when required by law.' },
              { step: '04. Purchase Securely', desc: 'Check out via tokenized payment gateways with idempotent order protection and instant tax invoicing.' },
              { step: '05. Activate & Configure', desc: 'Numbers become active only after confirmed carrier provisioning; configure forwarding, IVR, and voicemail.' },
              { step: '06. Manage Everything', desc: 'Monitor SMS threads, call logs, usage analytics, team access, and API webhooks from one dashboard.' },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6"
              >
                <h3 className="text-base font-bold text-[#0B2D6B] dark:text-[#F4B400]">{item.step}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Inventory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2D6B] dark:text-white tracking-tight">
              Featured Virtual Numbers
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Verified listings from our active carrier adapters. Click any number to inspect carrier terms and provision.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/marketplace')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2D6B] dark:text-[#1E90FF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Full Marketplace
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1A36] text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th className="py-3.5 px-4">Number</th>
                <th className="py-3.5 px-4">Country & City</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Capabilities</th>
                <th className="py-3.5 px-4">Provider</th>
                <th className="py-3.5 px-4 text-right">Monthly Fee</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {popularNumbers.map((num) => (
                <tr key={num.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                    {num.friendlyName}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {num.flag} {num.city}, {num.countryCode}
                  </td>
                  <td className="py-3.5 px-4 capitalize text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {num.numberType.replace('_', ' ')}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {[num.voiceEnabled && 'Voice', num.smsEnabled && 'SMS', num.mmsEnabled && 'MMS']
                      .filter(Boolean)
                      .join(' · ')}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {num.providerName} ({num.mode})
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-[#0B2D6B] dark:text-[#F4B400] tabular-nums whitespace-nowrap">
                    {formatCurrency(num.monthlyPrice, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedNumber(num)}
                      className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#0B2D6B] hover:opacity-90 cursor-pointer"
                    >
                      Inspect & Buy
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Carrier Partners & Developer API Split */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050E20] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 items-start">
          <div className="space-y-5">
            <h2 className="text-2xl font-bold text-[#0B2D6B] dark:text-white">
              Modular Telecom Carrier Architecture
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Global Number Hub abstracts Twilio, Telnyx, Vonage, Sinch, Bird, and Plivo behind one unified provisioning and webhook interface. When carrier keys are set on the server, requests route directly to live carrier APIs; otherwise, Sandbox Mode lets teams test full workflows safely.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {providers.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-3.5"
                >
                  <div className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Mode: <span className="font-semibold capitalize">{p.mode}</span> · {p.countriesSupported}+ countries
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B2D6B] text-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-[#F4B400]" />
                <h3 className="text-lg font-bold">REST Developer API v1</h3>
              </div>
              <button
                type="button"
                onClick={() => navigate('/developers')}
                className="text-xs font-semibold text-[#F4B400] hover:underline cursor-pointer"
              >
                Read API Docs →
              </button>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              Programmatically search carrier inventory, dispatch compliant SMS, and subscribe to HMAC-SHA256 signed webhooks.
            </p>
            <pre className="rounded-xl bg-[#07142B] border border-white/10 p-4 text-xs font-mono text-sky-200 overflow-x-auto leading-relaxed">
{`curl -X GET "https://globalnumberhub/api/v1/numbers/available?countryCode=US&sms=true" \\
  -H "X-API-Key: gnh_live_your_api_key"`}
            </pre>
            <div className="grid grid-cols-3 gap-3 text-xs pt-1">
              <div className="flex items-center gap-1.5 text-slate-200">
                <ShieldCheck className="w-4 h-4 text-[#F4B400] shrink-0" />
                <span>HMAC Webhooks</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-200">
                <PhoneCall className="w-4 h-4 text-[#1E90FF] shrink-0" />
                <span>Voice Routing</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-200">
                <MessageSquare className="w-4 h-4 text-[#1E90FF] shrink-0" />
                <span>Opt-in SMS API</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Pricing Preview & FAQ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-16">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2D6B] dark:text-white tracking-tight">
                Transparent Platform Plans
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Start free to search carrier coverage, or upgrade for multi-number team operations and REST API access.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="text-sm font-semibold text-[#0B2D6B] dark:text-[#1E90FF] hover:underline cursor-pointer"
            >
              Compare All 5 Plans →
            </button>
          </div>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {SUBSCRIPTION_PLANS.slice(1, 4).map((plan) => (
              <div
                key={plan.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{plan.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{plan.audience}</p>
                  <div className="mt-4 text-3xl font-extrabold text-[#0B2D6B] dark:text-[#F4B400] font-mono tabular-nums">
                    {formatCurrency(plan.monthlyPrice, currency)}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/mo</span>
                  </div>
                  <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {plan.maxNumbers} · {plan.apiRateLimit}
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    {plan.features.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(user ? '/dashboard?tab=subscriptions' : '/login')}
                  className="mt-6 w-full rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] py-2.5 text-xs font-bold text-white dark:text-[#0B2D6B] hover:opacity-95 cursor-pointer"
                >
                  Select {plan.name}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="max-w-3xl">
          <h2 className="text-2xl font-bold text-[#0B2D6B] dark:text-white">Frequently Asked Questions</h2>
          <div className="mt-6 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left font-semibold text-sm text-slate-900 dark:text-white cursor-pointer"
                  >
                    <span>{item.q}</span>
                    {isOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {selectedNumber && (
        <CheckoutModal number={selectedNumber} onClose={() => setSelectedNumber(null)} />
      )}
    </div>
  );
};
