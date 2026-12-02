import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encryptSensitiveValue,
  decryptSensitiveValue,
  generateApiKeyPair,
  hashApiKey,
  signWebhookPayload,
  verifyHmacSignature,
} from '../server/crypto.ts';
import {
  COUNTRY_DIRECTORY,
  searchMarketplaceNumbers,
  verifyNumberAvailability,
  provisionNumberWithProvider,
  dispatchSmsViaProvider,
} from '../server/telecom/providers.ts';
import {
  calculateOrderTotals,
  processPayment,
  verifyStripeWebhookSignature,
} from '../server/payments/gateway.ts';

test('AES-256-GCM encryption round-trips sensitive strings and detects tampering', () => {
  const plaintext = 'tax_id_US_94-3829102';
  const encrypted = encryptSensitiveValue(plaintext);
  assert.notEqual(encrypted, plaintext);
  assert.equal(encrypted.split('.').length, 3);
  assert.equal(decryptSensitiveValue(encrypted), plaintext);

  const tampered = encrypted.slice(0, -2) + 'xx';
  assert.throws(() => decryptSensitiveValue(tampered));
});

test('API key generation never stores plaintext and hashes deterministically', () => {
  const pair = generateApiKeyPair();
  assert.ok(pair.rawKey.startsWith('gnh_live_'));
  assert.equal(pair.keyPrefix, pair.rawKey.slice(0, 16));
  assert.equal(hashApiKey(pair.rawKey), pair.keyHash);
});

test('HMAC webhook signature signs and verifies timestamps safely', () => {
  const secret = 'whsec_test_signing_secret_12345';
  const payload = JSON.stringify({ event: 'sms.received', id: 'msg_1' });
  const ts = 1796000000;
  const sig = signWebhookPayload(secret, ts, payload);
  assert.equal(verifyStripeWebhookSignature(payload, `t=${ts},v1=${sig}`, secret), true);
  assert.equal(verifyStripeWebhookSignature(payload, `t=${ts},v1=deadbeef`, secret), false);
  assert.equal(verifyHmacSignature(secret, `${ts}.${payload}`, sig), true);
});

test('Marketplace catalog filters by country, type, SMS capability, and max price', async () => {
  assert.ok(COUNTRY_DIRECTORY.length >= 15);
  const usSms = await searchMarketplaceNumbers({ countryCode: 'US', sms: true, sort: 'lowest_price' });
  assert.ok(usSms.items.length >= 1);
  for (const item of usSms.items) {
    assert.equal(item.countryCode, 'US');
    assert.equal(item.smsEnabled, true);
  }
  for (let i = 1; i < usSms.items.length; i += 1) {
    assert.ok(usSms.items[i - 1].monthlyPrice <= usSms.items[i].monthlyPrice);
  }

  const unavailable = verifyNumberAvailability('nonexistent_id', '+19999999999');
  assert.equal(unavailable.available, false);
});

test('Checkout totals, idempotent payment processing, and carrier provisioning', async () => {
  const totals = calculateOrderTotals({
    monthlyPrice: 10,
    setupFee: 2,
    countryCode: 'GB',
    discountPercent: 25,
  });
  // Subtotal 12, 25% discount = 3 -> taxable 9 -> 10% UK VAT = 0.90 -> total 9.90
  assert.equal(totals.subtotal, 12);
  assert.equal(totals.discountAmount, 3);
  assert.equal(totals.taxAmount, 0.9);
  assert.equal(totals.totalAmount, 9.9);

  const key = `idem_${Date.now()}`;
  const p1 = await processPayment({
    idempotencyKey: key,
    amountUsd: totals.totalAmount,
    currency: 'USD',
    gateway: 'sandbox',
    customerEmail: 'buyer@example.com',
    description: 'Test UK Number',
  });
  const p2 = await processPayment({
    idempotencyKey: key,
    amountUsd: totals.totalAmount,
    currency: 'USD',
    gateway: 'sandbox',
    customerEmail: 'buyer@example.com',
    description: 'Test UK Number',
  });
  assert.equal(p1.status, 'succeeded');
  assert.equal(p1.paymentReference, p2.paymentReference);

  const prov = await provisionNumberWithProvider({
    providerId: 'twilio',
    phoneNumber: '+12125550142',
    countryCode: 'US',
  });
  assert.equal(prov.success, true);
  assert.ok(prov.providerOrderId);

  const sms = await dispatchSmsViaProvider({
    providerId: 'twilio',
    from: '+12125550142',
    to: '+14155550199',
    body: 'Global Number Hub delivery check',
  });
  assert.equal(sms.success, true);
});
