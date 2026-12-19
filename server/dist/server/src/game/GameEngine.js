import { isCloseGuess, isExactGuess, maskPhrase, pickNextRevealIndex } from './hints.js';
import { getPromptChoicesForTarget } from './prompts.js';
import { BURN_VOTE_BONUS, calculateGuessPoints, DRAWER_POINTS_PER_GUESS } from './scoring.js';
function makeId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
/**
 * Authoritative per-room game state machine.
 * Supports stable playerToken reconnects (page reload), live stroke sync,
 * anti-cheat prompt stripping, and Gallery of Shame history.
 */
export class GameEngine {
    roomCode;
    io;
    timer = null;
    phase = 'LOBBY';
    currentRound = 1;
    turnIndex = 0;
    players = [];
    settings = {
        rounds: 3,
        drawTimeSec: 80,
        spiceLevel: 'spicy',
        includeCustomRoasts: true,
    };
    customRoasts = [];
    gallery = [];
    drawerId = '';
    targetPlayerId = '';
    promptChoices = [];
    secretPrompt = '';
    revealedIndices = [];
    timeLeft = 0;
    totalTime = 80;
    burnMeter = 18;
    strokes = [];
    playerTokens = new Map(); // token -> player.id (socket.id)
    disconnectTimers = new Map();
    roundDeltas = new Map();
    firstGuesserId = null;
    burnVotesByVoter = new Map();
    reveal = null;
    constructor(roomCode, io) {
        this.roomCode = roomCode;
        this.io = io;
    }
    /**
     * Adds a new player or rebinds an existing player on reload/reconnect via playerToken.
     */
    upsertPlayer(socketId, name, avatar, playerToken) {
        const cleanName = name.trim().slice(0, 18) || 'Player';
        if (playerToken) {
            const pendingTimer = this.disconnectTimers.get(playerToken);
            if (pendingTimer) {
                clearTimeout(pendingTimer);
                this.disconnectTimers.delete(playerToken);
            }
            const oldId = this.playerTokens.get(playerToken);
            if (oldId) {
                const existing = this.players.find((p) => p.id === oldId);
                if (existing) {
                    existing.id = socketId;
                    existing.name = cleanName;
                    existing.avatar = avatar;
                    if (this.drawerId === oldId)
                        this.drawerId = socketId;
                    if (this.targetPlayerId === oldId)
                        this.targetPlayerId = socketId;
                    if (this.firstGuesserId === oldId)
                        this.firstGuesserId = socketId;
                    const prevDelta = this.roundDeltas.get(oldId);
                    if (prevDelta !== undefined) {
                        this.roundDeltas.delete(oldId);
                        this.roundDeltas.set(socketId, prevDelta);
                    }
                    const prevVote = this.burnVotesByVoter.get(oldId);
                    if (prevVote !== undefined) {
                        this.burnVotesByVoter.delete(oldId);
                        this.burnVotesByVoter.set(socketId, prevVote);
                    }
                    this.playerTokens.set(playerToken, socketId);
                    this.broadcastState();
                    return existing;
                }
            }
        }
        const already = this.players.find((p) => p.id === socketId);
        if (already)
            return already;
        const player = {
            id: socketId,
            name: cleanName,
            avatar,
            score: 0,
            streak: 0,
            isHost: this.players.length === 0,
            isReady: true,
            hasGuessed: false,
        };
        if (playerToken) {
            this.playerTokens.set(playerToken, socketId);
        }
        this.players.push(player);
        this.broadcastState();
        return player;
    }
    /**
     * Schedules a short grace-period removal on disconnect so page reloads don't kick the player.
     */
    scheduleDisconnect(socketId, onEmpty) {
        let tokenForSocket;
        for (const [tok, pid] of this.playerTokens.entries()) {
            if (pid === socketId) {
                tokenForSocket = tok;
                break;
            }
        }
        if (!tokenForSocket) {
            this.removePlayer(socketId);
            if (this.players.length === 0)
                onEmpty();
            return;
        }
        const timer = setTimeout(() => {
            this.disconnectTimers.delete(tokenForSocket);
            // Only remove if they haven't already rebound to a new socketId
            if (this.playerTokens.get(tokenForSocket) === socketId) {
                this.playerTokens.delete(tokenForSocket);
                this.removePlayer(socketId);
                if (this.players.length === 0)
                    onEmpty();
            }
        }, 5000);
        this.disconnectTimers.set(tokenForSocket, timer);
    }
    removePlayer(playerId) {
        const wasDrawer = playerId === this.drawerId;
        this.players = this.players.filter((p) => p.id !== playerId);
        for (const [tok, pid] of this.playerTokens.entries()) {
            if (pid === playerId)
                this.playerTokens.delete(tok);
        }
        if (this.players.length > 0 && !this.players.some((p) => p.isHost)) {
            this.players[0].isHost = true;
        }
        if (this.players.length < 2 && this.phase !== 'LOBBY') {
            this.stopTimer();
            this.phase = 'LOBBY';
            this.emitChat({ id: makeId(), type: 'system', text: 'Not enough players — returned to lobby.' });
            this.broadcastState();
            return;
        }
        if (wasDrawer && (this.phase === 'PICKING_PROMPT' || this.phase === 'DRAWING')) {
            this.emitChat({
                id: makeId(),
                type: 'system',
                text: 'Drawer left the room! Moving to the next turn.',
            });
            this.advanceTurnOrFinish();
            return;
        }
        this.broadcastState();
    }
    updateAvatar(playerId, avatar) {
        const player = this.players.find((p) => p.id === playerId);
        if (!player)
            return;
        player.avatar = avatar;
        this.broadcastState();
    }
    toggleReady(playerId) {
        const player = this.players.find((p) => p.id === playerId);
        if (!player)
            return;
        player.isReady = !player.isReady;
        this.broadcastState();
    }
    updateSettings(playerId, partial) {
        const player = this.players.find((p) => p.id === playerId);
        if (!player?.isHost || this.phase !== 'LOBBY')
            return;
        this.settings = { ...this.settings, ...partial };
        this.broadcastState();
    }
    addCustomRoast(text, targetPlayerId) {
        const trimmed = text.trim().slice(0, 80);
        if (!trimmed)
            return;
        this.customRoasts.push({
            id: `custom-${makeId()}`,
            text: trimmed,
            targetPlayerId: targetPlayerId || undefined,
        });
        this.broadcastState();
    }
    startGame(requesterId) {
        const host = this.players.find((p) => p.id === requesterId);
        if (!host?.isHost || this.players.length < 2)
            return;
        this.currentRound = 1;
        this.turnIndex = 0;
        this.gallery = [];
        this.players = this.players.map((p) => ({ ...p, score: 0, streak: 0, hasGuessed: false }));
        this.beginTurn();
    }
    playAgain(requesterId) {
        const host = this.players.find((p) => p.id === requesterId);
        if (!host?.isHost)
            return;
        this.stopTimer();
        this.phase = 'LOBBY';
        this.strokes = [];
        this.reveal = null;
        this.gallery = [];
        this.players = this.players.map((p) => ({ ...p, score: 0, streak: 0, hasGuessed: false }));
        this.broadcastState();
    }
    beginTurn() {
        this.stopTimer();
        const drawer = this.players[this.turnIndex % this.players.length];
        if (!drawer)
            return;
        const target = this.players.find((p) => p.id !== drawer.id) ?? drawer;
        this.phase = 'PICKING_PROMPT';
        this.drawerId = drawer.id;
        this.targetPlayerId = target.id;
        this.secretPrompt = '';
        this.revealedIndices = [];
        this.strokes = [];
        this.reveal = null;
        this.burnMeter = 18;
        this.roundDeltas.clear();
        this.firstGuesserId = null;
        this.burnVotesByVoter.clear();
        this.players = this.players.map((p) => ({ ...p, hasGuessed: false }));
        this.promptChoices = getPromptChoicesForTarget(target.name, target.id, this.customRoasts);
        this.timeLeft = 15;
        this.totalTime = 15;
        this.io.to(this.roomCode).emit('canvas:sync', []);
        this.emitChat({
            id: makeId(),
            type: 'system',
            text: `Round ${this.currentRound}/${this.settings.rounds}: ${drawer.name} is picking a roast...`,
        });
        this.broadcastState();
        this.startTimer();
    }
    selectPrompt(playerId, promptText, targetPlayerId) {
        if (this.phase !== 'PICKING_PROMPT' || playerId !== this.drawerId)
            return;
        const cleaned = promptText.trim().slice(0, 70);
        if (!cleaned)
            return;
        const validTarget = this.players.find((p) => p.id === targetPlayerId);
        if (validTarget)
            this.targetPlayerId = validTarget.id;
        this.secretPrompt = cleaned;
        this.phase = 'DRAWING';
        this.timeLeft = this.settings.drawTimeSec;
        this.totalTime = this.settings.drawTimeSec;
        this.revealedIndices = [];
        this.strokes = [];
        this.emitChat({
            id: makeId(),
            type: 'system',
            text: `${this.getDrawerName()} is drawing a roast of ${this.getTargetName()}!`,
        });
        this.broadcastState();
    }
    handleStrokePreview(playerId, stroke) {
        if (this.phase !== 'DRAWING' || playerId !== this.drawerId)
            return;
        this.io.to(this.roomCode).except(playerId).emit('canvas:stroke_preview', stroke);
    }
    handleStrokeCommit(playerId, stroke) {
        if (this.phase !== 'DRAWING' || playerId !== this.drawerId)
            return;
        this.strokes.push(stroke);
        this.io.to(this.roomCode).except(playerId).emit('canvas:stroke_commit', stroke);
    }
    handleCanvasAction(playerId, action) {
        if (this.phase !== 'DRAWING' || playerId !== this.drawerId)
            return;
        if (action === 'undo') {
            this.strokes.pop();
        }
        else {
            this.strokes = [];
        }
        this.io.to(this.roomCode).except(playerId).emit('canvas:action', action);
    }
    handleReaction(emoji) {
        if (this.phase !== 'DRAWING')
            return;
        this.burnMeter = Math.min(100, this.burnMeter + 8);
        this.io.to(this.roomCode).emit('reaction:burst', { emoji, burnMeter: this.burnMeter });
    }
    handleAnonymousRoast(rawText) {
        if (this.phase !== 'DRAWING' && this.phase !== 'BURN_VOTE')
            return;
        const text = rawText.trim().slice(0, 70);
        if (!text)
            return;
        this.burnMeter = Math.min(100, this.burnMeter + 10);
        this.io.to(this.roomCode).emit('roast:burst', {
            id: makeId(),
            text,
            burnMeter: this.burnMeter,
        });
    }
    handleGuess(playerId, rawText) {
        const text = rawText.trim().slice(0, 100);
        if (!text)
            return;
        const player = this.players.find((p) => p.id === playerId);
        if (!player)
            return;
        if (this.phase === 'DRAWING' && playerId !== this.drawerId) {
            // Prevent already-guessed players from spoiling the answer in public chat
            if (player.hasGuessed) {
                if (isExactGuess(text, this.secretPrompt) || isCloseGuess(text, this.secretPrompt)) {
                    this.io.to(playerId).emit('chat:event', {
                        id: makeId(),
                        type: 'system',
                        text: "You already guessed it — don't spoil it for others!",
                    });
                    return;
                }
            }
            else if (isExactGuess(text, this.secretPrompt)) {
                const guessOrder = this.players.filter((p) => p.hasGuessed).length + 1;
                const pts = calculateGuessPoints(this.timeLeft, this.totalTime, guessOrder);
                player.hasGuessed = true;
                player.score += pts;
                player.streak += 1;
                this.roundDeltas.set(player.id, (this.roundDeltas.get(player.id) ?? 0) + pts);
                if (!this.firstGuesserId)
                    this.firstGuesserId = player.id;
                const drawer = this.players.find((p) => p.id === this.drawerId);
                if (drawer) {
                    drawer.score += DRAWER_POINTS_PER_GUESS;
                    this.roundDeltas.set(drawer.id, (this.roundDeltas.get(drawer.id) ?? 0) + DRAWER_POINTS_PER_GUESS);
                }
                this.emitChat({
                    id: makeId(),
                    type: 'correct',
                    playerId: player.id,
                    playerName: player.name,
                    text: `${player.name} guessed it!`,
                    points: pts,
                });
                // Only end the round early if ALL non-drawer players have guessed it right
                const allSolved = this.players
                    .filter((p) => p.id !== this.drawerId)
                    .every((p) => p.hasGuessed);
                if (allSolved) {
                    this.enterRevealPhase();
                }
                else {
                    this.broadcastState();
                }
                return;
            }
            else if (isCloseGuess(text, this.secretPrompt)) {
                this.io.to(playerId).emit('chat:event', {
                    id: makeId(),
                    type: 'close',
                    text: `So close! "${text}" is almost it.`,
                });
                return;
            }
        }
        this.emitChat({
            id: makeId(),
            type: 'guess',
            playerId: player.id,
            playerName: player.name,
            text,
        });
    }
    castBurnVote(playerId, category) {
        if (this.phase !== 'BURN_VOTE')
            return;
        this.burnVotesByVoter.set(playerId, category);
        if (this.reveal) {
            this.reveal = { ...this.reveal, votes: this.countVotes() };
        }
        this.broadcastState();
    }
    enterRevealPhase() {
        this.stopTimer();
        this.phase = 'BURN_VOTE';
        this.timeLeft = 6;
        this.totalTime = 6;
        const scores = this.players
            .map((p) => ({
            playerId: p.id,
            playerName: p.name,
            delta: this.roundDeltas.get(p.id) ?? 0,
            isDrawer: p.id === this.drawerId,
            isFirstGuess: p.id === this.firstGuesserId,
        }))
            .sort((a, b) => b.delta - a.delta);
        this.reveal = {
            prompt: this.secretPrompt,
            targetPlayerId: this.targetPlayerId,
            targetName: this.getTargetName(),
            drawerId: this.drawerId,
            drawerName: this.getDrawerName(),
            scores,
            votes: this.countVotes(),
            nextDrawerName: this.peekNextDrawerName(),
        };
        this.broadcastState();
        this.startTimer();
    }
    saveTurnToGallery() {
        if (!this.reveal)
            return;
        this.gallery.push({
            id: `gal-${makeId()}`,
            prompt: this.reveal.prompt,
            targetName: this.reveal.targetName,
            drawerName: this.reveal.drawerName,
            strokes: [...this.strokes],
            votes: { ...this.reveal.votes },
            burnMeter: this.burnMeter,
        });
    }
    countVotes() {
        const votes = { coldest: 0, picasso: 0, accurate: 0 };
        for (const v of this.burnVotesByVoter.values()) {
            votes[v] += 1;
        }
        return votes;
    }
    peekNextDrawerName() {
        const nextTurn = this.turnIndex + 1;
        if (nextTurn < this.players.length) {
            return this.players[nextTurn].name;
        }
        if (this.currentRound < this.settings.rounds) {
            return this.players[0]?.name ?? null;
        }
        return null;
    }
    advanceTurnOrFinish() {
        this.stopTimer();
        const nextTurn = this.turnIndex + 1;
        if (nextTurn < this.players.length) {
            this.turnIndex = nextTurn;
            this.beginTurn();
            return;
        }
        if (this.currentRound < this.settings.rounds) {
            this.currentRound += 1;
            this.turnIndex = 0;
            this.beginTurn();
            return;
        }
        this.phase = 'GAME_OVER';
        this.reveal = null;
        this.broadcastState();
    }
    startTimer() {
        this.stopTimer();
        this.timer = setInterval(() => {
            if (this.timeLeft <= 1) {
                if (this.phase === 'PICKING_PROMPT') {
                    const fallback = this.promptChoices[1] ?? this.promptChoices[0];
                    if (fallback) {
                        this.selectPrompt(this.drawerId, fallback.text, this.targetPlayerId);
                    }
                }
                else if (this.phase === 'DRAWING') {
                    this.enterRevealPhase();
                }
                else if (this.phase === 'BURN_VOTE') {
                    const coldestCount = this.countVotes().coldest;
                    const drawer = this.players.find((p) => p.id === this.drawerId);
                    if (drawer && coldestCount > 0) {
                        drawer.score += coldestCount * BURN_VOTE_BONUS;
                    }
                    this.saveTurnToGallery();
                    this.advanceTurnOrFinish();
                }
                return;
            }
            this.timeLeft -= 1;
            if (this.phase === 'DRAWING' && this.secretPrompt) {
                const reveal60 = Math.floor(this.totalTime * 0.6);
                const reveal30 = Math.floor(this.totalTime * 0.3);
                if (this.timeLeft === reveal60 || this.timeLeft === reveal30) {
                    const idx = pickNextRevealIndex(this.secretPrompt, this.revealedIndices);
                    if (idx !== null)
                        this.revealedIndices.push(idx);
                }
            }
            this.broadcastState();
        }, 1000);
    }
    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
    getDrawerName() {
        return this.players.find((p) => p.id === this.drawerId)?.name ?? 'Artist';
    }
    getTargetName() {
        return this.players.find((p) => p.id === this.targetPlayerId)?.name ?? 'Friend';
    }
    emitChat(msg) {
        this.io.to(this.roomCode).emit('chat:event', msg);
    }
    toSnapshotFor(playerId) {
        const isDrawer = playerId === this.drawerId;
        return {
            roomCode: this.roomCode,
            phase: this.phase,
            currentRound: this.currentRound,
            settings: this.settings,
            players: this.players,
            drawerId: this.drawerId,
            targetPlayerId: this.targetPlayerId,
            promptChoices: isDrawer && this.phase === 'PICKING_PROMPT' ? this.promptChoices : undefined,
            drawerPrompt: isDrawer && this.phase === 'DRAWING' ? this.secretPrompt : undefined,
            maskedHint: this.phase === 'DRAWING' && this.secretPrompt
                ? maskPhrase(this.secretPrompt, this.revealedIndices)
                : '',
            timeLeft: this.timeLeft,
            totalTime: this.totalTime,
            burnMeter: this.burnMeter,
            customRoastCount: this.customRoasts.length,
            reveal: this.reveal,
            gallery: this.phase === 'GAME_OVER' ? this.gallery : [],
        };
    }
    broadcastState() {
        for (const player of this.players) {
            this.io.to(player.id).emit('room:state', this.toSnapshotFor(player.id));
        }
    }
}
