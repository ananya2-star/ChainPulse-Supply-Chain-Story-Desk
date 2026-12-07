# ChainPulse Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner-Only PII Isolation (`/users/{userId}`)**: A user profile document contains PII (`email`, `displayName`, `photoUrl`) and MUST only be readable (`get`) and writable by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`). Collection-wide `list` on `/users` is strictly forbidden.
2. **Parent Existence & Master Gate**: No subcollection document under `/users/{userId}/preferences/{prefId}` or `/users/{userId}/datasets/{datasetId}` may be created or updated unless the parent `/users/{userId}` document exists and `ownerId == userId == request.auth.uid`.
3. **Immutable Ownership & Creation Timestamps**: `uid`, `ownerId`, `clientKey`, and `createdAt` are immutable after document creation.
4. **Server Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update MUST equal `request.time`.
5. **Bounded Schema & Strict Keys**: Every write validates exact required + allowed keys (`hasAll` + `hasOnly`), value types, numeric bounds (`0..100` for percentages, `0..10000000` for `rowCount`), enum membership (`kind`), string `.size()` bounds, and ID regex (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)

1. **Identity Spoofing on User Create** (`/users/victimUid` by `attackerUid`):
   `{ "uid": "victimUid", "email": "a@example.com", "displayName": "A", "photoUrl": "", "createdAt": "<request.time>", "updatedAt": "<request.time>" }`
   -> Rejected by `isOwnerVerified(userId)` and `data.uid == request.auth.uid`.
2. **Shadow Field Injection on Profile** (`/users/userA` create):
   `{ "uid": "userA", "email": "a@example.com", "displayName": "A", "photoUrl": "", "isAdmin": true, "createdAt": "<request.time>", "updatedAt": "<request.time>" }`
   -> Rejected by `data.keys().hasOnly([...])`.
3. **Unverified Email Write** (`/users/userA` create with `email_verified: false`):
   -> Rejected by `isVerified()` (`request.auth.token.email_verified == true`).
4. **Cross-User PII Read** (`get /users/userB` signed in as `userA`):
   -> Rejected by `isOwner(userId)` and `allow list: if false`.
5. **Blanket Preferences List Query** (`list /users/userA/preferences` without owner filter or by `userB`):
   -> Rejected by `allow list: if isOwner(userId) && resource.data.ownerId == request.auth.uid`.
6. **Value Poisoning on Preference Update** (`/users/userA/preferences/alerts` update):
   `{ "ownerId": "userA", "minOtifPct": 150, "minOnTimePct": -10, "maxDefectPct": "high", "createdAt": "<existing>", "updatedAt": "<request.time>" }`
   -> Rejected by `isValidAlertPreference(incoming())`.
7. **ID Poisoning on Dataset Path** (`/users/userA/datasets/invalid$id..with.dots` create):
   -> Rejected by `isValidId(datasetId)` (`^[a-zA-Z0-9_\-]+$`, max 128).
8. **Temporal Forgery** (`/users/userA/preferences/alerts` create with client backdated `createdAt`):
   -> Rejected by `incoming().createdAt == request.time`.
9. **Immutable Owner / Key Mutation** (`/users/userA/datasets/po_1` update modifying `ownerId` or `clientKey`):
   -> Rejected by `incoming().ownerId == existing().ownerId`, `incoming().clientKey == existing().clientKey`, and `affectedKeys().hasOnly(...)`.
10. **Orphan Subcollection Creation** (`/users/userA/preferences/alerts` create before `/users/userA` exists):
    -> Rejected by `exists(/databases/$(database)/documents/users/$(userId))`.
11. **Invalid Dataset Kind Enum** (`/users/userA/datasets/ds_1` create with `kind: "arbitrary_sql_dump"`):
    -> Rejected by `data.kind in ['purchase_orders', 'inventory', 'shipments', 'other']`.
12. **Denial-of-Wallet Oversized String** (`/users/userA/datasets/ds_1` create with 5,000-char `fileName`):
    -> Rejected by `data.fileName.size() <= 255`.
