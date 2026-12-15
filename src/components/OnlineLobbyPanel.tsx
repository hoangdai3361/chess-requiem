import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Crown,
  Flag,
  Globe,
  Handshake,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Color, PieceSkinId } from '../engine/types';
import { subscribeCachedProfileNotice } from '../multiplayer/account';
import { normalizeRoomCode } from '../multiplayer/modes';
import { FriendRequestEntry } from '../multiplayer/players';
import { setOnlineLobbyPresenceActive } from '../multiplayer/presence';
import {
  ChatMessageEntry,
  getAvailableOnlineTimeControls,
  isAdminUsername,
  normalizeOnlineTimeControl,
  ONLINE_MODE_BY_ID,
  ONLINE_MODE_LIST,
  ONLINE_TIME_CONTROLS,
  OnlineMatchDoc,
  OnlineModeId,
  OnlineTimeControl,
  OnlineUserProfile,
  PrivateRoomDoc,
  QueueCounts,
} from '../multiplayer/types';
import { EditorBrush, PiecePaletteControls } from './BoardEditor';
import { AdminTagBadge, OnlineChatBar } from './OnlineChatBar';

interface OnlineLobbyPanelProps {
  profile: OnlineUserProfile | null;
  onOpenAccountModal: () => void;
  selectedMode: OnlineModeId;
  onSelectMode: (mode: OnlineModeId) => void;
  selectedTimeControl: OnlineTimeControl;
  onSelectTimeControl: (tc: OnlineTimeControl) => void;
  queueCounts: QueueCounts;
  globalOnlineCount: number | null;
  pieceSkin: PieceSkinId;
  // Friends status in match/room
  friendUids?: Set<string>;
  outgoingRequestUids?: Set<string>;
  incomingRequests?: FriendRequestEntry[];
  onSendFriendRequest?: (target: { uid: string; displayName: string }) => Promise<void>;
  onAcceptFriendRequest?: (req: FriendRequestEntry) => Promise<void>;
  // Quick match state
  isSearching: boolean;
  searchSecondsLeft: number;
  aiFallbackEnabled: boolean;
  onToggleAiFallback: (enabled: boolean) => void;
  onStartQuickMatch: () => void;
  onCancelQuickMatch: () => void;
  // Private room state & host customization
  hostedRoom: { roomCode: string; inviteUrl: string; doc: PrivateRoomDoc | null } | null;
  roomBrush: EditorBrush;
  onSelectRoomBrush: (brush: EditorBrush) => void;
  onRoomChangeTurn: (turn: Color) => void;
  onRoomClearBoard: () => void;
  onRoomDefaultSetup: () => void;
  onRoomMirrorArmy: () => void;
  onCreatePrivateRoom: () => void;
  onCancelPrivateRoom: () => void;
  onLeavePrivateRoomGuest: () => Promise<void>;
  hostColorChoice: Color | 'random';
  onChangeHostColorChoice: (choice: Color | 'random') => void;
  onStartPrivateRoomMatch: (hostColorChoice: Color | 'random') => Promise<void>;
  onJoinPrivateRoom: (roomCode: string) => Promise<void>;
  onSendRoomInviteByUsername?: (rawUsername: string) => Promise<void>;
  onCreateAndInviteByUsername?: (rawUsername: string) => Promise<void>;
  roomChatMessages: ChatMessageEntry[];
  onSendRoomChat: (text: string) => Promise<void>;
  // Active online match
  activeMatch: OnlineMatchDoc | null;
  myOnlineColor: Color | null;
  matchChatMessages: ChatMessageEntry[];
  onSendMatchChat: (text: string) => Promise<void>;
  onOfferDraw: () => void;
  onAcceptDraw: () => void;
  onDeclineDraw: () => void;
  onResignOnline: () => void;
  onRequestRematch: () => void;
  onLeaveOnlineMatch: () => void;
  // Feedback
  lobbyError: string | null;
  onClearLobbyError: () => void;
  capacityFullNotice?: string | null;
  onPlayOfflineStockfish?: () => void;
}

export const OnlineLobbyPanel: React.FC<OnlineLobbyPanelProps> = ({
  profile,
  onOpenAccountModal,
  selectedMode,
  onSelectMode,
  selectedTimeControl,
  onSelectTimeControl,
  queueCounts,
  globalOnlineCount,
  pieceSkin,
  friendUids,
  outgoingRequestUids,
  incomingRequests,
  onSendFriendRequest,
  onAcceptFriendRequest,
  isSearching,
  searchSecondsLeft,
  aiFallbackEnabled,
  onToggleAiFallback,
  onStartQuickMatch,
  onCancelQuickMatch,
  hostedRoom,
  roomBrush,
  onSelectRoomBrush,
  onRoomChangeTurn,
  onRoomClearBoard,
  onRoomDefaultSetup,
  onRoomMirrorArmy,
  onCreatePrivateRoom,
  onCancelPrivateRoom,
  onLeavePrivateRoomGuest,
  hostColorChoice,
  onChangeHostColorChoice,
  onStartPrivateRoomMatch,
  onJoinPrivateRoom,
  onSendRoomInviteByUsername,
  onCreateAndInviteByUsername,
  roomChatMessages,
  onSendRoomChat,
  activeMatch,
  myOnlineColor,
  matchChatMessages,
  onSendMatchChat,
  onOfferDraw,
  onAcceptDraw,
  onDeclineDraw,
  onResignOnline,
  onRequestRematch,
  onLeaveOnlineMatch,
  lobbyError,
  onClearLobbyError,
  capacityFullNotice,
  onPlayOfflineStockfish,
}) => {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joiningRoom, setJoiningRoom] = useState(false);
  const [startingMatch, setStartingMatch] = useState(false);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [friendBusyUid, setFriendBusyUid] = useState<string | null>(null);
  const [inviteUsernameInput, setInviteUsernameInput] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);
  const [cachedProfileNotice, setCachedProfileNotice] = useState<string | null>(null);

  useEffect(() => {
    setOnlineLobbyPresenceActive(true);
    return () => {
      setOnlineLobbyPresenceActive(false);
    };
  }, []);

  useEffect(() => {
    return subscribeCachedProfileNotice((notice) => {
      setCachedProfileNotice(notice);
    });
  }, []);

  const renderCompactFriendAction = (targetUid?: string | null, targetName?: string | null) => {
    if (!profile || !targetUid || !targetName || targetUid === profile.uid) {
      return null;
    }
    if (friendUids?.has(targetUid)) {
      return (
        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
          <UserCheck className="h-2.5 w-2.5" />
          Friend
        </span>
      );
    }
    const incoming = incomingRequests?.find((r) => r.fromUid === targetUid);
    if (incoming && onAcceptFriendRequest) {
      return (
        <button
          type="button"
          disabled={friendBusyUid === targetUid}
          onClick={async () => {
            setFriendBusyUid(targetUid);
            try {
              await onAcceptFriendRequest(incoming);
            } finally {
              setFriendBusyUid(null);
            }
          }}
          className="inline-flex items-center gap-0.5 rounded bg-[#81b64c] px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-[#93c85d] disabled:opacity-50"
        >
          <Check className="h-2.5 w-2.5" />
          Accept
        </button>
      );
    }
    if (outgoingRequestUids?.has(targetUid)) {
      return (
        <span className="inline-flex items-center gap-0.5 rounded bg-[#383531] px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
          <Clock className="h-2.5 w-2.5" />
          Pending
        </span>
      );
    }
    if (!onSendFriendRequest) return null;
    return (
      <button
        type="button"
        disabled={friendBusyUid === targetUid}
        onClick={async () => {
          setFriendBusyUid(targetUid);
          try {
            await onSendFriendRequest({ uid: targetUid, displayName: targetName });
          } finally {
            setFriendBusyUid(null);
          }
        }}
        className="inline-flex items-center gap-0.5 rounded bg-[#383531] px-1.5 py-0.5 text-[10px] font-bold text-[#e7e5e2] hover:bg-[#81b64c] hover:text-white disabled:opacity-50"
      >
        <UserPlus className="h-2.5 w-2.5" />
        Add
      </button>
    );
  };

  const handleCopy = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(joinCodeInput);
    if (code.length !== 6) return;
    setJoiningRoom(true);
    try {
      await onJoinPrivateRoom(code);
      setJoinCodeInput('');
    } finally {
      setJoiningRoom(false);
    }
  };

  // Active Match Controls View
  if (activeMatch && myOnlineColor && !hostedRoom) {
    const modeMeta = ONLINE_MODE_BY_ID[activeMatch.mode];
    const oppColor: Color = myOnlineColor === 'w' ? 'b' : 'w';
    const opponent = activeMatch.players[oppColor];
    const me = activeMatch.players[myOnlineColor];
    const incomingDrawOffer = activeMatch.drawOfferBy === oppColor;
    const myDrawOffer = activeMatch.drawOfferBy === myOnlineColor;
    const myRematch = activeMatch.rematchOffers[myOnlineColor];
    const oppRematch = activeMatch.rematchOffers[oppColor];
    const hasAnimePieces =
      activeMatch.mode === 'anime_chaos' ||
      activeMatch.stateSnapshot.pieces.some((p) => p.tier === 'anime');

    return (
      <div className="space-y-4 p-4">
        {cachedProfileNotice && (
          <div
            data-testid="cached-profile-notice"
            className="flex items-center gap-2 rounded-[6px] border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{cachedProfileNotice}</span>
          </div>
        )}

        {/* Live Online Match Header */}
        <div className="space-y-2 rounded-[6px] border border-[#81b64c]/35 bg-[#211f1c] p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  activeMatch.status === 'playing' ? 'animate-pulse bg-[#81b64c]' : 'bg-amber-400'
                }`}
              />
              <span className="text-xs font-extrabold text-white">
                {activeMatch.status === 'playing' ? 'Live Online Match' : 'Online Match Finished'}
              </span>
            </div>
            <span className={`text-[11px] font-bold ${modeMeta.accentClass}`}>
              {modeMeta.name}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
            <div className="rounded bg-[#2a2724] px-2.5 py-1.5">
              <div className="text-[10px] text-[#9e9b96]">You ({myOnlineColor === 'w' ? 'White' : 'Black'})</div>
              <div className="flex items-center gap-1.5">
                <span className="truncate font-bold text-white">{me.displayName}</span>
                {isAdminUsername(me.displayName) && <AdminTagBadge />}
              </div>
            </div>
            <div className="rounded bg-[#2a2724] px-2.5 py-1.5">
              <div className="flex items-center justify-between gap-1 text-[10px] text-[#9e9b96]">
                <span>Opponent ({oppColor === 'w' ? 'White' : 'Black'})</span>
                {renderCompactFriendAction(opponent.uid, opponent.displayName)}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="truncate font-bold text-white">{opponent.displayName}</span>
                {isAdminUsername(opponent.displayName) && <AdminTagBadge />}
              </div>
            </div>
          </div>

          {hasAnimePieces && activeMatch.status === 'playing' && (
            <div
              data-testid="online-lobby-rebalance-note"
              className="flex items-start gap-1.5 rounded bg-amber-500/12 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>
                Online Rebalance: Move anime pieces at least once before activating any ability.
              </span>
            </div>
          )}

          {activeMatch.status === 'playing' && (
            <div className="pt-1 text-center text-xs font-bold">
              {activeMatch.activeTurn === myOnlineColor ? (
                <span className="text-[#81b64c]">Your turn to move</span>
              ) : (
                <span className="text-[#b8b5b0]">Waiting for {opponent.displayName}…</span>
              )}
            </div>
          )}

          {activeMatch.status === 'finished' && (
            <div className="rounded bg-[#1a1816] px-3 py-2 text-center text-xs font-extrabold text-white">
              {activeMatch.winner === 'draw'
                ? `Draw (${activeMatch.outcome.replace('_', ' ')})`
                : activeMatch.winner === myOnlineColor
                ? `You Won! (${activeMatch.outcome.replace('_', ' ')})`
                : `${opponent.displayName} Won (${activeMatch.outcome.replace('_', ' ')})`}
            </div>
          )}
        </div>

        {/* Incoming Draw Offer Banner */}
        {activeMatch.status === 'playing' && incomingDrawOffer && (
          <div className="space-y-2 rounded-[6px] border border-amber-400/40 bg-amber-500/10 p-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
              <Handshake className="h-4 w-4 text-amber-400" />
              <span>{opponent.displayName} offered a draw</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onAcceptDraw}
                className="btn-chess-green rounded-[5px] py-1.5 text-xs font-bold"
              >
                Accept Draw
              </button>
              <button
                type="button"
                onClick={onDeclineDraw}
                className="btn-chess-dark rounded-[5px] py-1.5 text-xs font-bold"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        {/* Live Match Actions */}
        {activeMatch.status === 'playing' ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={myDrawOffer ? onDeclineDraw : onOfferDraw}
              disabled={incomingDrawOffer}
              className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[6px] py-2.5 text-xs font-bold disabled:opacity-45"
            >
              <Handshake className="h-3.5 w-3.5 text-amber-300" />
              {myDrawOffer ? 'Cancel Draw' : 'Offer Draw'}
            </button>
            <button
              type="button"
              onClick={onResignOnline}
              className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[6px] py-2.5 text-xs font-bold text-red-300 hover:text-red-200"
            >
              <Flag className="h-3.5 w-3.5" />
              Resign
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={onRequestRematch}
              disabled={myRematch}
              className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[6px] py-2.5 text-sm font-extrabold disabled:opacity-60"
            >
              <RotateCcw className="h-4 w-4" />
              {myRematch
                ? 'Rematch Requested…'
                : oppRematch
                ? `Accept ${opponent.displayName}'s Rematch`
                : 'Request Rematch'}
            </button>
            {oppRematch && !myRematch && (
              <p className="text-center text-[11px] font-semibold text-[#81b64c]">
                {opponent.displayName} wants a rematch!
              </p>
            )}
          </div>
        )}

        {/* Real-Time Match Chat Bar */}
        <OnlineChatBar
          channelLabel="Online Match Chat"
          messages={matchChatMessages}
          myUid={profile?.uid ?? me.uid}
          onSendMessage={onSendMatchChat}
        />

        <button
          type="button"
          onClick={onLeaveOnlineMatch}
          className="flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-white/10 bg-[#211f1c] py-2 text-xs font-bold text-[#b8b5b0] hover:bg-[#2d2a26] hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Return to Online Lobby
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      {/* Identity Badge */}
      <div className="flex items-center justify-between rounded-[6px] border border-white/10 bg-[#211f1c] px-3 py-2.5">
        {profile ? (
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] bg-[#81b64c]/20 text-[#81b64c]">
              <UserCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#9e9b96]">
                Online Player
              </div>
              <div className="flex items-center gap-1.5">
                <div
                  data-testid="online-username-badge"
                  className="truncate text-sm font-extrabold text-white"
                >
                  {profile.displayName}
                </div>
                {isAdminUsername(profile.displayName) && <AdminTagBadge />}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] bg-white/8 text-[#9e9b96]">
              <Globe className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white">Sign In Required</div>
              <div className="text-[11px] text-[#9e9b96]">Google login &amp; unique name</div>
            </div>
          </div>
        )}

        {!profile ? (
          <button
            type="button"
            data-testid="open-claim-modal-btn"
            onClick={onOpenAccountModal}
            className="btn-chess-green shrink-0 rounded-[5px] px-3 py-1.5 text-xs font-extrabold"
          >
            Sign In
          </button>
        ) : globalOnlineCount !== null ? (
          <span
            data-testid="lobby-online-count"
            className="font-mono-tabular flex shrink-0 items-center gap-1.5 rounded-[5px] bg-[#81b64c]/15 px-2.5 py-1 text-[11px] font-bold text-[#a7df6e]"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#81b64c]" />
            {globalOnlineCount} online
          </span>
        ) : null}
      </div>

      {/* Non-blocking 100-slot Spark RTDB capacity notice */}
      {capacityFullNotice && (
        <div
          data-testid="rtdb-capacity-banner"
          role="status"
          className="flex flex-col gap-2 rounded-[6px] border border-amber-400/45 bg-amber-500/15 px-3 py-2.5 text-xs font-semibold text-amber-100"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>{capacityFullNotice}</span>
          </div>
          {onPlayOfflineStockfish && (
            <button
              type="button"
              onClick={onPlayOfflineStockfish}
              className="self-start rounded-[4px] border border-amber-300/35 bg-[#262421] px-2.5 py-1 text-[11px] font-bold text-amber-200 transition-colors hover:bg-[#34312d] hover:text-white"
            >
              Play Stockfish 19 Offline
            </button>
          )}
        </div>
      )}

      {/* Non-blocking cached profile notice on quota/network fallback */}
      {cachedProfileNotice && (
        <div
          data-testid="cached-profile-notice"
          className="flex items-center gap-2 rounded-[6px] border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{cachedProfileNotice}</span>
        </div>
      )}

      {/* Inline error */}
      {lobbyError && (
        <div className="flex items-start justify-between gap-2 rounded-[6px] border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-200">
          <span>{lobbyError}</span>
          <button
            type="button"
            onClick={onClearLobbyError}
            className="text-red-300 hover:text-white"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Active Private Room Staging & Customizer View */}
      {hostedRoom ? (
        (() => {
          const roomDoc = hostedRoom.doc;
          const roomMode = roomDoc?.mode ?? selectedMode;
          const roomTime = normalizeOnlineTimeControl(
            roomMode,
            roomDoc?.timeControl ?? selectedTimeControl
          );
          const modeMeta = ONLINE_MODE_BY_ID[roomMode];
          const tcLabel =
            ONLINE_TIME_CONTROLS.find((tc) => tc.seconds === roomTime)?.shortLabel ?? '5m';
          const isHost = !roomDoc || !profile || roomDoc.hostUid === profile.uid;
          const guestJoined = Boolean(
            roomDoc && roomDoc.status === 'ready' && roomDoc.guestUid && roomDoc.guestDisplayName
          );
          const customPieces = roomDoc?.customPieces ?? [];
          const customTurn = roomDoc?.customTurn ?? 'w';
          const hasWhiteKing = customPieces.some((p) => p.color === 'w' && p.type === 'k');
          const hasBlackKing = customPieces.some((p) => p.color === 'b' && p.type === 'k');
          const canStartMatch = guestJoined && hasWhiteKing && hasBlackKing;

          return (
            <div
              data-testid="private-room-staging"
              className="space-y-3 rounded-[6px] border border-[#81b64c]/40 bg-[#211f1c] p-3"
            >
              {/* Room Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                  <KeyRound className="h-3.5 w-3.5 text-amber-400" />
                  <span>Private Room</span>
                  <span
                    data-testid="private-room-code"
                    className="font-mono-tabular rounded bg-[#2a2723] px-1.5 py-0.5 text-[11px] tracking-widest text-[#a7df6e]"
                  >
                    {hostedRoom.roomCode}
                  </span>
                </div>
                <span className={`text-[11px] font-bold ${modeMeta.accentClass}`}>
                  {modeMeta.shortName} · {tcLabel}
                </span>
              </div>

              {/* Waiting vs Joined Status */}
              {!guestJoined ? (
                <div className="space-y-2.5 rounded-[6px] border border-white/10 bg-[#1b1917] p-3">
                  <div className="flex items-center justify-between text-[11px] text-[#b8b5b0]">
                    <span>Waiting for friend to join…</span>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#81b64c]" />
                  </div>

                  <div className="flex items-center justify-between rounded bg-[#262421] px-3 py-2">
                    <span className="font-mono-tabular text-lg font-black tracking-[0.22em] text-white">
                      {hostedRoom.roomCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(hostedRoom.roomCode, 'code')}
                      className="flex items-center gap-1 rounded bg-[#383531] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#494540]"
                    >
                      {copiedType === 'code' ? (
                        <>
                          <Check className="h-3 w-3 text-[#81b64c]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Code
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(hostedRoom.inviteUrl, 'link')}
                    className="flex w-full items-center justify-center gap-1.5 rounded-[5px] bg-[#302e2b] py-1.5 text-xs font-bold text-[#e7e5e2] hover:bg-[#3c3935]"
                  >
                    {copiedType === 'link' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#81b64c]" />
                        Invite Link Copied!
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5 text-[#81b64c]" />
                        Copy Invite Link (?room={hostedRoom.roomCode})
                      </>
                    )}
                  </button>

                  {isHost && onSendRoomInviteByUsername && (
                    <div className="space-y-1.5 border-t border-white/10 pt-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#e7e5e2]">Send Match Invite</span>
                        {roomDoc?.invitedDisplayName && (
                          <span className="rounded bg-[#81b64c]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#a7df6e]">
                            Invited: {roomDoc.invitedDisplayName}
                          </span>
                        )}
                      </div>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const trimmed = inviteUsernameInput.trim();
                          if (!trimmed || sendingInvite) return;
                          setSendingInvite(true);
                          try {
                            await onSendRoomInviteByUsername(trimmed);
                            setInviteUsernameInput('');
                          } finally {
                            setSendingInvite(false);
                          }
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={inviteUsernameInput}
                          onChange={(e) => setInviteUsernameInput(e.target.value)}
                          placeholder="Enter friend's username…"
                          className="min-w-0 flex-1 rounded-[5px] border border-white/12 bg-[#161513] px-2.5 py-1.5 text-xs font-semibold text-white placeholder-[#76736e] focus:border-[#81b64c] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={sendingInvite || !inviteUsernameInput.trim()}
                          className="btn-chess-green flex shrink-0 items-center gap-1 rounded-[5px] px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>{sendingInvite ? 'Sending…' : 'Invite'}</span>
                        </button>
                      </form>
                    </div>
                  )}

                  <p className="text-[11px] leading-snug text-[#9e9b96]">
                    Once your friend joins, you can customize starting pieces on the board before starting.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Players Joined Banner */}
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded bg-[#1a1816] px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-amber-300">
                        <span className="flex items-center gap-1">
                          <Crown className="h-3 w-3" />
                          <span>Room Owner</span>
                        </span>
                        {!isHost &&
                          renderCompactFriendAction(roomDoc?.hostUid, roomDoc?.hostDisplayName)}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1">
                        <span className="truncate font-bold text-white">
                          {roomDoc?.hostDisplayName}
                        </span>
                        {isAdminUsername(roomDoc?.hostDisplayName) && <AdminTagBadge />}
                      </div>
                    </div>
                    <div className="rounded bg-[#1a1816] px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-[#81b64c]">
                        <span>Joined Player</span>
                        {isHost &&
                          renderCompactFriendAction(roomDoc?.guestUid, roomDoc?.guestDisplayName)}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1">
                        <span className="truncate font-bold text-white">
                          {roomDoc?.guestDisplayName}
                        </span>
                        {isAdminUsername(roomDoc?.guestDisplayName) && <AdminTagBadge />}
                      </div>
                    </div>
                  </div>

                  {isHost ? (
                    <div
                      data-testid="room-host-customizer"
                      className="space-y-3 rounded-[6px] border border-[#81b64c]/30 bg-[#1a1816] p-3"
                    >
                      {/* Host Color Selection & Primary Start Match CTA at top */}
                      <div className="flex items-center justify-between rounded-[6px] border border-white/8 bg-[#211f1c] px-3 py-2 text-xs">
                        <span className="font-semibold text-[#b8b5b0]">Your Color</span>
                        <div className="flex gap-1">
                          {(
                            [
                              { id: 'random', label: 'Random' },
                              { id: 'w', label: 'White' },
                              { id: 'b', label: 'Black' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onChangeHostColorChoice(opt.id)}
                              className={`rounded px-2 py-1 text-[11px] font-bold ${
                                hostColorChoice === opt.id
                                  ? 'bg-[#81b64c] text-white'
                                  : 'bg-[#302e2b] text-[#9e9b96] hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {(!hasWhiteKing || !hasBlackKing) && (
                        <div className="rounded bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200">
                          Requires at least 1 White King and 1 Black King to start.
                        </div>
                      )}

                      <button
                        type="button"
                        data-testid="start-private-room-match-btn"
                        disabled={!canStartMatch || startingMatch}
                        onClick={async () => {
                          setStartingMatch(true);
                          try {
                            await onStartPrivateRoomMatch(hostColorChoice);
                          } finally {
                            setStartingMatch(false);
                          }
                        }}
                        className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[6px] py-2.5 text-sm font-extrabold disabled:opacity-50"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {startingMatch ? 'Starting Match…' : 'Start Match'}
                      </button>

                      <div className="border-t border-white/10 pt-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#a7df6e]">
                            Customize Starting Pieces
                          </span>
                          <span className="font-mono-tabular rounded bg-[#2a2723] px-1.5 py-0.5 text-[10px] font-bold text-[#e7e5e2]">
                            {customPieces.length} pcs
                          </span>
                        </div>
                        <p className="mt-1 mb-2.5 text-[11px] leading-snug text-[#9e9b96]">
                          Click board squares to place pieces, drag to move, or right-click to remove. Changes sync live to {roomDoc?.guestDisplayName}.
                        </p>

                        <PiecePaletteControls
                          brush={roomBrush}
                          onSelectBrush={onSelectRoomBrush}
                          editorTurn={customTurn}
                          onChangeEditorTurn={onRoomChangeTurn}
                          pieceSkin={pieceSkin}
                          onClearBoard={onRoomClearBoard}
                          onDefaultSetup={onRoomDefaultSetup}
                          onMirrorArmy={onRoomMirrorArmy}
                          defaultLabel="Reset Pieces"
                        />
                      </div>
                    </div>
                  ) : (
                    <div
                      data-testid="room-guest-waiting"
                      className="space-y-2 rounded-[6px] border border-sky-400/25 bg-[#1a1816] p-3"
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold text-sky-300">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Host Customizing Board…</span>
                      </div>
                      <p className="text-[11px] leading-snug text-[#b8b5b0]">
                        <span className="font-bold text-white">{roomDoc?.hostDisplayName}</span> can add or remove starting pieces on the board before starting. Watch the board update live!
                      </p>
                      <div className="flex items-center justify-between rounded bg-[#262421] px-2.5 py-1.5 text-[11px] text-[#e7e5e2]">
                        <span>Pieces on board: {customPieces.length}</span>
                        <span className="font-bold">
                          {customTurn === 'w' ? 'White to move' : 'Black to move'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Real-Time Custom Room Chat Bar */}
              <OnlineChatBar
                channelLabel={`Custom Room (${hostedRoom.roomCode}) Chat`}
                messages={roomChatMessages}
                myUid={profile?.uid ?? null}
                onSendMessage={onSendRoomChat}
                compact
              />

              {isHost ? (
                <button
                  type="button"
                  onClick={onCancelPrivateRoom}
                  className="w-full rounded-[5px] py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10"
                >
                  Cancel Room
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onLeavePrivateRoomGuest}
                  className="flex w-full items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Leave Room
                </button>
              )}
            </div>
          );
        })()
      ) : (
        <>
          {/* 4 Online Modes Selector with live waiting counts */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#e7e5e2]">Online Modes</h3>
              <span className="text-[11px] text-[#8b8884]">Live Queue</span>
            </div>

            <div className="space-y-1.5">
              {ONLINE_MODE_LIST.map((m) => {
                const active = selectedMode === m.id;
                const waiting = queueCounts[m.id] ?? 0;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`online-mode-${m.id}`}
                    disabled={isSearching}
                    onClick={() => onSelectMode(m.id)}
                    className={`w-full rounded-[6px] border px-3 py-2 text-left transition-colors disabled:opacity-60 ${
                      active
                        ? 'border-[#81b64c] bg-[#34312d]'
                        : 'border-white/8 bg-[#211f1c] hover:bg-[#2d2a26]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{m.name}</span>
                        <span className={`text-[10px] font-bold ${m.accentClass}`}>{m.tag}</span>
                      </div>
                      <span
                        data-testid={`queue-count-${m.id}`}
                        className={`font-mono-tabular flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          waiting > 0
                            ? 'bg-[#81b64c]/20 text-[#a7df6e]'
                            : 'bg-[#2a2724] text-[#8b8884]'
                        }`}
                      >
                        <Users className="h-2.5 w-2.5" />
                        {waiting} waiting
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#9e9b96]">{m.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Control Selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#b8b5b0]">Time Control</span>
            {(() => {
              const availableTimeControls = getAvailableOnlineTimeControls(selectedMode);
              const effectiveTimeControl = normalizeOnlineTimeControl(
                selectedMode,
                selectedTimeControl
              );
              return (
                <div
                  className={`grid gap-1 rounded-[6px] bg-[#211f1c] p-1 ${
                    availableTimeControls.length === 1 ? 'grid-cols-1' : 'grid-cols-4'
                  }`}
                >
                  {availableTimeControls.map((tc) => (
                    <button
                      key={tc.seconds}
                      type="button"
                      disabled={isSearching}
                      onClick={() => onSelectTimeControl(tc.seconds)}
                      className={`font-mono-tabular rounded-[4px] py-1.5 text-xs font-bold transition-colors disabled:opacity-50 ${
                        effectiveTimeControl === tc.seconds
                          ? 'bg-[#81b64c] text-white'
                          : 'text-[#9e9b96] hover:bg-[#302e2b] hover:text-white'
                      }`}
                    >
                      {tc.shortLabel}
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Quick Match Section */}
          <div className="space-y-2.5 rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white">Quick Match</span>
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#b8b5b0]">
                <input
                  type="checkbox"
                  checked={aiFallbackEnabled}
                  onChange={(e) => onToggleAiFallback(e.target.checked)}
                  disabled={isSearching}
                  className="h-3.5 w-3.5 accent-[#81b64c]"
                />
                Match with AI after 25s
              </label>
            </div>

            {isSearching ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-[5px] bg-[#1a1816] px-3 py-2 text-xs">
                  <span className="flex items-center gap-2 font-bold text-[#81b64c]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching {ONLINE_MODE_BY_ID[selectedMode].shortName}…
                  </span>
                  {aiFallbackEnabled && (
                    <span className="font-mono-tabular text-[11px] font-bold text-[#b8b5b0]">
                      AI in {searchSecondsLeft}s
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onCancelQuickMatch}
                  className="btn-chess-dark w-full rounded-[5px] py-2 text-xs font-bold text-red-300"
                >
                  Cancel Search
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="quick-match-btn"
                onClick={onStartQuickMatch}
                className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[6px] py-2.5 text-sm font-extrabold disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                Find Online Opponent
              </button>
            )}
          </div>

          {/* Private Room (Play a Friend) */}
          <div className="space-y-3 rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
              <KeyRound className="h-3.5 w-3.5 text-amber-400" />
              Private Room (Play a Friend)
            </div>

            <button
              type="button"
              data-testid="create-room-btn"
              disabled={isSearching}
              onClick={onCreatePrivateRoom}
              className="btn-chess-dark flex w-full items-center justify-center gap-2 rounded-[5px] py-2 text-xs font-bold disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Create Private Room ({ONLINE_MODE_BY_ID[selectedMode].shortName})
            </button>

            {onCreateAndInviteByUsername && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const trimmed = inviteUsernameInput.trim();
                  if (!trimmed || sendingInvite || isSearching) return;
                  setSendingInvite(true);
                  try {
                    await onCreateAndInviteByUsername(trimmed);
                    setInviteUsernameInput('');
                  } finally {
                    setSendingInvite(false);
                  }
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  data-testid="quick-invite-username-input"
                  value={inviteUsernameInput}
                  onChange={(e) => setInviteUsernameInput(e.target.value)}
                  placeholder="Invite friend by username…"
                  disabled={isSearching || sendingInvite}
                  className="min-w-0 flex-1 rounded-[5px] border border-white/10 bg-[#1a1816] px-2.5 py-1.5 text-xs font-semibold text-white placeholder-[#6d6a65] focus:border-[#81b64c] focus:outline-none"
                />
                <button
                  type="submit"
                  data-testid="quick-invite-username-btn"
                  disabled={isSearching || sendingInvite || !inviteUsernameInput.trim()}
                  className="btn-chess-green flex shrink-0 items-center gap-1 rounded-[5px] px-2.5 py-1.5 text-xs font-extrabold disabled:opacity-45"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{sendingInvite ? 'Sending…' : 'Invite'}</span>
                </button>
              </form>
            )}

            <form onSubmit={handleJoinSubmit} className="flex gap-1.5">
              <input
                type="text"
                data-testid="join-room-input"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(normalizeRoomCode(e.target.value))}
                placeholder="Enter 6-char code"
                maxLength={6}
                disabled={isSearching || joiningRoom}
                className="font-mono-tabular flex-1 rounded-[5px] border border-white/10 bg-[#1a1816] px-2.5 py-1.5 text-xs font-bold uppercase tracking-widest text-white placeholder-[#6d6a65] focus:border-[#81b64c] focus:outline-none"
              />
              <button
                type="submit"
                data-testid="join-room-btn"
                disabled={isSearching || joiningRoom || joinCodeInput.length !== 6}
                className="btn-chess-green shrink-0 rounded-[5px] px-3 py-1.5 text-xs font-extrabold disabled:opacity-45"
              >
                {joiningRoom ? 'Joining…' : 'Join'}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
};
