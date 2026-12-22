# VeriRadar Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Strict Ownership & PII Isolation (`/users/{userId}`)**:
   - A user profile document contains PII (`email`, `displayName`) and is readable/writable ONLY by the authenticated owner (`request.auth.uid == userId`) with verified email (`request.auth.token.email_verified == true`).
   - Blanket `list` queries on `/users` are completely forbidden (`allow list: if false;`).
   - Self-assignment of unauthorized or shadow fields is blocked via `keys().hasAll(...) && keys().hasOnly(...)`.
   - `uid` and `createdAt` are immutable after creation; timestamps must equal `request.time`.

2. **Private Verification Archive (`/users/{userId}/analyses/{analysisId}`)**:
   - Master Gate: Every analysis belongs strictly to its parent user (`userId`), and parent user profile must exist (`exists(/databases/$(database)/documents/users/$(userId))`) for writes.
   - `ownerId` MUST match both `request.auth.uid` AND path `{userId}`.
   - Cross-user reads (`get` or `list`) and guest reads/writes are strictly forbidden; `allow list` explicitly checks `request.auth.uid == userId && resource.data.ownerId == request.auth.uid`.
   - Saved reports have terminal `status == 'completed'`, so updates to archived reports are disallowed (`allow update: if false;`) to guarantee evidentiary integrity; owners may delete their own reports (`allow delete`).
   - Every string field enforces explicit `.size()` bounds and IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars) to prevent resource poisoning and Denial-of-Wallet attacks.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)

1. **Unauthenticated Profile Read**: Guest attempts `get /users/alice`.
2. **Cross-User PII Read**: Authenticated `bob` attempts `get /users/alice`.
3. **Blanket User List Scraping**: Authenticated `alice` attempts `list /users`.
4. **Profile Identity Spoofing**: `alice` attempts `create /users/alice` with `uid: "bob"`.
5. **Profile Shadow Field Injection**: `alice` attempts `create /users/alice` with extra ghost field `isAdmin: true`.
6. **Profile Client-Spoofed Timestamp**: `alice` attempts `create /users/alice` with backdated `createdAt` instead of `request.time`.
7. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create /users/unverified/analyses/rep1`.
8. **Cross-User Analysis List**: `bob` attempts `list /users/alice/analyses`.
9. **Analysis Owner Spoofing**: `alice` attempts `create /users/alice/analyses/rep1` with `ownerId: "bob"`.
10. **Invalid Verdict / Out-of-Range Score**: `alice` attempts `create /users/alice/analyses/rep1` with `verdict: "DEFINITELY_REAL"` or `evidenceSupportScore: 150`.
11. **Path ID Poisoning**: `alice` attempts `create /users/alice/analyses/<200-char-junk-id>` with illegal characters.
12. **Terminal Report Tampering**: `alice` attempts `update /users/alice/analyses/rep1` to alter `verdict` after `status == 'completed'`.
