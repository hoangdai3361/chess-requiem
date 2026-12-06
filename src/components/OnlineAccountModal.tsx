import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  checkUsernameAvailability,
  claimUsernameTransaction,
  fetchUserProfile,
  signInWithGoogle,
  signOutOnlineAccount,
  UsernameCheckResult,
  waitForInitialAuthUser,
} from '../multiplayer/account';
import { validateUsername } from '../multiplayer/modes';
import { OnlineUserProfile } from '../multiplayer/types';
import { loadPlayerAvatar } from '../utils/storage';

interface OnlineAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClaimed: (profile: OnlineUserProfile) => void;
  pendingRoomCode?: string | null;
}

export const OnlineAccountModal: React.FC<OnlineAccountModalProps> = ({
  isOpen,
  onClose,
  onClaimed,
  pendingRoomCode,
}) => {
  const [username, setUsername] = useState('');
  const [sessionUid, setSessionUid] = useState<string | null>(null);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [checkState, setCheckState] = useState<UsernameCheckResult>({ status: 'empty' });
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  // Check existing Google Auth session on open (no anonymous sign-in)
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    setInitializing(true);
    setAuthError(null);
    setSubmitError(null);

    (async () => {
      const existingUser = await waitForInitialAuthUser();
      if (cancelled) return;

      if (existingUser && !existingUser.isAnonymous) {
        setSessionUid(existingUser.uid);
        setSessionEmail(existingUser.email ?? null);
        try {
          const existingProfile = await fetchUserProfile(existingUser.uid);
          if (!cancelled && existingProfile) {
            onClaimed(existingProfile);
            return;
          }
        } catch {
          // Proceed to username claim step
        }
        setInitializing(false);
        setTimeout(() => inputRef.current?.focus(), 60);
      } else {
        // Clear any leftover legacy anonymous session cleanly
        if (existingUser?.isAnonymous) {
          await signOutOnlineAccount().catch(() => {});
        }
        if (cancelled) return;
        setSessionUid(null);
        setSessionEmail(null);
        setInitializing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, onClaimed]);

  // Debounced (~350ms) availability check against usernames/{normalizedName}
  useEffect(() => {
    if (!isOpen || !sessionUid) return;
    setSubmitError(null);

    const trimmed = username.trim();
    if (!trimmed) {
      setCheckState({ status: 'empty' });
      setChecking(false);
      return;
    }

    const localCheck = validateUsername(trimmed);
    if (!localCheck.valid) {
      setCheckState({ status: 'invalid', message: localCheck.error });
      setChecking(false);
      return;
    }

    setChecking(true);
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const result = await checkUsernameAvailability(trimmed, sessionUid);
      if (!cancelled) {
        setCheckState(result);
        setChecking(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, sessionUid, isOpen]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setAuthError(null);
    setSubmitError(null);

    const res = await signInWithGoogle();
    setGoogleLoading(false);

    if (res.user) {
      setSessionUid(res.user.uid);
      setSessionEmail(res.user.email ?? null);
      try {
        const existingProfile = await fetchUserProfile(res.user.uid);
        if (existingProfile) {
          onClaimed(existingProfile);
          return;
        }
      } catch {
        // Let them pick a username below
      }
      setTimeout(() => inputRef.current?.focus(), 60);
    } else if (res.error) {
      setAuthError(res.error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!sessionUid) {
      setAuthError('Please sign in with Google first.');
      return;
    }

    const localCheck = validateUsername(username);
    if (!localCheck.valid) {
      setCheckState({ status: 'invalid', message: localCheck.error });
      return;
    }

    setSubmitting(true);
    try {
      const profile = await claimUsernameTransaction(
        sessionUid,
        username,
        loadPlayerAvatar()
      );
      onClaimed(profile);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'That username is already taken. Please choose a different name.';
      setSubmitError(msg);
      if (msg.toLowerCase().includes('already taken')) {
        setCheckState({ status: 'taken', message: msg });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit =
    !initializing &&
    !submitting &&
    !checking &&
    Boolean(sessionUid) &&
    validateUsername(username).valid &&
    checkState.status !== 'taken';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-account-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-[8px] border border-white/12 bg-[#262421] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-white/8 bg-[#211f1c] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#81b64c]/20 text-[#81b64c]">
              <Globe className="h-4 w-4" />
            </div>
            <div>
              <h2 id="online-account-title" className="text-sm font-extrabold text-white">
                {sessionUid ? 'Claim Your Online Name' : 'Sign In for Online Play'}
              </h2>
              <p className="text-[11px] text-[#9e9b96]">
                Google Account · Unique Username &amp; Friends
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-[#9e9b96] hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {pendingRoomCode && (
            <div className="flex items-center gap-2 rounded-[6px] border border-[#81b64c]/35 bg-[#81b64c]/10 px-3 py-2 text-xs text-[#cde8a9]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#81b64c]" />
              <span>
                You were invited to room{' '}
                <strong className="font-mono-tabular text-white">{pendingRoomCode}</strong>. Sign
                in with Google to join immediately!
              </span>
            </div>
          )}

          {initializing ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-xs text-[#b8b5b0]">
              <Loader2 className="h-6 w-6 animate-spin text-[#81b64c]" />
              <span>Checking Google session…</span>
            </div>
          ) : !sessionUid ? (
            <div className="space-y-4">
              {authError && (
                <div className="flex items-start gap-2 rounded-[6px] border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="rounded-[6px] border border-white/10 bg-[#211f1c] p-4 text-xs leading-relaxed text-[#d6d3cd]">
                Sign in with your <strong className="text-white">Google account</strong> to claim
                your unique Chess Requiem username, add friends, send challenges, and play live
                online matches across devices.
              </div>

              <button
                type="button"
                data-testid="google-signin-btn"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="flex w-full items-center justify-center gap-2.5 rounded-[6px] bg-white px-4 py-2.5 text-sm font-extrabold text-[#211f1c] transition-colors hover:bg-[#f1f1f1] disabled:opacity-60"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-[#4285f4]" />
                )}
                <span>{googleLoading ? 'Signing in with Google…' : 'Continue with Google'}</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[#81b64c]/30 bg-[#81b64c]/10 px-3 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2 text-[#cde8a9]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#81b64c]" />
                  <span className="truncate font-semibold">
                    Signed in{sessionEmail ? ` as ${sessionEmail}` : ' with Google'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading}
                  className="shrink-0 text-[11px] font-bold text-[#a7df6e] underline hover:text-white"
                >
                  Switch
                </button>
              </div>

              {authError && (
                <div className="flex items-start gap-2 rounded-[6px] border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="online-username-input"
                    className="block text-xs font-bold text-[#e7e5e2]"
                  >
                    Choose your unique username
                  </label>
                  <div className="relative">
                    <input
                      ref={inputRef}
                      id="online-username-input"
                      data-testid="online-username-input"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      maxLength={18}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="e.g. Gojo_Satoru"
                      className={`w-full rounded-[6px] border bg-[#1c1a18] px-3.5 py-2.5 pr-9 text-sm font-bold text-white placeholder-[#6d6a65] focus:outline-none ${
                        checkState.status === 'taken' ||
                        checkState.status === 'invalid' ||
                        submitError
                          ? 'border-red-500/70 focus:border-red-400'
                          : checkState.status === 'available'
                          ? 'border-[#81b64c] focus:border-[#95cc5c]'
                          : 'border-white/12 focus:border-[#81b64c]'
                      }`}
                    />
                    <div className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
                      {checking ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#9e9b96]" />
                      ) : checkState.status === 'available' ? (
                        <CheckCircle2 className="h-4 w-4 text-[#81b64c]" />
                      ) : checkState.status === 'taken' || checkState.status === 'invalid' ? (
                        <XCircle className="h-4 w-4 text-red-400" />
                      ) : null}
                    </div>
                  </div>

                  {/* Inline availability / error feedback */}
                  <div className="min-h-[18px] text-[11px]">
                    {submitError ? (
                      <p data-testid="username-error" className="font-semibold text-red-400">
                        {submitError}
                      </p>
                    ) : checking ? (
                      <p className="text-[#9e9b96]">Checking availability…</p>
                    ) : checkState.status === 'taken' || checkState.status === 'invalid' ? (
                      <p data-testid="username-error" className="font-semibold text-red-400">
                        {checkState.message}
                      </p>
                    ) : checkState.status === 'available' ? (
                      <p data-testid="username-available" className="font-semibold text-[#81b64c]">
                        {checkState.message}
                      </p>
                    ) : (
                      <p className="text-[#8b8884]">
                        3–18 characters · Letters, numbers, and underscores only.
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  data-testid="claim-username-btn"
                  disabled={!canSubmit}
                  className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[6px] py-2.5 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Claiming Username…
                    </>
                  ) : (
                    'Enter Online Arena'
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
