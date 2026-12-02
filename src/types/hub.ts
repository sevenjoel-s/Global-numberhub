export type LanguageCode = 'en' | 'am' | 'ar' | 'fr' | 'es';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'ETB' | 'AED' | 'CAD' | 'JPY';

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
  numberType: 'local' | 'toll_free' | 'national' | 'mobile' | 'business' | 'vanity';
  monthlyPrice: number;
  setupFee: number;
  currency: string;
  voiceEnabled: boolean;
  smsEnabled: boolean;
  mmsEnabled: boolean;
  providerId: string;
  providerName: string;
  mode: 'live' | 'sandbox';
  available: boolean;
  regulatoryRequired: boolean;
  carrierRestrictions: string;
  cancellationPolicy: string;
  popularityScore: number;
}

export interface ProviderStatusInfo {
  id: string;
  name: string;
  configured: boolean;
  mode: 'live' | 'sandbox';
  healthStatus: 'healthy' | 'degraded' | 'offline';
  requiredEnvVars: string[];
  countriesSupported: number;
  capabilities: Array<'voice' | 'sms' | 'mms' | 'porting'>;
  lastCheckedAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  role: string;
  planId: 'free' | 'starter' | 'business' | 'professional' | 'enterprise';
  verificationStatus: 'not_submitted' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'additional_info_required';
  preferredLanguage: LanguageCode;
  preferredCurrency: CurrencyCode;
  suspended: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  companyName?: string;
  address?: string;
  country?: string;
  taxId?: string;
  twoFactorEnabled: boolean;
  updatedAt?: unknown;
}

export interface PhoneNumberRecord {
  id: string;
  ownerId: string;
  phoneNumber: string;
  countryCode: string;
  region?: string;
  city?: string;
  numberType: 'local' | 'toll_free' | 'national' | 'mobile' | 'business' | 'vanity';
  providerId: string;
  monthlyPrice: number;
  setupFee: number;
  currency: string;
  status: 'active' | 'pending' | 'suspended' | 'released';
  voiceEnabled: boolean;
  smsEnabled: boolean;
  mmsEnabled: boolean;
  callForwardingTo?: string;
  voicemailEnabled: boolean;
  voicemailGreeting?: string;
  businessHours?: string;
  ivrEnabled: boolean;
  callRecordingConsent: boolean;
  renewsAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NumberOrderRecord {
  id: string;
  ownerId: string;
  idempotencyKey: string;
  phoneNumber: string;
  countryCode: string;
  numberType: string;
  providerId: string;
  monthlyPrice: number;
  setupFee: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  currency: string;
  status: 'pending' | 'awaiting_verification' | 'payment_processing' | 'provisioning' | 'active' | 'failed' | 'cancelled' | 'refunded';
  paymentMethod: string;
  paymentReference?: string;
  providerOrderId?: string;
  createdAt?: unknown;
}

export interface InvoiceRecord {
  id: string;
  ownerId: string;
  orderId: string;
  invoiceNumber: string;
  description: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  currency: string;
  status: 'paid' | 'open' | 'refunded' | 'void';
  createdAt?: unknown;
}

export interface SubscriptionRecord {
  id: string;
  ownerId: string;
  planId: 'free' | 'starter' | 'business' | 'professional' | 'enterprise';
  status: 'active' | 'past_due' | 'cancelled';
  billingCycle: 'monthly' | 'annual';
  monthlyPrice: number;
  renewsAt: string;
  cancelAtPeriodEnd: boolean;
}

export interface SmsMessageRecord {
  id: string;
  ownerId: string;
  numberId: string;
  phoneNumber: string;
  counterparty: string;
  direction: 'inbound' | 'outbound';
  body: string;
  status: 'queued' | 'sending' | 'sent' | 'delivered' | 'failed' | 'received';
  consentRecorded: boolean;
  read: boolean;
  createdAt?: unknown;
}

export interface CallRecord {
  id: string;
  ownerId: string;
  numberId: string;
  phoneNumber: string;
  counterparty: string;
  direction: 'inbound' | 'outbound';
  status: 'completed' | 'missed' | 'voicemail' | 'busy';
  durationSec: number;
  recordingConsent: boolean;
  voicemailTranscript?: string;
  createdAt?: unknown;
}

export interface PortingRequestRecord {
  id: string;
  ownerId: string;
  existingNumber: string;
  countryCode: string;
  currentCarrier: string;
  accountLast4: string;
  authorizedName: string;
  documentRef: string;
  status: 'submitted' | 'under_review' | 'approved' | 'rejected' | 'completed';
  rejectionReason?: string;
  createdAt?: unknown;
}

export interface VerificationRequestRecord {
  id: string;
  ownerId: string;
  entityType: 'individual' | 'business';
  countryCode: string;
  legalName: string;
  registrationNumber?: string;
  documentType: string;
  documentReference: string;
  address: string;
  status: 'submitted' | 'under_review' | 'approved' | 'rejected' | 'additional_info_required';
  reviewerNotes?: string;
  createdAt?: unknown;
}

export interface ApiKeyRecord {
  id: string;
  ownerId: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  scopes: string[];
  rateLimitPerMin: number;
  revoked: boolean;
  createdAt?: unknown;
}

export interface WebhookRecord {
  id: string;
  ownerId: string;
  url: string;
  events: string[];
  signingSecretPrefix: string;
  active: boolean;
  createdAt?: unknown;
}

export interface TeamMemberRecord {
  id: string;
  ownerId: string;
  memberEmail: string;
  role: 'owner' | 'manager' | 'agent' | 'developer';
  status: 'invited' | 'active' | 'revoked';
  createdAt?: unknown;
}

export interface SupportTicketRecord {
  id: string;
  ownerId: string;
  subject: string;
  category: 'provisioning' | 'billing' | 'verification' | 'porting' | 'api' | 'general';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  createdAt?: unknown;
}

export interface NotificationRecord {
  id: string;
  ownerId: string;
  title: string;
  body: string;
  category: 'order' | 'billing' | 'security' | 'verification' | 'messaging' | 'porting';
  read: boolean;
  createdAt?: unknown;
}

export interface CouponRecord {
  id: string;
  code: string;
  discountPercent: number;
  active: boolean;
  maxUses: number;
  usedCount: number;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: unknown;
}

export interface SubscriptionPlan {
  id: 'free' | 'starter' | 'business' | 'professional' | 'enterprise';
  name: string;
  audience: string;
  monthlyPrice: number;
  annualMonthlyPrice: number;
  maxNumbers: string;
  apiRateLimit: string;
  features: string[];
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free / Sandbox',
    audience: 'For evaluating coverage & pricing',
    monthlyPrice: 0,
    annualMonthlyPrice: 0,
    maxNumbers: 'Browse only',
    apiRateLimit: '10 req/min',
    features: ['Live & sandbox catalog search', 'Country compliance matrix', 'AI Smart Number Search', 'Standard documentation access'],
  },
  {
    id: 'starter',
    name: 'Starter',
    audience: 'For solo founders & freelancers',
    monthlyPrice: 9,
    annualMonthlyPrice: 7,
    maxNumbers: 'Up to 3 active numbers',
    apiRateLimit: '30 req/min',
    features: ['Call forwarding & voicemail', 'SMS inbox & outbound (where supported)', 'Downloadable PDF invoices', 'Standard email & ticket support'],
  },
  {
    id: 'business',
    name: 'Business',
    audience: 'For growing sales & support teams',
    monthlyPrice: 29,
    annualMonthlyPrice: 24,
    maxNumbers: 'Up to 25 active numbers',
    apiRateLimit: '120 req/min',
    features: ['Team member roles (up to 10)', 'Business hours, IVR & call queues', 'Usage analytics & CSV export', 'Priority support SLA'],
  },
  {
    id: 'professional',
    name: 'Professional',
    audience: 'For software teams & SaaS platforms',
    monthlyPrice: 79,
    annualMonthlyPrice: 64,
    maxNumbers: 'Up to 100 active numbers',
    apiRateLimit: '600 req/min',
    features: ['Full REST Developer API & webhooks', 'HMAC-signed webhook delivery', 'AI usage optimization insights', 'Dedicated porting assistance'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    audience: 'For multi-country operations',
    monthlyPrice: 249,
    annualMonthlyPrice: 199,
    maxNumbers: 'Custom carrier allowances',
    apiRateLimit: 'Custom rate limits',
    features: ['Multi-carrier redundancy routing', 'Custom compliance & KYC workflows', 'Dedicated account engineer', 'Custom SLA & enterprise reporting'],
  },
];
