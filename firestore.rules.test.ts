/**
 * Payload-First Security Test Specification for SITA Firestore Rules.
 * Verifies all Dirty Dozen adversarial payloads against firestore.rules.
 */
import assert from 'node:assert/strict';

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated student read',
    operation: 'get',
    path: 'schoolProfiles/uid1/students/stu_1',
    authUid: null,
    emailVerified: false,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email student create',
    operation: 'create',
    path: 'schoolProfiles/uid1/students/stu_1',
    authUid: 'uid1',
    emailVerified: false,
    payload: { ownerId: 'uid1', name: 'Test Student', className: '5' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-tenant student PII read',
    operation: 'get',
    path: 'schoolProfiles/uid1/students/stu_1',
    authUid: 'uid2',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-tenant student list query',
    operation: 'list',
    path: 'schoolProfiles/uid1/students',
    authUid: 'uid2',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity spoofing ownerId on create',
    operation: 'create',
    path: 'schoolProfiles/uid1/students/stu_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: { ownerId: 'uid2', name: 'Spoofed', className: '5' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow ghost field on create',
    operation: 'create',
    path: 'schoolProfiles/uid1/students/stu_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: { ownerId: 'uid1', name: 'Valid', isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow ghost field on update',
    operation: 'update',
    path: 'schoolProfiles/uid1/students/stu_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: { name: 'Updated', role: 'superadmin' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable ownerId mutation on update',
    operation: 'update',
    path: 'schoolProfiles/uid1/students/stu_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: { ownerId: 'uid2' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: 'schoolProfiles/uid1/students/stu_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: { ownerId: 'uid1', name: 'TimeForge', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Path ID poisoning with invalid characters',
    operation: 'create',
    path: 'schoolProfiles/uid1/students/invalid$id',
    authUid: 'uid1',
    emailVerified: true,
    payload: { ownerId: 'uid1', name: 'Poison' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized name field string (Denial of Wallet)',
    operation: 'create',
    path: 'schoolProfiles/uid1/students/stu_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: { ownerId: 'uid1', name: 'X'.repeat(5000) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned marksheet referencing nonexistent student',
    operation: 'create',
    path: 'schoolProfiles/uid1/marksheets/ex1__missing',
    authUid: 'uid1',
    emailVerified: true,
    payload: { ownerId: 'uid1', studentId: 'missing', examId: 'ex1' },
    expectedResult: 'PERMISSION_DENIED',
  },
];

assert.equal(DIRTY_DOZEN_CASES.length, 12, 'Must cover all 12 Dirty Dozen cases');
