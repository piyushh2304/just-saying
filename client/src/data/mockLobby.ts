import type { AvatarConfig, CustomRoastPrompt, Player } from '@shared/types';

export const AVATAR_COLORS = ['#7C5CFF', '#FFAE00', '#B8FF00', '#FF4D4D'] as const;
export const AVATAR_SHAPES: AvatarConfig['shape'][] = ['square', 'circle', 'blob'];
export const AVATAR_EYES: AvatarConfig['eyes'][] = ['glasses', 'dots', 'wide'];
export const AVATAR_MOUTHS: AvatarConfig['mouth'][] = ['smile', 'smirk', 'shock'];
export const AVATAR_ACCESSORIES: AvatarConfig['accessory'][] = ['crown', 'cap', 'sweat', 'none'];

export const DEFAULT_AVATAR: AvatarConfig = {
  color: '#7C5CFF',
  shape: 'square',
  eyes: 'glasses',
  mouth: 'smile',
  accessory: 'crown',
};

export function cycleOption<T>(list: readonly T[], current: T): T {
  const idx = list.indexOf(current);
  return list[(idx + 1) % list.length];
}

export function randomAvatar(current?: AvatarConfig): AvatarConfig {
  const pick = <T,>(arr: readonly T[], avoid?: T): T => {
    const pool = avoid && arr.length > 1 ? arr.filter((item) => item !== avoid) : arr;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  return {
    color: pick(AVATAR_COLORS, current?.color),
    shape: pick(AVATAR_SHAPES),
    eyes: pick(AVATAR_EYES),
    mouth: pick(AVATAR_MOUTHS),
    accessory: pick(AVATAR_ACCESSORIES),
  };
}

export function generateRoomCode(): string {
  const prefixes = ['BURN', 'COOK', 'SNAP', 'ROAST', 'GLOW'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${prefix}-${num}`;
}

export function getAvatarBackdropClass(color: string): string {
  switch (color) {
    case '#7C5CFF':
      return 'bg-violet-soft';
    case '#FFAE00':
      return 'bg-amber-soft';
    case '#B8FF00':
      return 'bg-lime-soft';
    case '#FF4D4D':
      return 'bg-chili-soft';
    default:
      return 'bg-warm-cream';
  }
}

export const MOCK_FRIENDS: Player[] = [
  {
    id: 'rohan',
    name: 'Rohan',
    avatar: { color: '#FFAE00', shape: 'circle', eyes: 'dots', mouth: 'smile', accessory: 'crown' },
    score: 0,
    streak: 0,
    isHost: false,
    isReady: true,
    hasGuessed: false,
  },
  {
    id: 'chloe',
    name: 'Chloe',
    avatar: { color: '#B8FF00', shape: 'square', eyes: 'dots', mouth: 'smirk', accessory: 'cap' },
    score: 0,
    streak: 0,
    isHost: false,
    isReady: true,
    hasGuessed: false,
  },
  {
    id: 'devon',
    name: 'Devon',
    avatar: { color: '#FF4D4D', shape: 'circle', eyes: 'wide', mouth: 'shock', accessory: 'sweat' },
    score: 0,
    streak: 0,
    isHost: false,
    isReady: true,
    hasGuessed: false,
  },
  {
    id: 'zoe',
    name: 'Zoe',
    avatar: { color: '#FFAE00', shape: 'blob', eyes: 'dots', mouth: 'smile', accessory: 'none' },
    score: 0,
    streak: 0,
    isHost: false,
    isReady: true,
    hasGuessed: false,
  },
  {
    id: 'sam',
    name: 'Sam',
    avatar: { color: '#7C5CFF', shape: 'circle', eyes: 'dots', mouth: 'smirk', accessory: 'cap' },
    score: 0,
    streak: 0,
    isHost: false,
    isReady: true,
    hasGuessed: false,
  },
];

// Custom roasts are user-written only (starts empty until players add them in the Lobby).
export const SEEDED_CUSTOM_ROASTS: CustomRoastPrompt[] = [];
