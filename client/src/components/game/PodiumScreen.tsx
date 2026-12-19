import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { Crown, Download, Home, Play, RotateCcw, Trophy } from 'lucide-react';
import type { GalleryEntry, Stroke } from '@shared/types';
import { useGameStore } from '../../store/useGameStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { renderCanvas } from '../../utils/strokeRender';
import { Badge, Button, Card, TopControls } from '../ui';
import { DoodleAvatar } from '../lobby';
import { ReplayModal } from './ReplayModal';

function MiniDrawing({ strokes }: { strokes: Stroke[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = 260;
    const height = 160;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderCanvas(ctx, strokes, null, width, height);
  }, [strokes]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-28 rounded border-2 border-dark-ink bg-white object-contain"
    />
  );
}

/**
 * End-of-Game Podium, Gallery of Shame (with stroke replays), & Shareable PNG Roast Card.
 * Built from screens/end-game-podium/EndGamePodium.html.
 */
export function PodiumScreen() {
  const roomCode = useGameStore((s) => s.roomCode);
  const players = useGameStore((s) => s.players);
  const settings = useGameStore((s) => s.settings);
  const gallery = useGameStore((s) => s.gallery);
  const playAgain = useGameStore((s) => s.playAgain);
  const leaveRoom = useGameStore((s) => s.leaveRoom);
  const { playDing, playPop } = useSoundFx();

  const roastCardRef = useRef<HTMLDivElement>(null);
  const [replayEntry, setReplayEntry] = useState<GalleryEntry | null>(null);
  const [downloading, setDownloading] = useState(false);

  const ranked = [...players].sort((a, b) => b.score - a.score);
  const first = ranked[0];
  const second = ranked[1];
  const third = ranked[2];
  const rest = ranked.slice(3);

  const speedDemon = [...players].sort((a, b) => b.streak - a.streak)[0] ?? first;
  const worstArtist = ranked[ranked.length - 1] ?? first;

  // Featured Roast Card picks the entry with the most total votes
  const topRoast =
    [...gallery].sort(
      (a, b) =>
        b.votes.coldest +
        b.votes.accurate +
        b.votes.picasso -
        (a.votes.coldest + a.votes.accurate + a.votes.picasso)
    )[0] ?? null;

  useEffect(() => {
    playDing();
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.55 },
      colors: ['#7C5CFF', '#FFAE00', '#B8FF00', '#FF4D4D'],
    });
  }, [playDing]);

  const handleDownloadCard = async () => {
    if (!roastCardRef.current || downloading) return;
    setDownloading(true);
    playPop();
    try {
      const dataUrl = await toPng(roastCardRef.current, { pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `just-saying-${roomCode.toLowerCase()}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-gutter-md sm:p-gutter-lg max-w-7xl mx-auto gap-gutter-lg">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="ink-pill w-10 h-10 rounded-lg bg-flame-amber text-dark-ink flex items-center justify-center">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-headline text-headline-lg text-deep-ink">Final Standings</h1>
            <p className="font-body text-body-md text-ink-muted">
              Room {roomCode} • {settings.rounds} {settings.rounds === 1 ? 'Round' : 'Rounds'} Complete
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {first && <Badge tone="soft-chili">🏆 Coldest Roaster: {first.name}</Badge>}
          {speedDemon && <Badge tone="soft-lime">⚡ Speed Demon: {speedDemon.name}</Badge>}
          {worstArtist && <Badge tone="soft-amber">🖍️ Needs Art Class: {worstArtist.name}</Badge>}
          <TopControls />
        </div>
      </header>

      {/* Main Grid: Podium + Gallery (Left 8 cols) & Shareable Roast Card (Right 4 cols) */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start flex-1">
        <section className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Stepped 1st / 2nd / 3rd Podium */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          >
            <Card large className="p-gutter-lg sm:p-gutter-xl relative overflow-hidden">
              <div className="grid grid-cols-3 gap-gutter-sm sm:gap-gutter-md items-end pt-gutter-md">
                {second ? (
                  <div className="flex flex-col items-center gap-gutter-sm">
                    <DoodleAvatar avatar={second.avatar} size="md" />
                    <span className="font-title text-title-md text-deep-ink text-center truncate max-w-full">
                      {second.name}
                    </span>
                    <span className="font-mono text-mono-sm text-ink-muted tabular-nums">
                      {second.score.toLocaleString()} pts
                    </span>
                    <div className="ink-card w-full h-28 bg-violet-soft rounded-t-xl rounded-b-none flex items-center justify-center">
                      <span className="font-headline text-headline-lg text-deep-ink">#2</span>
                    </div>
                  </div>
                ) : (
                  <div />
                )}

                {first && (
                  <div className="flex flex-col items-center gap-gutter-sm">
                    <Crown className="w-8 h-8 text-flame-amber fill-flame-amber" aria-label="1st place crown" />
                    <DoodleAvatar avatar={first.avatar} size="lg" />
                    <span className="font-headline text-headline-md text-deep-ink text-center truncate max-w-full">
                      {first.name}
                    </span>
                    <span className="font-mono text-mono-md text-primary tabular-nums">
                      {first.score.toLocaleString()} pts
                    </span>
                    <div className="ink-card w-full h-36 bg-flame-amber rounded-t-xl rounded-b-none flex items-center justify-center">
                      <span className="font-headline text-display-lg-mobile text-dark-ink">#1</span>
                    </div>
                  </div>
                )}

                {third ? (
                  <div className="flex flex-col items-center gap-gutter-sm">
                    <DoodleAvatar avatar={third.avatar} size="md" />
                    <span className="font-title text-title-md text-deep-ink text-center truncate max-w-full">
                      {third.name}
                    </span>
                    <span className="font-mono text-mono-sm text-ink-muted tabular-nums">
                      {third.score.toLocaleString()} pts
                    </span>
                    <div className="ink-card w-full h-24 bg-lime-soft rounded-t-xl rounded-b-none flex items-center justify-center">
                      <span className="font-headline text-headline-lg text-deep-ink">#3</span>
                    </div>
                  </div>
                ) : (
                  <div />
                )}
              </div>
            </Card>
          </motion.div>

          {/* Gallery of Shame */}
          <Card className="p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-deep-ink">Gallery of Shame</h2>
              <span className="font-label text-label-sm text-ink-muted">
                {gallery.length > 0 ? 'Tap any sketch to replay' : 'No sketches saved yet'}
              </span>
            </header>

            {gallery.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                {gallery.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playPop();
                      setReplayEntry(item);
                    }}
                    className="ink-card bg-warm-cream rounded-lg p-3 flex flex-col gap-2 text-left cursor-pointer hover:-translate-y-0.5 transition-transform"
                  >
                    <div className="relative">
                      <MiniDrawing strokes={item.strokes} />
                      <span className="ink-pill absolute bottom-2 right-2 w-7 h-7 rounded-full bg-toxic-lime text-dark-ink flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      </span>
                    </div>
                    <span className="font-label text-label-sm text-deep-ink line-clamp-1">
                      {item.prompt}
                    </span>
                    <span className="font-label text-label-sm text-ink-muted">
                      by {item.drawerName}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Card>

          {rest.length > 0 && (
            <Card className="p-gutter-md flex flex-col gap-gutter-sm">
              <h2 className="font-label text-label-lg text-ink-muted uppercase tracking-wide">
                Rest of the Squad
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                {rest.map((player, idx) => (
                  <div
                    key={player.id}
                    className="ink-pill bg-warm-cream rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-mono-sm text-ink-muted">#{idx + 4}</span>
                      <DoodleAvatar avatar={player.avatar} size="xs" />
                      <span className="font-label text-label-lg text-deep-ink truncate">
                        {player.name}
                      </span>
                    </div>
                    <span className="font-mono text-mono-sm text-deep-ink tabular-nums">
                      {player.score.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </section>

        {/* Right 4 cols: Shareable Vertical Roast Card + Actions */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
          <div
            ref={roastCardRef}
            className="ink-card bg-primary text-on-primary rounded-xl p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm uppercase tracking-wider">Just Saying!</span>
              <span className="font-mono text-mono-sm">{roomCode}</span>
            </div>

            <div className="ink-card bg-surface-card text-deep-ink rounded-lg p-gutter-md flex flex-col items-center gap-gutter-sm text-center">
              <Badge tone="amber">🔥 COLDEST BURN</Badge>
              {topRoast ? (
                <>
                  <MiniDrawing strokes={topRoast.strokes} />
                  <p className="font-title text-title-md text-deep-ink">
                    &ldquo;{topRoast.prompt}&rdquo;
                  </p>
                  <span className="font-label text-label-sm text-ink-muted">
                    Drawn by {topRoast.drawerName} • Roasting {topRoast.targetName}
                  </span>
                </>
              ) : (
                <p className="font-title text-title-md text-deep-ink py-6">
                  {first?.name ?? 'Champion'} took the crown!
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-on-primary">
              <span className="font-label text-label-sm">
                Champion: {first?.name ?? 'Winner'}
              </span>
              <span className="font-mono text-mono-sm">
                {(first?.score ?? 0).toLocaleString()} PTS
              </span>
            </div>
          </div>

          <Button
            variant="secondary"
            size="lg"
            className="w-full"
            disabled={downloading}
            onClick={handleDownloadCard}
          >
            <Download className="w-5 h-5" aria-hidden="true" />
            <span>{downloading ? 'Exporting PNG...' : 'Download Roast Card'}</span>
          </Button>

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              playPop();
              playAgain();
            }}
          >
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            <span>Play Again</span>
          </Button>

          <Button
            variant="surface"
            size="md"
            className="w-full"
            onClick={() => {
              playPop();
              leaveRoom();
            }}
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Button>
        </aside>
      </main>

      <ReplayModal entry={replayEntry} onClose={() => setReplayEntry(null)} />
    </div>
  );
}
