import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Crown,
  Flame,
  Lock,
  LogOut,
  Play,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import type { RoomSettings, SpiceLevel } from '@shared/types';
import { useGameStore } from '../../store/useGameStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { Badge, Button, Card, Input, Slider, Tooltip, TopControls } from '../ui';
import { DoodleAvatar } from './DoodleAvatar';
import { AvatarBuilder } from './AvatarBuilder';
import { cn } from '../../lib/utils';

const DRAW_TIMES: RoomSettings['drawTimeSec'][] = [60, 80, 100];
const SPICE_OPTIONS: { value: SpiceLevel; label: string; activeClass: string; idleClass: string }[] = [
  { value: 'mild', label: 'Mild', activeClass: 'bg-toxic-lime text-dark-ink ring-2 ring-dark-ink', idleClass: 'bg-lime-soft text-deep-ink' },
  { value: 'spicy', label: 'Spicy', activeClass: 'bg-flame-amber text-dark-ink ring-2 ring-dark-ink', idleClass: 'bg-amber-soft text-deep-ink' },
  { value: 'savage', label: 'Savage', activeClass: 'bg-chili-red text-dark-ink ring-2 ring-dark-ink', idleClass: 'bg-chili-soft text-deep-ink' },
];

/**
 * Lobby & Custom Roast Deck built from screens/lobby-roast-deck/LobbyRoastDeck.html.
 */
export function LobbyScreen() {
  const roomCode = useGameStore((s) => s.roomCode);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const isMultiplayer = useGameStore((s) => s.isMultiplayer);
  const socketConnected = useGameStore((s) => s.socketConnected);
  const players = useGameStore((s) => s.players);
  const settings = useGameStore((s) => s.settings);
  const customRoastCount = useGameStore((s) => s.customRoastCount);

  const leaveRoom = useGameStore((s) => s.leaveRoom);
  const toggleMyReady = useGameStore((s) => s.toggleMyReady);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const addCustomRoast = useGameStore((s) => s.addCustomRoast);
  const startGame = useGameStore((s) => s.startGame);

  const { playPop, playDing, playWhoosh } = useSoundFx();

  const [copied, setCopied] = useState(false);
  const [promptText, setPromptText] = useState('');
  const [targetPlayerId, setTargetPlayerId] = useState('');
  const [secretAddedFlash, setSecretAddedFlash] = useState(false);

  const readyCount = players.filter((p) => p.isReady).length;
  const friends = players.filter((p) => p.id !== myPlayerId);
  const me = players.find((p) => p.id === myPlayerId);
  const isHost = me?.isHost ?? true;
  const canStart = !isMultiplayer || (isHost && players.length >= 2);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
    } catch {
      // Clipboard API can be unavailable on non-HTTPS origins; still show feedback
    }
    setCopied(true);
    playPop();
    setTimeout(() => setCopied(false), 1600);
  };

  const handleAddSecret = (e: FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) return;
    addCustomRoast(promptText, targetPlayerId || undefined);
    setPromptText('');
    setSecretAddedFlash(true);
    playDing();
    setTimeout(() => setSecretAddedFlash(false), 1800);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-gutter-md sm:p-gutter-lg max-w-7xl mx-auto gap-gutter-lg">
      {/* Top Bar */}
      <Card className="px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm sm:gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="ink-pill w-9 h-9 rounded-lg bg-flame-amber text-dark-ink flex items-center justify-center">
              <Flame className="w-5 h-5 fill-current" aria-hidden="true" />
            </span>
            <span className="font-headline text-headline-md text-deep-ink">Just Saying!</span>
          </div>

          <Tooltip content={copied ? 'Copied!' : 'Click to copy room code'}>
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label={`Copy room code ${roomCode}`}
              className="ink-pill bg-violet-soft px-4 py-1.5 rounded-full inline-flex items-center gap-gutter-sm cursor-pointer hover:-translate-y-0.5 transition-transform"
            >
              <span className="font-label text-label-sm text-ink-muted uppercase">Room</span>
              <span className="font-mono text-mono-md text-deep-ink">{roomCode}</span>
              {copied ? (
                <Check className="w-4 h-4 text-deep-ink" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4 text-deep-ink" aria-hidden="true" />
              )}
            </button>
          </Tooltip>

          <Badge tone="cream" mono>
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            {players.length} / 8 Players
          </Badge>

          {isMultiplayer && (
            <Badge tone={socketConnected ? 'lime' : 'soft-amber'}>
              <span
                className={cn(
                  'w-2 h-2 rounded-full',
                  socketConnected ? 'bg-dark-ink animate-pulse' : 'bg-chili-red'
                )}
              />
              {socketConnected ? 'Live' : 'Connecting'}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-gutter-sm">
          <TopControls />
          <Button
            variant="destructive"
            size="sm"
            className="px-4 py-2.5"
            onClick={() => {
              playWhoosh();
              leaveRoom();
            }}
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Leave</span>
          </Button>
        </div>
      </Card>

      {/* Main 65% / 35% Two-Column Grid */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start flex-1">
        {/* Left 8 cols: Player Grid + Inline Avatar Builder */}
        <section className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <Card className="p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-md">
              <h1 className="font-headline text-headline-md text-deep-ink">Squad Lineup</h1>
              <span className="font-label text-label-sm text-ink-muted">
                {readyCount} ready to roast
              </span>
            </header>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md">
              {players.map((player) => {
                const isMe = player.id === myPlayerId;
                return (
                  <Card
                    key={player.id}
                    tone={isMe ? 'violet' : 'surface'}
                    interactive={isMe}
                    onClick={
                      isMe
                        ? () => {
                            toggleMyReady();
                            playPop();
                          }
                        : undefined
                    }
                    className="p-gutter-md flex flex-col items-center gap-gutter-sm relative"
                    title={isMe ? 'Click to toggle Ready' : undefined}
                  >
                    {player.isHost && (
                      <Badge tone="amber" className="absolute -top-2.5 right-3 px-2.5 py-0.5">
                        <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                        HOST
                      </Badge>
                    )}

                    <DoodleAvatar avatar={player.avatar} size="md" />

                    <span className="font-title text-title-md text-deep-ink truncate max-w-full">
                      {player.name}
                      {isMe ? ' (You)' : ''}
                    </span>

                    <Badge tone={player.isReady ? 'lime' : 'cream'} className="px-3 py-0.5">
                      {player.isReady ? 'READY' : 'WAITING'}
                    </Badge>
                  </Card>
                );
              })}
            </div>
          </Card>

          <AvatarBuilder />
        </section>

        {/* Right 4 cols: Game Settings + Secret Roast Deck */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
          {/* (a) Game Settings */}
          <Card className="p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-deep-ink">Game Settings</h2>
              <SlidersHorizontal className="w-5 h-5 text-ink-muted" aria-hidden="true" />
            </header>

            {/* Rounds Slider */}
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-lg text-deep-ink">Rounds</span>
                <span className="font-mono text-mono-md text-primary tabular-nums">
                  {settings.rounds} {settings.rounds === 1 ? 'Round' : 'Rounds'}
                </span>
              </div>
              <Slider
                min={1}
                max={5}
                step={1}
                value={[settings.rounds]}
                onValueChange={([rounds]) => updateSettings({ rounds })}
                aria-label="Number of rounds"
              />
            </div>

            {/* Draw Time Pills */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-deep-ink">Draw Time</span>
              <div className="grid grid-cols-3 gap-gutter-sm">
                {DRAW_TIMES.map((sec) => {
                  const active = settings.drawTimeSec === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        updateSettings({ drawTimeSec: sec });
                        playPop();
                      }}
                      className={cn(
                        'ink-pill py-2 rounded font-mono text-mono-sm cursor-pointer transition-colors',
                        active ? 'bg-primary text-on-primary' : 'bg-warm-cream text-deep-ink'
                      )}
                    >
                      {sec}s
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Spice Level Selector */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-deep-ink">Spice Level</span>
              <div className="grid grid-cols-3 gap-gutter-sm">
                {SPICE_OPTIONS.map((option) => {
                  const active = settings.spiceLevel === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        updateSettings({ spiceLevel: option.value });
                        playPop();
                      }}
                      className={cn(
                        'ink-pill py-2 rounded font-label text-label-sm cursor-pointer transition-all',
                        active ? option.activeClass : option.idleClass
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* (b) Secret Roast Deck */}
          <Card className="p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-deep-ink">Secret Roast Deck</h2>
              <Badge tone={secretAddedFlash ? 'lime' : 'violet'} mono role="status">
                {secretAddedFlash
                  ? 'Added secretly!'
                  : `${customRoastCount} custom ${customRoastCount === 1 ? 'roast' : 'roasts'}`}
              </Badge>
            </header>

            <p className="font-body text-body-md text-ink-muted">
              Slip inside jokes into the blind deck. Nobody sees who wrote them.
            </p>

            <form onSubmit={handleAddSecret} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-deep-ink">Inside-joke prompt</span>
                <Input
                  value={promptText}
                  maxLength={80}
                  onChange={(e) => setPromptText(e.target.value)}
                  placeholder="e.g. Rohan's 4am Taco Bell order"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-deep-ink">
                  Target friend (optional)
                </span>
                <select
                  value={targetPlayerId}
                  onChange={(e) => setTargetPlayerId(e.target.value)}
                  className="ink-input bg-surface-card text-deep-ink rounded px-3 py-2.5 font-body text-body-md"
                >
                  <option value="">Any Friend</option>
                  {friends.map((friend) => (
                    <option key={friend.id} value={friend.id}>
                      {friend.name}
                    </option>
                  ))}
                </select>
              </label>

              <Button type="submit" variant="amber" className="w-full" disabled={!promptText.trim()}>
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Add Secretly</span>
              </Button>
            </form>
          </Card>
        </aside>
      </main>

      {/* Prominent Bottom CTA */}
      <footer className="w-full flex flex-wrap items-center justify-between gap-gutter-md">
        <span className="font-label text-label-sm text-ink-muted">
          Tip: Click your player card to toggle Ready status.
        </span>

        <Button
          variant="primary"
          size="lg"
          disabled={!canStart}
          className="w-full sm:w-auto min-w-72"
          onClick={() => {
            playDing();
            startGame();
          }}
        >
          <Play className="w-5 h-5 fill-current" aria-hidden="true" />
          <span>
            {!isHost && isMultiplayer
              ? 'Waiting for Host...'
              : isMultiplayer && players.length < 2
                ? 'Need 2+ Players'
                : 'Start Game'}
          </span>
        </Button>
      </footer>
    </div>
  );
}
