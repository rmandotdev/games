import levels from "#data/levels";
import { levelIds } from "#lib/level-id";

type CompletionScreenProps = {
  solvedLevels: readonly string[];
  message?: string;
  onSelectLevel: (index: number) => void;
  onOpenMenu: () => void;
};

function getUnsolvedLevels(solved: readonly string[]): number[] {
  const solvedSet = new Set(solved);
  const unsolved: number[] = [];
  for (let i = 0; i < levelIds.length; i++) {
    if (!solvedSet.has(levelIds[i])) {
      unsolved.push(i);
    }
  }
  return unsolved;
}

function CompletionScreen(props: CompletionScreenProps) {
  const unsolved = () => getUnsolvedLevels(props.solvedLevels);
  const remainingCount = () => unsolved().length;
  const solvedCount = () => Math.max(0, levels.length - remainingCount());
  const allSolved = () => levels.length > 0 && remainingCount() === 0;
  const firstUnsolvedLevel = () => unsolved()[0] ?? 0;

  const headingText = () => {
    if (levels.length === 0) {
      return "No levels available.";
    }
    if (allSolved()) {
      return props.message ?? "You completed all levels!";
    }
    const count = remainingCount();
    return count === 1
      ? "1 level left unsolved"
      : `${count} levels left unsolved`;
  };

  return (
    <div
      id="completion-screen"
      class="flex grow flex-col items-center justify-center gap-4 px-4 text-white"
    >
      <h2 class="font-bold" style={{ "font-size": "var(--message-font-size)" }}>
        {headingText()}
      </h2>

      {levels.length > 0 && (
        <p class="opacity-90">
          Solved {solvedCount()} of {levels.length} levels.
        </p>
      )}

      {!allSolved() && unsolved().length > 0 && (
        <div class="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            class="rounded bg-white/15 px-4 py-2 font-semibold hover:bg-white/25"
            onClick={() => props.onSelectLevel(firstUnsolvedLevel())}
          >
            Play Level {firstUnsolvedLevel() + 1}
          </button>
          <button
            type="button"
            class="rounded bg-white/10 px-4 py-2 font-semibold hover:bg-white/20"
            onClick={props.onOpenMenu}
          >
            Choose Level
          </button>
        </div>
      )}

      {allSolved() && (
        <button
          type="button"
          class="rounded bg-white/15 px-4 py-2 font-semibold hover:bg-white/25"
          onClick={props.onOpenMenu}
        >
          Browse Levels
        </button>
      )}
    </div>
  );
}

export default CompletionScreen;
