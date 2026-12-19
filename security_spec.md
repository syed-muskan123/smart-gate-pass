# Smart Gate Pass — Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity**: Every user document `/users/{userId}` belongs strictly to `request.auth.uid`. Normal registration can only create `role: "student"`. Only the bootstrapped admin (`syedmuskan126@gmail.com` with `email_verified == true`) or existing admin documents can assign `faculty` or `security` roles.
2. **Gate Pass Ownership & Initial State**: A student creating `/gatePasses/{requestId}` must set `studentUid == request.auth.uid` and `status == "Pending"`, with `createdAt == request.time` and `updatedAt == request.time`.
3. **Workflow State Machine**:
   - `Pending` -> `Approved` (Faculty or Admin only; must generate `passId` and `verificationToken`).
   - `Pending` -> `Rejected` (Faculty or Admin only).
   - `Approved` -> `Exited` (Security or Admin only; records `exitedAt == request.time`).
   - Terminal states (`Rejected`, `Exited`) cannot be reverted or re-exited.
4. **PII Isolation**: User profiles (`/users/{userId}`) and gate pass `parentContact` fields are never readable via blanket `isSignedIn()`. Students may only read their own requests; only authorized Faculty, Security, or Admin can read across requests.
5. **Anti-Shadow-Field Enforcement**: All `create` operations enforce `keys().hasAll(...) && keys().hasOnly(...)`; all `update` operations enforce `affectedKeys().hasOnly(...)` inside named action branches.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Role Self-Escalation**: Student creates `/users/{uid}` with `role: "faculty"` -> DENIED.
2. **Profile Role Tampering**: Student updates `/users/{uid}` changing `role` to `"security"` -> DENIED.
3. **Spoofed Student Submission**: Student A submits `/gatePasses/REQ-1` with `studentUid: "student-B"` -> DENIED.
4. **Pre-Approved Submission**: Student submits `/gatePasses/REQ-1` with `status: "Approved"` -> DENIED.
5. **Shadow Ghost Field**: Student submits `/gatePasses/REQ-1` with extra `isVerified: true` -> DENIED.
6. **Unverified Email Bypass**: Unverified token (`email_verified == false`) attempts create/update -> DENIED.
7. **Student Self-Approval**: Student updates own `REQ-1` from `Pending` to `Approved` -> DENIED.
8. **State Shortcutting**: Security tries to move `Pending` request directly to `Exited` -> DENIED.
9. **Double-Exit Replay**: Security tries to update an `Exited` pass again -> DENIED.
10. **PII Blanket Read**: Student A runs `get(/users/student-B)` or `list(/gatePasses)` without `studentUid == uid` filter -> DENIED.
11. **Client Timestamp Forgery**: Payload passes backdated client `createdAt` instead of `request.time` -> DENIED.
12. **ID Poisoning**: Write to `/gatePasses/` with 500-char ID or invalid characters -> DENIED.
