import React from 'react';
import { BoardSkinId, PieceSkinId } from '../engine/types';
import { SkinSelector } from './SkinSelector';
import { LayoutGrid, Palette, RefreshCw, Volume2, VolumeX, X } from 'lucide-react';

interface BoardOptionsPopoverProps {
  open: boolean;
  boardSkin: BoardSkinId;
  pieceSkin: PieceSkinId;
  muted: boolean;
  onSelectBoardSkin: (s: BoardSkinId) => void;
  onSelectPieceSkin: (s: PieceSkinId) => void;
  onFlipBoard: () => void;
  onToggleMute: () => void;
  onOpenBoardEditor: () => void;
  onClose: () => void;
}

export const BoardOptionsPopover: React.FC<BoardOptionsPopoverProps> = ({
  open,
  boardSkin,
  pieceSkin,
  muted,
  onSelectBoardSkin,
  onSelectPieceSkin,
  onFlipBoard,
  onToggleMute,
  onOpenBoardEditor,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      data-testid="board-options-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-[440px] flex-col overflow-hidden rounded-[8px] border border-white/12 bg-[#262421] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 bg-[#211f1c] px-4 py-3">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#81b64c]" />
            <h2 className="text-sm font-extrabold text-white">Board Skins &amp; Options</h2>
          </div>
          <button
            type="button"
            aria-label="Close board options"
            onClick={onClose}
            className="rounded-[5px] p-1 text-[#9e9b96] hover:bg-[#302e2b] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Board Utility Controls */}
        <div className="grid grid-cols-3 gap-2 border-b border-white/8 bg-[#211f1c]/70 px-4 py-2.5">
          <button
            type="button"
            onClick={onFlipBoard}
            className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[5px] py-2 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Flip Board
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[5px] py-2 text-xs font-bold"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-red-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#81b64c]" />
            )}
            {muted ? 'Muted' : 'Sound On'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBoardEditor();
            }}
            className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[5px] py-2 text-xs font-bold"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[#81b64c]" />
            Editor
          </button>
        </div>

        {/* Full Live-Swappable Board & Piece Skins */}
        <div className="flex-1 overflow-y-auto">
          <SkinSelector
            boardSkin={boardSkin}
            pieceSkin={pieceSkin}
            onSelectBoardSkin={onSelectBoardSkin}
            onSelectPieceSkin={onSelectPieceSkin}
          />
        </div>
      </div>
    </div>
  );
};
