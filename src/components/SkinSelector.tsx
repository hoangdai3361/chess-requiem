import React from 'react';
import { BOARD_SKINS, ChessPieceSvg, PIECE_SKINS } from '../data/skins';
import { BoardSkinId, PieceSkinId } from '../engine/types';
import { Check } from 'lucide-react';

interface SkinSelectorProps {
  boardSkin: BoardSkinId;
  pieceSkin: PieceSkinId;
  onSelectBoardSkin: (skin: BoardSkinId) => void;
  onSelectPieceSkin: (skin: PieceSkinId) => void;
}

export const SkinSelector: React.FC<SkinSelectorProps> = ({
  boardSkin,
  pieceSkin,
  onSelectBoardSkin,
  onSelectPieceSkin,
}) => {
  return (
    <div className="space-y-5 p-4">
      {/* Board Themes */}
      <section>
        <div className="mb-2.5 flex items-baseline justify-between">
          <h3 className="text-sm font-bold text-[#f1f1f1]">Board Theme</h3>
          <span className="text-xs text-[#9e9b96]">Saved automatically</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {BOARD_SKINS.map((skin) => {
            const active = boardSkin === skin.id;
            return (
              <button
                key={skin.id}
                type="button"
                onClick={() => onSelectBoardSkin(skin.id)}
                className={`flex items-center gap-2.5 rounded-[6px] border p-2 text-left transition-colors ${
                  active
                    ? 'border-[#81b64c] bg-[#383531]'
                    : 'border-white/8 bg-[#211f1c] hover:bg-[#2d2a27]'
                }`}
              >
                {/* 2x2 board swatch */}
                <div className="grid h-9 w-9 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-[3px] border border-black/40">
                  <div style={{ backgroundColor: skin.light }} />
                  <div style={{ backgroundColor: skin.dark }} />
                  <div style={{ backgroundColor: skin.dark }} />
                  <div style={{ backgroundColor: skin.light }} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-bold text-[#f1f1f1]">
                      {skin.name}
                    </span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#81b64c]" />}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Piece Sets */}
      <section>
        <div className="mb-2.5 flex items-baseline justify-between">
          <h3 className="text-sm font-bold text-[#f1f1f1]">Piece Style</h3>
          <span className="text-xs text-[#9e9b96]">6 crisp SVG sets</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {PIECE_SKINS.map((skin) => {
            const active = pieceSkin === skin.id;
            return (
              <button
                key={skin.id}
                type="button"
                onClick={() => onSelectPieceSkin(skin.id)}
                className={`flex flex-col gap-1.5 rounded-[6px] border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#81b64c] bg-[#383531]'
                    : 'border-white/8 bg-[#211f1c] hover:bg-[#2d2a27]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#f1f1f1]">{skin.name}</span>
                  {active && <Check className="h-3.5 w-3.5 text-[#81b64c]" />}
                </div>
                <div className="flex items-center gap-1 rounded bg-[#302e2b] px-2 py-1">
                  <div className="h-7 w-7">
                    <ChessPieceSvg
                      piece={{ type: 'n', color: 'w', tier: 'standard' }}
                      skin={skin.id}
                    />
                  </div>
                  <div className="h-7 w-7">
                    <ChessPieceSvg
                      piece={{ type: 'q', color: 'b', tier: 'standard' }}
                      skin={skin.id}
                    />
                  </div>
                  <div className="h-7 w-7">
                    <ChessPieceSvg
                      piece={{ type: 'k', color: 'w', tier: 'requiem' }}
                      skin={skin.id}
                    />
                  </div>
                </div>
                <span className="truncate text-[11px] text-[#9e9b96]">{skin.tagline}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
