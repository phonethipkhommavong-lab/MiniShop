/**
 * Phase 0 Payload-First Security Test Specification for Mini Shop Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads must be denied by firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: {
    uid: string | null;
    email?: string;
    email_verified?: boolean;
  };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on User Create (isAdmin ghost key)',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'create',
    path: '/users/userA',
    payload: {
      uid: 'userA',
      customerId: 'CUS-1001',
      displayName: 'Alice',
      isAdmin: true,
      createdAt: 'SERVER_TIME',
      updatedAt: 'SERVER_TIME',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Spoofing as Bootstrapped Admin',
    actor: {
      uid: 'spoofUid',
      email: 'phonethipkhommavong@gmail.com',
      email_verified: false,
    },
    operation: 'list',
    path: '/orders',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'PII Blanket Read by Non-Owner',
    actor: { uid: 'userB', email: 'b@example.com', email_verified: true },
    operation: 'get',
    path: '/users/userA/private/profile',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity Spoofing on Order Create (ownerUid mismatch)',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'create',
    path: '/orders/MS-10001',
    payload: {
      orderId: 'MS-10001',
      ownerUid: 'userB',
      customerId: 'CUS-1001',
      paymentStatus: 'ລໍຖ້າຊຳລະ',
      fulfillmentStage: 'pending_payment',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Self-Approved Payment on Order Create',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'create',
    path: '/orders/MS-10002',
    payload: {
      orderId: 'MS-10002',
      ownerUid: 'userA',
      paymentStatus: 'ຈ່າຍແລ້ວ',
      paymentApprovalState: 'approved',
      fulfillmentStage: 'paid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Customer Self-Approving Pending Order via Update',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'update',
    path: '/orders/MS-10003',
    payload: {
      paymentStatus: 'ຈ່າຍແລ້ວ',
      paymentApprovalState: 'approved',
      fulfillmentStage: 'paid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Address Array Limit Bypass (4 addresses > max 3)',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'update',
    path: '/users/userA/private/profile',
    payload: {
      addresses: [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Bank Account Limit Bypass (2 accounts > max 1)',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'update',
    path: '/users/userA/private/profile',
    payload: {
      bankAccounts: [{ id: 'b1' }, { id: 'b2' }],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path Variable Poisoning (invalid characters / oversized ID)',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'create',
    path: '/orders/invalid$id!999',
    payload: { orderId: 'invalid$id!999', ownerUid: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Forged Client Timestamp / Modifying Immutable createdAt',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'update',
    path: '/users/userA',
    payload: {
      displayName: 'New Name',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Terminal State Re-opening (changing cancelled/delivered stage)',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'update',
    path: '/orders/MS-10004',
    payload: {
      fulfillmentStage: 'pending_payment',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthorized Customer Overwriting Admin Receiving Bank QR',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    operation: 'update',
    path: '/settings/receiving_bank',
    payload: {
      accountName: 'ATTACKER',
      accountNumber: '9999999999',
    },
    expected: 'PERMISSION_DENIED',
  },
];
