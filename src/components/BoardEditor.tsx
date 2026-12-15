import React, { useState } from 'react';
import { ANIME_HERO_META, ChessPieceSvg } from '../data/skins';
import {
  AnimeHeroId,
  Color,
  CustomPreset,
  PieceSkinId,
  PieceTier,
  PieceType,
} from '../engine/types';
import { Copy, Play, RotateCcw, Save, Trash2, Users } from 'lucide-react';

export type EditorBrush =
  | { kind: 'erase' }
  | { kind: 'piece'; color: Color; type: PieceType; tier: PieceTier; heroId?: AnimeHeroId };

interface BoardEditorProps {
  brush: EditorBrush;
  onSelectBrush: (b: EditorBrush) => void;
  editorTurn: Color;
  onChangeEditorTurn: (c: Color) => void;
  playerColor: Color;
  onChangePlayerColor: (c: Color) => void;
  elo: number;
  onChangeElo: (e: number) => void;
  pieceSkin: PieceSkinId;
  presets: CustomPreset[];
  onClearBoard: () => void;
  onDefaultSetup: () => void;
  onMirrorArmy: () => void;
  onPlayPosition: (vsHuman: boolean) => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: CustomPreset) => void;
  onDeletePreset: (id: string) => void;
}

const STANDARD_TYPES: PieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];
const ANIME_HEROES: AnimeHeroId[] = [
  'gojo',
  'sukuna',
  'saitama',
  'dio',
  'jotaro',
  'king_crimson',
  'levy_gotham',
];

interface PiecePaletteControlsProps {
  brush: EditorBrush;
  onSelectBrush: (b: EditorBrush) => void;
  editorTurn: Color;
  onChangeEditorTurn: (c: Color) => void;
  pieceSkin: PieceSkinId;
  onClearBoard: () => void;
  onDefaultSetup: () => void;
  onMirrorArmy: () => void;
  defaultLabel?: string;
}

export const PiecePaletteControls: React.FC<PiecePaletteControlsProps> = ({
  brush,
  onSelectBrush,
  editorTurn,
  onChangeEditorTurn,
  pieceSkin,
  onClearBoard,
  onDefaultSetup,
  onMirrorArmy,
  defaultLabel = 'Default Setup',
}) => {
  const [paletteColor, setPaletteColor] = useState<Color>('w');
  const [paletteTier, setPaletteTier] = useState<PieceTier>('standard');

  const isSelected = (type: PieceType, heroId?: AnimeHeroId) => {
    if (brush.kind !== 'piece') return false;
    if (paletteTier === 'anime') {
      return brush.tier === 'anime' && brush.heroId === heroId && brush.color === paletteColor;
    }
    return (
      brush.tier === paletteTier &&
      brush.type === type &&
      brush.color === paletteColor &&
      !brush.heroId
    );
  };

  return (
    <div className="space-y-3">
      {/* Color & Tier Controls */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-1.5 rounded-[5px] bg-[#211f1c] p-1">
          <button
            type="button"
            onClick={() => setPaletteColor('w')}
            className={`rounded-[4px] py-1.5 text-xs font-bold transition-colors ${
              paletteColor === 'w'
                ? 'bg-[#f1f1f1] text-[#211f1c]'
                : 'text-[#b8b5b0] hover:text-white'
            }`}
          >
            White Pieces
          </button>
          <button
            type="button"
            onClick={() => setPaletteColor('b')}
            className={`rounded-[4px] py-1.5 text-xs font-bold transition-colors ${
              paletteColor === 'b'
                ? 'bg-[#46433e] text-white'
                : 'text-[#b8b5b0] hover:text-white'
            }`}
          >
            Black Pieces
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 rounded-[5px] bg-[#211f1c] p-1">
          {(['standard', 'buffed', 'requiem', 'anime'] as PieceTier[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setPaletteTier(t)}
              className={`rounded-[4px] py-1 text-[11px] font-bold capitalize transition-colors ${
                paletteTier === t
                  ? t === 'buffed'
                    ? 'bg-sky-600 text-white'
                    : t === 'requiem'
                    ? 'bg-purple-600 text-white'
                    : t === 'anime'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-[#81b64c] text-white'
                  : 'text-[#9e9b96] hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Piece Palette */}
      {paletteTier === 'anime' ? (
        <div className="grid grid-cols-2 gap-2">
          {ANIME_HEROES.map((heroId) => {
            const active = isSelected('q', heroId);
            return (
              <button
                key={heroId}
                type="button"
                onClick={() =>
                  onSelectBrush({
                    kind: 'piece',
                    color: paletteColor,
                    type:
                      heroId === 'levy_gotham'
                        ? 'p'
                        : heroId === 'dio' || heroId === 'jotaro'
                        ? 'b'
                        : 'q',
                    tier: 'anime',
                    heroId,
                  })
                }
                className={`flex items-center gap-2 rounded-[6px] border p-2 text-left transition-colors ${
                  active
                    ? 'border-[#81b64c] bg-[#383531]'
                    : 'border-white/8 bg-[#211f1c] hover:bg-[#2d2a27]'
                }`}
              >
                <div className="h-9 w-9 shrink-0">
                  <ChessPieceSvg
                    piece={{
                      type: heroId === 'levy_gotham' ? 'p' : 'q',
                      color: paletteColor,
                      tier: 'anime',
                      heroId,
                    }}
                    skin={pieceSkin}
                  />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#f1f1f1]">
                    {ANIME_HERO_META[heroId].name}
                  </div>
                  <div className="truncate text-[10px] text-[#9e9b96]">
                    {ANIME_HERO_META[heroId].title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-6 gap-1.5">
          {STANDARD_TYPES.map((type) => {
            const active = isSelected(type);
            return (
              <button
                key={type}
                type="button"
                aria-label={`Select ${paletteColor === 'w' ? 'White' : 'Black'} ${paletteTier} ${type}`}
                onClick={() =>
                  onSelectBrush({
                    kind: 'piece',
                    color: paletteColor,
                    type,
                    tier: paletteTier,
                  })
                }
                className={`flex aspect-square items-center justify-center rounded-[5px] border p-1 transition-colors ${
                  active
                    ? 'border-[#81b64c] bg-[#383531]'
                    : 'border-white/8 bg-[#211f1c] hover:bg-[#2d2a27]'
                }`}
              >
                <ChessPieceSvg
                  piece={{ type, color: paletteColor, tier: paletteTier }}
                  skin={pieceSkin}
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Trash & Quick Board Actions */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onSelectBrush({ kind: 'erase' })}
          className={`flex items-center justify-center gap-1.5 rounded-[5px] border py-2 text-xs font-bold transition-colors ${
            brush.kind === 'erase'
              ? 'border-red-500 bg-red-900/40 text-red-200'
              : 'border-white/8 bg-[#211f1c] text-[#d6d3cd] hover:bg-[#2f2c28]'
          }`}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Eraser Tool
        </button>
        <button
          type="button"
          onClick={onMirrorArmy}
          className="flex items-center justify-center gap-1.5 rounded-[5px] border border-white/8 bg-[#211f1c] py-2 text-xs font-bold text-[#d6d3cd] hover:bg-[#2f2c28]"
        >
          <Copy className="h-3.5 w-3.5" />
          Mirror Army
        </button>
        <button
          type="button"
          onClick={onDefaultSetup}
          className="flex items-center justify-center gap-1.5 rounded-[5px] border border-white/8 bg-[#211f1c] py-2 text-xs font-bold text-[#d6d3cd] hover:bg-[#2f2c28]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {defaultLabel}
        </button>
        <button
          type="button"
          onClick={onClearBoard}
          className="flex items-center justify-center gap-1.5 rounded-[5px] border border-white/8 bg-[#211f1c] py-2 text-xs font-bold text-[#d6d3cd] hover:bg-[#2f2c28]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Board
        </button>
      </div>

      {/* Side to Move */}
      <div className="flex items-center justify-between rounded-[6px] border border-white/8 bg-[#211f1c] px-3 py-2 text-xs">
        <span className="font-semibold text-[#b8b5b0]">Side to Move</span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onChangeEditorTurn('w')}
            className={`rounded px-2.5 py-1 text-xs font-bold ${
              editorTurn === 'w' ? 'bg-[#f1f1f1] text-[#211f1c]' : 'bg-[#302e2b] text-[#9e9b96]'
            }`}
          >
            White
          </button>
          <button
            type="button"
            onClick={() => onChangeEditorTurn('b')}
            className={`rounded px-2.5 py-1 text-xs font-bold ${
              editorTurn === 'b' ? 'bg-[#46433e] text-white' : 'bg-[#302e2b] text-[#9e9b96]'
            }`}
          >
            Black
          </button>
        </div>
      </div>
    </div>
  );
};

export const BoardEditor: React.FC<BoardEditorProps> = ({
  brush,
  onSelectBrush,
  editorTurn,
  onChangeEditorTurn,
  playerColor,
  onChangePlayerColor,
  elo,
  onChangeElo,
  pieceSkin,
  presets,
  onClearBoard,
  onDefaultSetup,
  onMirrorArmy,
  onPlayPosition,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}) => {
  const [presetName, setPresetName] = useState('');

  return (
    <div className="space-y-4 p-4">
      <div>
        <h3 className="text-sm font-bold text-[#f1f1f1]">Custom Board Designer</h3>
        <p className="mt-0.5 text-xs text-[#9e9b96]">
          Click squares to place pieces, drag to move, or right-click any square to delete.
        </p>
      </div>

      <PiecePaletteControls
        brush={brush}
        onSelectBrush={onSelectBrush}
        editorTurn={editorTurn}
        onChangeEditorTurn={onChangeEditorTurn}
        pieceSkin={pieceSkin}
        onClearBoard={onClearBoard}
        onDefaultSetup={onDefaultSetup}
        onMirrorArmy={onMirrorArmy}
      />

      {/* Play As & Opponent Elo */}
      <div className="space-y-2.5 rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#b8b5b0]">Play As</span>
          <div className="flex gap-1">
            <button
              type="button"
              aria-label="Play Custom Position as White"
              onClick={() => onChangePlayerColor('w')}
              className={`rounded px-2.5 py-1 text-xs font-bold ${
                playerColor === 'w'
                  ? 'bg-[#f1f1f1] text-[#211f1c]'
                  : 'bg-[#302e2b] text-[#9e9b96]'
              }`}
            >
              White
            </button>
            <button
              type="button"
              aria-label="Play Custom Position as Black"
              onClick={() => onChangePlayerColor('b')}
              className={`rounded px-2.5 py-1 text-xs font-bold ${
                playerColor === 'b'
                  ? 'bg-[#46433e] text-white'
                  : 'bg-[#302e2b] text-[#9e9b96]'
              }`}
            >
              Black
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#b8b5b0]">Opponent Elo</span>
            <span className="font-mono-tabular font-bold text-[#81b64c]">
              {elo >= 3200 ? '3200 Elo' : elo}
            </span>
          </div>
          <input
            type="range"
            min={400}
            max={3200}
            step={100}
            value={elo}
            onChange={(e) => onChangeElo(Number(e.target.value))}
            aria-label="Custom position opponent Elo"
            className="h-1.5 w-full cursor-pointer accent-[#81b64c]"
          />
        </div>
      </div>

      {/* Play Position CTAs */}
      <div className="grid grid-cols-1 gap-2">
        <button
          type="button"
          onClick={() => onPlayPosition(false)}
          className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[6px] py-2.5 text-sm font-extrabold"
        >
          <Play className="h-4 w-4 fill-current" />
          Play This Position (vs AI)
        </button>
        <button
          type="button"
          onClick={() => onPlayPosition(true)}
          className="btn-chess-dark flex w-full items-center justify-center gap-2 rounded-[6px] py-2 text-xs font-bold"
        >
          <Users className="h-3.5 w-3.5" />
          Play Local 2-Player
        </button>
      </div>

      {/* Save & Load Custom Presets */}
      <div className="space-y-2 border-t border-white/8 pt-3">
        <div className="text-xs font-bold text-[#f1f1f1]">Saved Custom Presets</div>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Preset name..."
            aria-label="Custom preset name"
            className="min-w-0 flex-1 rounded-[5px] border border-white/10 bg-[#211f1c] px-2.5 py-1.5 text-xs text-white placeholder-[#787570] focus:border-[#81b64c] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              const trimmed = presetName.trim() || `Custom Board ${presets.length + 1}`;
              onSavePreset(trimmed);
              setPresetName('');
            }}
            className="flex items-center gap-1 rounded-[5px] bg-[#3c3935] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4b4742]"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>
        </div>

        {presets.length > 0 && (
          <div className="max-h-32 space-y-1 overflow-y-auto">
            {presets.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-[5px] bg-[#211f1c] px-2.5 py-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => onLoadPreset(p)}
                  className="truncate text-left font-semibold text-[#e7e5e2] hover:text-[#81b64c]"
                >
                  {p.name} ({p.pieces.length} pcs)
                </button>
                <button
                  type="button"
                  aria-label={`Delete preset ${p.name}`}
                  onClick={() => onDeletePreset(p.id)}
                  className="text-[#8b8884] hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
