import { Dices, Eye, Glasses, Shapes, Smile } from 'lucide-react';
import {
  AVATAR_ACCESSORIES,
  AVATAR_COLORS,
  AVATAR_EYES,
  AVATAR_MOUTHS,
  AVATAR_SHAPES,
  cycleOption,
} from '../../data/mockLobby';
import { useGameStore } from '../../store/useGameStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { Button, Card, Tooltip } from '../ui';
import { DoodleAvatar } from './DoodleAvatar';
import { cn } from '../../lib/utils';

/**
 * Inline goofy Doodle Avatar customizer shown inside the Lobby screen.
 */
export function AvatarBuilder() {
  const avatar = useGameStore((s) => s.myAvatar);
  const setMyAvatar = useGameStore((s) => s.setMyAvatar);
  const randomizeMyAvatar = useGameStore((s) => s.randomizeMyAvatar);
  const { playPop } = useSoundFx();

  const update = (patch: Partial<typeof avatar>) => {
    setMyAvatar({ ...avatar, ...patch });
    playPop();
  };

  return (
    <Card className="p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-lg">
      <div className="flex items-center gap-gutter-md">
        <DoodleAvatar avatar={avatar} size="lg" />
        <div className="flex flex-col gap-1">
          <h2 className="font-title text-title-md text-deep-ink">Avatar Builder</h2>
          <p className="font-body text-body-md text-ink-muted">
            Customize your doodle before tip-off.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-gutter-sm">
        <Button
          variant="surface"
          size="sm"
          onClick={() => update({ shape: cycleOption(AVATAR_SHAPES, avatar.shape) })}
        >
          <Shapes className="w-4 h-4" aria-hidden="true" />
          <span>Shape</span>
        </Button>

        <Button
          variant="surface"
          size="sm"
          onClick={() => update({ eyes: cycleOption(AVATAR_EYES, avatar.eyes) })}
        >
          <Eye className="w-4 h-4" aria-hidden="true" />
          <span>Eyes</span>
        </Button>

        <Button
          variant="surface"
          size="sm"
          onClick={() => update({ mouth: cycleOption(AVATAR_MOUTHS, avatar.mouth) })}
        >
          <Smile className="w-4 h-4" aria-hidden="true" />
          <span>Mouth</span>
        </Button>

        <Button
          variant="surface"
          size="sm"
          onClick={() =>
            update({ accessory: cycleOption(AVATAR_ACCESSORIES, avatar.accessory) })
          }
        >
          <Glasses className="w-4 h-4" aria-hidden="true" />
          <span>Accessory</span>
        </Button>

        <Tooltip content="Shuffle random doodle">
          <Button
            variant="secondary"
            size="sm"
            className="w-9 h-9 p-0"
            onClick={() => {
              randomizeMyAvatar();
              playPop();
            }}
            aria-label="Randomize doodle avatar"
          >
            <Dices className="w-4 h-4" />
          </Button>
        </Tooltip>

        <div className="flex items-center gap-1.5 pl-gutter-xs" role="group" aria-label="Avatar colors">
          {AVATAR_COLORS.map((hex) => {
            const active = avatar.color === hex;
            return (
              <button
                key={hex}
                type="button"
                aria-label={`Set avatar color ${hex}`}
                aria-pressed={active}
                style={{ backgroundColor: hex }}
                onClick={() => update({ color: hex })}
                className={cn(
                  'w-7 h-7 rounded-full border-2 border-dark-ink cursor-pointer transition-transform duration-press hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet',
                  active && 'ring-2 ring-electric-violet ring-offset-2 scale-110'
                )}
              />
            );
          })}
        </div>
      </div>
    </Card>
  );
}
