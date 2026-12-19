import { describe, expect, it } from 'vitest';
import {
  calculateGuessPoints,
  isCloseGuess,
  isExactGuess,
  levenshtein,
  maskPhrase,
} from '../gameHelpers';

describe('gameHelpers', () => {
  it('masks unrevealed letters with clear spaces between words', () => {
    const masked = maskPhrase("Rohan's taco!", [0]);
    expect(masked).toBe("R _ _ _ _ ' _   _ _ _ _ !");
  });

  it('detects exact guesses ignoring case, accents, hyphens, and punctuation', () => {
    expect(isExactGuess('rohans 4am taco bell order', "Rohan's 4am Taco Bell order")).toBe(true);
    expect(isExactGuess('deja vu', 'Déjà vu')).toBe(true);
    expect(isExactGuess('spider man', 'Spider-Man')).toBe(true);
    expect(isExactGuess('pizza', "Rohan's 4am Taco Bell order")).toBe(false);
  });

  it('detects close guesses via Levenshtein distance and shared words', () => {
    expect(levenshtein('taco', 'tacos')).toBe(1);
    expect(isCloseGuess('rohans 4am taco bel order', "Rohan's 4am Taco Bell order")).toBe(true);
    expect(isCloseGuess('completely unrelated', "Rohan's 4am Taco Bell order")).toBe(false);
  });

  it('scales guesser points between 150 and 500 based on time remaining', () => {
    expect(calculateGuessPoints(80, 80)).toBe(500);
    expect(calculateGuessPoints(40, 80)).toBe(325);
    expect(calculateGuessPoints(0, 80)).toBe(150);
  });
});
