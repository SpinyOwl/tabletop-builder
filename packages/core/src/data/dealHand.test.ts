import { describe, expect, it } from "vitest";
import { dealHand, parseSeed, seededRandom } from "./dealHand";

const deck = ["a", "a", "a", "b", "c", "d", "e", "f"];

describe("seededRandom", () => {
  it("repeats for a seed and differs between seeds", () => {
    const take = (seed: number) => Array.from({ length: 5 }, seededRandom(seed));
    expect(take(42)).toEqual(take(42));
    expect(take(42)).not.toEqual(take(43));
    expect(take(7).every((x) => x >= 0 && x < 1)).toBe(true);
  });
});

describe("dealHand", () => {
  it("deals the same hand for the same seed", () => {
    expect(dealHand(deck, 5, 1234)).toEqual(dealHand(deck, 5, 1234));
    expect(dealHand(deck, 5, 1234)).toHaveLength(5);
  });

  it("deals each card at most once, copies being cards of their own", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const hand = dealHand(deck, 8, seed);
      expect([...hand].sort()).toEqual([...deck].sort());
    }
  });

  it("deals a row with more copies more often", () => {
    const hands = Array.from({ length: 2000 }, (_, i) => dealHand(deck, 1, i + 1)[0]);
    const share = (card: string) => hands.filter((x) => x === card).length / hands.length;
    expect(share("a")).toBeGreaterThan(0.3);
    expect(share("a")).toBeLessThan(0.45);
    expect(share("b")).toBeGreaterThan(0.08);
    expect(share("b")).toBeLessThan(0.17);
  });

  it("deals no more cards than the deck has, and none for a size below one", () => {
    expect(dealHand(deck, 20, 5)).toHaveLength(8);
    expect(dealHand(deck, 0, 5)).toEqual([]);
    expect(dealHand([], 5, 5)).toEqual([]);
  });

  it("leaves the deck as it was", () => {
    const copy = [...deck];
    dealHand(copy, 5, 9);
    expect(copy).toEqual(deck);
  });
});

describe("parseSeed", () => {
  it("takes whole numbers from 1 to 999 999", () => {
    expect([" 12 ", "1", "999999"].map(parseSeed)).toEqual([12, 1, 999999]);
    expect(["0", "1000000", "1.5", "abc", ""].map(parseSeed)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });
});
