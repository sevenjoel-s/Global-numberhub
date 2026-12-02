import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { z } from 'zod';
import {
  requireAuth,
  requireAdmin,
  requireDeveloperApiKey,
  registerDeveloperApiKey,
  revokeDeveloperApiKey,
  rateLimit,
  type AuthRequest,
} from './server/auth.ts';
import { generateApiKeyPair } from './server/crypto.ts';
import {
  COUNTRY_DIRECTORY,
  getProvidersStatus,
  searchMarketplaceNumbers,
  verifyNumberAvailability,
  provisionNumberWithProvider,
  dispatchSmsViaProvider,
  verifyTwilioSignature,
} from './server/telecom/providers.ts';
import {
  getPaymentGatewaysStatus,
  calculateOrderTotals,
  processPayment,
  verifyStripeWebhookSignature,
  type PaymentGatewayId,
} from './server/payments/gateway.ts';
import {
  runAiSmartNumberSearch,
  runAiSupportAssistant,
  runAiUsageInsights,
} from './server/ai/gemini.ts';
import { attachWebSocketServer, emitUserRealtimeEvent } from './server/realtime/ws.ts';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    next();
  });

  // Preserve raw body for Stripe webhook signature verification
  app.use(
    express.json({
      limit: '256kb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(express.urlencoded({ extended: false }));

  // --- Public Health & Marketplace Catalog Routes ---
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'global-number-hub', timestamp: new Date().toISOString() });
  });

  app.get('/api/marketplace/countries', (_req, res) => {
    res.json({ countries: COUNTRY_DIRECTORY });
  });

  app.get('/api/marketplace/providers', (_req, res) => {
    res.json({ providers: getProvidersStatus() });
  });

  app.get('/api/payments/gateways', (_req, res) => {
    res.json({ gateways: getPaymentGatewaysStatus() });
  });

  const searchSchema = z.object({
    countryCode: z.string().max(4).optional(),
    region: z.string().max(80).optional(),
    city: z.string().max(80).optional(),
    areaCode: z.string().max(16).optional(),
    numberType: z.string().max(32).optional(),
    maxMonthlyPrice: z.coerce.number().min(0).max(5000).optional(),
    voice: z.enum(['true', 'false']).optional(),
    sms: z.enum(['true', 'false']).optional(),
    mms: z.enum(['true', 'false']).optional(),
    providerId: z.string().max(32).optional(),
    query: z.string().max(120).optional(),
    sort: z.enum(['lowest_price', 'highest_price', 'most_popular', 'newest', 'best_match']).optional(),
    page: z.coerce.number().int().min(1).max(100).optional(),
    pageSize: z.coerce.number().int().min(1).max(50).optional(),
  });

  app.get('/api/marketplace/numbers', rateLimit(120, 60_000), async (req, res) => {
    const parsed = searchSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid search parameters', details: parsed.error.flatten() });
    }
    const q = parsed.data;
    const result = await searchMarketplaceNumbers({
      countryCode: q.countryCode,
      region: q.region,
      city: q.city,
      areaCode: q.areaCode,
      numberType: q.numberType,
      maxMonthlyPrice: q.maxMonthlyPrice,
      voice: q.voice === 'true',
      sms: q.sms === 'true',
      mms: q.mms === 'true',
      providerId: q.providerId,
      query: q.query,
      sort: q.sort,
      page: q.page,
      pageSize: q.pageSize,
    });
    res.json(result);
  });

  // --- Contact Inquiry Route ---
  const contactSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    company: z.string().trim().max(120).optional(),
    subject: z.string().trim().min(3).max(160),
    message: z.string().trim().min(10).max(2000),
  });

  app.post('/api/contact', rateLimit(10, 60_000), (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required contact fields accurately.' });
    }
    res.json({
      received: true,
      referenceId: `inq_${Date.now().toString(36)}`,
      message: 'Your inquiry has been logged for our telecommunications operations team.',
    });
  });

  // --- Authenticated Order Checkout & Carrier Provisioning ---
  const checkoutSchema = z.object({
    idempotencyKey: z.string().min(8).max(128),
    numberId: z.string().min(2).max(128),
    phoneNumber: z.string().min(4).max(32),
    paymentGateway: z.enum(['stripe', 'paypal', 'apple_pay', 'google_pay', 'sandbox']),
    discountPercent: z.number().int().min(0).max(100).optional(),
    verificationApproved: z.boolean().optional(),
  });

  app.post('/api/orders/checkout', requireAuth, rateLimit(20, 60_000), async (req: AuthRequest, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid checkout payload', details: parsed.error.flatten() });
    }
    const { idempotencyKey, numberId, phoneNumber, paymentGateway, discountPercent, verificationApproved } =
      parsed.data;

    // Step 1: Re-check real-time availability
    const availability = verifyNumberAvailability(numberId, phoneNumber);
    if (!availability.available || !availability.item) {
      return res.status(409).json({
        error: availability.reason || 'Number is no longer available.',
        orderStatus: 'failed',
      });
    }
    const item = availability.item;

    // Step 2: Enforce country regulatory KYC gating before provisioning
    if (item.regulatoryRequired && !verificationApproved) {
      return res.status(422).json({
        error: `${item.countryName} requires approved KYC/business verification before carrier provisioning.`,
        orderStatus: 'awaiting_verification',
      });
    }

    // Step 3: Compute tax & discount totals
    const totals = calculateOrderTotals({
      monthlyPrice: item.monthlyPrice,
      setupFee: item.setupFee,
      countryCode: item.countryCode,
      discountPercent,
    });

    const uid = req.user!.uid;
    emitUserRealtimeEvent(uid, {
      type: 'order:status',
      payload: { idempotencyKey, phoneNumber: item.phoneNumber, status: 'payment_processing' },
    });

    // Step 4: Process payment via configured gateway (or sandbox tokenized flow)
    const payment = await processPayment({
      idempotencyKey,
      amountUsd: totals.totalAmount,
      currency: item.currency,
      gateway: paymentGateway as PaymentGatewayId,
      customerEmail: req.user!.email || 'customer@globalnumberhub.com',
      description: `Virtual Phone Number ${item.phoneNumber} (${item.countryName})`,
    });

    if (payment.status === 'failed') {
      emitUserRealtimeEvent(uid, {
        type: 'order:status',
        payload: { idempotencyKey, phoneNumber: item.phoneNumber, status: 'failed' },
      });
      return res.status(402).json({
        error: payment.error || 'Payment authorization failed.',
        orderStatus: 'failed',
      });
    }

    emitUserRealtimeEvent(uid, {
      type: 'order:status',
      payload: { idempotencyKey, phoneNumber: item.phoneNumber, status: 'provisioning' },
    });

    // Step 5: Provision with telecom provider ONLY after payment succeeded
    const provisioning = await provisionNumberWithProvider({
      providerId: item.providerId,
      phoneNumber: item.phoneNumber,
      countryCode: item.countryCode,
    });

    if (!provisioning.success) {
      emitUserRealtimeEvent(uid, {
        type: 'order:status',
        payload: { idempotencyKey, phoneNumber: item.phoneNumber, status: 'failed' },
      });
      return res.status(502).json({
        error: provisioning.error || 'Carrier provisioning failed after payment. Refund queued.',
        orderStatus: 'failed',
        paymentReference: payment.paymentReference,
      });
    }

    emitUserRealtimeEvent(uid, {
      type: 'order:status',
      payload: {
        idempotencyKey,
        phoneNumber: item.phoneNumber,
        status: 'active',
        providerOrderId: provisioning.providerOrderId,
      },
    });
    emitUserRealtimeEvent(uid, {
      type: 'notification:new',
      payload: {
        title: 'Virtual Number Activated',
        body: `${item.phoneNumber} (${item.countryName}) is now active via ${item.providerName}.`,
        category: 'order',
      },
    });

    res.json({
      orderStatus: 'active',
      mode: provisioning.mode,
      paymentReference: payment.paymentReference,
      providerOrderId: provisioning.providerOrderId,
      totals,
      number: item,
    });
  });

  // --- Authenticated SMS Dispatch & Sandbox Webhook Tester ---
  const sendSmsSchema = z.object({
    numberId: z.string().min(1).max(128),
    from: z.string().min(4).max(32),
    to: z.string().min(4).max(32),
    body: z.string().min(1).max(1600),
    providerId: z.string().min(1).max(32),
    consentRecorded: z.boolean(),
  });

  app.post('/api/sms/send', requireAuth, rateLimit(30, 60_000), async (req: AuthRequest, res) => {
    const parsed = sendSmsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid SMS payload', details: parsed.error.flatten() });
    }
    const { numberId, from, to, body, providerId, consentRecorded } = parsed.data;
    if (!consentRecorded) {
      return res.status(422).json({
        error: 'Opt-in consent confirmation is required prior to sending outbound SMS messages.',
      });
    }

    const dispatch = await dispatchSmsViaProvider({ providerId, from, to, body });
    if (!dispatch.success) {
      return res.status(502).json({
        error: dispatch.error || 'Carrier rejected outbound SMS.',
        status: 'failed',
      });
    }

    emitUserRealtimeEvent(req.user!.uid, {
      type: 'sms:status',
      payload: { numberId, to, status: dispatch.status, providerMessageId: dispatch.providerMessageId },
    });

    res.json(dispatch);
  });

  app.post('/api/sms/simulate-inbound', requireAuth, rateLimit(20, 60_000), (req: AuthRequest, res) => {
    const parsed = z
      .object({
        numberId: z.string().min(1).max(128),
        phoneNumber: z.string().min(4).max(32),
        from: z.string().min(4).max(32),
        body: z.string().min(1).max(1600),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid inbound webhook simulation payload.' });
    }
    emitUserRealtimeEvent(req.user!.uid, {
      type: 'sms:received',
      payload: parsed.data,
    });
    res.json({ deliveredToSocket: true });
  });

  // --- Developer API Key Minting & Revocation ---
  app.post('/api/developer/keys/mint', requireAuth, rateLimit(15, 60_000), (req: AuthRequest, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        scopes: z.array(z.string().min(2).max(40)).min(1).max(10),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid API key configuration.' });
    }
    const { rawKey, keyPrefix, keyHash } = generateApiKeyPair();
    registerDeveloperApiKey({
      ownerId: req.user!.uid,
      keyPrefix,
      keyHash,
      scopes: parsed.data.scopes,
      rateLimitPerMin: 120,
      revoked: false,
    });
    // Raw key is returned once and never persisted in plaintext
    res.json({
      rawKey,
      keyPrefix,
      keyHash,
      scopes: parsed.data.scopes,
      rateLimitPerMin: 120,
    });
  });

  app.post('/api/developer/keys/revoke', requireAuth, (req: AuthRequest, res) => {
    const parsed = z.object({ keyHash: z.string().min(16).max(128) }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid keyHash.' });
    }
    revokeDeveloperApiKey(parsed.data.keyHash, req.user!.uid);
    res.json({ revoked: true });
  });

  // --- AI Routes (@google/genai Server-Side) ---
  app.post('/api/ai/smart-search', rateLimit(20, 60_000), async (req, res) => {
    const parsed = z.object({ query: z.string().trim().min(3).max(300) }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Enter a search request between 3 and 300 characters.' });
    }
    try {
      const result = await runAiSmartNumberSearch(parsed.data.query);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'AI Smart Search failed.',
      });
    }
  });

  app.post('/api/ai/support-chat', requireAuth, rateLimit(20, 60_000), async (req: AuthRequest, res) => {
    const parsed = z
      .object({
        message: z.string().trim().min(2).max(1000),
        history: z
          .array(
            z.object({
              role: z.enum(['user', 'assistant']),
              text: z.string().max(2000),
            })
          )
          .max(12)
          .default([]),
        planId: z.string().max(40).default('free'),
        verificationStatus: z.string().max(40).default('not_submitted'),
        activeNumbersCount: z.number().int().min(0).max(10000).default(0),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid assistant request.' });
    }
    try {
      const result = await runAiSupportAssistant({
        message: parsed.data.message,
        history: parsed.data.history,
        userContext: {
          email: req.user!.email || 'authenticated-user',
          planId: parsed.data.planId,
          verificationStatus: parsed.data.verificationStatus,
          activeNumbersCount: parsed.data.activeNumbersCount,
        },
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Global Number Hub Assistant is currently unavailable.',
      });
    }
  });

  app.post('/api/ai/analytics-insights', requireAuth, rateLimit(15, 60_000), async (req: AuthRequest, res) => {
    const parsed = z
      .object({
        activeNumbers: z.number().int().min(0),
        monthlySpendUsd: z.number().min(0),
        totalSms: z.number().int().min(0),
        deliveredSms: z.number().int().min(0),
        totalCalls: z.number().int().min(0),
        missedCalls: z.number().int().min(0),
        avgCallDurationSec: z.number().min(0),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid analytics summary payload.' });
    }
    try {
      const insights = await runAiUsageInsights(parsed.data);
      res.json(insights);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Could not generate usage insights.',
      });
    }
  });

  // --- Admin Health Endpoint ---
  app.get('/api/admin/system-status', requireAuth, requireAdmin, (_req, res) => {
    res.json({
      providers: getProvidersStatus(),
      paymentGateways: getPaymentGatewaysStatus(),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      uptimeSec: Math.round(process.uptime()),
    });
  });

  // --- Verified External Webhooks ---
  app.post('/api/webhooks/stripe', (req, res) => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
      return res.status(503).json({ error: 'STRIPE_WEBHOOK_SECRET is not configured.' });
    }
    const rawBody = (req as express.Request & { rawBody?: string }).rawBody || '';
    const sig = req.headers['stripe-signature'] as string | undefined;
    if (!verifyStripeWebhookSignature(rawBody, sig, secret)) {
      return res.status(401).json({ error: 'Invalid Stripe webhook signature.' });
    }
    res.json({ received: true });
  });

  app.post('/api/webhooks/twilio/sms', (req, res) => {
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    if (authToken) {
      const sig = (req.headers['x-twilio-signature'] as string | undefined) || '';
      const fullUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
      if (!verifyTwilioSignature(authToken, sig, fullUrl, req.body as Record<string, string>)) {
        return res.status(403).send('Invalid Twilio signature');
      }
    }
    res.type('text/xml').send('<Response></Response>');
  });

  // --- Developer REST API v1 (API Key Authenticated) ---
  app.get('/api/v1/countries', requireDeveloperApiKey('numbers:read'), (_req, res) => {
    res.json({ data: COUNTRY_DIRECTORY });
  });

  app.get('/api/v1/numbers/available', requireDeveloperApiKey('numbers:read'), async (req, res) => {
    const result = await searchMarketplaceNumbers({
      countryCode: typeof req.query.countryCode === 'string' ? req.query.countryCode : undefined,
      numberType: typeof req.query.numberType === 'string' ? req.query.numberType : undefined,
      sms: req.query.sms === 'true',
      voice: req.query.voice === 'true',
      pageSize: 20,
    });
    res.json({ data: result.items, meta: { total: result.total, liveProvidersActive: result.liveProvidersActive } });
  });

  app.post('/api/v1/messages/send', requireDeveloperApiKey('messages:write'), async (req, res) => {
    const parsed = z
      .object({
        from: z.string().min(4).max(32),
        to: z.string().min(4).max(32),
        body: z.string().min(1).max(1600),
        providerId: z.string().default('twilio'),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid message payload.' });
    }
    const result = await dispatchSmsViaProvider(parsed.data);
    res.json({ data: result });
  });

  // --- Vite Dev Middleware / Production Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found. Run npm run build.');
      }
    });
  }

  const server = http.createServer(app);
  attachWebSocketServer(server);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Global Number Hub server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Global Number Hub server:', err);
  process.exit(1);
});
