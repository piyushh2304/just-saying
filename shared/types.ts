// Shared types for Just Saying! (used by client and later the Socket.IO server)

export type ThemeMode = 'light' | 'dark';

export type SpiceLevel = 'mild' | 'spicy' | 'savage';

export type GamePhase =
  | 'LOBBY'
  | 'PICKING_PROMPT'
  | 'DRAWING'
  | 'ROUND_END'
  | 'BURN_VOTE'
  | 'GAME_OVER';

export interface AvatarConfig {
  color: string;
  shape: 'square' | 'circle' | 'blob';
  eyes: 'dots' | 'glasses' | 'wide';
  mouth: 'smile' | 'smirk' | 'shock';
  accessory: 'none' | 'crown' | 'cap' | 'sweat';
}

export interface Player {
  id: string;
  name: string;
  avatar: AvatarConfig;
  score: number;
  streak: number;
  isHost: boolean;
  isReady: boolean;
  hasGuessed: boolean;
}

export interface RoomSettings {
  rounds: number;
  drawTimeSec: 60 | 80 | 100;
  spiceLevel: SpiceLevel;
  includeCustomRoasts: boolean;
}

export interface CustomRoastPrompt {
  id: string;
  text: string;
  targetPlayerId?: string;
}

// Drawing engine vector types (normalized 0..1 coordinates for screen-independent sync & replays)
export type DrawTool = 'pen' | 'eraser';

/** Normalized point `[x, y, pressure]` where x & y are in 0..1 range of canvas width/height. */
export type NormalizedPoint = [number, number, number];

export interface Stroke {
  id: string;
  tool: DrawTool;
  color: string;
  /** Brush diameter in reference canvas units (scaled relative to canvas width). */
  size: number;
  points: NormalizedPoint[];
}

export type ReactionEmoji = '🔥' | '💀' | '😭' | '🧊' | '🧢' | '📸';

export interface RoastPromptOption {
  id: string;
  text: string;
  spice: SpiceLevel;
  bonus: number;
  category?: string;
  isCustomRoast?: boolean;
  targetPlayerId?: string;
}

export interface ChatMessage {
  id: string;
  type: 'guess' | 'close' | 'correct' | 'system';
  playerId?: string;
  playerName?: string;
  text: string;
  points?: number;
}

export type BurnVoteCategory = 'coldest' | 'picasso' | 'accurate';

export type BurnVotes = Record<BurnVoteCategory, number>;

export interface RoundScoreEntry {
  playerId: string;
  playerName: string;
  delta: number;
  isDrawer: boolean;
  isFirstGuess: boolean;
}

export interface RoundRevealData {
  prompt: string;
  targetPlayerId: string;
  targetName: string;
  drawerId: string;
  drawerName: string;
  scores: RoundScoreEntry[];
  votes: BurnVotes;
  nextDrawerName: string | null;
}

export interface GalleryEntry {
  id: string;
  prompt: string;
  targetName: string;
  drawerName: string;
  strokes: Stroke[];
  votes: BurnVotes;
  burnMeter: number;
}

export interface PublicRoomSnapshot {
  roomCode: string;
  phase: GamePhase;
  currentRound: number;
  settings: RoomSettings;
  players: Player[];
  drawerId: string;
  targetPlayerId: string;
  /** Only populated for the current drawer during PICKING_PROMPT. */
  promptChoices?: RoastPromptOption[];
  /** Only populated for the current drawer during DRAWING. */
  drawerPrompt?: string;
  maskedHint: string;
  timeLeft: number;
  totalTime: number;
  burnMeter: number;
  customRoastCount: number;
  reveal: RoundRevealData | null;
  gallery: GalleryEntry[];
}
