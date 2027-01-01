import { describe, expect, it } from "vitest";
import {
  CONTOUR_WAVE_CONFIG,
  buildTopographicContours,
  buildWaveClipKeyframes,
  evaluateCubicBezier,
} from "@/lib/contour-wave";

describe("contour-wave", () => {
  it("evaluates cubic bezier endpoints accurately", () => {
    expect(evaluateCubicBezier(0, CONTOUR_WAVE_CONFIG.easing)).toBe(0);
    expect(evaluateCubicBezier(1, CONTOUR_WAVE_CONFIG.easing)).toBe(1);
    const mid = evaluateCubicBezier(0.5, CONTOUR_WAVE_CONFIG.easing);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });

  it("builds expected topographic contour levels and wave clip keyframes", () => {
    const prevPath2D = globalThis.Path2D;
    globalThis.Path2D = class MockPath2D {
      moveTo() {}
      lineTo() {}
    } as unknown as typeof Path2D;
    try {
      const contours = buildTopographicContours(800, 600, 740, 30, 900, CONTOUR_WAVE_CONFIG, 42);
      expect(contours).toHaveLength(CONTOUR_WAVE_CONFIG.levelCount);
      expect(contours.every((item) => typeof item.elevation === "number" && Boolean(item.path))).toBe(true);
    } finally {
      globalThis.Path2D = prevPath2D;
    }

    const keyframes = buildWaveClipKeyframes(800, 600, 740, 30, 900, CONTOUR_WAVE_CONFIG, 42, 12, 32);
    expect(keyframes).toHaveLength(13);
    expect(String(keyframes[0].clipPath).startsWith("polygon(")).toBe(true);
  });
});
