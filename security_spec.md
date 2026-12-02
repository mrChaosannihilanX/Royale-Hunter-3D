# Security Specification — Vânătoarea Regală 3D

## Data Invariants
1. **Private Save Isolation**: `/users/{userId}` can ONLY be read, created, updated, or deleted by the verified authenticated user whose `request.auth.uid == userId` and `data.ownerId == request.auth.uid`. Zero PII is stored in `/leaderboard/{userId}`.
2. **Leaderboard Integrity**: `/leaderboard/{userId}` documents contain strictly non-PII display metrics (`uid`, `isPublic`, `displayName`, `trophies`, `accountLevel`, `wins`, `bestDungeonFloor`, `favoriteHeroId`, `awakenedCount`, `createdAt`, `updatedAt`). Only the owner (`request.auth.uid == userId`) can create/update their own entry, and list queries MUST filter `isPublic == true`.
3. **Immutable Ownership & Temporal Integrity**: `ownerId`, `uid`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
4. **Strict Keys & Size Bounds**: No shadow fields allowed (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update). All strings, arrays, and maps are strictly bounded against Denial-of-Wallet attacks.

## The Dirty Dozen Adversarial Payloads (All MUST return PERMISSION_DENIED)
1. **Cross-user private save read**: User B attempts `get(/users/userA)`.
2. **Identity spoofing on save create**: User A creates `/users/userA` with `ownerId: "userB"`.
3. **Shadow field injection on save**: User A writes `/users/userA` with extra field `isAdmin: true`.
4. **Unverified email write**: Authenticated user with `email_verified: false` writes `/users/userA`.
5. **Client timestamp forgery**: User A sets `updatedAt` to a past client timestamp instead of `request.time`.
6. **Immutable field mutation**: User A attempts to change `createdAt` or `ownerId` during update.
7. **ID poisoning**: User A attempts to create `/users/../../invalid$id` or 200-char ID.
8. **Array flooding (DoW)**: User A sends `ownedAuraIds` with 500 elements.
9. **String flooding (DoW)**: User A sends `displayName` of 500 characters on `/leaderboard/userA`.
10. **Leaderboard spoofing**: User A tries to update `/leaderboard/userB`.
11. **PII injection on leaderboard**: User A adds `email: "a@b.com"` to `/leaderboard/userA`.
12. **Blanket unauthenticated list**: Unauthenticated client attempts `list(/users)` or `list(/leaderboard)` without `isPublic == true`.
