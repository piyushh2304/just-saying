import { ArrowLeft, Flame } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { maskPhrase } from '../../utils/gameHelpers';
import { Badge, Button, Card, TopControls } from '../ui';
import { cn } from '../../lib/utils';

/**
 * Compact Top Bar for Active Game: Round badge, pulsing Flame Timer, masked/full hint,
 * target friend pill, and utility controls.
 */
export function TopBar() {
  const currentRound = useGameStore((s) => s.currentRound);
  const totalRounds = useGameStore((s) => s.settings.rounds);
  const timeLeft = useGameStore((s) => s.timeLeft);
  const totalTime = useGameStore((s) => s.totalTime);
  const phase = useGameStore((s) => s.phase);
  const isMultiplayer = useGameStore((s) => s.isMultiplayer);
  const activePrompt = useGameStore((s) => s.activePrompt);
  const serverMaskedHint = useGameStore((s) => s.maskedHint);
  const revealedIndices = useGameStore((s) => s.revealedIndices);
  const drawerId = useGameStore((s) => s.drawerId);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const targetPlayerId = useGameStore((s) => s.targetPlayerId);
  const players = useGameStore((s) => s.players);
  const leaveRoom = useGameStore((s) => s.leaveRoom);

  const isDrawer = drawerId === myPlayerId;
  const targetName = players.find((p) => p.id === targetPlayerId)?.name ?? 'Friend';
  const isDanger = phase === 'DRAWING' && timeLeft <= 10;
  const timerPct = totalTime > 0 ? Math.max(0, Math.min(100, (timeLeft / totalTime) * 100)) : 0;

  const isFullReveal = isDrawer || phase === 'ROUND_END' || phase === 'BURN_VOTE';

  const displayHint =
    isMultiplayer && !isDrawer && phase === 'DRAWING'
      ? serverMaskedHint || '_ _ _ _   _ _ _ _'
      : !activePrompt
        ? '_ _ _ _   _ _ _ _'
        : isFullReveal
          ? activePrompt
          : maskPhrase(activePrompt, revealedIndices);

  const maskedWords = !isFullReveal ? displayHint.split('   ') : [];

  return (
    <Card className="px-gutter-md sm:px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
      {/* Left: Back/Leave + Round Badge + Pulsing Flame Timer */}
      <div className="flex flex-wrap items-center gap-gutter-sm sm:gap-gutter-md">
        <Button variant="surface" size="sm" onClick={leaveRoom} aria-label="Exit to home">
          <ArrowLeft className="w-4 h-4" />
        </Button>

        <Badge tone="violet" mono>
          Round {currentRound}/{totalRounds}
        </Badge>

        <div className="flex items-center gap-gutter-sm">
          <div
            className={cn(
              'ink-pill px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 transition-colors',
              isDanger ? 'bg-chili-red text-dark-ink animate-pulse' : 'bg-flame-amber text-dark-ink'
            )}
          >
            <Flame className="w-4 h-4 fill-current" aria-hidden="true" />
            <span className="font-mono text-mono-md tabular-nums">{timeLeft}s</span>
          </div>

          <div className="w-24 h-3 rounded-full bg-cream-muted border-2 border-dark-ink overflow-hidden hidden sm:block">
            <div
              className={cn(
                'h-full transition-all duration-300',
                isDanger ? 'bg-chili-red' : 'bg-flame-amber'
              )}
              style={{ width: `${timerPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Center: Prominent Hint Pill */}
      <div className="ink-pill bg-warm-cream px-4 py-1.5 rounded-full flex flex-wrap items-center justify-center gap-gutter-sm max-w-full">
        {isFullReveal ? (
          <span className="font-title text-title-md text-deep-ink text-center">
            {displayHint}
          </span>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-1.5 font-mono text-mono-md sm:text-mono-lg text-deep-ink">
            {maskedWords.map((word, wordIdx) => (
              <span key={wordIdx} className="inline-flex items-center gap-[3px] whitespace-nowrap">
                {word.split(' ').map((ch, charIdx) => (
                  <span key={charIdx}>{ch}</span>
                ))}
              </span>
            ))}
          </div>
        )}
        <Badge tone="soft-amber">🎯 {targetName}</Badge>
      </div>

      {/* Right: Audio & Theme Controls */}
      <TopControls />
    </Card>
  );
}
