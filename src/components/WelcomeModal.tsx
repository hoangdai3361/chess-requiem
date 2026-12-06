import React, { useEffect, useState } from 'react';
import { Crown, Heart, QrCode, X } from 'lucide-react';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  openWithDonate?: boolean;
}

const TIKTOK_URL = 'https://www.tiktok.com/@cooock3';
const INSTAGRAM_URL = 'https://www.instagram.com/hdai.0210/';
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

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isOpen,
  onClose,
  openWithDonate = false,
}) => {
  const [showDonateQr, setShowDonateQr] = useState(openWithDonate);
  const [qrLoadError, setQrLoadError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowDonateQr(false);
      setQrLoadError(false);
      return;
    }
    setShowDonateQr(Boolean(openWithDonate));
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

          {/* My socials heading + icons + Donate (VN only) button */}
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

            <button
              type="button"
              data-testid="welcome-donate-btn"
              aria-expanded={showDonateQr}
              onClick={() => setShowDonateQr((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[6px] border px-3 text-xs font-bold transition-colors ${
                showDonateQr
                  ? 'border-[#81b64c] bg-[#81b64c]/18 text-[#c9eba4]'
                  : 'border-white/12 bg-[#211f1c] text-[#e7e5e2] hover:border-[#81b64c]/60 hover:bg-[#312e2a] hover:text-white'
              }`}
            >
              {showDonateQr ? (
                <QrCode className="h-3.5 w-3.5 text-[#81b64c]" />
              ) : (
                <Heart className="h-3.5 w-3.5 text-rose-400" />
              )}
              <span>Donate (VN only)</span>
            </button>
            </div>
          </div>

          {/* Inline VietQR image revealed when Donate (VN only) is clicked */}
          {showDonateQr && (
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
