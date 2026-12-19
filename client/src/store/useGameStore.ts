import { create } from 'zustand';
import type {
  AvatarConfig,
  BurnVoteCategory,
  ChatMessage,
  CustomRoastPrompt,
  GalleryEntry,
  GamePhase,
  Player,
  PublicRoomSnapshot,
  ReactionEmoji,
  RoastPromptOption,
  RoomSettings,
  RoundRevealData,
  RoundScoreEntry,
  SpiceLevel,
  Stroke,
} from '@shared/types';
import {
  DEFAULT_AVATAR,
  MOCK_FRIENDS,
  SEEDED_CUSTOM_ROASTS,
  generateRoomCode,
  randomAvatar,
} from '../data/mockLobby';
import {
  calculateGuessPoints,
  isCloseGuess,
  isExactGuess,
  pickNextRevealIndex,
} from '../utils/gameHelpers';
import { ensureSocketConnected, socket } from '../lib/socket';
import { useCanvasStore } from './useCanvasStore';

export type AppView = 'home' | 'lobby' | 'game' | 'canvas-preview';

export interface FloatingReaction {
  id: string;
  emoji: ReactionEmoji;
  xOffset: number;
}

export interface FloatingRoast {
  id: string;
  text: string;
  xPercent: number;
}

const SESSION_KEY = 'just-saying-session';
const TOKEN_KEY = 'just-saying-tab-token';

interface StoredSession {
  roomCode: string;
  nickname: string;
  avatar: AvatarConfig;
  isMultiplayer: boolean;
}

function getTabToken(): string {
  let token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) {
    token = `tok-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(TOKEN_KEY, token);
  }
  return token;
}

function saveSession(session: StoredSession | null) {
  if (!session) {
    sessionStorage.removeItem(SESSION_KEY);
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
    return;
  }

  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  const url = new URL(window.location.href);
  url.searchParams.set('room', session.roomCode);
  window.history.replaceState({}, '', url.toString());
}

function loadSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

interface GameState {
  view: AppView;
  isMultiplayer: boolean;
  socketConnected: boolean;
  socketError: string | null;

  roomCode: string;
  myPlayerId: string;
  nickname: string;
  myAvatar: AvatarConfig;
  players: Player[];
  settings: RoomSettings;
  customRoasts: CustomRoastPrompt[];
  customRoastCount: number;

  phase: GamePhase;
  currentRound: number;
  turnIndex: number;
  drawerId: string;
  targetPlayerId: string;
  promptChoices: RoastPromptOption[];
  activePrompt: string;
  maskedHint: string;
  activeSpice: SpiceLevel;
  timeLeft: number;
  totalTime: number;
  revealedIndices: number[];
  burnMeter: number;
  reactions: FloatingReaction[];
  floatingRoasts: FloatingRoast[];
  chatMessages: ChatMessage[];
  reveal: RoundRevealData | null;
  myBurnVote: BurnVoteCategory | null;
  gallery: GalleryEntry[];

  setMultiplayer: (enabled: boolean) => void;
  clearSocketError: () => void;
  initSocketListeners: () => void;
  restoreSession: () => void;

  setNickname: (name: string) => void;
  setMyAvatar: (avatar: AvatarConfig) => void;
  randomizeMyAvatar: () => void;

  createRoom: () => void;
  joinRoom: (code: string) => void;
  leaveRoom: () => void;

  toggleMyReady: () => void;
  updateSettings: (partial: Partial<RoomSettings>) => void;
  addCustomRoast: (text: string, targetPlayerId?: string) => void;

  startGame: () => void;
  selectPrompt: (promptText: string, spice: SpiceLevel, targetPlayerId: string) => void;
  tickTimer: () => void;
  sendReaction: (emoji: ReactionEmoji) => void;
  sendAnonymousRoast: (text: string) => void;
  submitGuess: (text: string) => 'correct' | 'close' | 'guess';
  simulateFriendGuess: () => void;
  endTurnEarly: () => void;
  toggleLocalRole: () => void;
  castBurnVote: (category: BurnVoteCategory) => void;
  advanceAfterReveal: () => void;
  playAgain: () => void;

  openCanvasPreview: () => void;
  backToHome: () => void;
}

const DEFAULT_SETTINGS: RoomSettings = {
  rounds: 3,
  drawTimeSec: 80,
  spiceLevel: 'spicy',
  includeCustomRoasts: true,
};

function buildMyPlayer(name: string, avatar: AvatarConfig, isHost: boolean, isReady = true): Player {
  return {
    id: 'me',
    name: name.trim() || 'Maya',
    avatar,
    score: 0,
    streak: 0,
    isHost,
    isReady,
    hasGuessed: false,
  };
}

function makeMsgId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

let listenersBound = false;

export const useGameStore = create<GameState>((set, get) => {
  const pushReactionBurst = (emoji: ReactionEmoji, nextBurn?: number) => {
    const id = makeMsgId();
    const xOffset = Math.floor(Math.random() * 52) - 26;
    set((state) => ({
      burnMeter: nextBurn ?? Math.min(100, state.burnMeter + 8),
      reactions: [...state.reactions.slice(-14), { id, emoji, xOffset }],
    }));
    setTimeout(() => {
      set((state) => ({
        reactions: state.reactions.filter((r) => r.id !== id),
      }));
    }, 1450);
  };

  const pushFloatingRoast = (text: string, nextBurn?: number, id = makeMsgId()) => {
    const xPercent = 12 + Math.floor(Math.random() * 64);
    set((state) => ({
      burnMeter: nextBurn ?? Math.min(100, state.burnMeter + 10),
      floatingRoasts: [...state.floatingRoasts.slice(-10), { id, text, xPercent }],
    }));
    setTimeout(() => {
      set((state) => ({
        floatingRoasts: state.floatingRoasts.filter((r) => r.id !== id),
      }));
    }, 3400);
  };

  const enterLocalReveal = () => {
    const { players, drawerId, targetPlayerId, activePrompt, currentRound, settings, turnIndex } =
      get();
    const drawerName = players.find((p) => p.id === drawerId)?.name ?? 'Artist';
    const targetName = players.find((p) => p.id === targetPlayerId)?.name ?? 'Friend';

    const nextTurn = turnIndex + 1;
    const nextDrawerName =
      nextTurn < players.length
        ? players[nextTurn].name
        : currentRound < settings.rounds
          ? players[0]?.name ?? null
          : null;

    const scores: RoundScoreEntry[] = players
      .map((p) => ({
        playerId: p.id,
        playerName: p.name,
        delta: p.hasGuessed ? 260 : p.id === drawerId ? 150 : 0,
        isDrawer: p.id === drawerId,
        isFirstGuess: false,
      }))
      .sort((a, b) => b.delta - a.delta);

    const firstGuesser = scores.find((s) => !s.isDrawer && s.delta > 0);
    if (firstGuesser) firstGuesser.isFirstGuess = true;

    set({
      phase: 'BURN_VOTE',
      timeLeft: 6,
      totalTime: 6,
      myBurnVote: null,
      reveal: {
        prompt: activePrompt,
        targetPlayerId,
        targetName,
        drawerId,
        drawerName,
        scores,
        votes: { coldest: 0, picasso: 0, accurate: 0 },
        nextDrawerName,
      },
    });
  };

  return {
    view: 'home',
    isMultiplayer: true,
    socketConnected: false,
    socketError: null,

    roomCode: 'BURN-42',
    myPlayerId: 'me',
    nickname: 'Maya',
    myAvatar: DEFAULT_AVATAR,
    players: [buildMyPlayer('Maya', DEFAULT_AVATAR, true), ...MOCK_FRIENDS],
    settings: DEFAULT_SETTINGS,
    customRoasts: SEEDED_CUSTOM_ROASTS,
    customRoastCount: SEEDED_CUSTOM_ROASTS.length,

    phase: 'LOBBY',
    currentRound: 1,
    turnIndex: 0,
    drawerId: 'me',
    targetPlayerId: MOCK_FRIENDS[0].id,
    promptChoices: [],
    activePrompt: '',
    maskedHint: '',
    activeSpice: 'spicy',
    timeLeft: 15,
    totalTime: 80,
    revealedIndices: [],
    burnMeter: 18,
    reactions: [],
    floatingRoasts: [],
    chatMessages: [],
    reveal: null,
    myBurnVote: null,
    gallery: [],

    setMultiplayer: (isMultiplayer) => set({ isMultiplayer, socketError: null }),
    clearSocketError: () => set({ socketError: null }),

    initSocketListeners: () => {
      if (listenersBound) return;
      listenersBound = true;

      socket.on('connect', () => {
        set({ socketConnected: true, socketError: null });
        // Auto-rejoin room after server restart or brief drop so real-time sync resumes seamlessly
        const state = get();
        if (state.isMultiplayer && state.view !== 'home' && state.roomCode) {
          socket.emit('room:join', {
            code: state.roomCode,
            name: state.nickname.trim() || 'Maya',
            avatar: state.myAvatar,
            playerToken: getTabToken(),
          });
        }
      });

      socket.on('disconnect', () => {
        set({ socketConnected: false });
      });

      socket.on('room:state', (snap: PublicRoomSnapshot) => {
        const nextView: AppView = snap.phase === 'LOBBY' ? 'lobby' : 'game';
        const state = get();
        saveSession({
          roomCode: snap.roomCode,
          nickname: state.nickname,
          avatar: state.myAvatar,
          isMultiplayer: true,
        });

        set((prev) => ({
          view: nextView,
          socketError: null,
          myPlayerId: socket.id ?? prev.myPlayerId,
          roomCode: snap.roomCode,
          phase: snap.phase,
          currentRound: snap.currentRound,
          settings: snap.settings,
          players: snap.players,
          drawerId: snap.drawerId,
          targetPlayerId: snap.targetPlayerId,
          promptChoices: snap.promptChoices ?? [],
          activePrompt: snap.drawerPrompt ?? snap.reveal?.prompt ?? '',
          maskedHint: snap.maskedHint,
          timeLeft: snap.timeLeft,
          totalTime: snap.totalTime,
          burnMeter: snap.burnMeter,
          customRoastCount: snap.customRoastCount,
          reveal: snap.reveal,
          gallery: snap.gallery ?? prev.gallery,
          myBurnVote: snap.phase === 'BURN_VOTE' ? prev.myBurnVote : null,
        }));
      });

      socket.on('canvas:sync', (strokes: Stroke[]) => {
        useCanvasStore.getState().syncStrokes(strokes);
      });

      socket.on('canvas:stroke_preview', (stroke: Stroke) => {
        useCanvasStore.getState().setRemotePreview(stroke);
      });

      socket.on('canvas:stroke_commit', (stroke: Stroke) => {
        useCanvasStore.getState().commitRemoteStroke(stroke);
      });

      socket.on('canvas:action', (action: 'undo' | 'clear') => {
        useCanvasStore.getState().applyRemoteAction(action);
      });

      socket.on('chat:event', (msg: ChatMessage) => {
        set((state) => ({
          chatMessages: [...state.chatMessages.slice(-80), msg],
        }));
      });

      socket.on('reaction:burst', (payload: { emoji: ReactionEmoji; burnMeter: number }) => {
        pushReactionBurst(payload.emoji, payload.burnMeter);
      });

      socket.on('roast:burst', (payload: { id: string; text: string; burnMeter: number }) => {
        pushFloatingRoast(payload.text, payload.burnMeter, payload.id);
      });

      socket.on('room:error', (message: string) => {
        set({ socketError: message });
      });

      socket.on('connect_error', () => {
        set({
          socketConnected: false,
          socketError: 'Reconnecting to server (port 3001)...',
        });
      });
    },

    restoreSession: () => {
      const saved = loadSession();
      const urlRoom = new URLSearchParams(window.location.search).get('room')?.trim().toUpperCase();

      if (saved) {
        set({
          nickname: saved.nickname,
          myAvatar: saved.avatar,
          isMultiplayer: saved.isMultiplayer,
          roomCode: saved.roomCode,
        });
        if (saved.isMultiplayer) {
          get().initSocketListeners();
          ensureSocketConnected().emit('room:join', {
            code: saved.roomCode,
            name: saved.nickname,
            avatar: saved.avatar,
            playerToken: getTabToken(),
          });
        } else {
          get().joinRoom(saved.roomCode);
        }
        return;
      }

      if (urlRoom) {
        get().joinRoom(urlRoom);
      }
    },

    setNickname: (nickname) =>
      set((state) => ({
        nickname,
        players: state.players.map((p) =>
          p.id === state.myPlayerId ? { ...p, name: nickname.trim() || 'Player' } : p
        ),
      })),

    setMyAvatar: (myAvatar) => {
      set((state) => ({
        myAvatar,
        players: state.players.map((p) =>
          p.id === state.myPlayerId ? { ...p, avatar: myAvatar } : p
        ),
      }));
      if (get().isMultiplayer && socket.connected) {
        socket.emit('player:avatar', myAvatar);
      }
    },

    randomizeMyAvatar: () => {
      const next = randomAvatar(get().myAvatar);
      get().setMyAvatar(next);
    },

    createRoom: () => {
      const { isMultiplayer, nickname, myAvatar, initSocketListeners } = get();
      if (isMultiplayer) {
        initSocketListeners();
        set({ socketError: null, chatMessages: [] });
        ensureSocketConnected().emit('room:create', {
          name: nickname.trim() || 'Maya',
          avatar: myAvatar,
          playerToken: getTabToken(),
        });
        return;
      }

      const code = generateRoomCode();
      saveSession({ roomCode: code, nickname, avatar: myAvatar, isMultiplayer: false });
      set({
        view: 'lobby',
        phase: 'LOBBY',
        myPlayerId: 'me',
        roomCode: code,
        players: [buildMyPlayer(nickname, myAvatar, true), ...MOCK_FRIENDS],
        customRoasts: [...SEEDED_CUSTOM_ROASTS],
        customRoastCount: SEEDED_CUSTOM_ROASTS.length,
      });
    },

    joinRoom: (rawCode) => {
      const cleaned = rawCode.trim().toUpperCase() || 'BURN-42';
      const { isMultiplayer, nickname, myAvatar, initSocketListeners } = get();

      if (isMultiplayer) {
        initSocketListeners();
        set({ socketError: null, chatMessages: [] });
        ensureSocketConnected().emit('room:join', {
          code: cleaned,
          name: nickname.trim() || 'Maya',
          avatar: myAvatar,
          playerToken: getTabToken(),
        });
        return;
      }

      saveSession({ roomCode: cleaned, nickname, avatar: myAvatar, isMultiplayer: false });
      const friendsWithHost = MOCK_FRIENDS.map((f, idx) => ({ ...f, isHost: idx === 0 }));
      set({
        view: 'lobby',
        phase: 'LOBBY',
        myPlayerId: 'me',
        roomCode: cleaned,
        players: [buildMyPlayer(nickname, myAvatar, false), ...friendsWithHost],
        customRoasts: [...SEEDED_CUSTOM_ROASTS],
        customRoastCount: SEEDED_CUSTOM_ROASTS.length,
      });
    },

    leaveRoom: () => {
      if (get().isMultiplayer && socket.connected) {
        socket.emit('room:leave');
      }
      saveSession(null);
      useCanvasStore.getState().clear();
      set({ view: 'home', phase: 'LOBBY', reveal: null, gallery: [], chatMessages: [] });
    },

    toggleMyReady: () => {
      if (get().isMultiplayer && socket.connected) {
        socket.emit('player:ready');
        return;
      }
      set((state) => ({
        players: state.players.map((p) =>
          p.id === state.myPlayerId ? { ...p, isReady: !p.isReady } : p
        ),
      }));
    },

    updateSettings: (partial) => {
      if (get().isMultiplayer && socket.connected) {
        socket.emit('room:settings', partial);
        return;
      }
      set((state) => ({
        settings: { ...state.settings, ...partial },
      }));
    },

    addCustomRoast: (text, targetPlayerId) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (get().isMultiplayer && socket.connected) {
        socket.emit('deck:add_prompt', { text: trimmed, targetPlayerId });
        return;
      }
      set((state) => {
        const next = [
          ...state.customRoasts,
          {
            id: `custom-${Date.now().toString(36)}`,
            text: trimmed,
            targetPlayerId: targetPlayerId || undefined,
          },
        ];
        return { customRoasts: next, customRoastCount: next.length };
      });
    },

    startGame: () => {
      if (get().isMultiplayer && socket.connected) {
        socket.emit('game:start');
        return;
      }

      useCanvasStore.getState().clear();
      const { players, myPlayerId, settings } = get();
      const firstTarget = players.find((p) => p.id !== myPlayerId)?.id ?? myPlayerId;

      set({
        view: 'game',
        phase: 'PICKING_PROMPT',
        currentRound: 1,
        turnIndex: 0,
        drawerId: myPlayerId,
        targetPlayerId: firstTarget,
        activePrompt: '',
        activeSpice: settings.spiceLevel,
        timeLeft: 15,
        totalTime: 15,
        revealedIndices: [],
        burnMeter: 18,
        reactions: [],
        reveal: null,
        myBurnVote: null,
        gallery: [],
        players: players.map((p) => ({ ...p, score: 0, streak: 0, hasGuessed: false })),
        chatMessages: [
          {
            id: makeMsgId(),
            type: 'system',
            text: 'Round 1 started! Pick a friend and a roast prompt.',
          },
        ],
      });
    },

    selectPrompt: (promptText, spice, targetPlayerId) => {
      if (get().isMultiplayer && socket.connected) {
        socket.emit('prompt:select', { text: promptText, targetPlayerId });
        return;
      }

      useCanvasStore.getState().clear();
      const { settings, players } = get();
      const targetName = players.find((p) => p.id === targetPlayerId)?.name ?? 'someone';

      set((state) => ({
        phase: 'DRAWING',
        activePrompt: promptText.trim(),
        activeSpice: spice,
        targetPlayerId,
        timeLeft: settings.drawTimeSec,
        totalTime: settings.drawTimeSec,
        revealedIndices: [],
        burnMeter: 20,
        players: state.players.map((p) => ({ ...p, hasGuessed: false })),
        chatMessages: [
          ...state.chatMessages,
          {
            id: makeMsgId(),
            type: 'system',
            text: `Roast target locked: ${targetName}! Start drawing!`,
          },
        ],
      }));
    },

    tickTimer: () => {
      if (get().isMultiplayer) return;

      const { phase, timeLeft, totalTime, activePrompt, revealedIndices } = get();
      if (phase !== 'PICKING_PROMPT' && phase !== 'DRAWING' && phase !== 'BURN_VOTE') return;

      if (timeLeft <= 1) {
        if (phase === 'DRAWING') {
          enterLocalReveal();
        } else if (phase === 'BURN_VOTE') {
          get().advanceAfterReveal();
        } else {
          set({ timeLeft: 0 });
        }
        return;
      }

      const nextTime = timeLeft - 1;
      let nextRevealed = revealedIndices;

      if (phase === 'DRAWING' && activePrompt) {
        const revealAt60 = Math.floor(totalTime * 0.6);
        const revealAt30 = Math.floor(totalTime * 0.3);
        if (nextTime === revealAt60 || nextTime === revealAt30) {
          const idx = pickNextRevealIndex(activePrompt, revealedIndices);
          if (idx !== null) nextRevealed = [...revealedIndices, idx];
        }
      }

      set({ timeLeft: nextTime, revealedIndices: nextRevealed });
    },

    sendReaction: (emoji) => {
      if (get().isMultiplayer && socket.connected) {
        socket.emit('reaction:send', emoji);
        return;
      }
      pushReactionBurst(emoji);
    },

    sendAnonymousRoast: (rawText) => {
      const text = rawText.trim().slice(0, 70);
      if (!text) return;
      if (get().isMultiplayer && socket.connected) {
        socket.emit('roast:float', text);
        return;
      }
      pushFloatingRoast(text);
    },

    submitGuess: (rawText) => {
      const text = rawText.trim();
      if (!text) return 'guess';

      if (get().isMultiplayer && socket.connected) {
        socket.emit('chat:guess', text);
        return 'guess';
      }

      const { phase, activePrompt, timeLeft, totalTime, myPlayerId, players, drawerId } = get();
      const me = players.find((p) => p.id === myPlayerId);
      const myName = me?.name ?? 'You';

      if (phase === 'DRAWING' && myPlayerId !== drawerId && !me?.hasGuessed) {
        if (isExactGuess(text, activePrompt)) {
          const pts = calculateGuessPoints(timeLeft, totalTime);
          set((state) => ({
            players: state.players.map((p) => {
              if (p.id === myPlayerId) {
                return { ...p, hasGuessed: true, score: p.score + pts, streak: p.streak + 1 };
              }
              if (p.id === drawerId) {
                return { ...p, score: p.score + 75 };
              }
              return p;
            }),
            chatMessages: [
              ...state.chatMessages,
              {
                id: makeMsgId(),
                type: 'correct',
                playerId: myPlayerId,
                playerName: myName,
                text: `${myName} guessed it!`,
                points: pts,
              },
            ],
          }));
          return 'correct';
        }

        if (isCloseGuess(text, activePrompt)) {
          set((state) => ({
            chatMessages: [
              ...state.chatMessages,
              {
                id: makeMsgId(),
                type: 'close',
                text: `So close! "${text}" is almost it.`,
              },
            ],
          }));
          return 'close';
        }
      }

      set((state) => ({
        chatMessages: [
          ...state.chatMessages,
          {
            id: makeMsgId(),
            type: 'guess',
            playerId: myPlayerId,
            playerName: myName,
            text,
          },
        ],
      }));
      return 'guess';
    },

    simulateFriendGuess: () => {
      const { players, drawerId, timeLeft, totalTime, phase, isMultiplayer } = get();
      if (isMultiplayer || phase !== 'DRAWING') return;

      const unguessed = players.filter((p) => p.id !== drawerId && !p.hasGuessed);
      if (unguessed.length === 0) return;

      const friend = unguessed[Math.floor(Math.random() * unguessed.length)];
      const pts = calculateGuessPoints(timeLeft, totalTime);

      set((state) => ({
        players: state.players.map((p) => {
          if (p.id === friend.id) {
            return { ...p, hasGuessed: true, score: p.score + pts, streak: p.streak + 1 };
          }
          if (p.id === drawerId) {
            return { ...p, score: p.score + 75 };
          }
          return p;
        }),
        chatMessages: [
          ...state.chatMessages,
          {
            id: makeMsgId(),
            type: 'correct',
            playerId: friend.id,
            playerName: friend.name,
            text: `${friend.name} guessed it!`,
            points: pts,
          },
        ],
      }));
    },

    endTurnEarly: () => {
      if (get().isMultiplayer) return;
      enterLocalReveal();
    },

    toggleLocalRole: () => {
      if (get().isMultiplayer) return;
      set((state) => {
        const nextDrawer =
          state.drawerId === state.myPlayerId
            ? state.players.find((p) => p.id !== state.myPlayerId)?.id ?? state.myPlayerId
            : state.myPlayerId;
        return { drawerId: nextDrawer };
      });
    },

    castBurnVote: (category) => {
      if (get().isMultiplayer && socket.connected) {
        set({ myBurnVote: category });
        socket.emit('vote:burn', category);
        return;
      }

      set((state) => {
        if (!state.reveal) return state;
        const votes = { ...state.reveal.votes };
        if (state.myBurnVote) {
          votes[state.myBurnVote] = Math.max(0, votes[state.myBurnVote] - 1);
        }
        votes[category] += 1;
        return {
          myBurnVote: category,
          reveal: { ...state.reveal, votes },
        };
      });
    },

    advanceAfterReveal: () => {
      if (get().isMultiplayer) return;
      const { turnIndex, players, currentRound, settings, reveal, burnMeter, gallery } = get();

      const updatedGallery = reveal
        ? [
            ...gallery,
            {
              id: `gal-${makeMsgId()}`,
              prompt: reveal.prompt,
              targetName: reveal.targetName,
              drawerName: reveal.drawerName,
              strokes: [...useCanvasStore.getState().strokes],
              votes: { ...reveal.votes },
              burnMeter,
            },
          ]
        : gallery;

      const nextTurn = turnIndex + 1;

      if (nextTurn < players.length) {
        useCanvasStore.getState().clear();
        const nextDrawer = players[nextTurn];
        const nextTarget = players.find((p) => p.id !== nextDrawer.id) ?? nextDrawer;
        set({
          gallery: updatedGallery,
          phase: 'PICKING_PROMPT',
          turnIndex: nextTurn,
          drawerId: nextDrawer.id,
          targetPlayerId: nextTarget.id,
          activePrompt: '',
          timeLeft: 15,
          totalTime: 15,
          reveal: null,
          myBurnVote: null,
        });
        return;
      }

      if (currentRound < settings.rounds) {
        useCanvasStore.getState().clear();
        const nextDrawer = players[0];
        const nextTarget = players.find((p) => p.id !== nextDrawer.id) ?? nextDrawer;
        set({
          gallery: updatedGallery,
          phase: 'PICKING_PROMPT',
          currentRound: currentRound + 1,
          turnIndex: 0,
          drawerId: nextDrawer.id,
          targetPlayerId: nextTarget.id,
          activePrompt: '',
          timeLeft: 15,
          totalTime: 15,
          reveal: null,
          myBurnVote: null,
        });
        return;
      }

      set({ gallery: updatedGallery, phase: 'GAME_OVER', reveal: null });
    },

    playAgain: () => {
      if (get().isMultiplayer && socket.connected) {
        socket.emit('game:play_again');
        return;
      }
      useCanvasStore.getState().clear();
      set((state) => ({
        view: 'lobby',
        phase: 'LOBBY',
        reveal: null,
        gallery: [],
        players: state.players.map((p) => ({ ...p, score: 0, streak: 0, hasGuessed: false })),
      }));
    },

    openCanvasPreview: () => set({ view: 'canvas-preview' }),
    backToHome: () => set({ view: 'home', phase: 'LOBBY' }),
  };
});
