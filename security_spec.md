# Saltline Multiplayer Security Specification

## 1. Data Invariants
1. A player's private account (`/players/{uid}`) containing `email` and `saveData` can only be read, created, updated, or deleted by the authenticated owner (`request.auth.uid == uid`). Collection listing is denied.
2. Public player directory entries (`/publicProfiles/{uid}`) never contain PII (`email`, phone numbers, addresses). Only the owner can write their own profile document; authenticated players can read.
3. Live presence (`/presence/{uid}`) only exposes non-PII world state (`x`, `y`, `z`, `yaw`, `inCar`, `inBed`, `inHouse`, `displayName`, `avatarColor`, `activeBubble`). Only the owner can update or delete their own presence doc, and `list` requires `resource.data.online == true`.
4. Phone messages (`/messages/{messageId}`) are immutable once created. `senderUid` must equal `request.auth.uid`, `createdAt` must equal `request.time`, and only messages broadcast to `'all'` or sent by/to the current user can be read or listed.
5. Every string field enforces strict `.size()` bounds; every ID matches `^[a-zA-Z0-9_\-]+$`; every timestamp enforces `request.time`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Reading another user's `/players/{otherUid}` document -> `PERMISSION_DENIED`
2. Listing `/players` collection -> `PERMISSION_DENIED`
3. Creating `/players/{uid}` with `uid: otherUid` (identity spoof) -> `PERMISSION_DENIED`
4. Updating `/players/{uid}` with an undeclared ghost field (`isAdmin: true`) -> `PERMISSION_DENIED`
5. Updating `/players/{uid}` altering `createdAt` -> `PERMISSION_DENIED`
6. Writing `/players/{uid}` with `money: -500` or `money: 1e15` -> `PERMISSION_DENIED`
7. Creating `/publicProfiles/{uid}` containing an `email` field (PII leak) -> `PERMISSION_DENIED`
8. Listing `/presence` without `where('online', '==', true)` -> `PERMISSION_DENIED`
9. Updating another player's `/presence/{otherUid}` position -> `PERMISSION_DENIED`
10. Sending a `/messages/{id}` with `senderUid: otherUid` -> `PERMISSION_DENIED`
11. Sending a `/messages/{id}` with a 500-character `text` or forged past `createdAt` -> `PERMISSION_DENIED`
12. Reading a direct message (`recipientUid: userA`) as `userC` -> `PERMISSION_DENIED`
