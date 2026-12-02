# Security Specification & Payload-First TDD — Global Number Hub

## 1. Data Invariants

1. **Identity & Ownership**: Every customer-owned resource (`phoneNumbers`, `orders`, `invoices`, `subscriptions`, `smsMessages`, `callRecords`, `portingRequests`, `verifications`, `apiKeys`, `webhooks`, `teamMembers`, `supportTickets`, `notifications`) MUST contain an immutable `ownerId` matching `request.auth.uid` on creation.
2. **PII Isolation**: User email, phone number, tax ID, and street address are isolated in `users/{userId}/private/info` and are readable/writable ONLY by the owner or a verified admin.
3. **Privilege Escalation Prevention**: Users cannot assign themselves admin privileges (`admins/{uid}` is writable only by the bootstrapped admin) and cannot alter `role` or `verificationStatus` on their own profile.
4. **Order & Provisioning Integrity**: Orders follow strict state progression (`pending` -> `awaiting_verification` -> `payment_processing` -> `provisioning` -> `active` / `failed` / `cancelled` / `refunded`). Terminal states (`active`, `failed`, `cancelled`, `refunded`) cannot be mutated by non-admin clients.
5. **Verification & Porting Integrity**: Users can submit verification and porting requests (`submitted`), and may only attach supplemental info when status is `additional_info_required`. Only verified admins can transition requests to `approved` or `rejected`.
6. **Temporal & Volumetric Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`. All strings, arrays, and path IDs have strict bounded lengths to prevent resource exhaustion.
7. **Zero-Trust List Queries**: Every `allow list` rule evaluates `resource.data` against `request.auth.uid` (or bootstrapped verified admin email claim) without `get()`/`exists()` inside list rules.
8. **Credits & Ledger Immutability**: Every credit balance adjustment creates an immutable `creditTransactions` record with exact `ownerId`, `actorUid`, `delta`, `reason`, and `createdAt == request.time`. Non-admin users can never grant themselves credits or edit/delete ledger entries.
9. **Ad Campaign & Payment Integrity**: Non-admin advertisers may create `advertisers` and `adCampaigns` only under their own `ownerId` with initial status `draft` or `pending_payment` and `impressions == 0`, `clicks == 0`, `spendUsd == 0`. Only verified administrators may transition campaigns to `paid`, `approved`, `scheduled`, `active`, or `refunded`, or mutate placement pricing.
10. **Email & Release Governance**: `emailTemplates`, `emailCampaigns`, `emailLogs`, `appReleases`, `announcements`, and `platformSettings` writes are restricted exclusively to verified administrators. Users may manage only their own `emailSubscribers` consent preferences, and public visitors may list only `published == true` app releases and `status == 'active'` ad campaigns without exposing PII.
11. **SEO & AI Quota Boundaries**: `seoProjects` and `seoKeywords` enforce strict `ownerId == request.auth.uid` ownership on reads/writes and bounded array/string sizes to prevent resource exhaustion.

## 2. The "Dirty Dozen+" Adversarial Payloads

1. **Cross-Tenant Phone Number Hijack**: User B attempts `create` on `phoneNumbers/num_1` with `ownerId: "userA_uid"`. -> **Expected: PERMISSION_DENIED**.
2. **Shadow Field Injection on User Profile**: User A attempts `create` on `users/userA_uid` with extra field `isAdmin: true`. -> **Expected: PERMISSION_DENIED**.
3. **Self-Privilege Escalation on Update**: User A attempts `update` on `users/userA_uid` modifying `role: "super_admin"` or `verificationStatus: "approved"`. -> **Expected: PERMISSION_DENIED**.
4. **Unverified Email Spoof**: Caller with `email_verified: false` and spoofed admin email attempts `get` or `write` on `admins/uid`. -> **Expected: PERMISSION_DENIED**.
5. **PII Cross-User Read**: User B attempts `get` on `users/userA_uid/private/info`. -> **Expected: PERMISSION_DENIED**.
6. **Blanket List Scraping on Orders**: User B issues `list` query on `orders` without `where('ownerId', '==', userB_uid)`. -> **Expected: PERMISSION_DENIED**.
7. **Terminal Order Mutation**: User A attempts to `update` an `orders/{id}` whose status is already `active` or `refunded` back to `pending`. -> **Expected: PERMISSION_DENIED**.
8. **Fake Timestamp Forgery**: User A attempts `create` on `smsMessages/{id}` with backdated `createdAt: Timestamp(2020-01-01)`. -> **Expected: PERMISSION_DENIED**.
9. **Path ID Poisoning**: Attacker attempts `create` on `orders/<2000-char-junk-id>`. -> **Expected: PERMISSION_DENIED**.
10. **Non-Admin Verification Approval**: User A attempts `update` on `verifications/{id}` setting `status: "approved"`. -> **Expected: PERMISSION_DENIED**.
11. **Unbounded Array / Payload DoS on API Keys**: User A attempts `create` on `apiKeys/{id}` with 100 scopes or non-string scope elements. -> **Expected: PERMISSION_DENIED**.
12. **Audit Log Tampering**: Non-admin user attempts `update` or `delete` on `auditLogs/{id}`. -> **Expected: PERMISSION_DENIED**.
13. **Self-Credit Minting Attack**: Non-admin User A attempts `create` or `update` on `creditAccounts/userA_uid` setting `balance: 999999`. -> **Expected: PERMISSION_DENIED**.
14. **Self-Approved Free Ad Campaign Attack**: Advertiser User A creates or updates `adCampaigns/{id}` with `status: "active"` or `status: "paid"` directly. -> **Expected: PERMISSION_DENIED**.
15. **Malicious APK/Release Spoof**: Non-admin User A attempts `create` or `update` on `appReleases/android_latest` pointing `downloadUrl` to an attacker host. -> **Expected: PERMISSION_DENIED**.
16. **Platform Settings / Email Provider Hijack**: Non-admin User A attempts `update` on `platformSettings/global` altering `activeEmailProvider` or `rolePermissions`. -> **Expected: PERMISSION_DENIED**.

