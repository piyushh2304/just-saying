import { useMemo, useState, type FormEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import type { SpiceLevel } from '@shared/types';
import { getPromptChoicesForTarget } from '../../data/roastPrompts';
import { useGameStore } from '../../store/useGameStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { Badge, Button, Input } from '../ui';
import { DoodleAvatar } from '../lobby';
import { cn } from '../../lib/utils';

const SPICE_CARD_STYLE: Record<
  SpiceLevel,
  { badgeTone: 'lime' | 'amber' | 'chili'; bgClass: string; caption: string }
> = {
  mild: {
    badgeTone: 'lime',
    bgClass: 'bg-surface-card hover:bg-lime-soft',
    caption: 'Easy warm-up • +100 bonus',
  },
  spicy: {
    badgeTone: 'amber',
    bgClass: 'bg-amber-soft',
    caption: 'Crowd favorite • +200 bonus',
  },
  savage: {
    badgeTone: 'chili',
    bgClass: 'bg-surface-card hover:bg-chili-soft',
    caption: 'Maximum burn • +350 bonus',
  },
};

/**
 * Prompt Picker Modal built from screens/prompt-picker/PromptPickerModal.html.
 * Lets the drawer choose which friend to roast + pick Mild/Spicy/Savage or write a custom roast.
 */
export function PromptPickerModal() {
  const phase = useGameStore((s) => s.phase);
  const players = useGameStore((s) => s.players);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const drawerId = useGameStore((s) => s.drawerId);
  const isMultiplayer = useGameStore((s) => s.isMultiplayer);
  const serverPromptChoices = useGameStore((s) => s.promptChoices);
  const customRoasts = useGameStore((s) => s.customRoasts);
  const timeLeft = useGameStore((s) => s.timeLeft);
  const selectPrompt = useGameStore((s) => s.selectPrompt);
  const promptPack = useSettingsStore((s) => s.promptPack);
  const { playPop, playWhoosh } = useSoundFx();

  const isDrawer = drawerId === myPlayerId;
  const drawerName = players.find((p) => p.id === drawerId)?.name ?? 'Artist';

  const friends = useMemo(
    () => players.filter((p) => p.id !== myPlayerId),
    [players, myPlayerId]
  );

  const [selectedTargetId, setSelectedTargetId] = useState(friends[0]?.id ?? myPlayerId);
  const [customInput, setCustomInput] = useState('');

  const targetPlayer = friends.find((f) => f.id === selectedTargetId) ?? friends[0] ?? players[0];

  const promptChoices = useMemo(() => {
    if (isMultiplayer && serverPromptChoices.length > 0 && selectedTargetId === friends[0]?.id) {
      return serverPromptChoices;
    }
    return getPromptChoicesForTarget(
      targetPlayer?.name ?? 'Friend',
      targetPlayer?.id ?? myPlayerId,
      customRoasts,
      promptPack
    );
  }, [
    isMultiplayer,
    serverPromptChoices,
    selectedTargetId,
    friends,
    targetPlayer?.name,
    targetPlayer?.id,
    myPlayerId,
    customRoasts,
    promptPack,
  ]);

  const isOpen = phase === 'PICKING_PROMPT';
  const progressPct = Math.max(0, Math.min(100, (timeLeft / 15) * 100));

  const handleSelect = (text: string, spice: SpiceLevel) => {
    playWhoosh();
    selectPrompt(text, spice, targetPlayer?.id ?? myPlayerId);
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    handleSelect(customInput.trim(), 'spicy');
    setCustomInput('');
  };

  return (
    <Dialog.Root open={isOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-dark-ink/50" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md overflow-y-auto">
          <Dialog.Content
            onEscapeKeyDown={(e) => e.preventDefault()}
            onPointerDownOutside={(e) => e.preventDefault()}
            asChild
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              className="ink-card-lg w-full max-w-3xl bg-surface-card text-deep-ink rounded-xl p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg focus:outline-none my-auto"
            >
              {/* Header & 15s Countdown Bar */}
              <header className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="ink-pill w-10 h-10 rounded-lg bg-flame-amber text-dark-ink flex items-center justify-center">
                      <Flame className="w-5 h-5 fill-current" aria-hidden="true" />
                    </span>
                    <Dialog.Title className="font-headline text-headline-lg text-deep-ink">
                      Pick a Word or Custom Roast!
                    </Dialog.Title>
                  </div>

                  <Badge tone="soft-chili" mono>
                    {timeLeft}s
                  </Badge>
                </div>

                <Dialog.Description className="sr-only">
                  Select a friend to roast and choose a prompt card or write your own.
                </Dialog.Description>

                <div className="w-full h-3.5 rounded-full bg-cream-muted border-2 border-dark-ink overflow-hidden">
                  <div
                    className="h-full bg-flame-amber border-r-2 border-dark-ink transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </header>

              {/* Waiting State for Non-Drawers in Multiplayer */}
              {!isDrawer ? (
                <div className="py-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
                  <p className="font-headline text-headline-md text-deep-ink">
                    {drawerName} is picking someone to roast...
                  </p>
                  <p className="font-body text-body-md text-ink-muted">
                    Get ready to guess!
                  </p>
                </div>
              ) : (
                <>
                  {/* Three Selectable Random Word Cards */}
                  <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
                    {promptChoices.map((option) => {
                      const style = SPICE_CARD_STYLE[option.spice];
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => handleSelect(option.text, option.spice)}
                          className={cn(
                            'ink-card rounded-lg p-gutter-md flex flex-col justify-between text-left gap-gutter-md cursor-pointer transition-transform duration-press hover:-translate-x-0.5 hover:-translate-y-0.5',
                            style.bgClass
                          )}
                        >
                          <Badge tone={style.badgeTone}>
                            {(option.category ?? option.spice).toUpperCase()}
                          </Badge>
                          <p className="font-title text-title-md text-deep-ink">{option.text}</p>
                          <span className="font-label text-label-sm text-ink-muted">
                            {option.isCustomRoast ? 'Custom roast • +250 bonus' : style.caption}
                          </span>
                        </button>
                      );
                    })}
                  </section>

                  {/* Target Friend Chips + Custom-Only Roast Input */}
                  <section className="pt-gutter-sm border-t-2 border-cream-muted flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-label text-label-sm text-ink-muted">
                        Custom roast only — pick who to roast &amp; write your own:
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      {friends.map((friend) => {
                        const active = friend.id === targetPlayer?.id;
                        return (
                          <button
                            key={friend.id}
                            type="button"
                            onClick={() => {
                              setSelectedTargetId(friend.id);
                              playPop();
                            }}
                            className={cn(
                              'ink-pill px-3 py-1 rounded-full inline-flex items-center gap-2 cursor-pointer transition-all',
                              active
                                ? 'bg-violet-soft ring-2 ring-dark-ink -translate-y-0.5'
                                : 'bg-warm-cream hover:bg-cream-muted'
                            )}
                          >
                            <DoodleAvatar avatar={friend.avatar} size="xs" />
                            <span className="font-label text-label-sm text-deep-ink">
                              {friend.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <form
                      onSubmit={handleCustomSubmit}
                      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm"
                    >
                      <label className="sr-only" htmlFor="custom-roast-input">
                        Write a custom roast
                      </label>
                      <Input
                        id="custom-roast-input"
                        value={customInput}
                        maxLength={70}
                        onChange={(e) => setCustomInput(e.target.value)}
                        placeholder={`Write a custom roast about ${targetPlayer?.name ?? 'a friend'}...`}
                        className="flex-1"
                      />
                      <Button type="submit" variant="primary" disabled={!customInput.trim()}>
                        Draw Custom Roast
                      </Button>
                    </form>
                  </section>
                </>
              )}
            </motion.div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
