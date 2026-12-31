import { describe, expect, it } from "bun:test";
import levels from "#data/levels";
import { parseSavedData, serializeSavedData } from "#lib/storage";

describe("saved data", () => {
  it("defaults to level 0 with no solved levels", () => {
    expect(parseSavedData(null)).toEqual({ currentLevel: 0, solvedLevels: [] });
    expect(parseSavedData("{}")).toEqual({ currentLevel: 0, solvedLevels: [] });
    expect(parseSavedData("not json")).toEqual({
      currentLevel: 0,
      solvedLevels: [],
    });
  });

  it("round-trips current level and solved levels", () => {
    const data = { currentLevel: 42, solvedLevels: [0, 1, 5, 41] };
    expect(parseSavedData(serializeSavedData(data))).toEqual(data);
  });

  it("supports the completed state beyond the last level", () => {
    expect(
      parseSavedData(
        serializeSavedData({
          currentLevel: levels.length,
          solvedLevels: [0, levels.length - 1],
        }),
      ),
    ).toEqual({
      currentLevel: levels.length,
      solvedLevels: [0, levels.length - 1],
    });
  });

  it("ignores invalid, duplicate, and out-of-range solved levels", () => {
    expect(
      parseSavedData(
        JSON.stringify({
          currentLevel: 999,
          solvedLevels: [3, 3, -1, 1.5, "2", null, levels.length, 7],
        }),
      ),
    ).toEqual({ currentLevel: levels.length, solvedLevels: [3, 7] });
  });

  it("preserves backward compatibility with old currentLevel-only data", () => {
    expect(parseSavedData(JSON.stringify({ currentLevel: 12 }))).toEqual({
      currentLevel: 12,
      solvedLevels: [],
    });
  });
});
