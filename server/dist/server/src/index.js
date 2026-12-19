import cors from 'cors';
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { RoomManager } from './rooms/RoomManager.js';
const PORT = Number(process.env.PORT ?? 3001);
const app = express();
app.use(cors({ origin: true, credentials: true }));
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: true,
        methods: ['GET', 'POST'],
        credentials: true,
    },
});
const rooms = new RoomManager(io);
app.get('/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.roomCount });
});
io.on('connection', (socket) => {
    socket.on('room:create', (payload) => {
        rooms.removeSocket(socket.id);
        const engine = rooms.createRoom();
        socket.join(engine.roomCode);
        rooms.bindSocket(socket.id, engine.roomCode);
        engine.upsertPlayer(socket.id, payload.name, payload.avatar, payload.playerToken);
        socket.emit('canvas:sync', engine.strokes);
    });
    socket.on('room:join', (payload) => {
        rooms.removeSocket(socket.id);
        const engine = rooms.getOrCreateRoom(payload.code);
        if (engine.players.length >= 8 && !payload.playerToken) {
            socket.emit('room:error', 'Room is full (max 8 players).');
            return;
        }
        socket.join(engine.roomCode);
        rooms.bindSocket(socket.id, engine.roomCode);
        engine.upsertPlayer(socket.id, payload.name, payload.avatar, payload.playerToken);
        socket.emit('canvas:sync', engine.strokes);
    });
    socket.on('room:leave', () => {
        const engine = rooms.getRoomForSocket(socket.id);
        if (engine)
            socket.leave(engine.roomCode);
        rooms.removeSocket(socket.id);
    });
    socket.on('player:avatar', (avatar) => {
        rooms.getRoomForSocket(socket.id)?.updateAvatar(socket.id, avatar);
    });
    socket.on('player:ready', () => {
        rooms.getRoomForSocket(socket.id)?.toggleReady(socket.id);
    });
    socket.on('room:settings', (partial) => {
        rooms.getRoomForSocket(socket.id)?.updateSettings(socket.id, partial);
    });
    socket.on('deck:add_prompt', (payload) => {
        rooms.getRoomForSocket(socket.id)?.addCustomRoast(payload.text, payload.targetPlayerId);
    });
    socket.on('game:start', () => {
        rooms.getRoomForSocket(socket.id)?.startGame(socket.id);
    });
    socket.on('game:play_again', () => {
        rooms.getRoomForSocket(socket.id)?.playAgain(socket.id);
    });
    socket.on('prompt:select', (payload) => {
        rooms.getRoomForSocket(socket.id)?.selectPrompt(socket.id, payload.text, payload.targetPlayerId);
    });
    socket.on('canvas:stroke_preview', (stroke) => {
        rooms.getRoomForSocket(socket.id)?.handleStrokePreview(socket.id, stroke);
    });
    socket.on('canvas:stroke_commit', (stroke) => {
        rooms.getRoomForSocket(socket.id)?.handleStrokeCommit(socket.id, stroke);
    });
    socket.on('canvas:action', (action) => {
        rooms.getRoomForSocket(socket.id)?.handleCanvasAction(socket.id, action);
    });
    socket.on('chat:guess', (text) => {
        if (!rooms.allowChat(socket.id))
            return;
        rooms.getRoomForSocket(socket.id)?.handleGuess(socket.id, text);
    });
    socket.on('reaction:send', (emoji) => {
        if (!rooms.allowReaction(socket.id))
            return;
        rooms.getRoomForSocket(socket.id)?.handleReaction(emoji);
    });
    socket.on('roast:float', (text) => {
        if (!rooms.allowChat(socket.id))
            return;
        rooms.getRoomForSocket(socket.id)?.handleAnonymousRoast(text);
    });
    socket.on('vote:burn', (category) => {
        rooms.getRoomForSocket(socket.id)?.castBurnVote(socket.id, category);
    });
    socket.on('disconnect', () => {
        rooms.disconnectSocket(socket.id);
    });
});
httpServer.listen(PORT, () => {
    console.log(`Just Saying! server listening on http://localhost:${PORT}`);
});
