import { createSignal, Match, onMount, Switch } from "solid-js";
import levels from "#data/levels";
import { useGame } from "#hooks/useGame";
import CompletionScreen from "./CompletionScreen";
import ControlButton from "./ControlButton";
import LevelMenu from "./LevelMenu";
import TubesContainer from "./TubesContainer";

function App() {
  const {
    selectedLevel,
    solvedLevels,
    isRunComplete,
    message,
    previousLevel,
    nextLevel,
    restartLevelDisabled,
    selectLevel,
    loadLevel,
    selectTube,
    selectedTubeIndex,
    tubes,
    rowCount,
    initGame,
  } = useGame();

  const [menuOpen, setMenuOpen] = createSignal<boolean>(false);

  onMount(initGame);

  return (
    <div class="flex h-full flex-col text-center select-none">
      <div
        id="top-menu"
        class="flex items-center justify-center font-bold text-white"
      >
        <ControlButton
          label="Main Menu"
          onClick={() => setMenuOpen((open) => !open)}
          disabled={false}
          icon={
            <path d="M160-160v-280h280v280H160Zm0-360v-280h280v280H160Zm360 360v-280h280v280H520Zm0-360v-280h280v280H520Z" />
          }
        />

        <ControlButton
          label="Previous Level"
          onClick={previousLevel}
          disabled={selectedLevel() === 0}
          icon={
            <path d="m313-440 224 224-57 56-320-320 320-320 57 56-224 224h487v80H313Z" />
          }
        />

        <span class="flex items-center justify-center">
          {isRunComplete() ? "Complete" : `Level ${selectedLevel() + 1}`}
        </span>

        <ControlButton
          label="Next Level"
          onClick={nextLevel}
          disabled={selectedLevel() >= levels.length - 1}
          icon={
            <path d="M647-440H160v-80h487L423-744l57-56 320 320-320 320-57-56 224-224Z" />
          }
        />

        <ControlButton
          label="Restart Level"
          onClick={loadLevel}
          disabled={restartLevelDisabled()}
          icon={
            <path d="M480-160q-134 0-227-93t-93-227q0-134 93-227t227-93q69 0 132 28.5T720-690v-110h80v280H520v-80h168q-32-56-87.5-88T480-720q-100 0-170 70t-70 170q0 100 70 170t170 70q77 0 139-44t87-116h84q-28 106-114 173t-196 67Z" />
          }
        />
      </div>

      <Switch
        fallback={
          <TubesContainer
            tubes={tubes()}
            rowCount={rowCount()}
            selectedTubeIndex={selectedTubeIndex()}
            selectTube={selectTube}
          />
        }
      >
        <Match when={menuOpen()}>
          <LevelMenu
            selectedLevel={selectedLevel()}
            solvedLevels={solvedLevels()}
            onSelectLevel={(index) => {
              selectLevel(index);
              setMenuOpen(false);
            }}
            onClose={() => setMenuOpen(false)}
          />
        </Match>

        <Match when={isRunComplete()}>
          <CompletionScreen
            solvedLevels={solvedLevels()}
            message={message()}
            onSelectLevel={selectLevel}
            onOpenMenu={() => setMenuOpen(true)}
          />
        </Match>

        <Match when={message()}>
          <div
            id="message"
            class="flex grow items-center justify-center px-4 font-bold text-white"
          >
            {message()}
          </div>
        </Match>
      </Switch>
    </div>
  );
}

export default App;
