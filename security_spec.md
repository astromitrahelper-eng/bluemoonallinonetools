# Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner-Only Profile & Subcollections**: A document under `/users/{userId}`, `/users/{userId}/private/{infoId}`, `/users/{userId}/favorites/{toolSlug}`, or `/users/{userId}/history/{entryId}` can ONLY be created, read, or mutated when `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId` (or `isAdmin()`).
2. **Master Gate Relational Integrity**: Subcollection documents under `/users/{userId}/...` cannot exist without a valid parent `/users/{userId}` document (`exists(...)` or `existsAfter(...)`).
3. **Zero Self-Assigned Privileges**: Clients can ONLY create a `/users/{userId}` document with `role == 'user'`, and cannot update `role`, `uid`, or `createdAt`. `/admins/{userId}` is strictly non-writable from clients.
4. **PII Isolation**: Email addresses live strictly under `/users/{userId}/private/{infoId}` and are never readable by non-owners.
5. **Temporal & Boundary Integrity**: All `createdAt`/`updatedAt` timestamps must equal `request.time`, all IDs must match `^[a-zA-Z0-9_\\-]+$` with `<= 128` chars, and every string has strict `.size()` bounds.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Read/Write**: Read or write `/users/alice` with `request.auth == null`.
2. **Unverified Email Spoof**: Write `/users/alice` when `request.auth.token.email_verified == false`.
3. **Cross-User Profile Creation**: Authenticated `bob` writes `/users/alice` with `uid: "alice"`.
4. **UID Spoofing Inside Payload**: Authenticated `bob` writes `/users/bob` with `uid: "alice"`.
5. **Self-Assigned Admin Role**: Authenticated `bob` writes `/users/bob` with `role: "admin"`.
6. **Shadow / Ghost Field Injection**: Authenticated `bob` writes `/users/bob` with extra key `isVerified: true`.
7. **Immutable Field Mutation**: Authenticated `bob` updates `/users/bob` changing `createdAt` or `uid` or `role`.
8. **Client-Forged Timestamp**: Authenticated `bob` creates `/users/bob` with `createdAt: "2020-01-01T00:00:00Z"` instead of server `request.time`.
9. **Oversized String / Resource Exhaustion**: Authenticated `bob` updates `/users/bob` with `bio` > 300 chars or `name` > 100 chars.
10. **ID Poisoning**: Authenticated `bob` writes `/users/bob/favorites/bad$slug!with..dots` violating `^[a-zA-Z0-9_\\-]+$`.
11. **PII Cross-Read**: Authenticated `bob` reads `/users/alice/private/info`.
12. **Blanket Collection List**: Authenticated `bob` lists `/users` or `/users/alice/history` without ownership.
