import levels from "#data/levels";
import type { TubeType } from "#types";

function fnv1a(input: string, seed: number): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export function getLevelId(level: readonly TubeType[]): string {
  const key = level
    .map((tube) => tube.join(","))
    .sort()
    .join("|");
  return `${fnv1a(key, 0x811c9dc5)}${fnv1a(key, 0x050c5d1f)}`;
}

export const levelIds: readonly string[] = levels.map(getLevelId);
export const validLevelIds: ReadonlySet<string> = new Set(levelIds);
