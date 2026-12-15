import React, { useState } from 'react';
import { ANIME_HERO_META, ChessPieceSvg } from '../data/skins';
import {
  DEFAULT_NINE_EXTRA,
  getMatchMoveCount,
  groupHistoryIntoMoveRows,
  SKILL_DEFINITIONS,
} from '../engine/rules';
import {
  AnimeHeroId,
  Color,
  CustomPreset,
  GameModeId,
  GameState,
  HistorySnapshot,
  MatchSettings,
  PieceSkinId,
  PieceType,
} from '../engine/types';
import { MatchRecord } from '../utils/matchHistory';
import { BoardEditor, EditorBrush } from './BoardEditor';
import {
  BarChart3,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Flag,
  Globe,
  History,
  LayoutGrid,
  Palette,
  Play,
  PlusSquare,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react';

export type SideTabId = 'new_game' | 'history' | 'players' | 'codex';
export type NewGameSubTab = 'bot' | 'online' | 'editor';
export type HistorySubTab = 'live' | 'past';

interface SidePanelProps {
  activeTab: SideTabId;
  onSelectTab: (tab: SideTabId) => void;
  newGameSubTab: NewGameSubTab;
  onSelectNewGameSubTab: (sub: NewGameSubTab) => void;
  historySubTab: HistorySubTab;
  onSelectHistorySubTab: (sub: HistorySubTab) => void;
  settings: MatchSettings;
  onUpdateSettings: (partial: Partial<MatchSettings>) => void;
  onStartMode: (mode: GameModeId, overrideSettings?: Partial<MatchSettings>) => void;
  state: GameState;
  history: HistorySnapshot[];
  pastMatches: MatchRecord[];
  onClearPastMatches: () => void;
  onOpenStatistics: () => void;
  onOpenBoardOptions: () => void;
  viewPly: number | null;
  onSelectViewPly: (ply: number | null) => void;
  onFlipBoard: () => void;
  onUndo: () => void;
  onResign: () => void;
  onOpenReview: () => void;
  pieceSkin: PieceSkinId;
  // Editor
  editorBrush: EditorBrush;
  onSelectEditorBrush: (b: EditorBrush) => void;
  editorTurn: Color;
  onChangeEditorTurn: (c: Color) => void;
  presets: CustomPreset[];
  onClearBoard: () => void;
  onDefaultSetup: () => void;
  onMirrorArmy: () => void;
  onPlayCustomPosition: (vsHuman: boolean) => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (p: CustomPreset) => void;
  onDeletePreset: (id: string) => void;
  // Online multiplayer & Players
  onlineTabContent?: React.ReactNode;
  playersTabContent?: React.ReactNode;
  pendingFriendRequestCount?: number;
  liveChatContent?: React.ReactNode;
  isOnlineMatch?: boolean;
  onRequestOnlineRematch?: () => void;
}

const ELO_PRESETS = [400, 800, 1200, 1600, 2000, 2400, 2800, 3200];

const TIME_CONTROLS = [
  { label: '3 min (Blitz)', seconds: 180, inc: 0 },
  { label: '5 min (Blitz)', seconds: 300, inc: 0 },
  { label: '10 min (Rapid)', seconds: 600, inc: 0 },
  { label: 'Unlimited', seconds: 0, inc: 0 },
];

const MODE_CARDS: Array<{
  id: GameModeId;
  name: string;
  desc: string;
  tag: string;
}> = [
  {
    id: 'classic',
    name: 'Classic Chess',
    desc: 'Pure orthodox rules powered directly by Stockfish 19.',
    tag: 'Stockfish 19',
  },
  {
    id: 'requiem_vs_standard',
    name: 'Requiem vs Standard',
    desc: 'Command a full Requiem army against a classic opponent.',
    tag: 'Requiem',
  },
  {
    id: 'buffed_opponent',
    name: 'Buffed Opponent',
    desc: 'Take on a full Buffed opponent army with enhanced moves.',
    tag: 'Challenge',
  },
  {
    id: 'requiem_opponent',
    name: 'Requiem Opponent',
    desc: 'Test your skill against an all-Requiem AI boss army.',
    tag: 'Boss',
  },
  {
    id: 'nine_extra',
    name: '9 Extra Pieces',
    desc: 'Start with 9 extra pieces deployed on ranks 6–5.',
    tag: 'Handicap',
  },
  {
    id: 'requiem_chaos',
    name: 'Requiem Chaos',
    desc: 'Full Requiem vs Requiem mirror war with Return to Zero.',
    tag: 'Chaos',
  },
  {
    id: 'gojo_vs_sukuna',
    name: 'Gojo vs Sukuna Chess',
    desc: 'Gojo Satoru leads White against Ryomen Sukuna on Black.',
    tag: 'Anime',
  },
  {
    id: 'anime_squad',
    name: 'Full Anime Squad',
    desc: 'Gojo, Sukuna, Saitama, and DIO battle on both armies.',
    tag: 'Crossover',
  },
  {
    id: 'jotaro_vs_dio',
    name: 'Jotaro vs DIO',
    desc: 'Stardust showdown: Jotaro (Time Stop & Star Finger) vs DIO.',
    tag: 'Anime',
  },
  {
    id: 'king_crimson_lab',
    name: 'Diavolo Prototype',
    desc: 'Test Diavolo (Time Erase & Crimson Chop) vs DIO on a live board.',
    tag: 'Prototype',
  },
  {
    id: 'levy_gotham_lab',
    name: 'Levy Gotham vs Stockfish',
    desc: 'Start with Phase 1 Levy Gotham on e2—bait Stockfish into capturing him undefended.',
    tag: 'Trap',
  },
];

const EXTRA_POOL: PieceType[] = ['q', 'r', 'b', 'n', 'p'];

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const SidePanel: React.FC<SidePanelProps> = ({
  activeTab,
  onSelectTab,
  newGameSubTab,
  onSelectNewGameSubTab,
  historySubTab,
  onSelectHistorySubTab,
  settings,
  onUpdateSettings,
  onStartMode,
  state,
  history,
  pastMatches,
  onClearPastMatches,
  onOpenStatistics,
  onOpenBoardOptions,
  viewPly,
  onSelectViewPly,
  onFlipBoard,
  onUndo,
  onResign,
  onOpenReview,
  pieceSkin,
  editorBrush,
  onSelectEditorBrush,
  editorTurn,
  onChangeEditorTurn,
  presets,
  onClearBoard,
  onDefaultSetup,
  onMirrorArmy,
  onPlayCustomPosition,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
  onlineTabContent,
  playersTabContent,
  pendingFriendRequestCount = 0,
  liveChatContent,
  isOnlineMatch = false,
  onRequestOnlineRematch,
}) => {
  const [codexSection, setCodexSection] = useState<'all' | 'heroes' | 'tiers' | 'features'>('all');

  const tabs: Array<{ id: SideTabId; label: string; ariaLabel: string; icon: React.ReactNode }> = [
    {
      id: 'new_game',
      label: 'New Game',
      ariaLabel: 'New Chess Game',
      icon: <PlusSquare className="h-4 w-4" />,
    },
    {
      id: 'history',
      label: 'Matches',
      ariaLabel: 'Match History',
      icon: <History className="h-4 w-4" />,
    },
    {
      id: 'players',
      label: 'Players',
      ariaLabel: 'Chess Players',
      icon: <Users className="h-4 w-4" />,
    },
    {
      id: 'codex',
      label: 'Codex',
      ariaLabel: 'Codex & Features',
      icon: <BookOpen className="h-4 w-4" />,
    },
  ];

  const randomizeNineExtra = () => {
    const next: PieceType[] = Array.from({ length: 9 }, () => {
      const idx = Math.floor(Math.random() * EXTRA_POOL.length);
      return EXTRA_POOL[idx];
    });
    onUpdateSettings({
      nineExtra: { ...settings.nineExtra, pieceTypes: next },
    });
  };

  const cycleNineExtraSlot = (index: number) => {
    const copy = [...settings.nineExtra.pieceTypes];
    const currIdx = EXTRA_POOL.indexOf(copy[index]);
    copy[index] = EXTRA_POOL[(currIdx + 1) % EXTRA_POOL.length];
    onUpdateSettings({
      nineExtra: { ...settings.nineExtra, pieceTypes: copy },
    });
  };

  const moveRows = groupHistoryIntoMoveRows(history);
  const matchMoveCount = getMatchMoveCount(history);
  const currentPly = viewPly ?? (history.length > 0 ? history[history.length - 1].ply : 0);

  return (
    <aside className="flex h-full w-full flex-col overflow-hidden rounded-[6px] border border-white/8 bg-[#262421] shadow-xl lg:w-[376px] xl:w-[404px]">
      {/* Top 4-Tab Bar (Chess.com style: New Game | Match History | Chess Players | Codex) */}
      <div
        role="tablist"
        aria-label="Chess Requiem Panel Tabs"
        className="grid grid-cols-4 border-b border-white/8 bg-[#211f1c]"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-label={tab.ariaLabel}
              aria-selected={active}
              data-testid={`sidepanel-tab-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-bold whitespace-nowrap transition-colors ${
                active
                  ? 'border-b-2 border-[#81b64c] bg-[#262421] text-white'
                  : 'text-[#9e9b96] hover:bg-[#2a2724] hover:text-[#e7e5e2]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.id === 'players' && pendingFriendRequestCount > 0 && (
                <span
                  data-testid="players-tab-badge"
                  className="font-mono-tabular absolute top-1.5 right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-extrabold text-[#1a1816]"
                >
                  {pendingFriendRequestCount > 9 ? '9+' : pendingFriendRequestCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Tab Content */}
      <div className="flex-1 overflow-y-auto">
        {/* TAB 1: NEW CHESS GAME (Displays ONLY the mode selected from the left Play menu) */}
        {activeTab === 'new_game' && (
          <div className="flex h-full flex-col">
            <div
              data-testid="newgame-active-mode-header"
              className="flex items-center justify-between border-b border-white/10 bg-[#2b2926] px-4 py-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                {newGameSubTab === 'bot' && (
                  <>
                    <Bot className="h-3.5 w-3.5 text-sky-400" />
                    <span>Bot Play</span>
                  </>
                )}
                {newGameSubTab === 'online' && (
                  <>
                    <Globe className="h-3.5 w-3.5 text-[#81b64c]" />
                    <span>Online Play</span>
                  </>
                )}
                {newGameSubTab === 'editor' && (
                  <>
                    <LayoutGrid className="h-3.5 w-3.5 text-amber-400" />
                    <span>Custom</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {newGameSubTab === 'online' && onlineTabContent}

              {newGameSubTab === 'editor' && (
                <BoardEditor
                  brush={editorBrush}
                  onSelectBrush={onSelectEditorBrush}
                  editorTurn={editorTurn}
                  onChangeEditorTurn={onChangeEditorTurn}
                  playerColor={settings.playerColor}
                  onChangePlayerColor={(c) => onUpdateSettings({ playerColor: c })}
                  elo={settings.elo}
                  onChangeElo={(e) => onUpdateSettings({ elo: e })}
                  pieceSkin={pieceSkin}
                  presets={presets}
                  onClearBoard={onClearBoard}
                  onDefaultSetup={onDefaultSetup}
                  onMirrorArmy={onMirrorArmy}
                  onPlayPosition={onPlayCustomPosition}
                  onSavePreset={onSavePreset}
                  onLoadPreset={onLoadPreset}
                  onDeletePreset={onDeletePreset}
                />
              )}

              {newGameSubTab === 'bot' && (
                <div className="space-y-4 p-4">
                  {/* Primary Green Start Button (Chess.com style) */}
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => onStartMode(settings.mode)}
                    className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[6px] py-3 text-base font-extrabold"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    Start New Match
                  </button>

                  {/* Opponent Type & Side */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="grid grid-cols-2 gap-1 rounded-[5px] bg-[#211f1c] p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ vsHuman: false })}
                        className={`rounded-[4px] py-1.5 text-xs font-bold ${
                          !settings.vsHuman ? 'bg-[#3c3935] text-white' : 'text-[#9e9b96]'
                        }`}
                      >
                        vs Engine
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ vsHuman: true })}
                        className={`flex items-center justify-center gap-1 rounded-[4px] py-1.5 text-xs font-bold ${
                          settings.vsHuman ? 'bg-[#3c3935] text-white' : 'text-[#9e9b96]'
                        }`}
                      >
                        <Users className="h-3 w-3" />
                        2P
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1 rounded-[5px] bg-[#211f1c] p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ playerColor: 'w' })}
                        className={`rounded-[4px] py-1.5 text-xs font-bold ${
                          settings.playerColor === 'w'
                            ? 'bg-[#f1f1f1] text-[#211f1c]'
                            : 'text-[#9e9b96]'
                        }`}
                      >
                        White
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ playerColor: 'b' })}
                        className={`rounded-[4px] py-1.5 text-xs font-bold ${
                          settings.playerColor === 'b'
                            ? 'bg-[#46433e] text-white'
                            : 'text-[#9e9b96]'
                        }`}
                      >
                        Black
                      </button>
                    </div>
                  </div>

                  {/* Time Control Selector */}
                  <div>
                    <label
                      htmlFor="time-control-select"
                      className="mb-1 block text-xs font-semibold text-[#b8b5b0]"
                    >
                      Time Control
                    </label>
                    <select
                      id="time-control-select"
                      value={settings.timeControlSeconds}
                      onChange={(e) =>
                        onUpdateSettings({ timeControlSeconds: Number(e.target.value) })
                      }
                      className="w-full rounded-[5px] border border-white/10 bg-[#211f1c] px-3 py-2 text-xs font-bold text-white focus:border-[#81b64c] focus:outline-none"
                    >
                      {TIME_CONTROLS.map((tc) => (
                        <option key={tc.seconds} value={tc.seconds}>
                          {tc.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Stockfish 19 Opponent Elo Slider + Quick Presets */}
                  {!settings.vsHuman && (
                    <div className="space-y-2 rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#e7e5e2]">Opponent Elo</span>
                        <span className="font-mono-tabular text-sm font-extrabold text-[#81b64c]">
                          {`${settings.elo} Elo`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={400}
                        max={3200}
                        step={100}
                        value={settings.elo}
                        onChange={(e) => onUpdateSettings({ elo: Number(e.target.value) })}
                        aria-label="Stockfish 19 Opponent Elo"
                        className="h-1.5 w-full cursor-pointer accent-[#81b64c]"
                      />
                      <div className="grid grid-cols-4 gap-1">
                        {ELO_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => onUpdateSettings({ elo: preset })}
                            className={`font-mono-tabular rounded py-1 text-[11px] font-bold transition-colors ${
                              settings.elo === preset
                                ? 'bg-[#81b64c] text-white'
                                : 'bg-[#302e2b] text-[#b8b5b0] hover:bg-[#3c3935] hover:text-white'
                            }`}
                          >
                            {preset === 3200 ? '3200' : preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Game Modes One-Click Launcher */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#e7e5e2]">Game Modes</h3>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ flipSides: !settings.flipSides })}
                        className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                          settings.flipSides
                            ? 'bg-[#81b64c]/25 text-[#a7df6e]'
                            : 'bg-[#211f1c] text-[#9e9b96] hover:text-white'
                        }`}
                      >
                        <RefreshCw className="h-3 w-3" />
                        {settings.flipSides ? 'Sides Swapped' : 'Swap Armies'}
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {MODE_CARDS.map((m) => {
                        const active = settings.mode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onStartMode(m.id)}
                            className={`w-full rounded-[6px] border px-3 py-2 text-left transition-colors ${
                              active
                                ? 'border-[#81b64c] bg-[#34312d]'
                                : 'border-white/8 bg-[#211f1c] hover:bg-[#2d2a26]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">{m.name}</span>
                              <span className="text-[11px] font-semibold text-[#81b64c]">
                                {m.tag}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] leading-snug text-[#9e9b96]">
                              {m.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 9 Extra Pieces Customization Panel */}
                  {settings.mode === 'nine_extra' && (
                    <div className="space-y-2 rounded-[6px] border border-white/10 bg-[#211f1c] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">9 Extra Pieces Setup</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={randomizeNineExtra}
                            className="flex items-center gap-1 rounded bg-[#383531] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#494540]"
                          >
                            <Shuffle className="h-3 w-3" />
                            Random
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                nineExtra: {
                                  ...settings.nineExtra,
                                  pieceTypes: [...DEFAULT_NINE_EXTRA],
                                },
                              })
                            }
                            className="rounded bg-[#383531] px-2 py-1 text-[11px] font-semibold text-[#b8b5b0] hover:text-white"
                          >
                            Default
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#9e9b96]">
                        <span>Extra army given to:</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              nineExtra: {
                                ...settings.nineExtra,
                                recipient: settings.nineExtra.recipient === 'b' ? 'w' : 'b',
                              },
                            })
                          }
                          className="rounded bg-[#383531] px-2 py-0.5 font-bold text-white hover:bg-[#4b4742]"
                        >
                          {settings.nineExtra.recipient === 'b'
                            ? 'Black (Opponent)'
                            : 'White (Player)'}
                        </button>
                      </div>
                      <div className="grid grid-cols-9 gap-1">
                        {settings.nineExtra.pieceTypes.map((pt, i) => (
                          <button
                            key={i}
                            type="button"
                            title="Click to cycle piece type"
                            onClick={() => cycleNineExtraSlot(i)}
                            className="flex aspect-square items-center justify-center rounded bg-[#302e2b] p-0.5 hover:bg-[#44403b]"
                          >
                            <ChessPieceSvg
                              piece={{
                                type: pt,
                                color: settings.nineExtra.recipient,
                                tier: 'standard',
                              }}
                              skin={pieceSkin}
                            />
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartMode('nine_extra')}
                        className="btn-chess-green w-full rounded-[5px] py-1.5 text-xs font-bold"
                      >
                        Apply &amp; Restart 9 Extra Pieces
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MATCH HISTORY (Current Match Moves | Past Matches Archive) */}
        {activeTab === 'history' && (
          <div className="flex h-full flex-col">
            <div className="grid grid-cols-2 border-b border-white/10 bg-[#2b2926]">
              <button
                type="button"
                data-testid="history-subtab-live"
                onClick={() => onSelectHistorySubTab('live')}
                className={`py-2.5 text-xs font-bold transition-colors ${
                  historySubTab === 'live'
                    ? 'border-b-2 border-white text-white'
                    : 'text-[#9e9b96] hover:text-[#e7e5e2]'
                }`}
              >
                Current Match ({matchMoveCount})
              </button>
              <button
                type="button"
                data-testid="history-subtab-past"
                onClick={() => onSelectHistorySubTab('past')}
                className={`py-2.5 text-xs font-bold transition-colors ${
                  historySubTab === 'past'
                    ? 'border-b-2 border-white text-white'
                    : 'text-[#9e9b96] hover:text-[#e7e5e2]'
                }`}
              >
                Past Matches ({pastMatches.length})
              </button>
            </div>

            {historySubTab === 'live' ? (
              <div className="flex flex-1 flex-col overflow-hidden">
                {/* Match status summary */}
                <div className="flex items-center justify-between border-b border-white/8 bg-[#211f1c] px-4 py-2.5 text-xs">
                  <span className="font-bold text-[#e7e5e2]">
                    {state.status === 'playing'
                      ? `${state.turn === 'w' ? 'White' : 'Black'} to move`
                      : state.status === 'levy_annihilation'
                      ? 'LEVY WON! (Annihilation)'
                      : state.winner === 'draw'
                      ? 'Match Drawn'
                      : `${state.winner === 'w' ? 'White' : 'Black'} Wins (${state.status.replace('_', ' ')})`}
                  </span>
                  <span
                    data-testid="sidepanel-move-count"
                    className="font-mono-tabular text-[#9e9b96]"
                  >
                    {matchMoveCount} {matchMoveCount === 1 ? 'move' : 'moves'}
                  </span>
                </div>

                {/* Game Review Banner Button */}
                {(state.status !== 'playing' || history.length >= 2) && (
                  <div className="border-b border-white/8 p-3">
                    <button
                      type="button"
                      onClick={onOpenReview}
                      className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[6px] py-2.5 text-sm font-extrabold"
                    >
                      <BarChart3 className="h-4 w-4" />
                      Game Review (Stockfish 19)
                    </button>
                  </div>
                )}

                {/* Two-column Chess.com Move List */}
                <div data-testid="move-list" className="flex-1 overflow-y-auto px-2 py-2">
                  {moveRows.length === 0 ? (
                    <div className="py-10 text-center text-xs text-[#8b8884]">
                      No moves played yet. Make a move on the board to begin.
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {moveRows.map((row) => (
                        <div
                          key={`${row.moveNum}-${row.white?.ply ?? 'x'}-${row.black?.ply ?? 'x'}`}
                          className="grid grid-cols-[36px_1fr_1fr] items-center rounded px-1.5 py-0.5 text-xs odd:bg-[#2a2724]/50"
                        >
                          <span className="font-mono-tabular text-[#8b8884]">{row.moveNum}.</span>
                          {row.white ? (
                            <button
                              type="button"
                              onClick={() =>
                                onSelectViewPly(
                                  row.white!.ply === history[history.length - 1].ply
                                    ? null
                                    : row.white!.ply
                                )
                              }
                              className={`font-mono-tabular rounded px-2 py-1 text-left font-semibold transition-colors ${
                                currentPly === row.white.ply
                                  ? 'bg-[#81b64c]/30 text-white'
                                  : 'text-[#e7e5e2] hover:bg-[#383531]'
                              }`}
                            >
                              {row.white.san}
                            </button>
                          ) : (
                            <span className="font-mono-tabular px-2 py-1 text-[#6b6864]">…</span>
                          )}
                          {row.black ? (
                            <button
                              type="button"
                              onClick={() =>
                                onSelectViewPly(
                                  row.black!.ply === history[history.length - 1].ply
                                    ? null
                                    : row.black!.ply
                                )
                              }
                              className={`font-mono-tabular rounded px-2 py-1 text-left font-semibold transition-colors ${
                                currentPly === row.black.ply
                                  ? 'bg-[#81b64c]/30 text-white'
                                  : 'text-[#e7e5e2] hover:bg-[#383531]'
                              }`}
                            >
                              {row.black.san}
                            </button>
                          ) : (
                            <span />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live Online Match / Custom Room Chat Bar */}
                {liveChatContent && (
                  <div className="border-t border-white/8 bg-[#1a1816] p-2.5">
                    {liveChatContent}
                  </div>
                )}

                {/* Playback & Match Controls Footer */}
                <div className="space-y-2 border-t border-white/8 bg-[#211f1c] p-3">
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      aria-label="First move"
                      disabled={history.length === 0}
                      onClick={() => onSelectViewPly(0)}
                      className="flex items-center justify-center rounded bg-[#302e2b] py-1.5 text-[#d6d3cd] hover:bg-[#3c3935] disabled:opacity-40"
                    >
                      <ChevronsLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Previous move"
                      disabled={currentPly <= 0}
                      onClick={() => onSelectViewPly(Math.max(0, currentPly - 1))}
                      className="flex items-center justify-center rounded bg-[#302e2b] py-1.5 text-[#d6d3cd] hover:bg-[#3c3935] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next move"
                      disabled={history.length === 0 || currentPly >= history.length}
                      onClick={() => {
                        const next = currentPly + 1;
                        onSelectViewPly(next >= history.length ? null : next);
                      }}
                      className="flex items-center justify-center rounded bg-[#302e2b] py-1.5 text-[#d6d3cd] hover:bg-[#3c3935] disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Latest move"
                      disabled={viewPly === null}
                      onClick={() => onSelectViewPly(null)}
                      className="flex items-center justify-center rounded bg-[#302e2b] py-1.5 text-[#d6d3cd] hover:bg-[#3c3935] disabled:opacity-40"
                    >
                      <ChevronsRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onUndo}
                      disabled={isOnlineMatch || history.length === 0}
                      className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[5px] py-2 text-xs font-bold disabled:opacity-40"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      Takeback
                    </button>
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
                      onClick={onResign}
                      disabled={state.status !== 'playing'}
                      className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[5px] py-2 text-xs font-bold text-red-300 disabled:opacity-40"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Resign
                    </button>
                    <button
                      type="button"
                      disabled={isOnlineMatch && state.status === 'playing'}
                      onClick={() => {
                        if (isOnlineMatch) {
                          onRequestOnlineRematch?.();
                        } else {
                          onStartMode(settings.mode);
                        }
                      }}
                      className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[5px] py-2 text-xs font-bold disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Rematch
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/8 bg-[#211f1c] px-3 py-2 text-xs">
                  <button
                    type="button"
                    onClick={onOpenStatistics}
                    className="flex items-center gap-1.5 font-bold text-[#81b64c] hover:underline"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    Open Statistics
                  </button>
                  {pastMatches.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearPastMatches}
                      className="flex items-center gap-1 text-[11px] font-semibold text-[#8b8884] hover:text-red-300"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto">
                  {pastMatches.length === 0 ? (
                    <div className="px-5 py-10 text-center text-xs text-[#9e9b96]">
                      <p className="font-semibold text-[#d6d3cd]">No completed matches saved yet.</p>
                      <p className="mt-1">
                        Finished Bot, 2P, and Online games are logged automatically here.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-white/6">
                      {pastMatches.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-[#2d2a26]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`font-mono-tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] text-xs font-extrabold ${
                                m.result === 'win'
                                  ? 'bg-[#81b64c] text-white'
                                  : m.result === 'loss'
                                  ? 'bg-red-500/80 text-white'
                                  : 'bg-[#46433e] text-[#e7e5e2]'
                              }`}
                              title={m.result.toUpperCase()}
                            >
                              {m.result === 'win' ? 'W' : m.result === 'loss' ? 'L' : 'D'}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-white">
                                vs {m.opponentName}
                                {m.opponentElo ? (
                                  <span className="font-mono-tabular ml-1 text-[11px] font-normal text-[#9e9b96]">
                                    ({m.opponentElo})
                                  </span>
                                ) : null}
                              </div>
                              <div className="truncate text-[11px] text-[#9e9b96]">
                                {m.modeLabel} · {m.outcome.replace('_', ' ')} · {m.movesCount} moves
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right text-[10px] text-[#8b8884]">
                            <div>{formatRelativeTime(m.playedAt)}</div>
                            <div className="capitalize">
                              {m.playerColor === 'w' ? 'White' : 'Black'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CHESS PLAYERS (Friends & All Players Directory) */}
        {activeTab === 'players' && playersTabContent}

        {/* TAB 4: CODEX WITH ALL FEATURES */}
        {activeTab === 'codex' && (
          <div className="space-y-4 p-4 text-xs">
            {/* Codex Filter Bar */}
            <div className="grid grid-cols-4 gap-1 rounded-[5px] bg-[#211f1c] p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'features', label: 'Features' },
                  { id: 'heroes', label: 'Heroes' },
                  { id: 'tiers', label: 'Tiers' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCodexSection(item.id)}
                  className={`rounded-[4px] py-1.5 text-[11px] font-bold transition-colors ${
                    codexSection === item.id
                      ? 'bg-[#3c3935] text-white'
                      : 'text-[#9e9b96] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* All Game Features & Quick Launch Directory */}
            {(codexSection === 'all' || codexSection === 'features') && (
              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#81b64c]">Chess Requiem Features</h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab('new_game');
                      onSelectNewGameSubTab('online');
                    }}
                    className="rounded-[6px] border border-white/8 bg-[#211f1c] p-2.5 text-left transition-colors hover:border-[#81b64c]/60 hover:bg-[#2c2926]"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <Globe className="h-3.5 w-3.5 text-[#81b64c]" />
                      Online Play
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#9e9b96]">
                      4 modes, Quick Match &amp; 6-char friend room invites.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab('new_game');
                      onSelectNewGameSubTab('editor');
                    }}
                    className="rounded-[6px] border border-white/8 bg-[#211f1c] p-2.5 text-left transition-colors hover:border-[#81b64c]/60 hover:bg-[#2c2926]"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <LayoutGrid className="h-3.5 w-3.5 text-amber-400" />
                      Board Designer
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#9e9b96]">
                      Build custom setups with auto-saved drafts &amp; presets.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenBoardOptions}
                    className="rounded-[6px] border border-white/8 bg-[#211f1c] p-2.5 text-left transition-colors hover:border-[#81b64c]/60 hover:bg-[#2c2926]"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <Palette className="h-3.5 w-3.5 text-sky-400" />
                      Skins &amp; Options
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#9e9b96]">
                      Swap board themes &amp; piece sets live via the gear icon.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenStatistics}
                    className="rounded-[6px] border border-white/8 bg-[#211f1c] p-2.5 text-left transition-colors hover:border-[#81b64c]/60 hover:bg-[#2c2926]"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <BarChart3 className="h-3.5 w-3.5 text-purple-300" />
                      Stats &amp; Coach
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#9e9b96]">
                      Track W/L streaks &amp; Stockfish 19 Game Review coach.
                    </p>
                  </button>
                </div>
              </section>
            )}

            {/* Anime Crossover Heroes */}
            {(codexSection === 'all' || codexSection === 'heroes') && (
              <section className="space-y-2.5">
                <h3 className="text-sm font-extrabold text-amber-400">Anime Crossover Heroes</h3>
                {(
                  [
                    'gojo',
                    'sukuna',
                    'saitama',
                    'dio',
                    'jotaro',
                    'king_crimson',
                    'levy_gotham',
                  ] as AnimeHeroId[]
                ).map((heroId) => {
                  const meta = ANIME_HERO_META[heroId];
                  const skillIds =
                    heroId === 'gojo'
                      ? (['hollow_purple', 'unlimited_void'] as const)
                      : heroId === 'sukuna'
                      ? (['cleave', 'malevolent_shrine'] as const)
                      : heroId === 'saitama'
                      ? (['serious_punch', 'serious_table_flip'] as const)
                      : heroId === 'jotaro'
                      ? (['za_warudo', 'star_finger'] as const)
                      : heroId === 'king_crimson'
                      ? (['time_erase', 'crimson_chop'] as const)
                      : heroId === 'levy_gotham'
                      ? (['laser_eye', 'annihilation'] as const)
                      : (['za_warudo', 'road_roller'] as const);

                  return (
                    <div
                      key={heroId}
                      className="space-y-2 rounded-[6px] border border-white/8 bg-[#211f1c] p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="h-11 w-11 shrink-0">
                          <ChessPieceSvg
                            piece={{
                              type: heroId === 'levy_gotham' ? 'p' : 'q',
                              color: 'w',
                              tier: 'anime',
                              heroId,
                            }}
                            skin={pieceSkin}
                          />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-white">{meta.name}</div>
                          <div className="text-[11px] text-[#9e9b96]">{meta.movementSummary}</div>
                        </div>
                      </div>
                      <div className="text-[11px] leading-relaxed text-[#d6d3cd]">
                        <span className="font-bold text-sky-300">
                          Passive · {meta.passiveName}:{' '}
                        </span>
                        {meta.passiveDesc}
                      </div>
                      <div className="space-y-1 border-t border-white/6 pt-1.5">
                        {skillIds.map((sid) => {
                          const sk = SKILL_DEFINITIONS[sid];
                          return (
                            <div key={sid} className="text-[11px] leading-relaxed text-[#b8b5b0]">
                              <span className="font-bold text-white">{sk.name}</span>{' '}
                              <span className="font-mono-tabular text-[10px] text-amber-300">
                                ({sk.cooldown === 0 && !sk.oncePerGame ? 'No CD' : `CD ${sk.cooldown}`}
                                {sk.oncePerGame ? ', 1/Match' : ''})
                              </span>
                              {sk.description.trim().length > 0 ? `: ${sk.description}` : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Requiem & Buffed Tiers */}
            {(codexSection === 'all' || codexSection === 'tiers') && (
              <>
                <section className="space-y-1.5">
                  <h3 className="text-sm font-extrabold text-purple-300">Requiem Tier (✦)</h3>
                  <div className="space-y-1.5 rounded-[6px] border border-white/8 bg-[#211f1c] p-3 text-[11px] leading-relaxed text-[#d6d3cd]">
                    <p>
                      <strong className="text-white">Requiem Pawn:</strong> Moves 1–2 forward or 1
                      diagonally forward without capturing; promotes into a Requiem piece.
                    </p>
                    <p>
                      <strong className="text-white">Requiem Knight:</strong> Dimensional Shockwave
                      on capture pushes adjacent enemies outward and destroys adjacent pawns.
                    </p>
                    <p>
                      <strong className="text-white">Requiem Bishop:</strong> Phase-Through slides
                      through up to 1 blocking piece (friendly or enemy).
                    </p>
                    <p>
                      <strong className="text-white">Requiem Rook:</strong> Siege Line captures
                      through 1 blocking pawn and can step 1 square diagonally.
                    </p>
                    <p>
                      <strong className="text-white">Requiem Queen:</strong> Queen + Knight
                      movement permanently; Warp Strike swaps with any friendly non-King (CD 4).
                    </p>
                    <p>
                      <strong className="text-white">Requiem King:</strong> Return to Zero
                      (1/Match) rewinds the last full turn with golden VFX.
                    </p>
                  </div>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-sm font-extrabold text-sky-300">Buffed Tier (▲)</h3>
                  <div className="space-y-1.5 rounded-[6px] border border-white/8 bg-[#211f1c] p-3 text-[11px] leading-relaxed text-[#d6d3cd]">
                    <p>
                      <strong className="text-white">Buffed Pawn:</strong> Can double-step from any
                      rank and promotes 1 rank earlier (rank 7/2).
                    </p>
                    <p>
                      <strong className="text-white">Buffed Knight:</strong> Can also step 1 square
                      orthogonally (non-capturing).
                    </p>
                    <p>
                      <strong className="text-white">Buffed Bishop:</strong> Can leap over 1
                      friendly piece along a diagonal.
                    </p>
                    <p>
                      <strong className="text-white">Buffed Rook:</strong> Shield Bash pushes an
                      adjacent enemy non-King 1 square backward if empty.
                    </p>
                    <p>
                      <strong className="text-white">Buffed Queen:</strong> Gains a Knight hop once
                      every 3 turns.
                    </p>
                    <p>
                      <strong className="text-white">Buffed King:</strong> Orthogonal 2-square dash
                      once every 4 turns.
                    </p>
                  </div>
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
