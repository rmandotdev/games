import { fileURLToPath } from "node:url";
import CONFIG from "#config";
import levels from "#data/levels";
import { canPour, checkWin, pour } from "#lib/game";
import { getLevelId } from "#lib/level-id";
import type { Color, TubeType } from "#types";

const EMPTY_TUBE_COUNT = 2;
const LEVELS_MARKER = "const levels: TubeType[][] = [";
const MAX_SEARCH_STATES = 300_000;

interface SolveStats {
  solvable: boolean;
  pours: number;
  states: number;
  elapsedMs: number;
}

function printUsage(): void {
  console.error(`Usage:
  bun levels add <colors-count> <levels-count>
  bun levels verify [level]
  bun levels summary`);
}

function fail(message: string): never {
  console.error(message);
  printUsage();
  process.exit(1);
}

function parsePositiveInteger(value: string | undefined, name: string): number {
  if (!value || !/^\d+$/.test(value)) {
    fail(`Invalid ${name}: ${value ?? "(missing)"}`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    fail(`Invalid ${name}: ${value}`);
  }
  return parsed;
}

function shuffle<T>(items: T[]): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = items[i];
    items[i] = items[j];
    items[j] = current;
  }
}

function generateLevel(colorsCount: number): TubeType[] {
  const pool: Color[] = [];
  for (let color = 0; color < colorsCount; color++) {
    for (let layer = 0; layer < CONFIG.tubeCapacity; layer++) {
      pool.push(color as Color);
    }
  }
  shuffle(pool);

  const tubes: TubeType[] = [];
  for (let i = 0; i < colorsCount; i++) {
    const start = i * CONFIG.tubeCapacity;
    tubes.push(pool.slice(start, start + CONFIG.tubeCapacity));
  }
  for (let i = 0; i < EMPTY_TUBE_COUNT; i++) {
    tubes.push([]);
  }
  return tubes;
}

function levelKey(level: readonly TubeType[]): string {
  return level
    .map((tube) => tube.join(","))
    .sort()
    .join("|");
}

function solveLevel(level: readonly TubeType[]): SolveStats {
  const startedAt = performance.now();

  if (checkWin(level)) {
    return {
      solvable: true,
      pours: 0,
      states: 1,
      elapsedMs: performance.now() - startedAt,
    };
  }

  const start = level.map((tube) => [...tube]);
  const visited = new Set<string>([levelKey(start)]);
  const queue: { tubes: readonly TubeType[]; pours: number }[] = [
    { tubes: start, pours: 0 },
  ];

  for (let head = 0; head < queue.length; head++) {
    const { tubes, pours } = queue[head];
    const nextPours = pours + 1;

    for (let from = 0; from < tubes.length; from++) {
      if (tubes[from].length === 0) continue;
      for (let to = 0; to < tubes.length; to++) {
        if (!canPour(tubes, from, to)) continue;

        const next = tubes.map((tube) => [...tube]);
        pour(next, from, to);
        const key = levelKey(next);
        if (visited.has(key)) continue;

        visited.add(key);
        if (checkWin(next)) {
          return {
            solvable: true,
            pours: nextPours,
            states: visited.size,
            elapsedMs: performance.now() - startedAt,
          };
        }

        if (visited.size > MAX_SEARCH_STATES) {
          return {
            solvable: false,
            pours: nextPours,
            states: visited.size,
            elapsedMs: performance.now() - startedAt,
          };
        }

        queue.push({ tubes: next, pours: nextPours });
      }
    }
  }

  return {
    solvable: false,
    pours: 0,
    states: visited.size,
    elapsedMs: performance.now() - startedAt,
  };
}

function formatSolveStats(label: string, stats: SolveStats): string {
  const status = stats.solvable ? "SOLVABLE" : "UNSOLVABLE";
  return (
    `${label}: ${status.padEnd(10)} | ` +
    `time: ${stats.elapsedMs.toFixed(2).padStart(8)} ms | ` +
    `pours: ${String(stats.pours).padStart(4)} | ` +
    `states: ${String(stats.states).padStart(6)}`
  );
}

function findLevelEndPositions(source: string): number[] {
  const markerIndex = source.indexOf(LEVELS_MARKER);
  if (markerIndex === -1) {
    throw new Error("Could not find the levels array in src/data/levels.ts");
  }

  const outerStart = markerIndex + LEVELS_MARKER.length - 1;
  let depth = 0;
  const ends: number[] = [];

  for (let i = outerStart; i < source.length; i++) {
    const char = source[i];
    if (char === "[") {
      depth++;
    } else if (char === "]") {
      if (depth === 2) ends.push(i);
      depth--;
      if (depth === 0) break;
    }
  }

  return ends;
}

function formatLevel(level: readonly TubeType[]): string {
  const inline = `  [${level.map((tube) => `[${tube.join(", ")}]`).join(", ")}],`;
  if (inline.length <= 80) return inline;

  const lines = ["  ["];
  for (const tube of level) {
    lines.push(`    [${tube.join(", ")}],`);
  }
  lines.push("  ],");
  return lines.join("\n");
}

function insertLevels(
  source: string,
  newLevels: readonly TubeType[][],
  colorsCount: number,
): string {
  const formatted = newLevels.map(formatLevel).join("\n");
  const insertAfter = levels.filter(
    (level) => level.filter((tube) => tube.length > 0).length <= colorsCount,
  ).length;

  if (insertAfter === 0) {
    const markerIndex = source.indexOf(LEVELS_MARKER);
    const insertPos = markerIndex + LEVELS_MARKER.length;
    return `${source.slice(0, insertPos)}\n${formatted}${source.slice(insertPos)}`;
  }

  const ends = findLevelEndPositions(source);
  const targetEnd = ends[insertAfter - 1];
  if (targetEnd === undefined) {
    throw new Error("Could not locate insertion point in src/data/levels.ts");
  }

  let insertPos = targetEnd + 1;
  let prefix = source.slice(0, insertPos);
  if (source[insertPos] === ",") {
    insertPos++;
    prefix = source.slice(0, insertPos);
  } else {
    prefix += ",";
  }

  return `${prefix}\n${formatted}${source.slice(insertPos)}`;
}

async function addLevels(args: readonly string[]): Promise<void> {
  if (args.length !== 2) {
    fail("Expected exactly 2 arguments: <colors-count> <levels-count>");
  }

  const colorsCount = parsePositiveInteger(args[0], "colors-count");
  const levelsCount = parsePositiveInteger(args[1], "levels-count");

  if (colorsCount < 2) {
    fail("colors-count must be at least 2");
  }
  if (colorsCount > CONFIG.colors.length) {
    fail(`colors-count must be at most ${CONFIG.colors.length}`);
  }

  const seenKeys = new Set(levels.map(levelKey));
  const generated: TubeType[][] = [];
  const acceptedStats: SolveStats[] = [];
  const maxAttempts = levelsCount * 1000 + 1000;
  const startedAt = performance.now();

  let attempts = 0;
  let duplicates = 0;
  let unsolvable = 0;
  let totalSolveMs = 0;
  let totalStates = 0;

  while (generated.length < levelsCount) {
    if (attempts >= maxAttempts) {
      fail(
        `Could not generate ${levelsCount} unique levels with ${colorsCount} colors after ${attempts} attempts`,
      );
    }
    attempts++;

    const level = generateLevel(colorsCount);
    const key = levelKey(level);
    if (seenKeys.has(key)) {
      duplicates++;
      continue;
    }

    const stats = solveLevel(level);
    totalSolveMs += stats.elapsedMs;
    totalStates += stats.states;

    if (!stats.solvable) {
      unsolvable++;
      console.log(
        formatSolveStats(
          `Attempt ${String(attempts).padStart(4)} (skip)   `,
          stats,
        ),
      );
      continue;
    }

    seenKeys.add(key);
    generated.push(level);
    acceptedStats.push(stats);

    console.log(
      formatSolveStats(
        `Picked  ${String(generated.length).padStart(4)}/${String(levelsCount).padEnd(4)}`,
        stats,
      ),
    );
  }

  const totalElapsedMs = performance.now() - startedAt;
  const avgSolveMs = totalSolveMs / Math.max(1, attempts - duplicates);
  const avgStates = totalStates / Math.max(1, attempts - duplicates);
  const avgPours =
    acceptedStats.reduce((sum, s) => sum + s.pours, 0) / acceptedStats.length;
  const solvableRate = (
    (acceptedStats.length / Math.max(1, attempts - duplicates)) *
    100
  ).toFixed(1);

  const levelsPath = fileURLToPath(
    new URL("../src/data/levels.ts", import.meta.url),
  );
  const source = await Bun.file(levelsPath).text();
  const updated = insertLevels(source, generated, colorsCount);
  await Bun.write(levelsPath, updated);

  console.log(
    `\nAdded ${levelsCount} level(s) with ${colorsCount} colors and ${EMPTY_TUBE_COUNT} empty tubes to src/data/levels.ts`,
  );
  console.log(
    `Generation stats: total ${totalElapsedMs.toFixed(2)} ms | ` +
      `attempts ${attempts} (accepted ${generated.length}, unsolvable ${unsolvable}, duplicates ${duplicates}) | ` +
      `solvable rate ${solvableRate}% | ` +
      `avg pours ${avgPours.toFixed(1)} | ` +
      `avg states ${avgStates.toFixed(0)} | ` +
      `avg solve ${avgSolveMs.toFixed(2)} ms`,
  );
}

function verifyLevels(args: readonly string[]): void {
  if (args.length > 1) {
    fail("verify accepts at most 1 argument: [level]");
  }

  let indices: number[];
  if (args.length === 1) {
    const levelNumber = parsePositiveInteger(args[0], "level");
    if (levelNumber > levels.length) {
      fail(`Level ${levelNumber} is out of range (1..${levels.length})`);
    }
    indices = [levelNumber - 1];
  } else {
    indices = levels.map((_, index) => index);
  }

  if (indices.length > 1) {
    const ids = new Set(levels.map(getLevelId));
    if (ids.size !== levels.length) {
      console.error("Hash collision detected among level IDs.");
      process.exit(1);
    }
  }

  const unsolvable: number[] = [];

  for (const index of indices) {
    const levelNumber = index + 1;
    const stats = solveLevel(levels[index]);

    console.log(
      formatSolveStats(`Level ${String(levelNumber).padStart(3)}`, stats),
    );

    if (!stats.solvable) {
      unsolvable.push(levelNumber);
    }
  }

  if (unsolvable.length > 0) {
    console.error(`Unsolvable levels: ${unsolvable.join(", ")}`);
    process.exit(1);
  }

  if (indices.length === 1) {
    console.log(`Level ${indices[0] + 1} is solvable.`);
  } else {
    console.log(`All ${levels.length} levels are solvable.`);
  }
}

function printSummary(): void {
  const counts = new Map<number, number>();
  for (const level of levels) {
    const colorsCount = level.filter((tube) => tube.length > 0).length;
    counts.set(colorsCount, (counts.get(colorsCount) ?? 0) + 1);
  }

  console.log("Colors  Levels");
  for (const colorsCount of [...counts.keys()].sort((a, b) => a - b)) {
    console.log(
      `${String(colorsCount).padStart(6)}  ${String(counts.get(colorsCount)).padStart(6)}`,
    );
  }
  console.log(`${"Total".padStart(6)}  ${String(levels.length).padStart(6)}`);
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);

  if (command === "add") {
    await addLevels(args);
    return;
  }

  if (command === "verify") {
    verifyLevels(args);
    return;
  }

  if (command === "summary" || command === "stats") {
    if (args.length > 0) {
      fail("summary does not take any arguments");
    }
    printSummary();
    return;
  }

  printUsage();
  process.exit(1);
}

await main();
