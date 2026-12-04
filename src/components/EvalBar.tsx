import React from 'react';
import { EvalScore } from '../engine/types';

interface EvalBarProps {
  evalScore: EvalScore;
  flipped: boolean;
}

export const EvalBar: React.FC<EvalBarProps> = ({ evalScore, flipped }) => {
  // Compute White fill percentage (5% .. 95%, or 100/0 for mate)
  let whitePercent = 50;
  let label = '0.0';

  if (evalScore.type === 'mate') {
    whitePercent = evalScore.value > 0 ? 100 : 0;
    label = `M${Math.abs(evalScore.value)}`;
  } else {
    const pawns = evalScore.value / 100;
    // Smooth logistic mapping matching Chess.com feel
    const winProb = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * evalScore.value)) - 1);
    whitePercent = Math.max(4, Math.min(96, winProb));
    const absPawns = Math.abs(pawns);
    label = absPawns >= 10 ? absPawns.toFixed(0) : absPawns.toFixed(1);
    if (evalScore.value > 5) label = `+${label}`;
    else if (evalScore.value < -5) label = `-${label}`;
    else label = '0.0';
  }

  const whiteAdvantage =
    evalScore.type === 'mate' ? evalScore.value > 0 : evalScore.value >= 0;

  // When not flipped: White sits at the bottom, Black at the top.
  // When flipped: Black sits at the bottom, White at the top.
  const bottomPercent = flipped ? 100 - whitePercent : whitePercent;
  const bottomIsWhite = !flipped;

  return (
    <div
      className="relative flex h-full w-7 shrink-0 flex-col overflow-hidden rounded-[4px] border border-black/40 bg-[#403d39] select-none"
      aria-label={`Engine evaluation ${label}`}
      title={`Evaluation: ${label} (depth ${evalScore.depth})`}
    >
      {/* Top half fill */}
      <div
        className={`w-full transition-[height] duration-500 ease-out ${
          bottomIsWhite ? 'bg-[#3c3935]' : 'bg-[#f1f1f1]'
        }`}
        style={{ height: `${100 - bottomPercent}%` }}
      />
      {/* Bottom half fill */}
      <div
        className={`w-full flex-1 transition-[height] duration-500 ease-out ${
          bottomIsWhite ? 'bg-[#f1f1f1]' : 'bg-[#3c3935]'
        }`}
      />

      {/* Midpoint tick */}
      <div className="pointer-events-none absolute top-1/2 left-0 right-0 h-[1px] bg-black/25" />

      {/* Score label positioned in the winning side's end */}
      <span
        className={`font-mono-tabular pointer-events-none absolute left-0 right-0 text-center text-[10px] font-bold leading-none ${
          whiteAdvantage
            ? flipped
              ? 'top-1.5 text-[#262421]'
              : 'bottom-1.5 text-[#262421]'
            : flipped
            ? 'bottom-1.5 text-[#f1f1f1]'
            : 'top-1.5 text-[#f1f1f1]'
        }`}
      >
        {label}
      </span>
    </div>
  );
};
