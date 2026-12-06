import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, ShieldCheck } from 'lucide-react';
import { ChatMessageEntry, isAdminUsername } from '../multiplayer/types';

export const AdminTagBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    data-testid="admin-badge"
    title="Chess Requiem Administrator"
    className={`inline-flex shrink-0 items-center gap-0.5 rounded-[4px] border border-amber-400/50 bg-gradient-to-r from-amber-500/25 to-red-500/25 px-1.5 py-0.5 text-[9px] font-black tracking-wider text-amber-300 uppercase shadow-sm ${className}`}
  >
    <ShieldCheck className="h-2.5 w-2.5 text-amber-400" />
    <span>ADMIN</span>
  </span>
);

interface OnlineChatBarProps {
  channelLabel: string;
  messages: ChatMessageEntry[];
  myUid: string | null;
  onSendMessage: (text: string) => Promise<void>;
  compact?: boolean;
}

const QUICK_CHAT_PHRASES = ['Good luck!', 'Nice move!', 'GG!', 'Rematch?'];

function formatChatTime(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const OnlineChatBar: React.FC<OnlineChatBarProps> = ({
  channelLabel,
  messages,
  myUid,
  onSendMessage,
  compact = false,
}) => {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = feedRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setDraft('');
    try {
      await onSendMessage(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleQuickPhrase = async (phrase: string) => {
    if (sending) return;
    setSending(true);
    try {
      await onSendMessage(phrase);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      data-testid="online-chat-bar"
      className="flex flex-col rounded-[6px] border border-white/10 bg-[#1e1c19] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/8 bg-[#24221e] px-3 py-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#e7e5e2]">
          <MessageSquare className="h-3.5 w-3.5 text-[#81b64c]" />
          <span>{channelLabel}</span>
        </div>
        <span className="font-mono-tabular text-[10px] font-semibold text-[#8b8884]">
          {messages.length} {messages.length === 1 ? 'msg' : 'msgs'}
        </span>
      </div>

      {/* Scrollable Message Feed */}
      <div
        ref={feedRef}
        data-testid="online-chat-messages"
        className={`overflow-y-auto px-3 py-2 space-y-1.5 ${
          compact ? 'max-h-[120px] min-h-[84px]' : 'max-h-[164px] min-h-[104px]'
        }`}
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center py-4 text-center text-[11px] text-[#7c7974]">
            Say hello or use a quick reaction below!
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = Boolean(myUid && msg.senderUid === myUid);
            const isAdmin = isAdminUsername(msg.senderName);
            return (
              <div
                key={msg.id}
                data-testid="chat-message-row"
                className="flex flex-col rounded-[5px] bg-[#272521] px-2.5 py-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`truncate text-[11px] font-extrabold ${
                        isAdmin
                          ? 'text-amber-300'
                          : isMine
                          ? 'text-[#a7df6e]'
                          : 'text-sky-300'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    {isAdmin && <AdminTagBadge />}
                  </div>
                  <span className="font-mono-tabular shrink-0 text-[9px] text-[#7c7974]">
                    {formatChatTime(msg.createdAtMs)}
                  </span>
                </div>
                <p className="mt-0.5 break-words text-[11px] leading-snug text-[#f1f1f1]">
                  {msg.text}
                </p>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Reaction Buttons */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-white/6 bg-[#211f1c] px-2.5 py-1">
        {QUICK_CHAT_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            disabled={sending}
            onClick={() => handleQuickPhrase(phrase)}
            className="shrink-0 rounded-[4px] bg-[#2e2b27] px-2 py-0.5 text-[10px] font-bold text-[#c9c6c0] transition-colors hover:bg-[#3c3935] hover:text-white disabled:opacity-45"
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* Chat Input Form */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1.5 border-t border-white/8 bg-[#191715] p-2"
      >
        <input
          type="text"
          data-testid="chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message…"
          maxLength={240}
          disabled={sending}
          className="flex-1 rounded-[4px] border border-white/10 bg-[#25231f] px-2.5 py-1.5 text-xs text-white placeholder-[#7c7974] focus:border-[#81b64c] focus:outline-none"
        />
        <button
          type="submit"
          data-testid="chat-send-btn"
          disabled={sending || !draft.trim()}
          aria-label="Send chat message"
          className="btn-chess-green flex h-7 w-8 shrink-0 items-center justify-center rounded-[4px] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};
