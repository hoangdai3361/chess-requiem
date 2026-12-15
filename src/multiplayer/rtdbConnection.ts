export const IDLE_HIDDEN_RELEASE_MS = 60_000;
export const IDLE_NO_INPUT_RELEASE_MS = 5 * 60_000;
export const CAPACITY_BANNER_TIMEOUT_MS = 5_000;

export const RTDB_CAPACITY_FULL_MESSAGE =
  'Online servers are currently full (100/100 active players). Try again shortly or play Stockfish 19 offline!';

export interface RtdbContextSnapshot {
  isSignedIn: boolean;
  activeTab: 'new_game' | 'history' | 'players' | 'codex';
  newGameSubTab: 'bot' | 'online' | 'editor';
  /** True whenever an online match is loaded or being resumed (including finished match screen). */
  hasOnlineMatch: boolean;
  /** True only while an online match is actively in progress (not yet finished). */
  hasActiveOnlineMatch: boolean;
  /** True while waiting in matchmaking_queue. */
  isSearchingQueue: boolean;
  /** True while hosting or seated in an active private room lobby. */
  hasActiveRoom: boolean;
  /** True while resolving a ?room=CODE invite deep link. */
  hasPendingRoomCode: boolean;
}

export interface RtdbLifecycleState {
  /** Whether the user is currently in an online multiplayer context (ignoring idle sleep). */
  inOnlineContext: boolean;
  /** Whether we currently want the RTDB socket open (inOnlineContext && !idleReleased). */
  rtdbRequestedOnline: boolean;
  /** Whether the connection was auto-released due to 60s hidden tab or 5m inactivity. */
  idleReleased: boolean;
  /** Latest boolean value from `.info/connected`. */
  connected: boolean;
  /** True when `.info/connected` stayed false > 5s while online & `navigator.onLine === true`. */
  capacityFull: boolean;
}

export type RtdbTimerHandle = ReturnType<typeof setTimeout> | number;

export interface RtdbLifecycleAdapter {
  goOnline: () => void;
  goOffline: () => void;
  isBrowserOnline: () => boolean;
  getVisibilityState: () => 'visible' | 'hidden';
  setTimer: (cb: () => void, ms: number) => RtdbTimerHandle;
  clearTimer: (id: RtdbTimerHandle) => void;
}

/**
 * Pure predicate: returns true whenever a user is signed in.
 * Signed-out visitors stay offline (0 RTDB connections), while signed-in users remain
 * connected across Online Play, Players, and Bot Matches — releasing their RTDB slot
 * only on sign-out or when idling (60s hidden tab / 5m inactivity outside active games).
 */
export function shouldEnterOnlineContext(ctx: RtdbContextSnapshot): boolean {
  return Boolean(ctx.isSignedIn);
}

/**
 * Pure predicate: returns true when the user is actively playing a live match,
 * queuing in matchmaking_queue, hosting/seated in an active room, or joining a
 * room invite link — tabs in these states must NEVER be auto-disconnected for idle.
 */
export function isProtectedFromIdleDisconnect(ctx: RtdbContextSnapshot): boolean {
  if (!ctx.isSignedIn) return false;
  return Boolean(
    ctx.hasActiveOnlineMatch ||
      ctx.isSearchingQueue ||
      ctx.hasActiveRoom ||
      ctx.hasPendingRoomCode
  );
}

export interface RtdbLifecycleController {
  getState: () => RtdbLifecycleState;
  subscribe: (listener: (state: RtdbLifecycleState) => void) => () => void;
  updateContext: (ctx: RtdbContextSnapshot) => void;
  ensureOnlineNow: () => void;
  forceOfflineNow: () => void;
  handleVisibilityChange: (visibility: 'visible' | 'hidden') => void;
  handleUserActivity: () => void;
  handleConnectionChange: (connected: boolean) => void;
  handleBrowserOnlineChange: (browserOnline: boolean) => void;
  dispose: () => void;
}

const DEFAULT_CONTEXT: RtdbContextSnapshot = {
  isSignedIn: false,
  activeTab: 'new_game',
  newGameSubTab: 'bot',
  hasOnlineMatch: false,
  hasActiveOnlineMatch: false,
  isSearchingQueue: false,
  hasActiveRoom: false,
  hasPendingRoomCode: false,
};

/**
 * Deterministic, testable RTDB connection lifecycle manager.
 * Guarantees 0 concurrent RTDB connections when offline/local/signed-out,
 * on-demand `goOnline()` in online contexts, automatic idle slot release
 * (60s hidden / 5m inactivity when not in an active match/queue/room),
 * and a 5s capacity notice when `.info/connected` stays false while online.
 */
export function createRtdbLifecycleController(
  adapter: RtdbLifecycleAdapter
): RtdbLifecycleController {
  let context: RtdbContextSnapshot = { ...DEFAULT_CONTEXT };
  let state: RtdbLifecycleState = {
    inOnlineContext: false,
    rtdbRequestedOnline: false,
    idleReleased: false,
    connected: false,
    capacityFull: false,
  };

  let hiddenTimer: RtdbTimerHandle | null = null;
  let inactivityTimer: RtdbTimerHandle | null = null;
  let capacityTimer: RtdbTimerHandle | null = null;
  const listeners = new Set<(next: RtdbLifecycleState) => void>();

  const emit = () => {
    const snapshot = { ...state };
    listeners.forEach((fn) => fn(snapshot));
  };

  const setState = (patch: Partial<RtdbLifecycleState>) => {
    const changed = (Object.keys(patch) as Array<keyof RtdbLifecycleState>).some(
      (key) => state[key] !== patch[key]
    );
    if (!changed) return;
    state = { ...state, ...patch };
    emit();
  };

  const clearHiddenTimer = () => {
    if (hiddenTimer !== null) {
      adapter.clearTimer(hiddenTimer);
      hiddenTimer = null;
    }
  };

  const clearInactivityTimer = () => {
    if (inactivityTimer !== null) {
      adapter.clearTimer(inactivityTimer);
      inactivityTimer = null;
    }
  };

  const clearCapacityTimer = () => {
    if (capacityTimer !== null) {
      adapter.clearTimer(capacityTimer);
      capacityTimer = null;
    }
  };

  const clearAllTimers = () => {
    clearHiddenTimer();
    clearInactivityTimer();
    clearCapacityTimer();
  };

  const scheduleCapacityCheckIfNeeded = () => {
    if (
      !state.inOnlineContext ||
      !state.rtdbRequestedOnline ||
      state.idleReleased ||
      state.connected ||
      !adapter.isBrowserOnline()
    ) {
      clearCapacityTimer();
      if (state.capacityFull && (!state.rtdbRequestedOnline || state.connected || !adapter.isBrowserOnline())) {
        setState({ capacityFull: false });
      }
      return;
    }
    if (capacityTimer !== null) return;
    capacityTimer = adapter.setTimer(() => {
      capacityTimer = null;
      if (
        state.inOnlineContext &&
        state.rtdbRequestedOnline &&
        !state.idleReleased &&
        !state.connected &&
        adapter.isBrowserOnline()
      ) {
        setState({ capacityFull: true });
      }
    }, CAPACITY_BANNER_TIMEOUT_MS);
  };

  const releaseForIdle = () => {
    if (!state.inOnlineContext) return;
    if (isProtectedFromIdleDisconnect(context)) return;
    clearAllTimers();
    const wasRequested = state.rtdbRequestedOnline;
    setState({
      idleReleased: true,
      rtdbRequestedOnline: false,
      connected: false,
      capacityFull: false,
    });
    if (wasRequested) {
      adapter.goOffline();
    }
  };

  const scheduleIdleTimers = () => {
    if (!state.inOnlineContext || !state.rtdbRequestedOnline || state.idleReleased) {
      clearHiddenTimer();
      clearInactivityTimer();
      return;
    }
    if (isProtectedFromIdleDisconnect(context)) {
      clearHiddenTimer();
      clearInactivityTimer();
      return;
    }
    if (adapter.getVisibilityState() === 'hidden') {
      clearInactivityTimer();
      if (hiddenTimer === null) {
        hiddenTimer = adapter.setTimer(() => {
          hiddenTimer = null;
          if (adapter.getVisibilityState() === 'hidden') {
            releaseForIdle();
          }
        }, IDLE_HIDDEN_RELEASE_MS);
      }
    } else {
      clearHiddenTimer();
      if (inactivityTimer === null) {
        inactivityTimer = adapter.setTimer(() => {
          inactivityTimer = null;
          releaseForIdle();
        }, IDLE_NO_INPUT_RELEASE_MS);
      }
    }
  };

  const resetInactivityTimer = () => {
    clearInactivityTimer();
    scheduleIdleTimers();
  };

  const bringOnline = () => {
    const needsCall = !state.rtdbRequestedOnline;
    setState({
      idleReleased: false,
      rtdbRequestedOnline: true,
    });
    if (needsCall) {
      adapter.goOnline();
    }
    scheduleIdleTimers();
    scheduleCapacityCheckIfNeeded();
  };

  const bringOffline = (forceCall = false) => {
    clearAllTimers();
    const shouldCall = forceCall || state.rtdbRequestedOnline;
    setState({
      inOnlineContext: false,
      rtdbRequestedOnline: false,
      idleReleased: false,
      connected: false,
      capacityFull: false,
    });
    if (shouldCall) {
      adapter.goOffline();
    }
  };

  return {
    getState: () => ({ ...state }),

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    updateContext(nextCtx) {
      context = { ...nextCtx };
      const wantsOnline = shouldEnterOnlineContext(context);
      const isProtected = isProtectedFromIdleDisconnect(context);

      if (!wantsOnline) {
        bringOffline(false);
        return;
      }

      const justEnteredOnline = !state.inOnlineContext;
      setState({ inOnlineContext: true });

      if (isProtected) {
        // Active match, matchmaking queue, or room must never remain idle-released.
        clearHiddenTimer();
        clearInactivityTimer();
        bringOnline();
        return;
      }

      if (justEnteredOnline) {
        bringOnline();
      } else if (state.rtdbRequestedOnline && !state.idleReleased) {
        scheduleIdleTimers();
        scheduleCapacityCheckIfNeeded();
      }
    },

    ensureOnlineNow() {
      if (!context.isSignedIn) return;
      if (!state.inOnlineContext) {
        setState({ inOnlineContext: true });
      }
      bringOnline();
    },

    forceOfflineNow() {
      bringOffline(true);
    },

    handleVisibilityChange(visibility) {
      if (!state.inOnlineContext) return;
      if (visibility === 'hidden') {
        if (isProtectedFromIdleDisconnect(context)) {
          clearHiddenTimer();
          return;
        }
        if (state.rtdbRequestedOnline && !state.idleReleased) {
          clearInactivityTimer();
          clearHiddenTimer();
          hiddenTimer = adapter.setTimer(() => {
            hiddenTimer = null;
            if (adapter.getVisibilityState() === 'hidden') {
              releaseForIdle();
            }
          }, IDLE_HIDDEN_RELEASE_MS);
        }
      } else {
        clearHiddenTimer();
        if (state.idleReleased || !state.rtdbRequestedOnline) {
          bringOnline();
        } else {
          resetInactivityTimer();
        }
      }
    },

    handleUserActivity() {
      if (!state.inOnlineContext) return;
      if (state.idleReleased || !state.rtdbRequestedOnline) {
        bringOnline();
        return;
      }
      if (!isProtectedFromIdleDisconnect(context) && adapter.getVisibilityState() === 'visible') {
        resetInactivityTimer();
      }
    },

    handleConnectionChange(connected) {
      setState({
        connected,
        capacityFull: connected ? false : state.capacityFull,
      });
      if (connected) {
        clearCapacityTimer();
      } else {
        scheduleCapacityCheckIfNeeded();
      }
    },

    handleBrowserOnlineChange(browserOnline) {
      if (!browserOnline) {
        clearCapacityTimer();
        setState({ capacityFull: false });
      } else {
        scheduleCapacityCheckIfNeeded();
      }
    },

    dispose() {
      clearAllTimers();
      listeners.clear();
    },
  };
}

/**
 * Waits briefly until a Firebase Realtime Database instance reports `.info/connected === true`
 * (or until `timeoutMs` elapses), preventing race conditions when waking RTDB via `goOnline()`
 * right before an async `get()` or `runTransaction()` call.
 */
export function waitForRtdbConnected(
  subscribeConnected: (cb: (connected: boolean) => void) => () => void,
  timeoutMs = 3500
): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    let unsub: (() => void) | null = null;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (unsub) {
        try {
          unsub();
        } catch {
          // Ignore unsubscribe error
        }
      }
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    try {
      unsub = subscribeConnected((connected) => {
        if (connected) finish(true);
      });
    } catch {
      finish(false);
    }
  });
}
