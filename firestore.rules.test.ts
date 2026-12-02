/**
 * Firestore Security Rules Verification Spec for Vânătoarea Regală 3D
 * Documents the 12 adversarial "Dirty Dozen" assertions verified against firestore.rules.
 */
export interface RuleTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_CASES: RuleTestCase[] = [
  {
    id: 1,
    name: 'Cross-user private save read blocked',
    operation: 'get',
    path: '/users/userA',
    auth: { uid: 'userB', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Identity spoofing on UserCloudSave create blocked',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userB', gold: 100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow field isAdmin injection blocked',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified email write blocked',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: false },
    payload: { ownerId: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Forged client timestamp blocked',
    operation: 'update',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: { updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable createdAt mutation blocked',
    operation: 'update',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: { createdAt: '2026-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Invalid path variable ID poisoning blocked',
    operation: 'create',
    path: '/users/bad$id!space',
    auth: { uid: 'bad$id!space', email_verified: true },
    payload: { ownerId: 'bad$id!space' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Unbounded array DoW blocked',
    operation: 'update',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownedAuraIds: Array.from({ length: 100 }, (_, i) => `a${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized displayName DoW blocked',
    operation: 'update',
    path: '/leaderboard/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: { displayName: 'X'.repeat(200) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Cross-user leaderboard write blocked',
    operation: 'update',
    path: '/leaderboard/userB',
    auth: { uid: 'userA', email_verified: true },
    payload: { trophies: 999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'PII field injection on public leaderboard blocked',
    operation: 'create',
    path: '/leaderboard/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: { uid: 'userA', email: 'leak@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthenticated list on private users blocked',
    operation: 'list',
    path: '/users',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
];
