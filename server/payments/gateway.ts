import crypto from 'node:crypto';
import { verifyHmacSignature } from '../crypto.ts';

export type PaymentGatewayId = 'stripe' | 'paypal' | 'apple_pay' | 'google_pay' | 'sandbox';

export interface PaymentGatewayStatus {
  id: PaymentGatewayId;
  name: string;
  configured: boolean;
  mode: 'live' | 'sandbox';
  supportedRegions: string[];
}

export interface PaymentIntentResult {
  paymentReference: string;
  gateway: PaymentGatewayId;
  mode: 'live' | 'sandbox';
  status: 'succeeded' | 'requires_action' | 'failed';
  clientSecret?: string;
  error?: string;
}

const processedIdempotencyKeys = new Map<string, PaymentIntentResult>();

export function getPaymentGatewaysStatus(): PaymentGatewayStatus[] {
  const stripeReady = Boolean(process.env.STRIPE_SECRET_KEY);
  const paypalReady = Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
  return [
    {
      id: 'stripe',
      name: 'Stripe (Cards, Apple Pay, Google Pay)',
      configured: stripeReady,
      mode: stripeReady ? 'live' : 'sandbox',
      supportedRegions: ['Global (45+ countries)'],
    },
    {
      id: 'paypal',
      name: 'PayPal',
      configured: paypalReady,
      mode: paypalReady ? 'live' : 'sandbox',
      supportedRegions: ['Americas, Europe, APAC'],
    },
  ];
}

export function calculateOrderTotals(params: {
  monthlyPrice: number;
  setupFee: number;
  countryCode: string;
  discountPercent?: number;
}): {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
} {
  const subtotal = Number((params.monthlyPrice + params.setupFee).toFixed(2));
  const discountRate = Math.min(100, Math.max(0, params.discountPercent || 0)) / 100;
  const discountAmount = Number((subtotal * discountRate).toFixed(2));
  const taxable = Math.max(0, subtotal - discountAmount);
  // Regional digital telecom tax estimation (0% outside VAT/GST jurisdictions or 8%-20% VAT)
  const vatCountries = new Set(['GB', 'DE', 'FR', 'IT', 'ES', 'AU', 'SG']);
  const taxRate = vatCountries.has(params.countryCode.toUpperCase()) ? 0.1 : 0.0;
  const taxAmount = Number((taxable * taxRate).toFixed(2));
  const totalAmount = Number((taxable + taxAmount).toFixed(2));
  return { subtotal, discountAmount, taxAmount, totalAmount };
}

export async function processPayment(params: {
  idempotencyKey: string;
  amountUsd: number;
  currency: string;
  gateway: PaymentGatewayId;
  customerEmail: string;
  description: string;
}): Promise<PaymentIntentResult> {
  const cached = processedIdempotencyKeys.get(params.idempotencyKey);
  if (cached) {
    return cached;
  }

  if (params.gateway === 'stripe' && process.env.STRIPE_SECRET_KEY) {
    try {
      const form = new URLSearchParams({
        amount: String(Math.round(params.amountUsd * 100)),
        currency: params.currency.toLowerCase(),
        description: params.description,
        receipt_email: params.customerEmail,
        'automatic_payment_methods[enabled]': 'true',
      });
      const res = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Idempotency-Key': params.idempotencyKey,
        },
        body: form.toString(),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        const errBody = await res.text();
        return {
          paymentReference: '',
          gateway: 'stripe',
          mode: 'live',
          status: 'failed',
          error: `Stripe gateway error: ${errBody}`,
        };
      }
      const intent = (await res.json()) as { id: string; client_secret: string; status: string };
      const result: PaymentIntentResult = {
        paymentReference: intent.id,
        gateway: 'stripe',
        mode: 'live',
        status: intent.status === 'succeeded' ? 'succeeded' : 'requires_action',
        clientSecret: intent.client_secret,
      };
      processedIdempotencyKeys.set(params.idempotencyKey, result);
      return result;
    } catch (err) {
      return {
        paymentReference: '',
        gateway: 'stripe',
        mode: 'live',
        status: 'failed',
        error: err instanceof Error ? err.message : 'Stripe request failed',
      };
    }
  }

  // Tokenized sandbox payment confirmation (never handles raw card numbers or CVV)
  const sandboxResult: PaymentIntentResult = {
    paymentReference: `sbx_pay_${crypto.randomBytes(8).toString('hex')}`,
    gateway: params.gateway,
    mode: 'sandbox',
    status: 'succeeded',
  };
  processedIdempotencyKeys.set(params.idempotencyKey, sandboxResult);
  return sandboxResult;
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string
): boolean {
  if (!signatureHeader) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k?.trim(), v?.trim()];
    })
  );
  if (!parts.t || !parts.v1) return false;
  const signedPayload = `${parts.t}.${rawBody}`;
  return verifyHmacSignature(webhookSecret, signedPayload, parts.v1);
}
