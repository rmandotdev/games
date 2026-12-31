import CONFIG from "#config";
import levels from "#data/levels";

export interface SavedData {
  currentLevel: number;
  solvedLevels: number[];
}

export function parseSavedData(raw: string | null): SavedData {
  if (!raw) return { currentLevel: 0, solvedLevels: [] };

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return { currentLevel: 0, solvedLevels: [] };
    }

    const data = parsed as { currentLevel?: unknown; solvedLevels?: unknown };
    const currentLevel =
      typeof data.currentLevel === "number" &&
      Number.isInteger(data.currentLevel)
        ? Math.min(Math.max(data.currentLevel, 0), levels.length)
        : 0;
    const solvedLevels = Array.isArray(data.solvedLevels)
      ? [
          ...new Set(
            data.solvedLevels.filter(
              (index): index is number =>
                typeof index === "number" &&
                Number.isInteger(index) &&
                index >= 0 &&
                index < levels.length,
            ),
          ),
        ].sort((a, b) => a - b)
      : [];

    return { currentLevel, solvedLevels };
  } catch {
    return { currentLevel: 0, solvedLevels: [] };
  }
}

export function serializeSavedData(data: SavedData): string {
  return JSON.stringify(data);
}

export function loadSavedData(): SavedData {
  try {
    return parseSavedData(localStorage.getItem(CONFIG.storageKey));
  } catch {
    return { currentLevel: 0, solvedLevels: [] };
  }
}

export function saveSavedData(data: SavedData): void {
  try {
    localStorage.setItem(CONFIG.storageKey, serializeSavedData(data));
  } catch {
    // Storage may be full or blocked; gameplay should continue without persistence.
  }
}
