# Security Specification — Wortwelten Online Sync (Highscores, Basiswortschatz, Spieler-Vokabeln & Statistik)

## 1. Data Invariants

### Highscores (`/highscores/{scoreId}`)
1. **Authenticated Writes**: Every write (`create`, `update`, `delete`) requires `request.auth != null` (supporting Firebase Anonymous Auth and Google Sign-In).
2. **Deterministic Slot Partitioning**: `scoreId` must match `^(dungeon|underwater|xenon)_p[a-z0-9]+$` and start with `${game}_p`.
3. **Strict Schema & Bounds**: Exact keys `['ownerUid', 'playerName', 'game', 'score', 'isPublic', 'createdAt', 'updatedAt']`; `playerName` 1..30 chars; `score` int `0..100000000`; `isPublic == true`.
4. **Immutable Fields & Temporal Integrity**: `ownerUid`, `game`, `isPublic`, `createdAt` are immutable; `createdAt`/`updatedAt` must equal `request.time`.
5. **Monotonic Score Updates**: Updates may only mutate `['playerName', 'score', 'updatedAt']` with `incoming().score > existing().score`.
6. **Public Read Boundary**: Reads (`get`, `list`) require `resource.data.isPublic == true` (or `ownerUid == request.auth.uid` or admin). Zero PII stored.

### Central Base Vocabulary (`/baseVocabulary/{wordId}`)
7. **Verified Admin-Only Central Writes**: Only the verified Google admin (`request.auth.token.email == 'ahuf77@gmail.com' && request.auth.token.email_verified == true`) can `create`, `update`, or `delete` entries in `/baseVocabulary`.
8. **Strict Schema & Bounds**: Exact keys `['german', 'english', 'isActive', 'updatedBy', 'createdAt', 'updatedAt']`; `german` and `english` 1..60 chars; `isActive == true`; `updatedBy == request.auth.uid`.
9. **Immutable Entry Date & Temporal Integrity**: `createdAt` is immutable after creation (`== request.time` on create); `updatedAt == request.time` on create and update. Updates may only affect `['german', 'english', 'updatedBy', 'updatedAt']`.
10. **Public Active Read Boundary**: Reads (`get`, `list`) only expose `resource.data.isActive == true` (or admin).

### Online Player Profiles (`/playerProfiles/{profileId}`)
11. **Zero-PII Shared Profile Slot**: `profileId` must match `^p[a-z0-9]+$` (2..40 chars). Only nickname (`displayName` 1..30 chars, `normalizedName` 1..30 chars), `ownerUid`, `isShared: true`, `createdAt`, and `updatedAt` are stored.
12. **Authenticated Access & Immutability**: All reads/writes require `isSignedIn()`. `ownerUid`, `normalizedName`, `isShared`, and `createdAt` are immutable on update; `createdAt`/`updatedAt` enforce `request.time`.

### Online Player Vocabulary (`/playerProfiles/{profileId}/words/{wordId}`)
13. **Master Gate**: Every read and write checks that parent `/playerProfiles/{profileId}` exists and is accessible (`isShared == true || ownerUid == request.auth.uid || isAdmin()`).
14. **Strict Schema & Immutable Entry Date (`createdAt`)**: Exact keys `['profileId', 'ownerUid', 'german', 'english', 'isActive', 'createdAt', 'updatedAt']`; `profileId == profileId` path variable; `german`/`english` 1..60 chars; `createdAt == request.time` on create and strictly immutable on update; `updatedAt == request.time`.
15. **Action-Scoped Updates**: Non-admin updates may only modify `['german', 'english', 'updatedAt']`.

### Online Learning Statistics (`/playerProfiles/{profileId}/stats/{wordId}`)
16. **Master Gate & Path Binding**: Requires parent profile existence/access, `data.profileId == profileId`, and `data.wordId == wordId`.
17. **Strict Schema, Bounds & Monotonic Counters**: Exact keys `['profileId', 'wordId', 'ownerUid', 'right', 'wrong', 'category', 'correctStreak', 'isActive', 'firstSeenAt', 'updatedAt']`; `right`/`wrong` int `0..1000000`; `category` in `['nochNicht', 'soLala', 'sicher']`; `correctStreak` int `0..2`; `firstSeenAt` immutable (`== request.time` on create); non-admin updates only touch `['right', 'wrong', 'category', 'correctStreak', 'updatedAt']` with `incoming().right >= existing().right && incoming().wrong >= existing().wrong`.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Profile / Word / Stat Create**: `request.auth == null` writes to `/playerProfiles/p123`, `/playerProfiles/p123/words/w1`, or `/playerProfiles/p123/stats/starter-0`.
2. **Orphaned Word / Stat Write (Master Gate Bypass)**: Writing `/playerProfiles/p999missing/words/w1` or `/playerProfiles/p999missing/stats/starter-0` when `/playerProfiles/p999missing` does not exist.
3. **UID Spoofing on Create**: User `uid1` creates a profile, word, or stat with `ownerUid: "uid2"`.
4. **Ghost / Shadow Field Injection**: Creating or updating a word or stat with an extra field (`isAdmin: true` or `extra: 1`).
5. **ID Poisoning**: Invalid `profileId` (`../bad`, `invalid_slot`) or `wordId` > 128 chars or containing `$`.
6. **Oversized String**: `german` or `english` > 60 chars, or `displayName` > 30 chars.
7. **Path Mismatch Injection**: Creating `/playerProfiles/pabc/words/w1` with `profileId: "pother"`, or `/playerProfiles/pabc/stats/w1` with `wordId: "w2"`.
8. **Client-Spoofed Entry Date (`createdAt`)**: Sending a backdated `new Date(0)` for `createdAt` or `firstSeenAt` instead of `serverTimestamp()`.
9. **Entry Date Mutation**: Attempting to alter `createdAt` during a word update.
10. **Invalid Stat Category or Out-of-Bounds Streak**: Writing `category: "mastered"` or `correctStreak: 5` or `right: -1`.
11. **Stat Counter Downgrade**: Non-admin updating `right` from `5` down to `1` or `wrong` from `3` down to `0`.
12. **Admin Email Spoofing (Unverified)**: Attacker with `email: "ahuf77@gmail.com"` and `email_verified: false` writing `/baseVocabulary/starter-0`.
