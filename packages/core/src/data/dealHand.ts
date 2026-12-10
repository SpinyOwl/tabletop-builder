/** Seeds are shown to the user, so they stay short: 1 to 999 999. */
export const MAX_SEED = 999_999;

/**
 * A repeatable random number generator (mulberry32): the same seed always
 * gives the same numbers in [0, 1).
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed as typed: a whole number from 1 to MAX_SEED, else undefined. */
export function parseSeed(text: string): number | undefined {
  const seed = Number(text.trim());
  return Number.isInteger(seed) && seed >= 1 && seed <= MAX_SEED ? seed : undefined;
}

/**
 * Deals `size` cards from the deck at random, without putting any back: every
 * copy is a card of its own, so a row with more copies comes up more often.
 * The same cards and seed always deal the same hand, in the same order.
 */
export function dealHand<T>(cards: readonly T[], size: number, seed: number): T[] {
  const random = seededRandom(seed);
  const pile = [...cards];
  const count = Math.max(0, Math.min(Math.floor(size), pile.length));
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (pile.length - i));
    [pile[i], pile[j]] = [pile[j]!, pile[i]!];
  }
  return pile.slice(0, count);
}
