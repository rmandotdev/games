import { describe, expect, it } from "bun:test";
import { getTubeLayout, getViewportMetrics, TUBE_GAP_RATIO } from "#lib/layout";

const SMALL_SCREENS = [
  { name: "small portrait", width: 320, height: 568 },
  { name: "small landscape", width: 568, height: 320 },
  { name: "tiny square", width: 320, height: 320 },
  { name: "phone portrait", width: 390, height: 844 },
  { name: "phone landscape", width: 844, height: 390 },
] as const;

const TUBE_COUNTS = [3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 15, 16, 18];

describe("tube layout", () => {
  for (const screen of SMALL_SCREENS) {
    it(`fits all tubes on ${screen.name}`, () => {
      const metrics = getViewportMetrics(screen.width, screen.height);

      for (const tubeCount of TUBE_COUNTS) {
        const layout = getTubeLayout(
          tubeCount,
          metrics.availableWidth,
          metrics.availableHeight,
        );
        const tubesPerRow = Math.ceil(tubeCount / layout.rowCount);
        const totalWidth =
          tubesPerRow * layout.tubeWidth + (tubesPerRow - 1) * layout.gap;
        const totalHeight =
          layout.rowCount * layout.tubeHeight +
          (layout.rowCount - 1) * layout.gap;

        expect(totalWidth).toBeLessThanOrEqual(metrics.availableWidth + 1e-6);
        expect(totalHeight).toBeLessThanOrEqual(metrics.availableHeight + 1e-6);
        expect(layout.gap).toBeCloseTo(layout.tubeWidth * TUBE_GAP_RATIO);
        expect(layout.rowCount).toBeLessThanOrEqual(4);
      }
    });
  }
});
