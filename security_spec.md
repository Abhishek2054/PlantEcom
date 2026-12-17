# Security Specification & Payload-First TDD — Kuroda Atelier

## 1. Data Invariants
1. **Owner-Scoped Carts**: `/users/{userId}/cartItems/{itemId}` can only be read, created, updated, or deleted by the verified user matching `userId` (`request.auth.uid == userId && request.auth.token.email_verified == true`), with `quantity` bounded between `1` and `20`.
2. **PII Isolation**: Customer shipping details (`fullName`, `email`, `phone`, `address`, `city`, `postalCode`, `country`) are stored strictly in `/users/{userId}/private/contact` and `/orders/{orderId}`, never readable by other signed-in users or unauthenticated guests.
3. **Atomic Order Creation & Parent Gate**: `/orders/{orderId}/items/{itemId}` cannot exist without its parent `/orders/{orderId}` belonging to `request.auth.uid` (verified via `getAfter()` on create and `get()` on read).
4. **Immutable Financial & Identity Fields**: `userId`, `orderNumber`, `paymentReference`, `subtotalCents`, `shippingCents`, `taxCents`, `totalCents`, and `createdAt` cannot be modified after order creation.
5. **Terminal State Locking**: Once an order reaches `delivered` or `cancelled`, non-admin users cannot mutate its status or fields.
6. **Privilege Escalation Prevention**: Users cannot assign themselves admin privileges (`admins/{adminId}` denies all client writes) or attach unallowed role/shadow fields to `/users/{userId}`.
7. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Order Read**: Guest queries `/orders` (`list` without auth).
2. **Cross-User Order Read**: User B attempts `get` on `/orders/{userAOrderId}`.
3. **Order Identity Spoofing**: User A creates `/orders/ord_1` with `userId: "user_b"`.
4. **Shadow Field Injection on Profile**: User A creates `/users/userA` with `{ displayName: "Ken", isAdmin: true }`.
5. **Unverified Email Write**: Authenticated user with `email_verified: false` creates `/users/{uid}/cartItems/item_1`.
6. **Client-Spoofed Timestamp**: User A creates `/orders/ord_2` with `createdAt: new Date("2020-01-01")`.
7. **Orphaned Order Line Item**: User A creates `/orders/fake_order/items/item_1` without creating `/orders/fake_order` in the same batch.
8. **Cart Quantity Overflow**: User A sets `quantity: 500` in `/users/{uid}/cartItems/item_1`.
9. **Post-Payment Total Tampering**: User A updates `/orders/{orderId}` to change `totalCents` from `34000` to `100`.
10. **Terminal Order Reversal**: User A updates `/orders/{orderId}` where `status == "delivered"` back to `"confirmed"`.
11. **ID Poisoning**: User A writes to `/users/{uid}/cartItems/invalid$id!with/slashes` or >128 chars.
12. **Catalog Write by Non-Admin**: Customer attempts to create or discount a product in `/products/prod_1`.
