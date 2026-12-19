import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Dices, Flame, Globe, Pencil, PlusCircle, User } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { Button, Card, Input, Tabs, TabsList, TabsTrigger, TopControls } from '../ui';
import { DoodleAvatar } from './DoodleAvatar';

/**
 * Landing / Home Screen built from screens/landing-home/LandingHome.html.
 */
export function HomeScreen() {
  const [joinCode, setJoinCode] = useState('');
  const nickname = useGameStore((s) => s.nickname);
  const myAvatar = useGameStore((s) => s.myAvatar);
  const isMultiplayer = useGameStore((s) => s.isMultiplayer);
  const socketError = useGameStore((s) => s.socketError);
  const setNickname = useGameStore((s) => s.setNickname);
  const setMultiplayer = useGameStore((s) => s.setMultiplayer);
  const randomizeMyAvatar = useGameStore((s) => s.randomizeMyAvatar);
  const createRoom = useGameStore((s) => s.createRoom);
  const joinRoom = useGameStore((s) => s.joinRoom);
  const openCanvasPreview = useGameStore((s) => s.openCanvasPreview);
  const { playPop, playDing } = useSoundFx();

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    playDing();
    joinRoom(joinCode);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-gutter-md sm:p-gutter-lg">
      {/* Top Bar */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-gutter-sm">
        <Button
          variant="surface"
          size="sm"
          onClick={() => {
            playPop();
            openCanvasPreview();
          }}
        >
          <Pencil className="w-4 h-4" aria-hidden="true" />
          <span>Sketchpad</span>
        </Button>

        <TopControls />
      </header>

      {/* Centered Hero & Entry Card */}
      <main className="w-full max-w-lg mx-auto flex flex-col items-center gap-gutter-lg my-auto py-gutter-lg">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="flex flex-col items-center text-center gap-gutter-sm"
        >
          <div className="inline-flex items-center gap-gutter-sm">
            <span className="ink-pill inline-flex items-center justify-center w-12 h-12 rounded-lg bg-flame-amber text-dark-ink -rotate-6">
              <Flame className="w-6 h-6 fill-current" aria-hidden="true" />
            </span>
            <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-deep-ink tracking-tight">
              Just Saying!
            </h1>
            <span className="ink-pill inline-flex items-center justify-center w-11 h-11 rounded-lg bg-electric-violet text-white rotate-6">
              <Pencil className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>
          <p className="font-title text-title-md text-ink-muted">
            Draw your friends. Expose their habits.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          className="w-full"
        >
          <Card className="p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
            {/* Avatar Preview + Quick Shuffle */}
            <div className="flex flex-col items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  randomizeMyAvatar();
                  playPop();
                }}
                aria-label="Randomize doodle avatar"
                className="relative group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet rounded-xl"
              >
                <DoodleAvatar
                  avatar={myAvatar}
                  size="xl"
                  className="transition-transform duration-press group-hover:-translate-y-0.5 group-active:translate-y-0.5"
                />
                <span
                  aria-hidden="true"
                  className="ink-pill absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-toxic-lime text-dark-ink flex items-center justify-center"
                >
                  <Dices className="w-4 h-4" />
                </span>
              </button>
              <span className="font-label text-label-sm text-ink-muted">
                Tap avatar to shuffle doodle
              </span>
            </div>

            {/* Online Multiplayer vs Solo Demo Mode Toggle */}
            <div className="flex justify-center">
              <Tabs
                value={isMultiplayer ? 'online' : 'solo'}
                onValueChange={(v) => {
                  setMultiplayer(v === 'online');
                  playPop();
                }}
              >
                <TabsList>
                  <TabsTrigger value="online">
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Online Multiplayer</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="solo"
                    className="data-[state=active]:bg-flame-amber data-[state=active]:text-dark-ink"
                  >
                    <User className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Solo Demo</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {socketError && (
              <div className="ink-pill bg-chili-soft text-deep-ink rounded-lg px-3 py-2 font-label text-label-sm text-center">
                {socketError}
              </div>
            )}

            {/* Nickname Input */}
            <label className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-lg text-deep-ink">Your Nickname</span>
              <Input
                value={nickname}
                maxLength={18}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Enter your nickname..."
              />
            </label>

            {/* Primary CTA: Create Room */}
            <Button
              size="lg"
              variant="primary"
              className="w-full"
              onClick={() => {
                playDing();
                createRoom();
              }}
            >
              <PlusCircle className="w-5 h-5" aria-hidden="true" />
              <span>Create Room</span>
            </Button>

            {/* Divider */}
            <div className="flex items-center gap-gutter-md">
              <div className="h-0.5 flex-1 bg-cream-muted" />
              <span className="font-label text-label-sm text-ink-muted uppercase">
                or join a friend
              </span>
              <div className="h-0.5 flex-1 bg-cream-muted" />
            </div>

            {/* Join Room Row */}
            <form onSubmit={handleJoin} className="grid grid-cols-12 gap-gutter-sm items-stretch">
              <div className="col-span-8">
                <label className="sr-only" htmlFor="room-code-input">
                  Room Code
                </label>
                <Input
                  id="room-code-input"
                  value={joinCode}
                  maxLength={10}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="BURN-42"
                  className="w-full h-full bg-surface-card font-mono text-mono-md uppercase tracking-wider"
                />
              </div>
              <div className="col-span-4">
                <Button type="submit" variant="secondary" className="w-full h-full px-3">
                  <span>Join</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </form>
          </Card>
        </motion.div>
      </main>

      <footer className="w-full max-w-6xl mx-auto flex items-center justify-center">
        <span className="font-label text-label-sm text-ink-muted">
          4–8 players • Custom inside-joke decks • Zero mercy
        </span>
      </footer>
    </div>
  );
}
