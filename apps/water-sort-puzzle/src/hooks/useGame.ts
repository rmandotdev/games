import { createSignal, onCleanup } from "solid-js";
import CONFIG from "#config";
import levels from "#data/levels";
import { canPour, checkWin, pour } from "#lib/game";
import { getTubeLayout, getViewportMetrics } from "#lib/layout";
import { levelIds } from "#lib/level-id";
import {
  loadSelectedLevel,
  loadSolvedLevels,
  normalizeSolvedLevels,
  parseSolvedLevels,
  recordSolvedLevel,
  saveSelectedLevel,
} from "#lib/storage";
import type { TubeType } from "#types";

export function useGame() {
  const [selectedLevel, setSelectedLevel] = createSignal<number>(0);
  const [solvedLevels, setSolvedLevels] = createSignal<string[]>([]);
  const [tubes, setTubes] = createSignal<TubeType[]>([]);
  const [rowCount, setRowCount] = createSignal<number>(1);
  const [selectedTubeIndex, setSelectedTubeIndex] = createSignal<number | null>(
    null,
  );
  const [message, setMessage] = createSignal<string>();
  const [restartLevelDisabled, setRestartLevelDisabled] =
    createSignal<boolean>(false);

  const isRunComplete = () => selectedLevel() >= levels.length;

  function loadData() {
    setSelectedLevel(loadSelectedLevel());
    setSolvedLevels(loadSolvedLevels());
  }

  function updateTubeSize() {
    const metrics = getViewportMetrics(window.innerWidth, window.innerHeight);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty(
      "--top-menu-font-size",
      `${metrics.topMenuFontSize}px`,
    );
    rootStyle.setProperty(
      "--control-button-size",
      `${metrics.controlButtonSize}px`,
    );
    rootStyle.setProperty("--top-menu-gap", `${metrics.topMenuGap}px`);
    rootStyle.setProperty(
      "--level-button-size",
      `${metrics.levelButtonSize}px`,
    );
    rootStyle.setProperty("--menu-max-height", `${metrics.menuMaxHeight}px`);
    rootStyle.setProperty(
      "--message-font-size",
      `${metrics.messageFontSize}px`,
    );

    const layout = getTubeLayout(
      tubes().length,
      metrics.availableWidth,
      metrics.availableHeight,
    );
    setRowCount(layout.rowCount);
    rootStyle.setProperty("--tube-width", `${layout.tubeWidth}px`);
    rootStyle.setProperty("--tube-height", `${layout.tubeHeight}px`);
    rootStyle.setProperty("--tubes-gap", `${layout.gap}px`);
    rootStyle.setProperty("--tube-border-radius", `${layout.borderRadius}px`);
  }

  function selectTube(index: number) {
    const selectedTube = selectedTubeIndex();
    if (selectedTube === null) {
      if (tubes()[index].length > 0) {
        setSelectedTubeIndex(index);
      }
      return;
    }

    const nextTubes = tubes().map((tube) => [...tube]);
    if (canPour(nextTubes, selectedTube, index)) {
      pour(nextTubes, selectedTube, index);
      setTubes(nextTubes);
      setRestartLevelDisabled(false);
      setSelectedTubeIndex(null);

      if (checkWin(nextTubes)) {
        const currentIndex = selectedLevel();
        const currentId = levelIds[currentIndex];
        const nextLevelIndex = currentIndex + 1;
        setSolvedLevels(recordSolvedLevel(currentId, solvedLevels()));
        setSelectedLevel(nextLevelIndex);
        saveSelectedLevel(nextLevelIndex);
        loadLevel();
      }
      return;
    }
    setSelectedTubeIndex(null);
  }

  function loadLevel() {
    setRestartLevelDisabled(true);
    setSelectedTubeIndex(null);

    if (selectedLevel() >= levels.length) {
      const allSolved = solvedLevels().length === levels.length;
      setTubes([]);
      setMessage(allSolved ? CONFIG.finalMessage : undefined);
      updateTubeSize();
      return;
    }

    setMessage(undefined);
    setTubes(structuredClone(levels[selectedLevel()]));
    updateTubeSize();
  }

  function selectLevel(index: number) {
    if (index < 0 || index >= levels.length) return;
    setSelectedLevel(index);
    saveSelectedLevel(index);
    loadLevel();
  }

  function previousLevel() {
    if (selectedLevel() > 0) {
      const prev = selectedLevel() - 1;
      setSelectedLevel(prev);
      saveSelectedLevel(prev);
      loadLevel();
    }
  }

  function nextLevel() {
    if (selectedLevel() < levels.length - 1) {
      const next = selectedLevel() + 1;
      setSelectedLevel(next);
      saveSelectedLevel(next);
      loadLevel();
    }
  }

  function initGame() {
    window.addEventListener("resize", updateTubeSize);
    window.addEventListener("orientationchange", updateTubeSize);
    window.visualViewport?.addEventListener("resize", updateTubeSize);
    window.addEventListener("load", updateTubeSize);

    // Some mobile browsers settle the layout viewport after mount without
    // firing a resize event, so watch for changes during initial load.
    let lastWidth = 0;
    let lastHeight = 0;
    let frameId = 0;
    const settleUntil = performance.now() + 2000;
    const syncViewportSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (width !== lastWidth || height !== lastHeight) {
        lastWidth = width;
        lastHeight = height;
        updateTubeSize();
      }
      if (performance.now() < settleUntil) {
        frameId = requestAnimationFrame(syncViewportSize);
      }
    };
    frameId = requestAnimationFrame(syncViewportSize);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === CONFIG.solvedLevelsStorageKey) {
        const incoming = parseSolvedLevels(event.newValue);
        setSolvedLevels((prev) =>
          normalizeSolvedLevels([...prev, ...incoming]),
        );
      }
    };
    window.addEventListener("storage", handleStorage);

    onCleanup(() => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("resize", updateTubeSize);
      window.removeEventListener("orientationchange", updateTubeSize);
      window.visualViewport?.removeEventListener("resize", updateTubeSize);
      window.removeEventListener("load", updateTubeSize);
    });

    loadData();
    loadLevel();
  }

  return {
    selectedLevel: selectedLevel,
    solvedLevels,
    isRunComplete,
    message,
    previousLevel,
    nextLevel,
    restartLevelDisabled,
    selectLevel,
    loadLevel,
    tubes,
    rowCount,
    selectTube,
    selectedTubeIndex,
    initGame,
  };
}
