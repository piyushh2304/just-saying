import type { Server } from 'socket.io';
import { GameEngine } from '../game/GameEngine.js';

const PREFIXES = ['BURN', 'COOK', 'SNAP', 'ROAST', 'GLOW'];

/**
 * Manages active Just Saying! rooms, socket memberships, reload grace periods, and rate limits.
 */
export class RoomManager {
  private rooms = new Map<string, GameEngine>();
  private socketToRoom = new Map<string, string>();
  private chatTimestamps = new Map<string, number[]>();
  private reactionTimestamps = new Map<string, number[]>();
  private io: Server;

  constructor(io: Server) {
    this.io = io;
  }

  private makeCode(): string {
    for (let i = 0; i < 20; i++) {
      const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
      const num = Math.floor(10 + Math.random() * 89);
      const code = `${prefix}-${num}`;
      if (!this.rooms.has(code)) return code;
    }
    return `BURN-${Date.now().toString().slice(-4)}`;
  }

  createRoom(): GameEngine {
    const code = this.makeCode();
    const engine = new GameEngine(code, this.io);
    this.rooms.set(code, engine);
    return engine;
  }

  getOrCreateRoom(code: string): GameEngine {
    const normalized = code.trim().toUpperCase() || this.makeCode();
    const existing = this.rooms.get(normalized);
    if (existing) return existing;
    const engine = new GameEngine(normalized, this.io);
    this.rooms.set(normalized, engine);
    return engine;
  }

  bindSocket(socketId: string, roomCode: string) {
    this.socketToRoom.set(socketId, roomCode);
  }

  getRoomForSocket(socketId: string): GameEngine | undefined {
    const code = this.socketToRoom.get(socketId);
    return code ? this.rooms.get(code) : undefined;
  }

  /**
   * Explicit leave (clicking Leave button) removes immediately.
   */
  removeSocket(socketId: string) {
    const code = this.socketToRoom.get(socketId);
    this.socketToRoom.delete(socketId);
    this.chatTimestamps.delete(socketId);
    this.reactionTimestamps.delete(socketId);

    if (!code) return;
    const engine = this.rooms.get(code);
    if (!engine) return;

    engine.removePlayer(socketId);
    if (engine.players.length === 0) {
      engine.stopTimer();
      this.rooms.delete(code);
    }
  }

  /**
   * Unexpected disconnect (tab reload / brief network blip) gives a 5s grace window
   * so the player can rejoin seamlessly without losing their slot or host crown.
   */
  disconnectSocket(socketId: string) {
    const code = this.socketToRoom.get(socketId);
    this.socketToRoom.delete(socketId);
    this.chatTimestamps.delete(socketId);
    this.reactionTimestamps.delete(socketId);

    if (!code) return;
    const engine = this.rooms.get(code);
    if (!engine) return;

    engine.scheduleDisconnect(socketId, () => {
      engine.stopTimer();
      this.rooms.delete(code);
    });
  }

  private checkRate(
    store: Map<string, number[]>,
    socketId: string,
    maxPerWindow: number,
    windowMs: number
  ): boolean {
    const now = Date.now();
    const recent = (store.get(socketId) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= maxPerWindow) return false;
    recent.push(now);
    store.set(socketId, recent);
    return true;
  }

  allowChat(socketId: string): boolean {
    return this.checkRate(this.chatTimestamps, socketId, 6, 3000);
  }

  allowReaction(socketId: string): boolean {
    return this.checkRate(this.reactionTimestamps, socketId, 8, 2500);
  }

  get roomCount(): number {
    return this.rooms.size;
  }
}
