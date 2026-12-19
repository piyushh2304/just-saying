import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { BurnVoteCategory, Stroke } from '@shared/types';
import { useCanvasStore } from '../../store/useCanvasStore';
import { useGameStore } from '../../store/useGameStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { renderCanvas } from '../../utils/strokeRender';
import { Badge, Button, Card } from '../ui';
import { cn } from '../../lib/utils';

const VOTE_OPTIONS: {
  id: BurnVoteCategory;
  label: string;
  bgClass: string;
  badgeClass: string;
}[] = [
  { id: 'coldest', label: '🔥 Coldest Burn', bgClass: 'bg-chili-soft', badgeClass: 'bg-chili-red text-dark-ink' },
  { id: 'picasso', label: '🎨 Picasso', bgClass: 'bg-violet-soft', badgeClass: 'bg-surface-card text-deep-ink' },
  { id: 'accurate', label: '😂 Too Accurate', bgClass: 'bg-amber-soft', badgeClass: 'bg-flame-amber text-dark-ink' },
];

function DrawingSnapshot({ strokes }: { strokes: Stroke[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = 560;
    const height = 360;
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
      className="w-full h-auto max-h-[300px] rounded-lg bg-white border-2 border-dark-ink object-contain"
      aria-label="Finished round drawing"
    />
  );
}

/**
 * Round Reveal & Burn Vote Screen built from screens/round-reveal/RoundRevealBurnVote.html.
 */
export function RoundRevealScreen() {
  const reveal = useGameStore((s) => s.reveal);
  const myBurnVote = useGameStore((s) => s.myBurnVote);
  const timeLeft = useGameStore((s) => s.timeLeft);
  const castBurnVote = useGameStore((s) => s.castBurnVote);
  const advanceAfterReveal = useGameStore((s) => s.advanceAfterReveal);
  const isMultiplayer = useGameStore((s) => s.isMultiplayer);
  const strokes = useCanvasStore((s) => s.strokes);
  const { playPop } = useSoundFx();

  if (!reveal) return null;

  const totalRevealWait = 6;
  const pct = Math.max(0, Math.min(100, (timeLeft / totalRevealWait) * 100));

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-gutter-md sm:p-gutter-lg max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="w-full"
      >
        <Card large className="p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          {/* Revealed Phrase Header */}
          <header className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Badge tone="amber">ROAST REVEALED</Badge>
                <Badge tone="soft-amber">🎯 Roasting: {reveal.targetName}</Badge>
              </div>
              <h1 className="font-headline text-headline-lg text-deep-ink">
                &ldquo;{reveal.prompt}&rdquo;
              </h1>
            </div>

            <Badge tone="violet">Drawn by {reveal.drawerName}</Badge>
          </header>

          {/* Drawing Snapshot + Round Score Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-stretch">
            <Card className="md:col-span-7 p-gutter-sm flex items-center justify-center bg-white">
              <DrawingSnapshot strokes={strokes} />
            </Card>

            <Card tone="cream" className="md:col-span-5 p-gutter-md flex flex-col justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-deep-ink">Round Points</h2>
              <div className="flex flex-col gap-gutter-sm">
                {reveal.scores.map((entry) => (
                  <div
                    key={entry.playerId}
                    className={cn(
                      'ink-pill rounded-lg px-3 py-2 flex items-center justify-between',
                      entry.isFirstGuess
                        ? 'bg-toxic-lime text-dark-ink'
                        : entry.isDrawer
                          ? 'bg-violet-soft text-deep-ink'
                          : 'bg-surface-card text-deep-ink'
                    )}
                  >
                    <span className="font-label text-label-lg truncate">
                      {entry.playerName}
                      {entry.isFirstGuess ? ' (1st guess)' : entry.isDrawer ? ' (Artist)' : ''}
                    </span>
                    <span
                      className={cn(
                        'font-mono text-mono-md tabular-nums',
                        entry.delta === 0 && !entry.isFirstGuess ? 'text-ink-muted' : ''
                      )}
                    >
                      +{entry.delta}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Three Interactive Burn Vote Buttons */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md" aria-label="Burn Vote">
            {VOTE_OPTIONS.map((opt) => {
              const selected = myBurnVote === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    castBurnVote(opt.id);
                    playPop();
                  }}
                  className={cn(
                    'ink-btn rounded-xl px-5 py-4 flex items-center justify-between gap-2 cursor-pointer text-deep-ink',
                    opt.bgClass,
                    selected && 'ring-2 ring-dark-ink'
                  )}
                >
                  <span className="font-title text-title-md">{opt.label}</span>
                  <span
                    className={cn(
                      'ink-pill px-3 py-0.5 rounded-full font-mono text-mono-sm tabular-nums',
                      opt.badgeClass
                    )}
                  >
                    {reveal.votes[opt.id]}
                  </span>
                </button>
              );
            })}
          </section>

          {/* Next Turn Countdown Bar */}
          <footer className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-sm text-ink-muted">
                {reveal.nextDrawerName
                  ? `Next turn in ${timeLeft}s...`
                  : `Final podium in ${timeLeft}s...`}
              </span>
              <div className="flex items-center gap-gutter-sm">
                <span className="font-mono text-mono-sm text-deep-ink">
                  {reveal.nextDrawerName
                    ? `${reveal.nextDrawerName} is up next`
                    : 'Match complete!'}
                </span>
                {!isMultiplayer && (
                  <Button variant="surface" size="sm" onClick={advanceAfterReveal}>
                    <span>Continue</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>

            <div className="w-full h-3 rounded-full bg-cream-muted border-2 border-dark-ink overflow-hidden">
              <div
                className="h-full bg-toxic-lime border-r-2 border-dark-ink transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </footer>
        </Card>
      </motion.div>
    </div>
  );
}
