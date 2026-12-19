/**
 * Formats a secret roast phrase into masked underscores while preserving spaces & punctuation.
 */
export function maskPhrase(phrase, revealedIndices) {
    const revealed = new Set(revealedIndices);
    let charIndex = 0;
    return phrase
        .split(' ')
        .map((word) => {
        const maskedWord = word
            .split('')
            .map((ch) => {
            const idx = charIndex++;
            if (!/[\p{L}\p{N}]/u.test(ch))
                return ch;
            return revealed.has(idx) ? ch : '_';
        })
            .join(' ');
        charIndex += 1; // account for space separator
        return maskedWord;
    })
        .join('   ');
}
/**
 * Picks one unrevealed alphanumeric character index to reveal as a progressive hint.
 */
export function pickNextRevealIndex(phrase, currentRevealed) {
    const revealedSet = new Set(currentRevealed);
    const candidates = [];
    for (let i = 0; i < phrase.length; i++) {
        if (/[\p{L}\p{N}]/u.test(phrase[i]) && !revealedSet.has(i)) {
            candidates.push(i);
        }
    }
    if (candidates.length <= 1)
        return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
}
function normalizeText(value) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/-/g, ' ')
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}
export function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++)
        dp[i][0] = i;
    for (let j = 0; j <= n; j++)
        dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
        }
    }
    return dp[m][n];
}
export function isExactGuess(guess, answer) {
    const g = normalizeText(guess);
    const a = normalizeText(answer);
    return g.length > 0 && g === a;
}
export function isCloseGuess(guess, answer) {
    const g = normalizeText(guess);
    const a = normalizeText(answer);
    if (!g || !a || g === a)
        return false;
    if (a.length >= 5 && levenshtein(g, a) <= 2)
        return true;
    const answerWords = new Set(a.split(' ').filter((w) => w.length >= 3));
    const guessWords = g.split(' ').filter((w) => w.length >= 3);
    const matches = guessWords.filter((w) => answerWords.has(w)).length;
    return matches >= 2;
}
