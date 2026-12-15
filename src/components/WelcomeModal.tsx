import React, { useEffect, useState } from 'react';
import { Crown, ExternalLink, Heart, QrCode, X } from 'lucide-react';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  openWithDonate?: boolean;
}

type DonateTabId = 'paypal' | 'vn';

const TIKTOK_URL = 'https://www.tiktok.com/@cooock3';
const INSTAGRAM_URL = 'https://www.instagram.com/hdai.0210/';
const PAYPAL_DONATE_URL = 'https://ko-fi.com/chessrequiem#setGoalModal';
const DONATE_QR_SRC = '/assets/aistudio/79e99bf3-459f-4c37-9c6c-5e3533f24bc6_d92e7cf0.jpg';

const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298 0 .593.046.877.136V9.4a6.33 6.33 0 0 0-.877-.062A6.34 6.34 0 0 0 3.14 15.67a6.34 6.34 0 0 0 10.86 4.43 6.27 6.27 0 0 0 1.82-4.43V8.72a8.26 8.26 0 0 0 4.77 1.52V6.8a4.82 4.82 0 0 1-1-.11Z" />
  </svg>
);

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const PayPalIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path
      d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106Z"
      fill="#003087"
    />
    <path
      d="M20.123 6.534c-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106-.318 2.012a.562.562 0 0 0 .555.65h3.896c.459 0 .85-.334.922-.788l.038-.196.73-4.627.047-.256a.933.933 0 0 1 .922-.788h.581c3.76 0 6.705-1.528 7.565-5.946.36-1.847.174-3.388-.778-4.471a3.7 3.7 0 0 0-1.076-.83Z"
      fill="#0070BA"
    />
    <path
      d="M19.047 6.08a7.8 7.8 0 0 0-.964-.214 12.2 12.2 0 0 0-1.94-.142h-5.882a.93.93 0 0 0-.92.788L8.09 14.45l-.036.23a1.06 1.06 0 0 1 1.05-.9h2.19c4.298 0 7.664-1.747 8.647-6.797.03-.149.054-.294.077-.437a4.54 4.54 0 0 0-.971-.466Z"
      fill="#001C64"
    />
  </svg>
);

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isOpen,
  onClose,
  openWithDonate = false,
}) => {
  const [activeDonateTab, setActiveDonateTab] = useState<DonateTabId>('paypal');
  const [qrLoadError, setQrLoadError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setActiveDonateTab('paypal');
      setQrLoadError(false);
      return;
    }
    // Always open on the PayPal Donate tab first (both on initial visit and when clicking "Donate me")
    setActiveDonateTab('paypal');
    setQrLoadError(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, openWithDonate]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="welcome-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[8px] border border-white/12 bg-[#262421] shadow-2xl">
        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-white/8 bg-[#211f1c] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#81b64c]/20 text-[#81b64c]">
              <Crown className="h-4 w-4" />
            </div>
            <h2 id="welcome-modal-title" className="text-base font-extrabold text-white">
              Welcome to Chess Requiem!
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close welcome popup"
            className="rounded p-1.5 text-[#9e9b96] transition-colors hover:bg-white/8 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <p className="text-sm leading-relaxed text-[#d8d5cf]">
            This is a small project that I made for fun using Gemini Studio, please enjoy!
          </p>

          {/* Donate Me Section — PayPal tab shown first by default */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#a8a49e] uppercase">
                <Heart className="h-3.5 w-3.5 text-rose-400" />
                <span>Donate me</span>
              </div>
              <div
                role="tablist"
                aria-label="Donation methods"
                className="inline-flex rounded-[6px] border border-white/10 bg-[#1c1a18] p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeDonateTab === 'paypal'}
                  data-testid="welcome-donate-paypal-tab"
                  onClick={() => setActiveDonateTab('paypal')}
                  className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    activeDonateTab === 'paypal'
                      ? 'bg-[#2f2c28] text-white shadow-xs'
                      : 'text-[#9e9b96] hover:text-white'
                  }`}
                >
                  <PayPalIcon className="h-3.5 w-3.5" />
                  <span>PayPal</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeDonateTab === 'vn'}
                  data-testid="welcome-donate-btn"
                  onClick={() => setActiveDonateTab('vn')}
                  className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    activeDonateTab === 'vn'
                      ? 'bg-[#2f2c28] text-[#c9eba4] shadow-xs'
                      : 'text-[#9e9b96] hover:text-white'
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5 text-[#81b64c]" />
                  <span>Donate (VN only)</span>
                </button>
              </div>
            </div>

            {activeDonateTab === 'paypal' ? (
              <div
                data-testid="welcome-donate-paypal-panel"
                className="flex flex-col items-center gap-3 rounded-[8px] border border-white/10 bg-[#1c1a18] p-4"
              >
                <a
                  href={PAYPAL_DONATE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="welcome-donate-paypal-btn"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#FFC439] px-4 py-2.5 text-sm font-extrabold text-[#003087] shadow-sm transition-colors hover:bg-[#f5b92a]"
                >
                  <PayPalIcon className="h-4 w-4 shrink-0" />
                  <span>Donate me (PayPal)</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" />
                </a>
                <p
                  data-testid="welcome-donate-paypal-subtitle"
                  className="text-center text-xs leading-relaxed text-[#b8b5b0]"
                >
                  im a first year uni student from vietnam whose goal is to study software
                  engineering master program abroad, and any donation would give me massive
                  motivation for my studies and game development
                </p>
              </div>
            ) : (
              <div
                data-testid="welcome-donate-qr-panel"
                className="flex flex-col items-center gap-2 rounded-[8px] border border-white/10 bg-[#1c1a18] p-3.5"
              >
                {qrLoadError ? (
                  <div className="py-6 text-center text-xs text-[#9e9b96]">
                    Unable to load QR image. Account: LE HOANG DAI · 50916178235
                  </div>
                ) : (
                  <div className="rounded-[6px] bg-white p-2 shadow-sm">
                    <img
                      src={DONATE_QR_SRC}
                      alt="VietQR Donation QR Code - LE HOANG DAI 50916178235"
                      data-testid="welcome-donate-qr-img"
                      referrerPolicy="no-referrer"
                      onError={() => setQrLoadError(true)}
                      className="max-h-[38vh] w-auto max-w-[230px] rounded-[4px] object-contain"
                    />
                  </div>
                )}
                <p className="text-center text-[11px] font-medium text-[#b5b2ac]">
                  VietQR · Napas 247 · LE HOANG DAI (50916178235)
                </p>
              </div>
            )}
          </div>

          {/* My socials heading + icons */}
          <div className="space-y-2">
            <div
              data-testid="welcome-socials-title"
              className="text-xs font-extrabold tracking-wide text-[#a8a49e] uppercase"
            >
              My socials
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow on TikTok"
                title="TikTok (@cooock3)"
                data-testid="welcome-tiktok-link"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-white/12 bg-[#211f1c] text-[#e7e5e2] transition-colors hover:border-white/25 hover:bg-[#312e2a] hover:text-white"
              >
                <TikTokIcon className="h-4 w-4" />
              </a>

              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow on Instagram"
                title="Instagram (@hdai.0210)"
                data-testid="welcome-instagram-link"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-white/12 bg-[#211f1c] text-[#e7e5e2] transition-colors hover:border-pink-400/50 hover:bg-[#312e2a] hover:text-pink-300"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Primary dismiss button */}
          <button
            type="button"
            data-testid="welcome-close-btn"
            onClick={onClose}
            className="btn-chess-green flex w-full items-center justify-center rounded-[6px] py-2.5 text-sm font-extrabold"
          >
            Start Playing
          </button>
        </div>
      </div>
    </div>
  );
};
