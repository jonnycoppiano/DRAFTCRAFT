# DraftCraft Firestore Security Specification

## 1. Data Invariants

1. **Identity & Verification Invariant**: Unauthenticated or unverified-email users (`request.auth == null` or `request.auth.token.email_verified != true`) can NEVER read or write `/users/{userId}` or `/users/{userId}/projects/{projectId}`.
2. **PII Isolation Invariant**: `/users/{userId}` contains private email PII. Blanket `list` queries on `/users` are unconditionally denied (`allow list: if false`). Single-document `get`, `create`, `update`, and `delete` are strictly limited to `request.auth.uid == userId` with verified email.
3. **Master Gate & Relational Sync Invariant**: A `ScreenplayProject` at `/users/{userId}/projects/{projectId}` can ONLY be created if its parent `/users/{userId}` document already exists (`exists(...)`), and `incoming().ownerId == userId == request.auth.uid` and `incoming().id == projectId`.
4. **Anti-Update-Gap & Immutability Invariant**: On update, `id`, `ownerId`, and `createdAt` are strictly immutable (`incoming().field == existing().field`), `updatedAt == request.time`, and every write validates the entire document shape via `isValidUserProfile()` / `isValidProject()` plus `affectedKeys().hasOnly(...)`.
5. **Path & Size Poisoning Invariant**: All document IDs (`userId`, `projectId`) must satisfy `isValidId()` (`<= 128` chars matching `^[a-zA-Z0-9_\-]+$`), and all strings, maps, and arrays enforce explicit `.size()` bounds to prevent Denial-of-Wallet storage exhaustion.
6. **Temporal Integrity Invariant**: All `createdAt` and `updatedAt` fields must equal `request.time` on creation, and `updatedAt` must equal `request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated Project Write**: `auth: null` writes to `/users/userA/projects/proj_1`.
2. **Unverified Email Write**: `auth: { uid: 'userA', token: { email: 'a@test.com', email_verified: false } }` creates `/users/userA` or `/users/userA/projects/proj_1`.
3. **Cross-Tenant PII Read**: `auth: { uid: 'userB', email_verified: true }` attempts `get` on `/users/userA`.
4. **Users Collection Enumeration**: `auth: { uid: 'userA', email_verified: true }` attempts `list` on `/users`.
5. **Identity Spoofing on Project Create**: `auth: { uid: 'userA', email_verified: true }` creates `/users/userA/projects/proj_1` with `ownerId: 'userB'`.
6. **Shadow / Ghost Field Injection**: `auth: { uid: 'userA', email_verified: true }` creates or updates `/users/userA/projects/proj_1` including an undeclared key `isAdmin: true`.
7. **Orphaned Project Create**: `auth: { uid: 'userA', email_verified: true }` attempts to create `/users/userA/projects/proj_1` before `/users/userA` exists.
8. **ID Poisoning Attack**: `auth: { uid: 'userA', email_verified: true }` writes to `/users/userA/projects/bad$id_with_spaces_and_symbols`.
9. **Denial-of-Wallet Oversized Script Payload**: `auth: { uid: 'userA', email_verified: true }` writes `scriptText` exceeding 500,000 characters or `name` exceeding 200 characters.
10. **Client Timestamp Forgery**: `auth: { uid: 'userA', email_verified: true }` sets `createdAt: new Date('2020-01-01')` instead of `request.time`.
11. **Immortal Field Mutation on Update**: `auth: { uid: 'userA', email_verified: true }` attempts to update `ownerId` or `createdAt` on an existing project.
12. **Equipment Array Type Poisoning**: `auth: { uid: 'userA', email_verified: true }` writes `customEquipmentPackages: ["malicious_string"]` instead of map objects.
