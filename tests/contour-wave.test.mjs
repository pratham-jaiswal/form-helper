import assert from "node:assert/strict";
import test from "node:test";
import {
  CONTOUR_WAVE_CONFIG,
  buildTopographicContours,
  buildWaveClipKeyframes,
  evaluateCubicBezier,
} from "../src/lib/contour-wave.ts";

test("evaluates cubic bezier endpoints accurately", () => {
  assert.equal(evaluateCubicBezier(0, CONTOUR_WAVE_CONFIG.easing), 0);
  assert.equal(evaluateCubicBezier(1, CONTOUR_WAVE_CONFIG.easing), 1);
  const mid = evaluateCubicBezier(0.5, CONTOUR_WAVE_CONFIG.easing);
  assert.ok(mid > 0 && mid < 1);
});

test("builds expected topographic contour levels and wave clip keyframes", () => {
  const prevPath2D = globalThis.Path2D;
  globalThis.Path2D = class MockPath2D {
    moveTo() {}
    lineTo() {}
  };
  try {
    const contours = buildTopographicContours(800, 600, 740, 30, 900, CONTOUR_WAVE_CONFIG, 42);
    assert.equal(contours.length, CONTOUR_WAVE_CONFIG.levelCount);
    assert.ok(contours.every((item) => typeof item.elevation === "number" && item.path));
  } finally {
    globalThis.Path2D = prevPath2D;
  }

  const keyframes = buildWaveClipKeyframes(800, 600, 740, 30, 900, CONTOUR_WAVE_CONFIG, 42, 12, 32);
  assert.equal(keyframes.length, 13);
  assert.ok(String(keyframes[0].clipPath).startsWith("polygon("));
});
