import type { CustomRoastPrompt, RoastPromptOption, SpiceLevel } from '@shared/types';
import type { PromptPack } from '../store/useSettingsStore';

interface WordEntry {
  text: string;
  category: string;
  spice: SpiceLevel;
}

const EASY_WORDS = [
  'Apple', 'Ball', 'Cat', 'Dog', 'Sun', 'Moon', 'House', 'Tree', 'Car', 'Fish',
  'Chair', 'Table', 'Book', 'Pizza', 'Ice cream', 'Umbrella', 'Bicycle', 'Clock', 'Flower', 'Banana',
];

const MEDIUM_WORDS = [
  'Helicopter', 'Dinosaur', 'Waterfall', 'Telescope', 'Toothbrush', 'Lighthouse', 'Scarecrow',
  'Skateboard', 'Kangaroo', 'Snowman', 'Firefighter', 'Astronaut', 'Castle', 'Volcano',
  'Parachute', 'Treasure chest', 'Washing machine', 'Traffic light', 'Hot air balloon', 'Guitar',
];

const HARD_WORDS = [
  'Earthquake', 'Black hole', 'Time machine', 'Invisible man', 'Solar eclipse', 'Pyramid scheme',
  'Evolution', 'Gravity', 'Electricity', 'Parallel universe', 'Hypnosis', 'Democracy', 'Déjà vu',
  'Artificial intelligence', 'Photography', 'Recycling', 'Magnetism', 'Constellation',
  'Archaeologist', 'Metamorphosis',
];

const FUNNY_WORDS = [
  'Dancing potato', 'Angry chicken', 'Crying baby', 'Lazy panda', 'Flying cow', 'Banana peel',
  'Zombie', 'Clown', 'Chicken nugget', 'Monkey businessman', 'Drunk penguin', 'Talking toilet',
  'Invisible dog', 'Sleeping astronaut', 'Disco dinosaur', 'Ninja turtle', 'Fat unicorn',
  'Evil Santa', 'Singing fish', 'Spaghetti monster',
];

const MOVIE_WORDS = [
  'Spider-Man', 'Batman', 'Iron Man', 'Harry Potter', 'Shrek', 'Superman',
  'Doraemon', 'Pikachu', 'Minions', 'Elsa', 'Hulk', 'Jack Sparrow',
];

const INDIAN_WORDS = [
  'Taj Mahal', 'Auto rickshaw', 'Cricket', 'Chai', 'Samosa', 'Golgappa', 'Bollywood', 'Garba',
  'Diwali', 'Holi', 'Rickshaw driver', 'Indian wedding', 'Dabbawala', 'Jugaad', 'Coconut seller',
  'Street food', 'Traffic police', 'Cricket umpire', 'Chappal', 'Pressure cooker',
];

const ALL_WORDS: WordEntry[] = [
  ...EASY_WORDS.map((text): WordEntry => ({ text, category: 'Easy', spice: 'mild' })),
  ...MEDIUM_WORDS.map((text): WordEntry => ({ text, category: 'Medium', spice: 'spicy' })),
  ...HARD_WORDS.map((text): WordEntry => ({ text, category: 'Hard', spice: 'savage' })),
  ...FUNNY_WORDS.map((text): WordEntry => ({ text, category: 'Funny', spice: 'mild' })),
  ...MOVIE_WORDS.map((text): WordEntry => ({ text, category: 'Movies', spice: 'spicy' })),
  ...INDIAN_WORDS.map((text): WordEntry => ({ text, category: 'Indian', spice: 'spicy' })),
];

const SPICE_BONUS: Record<SpiceLevel, number> = {
  mild: 100,
  spicy: 200,
  savage: 350,
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Picks 3 random words for the drawer from the 6 curated categories.
 * Roasts are custom-only: if players added custom roasts in the Secret Roast Deck,
 * one slot can offer a custom roast (no auto-generated roasts).
 */
export function getPromptChoicesForTarget(
  _targetName: string,
  targetId: string,
  customRoasts: CustomRoastPrompt[],
  _pack?: PromptPack
): RoastPromptOption[] {
  const picked = shuffle(ALL_WORDS).slice(0, 3);
  const options: RoastPromptOption[] = picked.map((entry, idx) => ({
    id: `word-${idx}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    text: entry.text,
    spice: entry.spice,
    category: entry.category,
    bonus: SPICE_BONUS[entry.spice],
    isCustomRoast: false,
  }));

  const matchingCustom = customRoasts.filter(
    (c) => !c.targetPlayerId || c.targetPlayerId === targetId
  );

  if (matchingCustom.length > 0) {
    const chosen = matchingCustom[Math.floor(Math.random() * matchingCustom.length)];
    options[1] = {
      id: chosen.id,
      text: chosen.text,
      spice: 'spicy',
      category: 'Custom Roast',
      bonus: 250,
      isCustomRoast: true,
      targetPlayerId: chosen.targetPlayerId ?? targetId,
    };
  }

  return options;
}
