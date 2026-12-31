import { createMemo, For, onMount } from "solid-js";
import levels from "#data/levels";
import { levelIds } from "#lib/level-id";

interface LevelMenuProps {
  selectedLevel: number;
  solvedLevels: readonly string[];
  onSelectLevel(index: number): void;
  onClose(): void;
}

function LevelMenu(props: LevelMenuProps) {
  const solved = createMemo(() => new Set(props.solvedLevels));
  const isSolved = (index: number) => solved().has(levelIds[index]);

  onMount(() => {
    document
      .getElementById("current-level-button")
      ?.scrollIntoView({ block: "center" });
  });

  return (
    <div id="level-menu" class="text-white">
      <div
        class="flex w-full items-center justify-between gap-2 font-bold"
        style={{ "font-size": "calc(var(--top-menu-font-size) * 0.8)" }}
      >
        <span>Select Level</span>
        <button
          type="button"
          class="cursor-pointer touch-manipulation rounded-lg border-2 border-white/60 bg-white/20 px-2 py-0.5 text-white"
          onClick={props.onClose}
          aria-label="Close level menu"
        >
          ✕
        </button>
      </div>
      <div
        class="text-center"
        style={{ "font-size": "calc(var(--top-menu-font-size) * 0.55)" }}
      >
        Solved: {props.solvedLevels.length} / {levels.length}
      </div>
      <div id="level-menu-grid" class="w-full">
        <For each={levels}>
          {(_, index) => (
            <button
              id={
                index() === props.selectedLevel
                  ? "current-level-button"
                  : undefined
              }
              type="button"
              class="level-button cursor-pointer touch-manipulation rounded-lg border-2 font-bold"
              classList={{
                "border-yellow-300 bg-yellow-400/80 text-black":
                  index() === props.selectedLevel,
                "border-green-300 bg-green-500/80 text-white":
                  index() !== props.selectedLevel && isSolved(index()),
                "border-white/60 bg-white/20 text-white":
                  index() !== props.selectedLevel && !isSolved(index()),
              }}
              onClick={() => props.onSelectLevel(index())}
              aria-label={`Level ${index() + 1}${isSolved(index()) ? " (solved)" : ""}`}
              aria-current={
                index() === props.selectedLevel ? "true" : undefined
              }
            >
              {index() + 1}
            </button>
          )}
        </For>
      </div>
    </div>
  );
}

export default LevelMenu;
