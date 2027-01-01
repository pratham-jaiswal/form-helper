export interface ContourWaveConfig {
  /** Total transition duration in milliseconds (recommended: 650–850ms). */
  durationMs: number;
  /** Number of topographic elevation levels across the viewport. */
  levelCount: number;
  /** Stroke width in px for minor contour lines. */
  minorStrokeWidth: number;
  /** Stroke width in px for major (index) contour lines (every 5th level). */
  majorStrokeWidth: number;
  /** Peak opacity of major index contour lines. */
  baseOpacity: number;
  /** Organic terrain noise amplitude relative to viewport span. */
  terrainAmplitude: number;
  /** Width of the travelling contour band ahead of and behind the wavefront (in normalized elevation units). */
  leadBand: number;
  trailBand: number;
  /** Cubic-bezier easing [x1, y1, x2, y2] for gentle acceleration and deceleration. */
  easing: [number, number, number, number];
}

export const CONTOUR_WAVE_CONFIG: ContourWaveConfig = {
  durationMs: 1000,
  levelCount: 44,
  minorStrokeWidth: 0.85,
  majorStrokeWidth: 1.5,
  baseOpacity: 0.92,
  terrainAmplitude: 0.16,
  leadBand: 0.34,
  trailBand: 0.42,
  easing: [0.42, 0.0, 0.22, 1],
};

export interface ContourLevel {
  elevation: number;
  isMajor: boolean;
  path: Path2D;
}

/** Evaluates a cubic-bezier easing curve at t in [0, 1]. */
export function evaluateCubicBezier(
  t: number,
  [x1, y1, x2, y2]: [number, number, number, number],
): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;

  let u = t;
  for (let i = 0; i < 6; i++) {
    const inv = 1 - u;
    const bx = 3 * inv * inv * u * x1 + 3 * inv * u * u * x2 + u * u * u;
    const dbx = 3 * inv * inv * x1 + 6 * inv * u * (x2 - x1) + 3 * u * u * (1 - x2);
    if (Math.abs(dbx) < 1e-6) break;
    u = Math.min(1, Math.max(0, u - (bx - t) / dbx));
  }

  const inv = 1 - u;
  return 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u;
}

/** Fast deterministic 2D gradient-style smooth value noise in [-1, 1]. */
function hash2(ix: number, iy: number, seed: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return (n - Math.floor(n)) * 2 - 1;
}

function smoothNoise2D(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;

  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/** Multi-octave 2D FBM noise in roughly [-1, 1] for organic topographic terrain. */
export function fbm2D(x: number, y: number, seed: number): number {
  return (
    smoothNoise2D(x, y, seed) * 0.74 +
    smoothNoise2D(x * 2.07 + 5.2, y * 2.07 + 1.3, seed + 11) * 0.22 +
    smoothNoise2D(x * 4.13 + 9.7, y * 4.13 + 4.1, seed + 23) * 0.04
  );
}

/**
 * Evaluates the normalized elevation field at viewport coordinate (x, y).
 * Combines distance from the toggle origin with smooth topographic terrain noise.
 */
export function evaluateElevation(
  x: number,
  y: number,
  originX: number,
  originY: number,
  maxCornerDist: number,
  terrainScale: number,
  terrainAmplitude: number,
  seed: number,
): number {
  const dist = Math.hypot(x - originX, y - originY) / Math.max(1, maxCornerDist);
  // Damp terrain noise near the toggle so the wave originates cleanly from the button
  const u = Math.min(1, dist / 0.14);
  const originDamp = u * u * (3 - 2 * u);
  const terrain = fbm2D(x * terrainScale, y * terrainScale, seed);
  return dist + terrain * terrainAmplitude * originDamp;
}

/**
 * Generates pre-built Path2D topographic contour levels via Marching Squares.
 * Iterates cells once and only visits levels whose threshold lies in [cellMin, cellMax].
 */
export function buildTopographicContours(
  width: number,
  height: number,
  originX: number,
  originY: number,
  maxCornerDist: number,
  config: ContourWaveConfig,
  seed: number,
): ContourLevel[] {
  const cols = Math.min(96, Math.max(64, Math.round(width / 14)));
  const rows = Math.min(64, Math.max(42, Math.round(height / 14)));
  const cellW = width / cols;
  const cellH = height / rows;
  const terrainScale = 1 / Math.max(220, Math.min(width, height) * 0.34);

  const grid = new Float32Array((rows + 1) * (cols + 1));
  let minE = Infinity;
  let maxE = -Infinity;

  for (let r = 0; r <= rows; r++) {
    const y = r * cellH;
    const rowOffset = r * (cols + 1);
    for (let c = 0; c <= cols; c++) {
      const x = c * cellW;
      const e = evaluateElevation(
        x,
        y,
        originX,
        originY,
        maxCornerDist,
        terrainScale,
        config.terrainAmplitude,
        seed,
      );
      grid[rowOffset + c] = e;
      if (e < minE) minE = e;
      if (e > maxE) maxE = e;
    }
  }

  const count = config.levelCount;
  const startE = Math.max(0.005, minE);
  const spanE = Math.max(1e-4, maxE - startE);
  const stepE = spanE / count;

  const levels: ContourLevel[] = Array.from({ length: count }, (_, i) => ({
    elevation: startE + (i + 0.5) * stepE,
    isMajor: i % 5 === 2,
    path: new Path2D(),
  }));

  for (let r = 0; r < rows; r++) {
    const y0 = r * cellH;
    const y1 = y0 + cellH;
    const r0 = r * (cols + 1);
    const r1 = (r + 1) * (cols + 1);

    for (let c = 0; c < cols; c++) {
      const v0 = grid[r0 + c];
      const v1 = grid[r0 + c + 1];
      const v2 = grid[r1 + c + 1];
      const v3 = grid[r1 + c];

      const cellMin = Math.min(v0, v1, v2, v3);
      const cellMax = Math.max(v0, v1, v2, v3);

      const firstIdx = Math.max(0, Math.ceil((cellMin - startE) / stepE - 0.5));
      const lastIdx = Math.min(count - 1, Math.floor((cellMax - startE) / stepE - 0.5));
      if (firstIdx > lastIdx) continue;

      const x0 = c * cellW;
      const x1 = x0 + cellW;

      for (let i = firstIdx; i <= lastIdx; i++) {
        const threshold = levels[i].elevation;
        const path = levels[i].path;

        const state =
          (v0 >= threshold ? 8 : 0) |
          (v1 >= threshold ? 4 : 0) |
          (v2 >= threshold ? 2 : 0) |
          (v3 >= threshold ? 1 : 0);

        if (state === 0 || state === 15) continue;

        const lerp = (a: number, b: number) => {
          const d = b - a;
          return Math.abs(d) < 1e-6 ? 0.5 : (threshold - a) / d;
        };

        const topX = x0 + lerp(v0, v1) * cellW;
        const rightY = y0 + lerp(v1, v2) * cellH;
        const bottomX = x0 + lerp(v3, v2) * cellW;
        const leftY = y0 + lerp(v0, v3) * cellH;

        const addSeg = (ax: number, ay: number, bx: number, by: number) => {
          path.moveTo(ax, ay);
          path.lineTo(bx, by);
        };

        switch (state) {
          case 1:
          case 14:
            addSeg(x0, leftY, bottomX, y1);
            break;
          case 2:
          case 13:
            addSeg(bottomX, y1, x1, rightY);
            break;
          case 3:
          case 12:
            addSeg(x0, leftY, x1, rightY);
            break;
          case 4:
          case 11:
            addSeg(topX, y0, x1, rightY);
            break;
          case 5: {
            const center = (v0 + v1 + v2 + v3) * 0.25;
            if (center >= threshold) {
              addSeg(x0, leftY, topX, y0);
              addSeg(bottomX, y1, x1, rightY);
            } else {
              addSeg(x0, leftY, bottomX, y1);
              addSeg(topX, y0, x1, rightY);
            }
            break;
          }
          case 6:
          case 9:
            addSeg(topX, y0, bottomX, y1);
            break;
          case 7:
          case 8:
            addSeg(x0, leftY, topX, y0);
            break;
          case 10: {
            const center = (v0 + v1 + v2 + v3) * 0.25;
            if (center >= threshold) {
              addSeg(x0, leftY, bottomX, y1);
              addSeg(topX, y0, x1, rightY);
            } else {
              addSeg(x0, leftY, topX, y0);
              addSeg(bottomX, y1, x1, rightY);
            }
            break;
          }
        }
      }
    }
  }

  return levels;
}

/**
 * Generates CSS `clip-path: polygon(...)` keyframes for `::view-transition-new(root)`
 * aligned with the topographic elevation field.
 */
export function buildWaveClipKeyframes(
  width: number,
  height: number,
  originX: number,
  originY: number,
  maxCornerDist: number,
  config: ContourWaveConfig,
  seed: number,
  steps = 24,
  sampleCount = 96,
): Keyframe[] {
  const keyframes: Keyframe[] = [];
  const terrainScale = 1 / Math.max(220, Math.min(width, height) * 0.34);
  const maxSweep = 1 + config.terrainAmplitude + 0.08;

  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const eased = evaluateCubicBezier(t, config.easing);
    const targetE = eased * maxSweep;
    const coords: string[] = [];

    for (let i = 0; i < sampleCount; i++) {
      const theta = (i / sampleCount) * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      let rNorm = Math.max(0, targetE);
      for (let iter = 0; iter < 2; iter++) {
        const u = Math.min(1, rNorm / 0.14);
        const originDamp = u * u * (3 - 2 * u);
        const px = originX + rNorm * maxCornerDist * cos;
        const py = originY + rNorm * maxCornerDist * sin;
        const terrain = fbm2D(px * terrainScale, py * terrainScale, seed);
        rNorm = Math.max(0, targetE - terrain * config.terrainAmplitude * originDamp);
      }

      const rPx = rNorm * maxCornerDist;
      const x = (originX + rPx * cos).toFixed(1);
      const y = (originY + rPx * sin).toFixed(1);
      coords.push(`${x}px ${y}px`);
    }

    keyframes.push({
      offset: t,
      clipPath: `polygon(${coords.join(", ")})`,
    });
  }

  return keyframes;
}
