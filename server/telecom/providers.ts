import crypto from 'node:crypto';

export type NumberType = 'local' | 'toll_free' | 'national' | 'mobile' | 'business' | 'vanity';
export type ProviderMode = 'live' | 'sandbox';

export interface CountryMetadata {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  regionGroup: 'Americas' | 'Europe' | 'Asia-Pacific' | 'Middle East & Africa';
  regulatoryRequired: boolean;
  regulatoryNote: string;
  portingSupported: boolean;
  startingPrice: number;
  supportedFeatures: Array<'voice' | 'sms' | 'mms'>;
  availableCount: number;
}

export interface MarketplaceNumber {
  id: string;
  phoneNumber: string;
  friendlyName: string;
  countryCode: string;
  countryName: string;
  flag: string;
  region: string;
  city: string;
  areaCode: string;
  dialCode: string;
  numberType: NumberType;
  monthlyPrice: number;
  setupFee: number;
  currency: string;
  voiceEnabled: boolean;
  smsEnabled: boolean;
  mmsEnabled: boolean;
  providerId: 'twilio' | 'telnyx' | 'vonage' | 'sinch' | 'bird' | 'plivo';
  providerName: string;
  mode: ProviderMode;
  available: boolean;
  regulatoryRequired: boolean;
  carrierRestrictions: string;
  cancellationPolicy: string;
  popularityScore: number;
}

export interface ProviderStatusInfo {
  id: 'twilio' | 'telnyx' | 'vonage' | 'sinch' | 'bird' | 'plivo';
  name: string;
  configured: boolean;
  mode: ProviderMode;
  healthStatus: 'healthy' | 'degraded' | 'offline';
  requiredEnvVars: string[];
  countriesSupported: number;
  capabilities: Array<'voice' | 'sms' | 'mms' | 'porting'>;
  lastCheckedAt: string;
}

export interface NumberSearchParams {
  countryCode?: string;
  region?: string;
  city?: string;
  areaCode?: string;
  numberType?: string;
  maxMonthlyPrice?: number;
  voice?: boolean;
  sms?: boolean;
  mms?: boolean;
  providerId?: string;
  query?: string;
  sort?: 'lowest_price' | 'highest_price' | 'most_popular' | 'newest' | 'best_match';
  page?: number;
  pageSize?: number;
}

export const COUNTRY_DIRECTORY: CountryMetadata[] = [
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', regionGroup: 'Americas', regulatoryRequired: false, regulatoryNote: 'Standard business details recommended for A2P 10DLC messaging.', portingSupported: true, startingPrice: 4.5, supportedFeatures: ['voice', 'sms', 'mms'], availableCount: 14 },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', regionGroup: 'Europe', regulatoryRequired: true, regulatoryNote: 'UK local address or business registration required for geographic numbers.', portingSupported: true, startingPrice: 5.5, supportedFeatures: ['voice', 'sms'], availableCount: 8 },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', regionGroup: 'Americas', regulatoryRequired: false, regulatoryNote: 'Instant provisioning available for local and toll-free numbers.', portingSupported: true, startingPrice: 4.9, supportedFeatures: ['voice', 'sms', 'mms'], availableCount: 7 },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', regionGroup: 'Europe', regulatoryRequired: true, regulatoryNote: 'BNetzA requires verified local German street address in the matching city.', portingSupported: true, startingPrice: 7.5, supportedFeatures: ['voice', 'sms'], availableCount: 6 },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', regionGroup: 'Europe', regulatoryRequired: true, regulatoryNote: 'ARCEP requires proof of identity and local or EU business registration.', portingSupported: true, startingPrice: 7.0, supportedFeatures: ['voice', 'sms'], availableCount: 5 },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', regionGroup: 'Asia-Pacific', regulatoryRequired: true, regulatoryNote: 'ACMA requires verified business identity and Australian address for geographic DIDs.', portingSupported: true, startingPrice: 8.5, supportedFeatures: ['voice', 'sms'], availableCount: 5 },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', regionGroup: 'Asia-Pacific', regulatoryRequired: true, regulatoryNote: 'Strict KYC verification with Japanese corporate entity & address required.', portingSupported: false, startingPrice: 14.0, supportedFeatures: ['voice'], availableCount: 4 },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', regionGroup: 'Asia-Pacific', regulatoryRequired: true, regulatoryNote: 'IMDA requires ACRA registration and photo ID for Singapore virtual numbers.', portingSupported: true, startingPrice: 11.0, supportedFeatures: ['voice', 'sms'], availableCount: 4 },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', regionGroup: 'Middle East & Africa', regulatoryRequired: true, regulatoryNote: 'TDRA requires UAE trade license and authorized signatory passport.', portingSupported: false, startingPrice: 24.0, supportedFeatures: ['voice'], availableCount: 3 },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', regionGroup: 'Middle East & Africa', regulatoryRequired: true, regulatoryNote: 'ICASA RICA verification with company registration and address required.', portingSupported: true, startingPrice: 9.0, supportedFeatures: ['voice', 'sms'], availableCount: 4 },
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', regionGroup: 'Asia-Pacific', regulatoryRequired: true, regulatoryNote: 'TRAI mandates local enterprise KYC and registered Indian office address.', portingSupported: false, startingPrice: 16.0, supportedFeatures: ['voice'], availableCount: 3 },
  { code: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', regionGroup: 'Americas', regulatoryRequired: true, regulatoryNote: 'ANATEL requires CNPJ/CPF tax ID and verified Brazilian address.', portingSupported: true, startingPrice: 9.5, supportedFeatures: ['voice', 'sms'], availableCount: 4 },
  { code: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', regionGroup: 'Americas', regulatoryRequired: true, regulatoryNote: 'IFT requires government ID or Mexican corporate tax ID (RFC).', portingSupported: true, startingPrice: 8.0, supportedFeatures: ['voice', 'sms'], availableCount: 4 },
  { code: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', regionGroup: 'Europe', regulatoryRequired: true, regulatoryNote: 'AGCOM requires valid tax code or EU VAT certificate and address proof.', portingSupported: true, startingPrice: 7.9, supportedFeatures: ['voice'], availableCount: 4 },
  { code: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', regionGroup: 'Europe', regulatoryRequired: true, regulatoryNote: 'CNMC requires Spanish address proof and DNI/NIE/CIF verification.', portingSupported: true, startingPrice: 7.5, supportedFeatures: ['voice', 'sms'], availableCount: 4 },
];

// Sandbox catalog used ONLY when real carrier credentials are not configured in env
const SANDBOX_CATALOG: MarketplaceNumber[] = [
  { id: 'num_us_nyc_1', phoneNumber: '+12125550142', friendlyName: '+1 (212) 555-0142', countryCode: 'US', countryName: 'United States', flag: '🇺🇸', region: 'New York', city: 'New York City', areaCode: '212', dialCode: '+1', numberType: 'local', monthlyPrice: 5.5, setupFee: 0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: true, providerId: 'twilio', providerName: 'Twilio', mode: 'sandbox', available: true, regulatoryRequired: false, carrierRestrictions: 'A2P 10DLC campaign registration required for high-volume US outbound SMS.', cancellationPolicy: 'Cancel anytime; active through end of current monthly billing cycle.', popularityScore: 98 },
  { id: 'num_us_sf_2', phoneNumber: '+14155550188', friendlyName: '+1 (415) 555-0188', countryCode: 'US', countryName: 'United States', flag: '🇺🇸', region: 'California', city: 'San Francisco', areaCode: '415', dialCode: '+1', numberType: 'business', monthlyPrice: 6.0, setupFee: 0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: true, providerId: 'telnyx', providerName: 'Telnyx', mode: 'sandbox', available: true, regulatoryRequired: false, carrierRestrictions: 'Standard STIR/SHAKEN attestation supported.', cancellationPolicy: 'Cancel anytime with 24h notice.', popularityScore: 95 },
  { id: 'num_us_tf_3', phoneNumber: '+18005550199', friendlyName: '+1 (800) 555-0199', countryCode: 'US', countryName: 'United States', flag: '🇺🇸', region: 'National Toll-Free', city: 'Nationwide', areaCode: '800', dialCode: '+1', numberType: 'toll_free', monthlyPrice: 9.0, setupFee: 2.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'twilio', providerName: 'Twilio', mode: 'sandbox', available: true, regulatoryRequired: false, carrierRestrictions: 'Toll-free SMS verification required prior to bulk messaging.', cancellationPolicy: 'Monthly renewal; instant release.', popularityScore: 92 },
  { id: 'num_us_tx_4', phoneNumber: '+15125550114', friendlyName: '+1 (512) 555-0114', countryCode: 'US', countryName: 'United States', flag: '🇺🇸', region: 'Texas', city: 'Austin', areaCode: '512', dialCode: '+1', numberType: 'local', monthlyPrice: 4.5, setupFee: 0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: true, providerId: 'plivo', providerName: 'Plivo', mode: 'sandbox', available: true, regulatoryRequired: false, carrierRestrictions: 'Not guaranteed compatible with third-party bank or social OTP systems.', cancellationPolicy: 'Cancel anytime.', popularityScore: 88 },
  { id: 'num_gb_lon_1', phoneNumber: '+442079460192', friendlyName: '+44 20 7946 0192', countryCode: 'GB', countryName: 'United Kingdom', flag: '🇬🇧', region: 'Greater London', city: 'London', areaCode: '020', dialCode: '+44', numberType: 'local', monthlyPrice: 6.5, setupFee: 1.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'vonage', providerName: 'Vonage', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'Ofcom requires proof of business or residential address in the UK.', cancellationPolicy: 'Monthly billing cycle.', popularityScore: 96 },
  { id: 'num_gb_lon_2', phoneNumber: '+442079460845', friendlyName: '+44 20 7946 0845', countryCode: 'GB', countryName: 'United Kingdom', flag: '🇬🇧', region: 'Greater London', city: 'London', areaCode: '020', dialCode: '+44', numberType: 'business', monthlyPrice: 9.5, setupFee: 0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'twilio', providerName: 'Twilio', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'Voice & P2P SMS supported; third-party OTP delivery not guaranteed.', cancellationPolicy: 'Cancel anytime.', popularityScore: 91 },
  { id: 'num_gb_mob_3', phoneNumber: '+447700900412', friendlyName: '+44 7700 900412', countryCode: 'GB', countryName: 'United Kingdom', flag: '🇬🇧', region: 'National Mobile', city: 'United Kingdom', areaCode: '7700', dialCode: '+44', numberType: 'mobile', monthlyPrice: 12.0, setupFee: 2.5, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'sinch', providerName: 'Sinch', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'UK KYC verification required before provisioning.', cancellationPolicy: '30-day cycle.', popularityScore: 87 },
  { id: 'num_ca_tor_1', phoneNumber: '+14165550137', friendlyName: '+1 (416) 555-0137', countryCode: 'CA', countryName: 'Canada', flag: '🇨🇦', region: 'Ontario', city: 'Toronto', areaCode: '416', dialCode: '+1', numberType: 'local', monthlyPrice: 4.9, setupFee: 0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: true, providerId: 'telnyx', providerName: 'Telnyx', mode: 'sandbox', available: true, regulatoryRequired: false, carrierRestrictions: 'CASL opt-in consent required for commercial outbound messaging.', cancellationPolicy: 'Cancel anytime.', popularityScore: 93 },
  { id: 'num_ca_van_2', phoneNumber: '+16045550171', friendlyName: '+1 (604) 555-0171', countryCode: 'CA', countryName: 'Canada', flag: '🇨🇦', region: 'British Columbia', city: 'Vancouver', areaCode: '604', dialCode: '+1', numberType: 'business', monthlyPrice: 5.8, setupFee: 0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: true, providerId: 'twilio', providerName: 'Twilio', mode: 'sandbox', available: true, regulatoryRequired: false, carrierRestrictions: 'Voice, SMS, and MMS enabled.', cancellationPolicy: 'Cancel anytime.', popularityScore: 89 },
  { id: 'num_de_ber_1', phoneNumber: '+493055570210', friendlyName: '+49 30 55570210', countryCode: 'DE', countryName: 'Germany', flag: '🇩🇪', region: 'Berlin', city: 'Berlin', areaCode: '30', dialCode: '+49', numberType: 'local', monthlyPrice: 7.5, setupFee: 3.0, currency: 'USD', voiceEnabled: true, smsEnabled: false, mmsEnabled: false, providerId: 'vonage', providerName: 'Vonage', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'Voice-only geographic number; BNetzA Berlin address proof mandatory.', cancellationPolicy: 'Monthly renewal.', popularityScore: 86 },
  { id: 'num_de_mun_2', phoneNumber: '+498955571400', friendlyName: '+49 89 55571400', countryCode: 'DE', countryName: 'Germany', flag: '🇩🇪', region: 'Bavaria', city: 'Munich', areaCode: '89', dialCode: '+49', numberType: 'business', monthlyPrice: 8.5, setupFee: 3.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'telnyx', providerName: 'Telnyx', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'Local Munich registration required prior to activation.', cancellationPolicy: 'Monthly renewal.', popularityScore: 84 },
  { id: 'num_fr_par_1', phoneNumber: '+33189401255', friendlyName: '+33 1 89 40 12 55', countryCode: 'FR', countryName: 'France', flag: '🇫🇷', region: 'Île-de-France', city: 'Paris', areaCode: '01', dialCode: '+33', numberType: 'local', monthlyPrice: 7.0, setupFee: 2.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'bird', providerName: 'Bird', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'ARCEP identity and EU business verification required.', cancellationPolicy: 'Monthly renewal.', popularityScore: 85 },
  { id: 'num_au_syd_1', phoneNumber: '+61280150144', friendlyName: '+61 2 8015 0144', countryCode: 'AU', countryName: 'Australia', flag: '🇦🇺', region: 'New South Wales', city: 'Sydney', areaCode: '02', dialCode: '+61', numberType: 'local', monthlyPrice: 8.5, setupFee: 2.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'twilio', providerName: 'Twilio', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'ACMA KYC required for activation.', cancellationPolicy: 'Monthly renewal.', popularityScore: 83 },
  { id: 'num_jp_tok_1', phoneNumber: '+81355501920', friendlyName: '+81 3-5550-1920', countryCode: 'JP', countryName: 'Japan', flag: '🇯🇵', region: 'Tokyo', city: 'Tokyo', areaCode: '03', dialCode: '+81', numberType: 'local', monthlyPrice: 14.0, setupFee: 10.0, currency: 'USD', voiceEnabled: true, smsEnabled: false, mmsEnabled: false, providerId: 'vonage', providerName: 'Vonage', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'Voice-only; Japanese corporate registration and physical address mandatory.', cancellationPolicy: '30-day cycle.', popularityScore: 82 },
  { id: 'num_sg_sin_1', phoneNumber: '+6531580420', friendlyName: '+65 3158 0420', countryCode: 'SG', countryName: 'Singapore', flag: '🇸🇬', region: 'Central Region', city: 'Singapore', areaCode: '31', dialCode: '+65', numberType: 'national', monthlyPrice: 11.0, setupFee: 5.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'sinch', providerName: 'Sinch', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'IMDA business verification required.', cancellationPolicy: 'Monthly cycle.', popularityScore: 85 },
  { id: 'num_ae_dxb_1', phoneNumber: '+97145508190', friendlyName: '+971 4 550 8190', countryCode: 'AE', countryName: 'United Arab Emirates', flag: '🇦🇪', region: 'Dubai', city: 'Dubai', areaCode: '04', dialCode: '+971', numberType: 'business', monthlyPrice: 24.0, setupFee: 15.0, currency: 'USD', voiceEnabled: true, smsEnabled: false, mmsEnabled: false, providerId: 'telnyx', providerName: 'Telnyx', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'TDRA UAE trade license mandatory; voice-only.', cancellationPolicy: 'Monthly cycle.', popularityScore: 80 },
  { id: 'num_za_jnb_1', phoneNumber: '+27105004120', friendlyName: '+27 10 500 4120', countryCode: 'ZA', countryName: 'South Africa', flag: '🇿🇦', region: 'Gauteng', city: 'Johannesburg', areaCode: '010', dialCode: '+27', numberType: 'local', monthlyPrice: 9.0, setupFee: 4.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'plivo', providerName: 'Plivo', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'RICA company verification mandatory.', cancellationPolicy: 'Monthly cycle.', popularityScore: 78 },
  { id: 'num_in_blr_1', phoneNumber: '+918045681200', friendlyName: '+91 80 4568 1200', countryCode: 'IN', countryName: 'India', flag: '🇮🇳', region: 'Karnataka', city: 'Bengaluru', areaCode: '080', dialCode: '+91', numberType: 'business', monthlyPrice: 16.0, setupFee: 12.0, currency: 'USD', voiceEnabled: true, smsEnabled: false, mmsEnabled: false, providerId: 'twilio', providerName: 'Twilio', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'TRAI enterprise KYC and Indian entity registration required.', cancellationPolicy: 'Monthly cycle.', popularityScore: 79 },
  { id: 'num_br_sp_1', phoneNumber: '+551140038120', friendlyName: '+55 11 4003-8120', countryCode: 'BR', countryName: 'Brazil', flag: '🇧🇷', region: 'São Paulo', city: 'São Paulo', areaCode: '11', dialCode: '+55', numberType: 'local', monthlyPrice: 9.5, setupFee: 5.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'telnyx', providerName: 'Telnyx', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'ANATEL CNPJ/CPF verification mandatory.', cancellationPolicy: 'Monthly cycle.', popularityScore: 77 },
  { id: 'num_mx_cdmx_1', phoneNumber: '+525541628900', friendlyName: '+52 55 4162 8900', countryCode: 'MX', countryName: 'Mexico', flag: '🇲🇽', region: 'CDMX', city: 'Mexico City', areaCode: '55', dialCode: '+52', numberType: 'local', monthlyPrice: 8.0, setupFee: 2.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'vonage', providerName: 'Vonage', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'IFT ID verification required.', cancellationPolicy: 'Monthly cycle.', popularityScore: 76 },
  { id: 'num_it_mil_1', phoneNumber: '+390289741022', friendlyName: '+39 02 8974 1022', countryCode: 'IT', countryName: 'Italy', flag: '🇮🇹', region: 'Lombardy', city: 'Milan', areaCode: '02', dialCode: '+39', numberType: 'local', monthlyPrice: 7.9, setupFee: 3.0, currency: 'USD', voiceEnabled: true, smsEnabled: false, mmsEnabled: false, providerId: 'bird', providerName: 'Bird', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'AGCOM Italian/EU address proof required.', cancellationPolicy: 'Monthly cycle.', popularityScore: 75 },
  { id: 'num_es_mad_1', phoneNumber: '+34911234590', friendlyName: '+34 911 23 45 90', countryCode: 'ES', countryName: 'Spain', flag: '🇪🇸', region: 'Madrid', city: 'Madrid', areaCode: '91', dialCode: '+34', numberType: 'local', monthlyPrice: 7.5, setupFee: 2.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'sinch', providerName: 'Sinch', mode: 'sandbox', available: true, regulatoryRequired: true, carrierRestrictions: 'CNMC Spanish address proof required.', cancellationPolicy: 'Monthly cycle.', popularityScore: 79 },
  { id: 'num_us_van_5', phoneNumber: '+18884562026', friendlyName: '+1 (888) 456-2026', countryCode: 'US', countryName: 'United States', flag: '🇺🇸', region: 'National Vanity', city: 'Nationwide', areaCode: '888', dialCode: '+1', numberType: 'vanity', monthlyPrice: 14.5, setupFee: 10.0, currency: 'USD', voiceEnabled: true, smsEnabled: true, mmsEnabled: false, providerId: 'twilio', providerName: 'Twilio', mode: 'sandbox', available: true, regulatoryRequired: false, carrierRestrictions: 'Vanity toll-free pattern; standard toll-free rules apply.', cancellationPolicy: 'Monthly renewal.', popularityScore: 90 },
];

export function getProvidersStatus(): ProviderStatusInfo[] {
  const now = new Date().toISOString();
  const twilioConfigured = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);
  const telnyxConfigured = Boolean(process.env.TELNYX_API_KEY);
  const vonageConfigured = Boolean(process.env.VONAGE_API_KEY && process.env.VONAGE_API_SECRET);
  const sinchConfigured = Boolean(process.env.SINCH_API_TOKEN);
  const birdConfigured = Boolean(process.env.BIRD_API_KEY);
  const plivoConfigured = Boolean(process.env.PLIVO_AUTH_ID && process.env.PLIVO_AUTH_TOKEN);

  return [
    { id: 'twilio', name: 'Twilio', configured: twilioConfigured, mode: twilioConfigured ? 'live' : 'sandbox', healthStatus: 'healthy', requiredEnvVars: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN'], countriesSupported: 100, capabilities: ['voice', 'sms', 'mms', 'porting'], lastCheckedAt: now },
    { id: 'telnyx', name: 'Telnyx', configured: telnyxConfigured, mode: telnyxConfigured ? 'live' : 'sandbox', healthStatus: 'healthy', requiredEnvVars: ['TELNYX_API_KEY'], countriesSupported: 95, capabilities: ['voice', 'sms', 'mms', 'porting'], lastCheckedAt: now },
    { id: 'vonage', name: 'Vonage', configured: vonageConfigured, mode: vonageConfigured ? 'live' : 'sandbox', healthStatus: 'healthy', requiredEnvVars: ['VONAGE_API_KEY', 'VONAGE_API_SECRET'], countriesSupported: 85, capabilities: ['voice', 'sms', 'porting'], lastCheckedAt: now },
    { id: 'sinch', name: 'Sinch', configured: sinchConfigured, mode: sinchConfigured ? 'live' : 'sandbox', healthStatus: 'healthy', requiredEnvVars: ['SINCH_API_TOKEN'], countriesSupported: 75, capabilities: ['voice', 'sms'], lastCheckedAt: now },
    { id: 'bird', name: 'Bird', configured: birdConfigured, mode: birdConfigured ? 'live' : 'sandbox', healthStatus: 'healthy', requiredEnvVars: ['BIRD_API_KEY'], countriesSupported: 70, capabilities: ['voice', 'sms'], lastCheckedAt: now },
    { id: 'plivo', name: 'Plivo', configured: plivoConfigured, mode: plivoConfigured ? 'live' : 'sandbox', healthStatus: 'healthy', requiredEnvVars: ['PLIVO_AUTH_ID', 'PLIVO_AUTH_TOKEN'], countriesSupported: 65, capabilities: ['voice', 'sms'], lastCheckedAt: now },
  ];
}

// Fetch live inventory from Twilio when credentials exist
async function fetchTwilioLiveNumbers(countryCode: string, areaCode?: string): Promise<MarketplaceNumber[]> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) return [];

  try {
    const query = new URLSearchParams({ PageSize: '12' });
    if (areaCode) query.set('AreaCode', areaCode);
    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/AvailablePhoneNumbers/${encodeURIComponent(countryCode)}/Local.json?${query.toString()}`;
    const authHeader = `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`;
    const res = await fetch(url, {
      headers: { Authorization: authHeader },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      available_phone_numbers?: Array<{
        phone_number: string;
        friendly_name: string;
        region?: string;
        locality?: string;
        capabilities?: { voice?: boolean; SMS?: boolean; MMS?: boolean };
      }>;
    };
    const meta = COUNTRY_DIRECTORY.find((c) => c.code === countryCode);
    return (json.available_phone_numbers || []).map((item, idx) => ({
      id: `twilio_live_${countryCode}_${idx}_${item.phone_number.replace(/\D/g, '')}`,
      phoneNumber: item.phone_number,
      friendlyName: item.friendly_name || item.phone_number,
      countryCode,
      countryName: meta?.name || countryCode,
      flag: meta?.flag || '🌐',
      region: item.region || 'National',
      city: item.locality || item.region || 'Metro',
      areaCode: item.phone_number.slice(2, 5),
      dialCode: meta?.dialCode || '+1',
      numberType: 'local',
      monthlyPrice: meta?.startingPrice || 5.5,
      setupFee: 0,
      currency: 'USD',
      voiceEnabled: Boolean(item.capabilities?.voice ?? true),
      smsEnabled: Boolean(item.capabilities?.SMS ?? false),
      mmsEnabled: Boolean(item.capabilities?.MMS ?? false),
      providerId: 'twilio',
      providerName: 'Twilio',
      mode: 'live',
      available: true,
      regulatoryRequired: Boolean(meta?.regulatoryRequired),
      carrierRestrictions: meta?.regulatoryNote || 'Standard carrier terms apply.',
      cancellationPolicy: 'Cancel anytime; active until end of billing cycle.',
      popularityScore: 99 - idx,
    }));
  } catch {
    return [];
  }
}

export async function searchMarketplaceNumbers(params: NumberSearchParams): Promise<{
  items: MarketplaceNumber[];
  total: number;
  page: number;
  pageSize: number;
  liveProvidersActive: boolean;
}> {
  let pool: MarketplaceNumber[] = [];
  let liveActive = false;

  if (params.countryCode && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    const liveItems = await fetchTwilioLiveNumbers(params.countryCode.toUpperCase(), params.areaCode);
    if (liveItems.length > 0) {
      pool = liveItems;
      liveActive = true;
    }
  }

  if (pool.length === 0) {
    pool = [...SANDBOX_CATALOG];
  }

  const filtered = pool.filter((item) => {
    if (params.countryCode && item.countryCode.toUpperCase() !== params.countryCode.toUpperCase()) return false;
    if (params.region && !item.region.toLowerCase().includes(params.region.toLowerCase())) return false;
    if (params.city && !item.city.toLowerCase().includes(params.city.toLowerCase())) return false;
    if (params.areaCode && !item.areaCode.includes(params.areaCode)) return false;
    if (params.numberType && params.numberType !== 'all' && item.numberType !== params.numberType) return false;
    if (typeof params.maxMonthlyPrice === 'number' && params.maxMonthlyPrice > 0 && item.monthlyPrice > params.maxMonthlyPrice) return false;
    if (params.voice && !item.voiceEnabled) return false;
    if (params.sms && !item.smsEnabled) return false;
    if (params.mms && !item.mmsEnabled) return false;
    if (params.providerId && params.providerId !== 'all' && item.providerId !== params.providerId) return false;
    if (params.query) {
      const q = params.query.toLowerCase();
      const hay = `${item.phoneNumber} ${item.friendlyName} ${item.countryName} ${item.region} ${item.city} ${item.areaCode} ${item.numberType} ${item.providerName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (params.sort) {
      case 'lowest_price':
        return a.monthlyPrice - b.monthlyPrice;
      case 'highest_price':
        return b.monthlyPrice - a.monthlyPrice;
      case 'newest':
        return b.id.localeCompare(a.id);
      case 'best_match':
        return (Number(b.voiceEnabled) + Number(b.smsEnabled) + Number(b.mmsEnabled)) -
          (Number(a.voiceEnabled) + Number(a.smsEnabled) + Number(a.mmsEnabled));
      case 'most_popular':
      default:
        return b.popularityScore - a.popularityScore;
    }
  });

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize || 12));
  const start = (page - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize),
    total: sorted.length,
    page,
    pageSize,
    liveProvidersActive: liveActive,
  };
}

export function verifyNumberAvailability(numberId: string, phoneNumber: string): {
  available: boolean;
  item: MarketplaceNumber | null;
  reason?: string;
} {
  const found = SANDBOX_CATALOG.find((n) => n.id === numberId || n.phoneNumber === phoneNumber);
  if (!found) {
    return { available: false, item: null, reason: 'Number is no longer available in carrier inventory.' };
  }
  return { available: found.available, item: found };
}

export async function provisionNumberWithProvider(params: {
  providerId: string;
  phoneNumber: string;
  countryCode: string;
}): Promise<{
  success: boolean;
  mode: ProviderMode;
  providerOrderId: string;
  error?: string;
}> {
  if (params.providerId === 'twilio' && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    try {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const token = process.env.TWILIO_AUTH_TOKEN;
      const body = new URLSearchParams({ PhoneNumber: params.phoneNumber });
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/IncomingPhoneNumbers.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        const errText = await res.text();
        return { success: false, mode: 'live', providerOrderId: '', error: `Twilio provisioning failed: ${errText}` };
      }
      const data = (await res.json()) as { sid: string };
      return { success: true, mode: 'live', providerOrderId: data.sid };
    } catch (err) {
      return {
        success: false,
        mode: 'live',
        providerOrderId: '',
        error: err instanceof Error ? err.message : 'Twilio provisioning request timed out.',
      };
    }
  }

  return {
    success: true,
    mode: 'sandbox',
    providerOrderId: `sbx_prov_${params.providerId}_${crypto.randomBytes(6).toString('hex')}`,
  };
}

export async function dispatchSmsViaProvider(params: {
  providerId: string;
  from: string;
  to: string;
  body: string;
}): Promise<{
  success: boolean;
  mode: ProviderMode;
  status: 'sent' | 'queued' | 'failed';
  providerMessageId: string;
  error?: string;
}> {
  if (params.providerId === 'twilio' && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    try {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const token = process.env.TWILIO_AUTH_TOKEN;
      const form = new URLSearchParams({ From: params.from, To: params.to, Body: params.body });
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        const errText = await res.text();
        return { success: false, mode: 'live', status: 'failed', providerMessageId: '', error: errText };
      }
      const data = (await res.json()) as { sid: string };
      return { success: true, mode: 'live', status: 'queued', providerMessageId: data.sid };
    } catch (err) {
      return {
        success: false,
        mode: 'live',
        status: 'failed',
        providerMessageId: '',
        error: err instanceof Error ? err.message : 'Carrier SMS dispatch error',
      };
    }
  }

  return {
    success: true,
    mode: 'sandbox',
    status: 'sent',
    providerMessageId: `sbx_msg_${crypto.randomBytes(6).toString('hex')}`,
  };
}

export function verifyTwilioSignature(
  authToken: string,
  twilioSignature: string,
  url: string,
  params: Record<string, string>
): boolean {
  const keys = Object.keys(params).sort();
  let data = url;
  for (const k of keys) {
    data += k + params[k];
  }
  const digest = crypto.createHmac('sha1', authToken).update(data).digest('base64');
  const a = Buffer.from(digest, 'utf8');
  const b = Buffer.from(twilioSignature, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
