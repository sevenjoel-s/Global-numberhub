import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesContent = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

test('Firestore rules enforce default-deny safety net and verified identity helpers', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesContent, /function isVerifiedUser\(\)\s*\{[\s\S]*request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /function isBootstrappedAdmin\(\)\s*\{[\s\S]*'sevenjoel326@gmail\.com'/);
});

test('Firestore rules isolate private PII subcollection and lock immutable user fields', () => {
  assert.match(rulesContent, /match \/private\/info\s*\{/);
  assert.match(rulesContent, /affectedKeys\(\)\.hasOnly\(\['displayName', 'planId', 'preferredLanguage', 'preferredCurrency', 'updatedAt'\]\)/);
  assert.match(rulesContent, /incoming\(\)\.role == existing\(\)\.role/);
  assert.match(rulesContent, /incoming\(\)\.verificationStatus == existing\(\)\.verificationStatus/);
  assert.match(rulesContent, /incoming\(\)\.suspended == existing\(\)\.suspended/);
});

test('Firestore rules enforce ownerId checks and zero unguarded list queries', () => {
  const listMatches = [...rulesContent.matchAll(/allow\s+[^;]*list[^;]*;/g)].map((m) => m[0]);
  assert.ok(listMatches.length >= 10);
  for (const rule of listMatches) {
    assert.ok(!/allow\s+.*list.*:\s*if\s+true\b/.test(rule), `Found unguarded list rule: ${rule}`);
    assert.ok(!/get\(/.test(rule), `Found get() inside allow list rule: ${rule}`);
  }
});

test('Firestore rules enforce serverTimestamp and schema validation on orders, numbers, and messages', () => {
  assert.match(rulesContent, /isValidPhoneNumber\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidOrder\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidSmsMessage\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidSupportMessage\(incoming\(\)\)/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
});
