import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Send } from 'lucide-react';
import type { ReactionEmoji } from '@shared/types';
import { useGameStore } from '../../store/useGameStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { Button, Card, Input } from '../ui';
import { cn } from '../../lib/utils';

const REACTION_EMOJIS: ReactionEmoji[] = ['🔥', '💀', '😭', '🧊', '🧢', '📸'];

/**
 * Floating emoji reactions & anonymous text roasts rising across the canvas
 * without blocking drawing strokes (pointer-events-none).
 */
export function ReactionOverlay() {
  const reactions = useGameStore((s) => s.reactions);
  const floatingRoasts = useGameStore((s) => s.floatingRoasts);

  return (
    <div
      className="pointer-events-none select-none absolute inset-0 z-20 overflow-hidden"
      aria-hidden="true"
    >
      {/* Anonymous Floating Text Roasts */}
      <AnimatePresence>
        {floatingRoasts.map((roast) => (
          <motion.div
            key={roast.id}
            initial={{ opacity: 0, y: 20, scale: 0.85 }}
            animate={{ opacity: [0, 1, 1, 0], y: -270, scale: [0.92, 1.03, 1] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 3.3, ease: [0.2, 0.8, 0.2, 1] }}
            style={{ left: `${roast.xPercent}%` }}
            className="ink-pill -translate-x-1/2 absolute bottom-4 max-w-[260px] bg-flame-amber text-dark-ink rounded-full px-3.5 py-1.5 flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A2E]"
          >
            <span className="text-sm shrink-0">🔥</span>
            <span className="font-label text-label-sm truncate">{roast.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Emoji Reaction Bursts */}
      <div className="absolute bottom-4 right-6 w-24 h-56 overflow-visible">
        <AnimatePresence>
          {reactions.map((item) => (
            <motion.span
              key={item.id}
              initial={{ opacity: 0, y: 12, x: item.xOffset, scale: 0.6 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: -155,
                x: item.xOffset * 1.3,
                scale: [0.7, 1.15, 1],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.35, ease: [0.2, 0.8, 0.2, 1] }}
              className="absolute bottom-0 right-2 text-3xl drop-shadow-[2px_2px_0px_#1A1A2E]"
            >
              {item.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

/**
 * Slim vertical Burn Meter beside the canvas that heats up as reactions & roasts fly in.
 */
export function BurnMeter() {
  const burnMeter = useGameStore((s) => s.burnMeter);
  const isHot = burnMeter >= 75;

  return (
    <Card className="rounded-full w-12 py-3 px-1.5 flex flex-col items-center justify-between gap-2 shrink-0">
      <Flame
        className={cn(
          'w-5 h-5 fill-current transition-transform',
          isHot ? 'text-chili-red scale-110' : 'text-flame-amber'
        )}
        aria-label="Burn meter"
      />
      <div className="w-4 flex-1 rounded-full bg-cream-muted border-2 border-dark-ink flex flex-col justify-end overflow-hidden">
        <div
          className={cn(
            'w-full border-t-2 border-dark-ink transition-all duration-300',
            isHot ? 'bg-chili-red' : 'bg-flame-amber'
          )}
          style={{ height: `${burnMeter}%` }}
        />
      </div>
      <span className="font-mono text-mono-sm text-deep-ink tabular-nums">{burnMeter}%</span>
    </Card>
  );
}

/**
 * Quick spectator reaction pill bar below the canvas.
 */
export function ReactionBar() {
  const sendReaction = useGameStore((s) => s.sendReaction);
  const { playPop } = useSoundFx();

  return (
    <Card
      className="rounded-full px-3 py-1.5 flex items-center gap-1"
      role="group"
      aria-label="Quick reactions"
    >
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => {
            sendReaction(emoji);
            playPop();
          }}
          className="w-9 h-9 rounded-full hover:bg-warm-cream active:scale-90 flex items-center justify-center text-title-md cursor-pointer transition-transform"
          aria-label={`React with ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </Card>
  );
}

/**
 * Anonymous live roast input — broadcasts floating speech bubbles across everyone's canvas.
 */
export function AnonymousRoastBar() {
  const [text, setText] = useState('');
  const sendAnonymousRoast = useGameStore((s) => s.sendAnonymousRoast);
  const { playWhoosh } = useSoundFx();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendAnonymousRoast(text);
    setText('');
    playWhoosh();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-gutter-xs flex-1 min-w-[220px]"
    >
      <label className="sr-only" htmlFor="anon-roast-input">
        Drop an anonymous roast
      </label>
      <Input
        id="anon-roast-input"
        value={text}
        maxLength={70}
        onChange={(e) => setText(e.target.value)}
        placeholder="🔥 Drop an anonymous roast..."
        className="flex-1 min-w-0 py-2 text-body-md"
      />
      <Button
        type="submit"
        variant="amber"
        size="sm"
        className="h-10 px-3 shrink-0"
        disabled={!text.trim()}
        aria-label="Send anonymous roast"
      >
        <Send className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">Roast</span>
      </Button>
    </form>
  );
}
