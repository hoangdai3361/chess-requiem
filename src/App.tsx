import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { goOffline, goOnline, onValue, ref } from 'firebase/database';
import { CoachSpeechTone, coachVoice, CoachVoiceInfo } from './audio/coachVoice';
import { soundEngine } from './audio/soundEngine';
import { DioTimeSkipScreenOverlay } from './components/AnimeMoveVfx';
import { EditorBrush } from './components/BoardEditor';
import { BoardOptionsPopover } from './components/BoardOptionsPopover';
import { ChessBoard, BoardReviewOverlay } from './components/ChessBoard';
import { ChessPlayersPanel } from './components/ChessPlayersPanel';
import { CoachReviewPanel, RetryFeedbackState } from './components/CoachReviewPanel';
import { EvalBar } from './components/EvalBar';
import { GameReviewModal } from './components/GameReviewModal';
import { LevyAnnihilationVfx, LevyCoachChatbox } from './components/LevyGothamVfx';
import { OnlineAccountModal } from './components/OnlineAccountModal';
import { AdminTagBadge, OnlineChatBar } from './components/OnlineChatBar';
import { OnlineLobbyPanel } from './components/OnlineLobbyPanel';
import { CodexPreviewPiece, PieceCodexCard } from './components/PieceCodexCard';
import { DyingPiece } from './components/PieceLayer';
import { PlayerBar } from './components/PlayerBar';
import { HistorySubTab, NewGameSubTab, SidePanel, SideTabId } from './components/SidePanel';
import { SkillBar } from './components/SkillBar';
import { StatisticsModal } from './components/StatisticsModal';
import { WelcomeModal } from './components/WelcomeModal';
import { isSpecialCodexPiece } from './data/pieceCodex';
import { ChessPieceSvg } from './data/skins';
import { auth, extractReadableErrorMessage, rtdb, testFirestoreConnection } from './lib/firebase';
import { fetchUserProfile, signOutOnlineAccount, updateUserAvatar } from './multiplayer/account';
import {
  sendMatchChatMessage,
  sendRoomChatMessage,
  subscribeMatchChat,
  subscribeRoomChat,
} from './multiplayer/chat';
import {
  acceptDrawOfferOnline,
  cancelPrivateRoom,
  claimOnlineTimeout,
  commitOnlineActionTransaction,
  createPrivateRoom,
  declinePrivateRoomInvite,
  joinPrivateRoom,
  joinQuickMatchQueue,
  leavePrivateRoomGuest,
  leaveQuickMatchQueue,
  lookupPlayerByUsername,
  mergeIncomingMatchInvites,
  offerOrClearDrawOnline,
  requestOrAcceptRematchOnline,
  resignOnlineMatch,
  sendPrivateRoomInvite,
  sendPrivateRoomInviteByUsername,
  startPrivateRoomMatch,
  subscribeIncomingMatchInvites,
  subscribeIncomingMatchInvitesFirestore,
  subscribeMyQueueTicket,
  subscribeOnlineMatch,
  subscribePrivateRoom,
  subscribeQueueCounts,
  updateMatchPlayerAvatar,
  updatePrivateRoomAvatar,
  updatePrivateRoomBoard,
} from './multiplayer/matchmaking';
import {
  buildCustomOnlineState,
  createOnlineModeState,
  deriveOnlineMatchColor,
  generateMatchSeed,
  getActionCutsceneMs,
  getBoardOrientationColors,
  getLiveClockRemainingMs,
  mirrorPieceSpecs,
  normalizeRoomCode,
  serializePiecesToSpecs,
  shouldFlipBoardForPlayer,
  shouldFlipStagingBoard,
} from './multiplayer/modes';
import {
  deriveLocalPlayerActivityStatus,
  LivePresencePlayer,
  startPresenceHeartbeat,
  subscribeGlobalOnlinePresence,
  updateLivePresenceStatus,
} from './multiplayer/presence';
import {
  createRtdbLifecycleController,
  RTDB_CAPACITY_FULL_MESSAGE,
  RtdbLifecycleController,
  RtdbLifecycleState,
  waitForRtdbConnected,
} from './multiplayer/rtdbConnection';
import {
  acceptFriendRequest,
  addFriendByProfile,
  declineOrCancelFriendRequest,
  FriendEntry,
  FriendRequestEntry,
  PublicPlayerEntry,
  removeFriend,
  sendFriendRequestByProfile,
  sendFriendRequestByUsername,
  subscribeFriendRequests,
  subscribeFriends,
  subscribePublicPlayers,
  syncPublicPlayerProfile,
} from './multiplayer/players';
import {
  ChatMessageEntry,
  isAdminUsername,
  normalizeOnlineTimeControl,
  ONLINE_MODE_BY_ID,
  ONLINE_TIME_CONTROLS,
  OnlineActionType,
  OnlineMatchDoc,
  OnlineModeId,
  OnlineTimeControl,
  OnlineUserProfile,
  PlayerActivityStatus,
  PrivateRoomDoc,
  PrivateRoomPieceSpec,
  QueueCounts,
} from './multiplayer/types';
import { getAnimeMoveVfxPlan } from './engine/animeMoveVfx';
import {
  formatEvalLabel,
  MOVE_CLASSIFICATION_META,
  runGameReview,
  scoreToNumericCp,
} from './engine/gameReview';
import { getHybridEngine } from './engine/hybridEngine';
import {
  applyMove,
  BlockedCaptureRejection,
  chebyshevDist,
  cloneState,
  computeMaterialSummary,
  createGameStateFromPieces,
  createModeState,
  DEFAULT_NINE_EXTRA,
  generateLegalMoves,
  getAreaSquares,
  getBlockedCaptureAt,
  getBlockedCapturesForPiece,
  getCaptureBlockReason,
  getCleaveTargets,
  getCrimsonChopTargets,
  getHollowPurpleRay,
  getMatchMoveCount,
  getPieceAt,
  getPieceById,
  getSeriousPunchCone,
  getShieldBashTargets,
  getStarFingerRay,
  isStrictlyOrthodoxPosition,
  isValidRoadRollerAnchor,
  makePieceId,
  SKILL_DEFINITIONS,
} from './engine/rules';
import { EngineHealth } from './engine/stockfishWorker';
import {
  AnimeHeroId,
  BoardSkinId,
  ChessMove,
  Color,
  CustomPreset,
  EvalScore,
  GameModeId,
  GameReviewReport,
  GameState,
  HistorySnapshot,
  MatchSettings,
  Piece,
  PieceSkinId,
  PieceType,
  SkillId,
  VfxOverlay,
} from './engine/types';
import {
  CoachVoicePrefs,
  loadBoardSkin,
  loadCoachVoicePrefs,
  loadCustomPresets,
  loadEditorDraft,
  loadElo,
  loadMuted,
  loadPieceSkin,
  loadPlayerAvatar,
  resizeImageFileToAvatarDataUrl,
  saveBoardSkin,
  saveCoachVoicePrefs,
  saveCustomPresets,
  saveEditorDraft,
  saveElo,
  saveMuted,
  savePieceSkin,
  savePlayerAvatar,
} from './utils/storage';
import {
  appendMatchRecord,
  classifyMatchCategory,
  computePlayerStats,
  loadMatchHistory,
  MatchRecord,
  MatchResult,
  saveMatchHistory,
} from './utils/matchHistory';
import {
  BarChart3,
  Bot,
  Camera,
  ChevronRight,
  Globe,
  Heart,
  History,
  LayoutGrid,
  LogOut,
  RotateCcw,
  Settings,
  Swords,
  Trash2,
  Upload,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

const ONLINE_MATCH_STORAGE_KEY = 'chess_requiem_active_online_match_id';

const INITIAL_EVAL: EvalScore = {
  type: 'cp',
  value: 18,
  depth: 1,
  source: 'stockfish19',
};

const MODE_LABELS: Record<GameModeId, string> = {
  classic: 'Classic Chess',
  requiem_vs_standard: 'Requiem vs Standard',
  buffed_opponent: 'Buffed Opponent',
  requiem_opponent: 'Requiem Opponent',
  nine_extra: '9 Extra Pieces',
  requiem_chaos: 'Requiem Chaos',
  gojo_vs_sukuna: 'Gojo vs Sukuna',
  anime_squad: 'Full Anime Squad',
  king_crimson_lab: 'Diavolo Prototype',
  jotaro_vs_dio: 'Jotaro vs DIO',
  levy_gotham_lab: 'Levy Gotham',
  custom: 'Custom Position',
};

export default function App() {
  const engine = useMemo(() => getHybridEngine(), []);

  // Visual skins, player PFP & audio preferences persisted to localStorage
  const [boardSkin, setBoardSkin] = useState<BoardSkinId>(() => loadBoardSkin());
  const [pieceSkin, setPieceSkin] = useState<PieceSkinId>(() => loadPieceSkin());
  const [playerAvatar, setPlayerAvatar] = useState<string | null>(() => loadPlayerAvatar());
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);
  const pfpFileInputRef = useRef<HTMLInputElement | null>(null);
  const [muted, setMuted] = useState<boolean>(() => {
    const m = loadMuted();
    soundEngine.setMuted(m);
    return m;
  });

  // Match configuration (staged in Play tab — applied to active match on Start New Match)
  const [settings, setSettings] = useState<MatchSettings>(() => ({
    mode: 'classic',
    playerColor: 'w',
    elo: loadElo(),
    timeControlSeconds: 300,
    incrementSeconds: 0,
    vsHuman: false,
    flipSides: false,
    nineExtra: {
      recipient: 'b',
      pieceTypes: [...DEFAULT_NINE_EXTRA],
    },
  }));

  // Active running offline match settings (decoupled from Play tab staging controls)
  const [activeMatchConfig, setActiveMatchConfig] = useState<{
    mode: GameModeId;
    playerColor: Color;
    vsHuman: boolean;
    timeControlSeconds: number;
  }>({
    mode: 'classic',
    playerColor: 'w',
    vsHuman: false,
    timeControlSeconds: 300,
  });

  // Core game state & move history
  const [gameState, setGameState] = useState<GameState>(() => createModeState('classic'));
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [viewPly, setViewPly] = useState<number | null>(null); // null = live latest board
  const [flipped, setFlipped] = useState<boolean>(false);

  // Selection, skills, promotion, animations & VFX
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [activeSkill, setActiveSkill] = useState<{ piece: Piece; skillId: SkillId } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    baseMove: ChessMove;
    piece: Piece;
  } | null>(null);
  const [dyingPieces, setDyingPieces] = useState<DyingPiece[]>([]);
  const [vfxList, setVfxList] = useState<VfxOverlay[]>([]);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [zaWarudoAudioPending, setZaWarudoAudioPending] = useState<boolean>(false);
  const [msLoopPreEndPending, setMsLoopPreEndPending] = useState<boolean>(false);
  const [dioTimeSkipKey, setDioTimeSkipKey] = useState<number | null>(null);
  const [piecePositionOverrides, setPiecePositionOverrides] = useState<
    Record<string, { row: number; col: number }>
  >({});
  const [tremblingPieceIds, setTremblingPieceIds] = useState<Set<string>>(() => new Set());
  const [flingingPieceIds, setFlingingPieceIds] = useState<Set<string>>(() => new Set());
  const [knockbackImpactSquare, setKnockbackImpactSquare] = useState<{
    row: number;
    col: number;
    heroId?: AnimeHeroId;
  } | null>(null);
  const [rejectedCapturePopup, setRejectedCapturePopup] = useState<{
    id: string;
    title: string;
    reason: string;
    heroId?: AnimeHeroId;
    targetPiece?: Piece;
  } | null>(null);
  const [levyCoachBubbleKey, setLevyCoachBubbleKey] = useState<number | null>(null);
  const levyCoachIntroShownRef = useRef<Set<string>>(new Set());
  const levyCoachTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const knockbackRecoilTimerRef = useRef<number | null>(null);
  const knockbackClearTimerRef = useRef<number | null>(null);
  const rejectedPopupTimerRef = useRef<number | null>(null);
  const zaWarudoTimerRef = useRef<number | null>(null);
  const seriousPunchTimerRef = useRef<number | null>(null);
  const tableFlipCrackTimerRef = useRef<number | null>(null);
  const tableFlipLaunchTimerRef = useRef<number | null>(null);
  const tableFlipLandTimerRef = useRef<number | null>(null);
  const roadRollerTimerRef = useRef<number | null>(null);
  const unlimitedVoidTimerRef = useRef<number | null>(null);
  const cleaveTimerRef = useRef<number | null>(null);
  const malevolentShrineTimerRef = useRef<number | null>(null);
  const malevolentShrineBellTimerRef = useRef<number | null>(null);
  const malevolentShrineLoopTimerRef = useRef<number | null>(null);
  const dioTimeSkipTimerRef = useRef<number | null>(null);
  const vfxTimersRef = useRef<number[]>([]);
  const aiDelayUntilRef = useRef<number>(0);

  // Clocks (in seconds; null when unlimited)
  const [whiteTime, setWhiteTime] = useState<number | null>(300);
  const [blackTime, setBlackTime] = useState<number | null>(300);

  // Engine state
  const [engineHealth, setEngineHealth] = useState<EngineHealth>(() => engine.getStockfishHealth());
  const [evalScore, setEvalScore] = useState<EvalScore>(INITIAL_EVAL);
  const [aiThinking, setAiThinking] = useState<boolean>(false);
  const aiTurnTokenRef = useRef<number>(0);

  // Right panel 4 tabs, Play hover menu & modals
  const [activeTab, setActiveTab] = useState<SideTabId>('new_game');
  const [newGameSubTab, setNewGameSubTab] = useState<NewGameSubTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('room')) return 'online';
    }
    return 'bot';
  });
  const [historySubTab, setHistorySubTab] = useState<HistorySubTab>('live');
  const [playMenuOpen, setPlayMenuOpen] = useState<boolean>(false);
  const [statsModalOpen, setStatsModalOpen] = useState<boolean>(false);
  const [boardOptionsOpen, setBoardOptionsOpen] = useState<boolean>(false);
  const [pastMatches, setPastMatches] = useState<MatchRecord[]>(() => loadMatchHistory());
  const matchSessionIdRef = useRef<string>(`match_${Date.now()}`);
  const recordedMatchIdsRef = useRef<Set<string>>(new Set());
  const [gameOverModalOpen, setGameOverModalOpen] = useState<boolean>(false);

  // Game Review & Interactive Coach state
  const [reviewOpen, setReviewOpen] = useState<boolean>(false);
  const [coachReviewActive, setCoachReviewActive] = useState<boolean>(false);
  const [reviewAnalyzing, setReviewAnalyzing] = useState<boolean>(false);
  const [reviewProgress, setReviewProgress] = useState({ completed: 0, total: 0 });
  const [reviewReport, setReviewReport] = useState<GameReviewReport | null>(null);
  const [showBadgesOnBoard, setShowBadgesOnBoard] = useState<boolean>(true);
  const [showBestMoveArrow, setShowBestMoveArrow] = useState<boolean>(true);
  const [previewBestState, setPreviewBestState] = useState<{
    state: GameState;
    evalScore: EvalScore;
  } | null>(null);
  const [retryState, setRetryState] = useState<RetryFeedbackState>({ status: 'idle' });
  const [retryBoardState, setRetryBoardState] = useState<GameState | null>(null);
  const [coachVoicePrefs, setCoachVoicePrefs] = useState<CoachVoicePrefs>(() =>
    loadCoachVoicePrefs()
  );
  const [availableVoices, setAvailableVoices] = useState<CoachVoiceInfo[]>(() =>
    coachVoice.getEnglishVoices()
  );
  const [coachSpeaking, setCoachSpeaking] = useState<boolean>(false);
  const voiceSupported = useMemo(() => coachVoice.isSupported(), []);
  const coachVoicePrefsRef = useRef<CoachVoicePrefs>(coachVoicePrefs);
  coachVoicePrefsRef.current = coachVoicePrefs;

  // Custom Board Editor state (restored from localStorage draft and preserved across tab switches)
  const [initialEditorDraft] = useState(() => loadEditorDraft());
  const [editorState, setEditorState] = useState<GameState>(() => {
    if (initialEditorDraft) {
      const pieces: Piece[] = initialEditorDraft.pieces.map((spec) => ({
        id: makePieceId(`${spec.color}${spec.heroId ?? spec.type}`),
        color: spec.color,
        type: spec.type,
        tier: spec.tier,
        heroId: spec.heroId,
        row: spec.row,
        col: spec.col,
        hasMoved: false,
        cooldowns: {},
        usedOnce: {},
      }));
      return createGameStateFromPieces(pieces, initialEditorDraft.turn);
    }
    return createModeState('classic');
  });
  const [editorBrush, setEditorBrush] = useState<EditorBrush>({
    kind: 'piece',
    color: 'w',
    type: 'q',
    tier: 'requiem',
  });
  const [editorTurn, setEditorTurn] = useState<Color>(() => initialEditorDraft?.turn ?? 'w');
  const [presets, setPresets] = useState<CustomPreset[]>(() => loadCustomPresets());

  // Online Multiplayer (Firebase Auth + Firestore) state
  const [signedInUid, setSignedInUid] = useState<string | null>(null);
  const [globalOnlineCount, setGlobalOnlineCount] = useState<number | null>(null);
  const [onlineUids, setOnlineUids] = useState<Set<string>>(() => new Set());
  const [rtdbStatusByUid, setRtdbStatusByUid] = useState<Map<string, PlayerActivityStatus>>(
    () => new Map()
  );
  const [livePresencePlayers, setLivePresencePlayers] = useState<LivePresencePlayer[]>([]);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<FriendRequestEntry[]>([]);
  const [outgoingFriendRequests, setOutgoingFriendRequests] = useState<FriendRequestEntry[]>([]);
  const [rtdbMatchInvites, setRtdbMatchInvites] = useState<PrivateRoomDoc[]>([]);
  const [firestoreMatchInvites, setFirestoreMatchInvites] = useState<PrivateRoomDoc[]>([]);
  const [declinedInviteCodes, setDeclinedInviteCodes] = useState<Set<string>>(() => new Set());
  const seenInviteCodesRef = useRef<Set<string>>(new Set());
  const invitesInitializedRef = useRef<boolean>(false);
  const incomingMatchInvites = useMemo(
    () => mergeIncomingMatchInvites(rtdbMatchInvites, firestoreMatchInvites, declinedInviteCodes),
    [rtdbMatchInvites, firestoreMatchInvites, declinedInviteCodes]
  );
  const [publicPlayers, setPublicPlayers] = useState<PublicPlayerEntry[]>([]);
  const [onlineProfile, setOnlineProfile] = useState<OnlineUserProfile | null>(null);
  const friendsRef = useRef<FriendEntry[]>([]);
  friendsRef.current = friends;
  const [onlineAuthResolved, setOnlineAuthResolved] = useState<boolean>(false);
  const [accountModalOpen, setAccountModalOpen] = useState<boolean>(false);
  const [welcomeModalOpen, setWelcomeModalOpen] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    const rawRoom = params.get('room');
    if (rawRoom && normalizeRoomCode(rawRoom).length === 6) return false;
    return true;
  });
  const [welcomeOpenWithDonate, setWelcomeOpenWithDonate] = useState<boolean>(false);
  const handleCloseWelcome = useCallback(() => {
    setWelcomeModalOpen(false);
    setWelcomeOpenWithDonate(false);
  }, []);
  const handleOpenDonateModal = useCallback(() => {
    setPlayMenuOpen(false);
    setWelcomeOpenWithDonate(true);
    setWelcomeModalOpen(true);
  }, []);
  const [pendingRoomCode, setPendingRoomCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('room');
    if (!raw) return null;
    const clean = normalizeRoomCode(raw);
    return clean.length === 6 ? clean : null;
  });
  const [onlineMode, setOnlineMode] = useState<OnlineModeId>('normal');
  const [onlineTimeControl, setOnlineTimeControl] = useState<OnlineTimeControl>(300);
  const [queueCounts, setQueueCounts] = useState<QueueCounts>({
    normal: 0,
    buffed: 0,
    requiem: 0,
    anime_chaos: 0,
  });
  const [isSearchingOnline, setIsSearchingOnline] = useState<boolean>(false);
  const [searchSecondsLeft, setSearchSecondsLeft] = useState<number>(25);
  const [aiFallbackEnabled, setAiFallbackEnabled] = useState<boolean>(true);
  const [hostedRoom, setHostedRoom] = useState<{
    roomCode: string;
    inviteUrl: string;
    doc: PrivateRoomDoc | null;
  } | null>(null);
  const [hostColorChoice, setHostColorChoice] = useState<Color | 'random'>('random');
  const [roomBrush, setRoomBrush] = useState<EditorBrush>({
    kind: 'piece',
    color: 'w',
    type: 'q',
    tier: 'requiem',
  });
  const [onlineMatchId, setOnlineMatchId] = useState<string | null>(null);
  const [onlineMatch, setOnlineMatch] = useState<OnlineMatchDoc | null>(null);
  const [onlineClockPaused, setOnlineClockPaused] = useState<boolean>(false);
  const [onlineLobbyError, setOnlineLobbyError] = useState<string | null>(null);
  const [matchChatMessages, setMatchChatMessages] = useState<ChatMessageEntry[]>([]);
  const [roomChatMessages, setRoomChatMessages] = useState<ChatMessageEntry[]>([]);

  const lastSyncedVersionRef = useRef<number>(-1);
  const activeOnlineMatchIdRef = useRef<string | null>(null);
  const pendingJoinSfxMatchIdRef = useRef<string | null>(null);
  const leftOnlineMatchIdsRef = useRef<Set<string>>(new Set());
  const rtdbControllerRef = useRef<RtdbLifecycleController | null>(null);
  if (!rtdbControllerRef.current) {
    rtdbControllerRef.current = createRtdbLifecycleController({
      goOnline: () => goOnline(rtdb),
      goOffline: () => goOffline(rtdb),
      isBrowserOnline: () => (typeof navigator === 'undefined' ? true : navigator.onLine),
      getVisibilityState: () =>
        typeof document === 'undefined' || document.visibilityState !== 'hidden'
          ? 'visible'
          : 'hidden',
      setTimer: (cb, ms) => window.setTimeout(cb, ms),
      clearTimer: (id) => window.clearTimeout(Number(id)),
    });
  }
  const [rtdbLifecycle, setRtdbLifecycle] = useState<RtdbLifecycleState>(() =>
    rtdbControllerRef.current!.getState()
  );
  const [botMatchActive, setBotMatchActive] = useState<boolean>(false);
  const autoOrientedMatchKeyRef = useRef<string | null>(null);
  const prevEditorActiveRef = useRef<boolean>(false);
  const prevBotTabActiveRef = useRef<boolean>(false);
  const timeoutClaimedForMatchRef = useRef<string | null>(null);
  const onlineProfileRef = useRef<OnlineUserProfile | null>(null);
  onlineProfileRef.current = onlineProfile;
  const onlineMatchRef = useRef<OnlineMatchDoc | null>(null);
  onlineMatchRef.current = onlineMatch;
  const hostedRoomRef = useRef(hostedRoom);
  hostedRoomRef.current = hostedRoom;
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;
  const commitMoveRef = useRef<
    (
      move: ChessMove,
      fromAI?: boolean,
      options?: { skipOnlineSync?: boolean; authoritativeState?: GameState }
    ) => void
  >(() => {});

  const myOnlineColor: Color | null = useMemo(() => {
    if (!onlineMatch) return null;
    const activeUid = auth.currentUser?.uid ?? onlineProfile?.uid ?? signedInUid ?? null;
    return deriveOnlineMatchColor(onlineMatch, activeUid);
  }, [onlineMatch, onlineProfile, signedInUid]);

  const isOnlineMatch = Boolean(onlineMatch && myOnlineColor);
  const hasActiveOnlineSession = Boolean(
    onlineMatchId || onlineMatch || hostedRoom || isSearchingOnline
  );

  const friendUidSet = useMemo(
    () => new Set(friends.map((f) => f.friendUid)),
    [friends]
  );

  const outgoingRequestUidSet = useMemo(
    () => new Set(outgoingFriendRequests.map((r) => r.toUid)),
    [outgoingFriendRequests]
  );

  const isPrivateRoomStaging = Boolean(
    hostedRoom &&
      (!hostedRoom.doc ||
        hostedRoom.doc.status === 'open' ||
        hostedRoom.doc.status === 'ready') &&
      !coachReviewActive
  );

  const isPrivateRoomHostCustomizing = Boolean(
    isPrivateRoomStaging &&
      hostedRoom?.doc?.status === 'ready' &&
      onlineProfile &&
      hostedRoom.doc.hostUid === onlineProfile.uid &&
      !(activeTab === 'new_game' && newGameSubTab === 'editor')
  );

  const roomCustomState = useMemo(() => {
    if (!hostedRoom || !isPrivateRoomStaging) return null;
    if (!hostedRoom.doc) {
      return createOnlineModeState(onlineMode, 1);
    }
    return buildCustomOnlineState(
      hostedRoom.doc.customPieces ?? [],
      hostedRoom.doc.customTurn ?? 'w'
    );
  }, [hostedRoom, isPrivateRoomStaging, onlineMode]);

  const isEditorActive =
    activeTab === 'new_game' &&
    newGameSubTab === 'editor' &&
    !coachReviewActive &&
    (!isOnlineMatch || onlineMatch?.status === 'finished');

  // Always place the player's side at the bottom of the board when entering or switching online match color
  useEffect(() => {
    if (!onlineMatch || !myOnlineColor) {
      autoOrientedMatchKeyRef.current = null;
      return;
    }
    const isSelfMatch = onlineMatch.whiteUid === onlineMatch.blackUid;
    const orientationKey = isSelfMatch
      ? `${onlineMatch.id}:self`
      : `${onlineMatch.id}:${myOnlineColor}`;
    if (autoOrientedMatchKeyRef.current !== orientationKey) {
      autoOrientedMatchKeyRef.current = orientationKey;
      setFlipped(isSelfMatch ? false : shouldFlipBoardForPlayer(myOnlineColor));
    }
  }, [onlineMatch, myOnlineColor]);

  // Orient Private Room staging board so Host selecting Black sees Black at the bottom
  useEffect(() => {
    if (!isPrivateRoomStaging || !hostedRoom?.doc) return;
    const isHost = Boolean(onlineProfile && hostedRoom.doc.hostUid === onlineProfile.uid);
    setFlipped(shouldFlipStagingBoard({ isHost, hostColorChoice }));
  }, [
    isPrivateRoomStaging,
    hostedRoom?.doc?.roomCode,
    hostedRoom?.doc?.hostUid,
    onlineProfile,
    hostColorChoice,
  ]);

  // Orient Custom Board Editor to the player's chosen Play As side upon entering Editor
  useEffect(() => {
    if (isEditorActive && !prevEditorActiveRef.current) {
      setFlipped(shouldFlipBoardForPlayer(settings.playerColor));
    }
    prevEditorActiveRef.current = isEditorActive;
  }, [isEditorActive, settings.playerColor]);

  const isBotTabActive =
    activeTab === 'new_game' &&
    newGameSubTab === 'bot' &&
    !coachReviewActive &&
    !isOnlineMatch &&
    !isPrivateRoomStaging;

  // Sync move-0 offline board & orientation when switching into Bot Play
  useEffect(() => {
    if (isBotTabActive && !prevBotTabActiveRef.current && history.length === 0) {
      setActiveMatchConfig((prev) =>
        prev.playerColor === settings.playerColor
          ? prev
          : { ...prev, playerColor: settings.playerColor }
      );
      setFlipped(shouldFlipBoardForPlayer(settings.playerColor));
    }
    prevBotTabActiveRef.current = isBotTabActive;
  }, [isBotTabActive, history.length, settings.playerColor]);

  // Subscribe to Stockfish 19 worker readiness
  useEffect(() => {
    return engine.onHealthChange((h) => setEngineHealth(h));
  }, [engine]);

  // Auto-persist Custom Board Editor working draft so switching tabs or refreshing never loses edits
  useEffect(() => {
    saveEditorDraft({
      turn: editorTurn,
      pieces: editorState.pieces.map((p) => ({
        color: p.color,
        type: p.type,
        tier: p.tier,
        heroId: p.heroId,
        row: p.row,
        col: p.col,
      })),
    });
  }, [editorState, editorTurn]);

  // Firebase startup connection check + returning player profile lookup
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user && !user.isAnonymous) {
        setSignedInUid(user.uid);
        try {
          const prof = await fetchUserProfile(user.uid);
          if (prof) {
            const localAvatar = loadPlayerAvatar();
            if (prof.avatarUrl) {
              setPlayerAvatar(prof.avatarUrl);
              savePlayerAvatar(prof.avatarUrl);
              setOnlineProfile(prof);
            } else if (localAvatar) {
              updateUserAvatar(prof.uid, localAvatar).catch(() => {});
              setOnlineProfile({ ...prof, avatarUrl: localAvatar });
            } else {
              setOnlineProfile(prof);
            }
            const savedMatch = sessionStorage.getItem(ONLINE_MATCH_STORAGE_KEY);
            if (savedMatch && !activeOnlineMatchIdRef.current) {
              setOnlineMatchId(savedMatch);
            }
          } else {
            setOnlineProfile(null);
          }
        } catch {
          setOnlineProfile(null);
        }
      } else {
        if (user?.isAnonymous) {
          signOutOnlineAccount().catch(() => {});
        }
        setSignedInUid(null);
        setGlobalOnlineCount(null);
        setOnlineProfile(null);
      }
      setOnlineAuthResolved(true);
    });
    return () => unsub();
  }, []);

  // Subscribe React state to the RTDB lifecycle controller & dispose on unmount
  useEffect(() => {
    const controller = rtdbControllerRef.current;
    if (!controller) return;
    setRtdbLifecycle(controller.getState());
    const unsub = controller.subscribe(setRtdbLifecycle);
    return () => {
      unsub();
      controller.forceOfflineNow();
      controller.dispose();
    };
  }, []);

  // Sync current app context into the RTDB lifecycle controller (0 connections when offline/local/signed out)
  useEffect(() => {
    const controller = rtdbControllerRef.current;
    if (!controller) return;
    controller.updateContext({
      isSignedIn: Boolean(signedInUid),
      activeTab,
      newGameSubTab,
      hasOnlineMatch: Boolean(onlineMatchId || onlineMatch),
      hasActiveOnlineMatch: Boolean(
        onlineMatchId && (!onlineMatch || onlineMatch.status !== 'finished')
      ),
      isSearchingQueue: isSearchingOnline,
      hasActiveRoom: Boolean(hostedRoom),
      hasPendingRoomCode: Boolean(pendingRoomCode),
    });
  }, [
    signedInUid,
    activeTab,
    newGameSubTab,
    onlineMatchId,
    onlineMatch,
    isSearchingOnline,
    hostedRoom,
    pendingRoomCode,
  ]);

  // Monitor `.info/connected` while RTDB is requested online for graceful 100-slot capacity detection
  useEffect(() => {
    const controller = rtdbControllerRef.current;
    if (!controller || !rtdbLifecycle.rtdbRequestedOnline) return;
    const connectedRef = ref(rtdb, '.info/connected');
    const unsub = onValue(
      connectedRef,
      (snap) => {
        controller.handleConnectionChange(snap.val() === true);
      },
      () => {
        controller.handleConnectionChange(false);
      }
    );
    return () => {
      unsub();
    };
  }, [rtdbLifecycle.rtdbRequestedOnline]);

  // Auto-release idle background/inactive tabs while in Online Play (without dropping active games/queues/rooms)
  useEffect(() => {
    const controller = rtdbControllerRef.current;
    if (!controller || !rtdbLifecycle.inOnlineContext) return;

    const onVisibilityChange = () => {
      controller.handleVisibilityChange(
        document.visibilityState === 'hidden' ? 'hidden' : 'visible'
      );
    };
    const onUserActivity = () => {
      controller.handleUserActivity();
    };
    const onBrowserOnline = () => {
      controller.handleBrowserOnlineChange(true);
    };
    const onBrowserOffline = () => {
      controller.handleBrowserOnlineChange(false);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pointerdown', onUserActivity, { passive: true });
    window.addEventListener('keydown', onUserActivity, { passive: true });
    window.addEventListener('online', onBrowserOnline);
    window.addEventListener('offline', onBrowserOffline);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointerdown', onUserActivity);
      window.removeEventListener('keydown', onUserActivity);
      window.removeEventListener('online', onBrowserOnline);
      window.removeEventListener('offline', onBrowserOffline);
    };
  }, [rtdbLifecycle.inOnlineContext]);

  const rtdbSessionActive = Boolean(
    signedInUid && rtdbLifecycle.rtdbRequestedOnline && !rtdbLifecycle.idleReleased
  );

  const isInBotMatch = Boolean(
    !hasActiveOnlineSession &&
      !isEditorActive &&
      !activeMatchConfig.vsHuman &&
      !(activeTab === 'new_game' && newGameSubTab === 'online') &&
      gameState.status === 'playing' &&
      (botMatchActive ||
        history.length > 0 ||
        (activeTab === 'history' && historySubTab === 'live'))
  );

  const myActivityStatus = useMemo(
    () =>
      deriveLocalPlayerActivityStatus({
        hasActiveOnlineMatch: Boolean(
          onlineMatchId && (!onlineMatch || onlineMatch.status !== 'finished')
        ),
        isCustomOnlineMatch: Boolean(onlineMatch?.isCustomMatch),
        hasActiveRoom: Boolean(hostedRoom),
        isInBotMatch,
        isRtdbOnlineSession: rtdbSessionActive,
      }),
    [onlineMatchId, onlineMatch, hostedRoom, isInBotMatch, rtdbSessionActive]
  );
  const myActivityStatusRef = useRef<PlayerActivityStatus>(myActivityStatus);
  myActivityStatusRef.current = myActivityStatus;

  const rtdbConnectedRef = useRef<boolean>(rtdbLifecycle.connected);
  rtdbConnectedRef.current = rtdbLifecycle.connected;

  const ensureRtdbReadyForAction = useCallback(async () => {
    rtdbControllerRef.current?.ensureOnlineNow();
    if (rtdbConnectedRef.current) return;
    await waitForRtdbConnected((cb) => {
      const connectedRef = ref(rtdb, '.info/connected');
      return onValue(connectedRef, (snap) => cb(snap.val() === true));
    }, 3500);
  }, []);

  // Broadcast live presence & subscribe to global online count + player statuses while signed in & not idle.
  // Note: displayName updates are pushed in-place below instead of restarting the heartbeat, preventing remove/set races.
  useEffect(() => {
    if (!signedInUid || !rtdbSessionActive) {
      setGlobalOnlineCount(null);
      setOnlineUids(new Set());
      setRtdbStatusByUid(new Map());
      setLivePresencePlayers([]);
      return;
    }
    const stopHeartbeat = startPresenceHeartbeat(
      signedInUid,
      onlineProfileRef.current?.displayName,
      myActivityStatusRef.current
    );
    const unsubPresence = subscribeGlobalOnlinePresence(
      signedInUid,
      ({ count, onlineUids: nextSet, statusByUid, onlinePlayers }) => {
        setGlobalOnlineCount(count);
        setOnlineUids(nextSet);
        setRtdbStatusByUid(statusByUid);
        setLivePresencePlayers(onlinePlayers);
      },
      () => {
        // Ignore transient offline/permission warnings
      }
    );
    return () => {
      unsubPresence();
      stopHeartbeat();
    };
  }, [signedInUid, rtdbSessionActive]);

  // Update live RTDB status & displayName in-place when transitioning between online / in_match / in_custom_match / in_bot_match
  useEffect(() => {
    if (!signedInUid || !rtdbSessionActive) return;
    updateLivePresenceStatus(signedInUid, myActivityStatus, onlineProfile?.displayName);
  }, [signedInUid, rtdbSessionActive, myActivityStatus, onlineProfile?.displayName]);

  // Publish public player directory profile & sync aggregate stats when signed in
  useEffect(() => {
    if (!onlineProfile) return;
    const summary = computePlayerStats(pastMatches);
    syncPublicPlayerProfile(
      { ...onlineProfile, avatarUrl: playerAvatar },
      {
        gamesPlayed: summary.totalGames,
        wins: summary.wins,
        losses: summary.losses,
        draws: summary.draws,
      }
    ).catch(() => {
      // Ignore transient network errors
    });
  }, [onlineProfile, playerAvatar, pastMatches]);

  // Keep Firestore Friends & Friend Requests synced whenever signed in
  useEffect(() => {
    if (!onlineProfile) {
      setFriends([]);
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      return;
    }
    const unsubFriends = subscribeFriends(onlineProfile.uid, setFriends, () => {});
    const unsubRequests = subscribeFriendRequests(
      onlineProfile.uid,
      ({ incoming, outgoing, acceptedOutgoing }) => {
        setIncomingFriendRequests(incoming);
        setOutgoingFriendRequests(outgoing);
        for (const req of acceptedOutgoing) {
          if (!friendsRef.current.some((f) => f.friendUid === req.toUid)) {
            addFriendByProfile(onlineProfile.uid, {
              uid: req.toUid,
              displayName: req.toDisplayName,
              normalizedName: req.toNormalizedName,
            }).catch(() => {});
          }
        }
      },
      () => {}
    );
    return () => {
      unsubFriends();
      unsubRequests();
    };
  }, [onlineProfile]);

  // Always-on lightweight Firestore incoming Match Invites listener (0 RTDB connections — works on Home Screen & Bot Play!)
  useEffect(() => {
    if (!onlineProfile) {
      setFirestoreMatchInvites([]);
      seenInviteCodesRef.current.clear();
      invitesInitializedRef.current = false;
      return;
    }
    const unsubFsInvites = subscribeIncomingMatchInvitesFirestore(
      onlineProfile.uid,
      onlineProfile.normalizedName,
      setFirestoreMatchInvites,
      () => {}
    );
    return () => {
      unsubFsInvites();
    };
  }, [onlineProfile]);

  // Keep RTDB incoming Match Invites synced during active online sessions (detached when offline/local)
  useEffect(() => {
    if (!onlineProfile || !rtdbSessionActive) {
      setRtdbMatchInvites([]);
      return;
    }
    const unsubMatchInvites = subscribeIncomingMatchInvites(
      onlineProfile.uid,
      onlineProfile.normalizedName,
      setRtdbMatchInvites,
      () => {}
    );
    return () => {
      unsubMatchInvites();
    };
  }, [onlineProfile, rtdbSessionActive]);

  // Subscribe to All Players directory when viewing Players tab
  useEffect(() => {
    if (!onlineProfile || activeTab !== 'players') {
      return;
    }
    return subscribePublicPlayers(setPublicPlayers, () => {});
  }, [onlineProfile, activeTab]);

  // Automatically record every finished offline or online match into Match History & Statistics
  useEffect(() => {
    if (gameState.status === 'playing' || isEditorActive) return;
    const recordId = onlineMatch ? `online_${onlineMatch.id}` : matchSessionIdRef.current;
    if (recordedMatchIdsRef.current.has(recordId)) return;
    recordedMatchIdsRef.current.add(recordId);

    const myColor: Color =
      isOnlineMatch && myOnlineColor ? myOnlineColor : activeMatchConfig.playerColor;
    const result: MatchResult =
      gameState.winner === 'draw' || !gameState.winner
        ? 'draw'
        : gameState.winner === myColor
        ? 'win'
        : 'loss';
    const opponentColor: Color = myColor === 'w' ? 'b' : 'w';
    const opponentName = onlineMatch
      ? onlineMatch.players[opponentColor].displayName
      : activeMatchConfig.vsHuman
      ? 'Local 2P Opponent'
      : isStrictlyOrthodoxPosition(gameState)
      ? 'Stockfish 19'
      : 'Stockfish 19 Hybrid';
    const modeLabel = onlineMatch
      ? `Online · ${ONLINE_MODE_BY_ID[onlineMatch.mode].name}`
      : MODE_LABELS[activeMatchConfig.mode];
    const category = classifyMatchCategory(
      onlineMatch ? onlineMatch.mode : activeMatchConfig.mode,
      Boolean(onlineMatch)
    );

    const newRecord: MatchRecord = {
      id: recordId,
      playedAt: Date.now(),
      modeLabel,
      category,
      opponentName,
      opponentElo: !onlineMatch && !activeMatchConfig.vsHuman ? settings.elo : undefined,
      playerColor: myColor,
      result,
      outcome: gameState.status,
      movesCount: getMatchMoveCount(history),
      isOnline: Boolean(onlineMatch),
      timeControlSeconds: onlineMatch
        ? onlineMatch.timeControlSeconds
        : activeMatchConfig.timeControlSeconds,
    };

    setPastMatches((prev) => appendMatchRecord(prev, newRecord));
  }, [
    gameState,
    isEditorActive,
    onlineMatch,
    isOnlineMatch,
    myOnlineColor,
    activeMatchConfig,
    settings.elo,
    history,
  ]);

  // Subscribe to live waiting player counts across all 4 online modes (only when RTDB session is active)
  useEffect(() => {
    if (
      !onlineProfile ||
      !rtdbSessionActive ||
      (!(activeTab === 'new_game' && newGameSubTab === 'online') && !isSearchingOnline)
    ) {
      return;
    }
    return subscribeQueueCounts(
      (counts) => setQueueCounts(counts),
      () => {
        // Ignore transient permission/offline listener warnings
      }
    );
  }, [onlineProfile, rtdbSessionActive, activeTab, newGameSubTab, isSearchingOnline]);

  // Subscribe to Coach Web Speech voices & speaking status; stop cleanly on unmount
  useEffect(() => {
    const unsubVoices = coachVoice.onVoicesChange(() => {
      setAvailableVoices(coachVoice.getEnglishVoices());
    });
    const unsubSpeaking = coachVoice.onSpeakingChange((speaking) => {
      setCoachSpeaking(speaking);
    });
    return () => {
      unsubVoices();
      unsubSpeaking();
      coachVoice.stop();
    };
  }, []);

  // Sync body state attribute for accessibility & testability
  useEffect(() => {
    document.body.dataset.state = gameState.status === 'playing' ? 'playing' : 'gameover';
  }, [gameState.status]);

  // Display state: private room staging -> editor canvas -> Coach Show Best preview -> Retry board -> historical ply -> live gameState
  const displayedState: GameState = useMemo(() => {
    if (isPrivateRoomStaging && roomCustomState) return roomCustomState;
    if (isEditorActive) return editorState;
    if (coachReviewActive && previewBestState) return previewBestState.state;
    if (coachReviewActive && retryBoardState) return retryBoardState;
    if (viewPly !== null) {
      if (viewPly === 0 && history.length > 0) {
        return history[0].stateBefore;
      }
      const snap = history.find((h) => h.ply === viewPly);
      if (snap) return snap.stateAfter;
    }
    return gameState;
  }, [
    isPrivateRoomStaging,
    roomCustomState,
    isEditorActive,
    editorState,
    coachReviewActive,
    previewBestState,
    retryBoardState,
    viewPly,
    history,
    gameState,
  ]);

  const isViewingLive =
    !isEditorActive && !isPrivateRoomStaging && !coachReviewActive && viewPly === null;
  const isRetryInputActive =
    coachReviewActive && retryState.status === 'awaiting' && Boolean(retryBoardState);

  // Loop Malevolent Shrine slicing SFX starting 2.3 seconds before the 5.4s activation SFX ends (at 3.1s)
  // with a smooth audio fade-in for as long as the domain remains in effect.
  const hasActiveMalevolentShrine =
    isViewingLive &&
    gameState.status === 'playing' &&
    (gameState.activeZones.some((z) => z.type === 'malevolent_shrine') ||
      vfxList.some((v) => v.kind === 'malevolent_shrine_slash'));

  useEffect(() => {
    soundEngine.setMalevolentShrineLoopActive(
      hasActiveMalevolentShrine && !msLoopPreEndPending
    );
  }, [hasActiveMalevolentShrine, msLoopPreEndPending]);

  useEffect(() => {
    return () => {
      soundEngine.setMalevolentShrineLoopActive(false);
    };
  }, []);

  const isPureStockfish = useMemo(
    () => isStrictlyOrthodoxPosition(gameState),
    [gameState]
  );

  // True whenever any ability/skill animation is currently playing — locks both player & AI moves
  const isAbilityAnimating = useMemo(
    () =>
      zaWarudoAudioPending ||
      flingingPieceIds.size > 0 ||
      vfxList.some(
        (v) =>
          v.kind === 'hollow_purple' ||
          v.kind === 'unlimited_void' ||
          v.kind === 'cleave' ||
          v.kind === 'malevolent_shrine' ||
          v.kind === 'malevolent_shrine_slash' ||
          v.kind === 'serious_punch' ||
          v.kind === 'table_flip' ||
          v.kind === 'za_warudo' ||
          v.kind === 'road_roller' ||
          v.kind === 'star_finger' ||
          v.kind === 'time_erase' ||
          v.kind === 'crimson_chop' ||
          v.kind === 'levy_awakening' ||
          v.kind === 'laser_eye' ||
          v.kind === 'annihilation' ||
          v.kind === 'return_to_zero' ||
          v.kind === 'shield_bash' ||
          v.kind === 'warp_strike' ||
          v.kind === 'shockwave'
      ),
    [zaWarudoAudioPending, flingingPieceIds, vfxList]
  );

  // Trigger a temporary VFX overlay
  const spawnVfx = useCallback((vfx: Omit<VfxOverlay, 'id'>, durationMs = 700) => {
    const id = `vfx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setVfxList((prev) => [...prev, { ...vfx, id }]);
    const timerId = window.setTimeout(() => {
      vfxTimersRef.current = vfxTimersRef.current.filter((t) => t !== timerId);
      setVfxList((prev) => prev.filter((item) => item.id !== id));
    }, durationMs);
    vfxTimersRef.current.push(timerId);
  }, []);

  const triggerScreenShake = useCallback(() => {
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    setIsShaking(false);
    requestAnimationFrame(() => {
      setIsShaking(true);
      shakeTimerRef.current = window.setTimeout(() => {
        setIsShaking(false);
        shakeTimerRef.current = null;
      }, 980);
    });
  }, []);

  const triggerDioTimeSkip = useCallback((durationMs = 400) => {
    if (dioTimeSkipTimerRef.current !== null) {
      window.clearTimeout(dioTimeSkipTimerRef.current);
      dioTimeSkipTimerRef.current = null;
    }
    setDioTimeSkipKey((prev) => (prev ?? 0) + 1);
    dioTimeSkipTimerRef.current = window.setTimeout(() => {
      setDioTimeSkipKey(null);
      dioTimeSkipTimerRef.current = null;
    }, durationMs);
  }, []);

  const cancelPendingZaWarudo = useCallback(() => {
    if (zaWarudoTimerRef.current !== null) {
      window.clearTimeout(zaWarudoTimerRef.current);
      zaWarudoTimerRef.current = null;
    }
    if (seriousPunchTimerRef.current !== null) {
      window.clearTimeout(seriousPunchTimerRef.current);
      seriousPunchTimerRef.current = null;
    }
    if (tableFlipCrackTimerRef.current !== null) {
      window.clearTimeout(tableFlipCrackTimerRef.current);
      tableFlipCrackTimerRef.current = null;
    }
    if (tableFlipLaunchTimerRef.current !== null) {
      window.clearTimeout(tableFlipLaunchTimerRef.current);
      tableFlipLaunchTimerRef.current = null;
    }
    if (tableFlipLandTimerRef.current !== null) {
      window.clearTimeout(tableFlipLandTimerRef.current);
      tableFlipLandTimerRef.current = null;
    }
    if (roadRollerTimerRef.current !== null) {
      window.clearTimeout(roadRollerTimerRef.current);
      roadRollerTimerRef.current = null;
    }
    if (unlimitedVoidTimerRef.current !== null) {
      window.clearTimeout(unlimitedVoidTimerRef.current);
      unlimitedVoidTimerRef.current = null;
    }
    if (cleaveTimerRef.current !== null) {
      window.clearTimeout(cleaveTimerRef.current);
      cleaveTimerRef.current = null;
    }
    if (malevolentShrineTimerRef.current !== null) {
      window.clearTimeout(malevolentShrineTimerRef.current);
      malevolentShrineTimerRef.current = null;
    }
    if (malevolentShrineBellTimerRef.current !== null) {
      window.clearTimeout(malevolentShrineBellTimerRef.current);
      malevolentShrineBellTimerRef.current = null;
    }
    if (malevolentShrineLoopTimerRef.current !== null) {
      window.clearTimeout(malevolentShrineLoopTimerRef.current);
      malevolentShrineLoopTimerRef.current = null;
    }
    for (const timerId of vfxTimersRef.current) {
      window.clearTimeout(timerId);
    }
    vfxTimersRef.current = [];
    setVfxList([]);
    setDyingPieces([]);
    setPiecePositionOverrides({});
    setTremblingPieceIds(new Set());
    setFlingingPieceIds(new Set());
    if (levyCoachTimerRef.current !== null) {
      window.clearTimeout(levyCoachTimerRef.current);
      levyCoachTimerRef.current = null;
    }
    levyCoachIntroShownRef.current.clear();
    setLevyCoachBubbleKey(null);
    setZaWarudoAudioPending(false);
    setMsLoopPreEndPending(false);
  }, []);

  useEffect(() => {
    return () => {
      if (zaWarudoTimerRef.current !== null) {
        window.clearTimeout(zaWarudoTimerRef.current);
      }
      if (seriousPunchTimerRef.current !== null) {
        window.clearTimeout(seriousPunchTimerRef.current);
      }
      if (tableFlipCrackTimerRef.current !== null) {
        window.clearTimeout(tableFlipCrackTimerRef.current);
      }
      if (tableFlipLaunchTimerRef.current !== null) {
        window.clearTimeout(tableFlipLaunchTimerRef.current);
      }
      if (tableFlipLandTimerRef.current !== null) {
        window.clearTimeout(tableFlipLandTimerRef.current);
      }
      if (roadRollerTimerRef.current !== null) {
        window.clearTimeout(roadRollerTimerRef.current);
      }
      if (unlimitedVoidTimerRef.current !== null) {
        window.clearTimeout(unlimitedVoidTimerRef.current);
      }
      if (cleaveTimerRef.current !== null) {
        window.clearTimeout(cleaveTimerRef.current);
      }
      if (malevolentShrineTimerRef.current !== null) {
        window.clearTimeout(malevolentShrineTimerRef.current);
      }
      if (malevolentShrineBellTimerRef.current !== null) {
        window.clearTimeout(malevolentShrineBellTimerRef.current);
      }
      if (malevolentShrineLoopTimerRef.current !== null) {
        window.clearTimeout(malevolentShrineLoopTimerRef.current);
      }
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
      if (dioTimeSkipTimerRef.current !== null) {
        window.clearTimeout(dioTimeSkipTimerRef.current);
      }
      if (levyCoachTimerRef.current !== null) {
        window.clearTimeout(levyCoachTimerRef.current);
      }
      for (const timerId of vfxTimersRef.current) {
        window.clearTimeout(timerId);
      }
      vfxTimersRef.current = [];
    };
  }, []);

  const flashNotice = useCallback((msg: string) => {
    setBannerNotice(msg);
    setTimeout(() => {
      setBannerNotice((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  // Alert player with a subtle notification sound when a brand-new incoming match invite arrives
  useEffect(() => {
    if (!onlineProfile) return;
    if (!invitesInitializedRef.current) {
      for (const inv of incomingMatchInvites) {
        seenInviteCodesRef.current.add(inv.roomCode);
      }
      invitesInitializedRef.current = true;
      return;
    }
    let newestInvite: PrivateRoomDoc | null = null;
    for (const inv of incomingMatchInvites) {
      if (!seenInviteCodesRef.current.has(inv.roomCode)) {
        seenInviteCodesRef.current.add(inv.roomCode);
        if (!newestInvite) newestInvite = inv;
      }
    }
    if (newestInvite) {
      soundEngine.playChatMessage(true);
      flashNotice(`${newestInvite.hostDisplayName} invited you to a match (#${newestInvite.roomCode})!`);
    }
  }, [incomingMatchInvites, onlineProfile, flashNotice]);

  // Evaluate live position whenever gameState (or Private Room custom board) changes
  const evalTargetState = isPrivateRoomStaging && roomCustomState ? roomCustomState : gameState;
  useEffect(() => {
    let cancelled = false;
    const runEval = async () => {
      const score = await engine.evaluatePosition(evalTargetState, 9);
      if (!cancelled) {
        setEvalScore(score);
      }
    };
    runEval();
    return () => {
      cancelled = true;
    };
  }, [engine, evalTargetState]);

  // Offline chess clock countdown timer (runs only during active offline play once first move is made)
  useEffect(() => {
    if (
      isOnlineMatch ||
      gameState.status !== 'playing' ||
      activeMatchConfig.timeControlSeconds === 0 ||
      history.length === 0 ||
      isEditorActive ||
      isPrivateRoomStaging ||
      coachReviewActive ||
      isAbilityAnimating
    ) {
      return;
    }

    const interval = setInterval(() => {
      if (gameState.turn === 'w') {
        setWhiteTime((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            setGameState((cur) =>
              cur.status === 'playing'
                ? { ...cur, status: 'timeout', winner: 'b' }
                : cur
            );
            setGameOverModalOpen(true);
            soundEngine.playGameEnd(activeMatchConfig.playerColor === 'b');
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            setGameState((cur) =>
              cur.status === 'playing'
                ? { ...cur, status: 'timeout', winner: 'w' }
                : cur
            );
            setGameOverModalOpen(true);
            soundEngine.playGameEnd(activeMatchConfig.playerColor === 'w');
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    isOnlineMatch,
    gameState.status,
    gameState.turn,
    activeMatchConfig.timeControlSeconds,
    activeMatchConfig.playerColor,
    history.length,
    isEditorActive,
    isPrivateRoomStaging,
    coachReviewActive,
    isAbilityAnimating,
  ]);

  // Authoritative Online Clock sync (pauses automatically during Domain/ability cutscenes via clockPausedUntil)
  useEffect(() => {
    if (!onlineMatch || !myOnlineColor) {
      setOnlineClockPaused(false);
      return;
    }
    if (onlineMatch.timeControlSeconds === 0) {
      setWhiteTime(null);
      setBlackTime(null);
      setOnlineClockPaused(false);
      return;
    }

    const tick = () => {
      const { whiteMs, blackMs, isPaused } = getLiveClockRemainingMs(
        onlineMatch.clocks,
        onlineMatch.activeTurn,
        Date.now(),
        onlineMatch.timeControlSeconds,
        onlineMatch.status
      );
      setWhiteTime(Math.ceil(whiteMs / 1000));
      setBlackTime(Math.ceil(blackMs / 1000));
      setOnlineClockPaused(isPaused);

      if (
        onlineMatch.status === 'playing' &&
        onlineMatch.stateVersion > 0 &&
        !isPaused &&
        onlineProfileRef.current &&
        timeoutClaimedForMatchRef.current !== onlineMatch.id
      ) {
        if (onlineMatch.activeTurn === 'w' && whiteMs <= 0) {
          timeoutClaimedForMatchRef.current = onlineMatch.id;
          claimOnlineTimeout(onlineMatch.id, onlineProfileRef.current.uid, 'w').catch(() => {
            timeoutClaimedForMatchRef.current = null;
          });
        } else if (onlineMatch.activeTurn === 'b' && blackMs <= 0) {
          timeoutClaimedForMatchRef.current = onlineMatch.id;
          claimOnlineTimeout(onlineMatch.id, onlineProfileRef.current.uid, 'b').catch(() => {
            timeoutClaimedForMatchRef.current = null;
          });
        }
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [onlineMatch, myOnlineColor]);

  // Commit any move (player, AI, or synced online opponent) with smooth piece glide + delayed capture fade + audio + VFX
  const commitMove = useCallback(
    (
      move: ChessMove,
      fromAI = false,
      options?: { skipOnlineSync?: boolean; authoritativeState?: GameState }
    ) => {
      // Clear any leftover delayed Table Flip visual overrides before applying a new move
      if (tableFlipCrackTimerRef.current !== null) {
        window.clearTimeout(tableFlipCrackTimerRef.current);
        tableFlipCrackTimerRef.current = null;
      }
      if (tableFlipLaunchTimerRef.current !== null) {
        window.clearTimeout(tableFlipLaunchTimerRef.current);
        tableFlipLaunchTimerRef.current = null;
      }
      if (tableFlipLandTimerRef.current !== null) {
        window.clearTimeout(tableFlipLandTimerRef.current);
        tableFlipLandTimerRef.current = null;
      }
      setPiecePositionOverrides({});
      setTremblingPieceIds(new Set());
      setFlingingPieceIds(new Set());

      const before = gameStateRef.current;
      const isOnlineCommit = Boolean(onlineMatchRef.current);
      const result = applyMove(
        before,
        move,
        isOnlineCommit ? { requireMovedForAnimeSkills: true } : undefined
      );
      const finalState = options?.authoritativeState
        ? cloneState(options.authoritativeState)
        : result.state;

      const movedPiece = getPieceById(before.pieces, move.pieceId);
      const isTimeStopped =
        before.extraTurnsRemaining > 0 && before.timeStopSource !== 'unlimited_void';
      const animeMovePlan = !move.skillId
        ? getAnimeMoveVfxPlan(movedPiece?.heroId, result.capturedPieces.length > 0, {
            isTimeStopped,
            awakened: Boolean(movedPiece?.awakened),
          })
        : null;

      // Keep captured pieces mounted until impact (delayed for Hollow Purple, Malevolent Shrine, Serious Punch, Road Roller & Annihilation;
      // Cleave, Laser Eye, and Levy Awakening render their own victim piece obliteration/explosion VFX directly)
      if (
        result.capturedPieces.length > 0 &&
        move.skillId !== 'cleave' &&
        move.skillId !== 'laser_eye' &&
        !result.levyAwakening
      ) {
        const now = Date.now();
        const isHollowPurple = move.skillId === 'hollow_purple';
        const isMalevolentShrine = move.skillId === 'malevolent_shrine';
        const isSeriousPunch = move.skillId === 'serious_punch';
        const isRoadRoller = move.skillId === 'road_roller';
        const isAnnihilation = move.skillId === 'annihilation';
        const shrineSlashedIdSet = new Set(result.shrineSlashedPieceIds ?? []);
        const hasTurnShrineSlashes = !isMalevolentShrine && shrineSlashedIdSet.size > 0;
        const dying: DyingPiece[] = result.capturedPieces.map((p) => ({
          piece: p,
          capturedAt: now,
          delayedVaporize: isHollowPurple,
          delayedSlash: isMalevolentShrine,
          delayedTurnSlash: !isMalevolentShrine && shrineSlashedIdSet.has(p.id),
          delayedPunch: isSeriousPunch,
          delayedRoadRoller: isRoadRoller,
          delayedAnnihilation: isAnnihilation,
        }));
        setDyingPieces((prev) => [...prev, ...dying]);
        setTimeout(
          () => {
            setDyingPieces((prev) => prev.filter((d) => d.capturedAt !== now));
          },
          isHollowPurple
            ? 3130
            : isMalevolentShrine
            ? 4000
            : isSeriousPunch
            ? 4150
            : isRoadRoller
            ? 3550
            : isAnnihilation
            ? 5200
            : hasTurnShrineSlashes
            ? 820
            : 250
        );
      }

      // Spawn skill VFX & SFX
      if (move.skillId) {
        soundEngine.playSkill(move.skillId);
        const kindMap: Record<SkillId, VfxOverlay['kind']> = {
          hollow_purple: 'hollow_purple',
          unlimited_void: 'unlimited_void',
          cleave: 'cleave',
          malevolent_shrine: 'malevolent_shrine',
          serious_punch: 'serious_punch',
          serious_table_flip: 'table_flip',
          za_warudo: 'za_warudo',
          road_roller: 'road_roller',
          star_finger: 'star_finger',
          time_erase: 'time_erase',
          crimson_chop: 'crimson_chop',
          laser_eye: 'laser_eye',
          annihilation: 'annihilation',
          return_to_zero: 'return_to_zero',
          shield_bash: 'shield_bash',
          warp_strike: 'warp_strike',
        };
        if (move.skillId === 'za_warudo') {
          // Play Za Warudo SFX immediately, then wait 1.9s before firing screen shake, rainbow wave & greyscale
          cancelPendingZaWarudo();
          setZaWarudoAudioPending(true);
          aiDelayUntilRef.current = performance.now() + 3700;
          const vfxPayload: Omit<VfxOverlay, 'id'> = {
            kind: 'za_warudo',
            originRow: move.fromRow,
            originCol: move.fromCol,
            targetRow: move.toRow,
            targetCol: move.toCol,
            direction: move.skillDirection,
            squares: result.vfxSquares,
          };
          zaWarudoTimerRef.current = window.setTimeout(() => {
            zaWarudoTimerRef.current = null;
            setZaWarudoAudioPending(false);
            triggerScreenShake();
            spawnVfx(vfxPayload, 1800);
          }, 1900);
        } else {
          const isUnlimitedVoid = move.skillId === 'unlimited_void';
          const isMalevolentShrine = move.skillId === 'malevolent_shrine';
          const isSeriousPunch = move.skillId === 'serious_punch';
          const isTableFlip = move.skillId === 'serious_table_flip';
          const isRoadRoller = move.skillId === 'road_roller';
          const isStarFinger = move.skillId === 'star_finger';
          const isCleave = move.skillId === 'cleave';
          const isTimeErase = move.skillId === 'time_erase';
          const isCrimsonChop = move.skillId === 'crimson_chop';
          const isLaserEye = move.skillId === 'laser_eye';
          const isAnnihilation = move.skillId === 'annihilation';
          const vfxDurationMs =
            move.skillId === 'hollow_purple'
              ? 3600
              : isUnlimitedVoid
              ? 8080
              : isMalevolentShrine
              ? 5400
              : isTableFlip
              ? 5850
              : isSeriousPunch
              ? 5100
              : isRoadRoller
              ? 5040
              : isStarFinger
              ? 1350
              : isCleave
              ? 2500
              : isTimeErase
              ? 2300
              : isCrimsonChop
              ? 1250
              : isLaserEye
              ? result.capturedPieces.length > 0
                ? 2050
                : 1050
              : isAnnihilation
              ? 7200
              : 760;
          if (move.skillId === 'hollow_purple') {
            aiDelayUntilRef.current = performance.now() + 3550;
          } else if (isStarFinger) {
            aiDelayUntilRef.current = performance.now() + 1300;
            triggerScreenShake();
          } else if (isTimeErase) {
            aiDelayUntilRef.current = performance.now() + 2250;
            triggerScreenShake();
          } else if (isCrimsonChop) {
            aiDelayUntilRef.current = performance.now() + 1200;
            triggerScreenShake();
          } else if (isLaserEye) {
            const obliterated = result.capturedPieces.length > 0;
            aiDelayUntilRef.current = performance.now() + (obliterated ? 2000 : 1000);
            if (obliterated) {
              window.setTimeout(() => {
                soundEngine.playLevyExplosion();
                triggerScreenShake();
              }, 1000);
            }
          } else if (isAnnihilation) {
            aiDelayUntilRef.current = performance.now() + 7300;
            window.setTimeout(() => triggerScreenShake(), 2250);
            window.setTimeout(() => triggerScreenShake(), 3750);
            window.setTimeout(() => triggerScreenShake(), 4600);
            window.setTimeout(() => triggerScreenShake(), 5250);
            window.setTimeout(() => triggerScreenShake(), 6500);
          } else if (isUnlimitedVoid) {
            aiDelayUntilRef.current = performance.now() + 8080;
            if (unlimitedVoidTimerRef.current !== null) {
              window.clearTimeout(unlimitedVoidTimerRef.current);
            }
            unlimitedVoidTimerRef.current = window.setTimeout(() => {
              unlimitedVoidTimerRef.current = null;
              triggerScreenShake();
            }, 5850);
          } else if (isMalevolentShrine) {
            aiDelayUntilRef.current = performance.now() + 5300;
            if (malevolentShrineTimerRef.current !== null) {
              window.clearTimeout(malevolentShrineTimerRef.current);
            }
            if (malevolentShrineBellTimerRef.current !== null) {
              window.clearTimeout(malevolentShrineBellTimerRef.current);
            }
            if (malevolentShrineLoopTimerRef.current !== null) {
              window.clearTimeout(malevolentShrineLoopTimerRef.current);
            }
            setMsLoopPreEndPending(true);
            malevolentShrineTimerRef.current = window.setTimeout(() => {
              malevolentShrineTimerRef.current = null;
              triggerScreenShake();
            }, 2450);
            malevolentShrineLoopTimerRef.current = window.setTimeout(() => {
              malevolentShrineLoopTimerRef.current = null;
              setMsLoopPreEndPending(false);
            }, 3250);
            malevolentShrineBellTimerRef.current = window.setTimeout(() => {
              malevolentShrineBellTimerRef.current = null;
              triggerScreenShake();
            }, 3900);
          } else if (isTableFlip) {
            aiDelayUntilRef.current = performance.now() + 5750;
            const pushed = result.pushedPieces ?? [];
            if (pushed.length > 0) {
              // Pin affected enemy pieces on their original squares during the hand shove & crack spread
              const holdMap: Record<string, { row: number; col: number }> = {};
              pushed.forEach((p) => {
                holdMap[p.pieceId] = { row: p.fromRow, col: p.fromCol };
              });
              setPiecePositionOverrides(holdMap);
            }
            // 1.90s: Cracks tear the 3x3 perimeter loose — board shudders & pinned enemies tremble
            tableFlipCrackTimerRef.current = window.setTimeout(() => {
              tableFlipCrackTimerRef.current = null;
              triggerScreenShake();
              if (pushed.length > 0) {
                setTremblingPieceIds(new Set(pushed.map((p) => p.pieceId)));
              }
            }, 1900);
            // 2.50s: Ground slab rips skyward — violent shake + fling enemy pieces airborne to landing squares
            tableFlipLaunchTimerRef.current = window.setTimeout(() => {
              tableFlipLaunchTimerRef.current = null;
              triggerScreenShake();
              setTremblingPieceIds(new Set());
              setPiecePositionOverrides({});
              if (pushed.length > 0) {
                setFlingingPieceIds(new Set(pushed.map((p) => p.pieceId)));
                tableFlipLandTimerRef.current = window.setTimeout(() => {
                  tableFlipLandTimerRef.current = null;
                  setFlingingPieceIds(new Set());
                }, 680);
              }
            }, 2500);
          } else if (isSeriousPunch) {
            aiDelayUntilRef.current = performance.now() + 5050;
            if (seriousPunchTimerRef.current !== null) {
              window.clearTimeout(seriousPunchTimerRef.current);
            }
            seriousPunchTimerRef.current = window.setTimeout(() => {
              seriousPunchTimerRef.current = null;
              triggerScreenShake();
            }, 2720);
          } else if (isRoadRoller) {
            aiDelayUntilRef.current = performance.now() + 5040;
            if (roadRollerTimerRef.current !== null) {
              window.clearTimeout(roadRollerTimerRef.current);
            }
            roadRollerTimerRef.current = window.setTimeout(() => {
              roadRollerTimerRef.current = null;
              triggerScreenShake();
            }, 2740);
          } else if (isCleave) {
            aiDelayUntilRef.current = performance.now() + 2450;
            if (cleaveTimerRef.current !== null) {
              window.clearTimeout(cleaveTimerRef.current);
            }
            cleaveTimerRef.current = window.setTimeout(() => {
              cleaveTimerRef.current = null;
              triggerScreenShake();
            }, 900);
          }
          const vfxSquares =
            move.skillId === 'unlimited_void'
              ? result.state.pieces
                  .filter((p) => (p.stunnedTurns ?? 0) > 0)
                  .map((p) => ({ row: p.row, col: p.col }))
              : result.vfxSquares;
          spawnVfx(
            {
              kind: kindMap[move.skillId],
              originRow: move.fromRow,
              originCol: move.fromCol,
              targetRow: move.toRow,
              targetCol: move.toCol,
              direction: move.skillDirection,
              squares: vfxSquares,
              pieceId: movedPiece?.id,
              pieceColor: movedPiece?.color,
              targetPiece: isCleave || isLaserEye ? result.capturedPieces[0] : undefined,
            },
            vfxDurationMs
          );
        }
      } else if (result.levyAwakening) {
        const awk = result.levyAwakening;
        if (awk.alreadyAwakened) {
          // Phase 2 Levy passive counter-laser: 1s laser + gradual red heat -> explosion SFX & realistic fireball
          soundEngine.playLevyLaser();
          aiDelayUntilRef.current = performance.now() + 2050;
          window.setTimeout(() => {
            soundEngine.playLevyExplosion();
            triggerScreenShake();
          }, 1000);
          spawnVfx(
            {
              kind: 'laser_eye',
              originRow: awk.levyRow,
              originCol: awk.levyCol,
              targetRow: awk.fromRow,
              targetCol: awk.fromCol,
              targetPiece: awk.attackerPiece,
            },
            2050
          );
          if (result.state.status !== 'playing') {
            window.setTimeout(
              () => soundEngine.playGameEnd(result.state.winner === activeMatchConfig.playerColor),
              2050
            );
          }
        } else {
          // Phase 1 -> Phase 2 Levy Gotham capture-rejection trap & counter-laser cutscene
          soundEngine.playLevyAwakening();
          aiDelayUntilRef.current = performance.now() + 2450;
          window.setTimeout(() => triggerScreenShake(), 1380);
          spawnVfx(
            {
              kind: 'levy_awakening',
              originRow: awk.levyRow,
              originCol: awk.levyCol,
              targetRow: awk.fromRow,
              targetCol: awk.fromCol,
              targetPiece: awk.attackerPiece,
            },
            2400
          );
          if (result.state.status !== 'playing') {
            window.setTimeout(
              () => soundEngine.playGameEnd(result.state.winner === activeMatchConfig.playerColor),
              2400
            );
          }
        }
      } else {
        // Play arrival sound synchronized cleanly with piece movement (instant for DIO Time Skip)
        const playArrivalAudio = () => {
          if (animeMovePlan) {
            switch (animeMovePlan.audioKind) {
              case 'saitama_normal_punch':
                soundEngine.playSaitamaNormalPunch();
                break;
              case 'saitama_dash':
                soundEngine.playSaitamaDash();
                break;
              case 'gojo_capture':
                soundEngine.playGojoCapture();
                break;
              case 'gojo_move':
                soundEngine.playGojoMove();
                break;
              case 'sukuna_capture':
                soundEngine.playSukunaCapture();
                break;
              case 'sukuna_move':
                soundEngine.playSukunaMove();
                break;
              case 'dio_capture':
                soundEngine.playDioCapture();
                break;
              case 'dio_timeskip':
                soundEngine.playDioTimeSkip();
                break;
              case 'king_crimson_move':
                soundEngine.playKingCrimsonMove();
                break;
              case 'king_crimson_capture':
                soundEngine.playKingCrimsonCapture();
                break;
              case 'levy_explosion':
                soundEngine.playLevyExplosion();
                break;
            }
            if (result.state.status !== 'playing') {
              setTimeout(
                () => soundEngine.playGameEnd(result.state.winner === activeMatchConfig.playerColor),
                240
              );
            }
            return;
          }

          if (result.state.status !== 'playing') {
            soundEngine.playGameEnd(result.state.winner === activeMatchConfig.playerColor);
          } else if (result.state.inCheck) {
            soundEngine.playCheck();
          } else if (move.promotion) {
            soundEngine.playPromote();
          } else if (move.isCastle) {
            soundEngine.playCastle();
          } else if (result.capturedPieces.length > 0) {
            soundEngine.playCapture();
          } else {
            soundEngine.playMove();
          }
        };

        if (fromAI && !animeMovePlan?.instantTeleport) {
          setTimeout(playArrivalAudio, 180);
        } else {
          playArrivalAudio();
        }

        // Anime Hero regular movement & capture board VFX (+ DIO full-screen Time Skip)
        if (animeMovePlan) {
          if (animeMovePlan.vfxKind) {
            spawnVfx(
              {
                kind: animeMovePlan.vfxKind,
                originRow: move.fromRow,
                originCol: move.fromCol,
                targetRow: move.toRow,
                targetCol: move.toCol,
              },
              animeMovePlan.durationMs
            );
          }
          if (animeMovePlan.dioTimeSkipScreen) {
            triggerDioTimeSkip(animeMovePlan.dioTimeSkipDurationMs);
          }
          if (animeMovePlan.screenShake) {
            triggerScreenShake();
          }
        }

        // Requiem Knight Dimensional Shockwave visual feedback
        if (result.vfxSquares && result.vfxSquares.length > 0 && !move.skillId) {
          spawnVfx(
            {
              kind: 'shockwave',
              originRow: move.toRow,
              originCol: move.toCol,
              squares: result.vfxSquares,
            },
            560
          );
        }
      }

      // Turn 2 & Turn 3 Malevolent Shrine Slicing Animation:
      // Unleash sweeping crimson crescent slashes across the 5x5 shrine + razor X-slashes on any
      // pieces eliminated by the domain on Turn 2 and Turn 3 (including the final 3rd move when the shrine expires).
      if (move.skillId !== 'malevolent_shrine') {
        const activeShrineZones = [
          ...result.state.activeZones.filter((z) => z.type === 'malevolent_shrine'),
          ...before.activeZones
            .filter(
              (bz) =>
                bz.type === 'malevolent_shrine' &&
                !result.state.activeZones.some((az) => az.id === bz.id) &&
                Boolean(getPieceById(result.state.pieces, bz.sourcePieceId))
            )
            .map((bz) => {
              const ownerSukuna = getPieceById(result.state.pieces, bz.sourcePieceId);
              return ownerSukuna
                ? { ...bz, centerRow: ownerSukuna.row, centerCol: ownerSukuna.col }
                : bz;
            }),
        ];
        if (activeShrineZones.length > 0) {
          const slashVictims = result.shrineSlashSquares ?? [];
          if (slashVictims.length > 0) {
            triggerScreenShake();
          }
          for (const shrine of activeShrineZones) {
            spawnVfx(
              {
                kind: 'malevolent_shrine_slash',
                originRow: shrine.centerRow,
                originCol: shrine.centerCol,
                squares: slashVictims,
              },
              900
            );
          }
        }
      }

      const snap: HistorySnapshot = {
        ply: history.length + 1,
        san: result.san,
        uci: result.uci,
        mover: before.turn,
        move,
        stateBefore: before,
        stateAfter: finalState,
        capturedPieces: result.capturedPieces,
      };

      setGameState(finalState);
      setHistory((prev) => [...prev, snap]);
      setViewPly(null);
      setSelectedPieceId(null);
      setActiveSkill(null);
      setPendingPromotion(null);
      setReviewReport(null);

      // Sync local player's action to Firestore when inside a live online match
      const activeOnline = onlineMatchRef.current;
      const activeProfile = onlineProfileRef.current;
      const liveUid = auth.currentUser?.uid ?? activeProfile?.uid ?? null;
      if (activeOnline && liveUid && !options?.skipOnlineSync && !fromAI) {
        const myColor: Color | null = deriveOnlineMatchColor(activeOnline, liveUid);
        if (myColor && activeOnline.status === 'playing' && activeOnline.activeTurn === myColor) {
          const actionType: OnlineActionType = move.isPassTurn
            ? 'pass'
            : move.skillId
            ? 'skill'
            : 'move';
          const cutsceneMs = getActionCutsceneMs(actionType, move, {
            levyAwakening: Boolean(result.levyAwakening),
          });
          const expectedVersion = activeOnline.stateVersion;
          lastSyncedVersionRef.current = Math.max(
            lastSyncedVersionRef.current,
            expectedVersion + 1
          );
          commitOnlineActionTransaction({
            matchId: activeOnline.id,
            actorUid: liveUid,
            actorColor: myColor,
            expectedVersion,
            actionType,
            payload: { move },
            nextState: finalState,
            san: result.san,
            cutsceneMs,
          }).catch((err) => {
            console.warn('[Online Sync] Commit failed, resyncing:', err);
            const latest = onlineMatchRef.current;
            if (latest) {
              lastSyncedVersionRef.current = latest.stateVersion;
              setGameState(cloneState(latest.stateSnapshot));
            }
            flashNotice(
              extractReadableErrorMessage(err, 'Move sync conflict — resynced board.')
            );
          });
        }
      }

      if (finalState.status !== 'playing') {
        setTimeout(
          () => setGameOverModalOpen(true),
          move.skillId === 'hollow_purple'
            ? 3650
            : move.skillId === 'serious_punch' || move.skillId === 'road_roller'
            ? 5050
            : move.skillId === 'annihilation'
            ? 7250
            : 420
        );
      }
    },
    [
      history.length,
      activeMatchConfig.playerColor,
      spawnVfx,
      triggerScreenShake,
      triggerDioTimeSkip,
      cancelPendingZaWarudo,
      flashNotice,
    ]
  );

  commitMoveRef.current = commitMove;

  const resetBoardForOnlineLobby = useCallback(
    (modeOverride?: OnlineModeId, tcOverride?: OnlineTimeControl) => {
      const targetMode = modeOverride ?? onlineMode;
      const targetTc = normalizeOnlineTimeControl(
        targetMode,
        tcOverride ?? onlineTimeControl
      );
      aiTurnTokenRef.current += 1;
      cancelPendingZaWarudo();
      coachVoice.stop();
      setAiThinking(false);
      setGameState(createOnlineModeState(targetMode, generateMatchSeed()));
      setHistory([]);
      setViewPly(null);
      setSelectedPieceId(null);
      setActiveSkill(null);
      setPendingPromotion(null);
      setDyingPieces([]);
      setRejectedCapturePopup(null);
      setKnockbackImpactSquare(null);
      setGameOverModalOpen(false);
      setReviewOpen(false);
      setCoachReviewActive(false);
      setPreviewBestState(null);
      setRetryBoardState(null);
      setRetryState({ status: 'idle' });
      setReviewReport(null);
      setFlipped(false);
      setWhiteTime(targetTc > 0 ? targetTc : null);
      setBlackTime(targetTc > 0 ? targetTc : null);
      matchSessionIdRef.current = `match_${Date.now()}`;
    },
    [onlineMode, onlineTimeControl, cancelPendingZaWarudo]
  );

  // Enter an online match by matchId (immediately refreshing board & clearing any prior match/room)
  const enterOnlineMatch = useCallback(
    (matchId: string) => {
      leftOnlineMatchIdsRef.current.delete(matchId);
      aiTurnTokenRef.current += 1;
      cancelPendingZaWarudo();
      coachVoice.stop();
      setAiThinking(false);
      setIsSearchingOnline(false);

      const stagedRoomDoc = hostedRoomRef.current?.doc;
      if (stagedRoomDoc?.customPieces && stagedRoomDoc.customPieces.length > 0) {
        setGameState(
          buildCustomOnlineState(
            stagedRoomDoc.customPieces,
            stagedRoomDoc.customTurn ?? 'w'
          )
        );
      } else {
        setGameState(createOnlineModeState(onlineMode, generateMatchSeed()));
      }

      const effectiveTc = normalizeOnlineTimeControl(onlineMode, onlineTimeControl);
      setWhiteTime(effectiveTc > 0 ? effectiveTc : null);
      setBlackTime(effectiveTc > 0 ? effectiveTc : null);

      hostedRoomRef.current = null;
      setHostedRoom(null);
      setHostColorChoice('random');
      onlineMatchRef.current = null;
      setOnlineMatch(null);
      setOnlineClockPaused(false);
      setMatchChatMessages([]);
      setOnlineLobbyError(null);
      setGameOverModalOpen(false);
      setReviewOpen(false);
      setCoachReviewActive(false);
      setPreviewBestState(null);
      setRetryBoardState(null);
      setRetryState({ status: 'idle' });
      setReviewReport(null);
      setHistory([]);
      setDyingPieces([]);
      setRejectedCapturePopup(null);
      setKnockbackImpactSquare(null);
      setSelectedPieceId(null);
      setActiveSkill(null);
      setPendingPromotion(null);
      setViewPly(null);
      lastSyncedVersionRef.current = -1;
      autoOrientedMatchKeyRef.current = null;
      timeoutClaimedForMatchRef.current = null;
      activeOnlineMatchIdRef.current = matchId;
      pendingJoinSfxMatchIdRef.current = matchId;
      sessionStorage.setItem(ONLINE_MATCH_STORAGE_KEY, matchId);
      setOnlineMatchId(matchId);
      setActiveTab('new_game');
      setNewGameSubTab('online');
    },
    [cancelPendingZaWarudo, onlineMode, onlineTimeControl]
  );

  // Live Firestore subscription for the active online match
  useEffect(() => {
    if (!onlineMatchId) {
      setOnlineMatch(null);
      activeOnlineMatchIdRef.current = null;
      return;
    }

    let initializedForThisMatch = false;

    const unsub = subscribeOnlineMatch(
      onlineMatchId,
      (docData) => {
        if (!docData) {
          pendingJoinSfxMatchIdRef.current = null;
          sessionStorage.removeItem(ONLINE_MATCH_STORAGE_KEY);
          setOnlineMatch(null);
          setOnlineMatchId(null);
          return;
        }

        const liveUid = auth.currentUser?.uid ?? onlineProfileRef.current?.uid ?? null;
        const myColor: Color | null = deriveOnlineMatchColor(docData, liveUid);

        const prevDoc = onlineMatchRef.current;
        onlineMatchRef.current = docData;
        setOnlineMatch(docData);

        // First hydration for this match -> auto-flip for Black & load initial snapshot
        if (!initializedForThisMatch || prevDoc?.id !== docData.id) {
          initializedForThisMatch = true;
          lastSyncedVersionRef.current = docData.stateVersion;
          cancelPendingZaWarudo();
          coachVoice.stop();
          setGameState(cloneState(docData.stateSnapshot));
          setHistory([]);
          setDyingPieces([]);
          setRejectedCapturePopup(null);
          setKnockbackImpactSquare(null);
          setSelectedPieceId(null);
          setActiveSkill(null);
          setPendingPromotion(null);
          setViewPly(null);
          setReviewOpen(false);
          setCoachReviewActive(false);
          setPreviewBestState(null);
          setRetryBoardState(null);
          setRetryState({ status: 'idle' });
          setReviewReport(null);
          if (docData.timeControlSeconds > 0) {
            setWhiteTime(Math.ceil(docData.clocks.whiteMs / 1000));
            setBlackTime(Math.ceil(docData.clocks.blackMs / 1000));
          } else {
            setWhiteTime(null);
            setBlackTime(null);
          }
          if (myColor) {
            const isSelfMatch = docData.whiteUid === docData.blackUid;
            autoOrientedMatchKeyRef.current = isSelfMatch
              ? `${docData.id}:self`
              : `${docData.id}:${myColor}`;
            setFlipped(isSelfMatch ? false : shouldFlipBoardForPlayer(myColor));
          }
          if (docData.status === 'finished') {
            if (pendingJoinSfxMatchIdRef.current === docData.id) {
              pendingJoinSfxMatchIdRef.current = null;
            }
            setGameOverModalOpen(true);
          } else {
            if (pendingJoinSfxMatchIdRef.current === docData.id) {
              pendingJoinSfxMatchIdRef.current = null;
              soundEngine.playMatchJoined();
            }
            setGameOverModalOpen(false);
            if (
              docData.mode === 'anime_chaos' ||
              docData.stateSnapshot.pieces.some((p) => p.tier === 'anime')
            ) {
              flashNotice(
                'Online Rule: Move each anime piece at least 1x before activating its abilities.'
              );
            }
          }
          return;
        }

        // Auto-transition into Rematch match once both players accept
        if (docData.rematchMatchId && docData.rematchMatchId !== onlineMatchId) {
          enterOnlineMatch(docData.rematchMatchId);
          return;
        }

        // Apply remote opponent action when stateVersion advances
        if (docData.stateVersion > lastSyncedVersionRef.current) {
          const prevVersion = lastSyncedVersionRef.current;
          lastSyncedVersionRef.current = docData.stateVersion;
          const action = docData.lastAction;

          if (action) {
            if (action.type === 'rewind') {
              const rewindSteps =
                typeof action.payload?.rewindSteps === 'number'
                  ? action.payload.rewindSteps
                  : 2;
              soundEngine.playSkill('return_to_zero');
              const reqKing = docData.stateSnapshot.pieces.find(
                (p) => p.type === 'k' && p.tier === 'requiem'
              );
              spawnVfx(
                {
                  kind: 'return_to_zero',
                  originRow: reqKing?.row ?? 4,
                  originCol: reqKing?.col ?? 4,
                },
                750
              );
              setGameState(cloneState(docData.stateSnapshot));
              setHistory((prev) => prev.slice(0, Math.max(0, prev.length - rewindSteps)));
              setSelectedPieceId(null);
              setActiveSkill(null);
              flashNotice('Opponent activated Return to Zero! Turn rewound.');
            } else if (
              docData.stateVersion === prevVersion + 1 &&
              (action.type === 'move' || action.type === 'skill' || action.type === 'pass') &&
              action.payload &&
              action.payload.move
            ) {
              commitMoveRef.current(action.payload.move as ChessMove, true, {
                skipOnlineSync: true,
                authoritativeState: docData.stateSnapshot,
              });
            } else {
              // Version gap / reconnect fallback -> hydrate cleanly from authoritative snapshot
              setGameState(cloneState(docData.stateSnapshot));
            }
          }
        }

        // Handle non-move terminal outcomes (resign, draw agreement, timeout)
        if (prevDoc?.status === 'playing' && docData.status === 'finished') {
          setGameState((cur) => ({
            ...cur,
            status: docData.outcome,
            winner: docData.winner,
          }));
          if (
            docData.outcome === 'resigned' ||
            docData.outcome === 'draw_agreement' ||
            docData.outcome === 'timeout'
          ) {
            soundEngine.playGameEnd(myColor !== null && docData.winner === myColor);
            setGameOverModalOpen(true);
          }
        }
      },
      (err) => {
        console.warn('[Online Match Listener Error]', err);
        setOnlineLobbyError('Lost connection to online match.');
      }
    );

    return () => unsub();
  }, [onlineMatchId, enterOnlineMatch, spawnVfx, flashNotice, cancelPendingZaWarudo]);

  // Listen to own Quick Match queue ticket for match pairing
  useEffect(() => {
    if (!isSearchingOnline || !onlineProfile) return;
    return subscribeMyQueueTicket(
      onlineProfile.uid,
      (matchId) => {
        if (leftOnlineMatchIdsRef.current.has(matchId)) {
          return;
        }
        enterOnlineMatch(matchId);
      },
      (err) => {
        setIsSearchingOnline(false);
        setOnlineLobbyError(
          extractReadableErrorMessage(err, 'Quick Match queue listener failed.')
        );
      },
      leftOnlineMatchIdsRef.current
    );
  }, [isSearchingOnline, onlineProfile, enterOnlineMatch]);

  // Launch an AI fallback match using the chosen online mode when 25s search timer expires
  const launchOnlineAiFallback = useCallback(() => {
    if (hostedRoomRef.current || activeOnlineMatchIdRef.current || onlineMatchRef.current) {
      setIsSearchingOnline(false);
      return;
    }
    const profile = onlineProfileRef.current;
    if (profile) {
      leaveQuickMatchQueue(profile.uid).catch(() => {});
    }
    setIsSearchingOnline(false);
    aiTurnTokenRef.current += 1;
    cancelPendingZaWarudo();
    coachVoice.stop();

    const seed = generateMatchSeed();
    const fresh = createOnlineModeState(onlineMode, seed);
    const mappedMode: GameModeId =
      onlineMode === 'normal'
        ? 'classic'
        : onlineMode === 'buffed'
        ? 'buffed_opponent'
        : onlineMode === 'requiem'
        ? 'requiem_chaos'
        : 'anime_squad';

    const effectiveTimeControl = normalizeOnlineTimeControl(onlineMode, onlineTimeControl);
    setSettings((prev) => ({
      ...prev,
      mode: mappedMode,
      vsHuman: false,
      playerColor: 'w',
      timeControlSeconds: effectiveTimeControl,
    }));
    setActiveMatchConfig({
      mode: mappedMode,
      vsHuman: false,
      playerColor: 'w',
      timeControlSeconds: effectiveTimeControl,
    });
    setGameState(fresh);
    setHistory([]);
    setViewPly(null);
    setSelectedPieceId(null);
    setActiveSkill(null);
    setPendingPromotion(null);
    setDyingPieces([]);
    setGameOverModalOpen(false);
    setReviewOpen(false);
    setCoachReviewActive(false);
    setReviewReport(null);
    setFlipped(false);
    matchSessionIdRef.current = `match_${Date.now()}`;
    setWhiteTime(effectiveTimeControl > 0 ? effectiveTimeControl : null);
    setBlackTime(effectiveTimeControl > 0 ? effectiveTimeControl : null);
    setActiveTab('history');
    setHistorySubTab('live');
    flashNotice(
      `No online player found in 25s — matched with AI (${ONLINE_MODE_BY_ID[onlineMode].name})!`
    );
  }, [onlineMode, onlineTimeControl, cancelPendingZaWarudo, flashNotice]);

  // 25s Quick Match countdown & optional AI fallback
  useEffect(() => {
    if (!isSearchingOnline) return;
    setSearchSecondsLeft(25);
    const interval = window.setInterval(() => {
      setSearchSecondsLeft((prev) => {
        if (prev <= 1) {
          if (aiFallbackEnabled) {
            window.clearInterval(interval);
            window.setTimeout(() => launchOnlineAiFallback(), 0);
            return 0;
          }
          return 25;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isSearchingOnline, aiFallbackEnabled, launchOnlineAiFallback]);

  // Subscribe to Private Room for both host and joined guest (updates live custom board & launches match)
  useEffect(() => {
    if (!hostedRoom?.roomCode) return;
    return subscribePrivateRoom(
      hostedRoom.roomCode,
      (roomDoc) => {
        if (!roomDoc) {
          setHostedRoom(null);
          return;
        }
        const profile = onlineProfileRef.current;
        if (roomDoc.status === 'started' && roomDoc.matchId) {
          enterOnlineMatch(roomDoc.matchId);
          return;
        }
        if (roomDoc.status === 'cancelled') {
          setHostedRoom(null);
          flashNotice('Private room was cancelled by host.');
          return;
        }
        // If guest left or was cleared while we are NOT the host, exit staging room
        if (roomDoc.status === 'open' && !roomDoc.guestUid && profile && roomDoc.hostUid !== profile.uid) {
          setHostedRoom(null);
          return;
        }
        const prevRoomDoc = hostedRoomRef.current?.doc;
        if (
          prevRoomDoc?.status === 'open' &&
          roomDoc.status === 'ready' &&
          profile &&
          roomDoc.hostUid === profile.uid
        ) {
          setActiveTab('new_game');
          setNewGameSubTab('online');
          flashNotice(
            `${roomDoc.guestDisplayName ?? 'Friend'} joined your party! Click Start Match to begin.`
          );
        }
        setHostedRoom((prev) => (prev ? { ...prev, doc: roomDoc } : null));
      },
      (err) => {
        setOnlineLobbyError(
          extractReadableErrorMessage(err, 'Private room listener error.')
        );
      }
    );
  }, [hostedRoom?.roomCode, enterOnlineMatch, flashNotice]);

  // Subscribe to live Online Match chat messages whenever in an online match
  useEffect(() => {
    const myUid = onlineProfile?.uid;
    if (!onlineMatchId || !myUid) {
      setMatchChatMessages([]);
      return;
    }
    let initialized = false;
    const seenIds = new Set<string>();
    return subscribeMatchChat(
      onlineMatchId,
      (msgs) => {
        if (!initialized) {
          for (const msg of msgs) seenIds.add(msg.id);
          initialized = true;
        } else {
          let hasIncoming = false;
          let hasOwn = false;
          for (const msg of msgs) {
            if (!seenIds.has(msg.id)) {
              seenIds.add(msg.id);
              if (msg.senderUid !== myUid) hasIncoming = true;
              else hasOwn = true;
            }
          }
          if (hasIncoming) soundEngine.playChatMessage(true);
          else if (hasOwn) soundEngine.playChatMessage(false);
        }
        setMatchChatMessages(msgs);
      },
      () => {}
    );
  }, [onlineMatchId, onlineProfile?.uid]);

  // Subscribe to live Custom/Private Room chat messages whenever hosting/waiting in a room
  useEffect(() => {
    const myUid = onlineProfile?.uid;
    if (!hostedRoom?.roomCode || !myUid) {
      setRoomChatMessages([]);
      return;
    }
    let initialized = false;
    const seenIds = new Set<string>();
    return subscribeRoomChat(
      hostedRoom.roomCode,
      (msgs) => {
        if (!initialized) {
          for (const msg of msgs) seenIds.add(msg.id);
          initialized = true;
        } else {
          let hasIncoming = false;
          let hasOwn = false;
          for (const msg of msgs) {
            if (!seenIds.has(msg.id)) {
              seenIds.add(msg.id);
              if (msg.senderUid !== myUid) hasIncoming = true;
              else hasOwn = true;
            }
          }
          if (hasIncoming) soundEngine.playChatMessage(true);
          else if (hasOwn) soundEngine.playChatMessage(false);
        }
        setRoomChatMessages(msgs);
      },
      () => {}
    );
  }, [hostedRoom?.roomCode, onlineProfile?.uid]);

  const handleSendMatchChat = useCallback(
    async (text: string) => {
      if (!onlineMatchId || !onlineProfile) return;
      await sendMatchChatMessage({
        matchId: onlineMatchId,
        senderUid: onlineProfile.uid,
        senderName: onlineProfile.displayName,
        text,
      });
    },
    [onlineMatchId, onlineProfile]
  );

  const handleSendRoomChat = useCallback(
    async (text: string) => {
      if (!hostedRoom?.roomCode || !onlineProfile) return;
      await sendRoomChatMessage({
        roomCode: hostedRoom.roomCode,
        senderUid: onlineProfile.uid,
        senderName: onlineProfile.displayName,
        text,
      });
    },
    [hostedRoom?.roomCode, onlineProfile]
  );

  // Handle ?room=CODE deep link once auth state resolves
  useEffect(() => {
    if (!pendingRoomCode || !onlineAuthResolved) return;
    if (!onlineProfile) {
      setActiveTab('new_game');
      setNewGameSubTab('online');
      setAccountModalOpen(true);
      return;
    }

    const code = pendingRoomCode;
    setPendingRoomCode(null);
    // Clean ?room param from URL without reloading
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('room');
    window.history.replaceState({}, '', cleanUrl.toString());

    setActiveTab('new_game');
    setNewGameSubTab('online');
    if (activeOnlineMatchIdRef.current || onlineMatchRef.current) {
      sessionStorage.removeItem(ONLINE_MATCH_STORAGE_KEY);
      activeOnlineMatchIdRef.current = null;
      onlineMatchRef.current = null;
      setOnlineMatchId(null);
      setOnlineMatch(null);
      setOnlineClockPaused(false);
    }
    setIsSearchingOnline(false);
    rtdbControllerRef.current?.ensureOnlineNow();
    joinPrivateRoom({
      roomCode: code,
      uid: onlineProfile.uid,
      displayName: onlineProfile.displayName,
      avatarUrl: playerAvatar,
    })
      .then((res) => {
        if (res.status === 'started' && res.matchId) {
          enterOnlineMatch(res.matchId);
        } else {
          setGameOverModalOpen(false);
          setHistory([]);
          setViewPly(null);
          setSelectedPieceId(null);
          setActiveSkill(null);
          setPendingPromotion(null);
          setDyingPieces([]);
          setHostedRoom({
            roomCode: res.roomCode,
            inviteUrl: res.inviteUrl,
            doc: res.room,
          });
          flashNotice(`Joined ${res.room.hostDisplayName}'s room! Host can customize starting pieces.`);
        }
      })
      .catch((err) => {
        setOnlineLobbyError(
          extractReadableErrorMessage(err, 'Unable to join private room.')
        );
      });
  }, [pendingRoomCode, onlineAuthResolved, onlineProfile, playerAvatar, enterOnlineMatch, flashNotice]);

  // Clean up matchmaking queue ticket on unmount
  useEffect(() => {
    return () => {
      const profile = onlineProfileRef.current;
      if (profile) {
        leaveQuickMatchQueue(profile.uid).catch(() => {});
      }
    };
  }, []);

  // Trigger AI opponent move with natural 180ms+ pacing beat (strictly blocked in online sessions, party rooms & during ability animations)
  useEffect(() => {
    const isAiTurn =
      !hasActiveOnlineSession &&
      !isOnlineMatch &&
      !isPrivateRoomStaging &&
      !(activeTab === 'new_game' && newGameSubTab === 'online') &&
      !activeMatchConfig.vsHuman &&
      !isEditorActive &&
      !coachReviewActive &&
      !isAbilityAnimating &&
      gameState.status === 'playing' &&
      gameState.turn !== activeMatchConfig.playerColor;

    if (!isAiTurn) {
      setAiThinking(false);
      return;
    }

    const token = ++aiTurnTokenRef.current;
    setAiThinking(true);
    const startTs = performance.now();

    const runAi = async () => {
      try {
        const res = await engine.chooseMove(gameState, settings.elo);
        if (token !== aiTurnTokenRef.current) return;

        // Enforce a natural ~280ms pacing beat & respect long cinematic skill VFX
        const elapsed = performance.now() - startTs;
        const skillWait = aiDelayUntilRef.current - performance.now();
        const waitMs = Math.max(0, 280 - elapsed, skillWait);
        if (waitMs > 0) {
          await new Promise((r) => setTimeout(r, waitMs));
        }
        if (token !== aiTurnTokenRef.current || hasActiveOnlineSession) return;

        setAiThinking(false);
        if (res.move) {
          commitMove(res.move, true);
        }
      } catch (err) {
        console.warn('[App] AI move error:', err);
        if (token === aiTurnTokenRef.current) {
          setAiThinking(false);
        }
      }
    };

    runAi();
  }, [
    hasActiveOnlineSession,
    isOnlineMatch,
    isPrivateRoomStaging,
    activeTab,
    newGameSubTab,
    gameState,
    activeMatchConfig.vsHuman,
    activeMatchConfig.playerColor,
    settings.elo,
    isEditorActive,
    coachReviewActive,
    isAbilityAnimating,
    engine,
    commitMove,
  ]);

  const interactiveBoardState =
    isRetryInputActive && retryBoardState ? retryBoardState : gameState;

  // All legal moves for current interactive board (live match OR active Retry board)
  const allLegalMoves = useMemo(() => {
    if (isRetryInputActive && retryBoardState) {
      return generateLegalMoves(retryBoardState, true);
    }
    return isViewingLive && gameState.status === 'playing'
      ? generateLegalMoves(
          gameState,
          true,
          isOnlineMatch ? { requireMovedForAnimeSkills: true } : undefined
        )
      : [];
  }, [gameState, isViewingLive, isRetryInputActive, retryBoardState, isOnlineMatch]);

  const selectedPiece = useMemo(
    () => (selectedPieceId ? getPieceById(displayedState.pieces, selectedPieceId) ?? null : null),
    [displayedState.pieces, selectedPieceId]
  );

  // Active anime / buffed / requiem piece whose Codex card appears to the left of the EvalBar
  const codexPiece: CodexPreviewPiece | null = useMemo(() => {
    if (isPrivateRoomHostCustomizing) {
      if (roomBrush.kind === 'piece' && isSpecialCodexPiece(roomBrush)) {
        return {
          color: roomBrush.color,
          type: roomBrush.type,
          tier: roomBrush.tier,
          heroId: roomBrush.heroId,
        };
      }
      return null;
    }
    if (isEditorActive) {
      if (editorBrush.kind === 'piece' && isSpecialCodexPiece(editorBrush)) {
        return {
          color: editorBrush.color,
          type: editorBrush.type,
          tier: editorBrush.tier,
          heroId: editorBrush.heroId,
        };
      }
      return null;
    }
    if (!isViewingLive && !isRetryInputActive) return null;
    const activeCandidate = activeSkill?.piece ?? selectedPiece;
    if (activeCandidate && isSpecialCodexPiece(activeCandidate)) {
      return activeCandidate;
    }
    return null;
  }, [
    isPrivateRoomHostCustomizing,
    roomBrush,
    isEditorActive,
    editorBrush,
    isViewingLive,
    isRetryInputActive,
    activeSkill,
    selectedPiece,
  ]);

  const hasSpecialPieces = useMemo(
    () => Boolean(codexPiece) || displayedState.pieces.some((p) => isSpecialCodexPiece(p)),
    [codexPiece, displayedState.pieces]
  );

  const boardWidthClass = hasSpecialPieces
    ? 'w-[min(88vw,calc(100vh-175px),680px)] lg:w-[min(calc(100vh-175px),calc(100vw-944px),640px)] xl:w-[min(calc(100vh-175px),calc(100vw-1012px),680px)]'
    : 'w-[min(88vw,calc(100vh-175px),680px)]';

  const legalMovesForSelected = useMemo(() => {
    if (!selectedPieceId || (!isViewingLive && !isRetryInputActive)) return [];
    return allLegalMoves.filter((m) => m.pieceId === selectedPieceId);
  }, [allLegalMoves, selectedPieceId, isViewingLive, isRetryInputActive]);

  const blockedCapturesForSelected = useMemo(() => {
    if (!selectedPiece || (!isViewingLive && !isRetryInputActive)) return [];
    return getBlockedCapturesForPiece(interactiveBoardState, selectedPiece);
  }, [interactiveBoardState, selectedPiece, isViewingLive, isRetryInputActive]);

  const triggerBlockedCaptureKnockback = useCallback(
    (blocked: BlockedCaptureRejection) => {
      if (knockbackRecoilTimerRef.current !== null) {
        window.clearTimeout(knockbackRecoilTimerRef.current);
        knockbackRecoilTimerRef.current = null;
      }
      if (knockbackClearTimerRef.current !== null) {
        window.clearTimeout(knockbackClearTimerRef.current);
        knockbackClearTimerRef.current = null;
      }
      if (rejectedPopupTimerRef.current !== null) {
        window.clearTimeout(rejectedPopupTimerRef.current);
        rejectedPopupTimerRef.current = null;
      }

      // Lunge attacking piece 75% toward the protected anime/domain piece
      const lungeRow = blocked.fromRow + (blocked.toRow - blocked.fromRow) * 0.75;
      const lungeCol = blocked.fromCol + (blocked.toCol - blocked.fromCol) * 0.75;
      setPiecePositionOverrides((prev) => ({
        ...prev,
        [blocked.attackerId]: { row: lungeRow, col: lungeCol },
      }));
      setKnockbackImpactSquare({
        row: blocked.toRow,
        col: blocked.toCol,
        heroId: blocked.heroId,
      });

      // Play Gojo / Saitama custom block voice SFX (or fallback deflection SFX)
      soundEngine.playBlockedCapture(blocked.heroId);

      // Instant knockback to original position + screen shake (does NOT count as a move)
      knockbackRecoilTimerRef.current = window.setTimeout(() => {
        knockbackRecoilTimerRef.current = null;
        setPiecePositionOverrides((prev) => {
          const next = { ...prev };
          delete next[blocked.attackerId];
          return next;
        });
        triggerScreenShake();
      }, 95);

      knockbackClearTimerRef.current = window.setTimeout(() => {
        knockbackClearTimerRef.current = null;
        setKnockbackImpactSquare(null);
      }, 520);

      const targetPiece = getPieceById(interactiveBoardState.pieces, blocked.targetId);
      setRejectedCapturePopup({
        id: `reject_${Date.now()}`,
        title: blocked.title,
        reason: blocked.reason,
        heroId: blocked.heroId,
        targetPiece,
      });

      rejectedPopupTimerRef.current = window.setTimeout(() => {
        rejectedPopupTimerRef.current = null;
        setRejectedCapturePopup(null);
      }, 4500);
    },
    [interactiveBoardState.pieces, triggerScreenShake]
  );

  const canHumanInteract =
    isRetryInputActive ||
    (isViewingLive &&
      gameState.status === 'playing' &&
      !aiThinking &&
      !isAbilityAnimating &&
      (hasActiveOnlineSession
        ? isOnlineMatch && onlineMatch?.status === 'playing' && gameState.turn === myOnlineColor
        : activeMatchConfig.vsHuman || gameState.turn === activeMatchConfig.playerColor));

  // Evaluate a player's Retry attempt during Coach Review without touching match history
  const handleRetryAttempt = useCallback(
    async (candidate: ChessMove) => {
      if (!retryBoardState || !reviewReport || viewPly === null) return;
      const analyzed = reviewReport.moves.find((m) => m.ply === viewPly);
      if (!analyzed) return;

      const applied = applyMove(retryBoardState, candidate);
      setRetryBoardState(applied.state);
      setSelectedPieceId(null);

      if (applied.capturedPieces.length > 0) soundEngine.playCapture();
      else soundEngine.playMove();

      // Exact match to engine best move -> immediate celebration
      if (analyzed.bestMoveUci && applied.uci === analyzed.bestMoveUci) {
        setRetryState({
          status: 'success',
          playedSan: applied.san,
          matchedBest: true,
          evalLabel: analyzed.evalBeforeLabel,
          evalScore: analyzed.evalBefore,
        });
        return;
      }

      // Otherwise evaluate the tried move quickly to verify if it's genuinely stronger
      const retryEval = await engine.evaluatePosition(applied.state, 8);
      const beforeMover =
        analyzed.mover === 'w'
          ? scoreToNumericCp(analyzed.evalBefore)
          : -scoreToNumericCp(analyzed.evalBefore);
      const afterRetryMover =
        analyzed.mover === 'w'
          ? scoreToNumericCp(retryEval)
          : -scoreToNumericCp(retryEval);
      const afterGameMover =
        analyzed.mover === 'w'
          ? scoreToNumericCp(analyzed.evalAfter)
          : -scoreToNumericCp(analyzed.evalAfter);

      const retryCpLoss = Math.max(0, beforeMover - afterRetryMover);
      const improvedBy = afterRetryMover - afterGameMover;

      if (
        applied.state.status === 'checkmate' ||
        retryCpLoss <= 35 ||
        (improvedBy >= 90 && retryCpLoss <= 85)
      ) {
        setRetryState({
          status: 'success',
          playedSan: applied.san,
          matchedBest: retryCpLoss <= 15,
          evalLabel: formatEvalLabel(retryEval),
          evalScore: retryEval,
        });
      } else {
        setRetryState({
          status: 'wrong',
          playedSan: applied.san,
          matchedBest: false,
          evalLabel: formatEvalLabel(retryEval),
          evalScore: retryEval,
        });
      }
    },
    [engine, retryBoardState, reviewReport, viewPly]
  );

  const tryExecutePieceMove = useCallback(
    (pieceId: string, toRow: number, toCol: number) => {
      if (!canHumanInteract) return;
      const candidates = allLegalMoves.filter(
        (m) => m.pieceId === pieceId && !m.skillId && m.toRow === toRow && m.toCol === toCol
      );
      if (candidates.length === 0) {
        const blocked = getBlockedCaptureAt(interactiveBoardState, pieceId, toRow, toCol);
        if (blocked) {
          triggerBlockedCaptureKnockback(blocked);
        }
        return;
      }

      if (isRetryInputActive) {
        // Default to Queen promotion during quick retry if pawn reaches last rank
        const chosen = candidates.find((c) => c.promotion === 'q') ?? candidates[0];
        handleRetryAttempt(chosen);
        return;
      }

      // Check if promotion choice is needed
      if (candidates.length > 1 && candidates.some((c) => c.promotion)) {
        const piece = getPieceById(gameState.pieces, pieceId);
        if (piece) {
          setPendingPromotion({ baseMove: candidates[0], piece });
          return;
        }
      }

      setRejectedCapturePopup(null);
      commitMove(candidates[0], false);
    },
    [
      allLegalMoves,
      canHumanInteract,
      commitMove,
      gameState.pieces,
      handleRetryAttempt,
      interactiveBoardState,
      isRetryInputActive,
      triggerBlockedCaptureKnockback,
    ]
  );

  const mutatePrivateRoomBoard = useCallback(
    (
      updater: (
        prevPieces: PrivateRoomPieceSpec[],
        prevTurn: Color
      ) => { pieces: PrivateRoomPieceSpec[]; turn: Color }
    ) => {
      const cur = hostedRoomRef.current;
      const profile = onlineProfileRef.current;
      if (!cur?.doc || cur.doc.status !== 'ready' || !profile || cur.doc.hostUid !== profile.uid) {
        return;
      }
      const { pieces, turn } = updater(cur.doc.customPieces ?? [], cur.doc.customTurn ?? 'w');
      const nextRoom: typeof cur = {
        ...cur,
        doc: {
          ...cur.doc,
          customPieces: pieces,
          customTurn: turn,
        },
      };
      hostedRoomRef.current = nextRoom;
      setHostedRoom(nextRoom);
      updatePrivateRoomBoard({
        roomCode: cur.roomCode,
        pieces,
        turn,
      }).catch((err) => {
        setOnlineLobbyError(
          extractReadableErrorMessage(err, 'Unable to sync custom pieces.')
        );
      });
    },
    []
  );

  // Handle board square clicks (Play Mode + Solo Editor Mode + Private Room Host Customizer)
  const handleSquareClick = useCallback(
    (row: number, col: number) => {
      soundEngine.unlock();
      if (isPrivateRoomHostCustomizing) {
        mutatePrivateRoomBoard((prevPieces, turn) => {
          const next = prevPieces.filter((p) => !(p.row === row && p.col === col));
          if (roomBrush.kind === 'erase') {
            return { pieces: next, turn };
          }
          const filtered =
            roomBrush.type === 'k' && roomBrush.tier !== 'anime'
              ? next.filter((p) => !(p.color === roomBrush.color && p.type === 'k'))
              : next;
          const added: PrivateRoomPieceSpec = {
            color: roomBrush.color,
            type: roomBrush.type,
            tier: roomBrush.tier,
            row,
            col,
          };
          if (roomBrush.heroId) {
            added.heroId = roomBrush.heroId;
          }
          return { pieces: [...filtered, added], turn };
        });
        return;
      }

      if (isEditorActive) {
        setEditorState((prev) => {
          const next = cloneState(prev);
          const existingIdx = next.pieces.findIndex((p) => p.row === row && p.col === col);
          if (editorBrush.kind === 'erase') {
            if (existingIdx !== -1) next.pieces.splice(existingIdx, 1);
            return next;
          }
          if (existingIdx !== -1) next.pieces.splice(existingIdx, 1);
          // Enforce single King per color for clean custom games
          if (editorBrush.type === 'k' && editorBrush.tier !== 'anime') {
            next.pieces = next.pieces.filter(
              (p) => !(p.color === editorBrush.color && p.type === 'k')
            );
          }
          next.pieces.push({
            id: makePieceId(`${editorBrush.color}${editorBrush.heroId ?? editorBrush.type}`),
            color: editorBrush.color,
            type: editorBrush.type,
            tier: editorBrush.tier,
            heroId: editorBrush.heroId,
            row,
            col,
            hasMoved: false,
            cooldowns: {},
            usedOnce: {},
          });
          return next;
        });
        return;
      }

      if (!canHumanInteract) return;

      // If clicking a legal destination of currently selected piece -> move!
      if (selectedPieceId) {
        const isDest = legalMovesForSelected.some(
          (m) => !m.skillId && m.toRow === row && m.toCol === col
        );
        if (isDest) {
          tryExecutePieceMove(selectedPieceId, row, col);
          return;
        }
        const blocked = blockedCapturesForSelected.find(
          (b) => b.toRow === row && b.toCol === col
        );
        if (blocked) {
          triggerBlockedCaptureKnockback(blocked);
          return;
        }
      }

      // Otherwise select friendly piece on square (or deselect)
      const clickedPiece = getPieceAt(interactiveBoardState.pieces, row, col);
      if (clickedPiece && clickedPiece.color === interactiveBoardState.turn) {
        const isSelecting = clickedPiece.id !== selectedPieceId;
        setSelectedPieceId(isSelecting ? clickedPiece.id : null);
        setActiveSkill(null);
        if (
          isSelecting &&
          clickedPiece.tier === 'anime' &&
          clickedPiece.heroId === 'levy_gotham' &&
          !levyCoachIntroShownRef.current.has(clickedPiece.id)
        ) {
          levyCoachIntroShownRef.current.add(clickedPiece.id);
          soundEngine.playLevySelected();
          if (levyCoachTimerRef.current !== null) {
            window.clearTimeout(levyCoachTimerRef.current);
          }
          setLevyCoachBubbleKey(Date.now());
          levyCoachTimerRef.current = window.setTimeout(() => {
            levyCoachTimerRef.current = null;
            setLevyCoachBubbleKey(null);
          }, 3600);
        }
      } else {
        setSelectedPieceId(null);
        setActiveSkill(null);
      }
    },
    [
      isPrivateRoomHostCustomizing,
      mutatePrivateRoomBoard,
      roomBrush,
      isEditorActive,
      editorBrush,
      canHumanInteract,
      selectedPieceId,
      legalMovesForSelected,
      blockedCapturesForSelected,
      tryExecutePieceMove,
      triggerBlockedCaptureKnockback,
      interactiveBoardState.pieces,
      interactiveBoardState.turn,
    ]
  );

  // Handle pointer drag-and-drop (Play Mode + Solo Editor Mode + Private Room Host Customizer)
  const handlePieceDragDrop = useCallback(
    (pieceId: string, toRow: number, toCol: number) => {
      soundEngine.unlock();
      if (isPrivateRoomHostCustomizing && roomCustomState) {
        const dragged = roomCustomState.pieces.find((p) => p.id === pieceId);
        if (!dragged || (dragged.row === toRow && dragged.col === toCol)) return;
        const nextPieces = roomCustomState.pieces
          .filter((p) => p.id === pieceId || !(p.row === toRow && p.col === toCol))
          .map((p) => (p.id === pieceId ? { ...p, row: toRow, col: toCol } : p));
        const nextSpecs = serializePiecesToSpecs(nextPieces);
        mutatePrivateRoomBoard((_, turn) => ({ pieces: nextSpecs, turn }));
        return;
      }
      if (isEditorActive) {
        setEditorState((prev) => {
          const next = cloneState(prev);
          const dragged = next.pieces.find((p) => p.id === pieceId);
          if (!dragged) return prev;
          if (dragged.row === toRow && dragged.col === toCol) return prev;
          next.pieces = next.pieces.filter(
            (p) => p.id === pieceId || !(p.row === toRow && p.col === toCol)
          );
          const moved = next.pieces.find((p) => p.id === pieceId);
          if (moved) {
            moved.row = toRow;
            moved.col = toCol;
          }
          return next;
        });
        return;
      }
      if (!canHumanInteract) return;
      tryExecutePieceMove(pieceId, toRow, toCol);
    },
    [
      isPrivateRoomHostCustomizing,
      mutatePrivateRoomBoard,
      roomCustomState,
      isEditorActive,
      canHumanInteract,
      tryExecutePieceMove,
    ]
  );

  const handleEditorRightClick = useCallback(
    (row: number, col: number) => {
      if (isPrivateRoomHostCustomizing) {
        mutatePrivateRoomBoard((prevPieces, turn) => ({
          pieces: prevPieces.filter((p) => !(p.row === row && p.col === col)),
          turn,
        }));
        return;
      }
      setEditorState((prev) => {
        const next = cloneState(prev);
        next.pieces = next.pieces.filter((p) => !(p.row === row && p.col === col));
        return next;
      });
    },
    [isPrivateRoomHostCustomizing, mutatePrivateRoomBoard]
  );

  // Activate a skill from SkillBar
  const handleSelectSkill = useCallback(
    (piece: Piece, skillId: SkillId) => {
      soundEngine.unlock();
      if (!canHumanInteract) return;
      if (
        isOnlineMatch &&
        piece.tier === 'anime' &&
        !piece.hasMoved &&
        !(piece.heroId === 'levy_gotham' && piece.awakened)
      ) {
        flashNotice(
          'Online Rule: Move this anime piece at least once before activating its abilities.'
        );
        return;
      }

      // Requiem King: Return to Zero — rewinds last full turn (undoing opponent's move & restoring pieces)
      if (skillId === 'return_to_zero') {
        if (history.length < 1) return;
        const rewindSteps = history.length >= 2 ? 2 : 1;
        const targetIndex = history.length - rewindSteps;
        const restored = cloneState(history[targetIndex].stateBefore);
        // Mark Return to Zero used on the Requiem King
        const reqKing = restored.pieces.find(
          (p) => p.color === piece.color && p.type === 'k' && p.tier === 'requiem'
        );
        if (reqKing) {
          reqKing.usedOnce.return_to_zero = true;
        }
        soundEngine.playSkill('return_to_zero');
        spawnVfx(
          {
            kind: 'return_to_zero',
            originRow: piece.row,
            originCol: piece.col,
          },
          750
        );
        aiTurnTokenRef.current += 1;
        setGameState(restored);
        setHistory((prev) => prev.slice(0, targetIndex));
        setSelectedPieceId(null);
        setActiveSkill(null);
        flashNotice('Requiem King activated Return to Zero! Turn rewound.');

        const activeOnline = onlineMatchRef.current;
        const activeProfile = onlineProfileRef.current;
        if (activeOnline && activeProfile && myOnlineColor && activeOnline.status === 'playing') {
          const expectedVersion = activeOnline.stateVersion;
          lastSyncedVersionRef.current = Math.max(
            lastSyncedVersionRef.current,
            expectedVersion + 1
          );
          commitOnlineActionTransaction({
            matchId: activeOnline.id,
            actorUid: activeProfile.uid,
            actorColor: myOnlineColor,
            expectedVersion,
            actionType: 'rewind',
            payload: { rewindSteps },
            nextState: restored,
            san: 'Return to Zero',
            cutsceneMs: getActionCutsceneMs('rewind'),
          }).catch((err) => {
            console.warn('[Online Rewind Sync Error]', err);
            const latest = onlineMatchRef.current;
            if (latest) {
              lastSyncedVersionRef.current = latest.stateVersion;
              setGameState(cloneState(latest.stateSnapshot));
            }
          });
        }
        return;
      }

      const def = SKILL_DEFINITIONS[skillId];
      // Instant skills fire immediately
      if (def.targeting === 'instant') {
        const move: ChessMove = {
          pieceId: piece.id,
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: piece.row,
          toCol: piece.col,
          skillId,
        };
        commitMove(move, false);
        return;
      }

      // Toggle targeting mode for targeted skills
      if (activeSkill?.piece.id === piece.id && activeSkill.skillId === skillId) {
        setActiveSkill(null);
      } else {
        setActiveSkill({ piece, skillId });
      }
    },
    [activeSkill, canHumanInteract, commitMove, flashNotice, history, isOnlineMatch, myOnlineColor, spawnVfx]
  );

  // Confirm targeted skill on board click
  const handleSkillConfirmSquare = useCallback(
    (row: number, col: number) => {
      soundEngine.unlock();
      if (!activeSkill || !canHumanInteract) return;
      const { piece, skillId } = activeSkill;

      switch (skillId) {
        case 'shield_bash': {
          const valid = getShieldBashTargets(gameState, piece).find(
            (t) => t.target.row === row && t.target.col === col
          );
          if (!valid) {
            const clickedTarget = getPieceAt(gameState.pieces, row, col);
            if (
              clickedTarget &&
              clickedTarget.color !== piece.color &&
              clickedTarget.heroId === 'saitama' &&
              chebyshevDist(piece.row, piece.col, row, col) === 1
            ) {
              triggerBlockedCaptureKnockback({
                attackerId: piece.id,
                targetId: clickedTarget.id,
                fromRow: piece.row,
                fromCol: piece.col,
                toRow: row,
                toCol: col,
                title: 'One Punch · Immovable Hero',
                reason: 'This piece can only be taken using the King/Queen.',
                heroId: 'saitama',
              });
            }
            return;
          }
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
              targetPieceId: valid.target.id,
            },
            false
          );
          break;
        }
        case 'warp_strike': {
          const ally = getPieceAt(gameState.pieces, row, col);
          if (!ally || ally.color !== piece.color || ally.id === piece.id || ally.type === 'k') {
            return;
          }
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
              targetPieceId: ally.id,
            },
            false
          );
          break;
        }
        case 'cleave': {
          const target = getCleaveTargets(gameState, piece).find(
            (t) => t.row === row && t.col === col
          );
          if (!target) {
            const clickedTarget = getPieceAt(gameState.pieces, row, col);
            if (
              clickedTarget &&
              clickedTarget.color !== piece.color &&
              chebyshevDist(piece.row, piece.col, row, col) <= 2
            ) {
              const block = getCaptureBlockReason(piece, clickedTarget, gameState);
              if (block || clickedTarget.heroId === 'saitama') {
                triggerBlockedCaptureKnockback({
                  attackerId: piece.id,
                  targetId: clickedTarget.id,
                  fromRow: piece.row,
                  fromCol: piece.col,
                  toRow: row,
                  toCol: col,
                  title: block?.title ?? 'One Punch · Immovable Hero',
                  reason:
                    block?.reason ?? 'This piece can only be taken using the King/Queen.',
                  heroId: block?.heroId ?? 'saitama',
                });
              }
            }
            return;
          }
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
              targetPieceId: target.id,
            },
            false
          );
          break;
        }
        case 'crimson_chop': {
          const target = getCrimsonChopTargets(gameState, piece).find(
            (t) => t.row === row && t.col === col
          );
          if (!target) {
            const clickedTarget = getPieceAt(gameState.pieces, row, col);
            if (
              clickedTarget &&
              clickedTarget.color !== piece.color &&
              clickedTarget.heroId === 'saitama' &&
              chebyshevDist(piece.row, piece.col, row, col) <= 2
            ) {
              triggerBlockedCaptureKnockback({
                attackerId: piece.id,
                targetId: clickedTarget.id,
                fromRow: piece.row,
                fromCol: piece.col,
                toRow: row,
                toCol: col,
                title: 'One Punch · Immovable Hero',
                reason: 'This piece can only be taken using the King/Queen.',
                heroId: 'saitama',
              });
            }
            return;
          }
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
              targetPieceId: target.id,
            },
            false
          );
          break;
        }
        case 'hollow_purple': {
          const drRaw = row - piece.row;
          const dcRaw = col - piece.col;
          if (drRaw === 0 && dcRaw === 0) return;
          const isValidDir = drRaw === 0 || dcRaw === 0 || Math.abs(drRaw) === Math.abs(dcRaw);
          if (!isValidDir) return;
          const dr = Math.sign(drRaw);
          const dc = Math.sign(dcRaw);
          const ray = getHollowPurpleRay(piece.row, piece.col, dr, dc);
          if (ray.length === 0) return;
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: ray[ray.length - 1].row,
              toCol: ray[ray.length - 1].col,
              skillId,
              skillDirection: { dr, dc },
            },
            false
          );
          break;
        }
        case 'serious_punch': {
          const drRaw = row - piece.row;
          const dcRaw = col - piece.col;
          if (drRaw === 0 && dcRaw === 0) return;
          const dr = Math.abs(drRaw) >= Math.abs(dcRaw) ? Math.sign(drRaw) : 0;
          const dc = dr === 0 ? Math.sign(dcRaw) : 0;
          const cone = getSeriousPunchCone(piece.row, piece.col, dr, dc);
          if (cone.length === 0) return;
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: piece.row + dr,
              toCol: piece.col + dc,
              skillId,
              skillDirection: { dr, dc },
            },
            false
          );
          break;
        }
        case 'serious_table_flip': {
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
            },
            false
          );
          break;
        }
        case 'road_roller': {
          if (!isValidRoadRollerAnchor(piece, row, col)) return;
          const topR = Math.min(Math.max(row, 0), 6);
          const leftC = Math.min(Math.max(col, 0), 6);
          if (getAreaSquares(topR, leftC, 2).length === 0) return;
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: topR,
              toCol: leftC,
              skillId,
            },
            false
          );
          break;
        }
        case 'star_finger': {
          const drRaw = row - piece.row;
          const dcRaw = col - piece.col;
          if (drRaw === 0 && dcRaw === 0) return;
          const isValidDir = drRaw === 0 || dcRaw === 0 || Math.abs(drRaw) === Math.abs(dcRaw);
          if (!isValidDir) return;
          const dr = Math.sign(drRaw);
          const dc = Math.sign(dcRaw);
          const ray = getStarFingerRay(piece.row, piece.col, dr, dc);
          if (ray.length === 0) return;
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: ray[ray.length - 1].row,
              toCol: ray[ray.length - 1].col,
              skillId,
              skillDirection: { dr, dc },
            },
            false
          );
          break;
        }
        case 'laser_eye': {
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
            },
            false
          );
          break;
        }
      }
    },
    [activeSkill, canHumanInteract, commitMove, gameState, triggerBlockedCaptureKnockback]
  );

  // Leave active online match cleanly and refresh the board to a clean lobby state
  const leaveOnlineMatch = useCallback(
    (options?: { skipBoardReset?: boolean }) => {
      const leavingMatchId =
        activeOnlineMatchIdRef.current ?? onlineMatchRef.current?.id ?? null;
      if (leavingMatchId) {
        leftOnlineMatchIdsRef.current.add(leavingMatchId);
      }
      sessionStorage.removeItem(ONLINE_MATCH_STORAGE_KEY);
      activeOnlineMatchIdRef.current = null;
      onlineMatchRef.current = null;
      autoOrientedMatchKeyRef.current = null;
      lastSyncedVersionRef.current = -1;
      aiTurnTokenRef.current += 1;
      cancelPendingZaWarudo();
      coachVoice.stop();
      setAiThinking(false);
      setOnlineMatchId(null);
      setOnlineMatch(null);
      setOnlineClockPaused(false);
      setMatchChatMessages([]);
      setGameOverModalOpen(false);
      setReviewOpen(false);
      setCoachReviewActive(false);
      setPreviewBestState(null);
      setRetryBoardState(null);
      setRetryState({ status: 'idle' });
      setReviewReport(null);
      setSelectedPieceId(null);
      setActiveSkill(null);
      setPendingPromotion(null);
      setViewPly(null);
      setDyingPieces([]);
      setRejectedCapturePopup(null);
      setKnockbackImpactSquare(null);
      if (options?.skipBoardReset) {
        setFlipped(shouldFlipBoardForPlayer(activeMatchConfig.playerColor));
      } else {
        resetBoardForOnlineLobby();
      }
    },
    [activeMatchConfig.playerColor, cancelPendingZaWarudo, resetBoardForOnlineLobby]
  );

  // Online Lobby Handlers
  const handleOpenOnlineTab = useCallback(() => {
    if (coachReviewActive) handleExitCoachReview();
    setActiveTab('new_game');
    setNewGameSubTab('online');
    if (onlineAuthResolved && !onlineProfile) {
      setAccountModalOpen(true);
    }
  }, [coachReviewActive, onlineAuthResolved, onlineProfile]);

  const handleSelectOnlineMode = useCallback(
    (mode: OnlineModeId) => {
      setOnlineMode(mode);
      const nextTc = normalizeOnlineTimeControl(mode, onlineTimeControl);
      if (mode === 'anime_chaos') {
        setOnlineTimeControl(300);
      }
      if (
        !onlineMatchId &&
        !onlineMatchRef.current &&
        !hostedRoomRef.current &&
        !isEditorActive &&
        (history.length === 0 || gameState.status !== 'playing')
      ) {
        resetBoardForOnlineLobby(mode, nextTc);
      }
      if (!onlineProfile) {
        setAccountModalOpen(true);
      }
    },
    [
      onlineProfile,
      onlineTimeControl,
      onlineMatchId,
      isEditorActive,
      history.length,
      gameState.status,
      resetBoardForOnlineLobby,
    ]
  );

  const handleStartQuickMatch = useCallback(async () => {
    setOnlineLobbyError(null);
    if (!onlineProfile) {
      setAccountModalOpen(true);
      return;
    }
    rtdbControllerRef.current?.ensureOnlineNow();
    const effectiveTimeControl = normalizeOnlineTimeControl(onlineMode, onlineTimeControl);
    if (onlineMatchId || onlineMatchRef.current) {
      leaveOnlineMatch({ skipBoardReset: true });
    }
    if (hostedRoomRef.current) {
      const prevCode = hostedRoomRef.current.roomCode;
      hostedRoomRef.current = null;
      setHostedRoom(null);
      cancelPrivateRoom(prevCode).catch(() => {});
    }
    // Always refresh the board immediately when starting a new Quick Match search
    resetBoardForOnlineLobby(onlineMode, effectiveTimeControl);
    try {
      const res = await joinQuickMatchQueue({
        uid: onlineProfile.uid,
        displayName: onlineProfile.displayName,
        avatarUrl: playerAvatar,
        mode: onlineMode,
        timeControl: effectiveTimeControl,
      });
      if (res.matched && res.matchId) {
        enterOnlineMatch(res.matchId);
      } else {
        setIsSearchingOnline(true);
      }
    } catch (err) {
      setOnlineLobbyError(
        extractReadableErrorMessage(err, 'Unable to join matchmaking queue.')
      );
    }
  }, [
    onlineProfile,
    playerAvatar,
    onlineMode,
    onlineTimeControl,
    onlineMatchId,
    leaveOnlineMatch,
    resetBoardForOnlineLobby,
    enterOnlineMatch,
  ]);

  const handleCancelQuickMatch = useCallback(async () => {
    setIsSearchingOnline(false);
    if (onlineProfile) {
      await leaveQuickMatchQueue(onlineProfile.uid);
    }
  }, [onlineProfile]);

  const handleCreatePrivateRoom = useCallback(async () => {
    setOnlineLobbyError(null);
    if (!onlineProfile) {
      setAccountModalOpen(true);
      return;
    }
    rtdbControllerRef.current?.ensureOnlineNow();
    if (isSearchingOnline) {
      setIsSearchingOnline(false);
      leaveQuickMatchQueue(onlineProfile.uid).catch(() => {});
    }
    if (onlineMatchId || onlineMatchRef.current) {
      leaveOnlineMatch();
    }
    if (hostedRoomRef.current) {
      const prevCode = hostedRoomRef.current.roomCode;
      hostedRoomRef.current = null;
      setHostedRoom(null);
      cancelPrivateRoom(prevCode).catch(() => {});
    }
    const effectiveTimeControl = normalizeOnlineTimeControl(onlineMode, onlineTimeControl);
    try {
      const created = await createPrivateRoom({
        uid: onlineProfile.uid,
        displayName: onlineProfile.displayName,
        avatarUrl: playerAvatar,
        mode: onlineMode,
        timeControl: effectiveTimeControl,
      });
      setHostColorChoice('random');
      setGameOverModalOpen(false);
      setHistory([]);
      setViewPly(null);
      setSelectedPieceId(null);
      setActiveSkill(null);
      setPendingPromotion(null);
      setDyingPieces([]);
      const nextHosted = {
        roomCode: created.roomCode,
        inviteUrl: created.inviteUrl,
        doc: created.room,
      };
      hostedRoomRef.current = nextHosted;
      setHostedRoom(nextHosted);
    } catch (err) {
      setOnlineLobbyError(
        extractReadableErrorMessage(err, 'Unable to create private room.')
      );
    }
  }, [
    onlineProfile,
    playerAvatar,
    onlineMode,
    onlineTimeControl,
    isSearchingOnline,
    onlineMatchId,
    leaveOnlineMatch,
  ]);

  const handleRoomChangeTurn = useCallback(
    (turn: Color) => {
      mutatePrivateRoomBoard((pieces) => ({ pieces, turn }));
    },
    [mutatePrivateRoomBoard]
  );

  const handleRoomClearBoard = useCallback(() => {
    mutatePrivateRoomBoard((_, turn) => ({ pieces: [], turn }));
  }, [mutatePrivateRoomBoard]);

  const handleRoomDefaultSetup = useCallback(() => {
    const cur = hostedRoomRef.current;
    const mode = cur?.doc?.mode ?? onlineMode;
    const fresh = createOnlineModeState(mode, generateMatchSeed());
    mutatePrivateRoomBoard(() => ({
      pieces: serializePiecesToSpecs(fresh.pieces),
      turn: fresh.turn,
    }));
  }, [mutatePrivateRoomBoard, onlineMode]);

  const handleRoomMirrorArmy = useCallback(() => {
    mutatePrivateRoomBoard((pieces, turn) => ({
      pieces: mirrorPieceSpecs(pieces),
      turn,
    }));
  }, [mutatePrivateRoomBoard]);

  const handleCancelPrivateRoom = useCallback(async () => {
    if (!hostedRoom) return;
    const code = hostedRoom.roomCode;
    hostedRoomRef.current = null;
    setHostedRoom(null);
    setHostColorChoice('random');
    resetBoardForOnlineLobby();
    await cancelPrivateRoom(code);
  }, [hostedRoom, resetBoardForOnlineLobby]);

  const handleLeavePrivateRoomGuest = useCallback(async () => {
    if (!hostedRoom) return;
    const code = hostedRoom.roomCode;
    hostedRoomRef.current = null;
    setHostedRoom(null);
    setHostColorChoice('random');
    resetBoardForOnlineLobby();
    await leavePrivateRoomGuest(code);
  }, [hostedRoom, resetBoardForOnlineLobby]);

  const handleStartPrivateRoomMatch = useCallback(
    async (chosenColor: Color | 'random') => {
      const activeRoom = hostedRoomRef.current ?? hostedRoom;
      if (!activeRoom || !onlineProfile) return;
      setOnlineLobbyError(null);
      try {
        const matchId = await startPrivateRoomMatch({
          roomCode: activeRoom.roomCode,
          hostUid: onlineProfile.uid,
          hostColorChoice: chosenColor,
          customPieces: activeRoom.doc?.customPieces,
          customTurn: activeRoom.doc?.customTurn,
        });
        enterOnlineMatch(matchId);
      } catch (err) {
        setOnlineLobbyError(
          extractReadableErrorMessage(err, 'Unable to start private room match.')
        );
      }
    },
    [hostedRoom, onlineProfile, enterOnlineMatch]
  );

  const handleJoinPrivateRoom = useCallback(
    async (roomCode: string) => {
      setOnlineLobbyError(null);
      const cleanTargetCode = normalizeRoomCode(roomCode);
      if (!onlineProfile) {
        setPendingRoomCode(cleanTargetCode);
        setAccountModalOpen(true);
        return;
      }
      rtdbControllerRef.current?.ensureOnlineNow();
      if (isSearchingOnline) {
        setIsSearchingOnline(false);
        leaveQuickMatchQueue(onlineProfile.uid).catch(() => {});
      }
      if (onlineMatchId || onlineMatchRef.current) {
        leaveOnlineMatch();
      }
      const prevRoom = hostedRoomRef.current;
      if (prevRoom && prevRoom.roomCode !== cleanTargetCode) {
        hostedRoomRef.current = null;
        setHostedRoom(null);
        if (prevRoom.doc?.hostUid === onlineProfile.uid) {
          cancelPrivateRoom(prevRoom.roomCode).catch(() => {});
        } else {
          leavePrivateRoomGuest(prevRoom.roomCode).catch(() => {});
        }
      }
      try {
        await ensureRtdbReadyForAction();
        const res = await joinPrivateRoom({
          roomCode: cleanTargetCode,
          uid: onlineProfile.uid,
          displayName: onlineProfile.displayName,
          avatarUrl: playerAvatar,
        });
        setDeclinedInviteCodes((prev) => {
          const next = new Set(prev);
          next.add(res.roomCode);
          return next;
        });
        if (res.status === 'started' && res.matchId) {
          enterOnlineMatch(res.matchId);
        } else {
          setHostColorChoice('random');
          setGameOverModalOpen(false);
          setHistory([]);
          setViewPly(null);
          setSelectedPieceId(null);
          setActiveSkill(null);
          setPendingPromotion(null);
          setDyingPieces([]);
          const nextHosted = {
            roomCode: res.roomCode,
            inviteUrl: res.inviteUrl,
            doc: res.room,
          };
          hostedRoomRef.current = nextHosted;
          setHostedRoom(nextHosted);
          setActiveTab('new_game');
          setNewGameSubTab('online');
          flashNotice(
            `Joined ${res.room.hostDisplayName}'s room! Host can customize starting pieces.`
          );
        }
      } catch (err) {
        setOnlineLobbyError(
          extractReadableErrorMessage(err, 'Unable to join private room.')
        );
      }
    },
    [
      onlineProfile,
      playerAvatar,
      isSearchingOnline,
      onlineMatchId,
      leaveOnlineMatch,
      enterOnlineMatch,
      ensureRtdbReadyForAction,
      flashNotice,
    ]
  );

  const handleChallengePlayer = useCallback(
    async (target: { uid: string; displayName: string }) => {
      setOnlineLobbyError(null);
      setActiveTab('new_game');
      setNewGameSubTab('online');
      if (!onlineProfile) {
        setAccountModalOpen(true);
        return;
      }
      await ensureRtdbReadyForAction();
      if (isSearchingOnline) {
        setIsSearchingOnline(false);
        leaveQuickMatchQueue(onlineProfile.uid).catch(() => {});
      }
      if (onlineMatchId || onlineMatchRef.current) {
        leaveOnlineMatch();
      }
      const curRoom = hostedRoomRef.current;
      if (
        curRoom &&
        (!curRoom.doc ||
          (curRoom.doc.hostUid === onlineProfile.uid &&
            curRoom.doc.status === 'open' &&
            !curRoom.doc.guestUid))
      ) {
        try {
          await sendPrivateRoomInvite({
            roomCode: curRoom.roomCode,
            invitedUid: target.uid,
            invitedDisplayName: target.displayName,
          });
          flashNotice(`Match invite sent to ${target.displayName}!`);
        } catch (err) {
          setOnlineLobbyError(
            extractReadableErrorMessage(err, 'Unable to send match invite.')
          );
        }
        return;
      }

      const effectiveTimeControl = normalizeOnlineTimeControl(onlineMode, onlineTimeControl);
      try {
        const created = await createPrivateRoom({
          uid: onlineProfile.uid,
          displayName: onlineProfile.displayName,
          avatarUrl: playerAvatar,
          mode: onlineMode,
          timeControl: effectiveTimeControl,
          invitedUid: target.uid,
          invitedDisplayName: target.displayName,
        });
        setHostColorChoice('random');
        setGameOverModalOpen(false);
        setHistory([]);
        setViewPly(null);
        setSelectedPieceId(null);
        setActiveSkill(null);
        setPendingPromotion(null);
        setDyingPieces([]);
        const nextHosted = {
          roomCode: created.roomCode,
          inviteUrl: created.inviteUrl,
          doc: created.room,
        };
        hostedRoomRef.current = nextHosted;
        setHostedRoom(nextHosted);
        flashNotice(`Match invite sent to ${target.displayName}!`);
      } catch (err) {
        setOnlineLobbyError(
          extractReadableErrorMessage(err, 'Unable to send match invite.')
        );
      }
    },
    [
      onlineProfile,
      playerAvatar,
      onlineMode,
      onlineTimeControl,
      isSearchingOnline,
      onlineMatchId,
      leaveOnlineMatch,
      ensureRtdbReadyForAction,
      flashNotice,
    ]
  );

  const handleSendRoomInviteByUsername = useCallback(
    async (rawUsername: string) => {
      const curRoom = hostedRoomRef.current;
      if (!curRoom) return;
      setOnlineLobbyError(null);
      try {
        await ensureRtdbReadyForAction();
        const res = await sendPrivateRoomInviteByUsername({
          roomCode: curRoom.roomCode,
          rawUsername,
        });
        flashNotice(`Match invite sent to ${res.invitedDisplayName}!`);
      } catch (err) {
        setOnlineLobbyError(
          extractReadableErrorMessage(err, 'Unable to send match invite.')
        );
      }
    },
    [flashNotice, ensureRtdbReadyForAction]
  );

  const handleCreateAndInviteByUsername = useCallback(
    async (rawUsername: string) => {
      setOnlineLobbyError(null);
      if (!onlineProfile) {
        setAccountModalOpen(true);
        return;
      }
      try {
        await ensureRtdbReadyForAction();
        const target = await lookupPlayerByUsername(rawUsername);
        await handleChallengePlayer({
          uid: target.uid,
          displayName: target.displayName,
        });
      } catch (err) {
        setOnlineLobbyError(
          extractReadableErrorMessage(err, 'Unable to send match invite.')
        );
      }
    },
    [onlineProfile, handleChallengePlayer, ensureRtdbReadyForAction]
  );

  const handleAcceptMatchInvite = useCallback(
    async (invite: PrivateRoomDoc) => {
      handleOpenOnlineTab();
      await ensureRtdbReadyForAction();
      await handleJoinPrivateRoom(invite.roomCode);
    },
    [handleOpenOnlineTab, handleJoinPrivateRoom, ensureRtdbReadyForAction]
  );

  const handleDeclineMatchInvite = useCallback(async (roomCode: string) => {
    setDeclinedInviteCodes((prev) => {
      const next = new Set(prev);
      next.add(roomCode);
      return next;
    });
    await declinePrivateRoomInvite(roomCode);
  }, []);

  const handleOfferDrawOnline = useCallback(() => {
    if (!onlineMatch || !myOnlineColor) return;
    offerOrClearDrawOnline(onlineMatch.id, myOnlineColor).catch((err) =>
      setOnlineLobbyError(extractReadableErrorMessage(err, 'Failed to offer draw.'))
    );
  }, [onlineMatch, myOnlineColor]);

  const handleDeclineOrCancelDrawOnline = useCallback(() => {
    if (!onlineMatch) return;
    offerOrClearDrawOnline(onlineMatch.id, null).catch((err) =>
      setOnlineLobbyError(extractReadableErrorMessage(err, 'Failed to update draw offer.'))
    );
  }, [onlineMatch]);

  const handleAcceptDrawOnline = useCallback(() => {
    if (!onlineMatch || !onlineProfile) return;
    acceptDrawOfferOnline(onlineMatch.id, onlineProfile.uid).catch((err) =>
      setOnlineLobbyError(extractReadableErrorMessage(err, 'Failed to accept draw.'))
    );
  }, [onlineMatch, onlineProfile]);

  const handleResignOnline = useCallback(() => {
    if (!onlineMatch || !onlineProfile || onlineMatch.status !== 'playing') return;
    resignOnlineMatch(onlineMatch.id, onlineProfile.uid).catch((err) =>
      setOnlineLobbyError(extractReadableErrorMessage(err, 'Failed to resign.'))
    );
  }, [onlineMatch, onlineProfile]);

  const handleRequestRematchOnline = useCallback(async () => {
    if (!onlineMatch || !onlineProfile) return;
    try {
      const newMatchId = await requestOrAcceptRematchOnline(
        onlineMatch.id,
        onlineProfile.uid
      );
      if (newMatchId) {
        enterOnlineMatch(newMatchId);
      }
    } catch (err) {
      setOnlineLobbyError(
        extractReadableErrorMessage(err, 'Failed to request rematch.')
      );
    }
  }, [onlineMatch, onlineProfile, enterOnlineMatch]);

  // Start a new offline match in any mode
  const startMode = useCallback(
    (mode: GameModeId, override?: Partial<MatchSettings>) => {
      if (onlineMatchId || onlineMatchRef.current) {
        leaveOnlineMatch({ skipBoardReset: true });
      }
      if (hostedRoomRef.current) {
        const prevRoom = hostedRoomRef.current;
        hostedRoomRef.current = null;
        setHostedRoom(null);
        if (onlineProfile && prevRoom.doc?.hostUid === onlineProfile.uid) {
          cancelPrivateRoom(prevRoom.roomCode).catch(() => {});
        } else {
          leavePrivateRoomGuest(prevRoom.roomCode).catch(() => {});
        }
      }
      if (isSearchingOnline && onlineProfile) {
        setIsSearchingOnline(false);
        leaveQuickMatchQueue(onlineProfile.uid).catch(() => {});
      }
      const merged: MatchSettings = { ...settings, ...override, mode };
      setBotMatchActive(!merged.vsHuman);
      setSettings(merged);
      setActiveMatchConfig({
        mode,
        playerColor: merged.playerColor,
        vsHuman: merged.vsHuman,
        timeControlSeconds: merged.timeControlSeconds,
      });
      saveElo(merged.elo);

      aiTurnTokenRef.current += 1;
      cancelPendingZaWarudo();
      coachVoice.stop();
      const fresh = createModeState(mode, {
        flipSides: merged.flipSides,
        nineExtra: merged.nineExtra,
      });
      setGameState(fresh);
      setHistory([]);
      setViewPly(null);
      setSelectedPieceId(null);
      setActiveSkill(null);
      setPendingPromotion(null);
      setDyingPieces([]);
      setGameOverModalOpen(false);
      setReviewOpen(false);
      setCoachReviewActive(false);
      setPreviewBestState(null);
      setRetryBoardState(null);
      setRetryState({ status: 'idle' });
      setReviewReport(null);
      matchSessionIdRef.current = `match_${Date.now()}`;
      setFlipped(shouldFlipBoardForPlayer(merged.playerColor));
      setWhiteTime(merged.timeControlSeconds > 0 ? merged.timeControlSeconds : null);
      setBlackTime(merged.timeControlSeconds > 0 ? merged.timeControlSeconds : null);
      setActiveTab('history');
      setHistorySubTab('live');
    },
    [
      settings,
      cancelPendingZaWarudo,
      onlineMatchId,
      leaveOnlineMatch,
      isSearchingOnline,
      onlineProfile,
    ]
  );

  const handleUpdateSettings = useCallback(
    (partial: Partial<MatchSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...partial };
        if (partial.elo !== undefined) saveElo(partial.elo);
        return next;
      });
      if (partial.playerColor !== undefined) {
        if (isEditorActive) {
          setFlipped(shouldFlipBoardForPlayer(partial.playerColor));
        } else if (
          !isOnlineMatch &&
          !isPrivateRoomStaging &&
          !coachReviewActive &&
          history.length === 0
        ) {
          setActiveMatchConfig((prev) => ({
            ...prev,
            playerColor: partial.playerColor as Color,
          }));
          setFlipped(shouldFlipBoardForPlayer(partial.playerColor));
        }
      }
    },
    [isEditorActive, isOnlineMatch, isPrivateRoomStaging, coachReviewActive, history.length]
  );

  // Editor controls
  const handleClearEditor = () => {
    setEditorState(createGameStateFromPieces([], editorTurn));
  };

  const handleDefaultEditor = () => {
    setEditorState(createModeState('classic'));
    setEditorTurn('w');
  };

  const handleMirrorEditor = () => {
    setEditorState((prev) => {
      const bottomPieces = prev.pieces.filter((p) => p.row >= 4);
      const mirrored: Piece[] = bottomPieces.map((p) => ({
        ...p,
        id: makePieceId(`${p.color === 'w' ? 'b' : 'w'}${p.heroId ?? p.type}`),
        color: p.color === 'w' ? 'b' : 'w',
        row: 7 - p.row,
        col: p.col,
        hasMoved: false,
        cooldowns: {},
        usedOnce: {},
      }));
      return createGameStateFromPieces([...bottomPieces, ...mirrored], editorTurn);
    });
  };

  const handlePlayCustomPosition = (vsHuman: boolean) => {
    const hasWKing = editorState.pieces.some((p) => p.color === 'w' && p.type === 'k');
    const hasBKing = editorState.pieces.some((p) => p.color === 'b' && p.type === 'k');
    if (!hasWKing || !hasBKing) {
      flashNotice('Place both a White King and a Black King to play this custom position.');
      return;
    }

    // If the player is currently hosting a ready Party Room, launch the Party Match with their friend using this custom board!
    const activePartyRoom = hostedRoomRef.current;
    if (
      activePartyRoom?.doc?.status === 'ready' &&
      onlineProfile &&
      activePartyRoom.doc.hostUid === onlineProfile.uid
    ) {
      const customSpecs = serializePiecesToSpecs(editorState.pieces);
      startPrivateRoomMatch({
        roomCode: activePartyRoom.roomCode,
        hostUid: onlineProfile.uid,
        hostColorChoice: settings.playerColor,
        customPieces: customSpecs,
        customTurn: editorTurn,
      })
        .then((matchId) => {
          enterOnlineMatch(matchId);
        })
        .catch((err) => {
          setOnlineLobbyError(
            extractReadableErrorMessage(err, 'Unable to start private room match.')
          );
        });
      return;
    }

    if (onlineMatchId || onlineMatchRef.current) {
      leaveOnlineMatch({ skipBoardReset: true });
    }
    if (hostedRoomRef.current) {
      const prevRoom = hostedRoomRef.current;
      hostedRoomRef.current = null;
      setHostedRoom(null);
      if (onlineProfile && prevRoom.doc?.hostUid === onlineProfile.uid) {
        cancelPrivateRoom(prevRoom.roomCode).catch(() => {});
      } else {
        leavePrivateRoomGuest(prevRoom.roomCode).catch(() => {});
      }
    }

    aiTurnTokenRef.current += 1;
    cancelPendingZaWarudo();
    coachVoice.stop();
    const piecesCopy = editorState.pieces.map((p) => ({
      ...p,
      id: makePieceId(`${p.color}${p.heroId ?? p.type}`),
      cooldowns: {},
      usedOnce: {},
    }));
    const fresh = createGameStateFromPieces(piecesCopy, editorTurn);
    setSettings((prev) => ({ ...prev, mode: 'custom', vsHuman }));
    setActiveMatchConfig({
      mode: 'custom',
      playerColor: settings.playerColor,
      vsHuman,
      timeControlSeconds: settings.timeControlSeconds,
    });
    setGameState(fresh);
    setHistory([]);
    setViewPly(null);
    setSelectedPieceId(null);
    setActiveSkill(null);
    setPendingPromotion(null);
    setDyingPieces([]);
    setGameOverModalOpen(false);
    setReviewOpen(false);
    setCoachReviewActive(false);
    setPreviewBestState(null);
    setRetryBoardState(null);
    setRetryState({ status: 'idle' });
    setReviewReport(null);
    matchSessionIdRef.current = `match_${Date.now()}`;
    setFlipped(settings.playerColor === 'b');
    setWhiteTime(settings.timeControlSeconds > 0 ? settings.timeControlSeconds : null);
    setBlackTime(settings.timeControlSeconds > 0 ? settings.timeControlSeconds : null);
    setActiveTab('history');
    setHistorySubTab('live');
  };

  const handleSavePreset = (name: string) => {
    const preset: CustomPreset = {
      id: `preset_${Date.now()}`,
      name,
      createdAt: Date.now(),
      turn: editorTurn,
      pieces: editorState.pieces.map((p) => ({
        color: p.color,
        type: p.type,
        tier: p.tier,
        heroId: p.heroId,
        row: p.row,
        col: p.col,
      })),
    };
    const next = [preset, ...presets];
    setPresets(next);
    saveCustomPresets(next);
    flashNotice(`Saved preset "${name}".`);
  };

  const handleLoadPreset = (preset: CustomPreset) => {
    const pieces = preset.pieces.map((spec) => ({
      id: makePieceId(`${spec.color}${spec.heroId ?? spec.type}`),
      color: spec.color,
      type: spec.type,
      tier: spec.tier,
      heroId: spec.heroId,
      row: spec.row,
      col: spec.col,
      hasMoved: false,
      cooldowns: {},
      usedOnce: {},
    }));
    setEditorTurn(preset.turn);
    setEditorState(createGameStateFromPieces(pieces, preset.turn));
    flashNotice(`Loaded preset "${preset.name}".`);
  };

  const handleDeletePreset = (id: string) => {
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    saveCustomPresets(next);
  };

  // Takeback / Undo (disabled in live online matches)
  const handleUndo = () => {
    if (isOnlineMatch || history.length === 0) return;
    aiTurnTokenRef.current += 1;
    cancelPendingZaWarudo();
    setAiThinking(false);
    const steps = !activeMatchConfig.vsHuman && history.length >= 2 && gameState.turn === activeMatchConfig.playerColor ? 2 : 1;
    const targetIdx = Math.max(0, history.length - steps);
    const restored = cloneState(history[targetIdx].stateBefore);
    setGameState(restored);
    setHistory((prev) => prev.slice(0, targetIdx));
    setViewPly(null);
    setSelectedPieceId(null);
    setActiveSkill(null);
    setGameOverModalOpen(false);
  };

  const handleResign = () => {
    if (isOnlineMatch) {
      handleResignOnline();
      return;
    }
    if (gameState.status !== 'playing') return;
    aiTurnTokenRef.current += 1;
    setAiThinking(false);
    const loser = activeMatchConfig.vsHuman ? gameState.turn : activeMatchConfig.playerColor;
    const winner: Color = loser === 'w' ? 'b' : 'w';
    setGameState((prev) => ({ ...prev, status: 'resigned', winner }));
    soundEngine.playGameEnd(false);
    setGameOverModalOpen(true);
  };

  const clearReviewSubmodes = useCallback(() => {
    setPreviewBestState(null);
    setRetryBoardState(null);
    setRetryState({ status: 'idle' });
    setSelectedPieceId(null);
  }, []);

  const playReviewMoveSfx = useCallback(
    (ply: number) => {
      if (ply <= 0) return;
      const snap = history.find((h) => h.ply === ply);
      if (!snap) return;
      if (snap.stateAfter.inCheck) {
        soundEngine.playCheck();
      } else if (snap.move.promotion) {
        soundEngine.playPromote();
      } else if (snap.move.isCastle) {
        soundEngine.playCastle();
      } else if (snap.capturedPieces.length > 0) {
        soundEngine.playCapture();
      } else {
        soundEngine.playMove();
      }
    },
    [history]
  );

  const handleSelectReviewPly = useCallback(
    (ply: number) => {
      clearReviewSubmodes();
      setViewPly(ply);
      if (coachReviewActive) {
        playReviewMoveSfx(ply);
      }
    },
    [clearReviewSubmodes, coachReviewActive, playReviewMoveSfx]
  );

  // Post-Match Stockfish 19 Game Review
  const handleOpenGameReview = async () => {
    setGameOverModalOpen(false);
    setReviewOpen(true);
    if (reviewReport && !reviewAnalyzing) return;

    setReviewAnalyzing(true);
    setReviewProgress({ completed: 0, total: history.length + 1 });
    try {
      const report = await runGameReview(history, engine, settings.elo, (completed, total) => {
        setReviewProgress({ completed, total });
      });
      setReviewReport(report);
      if (report.moves.length > 0) {
        setViewPly(report.moves[report.moves.length - 1].ply);
      }
    } finally {
      setReviewAnalyzing(false);
    }
  };

  const handleStartCoachReview = useCallback(() => {
    if (!reviewReport) return;
    setReviewOpen(false);
    setCoachReviewActive(true);
    clearReviewSubmodes();
    if (reviewReport.moves.length > 0) {
      const firstPly = reviewReport.moves[0].ply;
      setViewPly(firstPly);
      playReviewMoveSfx(firstPly);
    } else {
      setViewPly(0);
    }
  }, [reviewReport, clearReviewSubmodes, playReviewMoveSfx]);

  const handleExitCoachReview = useCallback(() => {
    coachVoice.stop();
    setCoachReviewActive(false);
    setReviewOpen(false);
    clearReviewSubmodes();
    setViewPly(null);
  }, [clearReviewSubmodes]);

  const currentReviewPly =
    viewPly !== null
      ? viewPly
      : reviewReport && reviewReport.moves.length > 0
      ? reviewReport.moves[reviewReport.moves.length - 1].ply
      : 0;

  const activeAnalyzedMove = useMemo(() => {
    if (!reviewReport) return null;
    return reviewReport.moves.find((m) => m.ply === currentReviewPly) ?? null;
  }, [reviewReport, currentReviewPly]);

  const handleUpdateCoachVoicePrefs = useCallback((partial: Partial<CoachVoicePrefs>) => {
    setCoachVoicePrefs((prev) => {
      const next: CoachVoicePrefs = { ...prev, ...partial };
      saveCoachVoicePrefs(next);
      if (partial.enabled === false) {
        coachVoice.stop();
      }
      return next;
    });
  }, []);

  const handleToggleCoachVoiceMute = useCallback(() => {
    setCoachVoicePrefs((prev) => {
      const next: CoachVoicePrefs = { ...prev, enabled: !prev.enabled };
      saveCoachVoicePrefs(next);
      if (!next.enabled) {
        coachVoice.stop();
      }
      return next;
    });
  }, []);

  const getCoachSpeechPayload = useCallback((): { text: string; tone: CoachSpeechTone } | null => {
    if (!activeAnalyzedMove) {
      return {
        text: 'Starting position. Step forward to review every turning point.',
        tone: 'neutral',
      };
    }
    if (previewBestState) {
      const bestLabel = activeAnalyzedMove.bestMoveSan ?? activeAnalyzedMove.bestMoveUci ?? 'the engine line';
      return {
        text: `Best move: ${bestLabel}.`,
        tone: 'best',
      };
    }
    if (retryState.status === 'awaiting') {
      return {
        text: `Try finding a stronger move than ${activeAnalyzedMove.san} on the board.`,
        tone: 'retry',
      };
    }
    if (retryState.status === 'success') {
      return {
        text: retryState.matchedBest
          ? `Nice! ${retryState.playedSan ?? 'That'} was the best move.`
          : `Nice! ${retryState.playedSan ?? 'That move'} is much stronger than ${activeAnalyzedMove.san}.`,
        tone: 'success',
      };
    }
    if (retryState.status === 'wrong') {
      return {
        text: 'Not quite, give it another shot or click Show Best.',
        tone: 'retry',
      };
    }
    const isMate = activeAnalyzedMove.san.endsWith('#');
    return {
      text: activeAnalyzedMove.coachExplanation,
      tone: isMate ? 'checkmate' : activeAnalyzedMove.classification,
    };
  }, [activeAnalyzedMove, previewBestState, retryState]);

  const handleReplayCoachSpeech = useCallback(() => {
    const payload = getCoachSpeechPayload();
    if (!payload) return;
    const prefs = coachVoicePrefsRef.current;
    coachVoice.speak(payload.text, {
      tone: payload.tone,
      rate: prefs.rate,
      voiceURI: prefs.voiceURI,
      debounceMs: 0,
      delayMs: 0,
    });
  }, [getCoachSpeechPayload]);

  // Auto-speak Coach commentary with rapid-scrub debounce (150ms) and post-SFX delay (120ms)
  useEffect(() => {
    if (!coachReviewActive || !coachVoicePrefs.enabled) {
      coachVoice.stop();
      return;
    }
    const payload = getCoachSpeechPayload();
    if (!payload) return;

    const isInstantReaction =
      Boolean(previewBestState) ||
      retryState.status === 'success' ||
      retryState.status === 'wrong';

    const prefs = coachVoicePrefsRef.current;
    coachVoice.speak(payload.text, {
      tone: payload.tone,
      rate: prefs.rate,
      voiceURI: prefs.voiceURI,
      debounceMs: isInstantReaction ? 0 : 150,
      delayMs: 120,
    });
  }, [
    coachReviewActive,
    coachVoicePrefs.enabled,
    currentReviewPly,
    previewBestState,
    retryState.status,
    retryState.playedSan,
    retryState.matchedBest,
    getCoachSpeechPayload,
  ]);

  // Show engine's recommended Best Move temporarily on the board
  const handleShowBestMove = useCallback(() => {
    if (!activeAnalyzedMove?.bestMoveCoords) return;
    const snap = history.find((h) => h.ply === activeAnalyzedMove.ply);
    if (!snap) return;

    const coords = activeAnalyzedMove.bestMoveCoords;
    const uci = activeAnalyzedMove.bestMoveUci;
    const promoChar = uci && uci.length >= 5 ? (uci[4].toLowerCase() as PieceType) : undefined;
    const legal = generateLegalMoves(snap.stateBefore, true);
    const match = legal.find(
      (m) =>
        !m.skillId &&
        m.fromRow === coords.fromRow &&
        m.fromCol === coords.fromCol &&
        m.toRow === coords.toRow &&
        m.toCol === coords.toCol &&
        (!promoChar || m.promotion === promoChar)
    );
    if (!match) return;

    const applied = applyMove(snap.stateBefore, match);
    setRetryBoardState(null);
    setRetryState({ status: 'idle' });
    setSelectedPieceId(null);
    setPreviewBestState({
      state: applied.state,
      evalScore: activeAnalyzedMove.evalBefore,
    });
    if (applied.capturedPieces.length > 0) soundEngine.playCapture();
    else soundEngine.playMove();
  }, [activeAnalyzedMove, history]);

  // Rewind 1 ply and let player try a better move on the board
  const handleStartRetry = useCallback(() => {
    if (!activeAnalyzedMove) return;
    const snap = history.find((h) => h.ply === activeAnalyzedMove.ply);
    if (!snap) return;

    setPreviewBestState(null);
    setSelectedPieceId(null);
    setRetryBoardState(cloneState(snap.stateBefore));
    setRetryState({ status: 'awaiting' });
  }, [activeAnalyzedMove, history]);

  // Jump straight to the next Brilliant, Great, Mistake, Miss, or Blunder
  const handleJumpNextKeyMove = useCallback(() => {
    if (!reviewReport || reviewReport.moves.length === 0) return;
    const keyMoves = reviewReport.moves.filter((m) => m.isKeyMoment);
    if (keyMoves.length === 0) return;
    const next = keyMoves.find((m) => m.ply > currentReviewPly) ?? keyMoves[0];
    handleSelectReviewPly(next.ply);
  }, [reviewReport, currentReviewPly, handleSelectReviewPly]);

  // Keyboard Left / Right arrow stepping during Game Review
  useEffect(() => {
    if ((!coachReviewActive && !reviewOpen) || !reviewReport || reviewReport.moves.length === 0) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSelectReviewPly(Math.max(0, currentReviewPly - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSelectReviewPly(Math.min(reviewReport.moves.length, currentReviewPly + 1));
      } else if (e.key === 'Escape' && (previewBestState || retryState.status !== 'idle')) {
        e.preventDefault();
        clearReviewSubmodes();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    coachReviewActive,
    reviewOpen,
    reviewReport,
    currentReviewPly,
    handleSelectReviewPly,
    previewBestState,
    retryState.status,
    clearReviewSubmodes,
  ]);

  const isReviewVisualActive = (coachReviewActive || reviewOpen) && Boolean(reviewReport);

  // Live EvalBar synced to analyzed move (or Show Best / Retry preview) while reviewing
  const displayedEvalScore: EvalScore = useMemo(() => {
    if (isReviewVisualActive && reviewReport) {
      if (previewBestState) return previewBestState.evalScore;
      if (retryState.evalScore) return retryState.evalScore;
      if (retryState.status === 'awaiting' && activeAnalyzedMove) {
        return activeAnalyzedMove.evalBefore;
      }
      if (activeAnalyzedMove) return activeAnalyzedMove.evalAfter;
      if (currentReviewPly === 0 && reviewReport.moves.length > 0) {
        return reviewReport.moves[0].evalBefore;
      }
    }
    return evalScore;
  }, [
    isReviewVisualActive,
    reviewReport,
    previewBestState,
    retryState.evalScore,
    retryState.status,
    activeAnalyzedMove,
    currentReviewPly,
    evalScore,
  ]);

  // On-board Move Quality badge + square tint overlay
  const reviewMoveOverlay: BoardReviewOverlay | null = useMemo(() => {
    if (!isReviewVisualActive) return null;
    if (previewBestState && activeAnalyzedMove?.bestMoveCoords) {
      return {
        fromRow: activeAnalyzedMove.bestMoveCoords.fromRow,
        fromCol: activeAnalyzedMove.bestMoveCoords.fromCol,
        toRow: activeAnalyzedMove.bestMoveCoords.toRow,
        toCol: activeAnalyzedMove.bestMoveCoords.toCol,
        classification: 'best',
        tooltip: `Best Move (${activeAnalyzedMove.bestMoveSan ?? activeAnalyzedMove.bestMoveUci})`,
      };
    }
    if (retryState.status === 'success' && retryBoardState?.lastMove) {
      return {
        fromRow: retryBoardState.lastMove.fromRow,
        fromCol: retryBoardState.lastMove.fromCol,
        toRow: retryBoardState.lastMove.toRow,
        toCol: retryBoardState.lastMove.toCol,
        classification: retryState.matchedBest ? 'best' : 'excellent',
        tooltip: retryState.matchedBest ? 'Best Move!' : 'Strong Move!',
      };
    }
    if (retryState.status !== 'idle' || !activeAnalyzedMove) return null;
    const meta = MOVE_CLASSIFICATION_META[activeAnalyzedMove.classification];
    return {
      fromRow: activeAnalyzedMove.fromRow,
      fromCol: activeAnalyzedMove.fromCol,
      toRow: activeAnalyzedMove.toRow,
      toCol: activeAnalyzedMove.toCol,
      classification: activeAnalyzedMove.classification,
      tooltip: `${meta.label} (${activeAnalyzedMove.evalDeltaLabel})`,
    };
  }, [isReviewVisualActive, previewBestState, activeAnalyzedMove, retryState, retryBoardState]);

  // Green engine Best Move arrow on Inaccuracy/Mistake/Miss/Blunder (or during Show Best)
  const reviewBestMoveArrow = useMemo(() => {
    if (!isReviewVisualActive || !showBestMoveArrow || !activeAnalyzedMove?.bestMoveCoords) {
      return null;
    }
    if (retryState.status === 'awaiting' || retryState.status === 'success') return null;
    if (previewBestState) return activeAnalyzedMove.bestMoveCoords;
    const meta = MOVE_CLASSIFICATION_META[activeAnalyzedMove.classification];
    if (!meta.isError) return null;
    if (activeAnalyzedMove.bestMoveUci === activeAnalyzedMove.uci) return null;
    return activeAnalyzedMove.bestMoveCoords;
  }, [isReviewVisualActive, showBestMoveArrow, activeAnalyzedMove, retryState.status, previewBestState]);

  // Optional red tactical threat arrow when Coach detects a hanging piece on a blunder/mistake
  const reviewThreatArrow = useMemo(() => {
    if (
      !isReviewVisualActive ||
      !showBestMoveArrow ||
      previewBestState ||
      retryState.status !== 'idle' ||
      !activeAnalyzedMove?.threatArrow
    ) {
      return null;
    }
    return activeAnalyzedMove.threatArrow;
  }, [isReviewVisualActive, showBestMoveArrow, previewBestState, retryState.status, activeAnalyzedMove]);

  // Captured pieces lists for top/bottom PlayerBars
  const { capturedByWhite, capturedByBlack, material } = useMemo(() => {
    const byW: Piece[] = [];
    const byB: Piece[] = [];
    const limitPly = viewPly ?? history.length;
    for (const snap of history) {
      if (snap.ply > limitPly) break;
      for (const cap of snap.capturedPieces) {
        if (cap.color === 'b') byW.push(cap);
        else byB.push(cap);
      }
    }
    return {
      capturedByWhite: byW,
      capturedByBlack: byB,
      material: computeMaterialSummary(displayedState.pieces),
    };
  }, [history, viewPly, displayedState.pieces]);

  const { topColor, bottomColor } = getBoardOrientationColors(flipped);

  const getPlayerMeta = (c: Color) => {
    if (onlineMatch && myOnlineColor) {
      const entry = onlineMatch.players[c];
      const isMe = c === myOnlineColor;
      return {
        name: entry.displayName,
        eloLabel: isMe ? 'You · Online' : ONLINE_MODE_BY_ID[onlineMatch.mode].shortName,
        isAI: false,
        avatarUrl: isMe ? (playerAvatar ?? entry.avatarUrl ?? null) : (entry.avatarUrl ?? null),
        captured: c === 'w' ? capturedByWhite : capturedByBlack,
        adv: c === 'w' ? Math.max(0, material.advantage) : Math.max(0, -material.advantage),
        time: c === 'w' ? whiteTime : blackTime,
      };
    }
    if (isPrivateRoomStaging && hostedRoom) {
      const roomDoc = hostedRoom.doc;
      const isMeHost = !roomDoc || onlineProfile?.uid === roomDoc.hostUid;
      const isHostSide = isMeHost && hostColorChoice === 'b' ? c === 'b' : c === 'w';
      const isMe = isHostSide ? isMeHost : !isMeHost && Boolean(roomDoc?.guestUid);
      const roomAvatar = isHostSide
        ? (roomDoc?.hostAvatarUrl ?? null)
        : (roomDoc?.guestAvatarUrl ?? null);
      return {
        name: isHostSide
          ? roomDoc?.hostDisplayName ?? onlineProfile?.displayName ?? 'Room Owner'
          : roomDoc?.guestDisplayName ?? 'Waiting for friend…',
        eloLabel: isHostSide
          ? 'Room Owner'
          : roomDoc?.guestUid
          ? 'Joined Guest'
          : `Room ${hostedRoom.roomCode}`,
        isAI: false,
        avatarUrl: isMe ? (playerAvatar ?? roomAvatar) : roomAvatar,
        captured: [],
        adv: c === 'w' ? Math.max(0, material.advantage) : Math.max(0, -material.advantage),
        time: roomDoc && roomDoc.timeControl > 0 ? roomDoc.timeControl : null,
      };
    }
    if (onlineMatchId || isSearchingOnline) {
      const isLocalSlot = c === (flipped ? 'b' : 'w');
      return {
        name: isLocalSlot
          ? onlineProfile?.displayName ?? 'You'
          : isSearchingOnline
          ? 'Searching opponent…'
          : 'Connecting to party match…',
        eloLabel: isLocalSlot ? 'You · Online' : 'Online Match',
        isAI: false,
        avatarUrl: isLocalSlot ? playerAvatar : null,
        captured: c === 'w' ? capturedByWhite : capturedByBlack,
        adv: c === 'w' ? Math.max(0, material.advantage) : Math.max(0, -material.advantage),
        time: c === 'w' ? whiteTime : blackTime,
      };
    }
    const effectivePlayerColor = isEditorActive ? settings.playerColor : activeMatchConfig.playerColor;
    const effectiveVsHuman = isEditorActive ? false : activeMatchConfig.vsHuman;
    const isHuman = effectiveVsHuman || c === effectivePlayerColor;
    const isLocalPlayerSlot = c === effectivePlayerColor;
    const engineName = isPureStockfish ? 'Stockfish 19' : 'Stockfish 19 Hybrid';
    const humanDisplayName =
      isLocalPlayerSlot && onlineProfile?.displayName
        ? onlineProfile.displayName
        : c === 'w'
        ? 'Player (White)'
        : 'Player (Black)';
    return {
      name: isHuman ? humanDisplayName : engineName,
      eloLabel: isHuman ? 'You' : settings.elo >= 3200 ? '3200 Elo' : `${settings.elo}`,
      isAI: !isHuman,
      avatarUrl: isHuman && isLocalPlayerSlot ? playerAvatar : null,
      captured: c === 'w' ? capturedByWhite : capturedByBlack,
      adv: c === 'w' ? Math.max(0, material.advantage) : Math.max(0, -material.advantage),
      time: c === 'w' ? whiteTime : blackTime,
    };
  };

  const topMeta = getPlayerMeta(topColor);
  const bottomMeta = getPlayerMeta(bottomColor);

  const canPassTurn = useMemo(
    () => canHumanInteract && allLegalMoves.some((m) => m.isPassTurn),
    [canHumanInteract, allLegalMoves]
  );

  const handlePassTurn = () => {
    if (!canPassTurn) return;
    const passMove = allLegalMoves.find((m) => m.isPassTurn);
    if (passMove) commitMove(passMove, false);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    saveMuted(next);
    if (!next) {
      soundEngine.unlock();
    } else {
      coachVoice.stop();
    }
  };

  const handleTriggerPfpUpload = () => {
    pfpFileInputRef.current?.click();
  };

  const syncAvatarToActiveOnlineSessions = useCallback(
    (nextAvatar: string | null) => {
      const profile = onlineProfileRef.current;
      if (profile) {
        updateUserAvatar(profile.uid, nextAvatar).catch(() => {});
        setOnlineProfile((prev) => (prev ? { ...prev, avatarUrl: nextAvatar } : null));
      }
      const curRoom = hostedRoomRef.current;
      if (curRoom?.doc && profile) {
        const role =
          curRoom.doc.hostUid === profile.uid
            ? 'host'
            : curRoom.doc.guestUid === profile.uid
            ? 'guest'
            : null;
        if (role && (curRoom.doc.status === 'open' || curRoom.doc.status === 'ready')) {
          updatePrivateRoomAvatar(curRoom.roomCode, role, nextAvatar).catch(() => {});
        }
      }
      const curMatch = onlineMatchRef.current;
      if (curMatch && profile) {
        const color: Color | null =
          curMatch.whiteUid === profile.uid
            ? 'w'
            : curMatch.blackUid === profile.uid
            ? 'b'
            : null;
        if (color) {
          updateMatchPlayerAvatar(curMatch.id, color, nextAvatar).catch(() => {});
        }
      }
    },
    []
  );

  const handlePfpFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToAvatarDataUrl(file);
      setPlayerAvatar(dataUrl);
      savePlayerAvatar(dataUrl);
      syncAvatarToActiveOnlineSessions(dataUrl);
      flashNotice('Profile picture updated!');
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Unable to upload profile picture.');
    }
  };

  const handleRemovePfp = () => {
    setPlayerAvatar(null);
    savePlayerAvatar(null);
    syncAvatarToActiveOnlineSessions(null);
    flashNotice('Profile picture reset to default.');
  };

  return (
    <>
    <div
      data-testid="app-viewport"
      data-shaking={isShaking ? 'true' : 'false'}
      className={`flex min-h-screen w-full flex-col overflow-x-hidden bg-[#302e2b] text-[#f1f1f1] lg:h-screen lg:flex-row lg:overflow-hidden ${
        isShaking ? 'animate-screen-shake' : ''
      }`}
    >
      {/* Slim Chess.com-Style Left Navigation Rail (Play Hover Flyout Only) */}
      <nav
        aria-label="Primary Navigation"
        className="relative z-50 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/8 bg-[#262421] px-3 py-2 lg:w-[196px] lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-0 lg:border-r lg:border-b-0 lg:px-3 lg:py-4"
      >
        <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch lg:gap-4">
          {/* Custom SVG Brand Lockup */}
          <button
            type="button"
            onClick={() => {
              if (coachReviewActive) handleExitCoachReview();
              setActiveTab('new_game');
              setNewGameSubTab('bot');
            }}
            className="flex items-center gap-2 text-left focus:outline-none"
          >
            <svg viewBox="0 0 36 36" className="h-8 w-8 shrink-0" aria-hidden="true">
              <rect width="36" height="36" rx="7" fill="#81b64c" />
              <path
                d="M11 28 L25 28 L25 25 C25 25 23.5 21.5 23.5 17.5 C23.5 11.5 20 8.5 16 8 L14.5 6 L13.5 8.5 C11 10 9.8 13 9.5 16 C9.4 17.5 10.7 18.5 12 17.9 C13.2 17.4 14.5 16.3 15.8 15.8 C15 18.8 12.4 21.5 11 25 Z"
                fill="#ffffff"
              />
              <circle cx="26.5" cy="9.5" r="3" fill="#f59e0b" />
            </svg>
            <div className="leading-tight">
              <div className="text-[15px] font-extrabold tracking-tight text-white whitespace-nowrap">
                Chess Requiem
              </div>
              <div className="text-[10px] font-semibold text-[#9e9b96] whitespace-nowrap">
                {onlineMatch
                  ? `Online · ${ONLINE_MODE_BY_ID[onlineMatch.mode].shortName}`
                  : MODE_LABELS[activeMatchConfig.mode]}
              </div>
            </div>
          </button>

          {/* Single Primary Play Trigger with Chess.com-style Hover Flyout + Donate me Button + Match Invites Below */}
          <div className="flex flex-col items-stretch gap-1.5">
            <div
              className="relative"
              onMouseEnter={() => setPlayMenuOpen(true)}
              onMouseLeave={() => setPlayMenuOpen(false)}
            >
              <button
                type="button"
                data-testid="nav-play"
                aria-haspopup="menu"
                aria-expanded={playMenuOpen}
                onClick={() => setPlayMenuOpen((prev) => !prev)}
                className={`flex w-full items-center justify-between gap-2.5 rounded-[5px] px-2.5 py-2.5 text-sm font-extrabold whitespace-nowrap transition-colors ${
                  playMenuOpen || (!coachReviewActive && activeTab === 'new_game')
                    ? 'bg-[#383531] text-white'
                    : 'text-[#e7e5e2] hover:bg-[#302e2b] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Swords className="h-4 w-4 text-[#81b64c]" />
                  <span>Play</span>
                </span>
                <ChevronRight className="hidden h-3.5 w-3.5 text-[#8b8884] lg:block" />
              </button>

              {playMenuOpen && (
                <div
                  role="menu"
                  data-testid="play-hover-menu"
                  className="absolute top-full left-0 z-50 pt-1.5 lg:top-0 lg:left-full lg:pt-0 lg:pl-1.5"
                >
                  <div className="w-[224px] rounded-[7px] border border-white/10 bg-[#1f1d1a] p-2 shadow-2xl">
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="play-menu-online"
                        onClick={() => {
                          setPlayMenuOpen(false);
                          handleOpenOnlineTab();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-[5px] px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                          activeTab === 'new_game' && newGameSubTab === 'online'
                            ? 'bg-[#302e2b] text-white'
                            : 'text-[#e7e5e2] hover:bg-[#302e2b] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Globe className="h-4 w-4 shrink-0 text-[#81b64c]" />
                          <span>Online Play</span>
                        </span>
                        {activeTab === 'new_game' && newGameSubTab === 'online' && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#81b64c]" />
                        )}
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        data-testid="play-menu-bot"
                        onClick={() => {
                          setPlayMenuOpen(false);
                          if (coachReviewActive) handleExitCoachReview();
                          setActiveTab('new_game');
                          setNewGameSubTab('bot');
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-[5px] px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                          activeTab === 'new_game' && newGameSubTab === 'bot'
                            ? 'bg-[#302e2b] text-white'
                            : 'text-[#e7e5e2] hover:bg-[#302e2b] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Bot className="h-4 w-4 shrink-0 text-sky-400" />
                          <span>Bot Play</span>
                        </span>
                        {activeTab === 'new_game' && newGameSubTab === 'bot' && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#81b64c]" />
                        )}
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        data-testid="play-menu-custom"
                        onClick={() => {
                          setPlayMenuOpen(false);
                          if (coachReviewActive) handleExitCoachReview();
                          setActiveTab('new_game');
                          setNewGameSubTab('editor');
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-[5px] px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                          activeTab === 'new_game' && newGameSubTab === 'editor'
                            ? 'bg-[#302e2b] text-white'
                            : 'text-[#e7e5e2] hover:bg-[#302e2b] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <LayoutGrid className="h-4 w-4 shrink-0 text-amber-400" />
                          <span>Custom</span>
                        </span>
                        {activeTab === 'new_game' && newGameSubTab === 'editor' && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#81b64c]" />
                        )}
                      </button>
                    </div>

                    <div className="my-2 border-t border-white/10" />

                    <div className="space-y-0.5">
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="play-menu-statistics"
                        onClick={() => {
                          setPlayMenuOpen(false);
                          setStatsModalOpen(true);
                        }}
                        className="flex w-full items-center gap-3 rounded-[5px] px-3 py-2.5 text-left text-xs font-bold text-[#e7e5e2] transition-colors hover:bg-[#302e2b] hover:text-white"
                      >
                        <BarChart3 className="h-4 w-4 shrink-0 text-amber-400" />
                        <span>Statistics</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        data-testid="play-menu-history"
                        onClick={() => {
                          setPlayMenuOpen(false);
                          if (coachReviewActive) handleExitCoachReview();
                          setActiveTab('history');
                          setHistorySubTab('past');
                        }}
                        className="flex w-full items-center gap-3 rounded-[5px] px-3 py-2.5 text-left text-xs font-bold text-[#e7e5e2] transition-colors hover:bg-[#302e2b] hover:text-white"
                      >
                        <History className="h-4 w-4 shrink-0 text-purple-300" />
                        <span>Match History</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              data-testid="nav-donate"
              onClick={handleOpenDonateModal}
              className="flex items-center gap-2 rounded-[5px] px-2 py-2 text-xs font-bold whitespace-nowrap text-[#e7e5e2] transition-colors hover:bg-[#302e2b] hover:text-white lg:gap-2.5 lg:px-2.5 lg:text-sm"
            >
              <Heart className="h-4 w-4 shrink-0 text-rose-400" />
              <span>Donate me</span>
            </button>

            {/* Match Invites Box (Always visible directly under Donate me button) */}
            <div
              data-testid="incoming-match-invites"
              className={`mt-0.5 flex flex-col gap-1.5 rounded-[6px] border p-2 text-[11px] transition-colors ${
                incomingMatchInvites.length > 0
                  ? 'border-[#81b64c]/70 bg-[#252320] shadow-md'
                  : 'border-white/10 bg-[#211f1c]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 font-extrabold text-[#e7e5e2]">
                  <Swords
                    className={`h-3.5 w-3.5 shrink-0 ${
                      incomingMatchInvites.length > 0 ? 'text-[#81b64c]' : 'text-[#8b8884]'
                    }`}
                  />
                  <span>Match Invites</span>
                </span>
                <span
                  className={`font-mono-tabular rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                    incomingMatchInvites.length > 0
                      ? 'bg-[#81b64c] text-white'
                      : 'bg-[#2c2925] text-[#8b8884]'
                  }`}
                >
                  {incomingMatchInvites.length}
                </span>
              </div>

              {incomingMatchInvites.length === 0 ? (
                <div className="text-[10px] leading-snug text-[#8b8884]">
                  No pending invites
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 pt-0.5">
                  {incomingMatchInvites.map((invite) => {
                    const modeMeta = ONLINE_MODE_BY_ID[invite.mode] ?? ONLINE_MODE_BY_ID.normal;
                    const effectiveTc = normalizeOnlineTimeControl(
                      invite.mode,
                      invite.timeControl
                    );
                    const tcLabel =
                      ONLINE_TIME_CONTROLS.find((tc) => tc.seconds === effectiveTc)?.shortLabel ??
                      '5m';
                    return (
                      <div
                        key={invite.roomCode}
                        data-testid={`match-invite-${invite.roomCode}`}
                        className="rounded-[5px] border border-[#81b64c]/40 bg-[#1b1917] p-2 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex min-w-0 items-center gap-1 font-bold text-white">
                            <span className="truncate">{invite.hostDisplayName}</span>
                            {isAdminUsername(invite.hostDisplayName) && <AdminTagBadge />}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeclineMatchInvite(invite.roomCode)}
                            title="Decline invite"
                            aria-label="Decline match invite"
                            className="rounded p-0.5 text-[#9e9b96] hover:bg-white/10 hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#b8b5b0]">
                          <span className={`font-bold ${modeMeta.accentClass}`}>
                            {modeMeta.shortName} · {tcLabel}
                          </span>
                          <span className="font-mono-tabular text-[#8b8884]">
                            #{invite.roomCode}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAcceptMatchInvite(invite)}
                            className="btn-chess-green flex-1 rounded-[4px] py-1 text-[11px] font-extrabold text-white"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeclineMatchInvite(invite.roomCode)}
                            className="rounded-[4px] bg-[#35322e] px-2 py-1 text-[11px] font-bold text-[#c9c6c1] hover:bg-[#433f3a] hover:text-white"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Rail: Global Online Presence + Player Profile Badge (with PFP Upload) + Audio Toggle */}
        <div className="flex items-center gap-2 lg:flex-col lg:items-stretch lg:gap-2">
          <button
            type="button"
            data-testid="global-online-badge"
            onClick={handleOpenOnlineTab}
            title={
              globalOnlineCount !== null
                ? `${globalOnlineCount} ${globalOnlineCount === 1 ? 'player' : 'players'} online across Chess Requiem right now`
                : 'Connect to Online Play to see live players online'
            }
            className="flex items-center gap-2 rounded-[5px] border border-emerald-400/20 bg-[#211f1c] px-2.5 py-1.5 text-left text-[11px] transition-colors hover:border-emerald-400/40 hover:bg-[#2a2824]"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="truncate font-bold text-[#e7e5e2]">
                {globalOnlineCount !== null
                  ? `${globalOnlineCount} Online`
                  : 'Online Live'}
              </div>
              <div className="hidden truncate text-[10px] text-emerald-300/85 lg:block">
                {globalOnlineCount !== null
                  ? `${globalOnlineCount === 1 ? '1 player' : `${globalOnlineCount} players`} in game`
                  : 'Click to connect'}
              </div>
            </div>
          </button>

          {/* Hidden file input for Player PFP upload */}
          <input
            ref={pfpFileInputRef}
            type="file"
            accept="image/*"
            data-testid="pfp-file-input"
            onChange={handlePfpFileChange}
            className="hidden"
          />

          {/* Player Profile Badge with 1-Click PFP Upload & Profile Popover */}
          <div className="relative">
            <div
              data-testid="player-profile-badge"
              className="group flex items-center justify-between gap-2 rounded-[5px] border border-white/10 bg-[#211f1c] px-2 py-1.5 text-[11px] transition-colors hover:border-[#81b64c]/45 hover:bg-[#2a2824]"
            >
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left focus:outline-none"
                title="View profile & change profile picture"
              >
                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-white/15 bg-[#383531] text-[#e7e5e2]">
                  {playerAvatar ? (
                    <img
                      src={playerAvatar}
                      alt={onlineProfile?.displayName ?? 'Player'}
                      draggable={false}
                      className="h-full w-full object-cover select-none"
                    />
                  ) : (
                    <User className="h-4 w-4 text-[#b8b5b0]" />
                  )}
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1">
                    <span className="truncate font-bold text-[#f1f1f1]">
                      {onlineProfile?.displayName ?? 'Player'}
                    </span>
                    {isAdminUsername(onlineProfile?.displayName) && <AdminTagBadge />}
                  </div>
                  <div className="hidden truncate text-[10px] text-[#9e9b96] lg:block">
                    {playerAvatar ? 'Custom PFP · Edit' : 'Upload PFP'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="quick-upload-pfp-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTriggerPfpUpload();
                }}
                title="Upload Profile Picture"
                aria-label="Upload Profile Picture"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] bg-[#302e2b] text-[#b8b5b0] transition-colors hover:bg-[#81b64c] hover:text-white"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>

            {profileMenuOpen && (
              <div
                data-testid="player-profile-popover"
                className="absolute right-0 bottom-full z-50 mb-2 w-[240px] rounded-[8px] border border-white/15 bg-[#1f1d1a] p-3 shadow-2xl lg:bottom-0 lg:left-full lg:mb-0 lg:ml-2"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[7px] border border-white/15 bg-[#383531]">
                      {playerAvatar ? (
                        <img
                          src={playerAvatar}
                          alt={onlineProfile?.displayName ?? 'Player'}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-5 w-5 text-[#b8b5b0]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-extrabold text-white">
                          {onlineProfile?.displayName ?? 'Guest Player'}
                        </span>
                        {isAdminUsername(onlineProfile?.displayName) && <AdminTagBadge />}
                      </div>
                      <div className="text-[10px] font-medium text-[#9e9b96]">
                        {onlineProfile ? `@${onlineProfile.normalizedName}` : 'Google login required for online'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close profile menu"
                    onClick={() => setProfileMenuOpen(false)}
                    className="rounded p-1 text-[#9e9b96] hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-2.5 space-y-1.5">
                  <button
                    type="button"
                    data-testid="upload-pfp-btn"
                    onClick={() => {
                      handleTriggerPfpUpload();
                      setProfileMenuOpen(false);
                    }}
                    className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[5px] py-2 text-xs font-extrabold"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{playerAvatar ? 'Change PFP' : 'Upload PFP'}</span>
                  </button>

                  {playerAvatar && (
                    <button
                      type="button"
                      data-testid="remove-pfp-btn"
                      onClick={() => {
                        handleRemovePfp();
                        setProfileMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-[5px] border border-white/10 bg-[#2a2723] py-1.5 text-xs font-bold text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove PFP</span>
                    </button>
                  )}

                  {!onlineProfile ? (
                    <button
                      type="button"
                      data-testid="profile-google-signin-btn"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setAccountModalOpen(true);
                      }}
                      className="btn-chess-dark flex w-full items-center justify-center gap-2 rounded-[5px] py-1.5 text-xs font-bold"
                    >
                      <User className="h-3.5 w-3.5 text-[#81b64c]" />
                      <span>Sign in with Google</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setStatsModalOpen(true);
                        }}
                        className="btn-chess-dark flex w-full items-center justify-center gap-2 rounded-[5px] py-1.5 text-xs font-bold"
                      >
                        <BarChart3 className="h-3.5 w-3.5 text-amber-400" />
                        <span>View Statistics</span>
                      </button>
                      <button
                        type="button"
                        data-testid="profile-signout-btn"
                        disabled={isOnlineMatch}
                        onClick={async () => {
                          setProfileMenuOpen(false);
                          await handleCancelQuickMatch();
                          if (hostedRoomRef.current) {
                            const prevRoom = hostedRoomRef.current;
                            hostedRoomRef.current = null;
                            setHostedRoom(null);
                            if (onlineProfile && prevRoom.doc?.hostUid === onlineProfile.uid) {
                              await cancelPrivateRoom(prevRoom.roomCode).catch(() => {});
                            } else {
                              await leavePrivateRoomGuest(prevRoom.roomCode).catch(() => {});
                            }
                          }
                          await signOutOnlineAccount();
                          setSignedInUid(null);
                          setOnlineProfile(null);
                          rtdbControllerRef.current?.forceOfflineNow();
                          flashNotice('Signed out of Google account.');
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-[5px] border border-white/10 bg-[#2a2723] py-1.5 text-xs font-bold text-[#d6d3cd] transition-colors hover:bg-[#383531] hover:text-white disabled:opacity-45"
                      >
                        <LogOut className="h-3.5 w-3.5 text-[#9e9b96]" />
                        <span>Sign Out</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex items-center justify-center gap-2 rounded-[5px] bg-[#302e2b] px-2.5 py-2 text-xs font-semibold text-[#d6d3cd] hover:bg-[#3c3935] hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4 text-[#81b64c]" />}
            <span className="hidden lg:inline">{muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>
      </nav>

      {/* Main Chess.com Workspace: Eval Bar + Board Column + Options Gear + Right 4-Tab Panel */}
      <main className="flex flex-1 flex-col items-center justify-center gap-3 p-3 sm:p-4 lg:flex-row lg:items-stretch lg:justify-center lg:gap-3 lg:overflow-hidden">
        {/* Left + Center: EvalBar & ChessBoard Column */}
        <div className="flex w-full max-w-[660px] flex-col justify-center lg:h-full lg:w-auto lg:max-w-none">
          {/* Non-blocking 100-slot Spark RTDB capacity notice when on Players/other online views */}
          {rtdbLifecycle.capacityFull &&
            rtdbLifecycle.inOnlineContext &&
            !(activeTab === 'new_game' && newGameSubTab === 'online') && (
              <div
                data-testid="rtdb-capacity-banner-global"
                role="status"
                className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-[5px] border border-amber-400/45 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-100"
              >
                <span>{RTDB_CAPACITY_FULL_MESSAGE}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (coachReviewActive) handleExitCoachReview();
                    setActiveTab('new_game');
                    setNewGameSubTab('bot');
                  }}
                  className="shrink-0 rounded-[4px] border border-amber-300/35 bg-[#262421] px-2.5 py-1 text-[11px] font-bold text-amber-200 transition-colors hover:bg-[#34312d] hover:text-white"
                >
                  Play Stockfish 19 Offline
                </button>
              </div>
            )}

          {/* Transient Notice Toast */}
          {bannerNotice && (
            <div className="mb-2 flex items-center justify-between rounded-[5px] border border-amber-400/35 bg-[#211f1c] px-3 py-1.5 text-xs font-semibold text-amber-200">
              <span>{bannerNotice}</span>
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={() => setBannerNotice(null)}
                className="ml-2 text-[#9e9b96] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Responsive Board Container Sizing */}
          <div className="flex flex-col items-center">
            {/* Top Player Bar aligned over the board (offset by optional left codex slot + eval bar width) */}
            <div className="relative z-10 flex w-full items-center gap-2.5">
              {hasSpecialPieces && (
                <div
                  className="hidden shrink-0 lg:block lg:w-[220px] xl:w-[248px]"
                  aria-hidden="true"
                />
              )}
              <div className="w-7 shrink-0" aria-hidden="true" />
              <div className={boardWidthClass}>
                <PlayerBar
                  name={topMeta.name}
                  eloLabel={topMeta.eloLabel}
                  color={topColor}
                  isAI={topMeta.isAI}
                  avatarUrl={topMeta.avatarUrl}
                  isActiveTurn={
                    gameState.status === 'playing' &&
                    gameState.turn === topColor &&
                    !isEditorActive &&
                    !isPrivateRoomStaging
                  }
                  timeSeconds={topMeta.time}
                  capturedByThisPlayer={topMeta.captured}
                  materialAdvantage={topMeta.adv}
                  pieceSkin={pieceSkin}
                  thinking={aiThinking && gameState.turn === topColor}
                  clockPaused={isOnlineMatch && onlineClockPaused}
                />
              </div>
            </div>

            {/* [Piece Codex Card] + EvalBar + Square Interactive Chessboard (exact height lock) */}
            <div className="flex items-stretch justify-center gap-2.5">
              {hasSpecialPieces && (
                <div className="hidden shrink-0 flex-col justify-start lg:flex lg:w-[220px] xl:w-[248px]">
                  {codexPiece && (
                    <PieceCodexCard
                      piece={codexPiece}
                      pieceSkin={pieceSkin}
                      activeSkillId={
                        activeSkill && codexPiece.id === activeSkill.piece.id
                          ? activeSkill.skillId
                          : null
                      }
                      state={displayedState}
                      requireMovedForAnimeSkills={isOnlineMatch}
                    />
                  )}
                </div>
              )}

              <div className="relative z-10 flex shrink-0 items-stretch">
                <EvalBar evalScore={displayedEvalScore} flipped={flipped} />
              </div>

              <div className={`relative ${boardWidthClass}`}>
                <ChessBoard
                  state={displayedState}
                  dyingPieces={isViewingLive ? dyingPieces : []}
                  boardSkin={boardSkin}
                  pieceSkin={pieceSkin}
                  flipped={flipped}
                  selectedPieceId={isViewingLive || isRetryInputActive ? selectedPieceId : null}
                  legalMovesForSelected={legalMovesForSelected}
                  blockedCapturesForSelected={blockedCapturesForSelected}
                  knockbackImpactSquare={isViewingLive ? knockbackImpactSquare : null}
                  activeSkill={isViewingLive ? activeSkill : null}
                  vfxList={vfxList}
                  bestMoveArrow={reviewBestMoveArrow}
                  threatArrow={reviewThreatArrow}
                  reviewMoveOverlay={reviewMoveOverlay}
                  showReviewBadge={showBadgesOnBoard}
                  interactive={isEditorActive || isPrivateRoomHostCustomizing || canHumanInteract}
                  editorMode={isEditorActive || isPrivateRoomHostCustomizing}
                  timeStopVisualDelayed={zaWarudoAudioPending}
                  piecePositionOverrides={isViewingLive ? piecePositionOverrides : undefined}
                  tremblingPieceIds={isViewingLive ? tremblingPieceIds : undefined}
                  flingingPieceIds={isViewingLive ? flingingPieceIds : undefined}
                  onSquareClick={handleSquareClick}
                  onPieceDragDrop={handlePieceDragDrop}
                  onSkillConfirmSquare={handleSkillConfirmSquare}
                  onEditorRightClick={handleEditorRightClick}
                />

                {/* Chess.com-style Coach Selection Chatbox on first click of Levy Gotham */}
                {levyCoachBubbleKey !== null && (
                  <LevyCoachChatbox
                    key={levyCoachBubbleKey}
                    onDismiss={() => {
                      if (levyCoachTimerRef.current !== null) {
                        window.clearTimeout(levyCoachTimerRef.current);
                        levyCoachTimerRef.current = null;
                      }
                      setLevyCoachBubbleKey(null);
                    }}
                  />
                )}

                {/* Rejected Anime Capture / Knockback Reason Popup */}
                {rejectedCapturePopup && (
                  <div
                    data-testid="capture-rejected-popup"
                    role="alert"
                    className="pointer-events-auto absolute top-3 left-1/2 z-50 w-[92%] max-w-[390px] -translate-x-1/2 rounded-[8px] border border-white/20 bg-[#1c1a17]/95 p-3 shadow-[0_14px_38px_rgba(0,0,0,0.75)] backdrop-blur-md"
                  >
                    <div className="flex items-start gap-3">
                      {rejectedCapturePopup.targetPiece && (
                        <div className="h-11 w-11 shrink-0 rounded-[6px] border border-white/10 bg-[#2a2723] p-1">
                          <ChessPieceSvg
                            piece={rejectedCapturePopup.targetPiece}
                            skin={pieceSkin}
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-extrabold tracking-wider uppercase ${
                              rejectedCapturePopup.heroId === 'gojo'
                                ? 'text-sky-400'
                                : rejectedCapturePopup.heroId === 'saitama'
                                ? 'text-amber-400'
                                : 'text-red-400'
                            }`}
                          >
                            Capture Knocked Back · {rejectedCapturePopup.title}
                          </span>
                          <button
                            type="button"
                            aria-label="Dismiss popup"
                            onClick={() => setRejectedCapturePopup(null)}
                            className="rounded p-0.5 text-[#9e9b96] hover:bg-white/10 hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p
                          data-testid="capture-rejected-reason"
                          className="mt-1 text-xs font-bold leading-snug text-white"
                        >
                          &ldquo;{rejectedCapturePopup.reason}&rdquo;
                        </p>
                        <div className="mt-1 text-[10px] font-semibold text-[#9e9b96]">
                          Knocked back to original square · Does not count as a move
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Pawn Promotion Picker Overlay */}
                {pendingPromotion && (
                  <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55">
                    <div className="rounded-[8px] border border-white/15 bg-[#262421] p-4 shadow-2xl">
                      <div className="mb-3 text-center text-xs font-bold text-[#e7e5e2]">
                        Choose Promotion Piece
                      </div>
                      <div className="flex items-center gap-2">
                        {(['q', 'r', 'b', 'n'] as PieceType[]).map((pt) => (
                          <button
                            key={pt}
                            type="button"
                            aria-label={`Promote to ${pt.toUpperCase()}`}
                            onClick={() => {
                              commitMove(
                                { ...pendingPromotion.baseMove, promotion: pt },
                                false
                              );
                            }}
                            className="flex h-16 w-16 items-center justify-center rounded-[6px] border border-white/10 bg-[#383531] p-1.5 hover:border-[#81b64c] hover:bg-[#494540]"
                          >
                            <ChessPieceSvg
                              piece={{
                                type: pt,
                                color: pendingPromotion.piece.color,
                                tier: pendingPromotion.piece.tier,
                              }}
                              skin={pieceSkin}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Game Over Outcome Modal Overlay */}
                {gameOverModalOpen &&
                  gameState.status !== 'playing' &&
                  !isEditorActive &&
                  !isPrivateRoomStaging && (
                  <div
                    data-testid="game-over-modal"
                    className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                  >
                    <div
                      className={`w-full max-w-[320px] rounded-[8px] border p-5 text-center shadow-2xl ${
                        gameState.status === 'levy_annihilation'
                          ? 'border-red-600/80 bg-[#120406] shadow-[0_0_48px_rgba(185,28,28,0.65)]'
                          : 'border-white/15 bg-[#262421]'
                      }`}
                    >
                      <div
                        className={
                          gameState.status === 'levy_annihilation'
                            ? 'text-2xl font-black tracking-[0.14em] text-red-500 drop-shadow-[0_0_16px_rgba(239,68,68,0.85)]'
                            : 'text-lg font-extrabold text-white'
                        }
                      >
                        {gameState.status === 'levy_annihilation'
                          ? 'LEVY WON!'
                          : gameState.winner === 'draw'
                          ? 'Draw'
                          : onlineMatch
                          ? `${onlineMatch.players[gameState.winner as Color].displayName} Won!`
                          : `${gameState.winner === 'w' ? 'White' : 'Black'} Won!`}
                      </div>
                      <div
                        data-testid="game-over-summary"
                        className="mt-1 text-xs font-medium capitalize text-[#b8b5b0]"
                      >
                        {(() => {
                          if (gameState.status === 'levy_annihilation') {
                            return 'Annihilation · All other pieces erased';
                          }
                          const totalMoves = getMatchMoveCount(history);
                          return `by ${gameState.status.replace('_', ' ')} · ${totalMoves} ${totalMoves === 1 ? 'move' : 'moves'}`;
                        })()}
                      </div>

                      <div className="mt-4 space-y-2">
                        <button
                          type="button"
                          onClick={handleOpenGameReview}
                          className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[6px] py-2.5 text-sm font-extrabold"
                        >
                          <BarChart3 className="h-4 w-4" />
                          Game Review
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={
                              Boolean(onlineMatch && myOnlineColor && onlineMatch.rematchOffers[myOnlineColor])
                            }
                            onClick={() => {
                              if (isOnlineMatch) {
                                handleRequestRematchOnline();
                              } else {
                                startMode(activeMatchConfig.mode, {
                                  playerColor: activeMatchConfig.playerColor,
                                  vsHuman: activeMatchConfig.vsHuman,
                                  timeControlSeconds: activeMatchConfig.timeControlSeconds,
                                });
                              }
                            }}
                            className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[6px] py-2 text-xs font-bold disabled:opacity-55"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {onlineMatch && myOnlineColor && onlineMatch.rematchOffers[myOnlineColor]
                              ? 'Requested…'
                              : 'Rematch'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setGameOverModalOpen(false)}
                            className="btn-chess-dark rounded-[6px] py-2 text-xs font-bold"
                          >
                            Inspect Board
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Player Bar + Active Skill Bar aligned directly beneath the board */}
            <div className="relative z-10 flex w-full items-start gap-2.5">
              {hasSpecialPieces && (
                <div
                  className="hidden shrink-0 lg:block lg:w-[220px] xl:w-[248px]"
                  aria-hidden="true"
                />
              )}
              <div className="w-7 shrink-0" aria-hidden="true" />
              <div className={boardWidthClass}>
                <PlayerBar
                  name={bottomMeta.name}
                  eloLabel={bottomMeta.eloLabel}
                  color={bottomColor}
                  isAI={bottomMeta.isAI}
                  avatarUrl={bottomMeta.avatarUrl}
                  isActiveTurn={
                    gameState.status === 'playing' &&
                    gameState.turn === bottomColor &&
                    !isEditorActive &&
                    !isPrivateRoomStaging
                  }
                  timeSeconds={bottomMeta.time}
                  capturedByThisPlayer={bottomMeta.captured}
                  materialAdvantage={bottomMeta.adv}
                  pieceSkin={pieceSkin}
                  thinking={aiThinking && gameState.turn === bottomColor}
                  clockPaused={isOnlineMatch && onlineClockPaused}
                />

                {!isEditorActive && !isPrivateRoomStaging && !coachReviewActive && (
                  <SkillBar
                    state={gameState}
                    selectedPiece={selectedPiece}
                    activeSkill={activeSkill}
                    canRewind={history.length >= 1}
                    canPassTurn={canPassTurn}
                    disabled={isAbilityAnimating}
                    requireMovedForAnimeSkills={isOnlineMatch}
                    onSelectSkill={handleSelectSkill}
                    onCancelSkill={() => setActiveSkill(null)}
                    onPassTurn={handlePassTurn}
                  />
                )}

                {/* Compact Codex Card fallback on narrow screens (< lg) */}
                {codexPiece && (
                  <div className="mt-2.5 lg:hidden">
                    <PieceCodexCard
                      piece={codexPiece}
                      pieceSkin={pieceSkin}
                      activeSkillId={
                        activeSkill && codexPiece.id === activeSkill.piece.id
                          ? activeSkill.skillId
                          : null
                      }
                      state={displayedState}
                      requireMovedForAnimeSkills={isOnlineMatch}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Small Board Options / Skins Gear Button between the board and the right panel */}
        <div className="flex w-full max-w-[660px] shrink-0 items-center justify-end lg:w-auto lg:max-w-none lg:flex-col lg:justify-start lg:pt-1">
          <button
            type="button"
            data-testid="board-options-btn"
            onClick={() => setBoardOptionsOpen(true)}
            title="Board Skins & Options"
            aria-label="Board Skins & Options"
            className="flex h-8 w-8 items-center justify-center rounded-[5px] text-[#9e9b96] transition-colors hover:bg-[#3c3935] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#81b64c]"
          >
            <Settings className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Right Chess.com-Style 4-Tab Panel OR Docked Coach Review Panel */}
        <div className="w-full max-w-[660px] shrink-0 lg:h-full lg:w-auto">
          {coachReviewActive && reviewReport ? (
            <CoachReviewPanel
              report={reviewReport}
              selectedPly={currentReviewPly}
              previewingBest={Boolean(previewBestState)}
              previewEvalLabel={
                previewBestState ? formatEvalLabel(previewBestState.evalScore) : undefined
              }
              retryState={retryState}
              showBadgesOnBoard={showBadgesOnBoard}
              showBestMoveArrow={showBestMoveArrow}
              voicePrefs={coachVoicePrefs}
              availableVoices={availableVoices}
              voiceSupported={voiceSupported}
              isSpeaking={coachSpeaking}
              onUpdateVoicePrefs={handleUpdateCoachVoicePrefs}
              onToggleVoiceMute={handleToggleCoachVoiceMute}
              onReplayCoachSpeech={handleReplayCoachSpeech}
              onToggleBadges={() => setShowBadgesOnBoard((v) => !v)}
              onToggleBestArrow={() => setShowBestMoveArrow((v) => !v)}
              onSelectPly={handleSelectReviewPly}
              onShowBest={handleShowBestMove}
              onBackToGame={clearReviewSubmodes}
              onStartRetry={handleStartRetry}
              onJumpNextKeyMove={handleJumpNextKeyMove}
              onOpenSummary={() => setReviewOpen(true)}
              onExitReview={handleExitCoachReview}
            />
          ) : (
            <SidePanel
              activeTab={activeTab}
              onSelectTab={(tab) => setActiveTab(tab)}
              newGameSubTab={newGameSubTab}
              onSelectNewGameSubTab={(sub) => {
                if (sub === 'online') {
                  handleOpenOnlineTab();
                  return;
                }
                setNewGameSubTab(sub);
              }}
              historySubTab={historySubTab}
              onSelectHistorySubTab={setHistorySubTab}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onStartMode={startMode}
              state={gameState}
              history={history}
              pastMatches={pastMatches}
              onClearPastMatches={() => {
                setPastMatches([]);
                saveMatchHistory([]);
                flashNotice('Match history cleared.');
              }}
              onOpenStatistics={() => setStatsModalOpen(true)}
              onOpenBoardOptions={() => setBoardOptionsOpen(true)}
              viewPly={viewPly}
              onSelectViewPly={setViewPly}
              onFlipBoard={() => setFlipped((f) => !f)}
              onUndo={handleUndo}
              onResign={handleResign}
              onOpenReview={handleOpenGameReview}
              pieceSkin={pieceSkin}
              editorBrush={editorBrush}
              onSelectEditorBrush={setEditorBrush}
              editorTurn={editorTurn}
              onChangeEditorTurn={setEditorTurn}
              presets={presets}
              onClearBoard={handleClearEditor}
              onDefaultSetup={handleDefaultEditor}
              onMirrorArmy={handleMirrorEditor}
              onPlayCustomPosition={handlePlayCustomPosition}
              onSavePreset={handleSavePreset}
              onLoadPreset={handleLoadPreset}
              onDeletePreset={handleDeletePreset}
              isOnlineMatch={isOnlineMatch}
              pendingFriendRequestCount={onlineProfile ? incomingFriendRequests.length : 0}
              onRequestOnlineRematch={handleRequestRematchOnline}
              liveChatContent={
                isOnlineMatch && onlineMatch ? (
                  <OnlineChatBar
                    channelLabel="Online Match Chat"
                    messages={matchChatMessages}
                    myUid={onlineProfile?.uid ?? null}
                    onSendMessage={handleSendMatchChat}
                    compact
                  />
                ) : hostedRoom ? (
                  <OnlineChatBar
                    channelLabel={`Custom Room (${hostedRoom.roomCode}) Chat`}
                    messages={roomChatMessages}
                    myUid={onlineProfile?.uid ?? null}
                    onSendMessage={handleSendRoomChat}
                    compact
                  />
                ) : null
              }
              onlineTabContent={
                <OnlineLobbyPanel
                  profile={onlineProfile}
                  globalOnlineCount={globalOnlineCount}
                  pieceSkin={pieceSkin}
                  friendUids={friendUidSet}
                  outgoingRequestUids={outgoingRequestUidSet}
                  incomingRequests={incomingFriendRequests}
                  onSendFriendRequest={async (target) => {
                    if (!onlineProfile) {
                      setAccountModalOpen(true);
                      return;
                    }
                    const res = await sendFriendRequestByProfile(onlineProfile, target);
                    flashNotice(
                      res.outcome === 'accepted_incoming'
                        ? `You and ${res.targetDisplayName} are now friends!`
                        : res.outcome === 'sent'
                        ? `Friend request sent to ${res.targetDisplayName}!`
                        : `${res.targetDisplayName} request already pending.`
                    );
                  }}
                  onAcceptFriendRequest={async (req) => {
                    if (!onlineProfile) return;
                    await acceptFriendRequest(onlineProfile.uid, req);
                    flashNotice(`Accepted ${req.fromDisplayName}'s friend request!`);
                  }}
                  onOpenAccountModal={() => setAccountModalOpen(true)}
                  selectedMode={onlineMode}
                  onSelectMode={handleSelectOnlineMode}
                  selectedTimeControl={onlineTimeControl}
                  onSelectTimeControl={setOnlineTimeControl}
                  queueCounts={queueCounts}
                  isSearching={isSearchingOnline}
                  searchSecondsLeft={searchSecondsLeft}
                  aiFallbackEnabled={aiFallbackEnabled}
                  onToggleAiFallback={setAiFallbackEnabled}
                  onStartQuickMatch={handleStartQuickMatch}
                  onCancelQuickMatch={handleCancelQuickMatch}
                  hostedRoom={hostedRoom}
                  roomBrush={roomBrush}
                  onSelectRoomBrush={setRoomBrush}
                  onRoomChangeTurn={handleRoomChangeTurn}
                  onRoomClearBoard={handleRoomClearBoard}
                  onRoomDefaultSetup={handleRoomDefaultSetup}
                  onRoomMirrorArmy={handleRoomMirrorArmy}
                  onCreatePrivateRoom={handleCreatePrivateRoom}
                  onCancelPrivateRoom={handleCancelPrivateRoom}
                  onLeavePrivateRoomGuest={handleLeavePrivateRoomGuest}
                  hostColorChoice={hostColorChoice}
                  onChangeHostColorChoice={setHostColorChoice}
                  onStartPrivateRoomMatch={handleStartPrivateRoomMatch}
                  onJoinPrivateRoom={handleJoinPrivateRoom}
                  onSendRoomInviteByUsername={handleSendRoomInviteByUsername}
                  onCreateAndInviteByUsername={handleCreateAndInviteByUsername}
                  roomChatMessages={roomChatMessages}
                  onSendRoomChat={handleSendRoomChat}
                  activeMatch={onlineMatch}
                  myOnlineColor={myOnlineColor}
                  matchChatMessages={matchChatMessages}
                  onSendMatchChat={handleSendMatchChat}
                  onOfferDraw={handleOfferDrawOnline}
                  onAcceptDraw={handleAcceptDrawOnline}
                  onDeclineDraw={handleDeclineOrCancelDrawOnline}
                  onResignOnline={handleResignOnline}
                  onRequestRematch={handleRequestRematchOnline}
                  onLeaveOnlineMatch={() => leaveOnlineMatch()}
                  lobbyError={onlineLobbyError}
                  onClearLobbyError={() => setOnlineLobbyError(null)}
                  capacityFullNotice={
                    rtdbLifecycle.capacityFull ? RTDB_CAPACITY_FULL_MESSAGE : null
                  }
                  onPlayOfflineStockfish={() => {
                    if (coachReviewActive) handleExitCoachReview();
                    setActiveTab('new_game');
                    setNewGameSubTab('bot');
                  }}
                />
              }
              playersTabContent={
                <ChessPlayersPanel
                  profile={onlineProfile}
                  friends={friends}
                  incomingRequests={incomingFriendRequests}
                  outgoingRequests={outgoingFriendRequests}
                  allPlayers={publicPlayers}
                  livePresencePlayers={livePresencePlayers}
                  onlineUids={onlineUids}
                  playerStatusByUid={rtdbStatusByUid}
                  myActivityStatus={myActivityStatus}
                  globalOnlineCount={globalOnlineCount}
                  onOpenAccountModal={() => setAccountModalOpen(true)}
                  onSendFriendRequestByProfile={async (target) => {
                    if (!onlineProfile) {
                      throw new Error('Sign in with Google first to add friends.');
                    }
                    return sendFriendRequestByProfile(onlineProfile, target);
                  }}
                  onSendFriendRequestByUsername={async (rawName) => {
                    if (!onlineProfile) {
                      throw new Error('Sign in with Google first to add friends.');
                    }
                    return sendFriendRequestByUsername(onlineProfile, rawName);
                  }}
                  onAcceptFriendRequest={async (req) => {
                    if (!onlineProfile) return;
                    await acceptFriendRequest(onlineProfile.uid, req);
                  }}
                  onDeclineOrCancelFriendRequest={async (reqId) => {
                    await declineOrCancelFriendRequest(reqId);
                  }}
                  onRemoveFriend={async (friendUid) => {
                    if (!onlineProfile) return;
                    await removeFriend(onlineProfile.uid, friendUid);
                  }}
                  onChallengeFriend={handleChallengePlayer}
                />
              }
            />
          )}
        </div>
      </main>

      {/* Board Skins & Options Modal (triggered from gear icon between board and right panel) */}
      <BoardOptionsPopover
        open={boardOptionsOpen}
        boardSkin={boardSkin}
        pieceSkin={pieceSkin}
        muted={muted}
        onSelectBoardSkin={(s) => {
          setBoardSkin(s);
          saveBoardSkin(s);
        }}
        onSelectPieceSkin={(s) => {
          setPieceSkin(s);
          savePieceSkin(s);
        }}
        onFlipBoard={() => setFlipped((f) => !f)}
        onToggleMute={toggleMute}
        onOpenBoardEditor={() => {
          if (coachReviewActive) handleExitCoachReview();
          setActiveTab('new_game');
          setNewGameSubTab('editor');
        }}
        onClose={() => setBoardOptionsOpen(false)}
      />

      {/* Player Statistics Dashboard Modal */}
      <StatisticsModal
        open={statsModalOpen}
        records={pastMatches}
        displayName={onlineProfile?.displayName}
        onClose={() => setStatsModalOpen(false)}
        onOpenMatchHistory={() => {
          if (coachReviewActive) handleExitCoachReview();
          setActiveTab('history');
          setHistorySubTab('past');
        }}
      />

      {/* Post-Match Stockfish 19 Game Review Summary Dashboard */}
      <GameReviewModal
        open={reviewOpen}
        analyzing={reviewAnalyzing}
        progress={reviewProgress}
        report={reviewReport}
        selectedPly={viewPly}
        onSelectPly={handleSelectReviewPly}
        onStartCoachReview={handleStartCoachReview}
        onClose={() => {
          coachVoice.stop();
          setReviewOpen(false);
          if (!coachReviewActive) {
            setViewPly(null);
          }
        }}
      />

      {/* Passwordless Unique-Username Onboarding Popup */}
      <OnlineAccountModal
        isOpen={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        onClaimed={(profile) => {
          const localAvatar = loadPlayerAvatar();
          if (profile.avatarUrl) {
            setPlayerAvatar(profile.avatarUrl);
            savePlayerAvatar(profile.avatarUrl);
            setOnlineProfile(profile);
          } else if (localAvatar) {
            updateUserAvatar(profile.uid, localAvatar).catch(() => {});
            setOnlineProfile({ ...profile, avatarUrl: localAvatar });
          } else {
            setOnlineProfile(profile);
          }
          setAccountModalOpen(false);
          flashNotice(`Welcome to Online Play, ${profile.displayName}!`);
        }}
        pendingRoomCode={pendingRoomCode}
      />

      {/* First-visit Welcome & Creator Credits Modal */}
      <WelcomeModal
        isOpen={welcomeModalOpen}
        onClose={handleCloseWelcome}
        openWithDonate={welcomeOpenWithDonate}
      />
    </div>
    {dioTimeSkipKey !== null && <DioTimeSkipScreenOverlay activeKey={dioTimeSkipKey} />}
    {vfxList.some((v) => v.kind === 'annihilation') && <LevyAnnihilationVfx />}
    </>
  );
}
