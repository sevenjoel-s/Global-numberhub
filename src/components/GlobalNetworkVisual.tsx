import React, { useState } from 'react';
import { PhoneCall, MessageSquare, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { formatCurrency } from '../i18n/translations';
import { useApp } from '../context/AppContext';

interface HubNode {
  code: string;
  city: string;
  country: string;
  flag: string;
  dial: string;
  x: number;
  y: number;
  priceUsd: number;
}

const HUB_NODES: HubNode[] = [
  { code: 'US', city: 'New York', country: 'United States', flag: '🇺🇸', dial: '+1', x: 185, y: 120, priceUsd: 4.5 },
  { code: 'CA', city: 'Toronto', country: 'Canada', flag: '🇨🇦', dial: '+1', x: 170, y: 98, priceUsd: 4.9 },
  { code: 'MX', city: 'Mexico City', country: 'Mexico', flag: '🇲🇽', dial: '+52', x: 145, y: 158, priceUsd: 8.0 },
  { code: 'BR', city: 'São Paulo', country: 'Brazil', flag: '🇧🇷', dial: '+55', x: 235, y: 225, priceUsd: 9.5 },
  { code: 'GB', city: 'London', country: 'United Kingdom', flag: '🇬🇧', dial: '+44', x: 325, y: 92, priceUsd: 5.5 },
  { code: 'FR', city: 'Paris', country: 'France', flag: '🇫🇷', dial: '+33', x: 334, y: 108, priceUsd: 7.0 },
  { code: 'ES', city: 'Madrid', country: 'Spain', flag: '🇪🇸', dial: '+34', x: 318, y: 122, priceUsd: 7.5 },
  { code: 'DE', city: 'Berlin', country: 'Germany', flag: '🇩🇪', dial: '+49', x: 356, y: 96, priceUsd: 7.5 },
  { code: 'IT', city: 'Milan', country: 'Italy', flag: '🇮🇹', dial: '+39', x: 352, y: 114, priceUsd: 7.9 },
  { code: 'ZA', city: 'Johannesburg', country: 'South Africa', flag: '🇿🇦', dial: '+27', x: 382, y: 238, priceUsd: 9.0 },
  { code: 'AE', city: 'Dubai', country: 'UAE', flag: '🇦🇪', dial: '+971', x: 432, y: 150, priceUsd: 24.0 },
  { code: 'IN', city: 'Bengaluru', country: 'India', flag: '🇮🇳', dial: '+91', x: 476, y: 162, priceUsd: 16.0 },
  { code: 'SG', city: 'Singapore', country: 'Singapore', flag: '🇸🇬', dial: '+65', x: 518, y: 186, priceUsd: 11.0 },
  { code: 'JP', city: 'Tokyo', country: 'Japan', flag: '🇯🇵', dial: '+81', x: 568, y: 120, priceUsd: 14.0 },
  { code: 'AU', city: 'Sydney', country: 'Australia', flag: '🇦🇺', dial: '+61', x: 582, y: 245, priceUsd: 8.5 },
];

export const GlobalNetworkVisual: React.FC<{ onSelectCountry?: (code: string) => void }> = ({
  onSelectCountry,
}) => {
  const { currency, navigate } = useApp();
  const [selected, setSelected] = useState<HubNode>(HUB_NODES[0]);

  return (
    <div className="rounded-2xl bg-[#092456] border border-[#1E90FF]/30 p-5 sm:p-6 text-white shadow-2xl">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <p className="text-xs font-medium text-[#1E90FF]">Interactive Carrier Coverage</p>
          <p className="text-sm font-bold text-white mt-0.5">
            {selected.flag} {selected.city}, {selected.country} ({selected.dial})
          </p>
        </div>
        <button
          type="button"
          onClick={() => (onSelectCountry ? onSelectCountry(selected.code) : navigate(`/marketplace?country=${selected.code}`))}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4B400] px-3 py-1.5 text-xs font-bold text-[#0B2D6B] hover:bg-[#ffc61a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          View {selected.code} Numbers
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* SVG World Communication Network */}
      <div className="relative mt-4 rounded-xl bg-[#071B42] border border-white/10 overflow-hidden">
        <svg viewBox="0 0 660 300" className="w-full h-auto block" role="img" aria-label="Interactive Global Number Hub coverage map">
          {/* Subtle latitude / longitude grid */}
          <g stroke="#1E90FF" strokeOpacity="0.14" strokeWidth="1">
            {[60, 120, 180, 240].map((y) => (
              <line key={y} x1="0" y1={y} x2="660" y2={y} />
            ))}
            {[110, 220, 330, 440, 550].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="300" />
            ))}
          </g>

          {/* Stylized continental silhouettes */}
          <g fill="#163F8A" fillOpacity="0.65" stroke="#1E90FF" strokeOpacity="0.28" strokeWidth="1">
            {/* North America */}
            <path d="M90,68 L225,62 L242,102 L202,138 L165,172 L132,168 L112,132 L78,100 Z" />
            {/* South America */}
            <path d="M188,180 L254,195 L268,240 L226,282 L196,262 L182,216 Z" />
            {/* Europe */}
            <path d="M306,68 L392,62 L404,115 L358,128 L314,126 L304,98 Z" />
            {/* Africa */}
            <path d="M315,138 L402,140 L422,188 L386,258 L352,248 L330,192 Z" />
            {/* Asia */}
            <path d="M402,68 L565,74 L592,135 L546,184 L486,190 L446,162 L416,125 Z" />
            {/* Australia */}
            <path d="M536,214 L608,218 L616,264 L558,270 L530,244 Z" />
          </g>

          {/* Gold orbital carrier links radiating from selected hub */}
          <g stroke="#F4B400" strokeOpacity="0.48" strokeWidth="1.25" fill="none">
            {HUB_NODES.filter((n) => n.code !== selected.code).map((node) => {
              const mx = (selected.x + node.x) / 2;
              const my = Math.min(selected.y, node.y) - 24;
              return <path key={node.code} d={`M${selected.x},${selected.y} Q${mx},${my} ${node.x},${node.y}`} />;
            })}
          </g>

          {/* Clickable Country Nodes */}
          {HUB_NODES.map((node) => {
            const isSelected = node.code === selected.code;
            return (
              <g
                key={node.code}
                className="cursor-pointer"
                onClick={() => setSelected(node)}
                role="button"
                tabIndex={0}
                aria-label={`Select ${node.country}`}
              >
                {isSelected && (
                  <circle cx={node.x} cy={node.y} r="13" fill="#F4B400" fillOpacity="0.24" />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 6 : 4.2}
                  fill={isSelected ? '#F4B400' : '#1E90FF'}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <text
                  x={node.x}
                  y={node.y - 10}
                  textAnchor="middle"
                  className="text-[9px] font-semibold fill-white/85 select-none"
                >
                  {node.code}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Hub Details Strip */}
      <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
        <div className="rounded-lg bg-white/5 border border-white/10 p-3">
          <span className="text-slate-300 block">Starting Rate</span>
          <span className="mt-1 text-sm font-bold text-[#F4B400] tabular-nums block">
            {formatCurrency(selected.priceUsd, currency)}/mo
          </span>
        </div>
        <div className="rounded-lg bg-white/5 border border-white/10 p-3">
          <span className="text-slate-300 flex items-center gap-1">
            <PhoneCall className="w-3.5 h-3.5 text-[#1E90FF]" /> Voice & SMS
          </span>
          <span className="mt-1 text-sm font-semibold text-white block">Carrier Verified</span>
        </div>
        <div className="rounded-lg bg-white/5 border border-white/10 p-3">
          <span className="text-slate-300 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F4B400]" /> Provisioning
          </span>
          <span className="mt-1 text-sm font-semibold text-white block">
            {['US', 'CA'].includes(selected.code) ? 'Instant' : 'KYC Gated'}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-[#1E90FF]" />
          Click any country node to inspect rates and carrier readiness.
        </span>
        <span className="font-mono tabular-nums text-white/80">15 Primary Hubs</span>
      </div>
    </div>
  );
};
