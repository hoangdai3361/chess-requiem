import React from 'react';
import { MOVE_CLASSIFICATION_META } from '../engine/gameReview';
import { MoveClassification } from '../engine/types';

interface MoveBadgeIconProps {
  classification: MoveClassification;
  className?: string;
  size?: number;
}

/**
 * Crisp Chess.com-style circular Move Quality badge with handcrafted SVG symbols
 * for all 10 tiers (Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy,
 * Mistake, Miss, Blunder).
 */
export const MoveBadgeIcon: React.FC<MoveBadgeIconProps> = ({
  classification,
  className = '',
  size,
}) => {
  const meta = MOVE_CLASSIFICATION_META[classification];

  const renderGlyph = () => {
    switch (classification) {
      case 'brilliant':
        return (
          <g fill="#ffffff">
            <rect x="6.5" y="4.5" width="3.4" height="10.2" rx="1.6" />
            <circle cx="8.2" cy="18" r="1.8" />
            <rect x="14.1" y="4.5" width="3.4" height="10.2" rx="1.6" />
            <circle cx="15.8" cy="18" r="1.8" />
          </g>
        );
      case 'great':
        return (
          <g fill="#ffffff">
            <rect x="10.1" y="4.2" width="3.8" height="10.6" rx="1.8" />
            <circle cx="12" cy="18.2" r="2" />
          </g>
        );
      case 'best':
        return (
          <path
            d="M12 4.3 L14.3 9.1 L19.6 9.8 L15.7 13.5 L16.7 18.8 L12 16.2 L7.3 18.8 L8.3 13.5 L4.4 9.8 L9.7 9.1 Z"
            fill="#ffffff"
          />
        );
      case 'excellent':
        return (
          <path
            d="M6.2 12.6 L10.2 16.5 L18 7.8"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'good':
        return (
          <path
            d="M6.8 12.5 L10.3 15.9 L17.3 8.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'book':
        return (
          <g fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5.5 7.5 C7.5 6.8 10 7.1 12 8.4 C14 7.1 16.5 6.8 18.5 7.5 V17.2 C16.5 16.5 14 16.8 12 18 C10 16.8 7.5 16.5 5.5 17.2 Z" />
            <line x1="12" y1="8.4" x2="12" y2="17.8" />
          </g>
        );
      case 'inaccuracy':
        return (
          <g fill="#ffffff">
            <text
              x="12"
              y="16.5"
              textAnchor="middle"
              fontSize="13.5"
              fontWeight="900"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              ?!
            </text>
          </g>
        );
      case 'mistake':
        return (
          <text
            x="12"
            y="17"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="15.5"
            fontWeight="900"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            ?
          </text>
        );
      case 'miss':
        return (
          <path
            d="M7.5 7.5 L16.5 16.5 M16.5 7.5 L7.5 16.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.9"
            strokeLinecap="round"
          />
        );
      case 'blunder':
        return (
          <text
            x="12"
            y="16.4"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="13"
            fontWeight="900"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            ??
          </text>
        );
    }
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.55)] ring-[1.5px] ring-black/35 ${className}`}
      style={{
        backgroundColor: meta.color,
        width: size ? `${size}px` : undefined,
        height: size ? `${size}px` : undefined,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-full w-full">
        {renderGlyph()}
      </svg>
    </span>
  );
};
