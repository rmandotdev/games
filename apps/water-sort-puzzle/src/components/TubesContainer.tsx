import type { JSXElement } from "solid-js";
import { For } from "solid-js";

import type { TubeType } from "#types";
import type { TubeProps } from "./Tube";
import TubeRow from "./TubeRow";

function getRows(props: {
  tubes: TubeType[];
  rowCount: number;
  selectedTubeIndex: number | null;
  selectTube(index: number): void;
}) {
  const tubeCount = props.tubes.length;
  const tubesPerRow = Math.ceil(tubeCount / props.rowCount);

  const rows: TubeProps[][] = [];

  for (let i = 0; i < props.rowCount; i++) {
    const row: TubeProps[] = [];

    for (let j = 0; j < tubesPerRow && i * tubesPerRow + j < tubeCount; j++) {
      const tubeIndex = i * tubesPerRow + j;
      row.push({
        tube: props.tubes[tubeIndex]!,
        isSelected: tubeIndex === props.selectedTubeIndex,
        onClick: () => props.selectTube(tubeIndex),
      });
    }

    rows.push(row);
  }

  return rows;
}

function TubesContainer(props: {
  tubes: TubeType[];
  rowCount: number;
  selectedTubeIndex: number | null;
  selectTube: (index: number) => void;
}): JSXElement {
  const rows = () =>
    getRows({
      tubes: props.tubes,
      rowCount: props.rowCount,
      selectedTubeIndex: props.selectedTubeIndex,
      selectTube: props.selectTube,
    });

  return (
    <div
      id="tubes-container"
      class="flex grow flex-col items-center justify-center"
    >
      <For each={rows()}>{(row) => <TubeRow tubes={row} />}</For>
    </div>
  );
}

export default TubesContainer;
