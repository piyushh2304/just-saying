import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, Sparkles, UserCheck, Zap } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { Button, Card, Input } from '../ui';

/**
 * Right-column Live Guessing Chat matching screens/active-game/ActiveGame.html.
 * Supports normal guesses, yellow "So close!" hints, Toxic Lime "+points" pills,
 * and local solo test helpers until Step 6 multiplayer is wired.
 */
export function GuessChat() {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const chatMessages = useGameStore((s) => s.chatMessages);
  const isMultiplayer = useGameStore((s) => s.isMultiplayer);
  const drawerId = useGameStore((s) => s.drawerId);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const phase = useGameStore((s) => s.phase);
  const submitGuess = useGameStore((s) => s.submitGuess);
  const simulateFriendGuess = useGameStore((s) => s.simulateFriendGuess);
  const toggleLocalRole = useGameStore((s) => s.toggleLocalRole);

  const { playPop, playDing, playWhoosh } = useSoundFx();
  const isDrawer = drawerId === myPlayerId;

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatMessages.length]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const outcome = submitGuess(text);
    setText('');

    if (outcome === 'correct') playDing();
    else if (outcome === 'close') playWhoosh();
    else playPop();
  };

  return (
    <Card className="p-gutter-md flex flex-col justify-between gap-gutter-sm min-h-[340px] lg:min-h-0">
      <div className="flex flex-col gap-gutter-sm flex-1 min-h-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-label text-label-lg text-ink-muted uppercase tracking-wide">
            Live Guesses
          </h2>
          {!isMultiplayer && (
            <button
              type="button"
              onClick={() => {
                toggleLocalRole();
                playPop();
              }}
              className="font-label text-label-sm text-primary hover:underline cursor-pointer"
              title="Switch between Drawer and Guesser to test local guessing"
            >
              {isDrawer ? 'Test as Guesser' : 'Back to Drawer'}
            </button>
          )}
        </div>

        {/* Scrollable Message Stream */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto pr-1 flex flex-col gap-gutter-sm max-h-[320px] lg:max-h-[420px]"
        >
          {chatMessages.map((msg) => {
            if (msg.type === 'close') {
              return (
                <div
                  key={msg.id}
                  className="ink-pill bg-flame-amber text-dark-ink rounded-lg px-3 py-2 flex items-center gap-1.5"
                >
                  <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-lg">{msg.text}</span>
                </div>
              );
            }

            if (msg.type === 'correct') {
              return (
                <div
                  key={msg.id}
                  className="ink-pill bg-toxic-lime text-dark-ink rounded-lg px-3 py-2 flex items-center justify-between gap-1"
                >
                  <span className="font-label text-label-lg">{msg.text}</span>
                  {msg.points !== undefined && (
                    <span className="font-mono text-mono-sm tabular-nums">+{msg.points}</span>
                  )}
                </div>
              );
            }

            if (msg.type === 'system') {
              return (
                <div
                  key={msg.id}
                  className="bg-violet-soft text-deep-ink rounded-lg px-3 py-1.5 border-2 border-dark-ink font-label text-label-sm"
                >
                  {msg.text}
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className="bg-warm-cream rounded-lg px-3 py-2 border-2 border-dark-ink"
              >
                <span className="font-label text-label-sm text-primary">{msg.playerName}: </span>
                <span className="font-body text-body-md text-deep-ink">{msg.text}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Local Solo Helpers + Guess Input */}
      <div className="flex flex-col gap-gutter-xs pt-2 border-t-2 border-cream-muted">
        {!isMultiplayer && phase === 'DRAWING' && (
          <Button
            variant="surface"
            size="sm"
            className="w-full"
            onClick={() => {
              simulateFriendGuess();
              playDing();
            }}
          >
            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Simulate Friend Guess</span>
          </Button>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label className="sr-only" htmlFor="guess-input">
            Type your guess
          </label>
          <Input
            id="guess-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={isDrawer ? 'Chat with guessers...' : 'Type your guess...'}
            className="flex-1 min-w-0 py-2"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            className="w-10 h-10 p-0 shrink-0"
            aria-label="Send guess"
          >
            {isDrawer ? <Sparkles className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          </Button>
        </form>
      </div>
    </Card>
  );
}
