/**
 * Phase 0 Dirty Dozen Security Test Payloads Specification.
 * Each test payload targets a specific Firestore Rules invariant and must be rejected with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actorUid: string | null;
  emailVerified: boolean;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on user profile',
    actorUid: null,
    emailVerified: false,
    operation: 'get',
    path: 'users/alice',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email write attempt',
    actorUid: 'alice',
    emailVerified: false,
    operation: 'create',
    path: 'users/alice',
    payload: { uid: 'alice', name: 'Alice', preferredLang: 'en', role: 'user' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user profile write',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'create',
    path: 'users/alice',
    payload: { uid: 'alice', name: 'Hacked', preferredLang: 'en', role: 'user' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'UID mismatch inside payload',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'create',
    path: 'users/bob',
    payload: { uid: 'alice', name: 'Bob', preferredLang: 'en', role: 'user' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Self-assigned admin privilege escalation',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'create',
    path: 'users/bob',
    payload: { uid: 'bob', name: 'Bob', preferredLang: 'en', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow ghost field injection',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'create',
    path: 'users/bob',
    payload: { uid: 'bob', name: 'Bob', preferredLang: 'en', role: 'user', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable createdAt mutation on update',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'update',
    path: 'users/bob',
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-forged createdAt timestamp',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'create',
    path: 'users/bob',
    payload: { uid: 'bob', name: 'Bob', preferredLang: 'en', role: 'user', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized bio string resource poisoning',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'update',
    path: 'users/bob',
    payload: { bio: 'x'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Invalid toolSlug ID poisoning',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'create',
    path: 'users/bob/favorites/bad$slug!id',
    payload: { uid: 'bob', toolSlug: 'bad$slug!id' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Cross-user PII read on private subcollection',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'get',
    path: 'users/alice/private/info',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Admin marker tamper attempt by non-admin',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'create',
    path: 'admins/bob',
    payload: { uid: 'bob' },
    expected: 'PERMISSION_DENIED',
  },
];
