import { afterEach, describe, expect, it } from "bun:test";
import CONFIG from "#config";
import levels from "#data/levels";
import { levelIds } from "#lib/level-id";
import {
  loadSelectedLevel,
  loadSolvedLevels,
  parseSelectedLevel,
  parseSolvedLevels,
  recordSolvedLevel,
  saveSelectedLevel,
} from "#lib/storage";

describe("selected level parsing", () => {
  it("defaults to level 0 for missing or invalid data", () => {
    expect(parseSelectedLevel(null)).toBe(0);
    expect(parseSelectedLevel("{}")).toBe(0);
    expect(parseSelectedLevel("not json")).toBe(0);
    expect(parseSelectedLevel("1.5")).toBe(0);
  });

  it("clamps to [0, levels.length]", () => {
    expect(parseSelectedLevel("-5")).toBe(0);
    expect(parseSelectedLevel("42")).toBe(42);
    expect(parseSelectedLevel(String(levels.length))).toBe(levels.length);
    expect(parseSelectedLevel("99999")).toBe(levels.length);
  });
});

describe("solved levels parsing", () => {
  it("defaults to empty array for missing or invalid data", () => {
    expect(parseSolvedLevels(null)).toEqual([]);
    expect(parseSolvedLevels("{}")).toEqual([]);
    expect(parseSolvedLevels("not json")).toEqual([]);
  });

  it("keeps only valid, unique, sorted level IDs", () => {
    const idA = levelIds[0];
    const idB = levelIds[5];
    const expected = [idA, idB].sort();

    expect(
      parseSolvedLevels(
        JSON.stringify([idB, idA, idA, "nonexistent", 123, null]),
      ),
    ).toEqual(expected);
  });
});

describe("storage access", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

  afterEach(() => {
    if (original) {
      Object.defineProperty(globalThis, "localStorage", original);
    } else {
      Reflect.deleteProperty(globalThis, "localStorage");
    }
  });

  it("unions solved levels with existing storage across tabs", () => {
    const idA = levelIds[0];
    const idB = levelIds[1];
    const idC = levelIds[2];
    const store = new Map<string, string>([
      [CONFIG.solvedLevelsStorageKey, JSON.stringify([idA])],
    ]);

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
      },
    });

    const merged = recordSolvedLevel(idC, [idB]);
    const expected = [idA, idB, idC].sort();

    expect(merged).toEqual(expected);
    expect(loadSolvedLevels()).toEqual(expected);
  });

  it("ignores failed writes so gameplay can continue", () => {
    const idA = levelIds[0];
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) =>
          key === CONFIG.selectedLevelStorageKey ? "7" : JSON.stringify([idA]),
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      },
    });

    expect(loadSelectedLevel()).toBe(7);
    expect(loadSolvedLevels()).toEqual([idA]);
    expect(() => saveSelectedLevel(3)).not.toThrow();
    expect(() => recordSolvedLevel(levelIds[1]!, [idA])).not.toThrow();
  });

  it("falls back to defaults when storage access is blocked", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: () => {
          throw new Error("SecurityError");
        },
        setItem: () => {
          throw new Error("SecurityError");
        },
      },
    });

    expect(loadSelectedLevel()).toBe(0);
    expect(loadSolvedLevels()).toEqual([]);
    expect(() => saveSelectedLevel(3)).not.toThrow();
    expect(() => recordSolvedLevel(levelIds[0]!, [])).not.toThrow();
  });
});
