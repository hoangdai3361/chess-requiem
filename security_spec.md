# Chess Requiem Online Multiplayer — Security Specification (Phase 0)

## 1. Data Invariants
1. **Unique Username Reservation:** A document at `/usernames/{normalizedName}` can only be created once, must have `uid == request.auth.uid`, must be atomically paired with `/users/{request.auth.uid}` via `existsAfter`, and can never be updated or deleted.
2. **Owner-Isolated Profiles:** `/users/{uid}` is readable and writable strictly by `request.auth.uid == uid`, stores zero PII (only gaming display name), and cannot be listed.
3. **Race-Free Matchmaking Queue:** `/matchmaking_queue/{uid}` can only be created/deleted by `request.auth.uid == uid`. Another signed-in player may ONLY transition a `'waiting'` ticket to `'matched'` by atomically creating a valid `/matches/{matchId}` document in the same transaction (`existsAfter`) where both players are participants. Only `'waiting'` tickets are listable.
4. **Invite-Only Private Rooms:** `/rooms/{roomCode}` is never listable (`allow list: if false`). Only the host can create or cancel; a non-host guest can only transition `'open'` -> `'started'` while atomically creating `/matches/{matchId}`.
5. **Participant-Only Live Matches:** `/matches/{matchId}` is readable (`get`) and writable strictly by `whiteUid` or `blackUid`. Gameplay moves require `request.auth.uid` to match `activeTurn`, strictly increment `stateVersion` by `+1`, and preserve immutable match metadata (`id`, `mode`, `matchSeed`, `whiteUid`, `blackUid`, `players`, `createdAt`).
6. **Terminal State Locking:** Once `matches/{matchId}.status == 'finished'`, `status`, `outcome`, `winner`, `stateVersion`, `stateSnapshot`, `clocks`, and `activeTurn` are permanently immutable. Only rematch negotiation (`rematchOffers`, `rematchMatchId` while null) is permitted after match end.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Username Hijack (Update):** Attacker attempts `update` on `/usernames/gojo` to change `uid` to attacker's UID -> `PERMISSION_DENIED`.
2. **Username Overwrite (Duplicate Create):** Attacker attempts `create` on existing `/usernames/gojo` -> `PERMISSION_DENIED`.
3. **Username Identity Spoofing:** Attacker creates `/usernames/sukuna` with `uid: "victim_uid"` -> `PERMISSION_DENIED`.
4. **Orphaned Username Write:** Attacker creates `/usernames/saitama` without atomically creating `/users/{uid}` -> `PERMISSION_DENIED`.
5. **Profile Snooping (Blanket Read):** Attacker attempts `get` or `list` on `/users/victim_uid` -> `PERMISSION_DENIED`.
6. **Shadow Ghost Field Injection:** Attacker creates `/users/{uid}` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **ID Poisoning:** Attacker writes `/matches/` with a 200-char ID containing special characters `../admin` -> `PERMISSION_DENIED`.
8. **Queue Forgery:** Attacker updates another player's `/matchmaking_queue/{victimUid}` to `status: 'matched'` pointing to a nonexistent `matchId` -> `PERMISSION_DENIED`.
9. **Third-Party Match Tampering:** Non-participant attempts `get` or `update` on `/matches/{matchId}` -> `PERMISSION_DENIED`.
10. **Out-of-Turn Move Injection:** Black attempts a move update on `/matches/{matchId}` while `activeTurn == 'w'` -> `PERMISSION_DENIED`.
11. **Version Replay / Skip:** Active player submits `stateVersion: existing.stateVersion + 5` -> `PERMISSION_DENIED`.
12. **Terminal Outcome Tampering:** Loser attempts to update `winner` or `status` back to `'playing'` after `status == 'finished'` -> `PERMISSION_DENIED`.
