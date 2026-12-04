# Mini Shop Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is strictly denied (`allow read, write: if false;`).
2. **Verified & Scoped Identity**: Privileged writes require either the bootstrapped email admin (`email_verified == true && email == 'phonethipkhommavong@gmail.com'`), the primary phone admin (`sign_in_provider == 'password' && email == 'p.02097315462@member.minishop.app'`), or an entry in `/admins/{uid}`. Customer self-owned paths (`/users/{uid}`, `/users/{uid}/private/profile`, `/users/{uid}/state/workspace`, `/orders/{orderId}`, and `/chats/{chatId}` where `ownerUid == request.auth.uid`) accept either verified email accounts (`email_verified == true`) or Firebase Email/Password phone-mapped accounts strictly matching `^p\.[0-9]{8,15}@member\.minishop\.app$` (`sign_in_provider == 'password'`).
3. **PII Isolation**: Phone numbers, shipping addresses, and linked bank accounts live exclusively in `/users/{userId}/private/{docId}` and are readable/writable only by `request.auth.uid == userId` (with Master Gate verification of parent `/users/{userId}`) or an authorized admin.
4. **Bounded Collections & Arrays**: `addresses.size() <= 3`, `bankAccounts.size() <= 1`, `cart.size() <= 50`, `notifications.size() <= 50`, `items.size() <= 50`, `messages.size() <= 200`.
5. **Immutable Identity & Timestamps**: `uid`, `ownerUid`, `customerId`, `orderId`, `sessionId`, and `createdAt` cannot be modified after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
6. **Payment Integrity**: Customers can create orders ONLY in `pending_payment` / `ລໍຖ້າຊຳລະ` / `waiting` state and can NEVER self-approve payment (`paymentStatus: 'ຈ່າຍແລ້ວ'` or `paymentApprovalState: 'approved'`). Only Admin (`phonethipkhommavong@gmail.com` or phone `02097315462`) can approve/reject payments or modify tracking/cancelled/completed outcomes.
7. **Terminal State Locking**: Once an order reaches `delivered` or `cancelled`, non-admin users cannot alter status or payment fields (on `delivered`, customer may only attach a review once).
8. **Secure List Queries**: Listing `/orders`, `/chats`, and `/users` enforces `isRootAdmin()` (token claims only, zero `get()`/`exists()`) or `resource.data.ownerUid == request.auth.uid` with zero DB reads inside `allow list`.
9. **Real-Time Live Chat Ownership**: Customers may only read, create, and append messages/feedback to `/chats/{chatId}` where `ownerUid == request.auth.uid`; Admin (`isRootAdmin()` / `isAdmin()`) may list all chat rooms, read any room, accept/close sessions, and reply in real time.
10. **Global Vouchers & Atomic Redemption**: `/vouchers/{voucherId}` is readable by all signed-in users so every customer account can claim or redeem codes created by Admin; only Admin may create, edit, or delete vouchers; authenticated customers may only increment `usedCount` by exactly `+1` while `status == 'active'` and `usedCount < maxUses` (modifying only `['usedCount', 'updatedAt']`).
11. **Store Credit Monotonicity**: Customers may deduct their own `storeCreditBalance` during checkout (`0 <= incoming().storeCreditBalance <= existing().storeCreditBalance`) and log the deduction in `storeCreditHistory`, but can NEVER increase their own `storeCreditBalance`; only Admin can grant or top up store credit.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User Create**: Creating `/users/{uid}` with an extra ghost field `isAdmin: true`. -> MUST BE `PERMISSION_DENIED`.
2. **Email Spoofing Attack**: Reading `/orders` with `email: 'phonethipkhommavong@gmail.com'` while `email_verified: false`. -> MUST BE `PERMISSION_DENIED`.
3. **PII Blanket Read**: User B attempting `get` on `/users/userA/private/profile`. -> MUST BE `PERMISSION_DENIED`.
4. **Owner Spoofing on Order Create**: User A creating `/orders/ORD-1` with `ownerUid: 'userB'`. -> MUST BE `PERMISSION_DENIED`.
5. **Self-Approving Payment on Create**: User A creating `/orders/ORD-2` with `total: 50000` and `paymentStatus: 'ຈ່າຍແລ້ວ'` or `fulfillmentStage: 'paid'`. -> MUST BE `PERMISSION_DENIED`.
6. **Self-Approving Payment on Update**: User A updating their own pending order to `paymentStatus: 'ຈ່າຍແລ້ວ'` and `paymentApprovalState: 'approved'`. -> MUST BE `PERMISSION_DENIED`.
7. **Address Array Limit Bypass**: User A saving 4 addresses in `/users/{uid}/private/profile` (max is 3). -> MUST BE `PERMISSION_DENIED`.
8. **Bank Account Array Limit Bypass**: User A saving 2 bank accounts in `/users/{uid}/private/profile` (max is 1). -> MUST BE `PERMISSION_DENIED`.
9. **Path ID Poisoning**: Creating `/orders/invalid$id/../../hack` or `/chats/bad$id` or `/vouchers/bad$id`. -> MUST BE `PERMISSION_DENIED`.
10. **Immutable Timestamp Tampering**: Updating `/orders/ORD-1`, `/chats/chat-1`, or `/vouchers/vch-1` with a forged client timestamp (`updatedAt != request.time`) or modifying `createdAt`. -> MUST BE `PERMISSION_DENIED`.
11. **Terminal State Re-opening**: Customer attempting to update `fulfillmentStage` on a `cancelled` or `delivered` order back to `pending_payment`. -> MUST BE `PERMISSION_DENIED`.
12. **Cross-Customer Chat Snooping / Hijacking**: Non-admin Customer B attempting `get`, `list`, or `update` on Customer A's `/chats/{chatId}` where `ownerUid != request.auth.uid`. -> MUST BE `PERMISSION_DENIED`.
13. **Store Credit Self-Inflation**: Non-admin Customer A updating `/users/userA/private/profile` with `storeCreditBalance: existing().storeCreditBalance + 500000`. -> MUST BE `PERMISSION_DENIED`.
14. **Voucher Tampering / Over-Redemption**: Non-admin Customer A modifying `discountAmount`, `maxUses`, or `usedCount: existing().usedCount - 1` (or redeeming when `usedCount >= maxUses`) on `/vouchers/{voucherId}`. -> MUST BE `PERMISSION_DENIED`.
