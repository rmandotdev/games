import CONFIG from "#config";
import levels from "#data/levels";
import { validLevelIds } from "#lib/level-id";

export function normalizeSolvedLevels(values: readonly unknown[]): string[] {
  return [
    ...new Set(
      values.filter(
        (id): id is string => typeof id === "string" && validLevelIds.has(id),
      ),
    ),
  ].sort();
}

export function parseSelectedLevel(raw: string | null): number {
  if (!raw) return 0;

  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "number" && Number.isInteger(parsed)
      ? Math.min(Math.max(parsed, 0), levels.length)
      : 0;
  } catch {
    return 0;
  }
}

export function parseSolvedLevels(raw: string | null): string[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return normalizeSolvedLevels(parsed);
  } catch {
    return [];
  }
}

export function loadSelectedLevel(): number {
  try {
    return parseSelectedLevel(
      localStorage.getItem(CONFIG.selectedLevelStorageKey),
    );
  } catch {
    return 0;
  }
}

export function saveSelectedLevel(selectedLevel: number): void {
  try {
    const clamped = Math.min(
      Math.max(Math.trunc(selectedLevel), 0),
      levels.length,
    );
    localStorage.setItem(
      CONFIG.selectedLevelStorageKey,
      JSON.stringify(clamped),
    );
  } catch {
    // Storage may be full or blocked; gameplay should continue without persistence.
  }
}

export function loadSolvedLevels(): string[] {
  try {
    return parseSolvedLevels(
      localStorage.getItem(CONFIG.solvedLevelsStorageKey),
    );
  } catch {
    return [];
  }
}

export function recordSolvedLevel(
  levelId: string,
  currentSolved: readonly string[] = [],
): string[] {
  const merged = normalizeSolvedLevels([
    ...currentSolved,
    ...loadSolvedLevels(),
    levelId,
  ]);
  try {
    localStorage.setItem(CONFIG.solvedLevelsStorageKey, JSON.stringify(merged));
  } catch {
    // Storage may be full or blocked; gameplay should continue without persistence.
  }
  return merged;
}
