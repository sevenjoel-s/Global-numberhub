import React, { useEffect, useState } from 'react';
import {
  Search,
  ShieldCheck,
  Code2,
  Building2,
  CheckCircle2,
  ArrowRight,
  Lock,
  BookOpen,
  Mail,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../i18n/translations';
import { SUBSCRIPTION_PLANS, type CountryMetadata } from '../types/hub';
import { BrandMark } from '../components/BrandLogo';

export const CountriesPage: React.FC = () => {
  const { navigate, currency } = useApp();
  const [countries, setCountries] = useState<CountryMetadata[]>([]);
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch('/api/marketplace/countries')
      .then((r) => r.json())
      .then((d) => setCountries(d.countries || []))
      .catch(() => {});
  }, []);

  const regions = ['All', 'Americas', 'Europe', 'Asia-Pacific', 'Middle East & Africa'];
  const filtered = countries.filter((c) => {
    if (regionFilter !== 'All' && c.regionGroup !== regionFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.dialCode.includes(q);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">International Country Directory</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Browse supported countries, international dialing codes, regulatory KYC rules, and starting monthly rates.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter country or +code..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1A36] pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-[#0B1A36] p-1 rounded-xl w-fit">
        {regions.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegionFilter(r)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              regionFilter === r
                ? 'bg-white dark:bg-[#07142B] text-[#0B2D6B] dark:text-[#F4B400] shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((c) => (
          <div
            key={c.code}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{c.flag}</span>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">{c.name}</h2>
                    <p className="text-xs font-mono text-slate-500">
                      {c.dialCode} · {c.regionGroup}
                    </p>
                  </div>
                </div>
                <span className="font-mono font-bold text-sm text-[#0B2D6B] dark:text-[#F4B400] tabular-nums">
                  {formatCurrency(c.startingPrice, currency)}/mo
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{c.regulatoryNote}</p>
              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Features: {c.supportedFeatures.map((f) => f.toUpperCase()).join(' · ')} ·{' '}
                {c.portingSupported ? 'Porting Eligible' : 'No Port-In'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/marketplace?country=${c.code}`)}
              className="w-full rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
            >
              Browse {c.availableCount} Available Numbers
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const NumberTypesPage: React.FC = () => {
  const { navigate } = useApp();
  const types = [
    { id: 'local', title: 'Local Geographic Numbers', desc: 'City-specific area codes (e.g., +1 212 New York, +44 20 London, +49 30 Berlin) for local market presence.' },
    { id: 'toll_free', title: 'Toll-Free Numbers', desc: 'Inbound customer support numbers (800, 888, 0800) free for callers within the destination country.' },
    { id: 'national', title: 'National Numbers', desc: 'Country-wide non-geographic numbers ideal for nationwide operations without regional tie-ins.' },
    { id: 'mobile', title: 'Virtual Mobile Numbers', desc: 'Mobile-prefix numbers supporting two-way SMS and voice in participating countries.' },
    { id: 'business', title: 'Business & Team Numbers', desc: 'Enterprise-grade DIDs configured for multi-agent call routing, IVR, business hours, and CRM integration.' },
    { id: 'vanity', title: 'Vanity Numbers', desc: 'Memorable numeric or alphanumeric sequences tailored for brand recall and advertising campaigns.' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="pb-6 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">Virtual Number Categories</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Select the number category matching your call routing, messaging, and regional regulatory profile.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {types.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6 flex flex-col justify-between"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{item.title}</h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/marketplace?type=${item.id}`)}
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2D6B] dark:text-[#F4B400] hover:underline cursor-pointer"
            >
              Browse {item.title} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PricingPage: React.FC = () => {
  const { currency, navigate, user } = useApp();
  const [annual, setAnnual] = useState(false);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">Plans & Carrier Pricing</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Monthly platform plans plus transparent per-number carrier rental fees. No hidden markups.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#0B1A36] p-1">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              !annual ? 'bg-white dark:bg-[#07142B] text-[#0B2D6B] dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              annual ? 'bg-white dark:bg-[#07142B] text-[#0B2D6B] dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Annual (Save ~18%)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const price = annual ? plan.annualMonthlyPrice : plan.monthlyPrice;
          return (
            <div
              key={plan.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 flex flex-col justify-between"
            >
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{plan.name}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{plan.audience}</p>
                <div className="mt-4 text-2xl font-extrabold text-[#0B2D6B] dark:text-[#F4B400] font-mono tabular-nums">
                  {formatCurrency(price, currency)}
                  <span className="text-xs font-normal text-slate-500">/mo</span>
                </div>
                <div className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {plan.maxNumbers}
                </div>
                <div className="text-[11px] text-slate-500 font-mono">API: {plan.apiRateLimit}</div>
                <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => navigate(user ? '/dashboard?tab=subscriptions' : '/login')}
                className="mt-6 w-full rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
              >
                {plan.id === 'free' ? 'Start Free' : `Choose ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const HowItWorksPage: React.FC = () => {
  const { navigate } = useApp();
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="pb-6 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">How Virtual Number Provisioning Works</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Every order follows strict carrier verification, idempotent checkout, and confirmed provisioning before activation.
        </p>
      </div>
      <div className="space-y-4">
        {[
          { step: '01', title: 'Discovery & AI Smart Search', body: 'Search real carrier inventory by country, city, area code, capability, or natural language.' },
          { step: '02', title: 'Live Re-Verification & Regulatory Check', body: 'Before checkout, our backend verifies the number is still unallocated and checks country KYC eligibility.' },
          { step: '03', title: 'Tokenized Payment & Idempotency', body: 'Orders use unique idempotency keys and tokenized payment gateways. Raw card details never touch our servers.' },
          { step: '04', title: 'Carrier Provisioning Confirmation', body: 'A number is marked Active in your dashboard only after the upstream carrier confirms allocation.' },
          { step: '05', title: 'Cloud Telephony & Messaging Control', body: 'Configure call forwarding, business hours, IVR, voicemail greetings, opt-in SMS, and webhook endpoints.' },
        ].map((item) => (
          <div key={item.step} className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex gap-4">
            <span className="font-mono font-bold text-lg text-[#F4B400]">{item.step}</span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.body}</p>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => navigate('/marketplace')}
        className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2.5 text-sm font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
      >
        Explore Live Marketplace
      </button>
    </div>
  );
};

export const BusinessSolutionsPage: React.FC = () => {
  const { navigate } = useApp();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="pb-6 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">Enterprise & Business Telephony</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Multi-country virtual number management, team role permissions, compliance auditing, and carrier redundancy.
        </p>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {[
          { icon: Building2, title: 'Global Support Desks', desc: 'Deploy local and toll-free numbers across North America, Europe, APAC, and MENA with unified routing.' },
          { icon: ShieldCheck, title: 'Centralized KYC Compliance', desc: 'Upload corporate registration documents once and track regulator approvals across jurisdictions.' },
          { icon: Code2, title: 'Multi-Carrier Redundancy', desc: 'Route voice and SMS across Twilio, Telnyx, Vonage, Sinch, Bird, and Plivo with unified reporting.' },
        ].map((card) => (
          <div key={card.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6 space-y-3">
            <card.icon className="w-6 h-6 text-[#1E90FF]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{card.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => navigate('/marketplace')}
          className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2.5 text-sm font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
        >
          Browse Business Numbers
        </button>
        <button
          type="button"
          onClick={() => navigate('/contact')}
          className="rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
        >
          Contact Enterprise Sales
        </button>
      </div>
    </div>
  );
};

export const DevelopersPage: React.FC<{ isDocs?: boolean }> = ({ isDocs = false }) => {
  const { navigate, user } = useApp();
  const [langTab, setLangTab] = useState<'curl' | 'js' | 'python'>('curl');

  const examples = {
    curl: `curl -X GET "${window.location.origin}/api/v1/numbers/available?countryCode=US&sms=true" \\
  -H "X-API-Key: gnh_live_your_api_key"`,
    js: `const res = await fetch("${window.location.origin}/api/v1/numbers/available?countryCode=US&sms=true", {
  headers: { "X-API-Key": process.env.GNH_API_KEY }
});
const { data, meta } = await res.json();
console.log(data);`,
    python: `import requests, os

resp = requests.get(
    "${window.location.origin}/api/v1/numbers/available",
    params={"countryCode": "US", "sms": "true"},
    headers={"X-API-Key": os.environ["GNH_API_KEY"]},
    timeout=10,
)
print(resp.json()["data"])`,
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">
            {isDocs ? 'API & Platform Documentation' : 'Developer API Portal'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Versioned REST API v1 with scoped X-API-Key authentication, rate limiting, and HMAC-SHA256 webhooks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(user ? '/dashboard?tab=api' : '/login')}
          className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer whitespace-nowrap"
        >
          {user ? 'Manage API Keys' : 'Sign In for API Keys'}
        </button>
      </div>

      <div className="rounded-2xl bg-[#0B2D6B] text-white p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <span className="text-sm font-bold">Quickstart: Search Available Numbers</span>
          <div className="flex gap-1 bg-white/10 p-1 rounded-lg text-xs">
            {(['curl', 'js', 'python'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLangTab(tab)}
                className={`px-3 py-1 rounded-md font-semibold uppercase cursor-pointer ${
                  langTab === tab ? 'bg-[#F4B400] text-[#0B2D6B]' : 'text-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <pre className="rounded-xl bg-[#07142B] p-4 text-xs font-mono text-sky-200 overflow-x-auto leading-relaxed">
          {examples[langTab]}
        </pre>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">REST v1 Endpoints</h2>
          <ul className="space-y-2 text-xs font-mono text-slate-700 dark:text-slate-300">
            <li>GET /api/v1/countries — List supported country metadata</li>
            <li>GET /api/v1/numbers/available — Search carrier inventory</li>
            <li>POST /api/v1/messages/send — Dispatch compliant outbound SMS</li>
            <li>POST /api/orders/checkout — Idempotent purchase & provisioning</li>
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Webhook Signature Verification</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Every webhook delivery includes an HMAC-SHA256 signature computed over <code className="font-mono">timestamp.rawBody</code> using your endpoint signing secret. Always verify signatures with constant-time comparison before mutating state.
          </p>
        </div>
      </div>
    </div>
  );
};

export const AboutPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
    <div className="pb-6 border-b border-slate-200 dark:border-slate-800">
      <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">About Global Number Hub</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Connect Globally with Virtual Phone Numbers.
      </p>
    </div>
    <div className="grid md:grid-cols-2 gap-8 items-center">
      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <p>
          Global Number Hub connects individuals, startups, enterprises, and software developers with authorized international telecommunications carriers through one compliant marketplace.
        </p>
        <p>
          We never fabricate availability or bypass local telecom regulations. Every number goes through live inventory validation, KYC eligibility screening, tokenized checkout, and confirmed carrier provisioning.
        </p>
        <div className="flex items-center gap-3 pt-2">
          <BrandMark size={40} />
          <div className="text-xs">
            <div className="font-bold text-[#0B2D6B] dark:text-white">Official Brand System</div>
            <div className="text-slate-500 font-mono">Navy #0B2D6B · Gold #F4B400 · Sky #1E90FF</div>
          </div>
        </div>
      </div>
      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1A36]">
        <img
          src="/assets/aistudio/Global_Number_Hub_Branding_Showcase_a2db82f9.png"
          alt="Global Number Hub Brand Identity Showcase"
          className="w-full h-auto object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  </div>
);

export const ContactPage: React.FC = () => {
  const { pushToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [refId, setRefId] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, company, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setRefId(data.referenceId);
      pushToast({ type: 'success', title: 'Inquiry submitted', description: `Reference: ${data.referenceId}` });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not send message',
        description: err instanceof Error ? err.message : 'Check fields and retry.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">Contact Us</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Reach our carrier operations, compliance, or enterprise onboarding teams.
        </p>
      </div>
      {refId ? (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-6 space-y-2">
          <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5" /> Message Received
          </div>
          <p className="text-sm text-emerald-700 dark:text-emerald-300">
            Reference ID: <span className="font-mono font-semibold">{refId}</span>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold block mb-1">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Work Email</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold block mb-1">Company (Optional)</label>
              <input value={company} onChange={(e) => setCompany(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Subject</label>
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">Message</label>
            <textarea required rows={4} minLength={10} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-sm" />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2.5 text-sm font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            {sending ? 'Sending...' : 'Send Inquiry'}
          </button>
        </form>
      )}
    </div>
  );
};

export const HelpCenterPage: React.FC<{ faqOnly?: boolean }> = ({ faqOnly = false }) => {
  const { navigate, user } = useApp();
  const guides = [
    { title: 'KYC & Business Verification', body: 'Learn which countries require proof of identity or local business registration prior to provisioning.' },
    { title: 'Number Porting Checklist', body: 'Prepare your existing carrier account details and Letter of Authorization before submitting a port-in request.' },
    { title: 'Messaging & Consent Rules', body: 'Ensure recipient opt-in consent is recorded and respect regional A2P 10DLC / CASL / GDPR guidelines.' },
    { title: 'Call Forwarding & Recording Consent', body: 'Configure business hours, IVR menus, and mandatory caller consent announcements where required by law.' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">
            {faqOnly ? 'Frequently Asked Questions' : 'Help Center'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Compliance guides, troubleshooting steps, and direct support ticket escalation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(user ? '/dashboard?tab=support' : '/login')}
          className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
        >
          Open AI & Ticket Support
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        {guides.map((g) => (
          <div key={g.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-2">
            <BookOpen className="w-5 h-5 text-[#1E90FF]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{g.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{g.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const BlogPage: React.FC = () => {
  const posts = [
    {
      date: 'November 2026',
      category: 'Compliance',
      title: 'Navigating 2026 Virtual Number KYC Requirements Across Europe and APAC',
      summary: 'A breakdown of address proof and business registration checks in Germany, France, the UK, Singapore, and Japan.',
    },
    {
      date: 'October 2026',
      category: 'Engineering',
      title: 'How Idempotent Order Processing Prevents Double-Billing on Carrier APIs',
      summary: 'Architectural notes on why number activation must always await confirmed upstream carrier allocation.',
    },
    {
      date: 'September 2026',
      category: 'Messaging',
      title: 'A2P Messaging Consent and Anti-Spam Controls for Global Teams',
      summary: 'Best practices for maintaining high SMS deliverability while staying compliant with regional opt-in rules.',
    },
  ];
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="pb-6 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">Blog & Telecom News</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Updates on international telecom compliance, carrier integrations, and platform releases.
        </p>
      </div>
      <div className="space-y-4">
        {posts.map((p) => (
          <article key={p.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6 space-y-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {p.category} · {p.date}
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{p.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{p.summary}</p>
          </article>
        ))}
      </div>
    </div>
  );
};

export const AuthPage: React.FC<{ mode: 'login' | 'register' | 'forgot' }> = ({ mode }) => {
  const { user, signInWithGoogle, navigate } = useApp();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch {
      // toast shown by context
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-8 space-y-6 shadow-xl">
        <div className="flex items-center gap-3">
          <BrandMark size={40} />
          <div>
            <h1 className="text-xl font-extrabold text-[#0B2D6B] dark:text-white">
              {mode === 'register'
                ? 'Create Your Account'
                : mode === 'forgot'
                ? 'Account Recovery'
                : 'Sign In to Global Number Hub'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verified authentication powered by Google Sign-In
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {mode === 'forgot'
            ? 'Global Number Hub uses verified Google authentication so passwords are never stored on our servers. Recover access through your Google Account security settings, then sign in below.'
            : 'Authenticate securely with your verified Google account to purchase virtual numbers, submit KYC verification, and manage voice, SMS, and API keys.'}
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#0B2D6B] dark:bg-[#F4B400] py-3 px-4 text-sm font-bold text-white dark:text-[#0B2D6B] hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          {busy ? 'Opening Google Sign-In...' : 'Continue with Google'}
        </button>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <button type="button" onClick={() => navigate('/legal/privacy')} className="hover:underline cursor-pointer">
            Privacy Policy
          </button>
          <button type="button" onClick={() => navigate('/legal/compliance')} className="hover:underline cursor-pointer">
            Telecom Compliance
          </button>
        </div>
      </div>
    </div>
  );
};

export const LegalPage: React.FC<{
  docType: 'privacy' | 'terms' | 'acceptable-use' | 'refund' | 'cookies' | 'compliance';
}> = ({ docType }) => {
  const docs = {
    privacy: {
      title: 'Privacy Policy (GDPR & Global Data Protection)',
      sections: [
        'We isolate Personally Identifiable Information (email, phone, business address, KYC references) in access-restricted user records readable only by the account owner and authorized compliance officers.',
        'Customers can export their account profile or request data deletion directly inside Account Settings, subject to mandatory telecom retention regulations.',
      ],
    },
    terms: {
      title: 'Terms and Conditions',
      sections: [
        'Virtual phone numbers remain subject to the upstream carrier terms and local telecom authority rules in each country.',
        'Order activation occurs strictly after payment authorization and confirmed carrier allocation. Failed provisioning triggers automatic order failure/refund handling.',
      ],
    },
    'acceptable-use': {
      title: 'Acceptable Use Policy',
      sections: [
        'Prohibited activities include unsolicited bulk spam, caller ID spoofing, fraud, impersonation, harassment, unauthorized resale, and attempts to evade carrier KYC rules.',
        'Outbound SMS requires recorded recipient opt-in consent. Accounts engaging in abuse are suspended and logged in immutable audit trails.',
      ],
    },
    refund: {
      title: 'Refund Policy',
      sections: [
        'If carrier provisioning fails after payment succeeds, customers are eligible for a full refund of the unprovisioned order.',
        'Monthly subscriptions and active number rentals may be cancelled at any time to stop future renewals.',
      ],
    },
    cookies: {
      title: 'Cookie & Session Storage Policy',
      sections: [
        'Global Number Hub uses strictly necessary authentication state and user preference cookies/storage for language, currency, and color theme.',
        'Authentication tokens are held in memory rather than localStorage to protect against cross-site token exfiltration.',
      ],
    },
    compliance: {
      title: 'Telecom Compliance Information',
      sections: [
        'Virtual phone number availability, supported features (Voice, SMS, MMS), and KYC verification requirements vary by country and carrier.',
        'Call recording features require explicit legal consent configuration before activation. We do not advertise or guarantee compatibility with third-party OTP verification services.',
      ],
    },
  };

  const current = docs[docType];
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white">{current.title}</h1>
      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        {current.sections.map((s) => (
          <p key={s}>{s}</p>
        ))}
      </div>
    </div>
  );
};
