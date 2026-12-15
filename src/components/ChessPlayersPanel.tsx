import React, { useEffect, useMemo, useState } from 'react';
import { subscribeCachedProfileNotice } from '../multiplayer/account';
import {
  FriendEntry,
  FriendRequestEntry,
  PublicPlayerEntry,
  refreshPlayersDirectory,
  SendFriendRequestResult,
} from '../multiplayer/players';
import {
  getPlayerStatusDisplay,
  LivePresencePlayer,
  mergePublicAndPresencePlayers,
  resolvePlayerActivityStatus,
} from '../multiplayer/presence';
import {
  isAdminUsername,
  OnlineUserProfile,
  PlayerActivityStatus,
} from '../multiplayer/types';
import { AdminTagBadge } from './OnlineChatBar';
import {
  AlertCircle,
  Check,
  Clock,
  RefreshCw,
  Search,
  Swords,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

interface ChessPlayersPanelProps {
  profile: OnlineUserProfile | null;
  friends: FriendEntry[];
  incomingRequests: FriendRequestEntry[];
  outgoingRequests: FriendRequestEntry[];
  allPlayers: PublicPlayerEntry[];
  onlineUids: Set<string>;
  playerStatusByUid?: ReadonlyMap<string, PlayerActivityStatus>;
  livePresencePlayers?: LivePresencePlayer[];
  myActivityStatus?: PlayerActivityStatus;
  globalOnlineCount: number | null;
  onOpenAccountModal: () => void;
  onSendFriendRequestByProfile: (player: PublicPlayerEntry) => Promise<SendFriendRequestResult>;
  onSendFriendRequestByUsername: (username: string) => Promise<SendFriendRequestResult>;
  onAcceptFriendRequest: (req: FriendRequestEntry) => Promise<void>;
  onDeclineOrCancelFriendRequest: (reqId: string) => Promise<void>;
  onRemoveFriend: (friendUid: string) => Promise<void>;
  onChallengeFriend: (target: { uid: string; displayName: string }) => void;
}

type PlayersSubTab = 'friends' | 'all';
type StatusFilter = 'all' | 'active' | 'online' | 'in_match' | 'in_custom_match' | 'in_bot_match';

function avatarHue(name: string): string {
  const palette = [
    'bg-emerald-700/80 text-emerald-100',
    'bg-sky-700/80 text-sky-100',
    'bg-amber-700/80 text-amber-100',
    'bg-purple-700/80 text-purple-100',
    'bg-rose-700/80 text-rose-100',
    'bg-teal-700/80 text-teal-100',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}

const PlayerAvatarTile: React.FC<{
  displayName: string;
  avatarUrl?: string | null;
  sizeClass?: string;
}> = ({ displayName, avatarUrl = null, sizeClass = 'h-8 w-8 rounded-[5px] text-xs' }) => {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [avatarUrl]);

  if (avatarUrl && !imgErr) {
    return (
      <div className={`shrink-0 overflow-hidden border border-white/15 bg-[#3c3935] ${sizeClass}`}>
        <img
          src={avatarUrl}
          alt={displayName}
          draggable={false}
          onError={() => setImgErr(true)}
          className="h-full w-full object-cover select-none"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center font-extrabold ${sizeClass} ${avatarHue(
        displayName
      )}`}
    >
      {displayName.slice(0, 2).toUpperCase()}
    </div>
  );
};

export const ChessPlayersPanel: React.FC<ChessPlayersPanelProps> = ({
  profile,
  friends,
  incomingRequests,
  outgoingRequests,
  allPlayers,
  onlineUids,
  playerStatusByUid,
  livePresencePlayers = [],
  myActivityStatus,
  globalOnlineCount,
  onOpenAccountModal,
  onSendFriendRequestByProfile,
  onSendFriendRequestByUsername,
  onAcceptFriendRequest,
  onDeclineOrCancelFriendRequest,
  onRemoveFriend,
  onChallengeFriend,
}) => {
  const [subTab, setSubTab] = useState<PlayersSubTab>('friends');
  const [addUsernameInput, setAddUsernameInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [refreshingDirectory, setRefreshingDirectory] = useState(false);
  const [cachedProfileNotice, setCachedProfileNotice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    // Respect 60-second in-memory TTL cache when switching tabs
    void refreshPlayersDirectory(profile?.uid, false).catch(() => {});
  }, [profile?.uid]);

  useEffect(() => {
    return subscribeCachedProfileNotice((notice) => {
      setCachedProfileNotice(notice);
    });
  }, []);

  const handleManualRefresh = async () => {
    if (refreshingDirectory) return;
    setRefreshingDirectory(true);
    try {
      await refreshPlayersDirectory(profile?.uid, true);
    } catch {
      // Ignore transient refresh error
    } finally {
      setRefreshingDirectory(false);
    }
  };

  const friendUidSet = useMemo(
    () => new Set(friends.map((f) => f.friendUid)),
    [friends]
  );

  const outgoingByTargetUid = useMemo(() => {
    const map = new Map<string, FriendRequestEntry>();
    for (const r of outgoingRequests) {
      map.set(r.toUid, r);
    }
    return map;
  }, [outgoingRequests]);

  const incomingBySenderUid = useMemo(() => {
    const map = new Map<string, FriendRequestEntry>();
    for (const r of incomingRequests) {
      map.set(r.fromUid, r);
    }
    return map;
  }, [incomingRequests]);

  const publicByUid = useMemo(() => {
    const map = new Map<string, PublicPlayerEntry>();
    for (const p of allPlayers) {
      map.set(p.uid, p);
    }
    return map;
  }, [allPlayers]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const effectiveRtdbStatusByUid = useMemo(() => {
    const merged = new Map<string, PlayerActivityStatus>();
    if (playerStatusByUid) {
      playerStatusByUid.forEach((st, uid) => merged.set(uid, st));
    }
    onlineUids.forEach((uid) => {
      if (!merged.has(uid)) {
        merged.set(uid, 'online');
      }
    });
    if (profile?.uid && myActivityStatus && myActivityStatus !== 'offline') {
      merged.set(profile.uid, myActivityStatus);
    }
    return merged;
  }, [playerStatusByUid, onlineUids, profile?.uid, myActivityStatus]);

  const matchesStatusFilter = (status: PlayerActivityStatus): boolean => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'active') return status !== 'offline';
    return status === statusFilter;
  };

  const statusSortRank = (status: PlayerActivityStatus): number => {
    switch (status) {
      case 'in_match':
        return 4;
      case 'in_custom_match':
        return 3;
      case 'in_bot_match':
        return 2;
      case 'online':
        return 1;
      default:
        return 0;
    }
  };

  const filteredFriends = useMemo(() => {
    return friends
      .map((f) => {
        const pub = publicByUid.get(f.friendUid);
        const status = resolvePlayerActivityStatus({
          uid: f.friendUid,
          rtdbStatusByUid: effectiveRtdbStatusByUid,
        });
        const statusMeta = getPlayerStatusDisplay(status);
        return {
          uid: f.friendUid,
          displayName: pub?.displayName ?? f.displayName,
          normalizedName: f.normalizedName,
          avatarUrl: pub?.avatarUrl ?? null,
          wins: pub?.wins ?? 0,
          losses: pub?.losses ?? 0,
          draws: pub?.draws ?? 0,
          gamesPlayed: pub?.gamesPlayed ?? 0,
          status,
          statusMeta,
          isOnline: statusMeta.isActive,
        };
      })
      .filter((row) => {
        if (!matchesStatusFilter(row.status)) return false;
        if (normalizedQuery && !row.normalizedName.includes(normalizedQuery)) return false;
        return true;
      })
      .sort(
        (a, b) =>
          statusSortRank(b.status) - statusSortRank(a.status) ||
          a.displayName.localeCompare(b.displayName)
      );
  }, [friends, publicByUid, effectiveRtdbStatusByUid, statusFilter, normalizedQuery]);

  const mergedAllPlayers = useMemo(
    () => mergePublicAndPresencePlayers(allPlayers, livePresencePlayers),
    [allPlayers, livePresencePlayers]
  );

  const filteredAllPlayers = useMemo(() => {
    return mergedAllPlayers
      .map((p) => {
        const status = resolvePlayerActivityStatus({
          uid: p.uid,
          rtdbStatusByUid: effectiveRtdbStatusByUid,
        });
        const statusMeta = getPlayerStatusDisplay(status);
        return {
          ...p,
          status,
          statusMeta,
          isOnline: statusMeta.isActive,
          isMe: profile?.uid === p.uid,
          isFriend: friendUidSet.has(p.uid),
          outgoingReq: outgoingByTargetUid.get(p.uid) ?? null,
          incomingReq: incomingBySenderUid.get(p.uid) ?? null,
        };
      })
      .filter((row) => {
        if (!matchesStatusFilter(row.status)) return false;
        if (normalizedQuery && !row.normalizedName.includes(normalizedQuery)) return false;
        return true;
      })
      .sort(
        (a, b) =>
          statusSortRank(b.status) - statusSortRank(a.status) ||
          b.gamesPlayed - a.gamesPlayed ||
          a.displayName.localeCompare(b.displayName)
      );
  }, [
    mergedAllPlayers,
    effectiveRtdbStatusByUid,
    profile?.uid,
    friendUidSet,
    outgoingByTargetUid,
    incomingBySenderUid,
    statusFilter,
    normalizedQuery,
  ]);

  const formatResultFeedback = (res: SendFriendRequestResult): string => {
    if (res.outcome === 'accepted_incoming') {
      return `You and ${res.targetDisplayName} are now friends!`;
    }
    if (res.outcome === 'already_friends') {
      return `${res.targetDisplayName} is already on your Friends list.`;
    }
    if (res.outcome === 'already_pending') {
      return `Friend request to ${res.targetDisplayName} is already pending.`;
    }
    return `Friend request sent to ${res.targetDisplayName}!`;
  };

  const handleAddByUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onOpenAccountModal();
      return;
    }
    const raw = addUsernameInput.trim();
    if (!raw) return;
    setBusyKey('add_username');
    setFeedback(null);
    try {
      const res = await onSendFriendRequestByUsername(raw);
      setFeedback({ tone: 'ok', text: formatResultFeedback(res) });
      setAddUsernameInput('');
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not send friend request.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleSendToKnown = async (player: PublicPlayerEntry) => {
    if (!profile) {
      onOpenAccountModal();
      return;
    }
    setBusyKey(player.uid);
    setFeedback(null);
    try {
      const res = await onSendFriendRequestByProfile(player);
      setFeedback({ tone: 'ok', text: formatResultFeedback(res) });
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not send friend request.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleAccept = async (req: FriendRequestEntry) => {
    setBusyKey(`req_${req.id}`);
    setFeedback(null);
    try {
      await onAcceptFriendRequest(req);
      setFeedback({ tone: 'ok', text: `Accepted ${req.fromDisplayName}'s friend request!` });
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not accept friend request.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeclineOrCancel = async (reqId: string, noticeText: string) => {
    setBusyKey(`req_${reqId}`);
    setFeedback(null);
    try {
      await onDeclineOrCancelFriendRequest(reqId);
      setFeedback({ tone: 'ok', text: noticeText });
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not update friend request.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRemove = async (friendUid: string, displayName: string) => {
    setBusyKey(friendUid);
    setFeedback(null);
    try {
      await onRemoveFriend(friendUid);
      setFeedback({ tone: 'ok', text: `Removed ${displayName} from Friends.` });
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not remove friend.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Chess.com-style underline sub-tabs: Friends | All Players */}
      <div className="grid grid-cols-2 border-b border-white/10 bg-[#2b2926]">
        <button
          type="button"
          data-testid="players-subtab-friends"
          onClick={() => setSubTab('friends')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold transition-colors ${
            subTab === 'friends'
              ? 'border-b-2 border-white text-white'
              : 'text-[#9e9b96] hover:text-[#e7e5e2]'
          }`}
        >
          <span>Friends{profile ? ` (${friends.length})` : ''}</span>
          {profile && incomingRequests.length > 0 && (
            <span
              data-testid="friends-incoming-badge"
              className="rounded-full bg-[#81b64c] px-1.5 py-0.5 text-[10px] font-black leading-none text-white"
            >
              {incomingRequests.length}
            </span>
          )}
        </button>
        <button
          type="button"
          data-testid="players-subtab-all"
          onClick={() => setSubTab('all')}
          className={`py-2.5 text-xs font-bold transition-colors ${
            subTab === 'all'
              ? 'border-b-2 border-white text-white'
              : 'text-[#9e9b96] hover:text-[#e7e5e2]'
          }`}
        >
          All Players{globalOnlineCount !== null ? ` · ${globalOnlineCount} online` : ''}
        </button>
      </div>

      {/* Add Friend by Exact Username Bar */}
      {profile && (
        <form
          onSubmit={handleAddByUsernameSubmit}
          className="flex items-center gap-1.5 border-b border-white/8 bg-[#211f1c] px-3 py-2"
        >
          <input
            type="text"
            data-testid="add-friend-username-input"
            value={addUsernameInput}
            onChange={(e) => setAddUsernameInput(e.target.value)}
            placeholder="Add friend by username..."
            aria-label="Add friend by username"
            maxLength={18}
            className="flex-1 rounded-[4px] border border-white/10 bg-[#1a1816] px-2.5 py-1.5 text-xs text-white placeholder-[#8b8884] focus:border-[#81b64c] focus:outline-none"
          />
          <button
            type="submit"
            data-testid="add-friend-submit-btn"
            disabled={busyKey === 'add_username' || !addUsernameInput.trim()}
            className="btn-chess-green flex shrink-0 items-center gap-1 rounded-[4px] px-2.5 py-1.5 text-[11px] font-extrabold disabled:opacity-45"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      )}

      {/* Search filter + Status filter + Refresh button row */}
      <div className="flex items-center gap-2 border-b border-white/8 bg-[#262421] px-3 py-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8b8884]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={subTab === 'friends' ? 'Filter friends...' : 'Search players...'}
            aria-label="Filter players by username"
            className="w-full rounded-[4px] border border-white/10 bg-[#211f1c] py-1.5 pr-2 pl-7 text-xs text-white placeholder-[#8b8884] focus:border-[#81b64c] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          aria-label="Filter players by status"
          className="rounded-[4px] border border-white/10 bg-[#211f1c] px-2 py-1.5 text-xs font-semibold text-[#d6d3cd] focus:border-[#81b64c] focus:outline-none"
        >
          <option value="all">Status: All</option>
          <option value="active">Active</option>
          <option value="online">Online</option>
          <option value="in_match">In Match</option>
          <option value="in_custom_match">In Custom Match</option>
          <option value="in_bot_match">In Bot Match</option>
        </select>
        <button
          type="button"
          data-testid="refresh-players-btn"
          disabled={refreshingDirectory}
          onClick={handleManualRefresh}
          title="Refresh players and friends list"
          aria-label="Refresh players and friends list"
          className="flex shrink-0 items-center gap-1 rounded-[4px] border border-white/10 bg-[#211f1c] px-2 py-1.5 text-xs font-bold text-[#d6d3cd] hover:bg-[#302e2b] hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshingDirectory ? 'animate-spin text-[#81b64c]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {cachedProfileNotice && (
        <div
          data-testid="players-cached-profile-notice"
          className="flex items-center gap-2 border-b border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-[11px] font-semibold text-amber-200"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{cachedProfileNotice}</span>
        </div>
      )}

      {feedback && (
        <div
          data-testid="friends-feedback-banner"
          className={`flex items-center justify-between gap-2 border-b px-3 py-1.5 text-[11px] font-semibold ${
            feedback.tone === 'ok'
              ? 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300'
              : 'border-red-400/20 bg-red-500/10 text-red-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {!profile ? (
          <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[8px] bg-[#302e2b] text-[#81b64c]">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-extrabold text-white">Sign In to Connect with Players</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#9e9b96]">
              Sign in with Google and claim your unique username to send friend requests, see who is online, and challenge friends in 1 click.
            </p>
            <button
              type="button"
              data-testid="players-signin-btn"
              onClick={onOpenAccountModal}
              className="btn-chess-green mt-4 rounded-[6px] px-4 py-2 text-xs font-extrabold"
            >
              Sign in with Google
            </button>
          </div>
        ) : subTab === 'friends' ? (
          <div>
            {/* Incoming Friend Requests */}
            {incomingRequests.length > 0 && (
              <div
                data-testid="incoming-friend-requests"
                className="border-b border-white/10 bg-[#211f1c] p-3"
              >
                <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold tracking-wide text-[#a7df6e] uppercase">
                  <span>Friend Requests ({incomingRequests.length})</span>
                </div>
                <div className="space-y-2">
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 rounded-[5px] border border-[#81b64c]/30 bg-[#2a2724] px-2.5 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <PlayerAvatarTile
                          displayName={req.fromDisplayName}
                          avatarUrl={publicByUid.get(req.fromUid)?.avatarUrl ?? null}
                          sizeClass="h-7 w-7 rounded-[4px] text-[11px]"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="truncate text-xs font-bold text-white">
                              {req.fromDisplayName}
                            </span>
                            {isAdminUsername(req.fromDisplayName) && <AdminTagBadge />}
                          </div>
                          <div className="text-[10px] text-[#9e9b96]">wants to be friends</div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={busyKey === `req_${req.id}`}
                          onClick={() => handleAccept(req)}
                          className="btn-chess-green flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11px] font-bold disabled:opacity-45"
                        >
                          <Check className="h-3 w-3" />
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `req_${req.id}`}
                          onClick={() =>
                            handleDeclineOrCancel(
                              req.id,
                              `Declined ${req.fromDisplayName}'s request.`
                            )
                          }
                          aria-label={`Decline ${req.fromDisplayName}`}
                          className="rounded-[4px] bg-[#383531] p-1 text-[#b8b5b0] hover:bg-red-500/20 hover:text-red-300 disabled:opacity-45"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Outgoing Pending Requests */}
            {outgoingRequests.length > 0 && (
              <div
                data-testid="outgoing-friend-requests"
                className="border-b border-white/10 bg-[#23211e] px-3 py-2.5"
              >
                <div className="mb-1.5 text-[10px] font-bold tracking-wide text-[#9e9b96] uppercase">
                  Pending Sent Requests ({outgoingRequests.length})
                </div>
                <div className="space-y-1.5">
                  {outgoingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 rounded-[4px] bg-[#2a2724] px-2.5 py-1.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Clock className="h-3 w-3 shrink-0 text-amber-400" />
                        <span className="truncate font-semibold text-white">
                          {req.toDisplayName}
                        </span>
                        {isAdminUsername(req.toDisplayName) && <AdminTagBadge />}
                      </div>
                      <button
                        type="button"
                        disabled={busyKey === `req_${req.id}`}
                        onClick={() =>
                          handleDeclineOrCancel(
                            req.id,
                            `Cancelled request to ${req.toDisplayName}.`
                          )
                        }
                        className="shrink-0 text-[11px] font-bold text-[#9e9b96] hover:text-red-300 disabled:opacity-45"
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Friends List */}
            {filteredFriends.length === 0 ? (
              <div className="px-5 py-9 text-center text-xs text-[#9e9b96]">
                {friends.length === 0 ? (
                  <>
                    <p className="font-semibold text-[#d6d3cd]">No friends added yet.</p>
                    <p className="mt-1">
                      Enter a username above to send a friend request, or browse{' '}
                      <button
                        type="button"
                        onClick={() => setSubTab('all')}
                        className="font-bold text-[#81b64c] underline"
                      >
                        All Players
                      </button>
                      .
                    </p>
                  </>
                ) : (
                  <p>No friends match your current filter.</p>
                )}
              </div>
            ) : (
              <div className="divide-y divide-white/6">
                {filteredFriends.map((f) => (
                  <div
                    key={f.uid}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-[#2d2a26]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <PlayerAvatarTile
                        displayName={f.displayName}
                        avatarUrl={f.avatarUrl}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-white">
                            {f.displayName}
                          </span>
                          {isAdminUsername(f.displayName) && <AdminTagBadge />}
                          <span
                            data-testid={`friend-status-${f.uid}`}
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold ${f.statusMeta.textClass}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${f.statusMeta.dotClass}`} />
                            {f.statusMeta.label}
                          </span>
                        </div>
                        <div className="font-mono-tabular text-[10px] text-[#9e9b96]">
                          {f.gamesPlayed > 0
                            ? `${f.wins}W / ${f.losses}L / ${f.draws}D`
                            : 'Friend'}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onChallengeFriend({ uid: f.uid, displayName: f.displayName })}
                        title={`Send match invite to ${f.displayName}`}
                        className="flex items-center gap-1 rounded-[4px] bg-[#383531] px-2 py-1 text-[11px] font-bold text-[#e7e5e2] hover:bg-[#81b64c] hover:text-white"
                      >
                        <Swords className="h-3 w-3" />
                        Play
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === f.uid}
                        onClick={() => handleRemove(f.uid, f.displayName)}
                        title={`Remove ${f.displayName}`}
                        aria-label={`Remove ${f.displayName}`}
                        className="rounded-[4px] p-1 text-[#8b8884] hover:bg-[#383531] hover:text-red-300 disabled:opacity-40"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : filteredAllPlayers.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#9e9b96]">
            No registered players match your filter yet.
          </div>
        ) : (
          <div className="divide-y divide-white/6">
            {filteredAllPlayers.map((p) => (
              <div
                key={p.uid}
                className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-[#2d2a26]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <PlayerAvatarTile
                    displayName={p.displayName}
                    avatarUrl={p.avatarUrl}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-white">
                        {p.displayName}
                      </span>
                      {isAdminUsername(p.displayName) && <AdminTagBadge />}
                      {p.isMe && (
                        <span className="text-[10px] font-bold text-[#81b64c]">(You)</span>
                      )}
                      <span
                        data-testid={`player-status-${p.uid}`}
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold ${p.statusMeta.textClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${p.statusMeta.dotClass}`} />
                        {p.statusMeta.label}
                      </span>
                    </div>
                    <div className="font-mono-tabular text-[10px] text-[#9e9b96]">
                      {p.gamesPlayed} {p.gamesPlayed === 1 ? 'game' : 'games'} · {p.wins}W / {p.losses}L
                    </div>
                  </div>
                </div>

                {!p.isMe && (
                  <div className="flex shrink-0 items-center gap-1">
                    {p.isFriend ? (
                      <span className="flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-emerald-300">
                        <UserCheck className="h-3 w-3" />
                        Friend
                      </span>
                    ) : p.incomingReq ? (
                      <button
                        type="button"
                        disabled={busyKey === `req_${p.incomingReq.id}`}
                        onClick={() => handleAccept(p.incomingReq!)}
                        className="btn-chess-green flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11px] font-bold disabled:opacity-40"
                      >
                        <Check className="h-3 w-3" />
                        Accept
                      </button>
                    ) : p.outgoingReq ? (
                      <span className="flex items-center gap-1 rounded-[4px] bg-[#302e2b] px-2 py-1 text-[11px] font-bold text-amber-300">
                        <Clock className="h-3 w-3" />
                        Pending
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyKey === p.uid}
                        onClick={() => handleSendToKnown(p)}
                        className="flex items-center gap-1 rounded-[4px] bg-[#383531] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#81b64c] disabled:opacity-40"
                      >
                        <UserPlus className="h-3 w-3" />
                        Add
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onChallengeFriend({ uid: p.uid, displayName: p.displayName })}
                      title={`Send match invite to ${p.displayName}`}
                      className="rounded-[4px] bg-[#302e2b] p-1.5 text-[#d6d3cd] hover:bg-[#3c3935] hover:text-white"
                      aria-label={`Challenge ${p.displayName}`}
                    >
                      <Swords className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
