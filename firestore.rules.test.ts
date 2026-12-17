/**
 * Security Rules Verification Spec (Dirty Dozen Test Matrix)
 * Verifies that all 12 adversarial payloads fail against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedResult: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Order List',
    collectionPath: '/orders',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'isSignedIn() is false; orders contain customer shipping PII.',
  },
  {
    id: 2,
    name: 'Cross-User Order Get',
    collectionPath: '/orders/order_of_user_a',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'resource.data.userId != request.auth.uid and caller is not admin.',
  },
  {
    id: 3,
    name: 'Order Identity Spoofing',
    collectionPath: '/orders/order_spoof',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'isValidOrder checks incoming().userId == request.auth.uid.',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on User Profile',
    collectionPath: '/users/user_a',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'keys().hasOnly(["displayName", "createdAt", "updatedAt"]) rejects isAdmin.',
  },
  {
    id: 5,
    name: 'Unverified Email Cart Mutation',
    collectionPath: '/users/user_a/cartItems/item_1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'isVerifiedUser() enforces request.auth.token.email_verified == true.',
  },
  {
    id: 6,
    name: 'Client-Spoofed Order Timestamp',
    collectionPath: '/orders/order_backdated',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'Temporal integrity requires incoming().createdAt == request.time.',
  },
  {
    id: 7,
    name: 'Orphaned Order Line Item',
    collectionPath: '/orders/nonexistent_order/items/item_1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'getAfter(/databases/$(database)/documents/orders/$(orderId)) requires parent order in same batch.',
  },
  {
    id: 8,
    name: 'Cart Quantity Overflow',
    collectionPath: '/users/user_a/cartItems/item_1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'isValidCartItem bounds quantity between 1 and 20.',
  },
  {
    id: 9,
    name: 'Order Total Tampering',
    collectionPath: '/orders/order_of_user_a',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'Customer update action only permits affectedKeys().hasOnly(["status", "updatedAt"]) on confirmed orders.',
  },
  {
    id: 10,
    name: 'Terminal State Reversal',
    collectionPath: '/orders/delivered_order',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'Non-admin updates are rejected once existing().status in ["delivered", "cancelled"].',
  },
  {
    id: 11,
    name: 'Path ID Poisoning',
    collectionPath: '/users/user_a/cartItems/bad_id$!@#',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'isValidId(itemId) enforces ^[a-zA-Z0-9_\\-]+$ and size <= 128.',
  },
  {
    id: 12,
    name: 'Non-Admin Product Catalog Write',
    collectionPath: '/products/monolith-lamp',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'Product mutations strictly require isAdmin().',
  },
];
