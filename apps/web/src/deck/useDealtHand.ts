import { useCallback, useMemo, useState } from "react";
import { dealHand, MAX_SEED, type DeckCard } from "@ttb/core";

export const HAND_SIZE = 5;

const randomSeed = () => 1 + Math.floor(Math.random() * MAX_SEED);

/**
 * A hand dealt from the deck: its size, the seed that repeats it, and
 * «deal again» with a new seed.
 */
export function useDealtHand(cards: readonly DeckCard[]) {
  const [size, setSize] = useState(HAND_SIZE);
  const [seed, setSeed] = useState(randomSeed);
  const hand = useMemo(() => dealHand(cards, size, seed), [cards, size, seed]);
  const again = useCallback(() => setSeed(randomSeed()), []);
  return { hand, size, setSize, seed, setSeed, again };
}

export type DealtHand = ReturnType<typeof useDealtHand>;
