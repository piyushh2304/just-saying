import { CheckCircle2, Pencil } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { Badge, Card } from '../ui';
import { DoodleAvatar } from '../lobby';
import { cn } from '../../lib/utils';

/**
 * Left-column player leaderboard showing live scores, current drawer pencil,
 * win streaks, and Toxic Lime guessed highlights.
 */
export function Scoreboard() {
  const players = useGameStore((s) => s.players);
  const drawerId = useGameStore((s) => s.drawerId);
  const myPlayerId = useGameStore((s) => s.myPlayerId);

  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <Card className="p-gutter-md flex flex-col gap-gutter-sm">
      <h2 className="font-label text-label-lg text-ink-muted uppercase tracking-wide px-1">
        Scoreboard
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-gutter-sm">
        {sorted.map((player) => {
          const isDrawer = player.id === drawerId;
          const isMe = player.id === myPlayerId;

          return (
            <div
              key={player.id}
              className={cn(
                'ink-pill rounded-lg p-2 flex items-center justify-between gap-2 transition-colors',
                player.hasGuessed
                  ? 'bg-toxic-lime text-dark-ink'
                  : isDrawer
                    ? 'bg-violet-soft text-deep-ink'
                    : 'bg-surface-card text-deep-ink'
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <DoodleAvatar avatar={player.avatar} size="sm" />
                <div className="flex flex-col min-w-0">
                  <span className="font-label text-label-lg leading-tight truncate">
                    {player.name}
                    {isMe ? ' (You)' : ''}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-mono-sm tabular-nums',
                      player.hasGuessed ? 'text-dark-ink' : 'text-ink-muted'
                    )}
                  >
                    {player.score.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {player.streak >= 2 && (
                  <Badge tone="cream" className="px-1.5 py-0.5 text-label-sm">
                    🔥{player.streak}
                  </Badge>
                )}
                {isDrawer && (
                  <Pencil className="w-4 h-4 text-primary" aria-label="Currently drawing" />
                )}
                {!isDrawer && player.hasGuessed && (
                  <CheckCircle2 className="w-4 h-4 text-dark-ink" aria-label="Guessed correctly" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
