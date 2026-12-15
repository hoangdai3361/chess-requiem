import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAPACITY_BANNER_TIMEOUT_MS,
  createRtdbLifecycleController,
  IDLE_HIDDEN_RELEASE_MS,
  IDLE_NO_INPUT_RELEASE_MS,
  isProtectedFromIdleDisconnect,
  RTDB_CAPACITY_FULL_MESSAGE,
  RtdbContextSnapshot,
  shouldEnterOnlineContext,
  waitForRtdbConnected,
} from './rtdbConnection';
import {
  deriveLocalPlayerActivityStatus,
  getPlayerStatusDisplay,
  LivePresencePlayer,
  mergePublicAndPresencePlayers,
  resolvePlayerActivityStatus,
} from './presence';
import { mergeIncomingMatchInvites } from './matchmaking';
import { PlayerActivityStatus, PrivateRoomDoc } from './types';

interface FakeTimer {
  id: number;
  runAt: number;
  cb: () => void;
  cleared: boolean;
}

function createTestHarness(opts?: {
  initialVisibility?: 'visible' | 'hidden';
  initialBrowserOnline?: boolean;
}) {
  let now = 0;
  let nextId = 1;
  const timers: FakeTimer[] = [];
  let visibility: 'visible' | 'hidden' = opts?.initialVisibility ?? 'visible';
  let browserOnline = opts?.initialBrowserOnline ?? true;
  let goOnlineCount = 0;
  let goOfflineCount = 0;

  const controller = createRtdbLifecycleController({
    goOnline: () => {
      goOnlineCount += 1;
    },
    goOffline: () => {
      goOfflineCount += 1;
    },
    isBrowserOnline: () => browserOnline,
    getVisibilityState: () => visibility,
    setTimer: (cb, ms) => {
      const id = nextId++;
      timers.push({ id, runAt: now + ms, cb, cleared: false });
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimer: (rawId) => {
      const id = rawId as unknown as number;
      const found = timers.find((t) => t.id === id);
      if (found) found.cleared = true;
    },
  });

  const advanceBy = (ms: number) => {
    const target = now + ms;
    while (true) {
      const due = timers
        .filter((t) => !t.cleared && t.runAt <= target)
        .sort((a, b) => a.runAt - b.runAt || a.id - b.id)[0];
      if (!due) break;
      due.cleared = true;
      now = due.runAt;
      due.cb();
    }
    now = target;
  };

  return {
    controller,
    advanceBy,
    setVisibility(next: 'visible' | 'hidden') {
      visibility = next;
      controller.handleVisibilityChange(next);
    },
    setBrowserOnline(next: boolean) {
      browserOnline = next;
      controller.handleBrowserOnlineChange(next);
    },
    counts: () => ({ goOnlineCount, goOfflineCount }),
  };
}

function makeCtx(overrides: Partial<RtdbContextSnapshot> = {}): RtdbContextSnapshot {
  return {
    isSignedIn: true,
    activeTab: 'new_game',
    newGameSubTab: 'bot',
    hasOnlineMatch: false,
    hasActiveOnlineMatch: false,
    isSearchingQueue: false,
    hasActiveRoom: false,
    hasPendingRoomCode: false,
    ...overrides,
  };
}

test('signed-out visitors stay offline (0 RTDB connections)', () => {
  assert.equal(shouldEnterOnlineContext(makeCtx({ isSignedIn: false, newGameSubTab: 'online' })), false);
  assert.equal(shouldEnterOnlineContext(makeCtx({ isSignedIn: false, newGameSubTab: 'bot' })), false);
  assert.equal(shouldEnterOnlineContext(makeCtx({ isSignedIn: false, activeTab: 'players' })), false);

  const h = createTestHarness();
  h.controller.updateContext(makeCtx({ isSignedIn: false, newGameSubTab: 'bot' }));
  h.controller.updateContext(makeCtx({ isSignedIn: false, newGameSubTab: 'online' }));
  assert.equal(h.counts().goOnlineCount, 0);
  assert.equal(h.controller.getState().rtdbRequestedOnline, false);
});

test('signed-in user stays online during Bot Match and menus, disconnecting only on idle or sign-out', () => {
  const h = createTestHarness();

  // Signed in on Bot Play -> connects to RTDB (shows Online / In Bot Match)
  h.controller.updateContext(makeCtx({ isSignedIn: true, activeTab: 'new_game', newGameSubTab: 'bot' }));
  assert.equal(h.counts().goOnlineCount, 1);
  assert.equal(h.counts().goOfflineCount, 0);
  assert.equal(h.controller.getState().rtdbRequestedOnline, true);

  // Switching between Online Play, Players, and Bot Play does NOT disconnect
  h.controller.updateContext(makeCtx({ isSignedIn: true, activeTab: 'new_game', newGameSubTab: 'online' }));
  h.controller.updateContext(makeCtx({ isSignedIn: true, activeTab: 'new_game', newGameSubTab: 'bot' }));
  h.controller.updateContext(makeCtx({ isSignedIn: true, activeTab: 'players' }));
  assert.equal(h.counts().goOnlineCount, 1);
  assert.equal(h.counts().goOfflineCount, 0);
  assert.equal(h.controller.getState().rtdbRequestedOnline, true);

  // Sign out -> goOffline immediately
  h.controller.updateContext(makeCtx({ isSignedIn: false, activeTab: 'players' }));
  assert.equal(h.counts().goOfflineCount, 1);
  assert.equal(h.controller.getState().rtdbRequestedOnline, false);
});

test('idle hidden tab in Online Play lobby auto-releases after 60s and auto-reconnects when visible again', () => {
  const h = createTestHarness();
  h.controller.updateContext(makeCtx({ isSignedIn: true, activeTab: 'new_game', newGameSubTab: 'online' }));
  h.controller.handleConnectionChange(true);
  assert.equal(h.counts().goOnlineCount, 1);

  // Tab hidden -> still online at 59s, released at 60s
  h.setVisibility('hidden');
  h.advanceBy(IDLE_HIDDEN_RELEASE_MS - 1_000);
  assert.equal(h.counts().goOfflineCount, 0);
  assert.equal(h.controller.getState().idleReleased, false);

  h.advanceBy(1_000);
  assert.equal(h.counts().goOfflineCount, 1);
  assert.equal(h.controller.getState().idleReleased, true);
  assert.equal(h.controller.getState().rtdbRequestedOnline, false);

  // Returning tab to visible immediately calls goOnline
  h.setVisibility('visible');
  assert.equal(h.counts().goOnlineCount, 2);
  assert.equal(h.controller.getState().idleReleased, false);
  assert.equal(h.controller.getState().rtdbRequestedOnline, true);
});

test('visible Online Play lobby releases after 5 minutes of no input and wakes on pointerdown/keydown', () => {
  const h = createTestHarness();
  h.controller.updateContext(makeCtx({ isSignedIn: true, activeTab: 'new_game', newGameSubTab: 'online' }));
  h.controller.handleConnectionChange(true);

  // Activity at 4m resets the 5m timer
  h.advanceBy(4 * 60_000);
  h.controller.handleUserActivity();
  h.advanceBy(4 * 60_000);
  assert.equal(h.counts().goOfflineCount, 0);
  assert.equal(h.controller.getState().idleReleased, false);

  // Remaining 1m elapses with no input -> auto-releases at 5m since last activity
  h.advanceBy(60_000);
  assert.equal(h.counts().goOfflineCount, 1);
  assert.equal(h.controller.getState().idleReleased, true);

  // Any pointerdown/keydown wakes RTDB immediately
  h.controller.handleUserActivity();
  assert.equal(h.counts().goOnlineCount, 2);
  assert.equal(h.controller.getState().idleReleased, false);
  assert.equal(h.controller.getState().rtdbRequestedOnline, true);
});

test('never auto-disconnects hidden or idle tabs during an active match, matchmaking queue, or active room', () => {
  const protectedCases: Array<Partial<RtdbContextSnapshot>> = [
    { hasOnlineMatch: true, hasActiveOnlineMatch: true, activeTab: 'history' },
    { isSearchingQueue: true, newGameSubTab: 'online' },
    { hasActiveRoom: true, newGameSubTab: 'online' },
  ];

  for (const overrides of protectedCases) {
    const ctx = makeCtx(overrides);
    assert.equal(isProtectedFromIdleDisconnect(ctx), true);

    const h = createTestHarness();
    h.controller.updateContext(ctx);
    h.controller.handleConnectionChange(true);

    // Hidden for 10 minutes -> must NEVER goOffline
    h.setVisibility('hidden');
    h.advanceBy(10 * 60_000);
    assert.equal(h.counts().goOfflineCount, 0);
    assert.equal(h.controller.getState().idleReleased, false);

    // Visible with no input for 10 minutes -> must NEVER goOffline
    h.setVisibility('visible');
    h.advanceBy(10 * 60_000);
    assert.equal(h.counts().goOfflineCount, 0);
    assert.equal(h.controller.getState().idleReleased, false);
  }
});

test('graceful 100-slot capacity notice appears after 5s when disconnected while navigator.onLine is true and clears on connect', () => {
  assert.equal(
    RTDB_CAPACITY_FULL_MESSAGE,
    'Online servers are currently full (100/100 active players). Try again shortly or play Stockfish 19 offline!'
  );

  const h = createTestHarness({ initialBrowserOnline: true });
  h.controller.updateContext(makeCtx({ isSignedIn: true, activeTab: 'new_game', newGameSubTab: 'online' }));
  h.controller.handleConnectionChange(false);

  // Before 5s -> banner not yet shown
  h.advanceBy(CAPACITY_BANNER_TIMEOUT_MS - 100);
  assert.equal(h.controller.getState().capacityFull, false);

  // At 5s -> banner shown
  h.advanceBy(100);
  assert.equal(h.controller.getState().capacityFull, true);

  // Once .info/connected emits true -> banner clears immediately
  h.controller.handleConnectionChange(true);
  assert.equal(h.controller.getState().capacityFull, false);
});

test('capacity notice is suppressed when browser navigator.onLine is false', () => {
  const h = createTestHarness({ initialBrowserOnline: false });
  h.controller.updateContext(makeCtx({ isSignedIn: true, activeTab: 'new_game', newGameSubTab: 'online' }));
  h.controller.handleConnectionChange(false);

  h.advanceBy(CAPACITY_BANNER_TIMEOUT_MS + 5_000);
  assert.equal(h.controller.getState().capacityFull, false);

  // When browser comes back online and RTDB still fails to connect for 5s -> shows banner
  h.setBrowserOnline(true);
  h.advanceBy(CAPACITY_BANNER_TIMEOUT_MS);
  assert.equal(h.controller.getState().capacityFull, true);
});

test('waitForRtdbConnected resolves true on connect and false on timeout while cleaning up listener', async () => {
  let unsubscribed = false;
  const connected = await waitForRtdbConnected((cb) => {
    setTimeout(() => cb(true), 10);
    return () => {
      unsubscribed = true;
    };
  }, 500);
  assert.equal(connected, true);
  assert.equal(unsubscribed, true);

  let timedOutUnsub = false;
  const timedOut = await waitForRtdbConnected(() => {
    return () => {
      timedOutUnsub = true;
    };
  }, 25);
  assert.equal(timedOut, false);
  assert.equal(timedOutUnsub, true);
});

test('deriveLocalPlayerActivityStatus maps all 5 player activity states with correct precedence', () => {
  assert.equal(
    deriveLocalPlayerActivityStatus({
      hasActiveOnlineMatch: true,
      isCustomOnlineMatch: false,
      hasActiveRoom: false,
      isInBotMatch: true,
      isRtdbOnlineSession: true,
    }),
    'in_match'
  );
  assert.equal(
    deriveLocalPlayerActivityStatus({
      hasActiveOnlineMatch: true,
      isCustomOnlineMatch: true,
      hasActiveRoom: false,
      isInBotMatch: false,
      isRtdbOnlineSession: true,
    }),
    'in_custom_match'
  );
  assert.equal(
    deriveLocalPlayerActivityStatus({
      hasActiveOnlineMatch: false,
      isCustomOnlineMatch: false,
      hasActiveRoom: true,
      isInBotMatch: false,
      isRtdbOnlineSession: true,
    }),
    'in_custom_match'
  );
  assert.equal(
    deriveLocalPlayerActivityStatus({
      hasActiveOnlineMatch: false,
      isCustomOnlineMatch: false,
      hasActiveRoom: false,
      isInBotMatch: true,
      isRtdbOnlineSession: true,
    }),
    'in_bot_match'
  );
  assert.equal(
    deriveLocalPlayerActivityStatus({
      hasActiveOnlineMatch: false,
      isCustomOnlineMatch: false,
      hasActiveRoom: false,
      isInBotMatch: false,
      isRtdbOnlineSession: true,
    }),
    'online'
  );
  // Idle-released or signed-out session -> offline
  assert.equal(
    deriveLocalPlayerActivityStatus({
      hasActiveOnlineMatch: false,
      isCustomOnlineMatch: false,
      hasActiveRoom: false,
      isInBotMatch: true,
      isRtdbOnlineSession: false,
    }),
    'offline'
  );
  assert.equal(
    deriveLocalPlayerActivityStatus({
      hasActiveOnlineMatch: false,
      isCustomOnlineMatch: false,
      hasActiveRoom: false,
      isInBotMatch: false,
      isRtdbOnlineSession: false,
    }),
    'offline'
  );
});

test('resolvePlayerActivityStatus maps live RTDB statuses accurately and defaults missing users to offline', () => {
  const rtdbMap = new Map<string, PlayerActivityStatus>([
    ['u1', 'in_match'],
    ['u2', 'in_custom_match'],
    ['u3', 'online'],
    ['u4', 'in_bot_match'],
  ]);

  assert.equal(resolvePlayerActivityStatus({ uid: 'u1', rtdbStatusByUid: rtdbMap }), 'in_match');
  assert.equal(
    resolvePlayerActivityStatus({ uid: 'u2', rtdbStatusByUid: rtdbMap }),
    'in_custom_match'
  );
  assert.equal(resolvePlayerActivityStatus({ uid: 'u3', rtdbStatusByUid: rtdbMap }), 'online');
  assert.equal(
    resolvePlayerActivityStatus({ uid: 'u4', rtdbStatusByUid: rtdbMap }),
    'in_bot_match'
  );
  assert.equal(resolvePlayerActivityStatus({ uid: 'u5', rtdbStatusByUid: rtdbMap }), 'offline');

  assert.equal(getPlayerStatusDisplay('online').label, 'Online');
  assert.equal(getPlayerStatusDisplay('in_match').label, 'In Match');
  assert.equal(getPlayerStatusDisplay('in_custom_match').label, 'In Custom Match');
  assert.equal(getPlayerStatusDisplay('in_bot_match').label, 'In Bot Match');
  assert.equal(getPlayerStatusDisplay('offline').label, 'Offline');
});

test('mergeIncomingMatchInvites merges RTDB and Firestore invites without duplicates and drops declined/started rooms', () => {
  const makeInvite = (overrides: Partial<PrivateRoomDoc>): PrivateRoomDoc => ({
    roomCode: 'AAA111',
    hostUid: 'host1',
    hostDisplayName: 'Gojo',
    guestUid: null,
    guestDisplayName: null,
    invitedUid: 'me',
    invitedDisplayName: 'Sukuna',
    invitedNormalizedName: 'sukuna',
    mode: 'normal',
    timeControl: 600,
    status: 'open',
    matchId: null,
    customPieces: [],
    customTurn: 'w',
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  });

  const merged = mergeIncomingMatchInvites(
    [
      makeInvite({ roomCode: 'DUP111', hostDisplayName: 'GojoRTDB', updatedAt: 2000 }),
      makeInvite({ roomCode: 'CLOSED', status: 'started', updatedAt: 5000 }),
      makeInvite({ roomCode: 'FILLED', guestUid: 'other', updatedAt: 5000 }),
    ],
    [
      makeInvite({ roomCode: 'DUP111', hostDisplayName: 'GojoFS', updatedAt: 2000 }),
      makeInvite({ roomCode: 'FS_ONLY', hostDisplayName: 'Saitama', updatedAt: 3000 }),
      makeInvite({ roomCode: 'DECLINED', hostDisplayName: 'DIO', updatedAt: 4000 }),
    ],
    new Set(['DECLINED'])
  );

  assert.deepEqual(
    merged.map((m) => m.roomCode),
    ['FS_ONLY', 'DUP111']
  );
  // RTDB wins on equal timestamp tie
  assert.equal(merged[1].hostDisplayName, 'GojoRTDB');
});

test('mergePublicAndPresencePlayers ensures all 17 live RTDB online players appear even when Firestore public_players only cached 3', () => {
  const firestorePlayers = [
    {
      uid: 'p1',
      displayName: 'GojoSatoru',
      normalizedName: 'gojosatoru',
      avatarUrl: 'https://example.com/gojo.png',
      gamesPlayed: 42,
      wins: 30,
      losses: 10,
      draws: 2,
    },
    {
      uid: 'p2',
      displayName: 'Sukuna',
      normalizedName: 'sukuna',
      avatarUrl: null,
      gamesPlayed: 15,
      wins: 12,
      losses: 3,
      draws: 0,
    },
    {
      uid: 'offline_veteran',
      displayName: 'OfflineVeteran',
      normalizedName: 'offlineveteran',
      avatarUrl: null,
      gamesPlayed: 99,
      wins: 50,
      losses: 40,
      draws: 9,
    },
  ];

  const livePresencePlayers: LivePresencePlayer[] = Array.from({ length: 17 }, (_, i) => {
    const idx = i + 1;
    return {
      uid: `p${idx}`,
      displayName: idx === 1 ? 'GojoRTDB' : `OnlinePlayer${idx}`,
      normalizedName: idx === 1 ? 'gojortdb' : `onlineplayer${idx}`,
      status: idx % 3 === 0 ? 'in_match' : idx % 3 === 1 ? 'online' : 'in_bot_match',
    };
  });

  const merged = mergePublicAndPresencePlayers(firestorePlayers, livePresencePlayers);

  // 17 live online players + 1 offline Firestore player = 18 unique entries
  assert.equal(merged.length, 18);
  assert.equal(new Set(merged.map((p) => p.uid)).size, 18);

  // Overlapping Firestore player preserves avatar and W/L/D stats
  const p1 = merged.find((p) => p.uid === 'p1');
  assert.ok(p1);
  assert.equal(p1.displayName, 'GojoSatoru');
  assert.equal(p1.avatarUrl, 'https://example.com/gojo.png');
  assert.equal(p1.gamesPlayed, 42);

  // Presence-only players missing from Firestore are included cleanly
  const p17 = merged.find((p) => p.uid === 'p17');
  assert.ok(p17);
  assert.equal(p17.displayName, 'OnlinePlayer17');
  assert.equal(p17.normalizedName, 'onlineplayer17');
  assert.equal(p17.gamesPlayed, 0);
  assert.equal(p17.avatarUrl, null);
});


