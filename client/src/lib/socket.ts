import { io, type Socket } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:3001';

/**
 * Shared Socket.IO client instance (connects lazily when entering multiplayer mode).
 */
export const socket: Socket = io(SERVER_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
});

export function ensureSocketConnected(): Socket {
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}
