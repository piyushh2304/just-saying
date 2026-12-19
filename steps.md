# Just Saying! — Step-by-Step Build Plan (`steps.md`)

> Game name confirmed: **Just Saying!**  
> Reference UI: Stitch screens saved in `screens/` (`LandingHome.html`, `LobbyRoastDeck.html`, `ActiveGame.html`, `PromptPickerModal.html`, `RoundRevealBurnVote.html`, `EndGamePodium.html`).

---

## How the Plan Was Broken Down

Instead of trying to build frontend, canvas math, multiplayer sockets, and gallery replays all at once, the implementation plan was split using four simple rules:

1. **Foundation first** — Lock in the folder layout, Tailwind theme, fonts, and reusable neo-brutalist UI pieces once so every screen looks consistent from day one.
2. **Core before extras** — Build the essential drawing tools (pen, eraser, colors, brush size, undo, clear) first; save heavier extras (stroke replay, flood fill, PNG export) for after the game is fun to play.
3. **Playable local loop before networking** — Wire up every Stitch screen with simple local state so you can click through a full match and polish the feel *before* adding Socket.IO sync and anti-cheat logic.
4. **One testable milestone per step** — Each step has a single clear exit check ("Done when...") so you can pause, test, and tweak after every step.

### Mapping Back to the Original Plan

| Original Plan Phase | Broken Into | Why Split |
| :--- | :--- | :--- |
| Phase 1 (Scaffold & Design System) | **Step 1** | Gives us a running styled shell matching Stitch immediately. |
| Phase 2 (Drawing Engine) | **Step 2** | Isolates the trickiest interactive piece (smooth touch/mouse canvas) so it's easy to test alone. |
| Phase 3 (Lobby, Avatars & Game UI) | **Step 3** + **Step 4** | Splits pre-game screens (Landing + Lobby) from in-game screens (Active Game + Prompt Picker + Reactions/Chat) so neither step feels huge. |
| Phase 5 (Reveal, Vote & Podium) | **Step 5** + **Step 7** | Separates the core round/match flow (Reveal, Vote, Podium) from bonus polish (Gallery of Shame replays + PNG Roast Card download). |
| Phase 4 (Multiplayer Server) | **Step 6** | Plugs the lightweight Socket.IO server into a UI that already works end-to-end. |
| Phase 6 (Testing & Verification) | **Step 8** | Dedicated final pass for tests, mobile touch QA, spam limits, and production build. |

---

## The 8 Steps

### Step 1 — Project Setup & Design System
- [x] Confirm setup defaults (TypeScript vs. JS, English vs. English + Hinglish prompts, Node.js + Socket.IO server in repo).
- [x] Optionally pull `tailwind.config.js` / `DESIGN.md` from Stitch to mirror exact color, spacing, and typography tokens.
- [x] Scaffold simple `client/` (Vite + React + Tailwind) and `server/` structure (or single Vite app first with `server/` stubbed).
- [x] Add `Bricolage Grotesque` + `JetBrains Mono` fonts, dot-grid background (`#FFF8EE`), neo-brutalist CSS tokens (`.ink-card`, `.ink-btn`, `.ink-pill`, `.ink-input`), and Light/Dark theme toggle (`Warm Cream` / `Midnight Arcade`).
- [x] Create small reusable UI components using **Radix UI + `cva` + `cn()`** (shadcn/ui & 21st.dev compatible): `Button`, `Card`, `Badge`, `Input`, `Modal` (Dialog), `Switch`, `Slider`, `Tabs`, `Tooltip`, and global Sound/Mute toggle hook.
- **Done when:** App boots cleanly and renders a styled shell that matches the Stitch look and feel.

---

### Step 2 — Core Drawing Board
- [x] Build the HiDPI HTML5 Canvas component with `perfect-freehand` for smooth, natural ink strokes.
- [x] Store drawings as a clean vector stroke array in Zustand (`useCanvasStore`) so undo and future replays stay simple.
- [x] Add toolbar controls: Pen, Eraser, 12-color swatch palette, Brush size dots, Undo, Clear.
- [x] Handle desktop mouse, stylus, and mobile touch uniformly (`touch-action: none` + Pointer Events).
- [x] Use normalized `0..1` coordinates so drawings scale cleanly across screen sizes.
- **Done when:** Drawing feels smooth on desktop and mobile; undo and clear work instantly with zero lag.

---

### Step 3 — Landing, Lobby & Custom Roast Deck
- [x] Build **Landing / Home** from `screens/landing-home/LandingHome.html` (Just Saying! logo, goofy avatar quick-shuffle, nickname input, Create Room, Room Code + Join, sound/theme toggles).
- [x] Build **Lobby & Custom Roast Deck** from `screens/lobby-roast-deck/LobbyRoastDeck.html` (copyable room code pill, player grid with Host/Ready badges, inline goofy Doodle Avatar builder, game settings: rounds / draw time / `Mild`·`Spicy`·`Savage`, and Secret Roast Deck input card).
- [x] Manage views and lobby data cleanly with simple Zustand state (`useGameStore`) + mock players for local testing.
- **Done when:** You can move from Home → Lobby, customize your doodle avatar, tweak settings, and add secret custom roasts.

---

### Step 4 — Active Game Screen & Local Round Loop
- [x] Build **Active Game** from `screens/active-game/ActiveGame.html`:
  - Compact top bar (Round badge, pulsing Flame Timer, masked hint `_ _ _ _`, target friend badge).
  - Left Player Leaderboard (scores, current drawer pencil badge, streak flame, guessed highlight).
  - Center Canvas (plugging in Step 2's Drawing Board + floating emoji reactions `🔥 💀 😭 🧊 🧢 📸` + vertical **Burn Meter** + quick reaction bar).
  - Right Guessing Chat (normal messages, yellow `"So close!"` private hint pill, Toxic Lime `"Guessed it! +380"` pill, guess input).
- [x] Build **Prompt Picker Modal** from `screens/prompt-picker/PromptPickerModal.html` (target friend chips, 3 spice cards: `Mild` / `Spicy` / `Savage`, custom roast input, 15s countdown bar).
- [x] Add synthesized Web Audio sound effects (brush pop, tick-tock, correct-guess ding, roast whoosh, buzzer) with mute toggle.
- **Done when:** A playable local turn runs end-to-end: pick friend & prompt → draw → send reactions → type guesses → get hints/points.

---

### Step 5 — Round Reveal, Burn Vote & Podium
- [x] Build **Round Reveal & Burn Vote** from `screens/round-reveal/RoundRevealBurnVote.html` (finished drawing thumbnail, revealed roast phrase, target friend tag, round points breakdown, 3 vote buttons: `🔥 Coldest Burn`, `🎨 Picasso`, `😂 Too Accurate`, next-turn countdown bar).
- [x] Build **End-of-Game Podium** from `screens/end-game-podium/EndGamePodium.html` (1st/2nd/3rd stepped podium, crown, `canvas-confetti`, superlative badges, Play Again button).
- [x] Wire up the full local state machine: `LOBBY → PICKING_PROMPT → DRAWING → ROUND_END → BURN_VOTE → GAME_OVER → LOBBY`.
- **Done when:** You can play a full multi-round local match all the way through reveal, voting, and podium celebration.

---

### Step 6 — Real-Time Multiplayer Server
- [x] Build lightweight Express + Socket.IO server (`RoomManager`, `GameEngine`, `scoring.ts`, `hints.ts`, `prompts.ts`).
- [x] Support core socket events: room create/join, settings sync, secret custom deck submission, game start, prompt select, throttled live stroke preview + stroke commit, canvas undo/clear sync, chat/guess, reactions, burn votes.
- [x] Add server-side **anti-cheat**: never send the secret word to non-drawers, intercept correct guesses so they don't leak in chat.
- [x] Add progressive letter hint masking + Levenshtein `"So close!"` detection.
- [x] Handle late joiners/reconnects (`canvas:sync`) and mid-round drawer disconnects gracefully.
- **Done when:** 2–3+ browser tabs play a full synced multiplayer game with live strokes, timers, hints, and zero word leaks.

---

### Step 7 — Gallery of Shame & Shareable Roast Cards
- [x] Save each turn's stroke history so finished rounds appear in the **Gallery of Shame** strip on the Podium screen.
- [x] Add a simple **Replay Player** that animates saved strokes back onto the canvas when a thumbnail is clicked.
- [x] Build the vertical **Roast Card** preview and wire one-click PNG download using `html-to-image`.
- **Done when:** Match endings include working drawing replays and crisp downloadable PNG Roast Cards for group chats.

---

### Step 8 — Polish, Mobile QA & Tests
- [x] Add unit tests (Vitest) for scoring formula, hint masking, Levenshtein near-miss detection, and game state transitions.
- [x] Add basic per-socket rate limiting on chat guesses and reaction spam.
- [x] Check responsive desktop/tablet/mobile layouts (especially touch drawing and bottom docks).
- [x] Verify TypeScript check (if TS) and clean production build.
- **Done when:** All tests pass, production build succeeds cleanly, and **Just Saying!** is ready to deploy and play with friends.

---

## Core Tech & Simplicity Checklist

- **Keep dependencies minimal:** `react`, `tailwindcss`, `framer-motion`, `lucide-react`, `canvas-confetti`, `perfect-freehand`, `zustand`, `socket.io-client` (plus `html-to-image` in Step 7, `express` + `socket.io` in Step 6).
- **Skip until needed:** `zod`, `cva`, `react-router-dom` (simple view state is enough for v1).
- **Readable code:** Small, well-commented components with clear names so every file is easy to tweak.
