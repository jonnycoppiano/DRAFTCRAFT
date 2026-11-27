/**
 * Security Rules Unit Test Specification for DraftCraft
 * Verifies that all "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 * Intended for execution with @firebase/rules-unit-testing against Firestore Emulator.
 */
import * as fs from 'fs';

export const DIRTY_DOZEN_TEST_CASES = [
  {
    id: 1,
    name: 'Rejects unauthenticated write to /users/{userId}/projects/{projectId}',
    uid: null,
    emailVerified: false,
    path: '/users/userA/projects/proj_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Rejects write when email_verified is false',
    uid: 'userA',
    emailVerified: false,
    path: '/users/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Rejects cross-user PII read on /users/userA by userB',
    uid: 'userB',
    emailVerified: true,
    path: '/users/userA',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Rejects blanket list query on /users collection',
    uid: 'userA',
    emailVerified: true,
    path: '/users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Rejects ownerId spoofing on project creation',
    uid: 'userA',
    emailVerified: true,
    path: '/users/userA/projects/proj_1',
    operation: 'create',
    payloadOverride: { ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Rejects shadow/ghost field injection (e.g., isAdmin: true)',
    uid: 'userA',
    emailVerified: true,
    path: '/users/userA/projects/proj_1',
    operation: 'update',
    payloadOverride: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Rejects orphaned project create without existing parent /users/{userId}',
    uid: 'userNoProfile',
    emailVerified: true,
    path: '/users/userNoProfile/projects/proj_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Rejects invalid document ID characters (ID poisoning)',
    uid: 'userA',
    emailVerified: true,
    path: '/users/userA/projects/invalid$project id',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Rejects oversized string payload exceeding boundary limits',
    uid: 'userA',
    emailVerified: true,
    path: '/users/userA/projects/proj_1',
    operation: 'update',
    payloadOverride: { name: 'X'.repeat(250) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Rejects client-forged createdAt timestamp != request.time',
    uid: 'userA',
    emailVerified: true,
    path: '/users/userA/projects/proj_1',
    operation: 'create',
    payloadOverride: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Rejects mutation of immutable ownerId or createdAt during update',
    uid: 'userA',
    emailVerified: true,
    path: '/users/userA/projects/proj_1',
    operation: 'update',
    payloadOverride: { createdAt: '2026-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Rejects equipment array type poisoning with non-map elements',
    uid: 'userA',
    emailVerified: true,
    path: '/users/userA/projects/proj_1',
    operation: 'update',
    payloadOverride: { customEquipmentPackages: ['not_a_map'] },
    expected: 'PERMISSION_DENIED',
  },
] as const;

export function verifyRulesFilePresent(): boolean {
  return fs.existsSync('firestore.rules');
}
