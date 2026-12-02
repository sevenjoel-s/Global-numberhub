import React, { useEffect, useState, useCallback } from 'react';
import { Search, Sparkles, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../i18n/translations';
import { CheckoutModal } from '../components/CheckoutModal';
import type { CountryMetadata, MarketplaceNumber } from '../types/hub';

export const MarketplacePage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { currency, pushToast } = useApp();
  const [countries, setCountries] = useState<CountryMetadata[]>([]);
  const [numbers, setNumbers] = useState<MarketplaceNumber[]>([]);
  const [total, setTotal] = useState(0);
  const [liveActive, setLiveActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedNumber, setSelectedNumber] = useState<MarketplaceNumber | null>(null);

  // Filters
  const initialCountry = new URLSearchParams(window.location.search).get('country') || '';
  const initialType = new URLSearchParams(window.location.search).get('type') || 'all';
  const [countryCode, setCountryCode] = useState(initialCountry);
  const [numberType, setNumberType] = useState(initialType);
  const [providerId, setProviderId] = useState('all');
  const [areaCode, setAreaCode] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [voiceOnly, setVoiceOnly] = useState(false);
  const [smsOnly, setSmsOnly] = useState(false);
  const [mmsOnly, setMmsOnly] = useState(false);
  const [sort, setSort] = useState<'most_popular' | 'lowest_price' | 'highest_price' | 'newest' | 'best_match'>('most_popular');
  const [page, setPage] = useState(1);

  // AI Smart Search
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiResults, setAiResults] = useState<MarketplaceNumber[] | null>(null);
  const [aiAlternatives, setAiAlternatives] = useState<MarketplaceNumber[]>([]);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/marketplace/countries')
      .then((r) => r.json())
      .then((d) => setCountries(d.countries || []))
      .catch(() => {});
  }, []);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (countryCode) qs.set('countryCode', countryCode);
      if (numberType && numberType !== 'all') qs.set('numberType', numberType);
      if (providerId && providerId !== 'all') qs.set('providerId', providerId);
      if (areaCode.trim()) qs.set('areaCode', areaCode.trim());
      if (cityQuery.trim()) qs.set('query', cityQuery.trim());
      if (maxPrice && Number(maxPrice) > 0) qs.set('maxMonthlyPrice', maxPrice);
      if (voiceOnly) qs.set('voice', 'true');
      if (smsOnly) qs.set('sms', 'true');
      if (mmsOnly) qs.set('mms', 'true');
      qs.set('sort', sort);
      qs.set('page', String(page));
      qs.set('pageSize', '12');

      const res = await fetch(`/api/marketplace/numbers?${qs.toString()}`);
      const data = await res.json();
      setNumbers(data.items || []);
      setTotal(data.total || 0);
      setLiveActive(Boolean(data.liveProvidersActive));
    } catch {
      pushToast({ type: 'error', title: 'Inventory lookup failed', description: 'Could not load carrier inventory.' });
    } finally {
      setLoading(false);
    }
  }, [countryCode, numberType, providerId, areaCode, cityQuery, maxPrice, voiceOnly, smsOnly, mmsOnly, sort, page, pushToast]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const handleAiSearch = async (e?: React.FormEvent, overrideQuery?: string) => {
    e?.preventDefault();
    const q = (overrideQuery ?? aiQuery).trim();
    if (q.length < 3) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/smart-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI search failed');
      setAiSummary(data.summary);
      setAiResults(data.recommendations || []);
      setAiAlternatives(data.alternatives || []);
      setSearchHistory((prev) => [q, ...prev.filter((item) => item !== q)].slice(0, 4));
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI Smart Search error',
        description: err instanceof Error ? err.message : 'Try manual filters.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const resetFilters = () => {
    setCountryCode('');
    setNumberType('all');
    setProviderId('all');
    setAreaCode('');
    setCityQuery('');
    setMaxPrice('');
    setVoiceOnly(false);
    setSmsOnly(false);
    setMmsOnly(false);
    setPage(1);
    setAiResults(null);
    setAiSummary(null);
  };

  const displayedList = aiResults !== null ? aiResults : numbers;

  return (
    <div className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8'}>
      {!embedded && (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-3xl font-extrabold text-[#0B2D6B] dark:text-white tracking-tight">
              International Virtual Number Marketplace
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {liveActive
                ? 'Displaying live carrier inventory returned by connected telecom APIs.'
                : 'Sandbox Mode active: configure carrier API credentials in server environment variables for live carrier inventory.'}
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            {total} matching numbers
          </div>
        </div>
      )}

      {/* AI Smart Number Search */}
      <div className="rounded-2xl bg-[#0B2D6B] text-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#F4B400]" />
            <h2 className="text-sm font-bold">AI Smart Number Search</h2>
          </div>
          {aiResults !== null && (
            <button
              type="button"
              onClick={() => {
                setAiResults(null);
                setAiSummary(null);
              }}
              className="text-xs font-semibold text-[#F4B400] hover:underline cursor-pointer"
            >
              Clear AI Results
            </button>
          )}
        </div>

        <form onSubmit={handleAiSearch} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder='Try: "Find an affordable US business number with voice and SMS support"'
            className="flex-1 rounded-xl bg-white/10 border border-white/20 px-4 py-2.5 text-sm text-white placeholder:text-slate-300 focus:outline-none focus:border-[#F4B400]"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="rounded-xl bg-[#F4B400] px-5 py-2.5 text-sm font-bold text-[#0B2D6B] hover:bg-[#ffc61a] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {aiLoading ? 'Searching Inventory...' : 'Search with AI'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            'Find an affordable US business number with voice and SMS support',
            'Show me London numbers under $15 per month',
            'I need a Canadian number for my customer support team',
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setAiQuery(sample);
                handleAiSearch(undefined, sample);
              }}
              className="rounded-lg bg-white/10 hover:bg-white/15 px-2.5 py-1 text-slate-200 transition-colors cursor-pointer text-left"
            >
              {sample}
            </button>
          ))}
        </div>

        {searchHistory.length > 0 && (
          <div className="text-[11px] text-slate-300">
            Recent searches: {searchHistory.join(' · ')}
          </div>
        )}

        {aiSummary && (
          <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-xs text-slate-100">
            <strong>Grounded Match:</strong> {aiSummary} (verified against actual inventory only)
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#1E90FF]" />
            Filter Carrier Inventory
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#1E90FF] hover:underline cursor-pointer"
          >
            Reset All
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            aria-label="Filter by country"
            value={countryCode}
            onChange={(e) => {
              setCountryCode(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.name} ({c.dialCode})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by number type"
            value={numberType}
            onChange={(e) => {
              setNumberType(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="all">All Number Types</option>
            <option value="local">Local</option>
            <option value="toll_free">Toll-Free</option>
            <option value="national">National</option>
            <option value="mobile">Mobile</option>
            <option value="business">Business</option>
            <option value="vanity">Vanity</option>
          </select>

          <select
            aria-label="Filter by provider"
            value={providerId}
            onChange={(e) => {
              setProviderId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="all">All Providers</option>
            <option value="twilio">Twilio</option>
            <option value="telnyx">Telnyx</option>
            <option value="vonage">Vonage</option>
            <option value="sinch">Sinch</option>
            <option value="bird">Bird</option>
            <option value="plivo">Plivo</option>
          </select>

          <input
            type="text"
            value={areaCode}
            onChange={(e) => {
              setAreaCode(e.target.value);
              setPage(1);
            }}
            placeholder="Area / prefix (e.g. 212)"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs text-slate-900 dark:text-white"
          />

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => {
                setCityQuery(e.target.value);
                setPage(1);
              }}
              placeholder="City, region, digits..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <input
            type="number"
            min="1"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Max $/month"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs text-slate-900 dark:text-white tabular-nums"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={voiceOnly} onChange={(e) => setVoiceOnly(e.target.checked)} />
              <span>Voice Supported</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={smsOnly} onChange={(e) => setSmsOnly(e.target.checked)} />
              <span>SMS Supported</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={mmsOnly} onChange={(e) => setMmsOnly(e.target.checked)} />
              <span>MMS Supported</span>
            </label>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              aria-label="Sort results"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
            >
              <option value="most_popular">Most Popular</option>
              <option value="lowest_price">Lowest Price</option>
              <option value="highest_price">Highest Price</option>
              <option value="best_match">Best Feature Match</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid / Table */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
          ))}
        </div>
      ) : displayedList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-900 dark:text-white">
            No matching numbers found in current inventory
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Try clearing one or more filters or broadening your price cap.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg bg-[#0B2D6B] px-4 py-2 text-xs font-semibold text-white"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedList.map((num) => (
            <div
              key={num.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 flex flex-col justify-between hover:border-[#1E90FF] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {num.flag} {num.countryName} · {num.city}
                    </p>
                    <h3 className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {num.friendlyName}
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-extrabold text-[#0B2D6B] dark:text-[#F4B400] font-mono tabular-nums">
                      {formatCurrency(num.monthlyPrice, currency)}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">/month</span>
                  </div>
                </div>

                <div className="mt-3 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <div>
                    Type: <strong className="capitalize">{num.numberType.replace('_', ' ')}</strong> · Setup:{' '}
                    <span className="font-mono tabular-nums">{formatCurrency(num.setupFee, currency)}</span>
                  </div>
                  <div>
                    Features:{' '}
                    {[num.voiceEnabled && 'Voice', num.smsEnabled && 'SMS', num.mmsEnabled && 'MMS']
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Provider: {num.providerName} ({num.mode}) · {num.regulatoryRequired ? 'KYC Required' : 'Instant'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedNumber(num)}
                className="mt-5 w-full rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] py-2.5 text-xs font-bold text-white dark:text-[#0B2D6B] hover:opacity-95 transition-opacity cursor-pointer"
              >
                View Details & Purchase
              </button>
            </div>
          ))}
        </div>
      )}

      {/* AI Suggested Alternatives */}
      {aiAlternatives.length > 0 && (
        <div className="space-y-3 pt-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Suggested Inventory Alternatives</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {aiAlternatives.map((alt) => (
              <button
                key={alt.id}
                type="button"
                onClick={() => setSelectedNumber(alt)}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 p-4 hover:border-[#1E90FF] cursor-pointer"
              >
                <div className="text-xs text-slate-500">{alt.flag} {alt.city}</div>
                <div className="font-mono font-bold text-sm mt-1">{alt.friendlyName}</div>
                <div className="text-xs font-semibold text-[#0B2D6B] dark:text-[#F4B400] mt-1 font-mono tabular-nums">
                  {formatCurrency(alt.monthlyPrice, currency)}/mo
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Pagination */}
      {aiResults === null && total > 12 && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 font-semibold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
            Page {page} of {Math.ceil(total / 12)}
          </span>
          <button
            type="button"
            disabled={page >= Math.ceil(total / 12)}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 font-semibold disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {selectedNumber && (
        <CheckoutModal number={selectedNumber} onClose={() => setSelectedNumber(null)} />
      )}
    </div>
  );
};
