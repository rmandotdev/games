import CONFIG from "#config";

export const TUBE_ASPECT_RATIO = CONFIG.tubeCapacity - 0.5;
export const TUBE_GAP_RATIO = 0.2;
export const MAX_TUBE_WIDTH = 90;
export const MAX_ROWS = 4;

export interface TubeLayout {
  rowCount: number;
  tubeWidth: number;
  tubeHeight: number;
  gap: number;
  borderRadius: number;
}

export interface ViewportMetrics {
  controlButtonSize: number;
  topMenuFontSize: number;
  topMenuGap: number;
  levelButtonSize: number;
  messageFontSize: number;
  availableWidth: number;
  availableHeight: number;
  menuMaxHeight: number;
}

function getTubeWidth(
  tubeCount: number,
  rowCount: number,
  availableWidth: number,
  availableHeight: number,
): number {
  const tubesPerRow = Math.ceil(tubeCount / rowCount);
  const maxByWidth =
    availableWidth / (tubesPerRow + (tubesPerRow - 1) * TUBE_GAP_RATIO);
  const maxByHeight =
    availableHeight /
    (rowCount * TUBE_ASPECT_RATIO + (rowCount - 1) * TUBE_GAP_RATIO);
  return Math.min(MAX_TUBE_WIDTH, maxByWidth, maxByHeight);
}

export function getTubeLayout(
  tubeCount: number,
  availableWidth: number,
  availableHeight: number,
): TubeLayout {
  const maxRows = Math.min(Math.max(tubeCount, 1), MAX_ROWS);
  let rowCount = 1;
  let tubeWidth = 0;

  for (let rows = 1; rows <= maxRows; rows++) {
    const width = getTubeWidth(
      tubeCount,
      rows,
      availableWidth,
      availableHeight,
    );
    if (width > tubeWidth) {
      tubeWidth = width;
      rowCount = rows;
    }
  }

  const width = Math.max(1, tubeWidth);
  return {
    rowCount,
    tubeWidth: width,
    tubeHeight: width * TUBE_ASPECT_RATIO,
    gap: width * TUBE_GAP_RATIO,
    borderRadius: width / 3,
  };
}

export function getViewportMetrics(
  windowWidth: number,
  windowHeight: number,
): ViewportMetrics {
  const padding = 8;
  const topMenuGap = Math.max(6, Math.min(20, windowWidth * 0.04));
  const controlButtonSize = Math.max(
    22,
    Math.min(48, windowWidth * 0.1, windowHeight * 0.14),
  );
  const topMenuFontSize = Math.max(
    14,
    Math.min(32, windowWidth * 0.08, windowHeight * 0.09),
  );
  const topMenuHeight = controlButtonSize + topMenuGap;
  const availableHeight = Math.max(
    1,
    windowHeight - topMenuHeight - padding * 2,
  );

  return {
    controlButtonSize,
    topMenuFontSize,
    topMenuGap,
    levelButtonSize: Math.max(32, Math.min(56, windowWidth / 5 - 10)),
    messageFontSize: Math.max(14, Math.min(24, windowWidth * 0.045)),
    availableWidth: Math.max(1, windowWidth - padding * 2),
    availableHeight,
    menuMaxHeight: availableHeight,
  };
}
