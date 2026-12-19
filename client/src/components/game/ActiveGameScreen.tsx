import { useEffect } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { DrawingBoard, Toolbar } from '../canvas';
import { Button, Card } from '../ui';
import { AnonymousRoastBar, BurnMeter, ReactionBar, ReactionOverlay } from './ReactionOverlay';
import { GuessChat } from './GuessChat';
import { PodiumScreen } from './PodiumScreen';
import { PromptPickerModal } from './PromptPickerModal';
import { RoundRevealScreen } from './RoundRevealScreen';
import { Scoreboard } from './Scoreboard';
import { TopBar } from './TopBar';

/**
 * Active Game Screen orchestrating:
 * PICKING_PROMPT -> DRAWING -> BURN_VOTE (RoundRevealScreen) -> GAME_OVER (PodiumScreen).
 */
export function ActiveGameScreen() {
  const phase = useGameStore((s) => s.phase);
  const isMultiplayer = useGameStore((s) => s.isMultiplayer);
  const timeLeft = useGameStore((s) => s.timeLeft);
  const drawerId = useGameStore((s) => s.drawerId);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const endTurnEarly = useGameStore((s) => s.endTurnEarly);

  const { playTick, playBuzzer } = useSoundFx();
  const isDrawer = drawerId === myPlayerId;

  // 1-second local countdown loop (disabled in multiplayer where server is authoritative)
  useEffect(() => {
    if (isMultiplayer) return;
    if (phase !== 'PICKING_PROMPT' && phase !== 'DRAWING' && phase !== 'BURN_VOTE') return;
    const id = window.setInterval(() => {
      tickTimer();
    }, 1000);
    return () => window.clearInterval(id);
  }, [isMultiplayer, phase, tickTimer]);

  // Audio cues for final 10 seconds & buzzer
  useEffect(() => {
    if (phase === 'DRAWING' && timeLeft > 0 && timeLeft <= 10) {
      playTick();
    } else if (phase === 'BURN_VOTE' && timeLeft === 6) {
      playBuzzer();
    }
  }, [phase, timeLeft, playTick, playBuzzer]);

  if (phase === 'GAME_OVER') {
    return <PodiumScreen />;
  }

  if (phase === 'BURN_VOTE' || phase === 'ROUND_END') {
    return <RoundRevealScreen />;
  }

  return (
    <div className="min-h-screen flex flex-col p-gutter-sm sm:p-gutter-md max-w-[1440px] mx-auto gap-gutter-md">
      <TopBar />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[220px_1fr_280px] gap-gutter-md items-stretch">
        <Scoreboard />

        <section className="flex flex-col gap-gutter-md min-w-0">
          <div className="flex-1 flex items-stretch gap-gutter-sm min-h-[380px] sm:min-h-[480px]">
            <div className="relative flex-1 min-w-0">
              <DrawingBoard readOnly={!isDrawer || phase !== 'DRAWING'} className="h-full" />
              <ReactionOverlay />
            </div>

            <BurnMeter />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            {isDrawer ? (
              <Toolbar />
            ) : (
              <Card className="px-4 py-2.5 flex items-center gap-2">
                <span className="font-label text-label-sm text-ink-muted">
                  Guesser mode — type your guess on the right!
                </span>
              </Card>
            )}

            <div className="flex flex-wrap items-center gap-gutter-sm flex-1 min-w-[280px]">
              <AnonymousRoastBar />
              <ReactionBar />
              {!isMultiplayer && phase === 'DRAWING' && (
                <Button variant="surface" size="sm" onClick={endTurnEarly}>
                  End Turn
                </Button>
              )}
            </div>
          </div>
        </section>

        <GuessChat />
      </main>

      <PromptPickerModal />
    </div>
  );
}
