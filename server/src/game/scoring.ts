export const DRAWER_POINTS_PER_GUESS = 75;
export const BURN_VOTE_BONUS = 40;

/**
 * Speed-weighted score for correct guessers: 150 base + up to 350 time bonus + order bonus.
 */
export function calculateGuessPoints(
  timeLeft: number,
  totalTime: number,
  guessOrder = 1
): number {
  const ratio = totalTime > 0 ? Math.max(0, Math.min(1, timeLeft / totalTime)) : 0;
  const orderBonus = guessOrder === 1 ? 50 : guessOrder === 2 ? 25 : 0;
  return 150 + Math.floor(350 * ratio) + orderBonus;
}
