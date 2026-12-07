export const MAX_CURSOR_TEARS = 18;

export interface CursorTear {
  x: number;
  y: number;
  bornAt: number;
  radius: number;
  duration: number;
}

export interface TearConfig {
  mode: 'hero' | 'night';
  moveDistanceThreshold: number;
  moveMinRadius: number;
  moveMaxRadius: number;
  moveDuration: number;
  clickRadius: number;
  clickDuration: number;
  liveCursorRadius: number;
  openingDelay: number;
  openingDuration: number;
}

export const HERO_TEAR_CONFIG: TearConfig = {
  mode: 'hero',
  moveDistanceThreshold: 0.055,
  moveMinRadius: 0.085,
  moveMaxRadius: 0.115,
  moveDuration: 2.8,
  clickRadius: 0.17,
  clickDuration: 4.2,
  liveCursorRadius: 0.075,
  openingDelay: 0.35,
  openingDuration: 1.5,
};

export const NIGHT_TEAR_CONFIG: TearConfig = {
  mode: 'night',
  moveDistanceThreshold: 0.055,
  moveMinRadius: 0.085,
  moveMaxRadius: 0.115,
  moveDuration: 3.6,
  clickRadius: 0.17,
  clickDuration: 4.2,
  liveCursorRadius: 0.075,
  openingDelay: 0.2,
  openingDuration: 1.35,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Convert client/canvas pixel coordinates to aspect-corrected coordinates
 * with origin at the centre and height spanning 1.0 unit (y in [-0.5, +0.5],
 * x in [-aspect/2, +aspect/2], +y upward matching WebGL).
 */
export function clientToAspectCoords(
  localX: number,
  localY: number,
  width: number,
  height: number
): { x: number; y: number } {
  const safeH = Math.max(1, height);
  const safeW = Math.max(1, width);
  const aspect = safeW / safeH;
  const nx = localX / safeW - 0.5;
  const ny = 0.5 - localY / safeH;
  return {
    x: nx * aspect,
    y: ny,
  };
}

/**
 * Opening curve for the hero base hole:
 * Wait `delay` seconds (0.35s), then open over `duration` seconds (1.5s)
 * using a quartic ease-out with a subtle organic overshoot (~4%).
 */
export function computeOpeningFactor(
  elapsedSinceLoaded: number,
  delay = HERO_TEAR_CONFIG.openingDelay,
  duration = HERO_TEAR_CONFIG.openingDuration,
  reducedMotion = false
): number {
  if (reducedMotion) return 1.0;
  if (elapsedSinceLoaded <= delay) return 0.0;
  const t = clamp((elapsedSinceLoaded - delay) / duration, 0, 1);
  const inv = 1 - t;
  const quarticOut = 1 - inv * inv * inv * inv;
  // Subtle damped overshoot peaking around t=0.68 and settling cleanly at 1.0
  const overshoot = Math.sin(t * Math.PI) * Math.pow(1 - t, 1.35) * 0.075;
  return clamp(quarticOut + overshoot, 0, 1.045);
}

/**
 * Night-band split sweep-in from the right: returns 0 (offscreen right) -> 1 (settled at ~60%).
 */
export function computeNightSweep(
  elapsedSinceVisible: number,
  delay = NIGHT_TEAR_CONFIG.openingDelay,
  duration = NIGHT_TEAR_CONFIG.openingDuration,
  reducedMotion = false
): number {
  if (reducedMotion) return 1.0;
  if (elapsedSinceVisible <= delay) return 0.0;
  const t = clamp((elapsedSinceVisible - delay) / duration, 0, 1);
  const inv = 1 - t;
  return 1 - inv * inv * inv * inv;
}

/**
 * Computes current effective radius of a cursor tear at time `nowSec`.
 * Grows in over the first 7% of its life, then shrinks smoothly away via smoothstep.
 */
export function computeTearCurrentRadius(tear: CursorTear, nowSec: number): number {
  const age = nowSec - tear.bornAt;
  if (age < 0 || age >= tear.duration) return 0;
  const life = age / tear.duration; // 0..1
  if (life < 0.07) {
    const grow = smoothstep(0, 0.07, life);
    return tear.radius * grow;
  }
  const shrink = 1 - smoothstep(0.07, 1.0, life);
  return tear.radius * shrink;
}

export class TearFieldState {
  readonly config: TearConfig;
  tears: CursorTear[] = [];
  lastSpawnPos: { x: number; y: number } | null = null;
  pointerPos: { x: number; y: number } = { x: 0, y: 0 };
  pointerActive = false;
  private rngCounter = 0;

  constructor(config: TearConfig) {
    this.config = config;
  }

  private nextRadius(): number {
    // Deterministic low-discrepancy variation within [moveMinRadius, moveMaxRadius]
    this.rngCounter = (this.rngCounter + 1) % 997;
    const frac = ((this.rngCounter * 0.61803398875) % 1 + 1) % 1;
    return (
      this.config.moveMinRadius +
      frac * (this.config.moveMaxRadius - this.config.moveMinRadius)
    );
  }

  private pushTear(tear: CursorTear): void {
    this.tears.push(tear);
    if (this.tears.length > MAX_CURSOR_TEARS) {
      this.tears.shift();
    }
  }

  onPointerMove(x: number, y: number, nowSec: number): boolean {
    this.pointerPos = { x, y };
    this.pointerActive = true;

    if (!this.lastSpawnPos) {
      this.lastSpawnPos = { x, y };
      this.pushTear({
        x,
        y,
        bornAt: nowSec,
        radius: this.nextRadius(),
        duration: this.config.moveDuration,
      });
      return true;
    }

    const dx = x - this.lastSpawnPos.x;
    const dy = y - this.lastSpawnPos.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= this.config.moveDistanceThreshold) {
      this.lastSpawnPos = { x, y };
      this.pushTear({
        x,
        y,
        bornAt: nowSec,
        radius: this.nextRadius(),
        duration: this.config.moveDuration,
      });
      return true;
    }
    return false;
  }

  onPointerClick(x: number, y: number, nowSec: number): void {
    this.pointerPos = { x, y };
    this.pointerActive = true;
    this.lastSpawnPos = { x, y };
    this.pushTear({
      x,
      y,
      bornAt: nowSec,
      radius: this.config.clickRadius,
      duration: this.config.clickDuration,
    });
  }

  onPointerLeave(): void {
    this.pointerActive = false;
    this.lastSpawnPos = null;
  }

  pruneExpired(nowSec: number): void {
    this.tears = this.tears.filter((t) => nowSec - t.bornAt < t.duration);
  }

  /**
   * Packs active tears into a flat Float32Array of length MAX_CURSOR_TEARS * 3:
   * [x, y, currentRadius, ...]
   */
  packUniforms(nowSec: number, out?: Float32Array): Float32Array {
    this.pruneExpired(nowSec);
    const buffer = out ?? new Float32Array(MAX_CURSOR_TEARS * 3);
    buffer.fill(0);
    for (let i = 0; i < this.tears.length && i < MAX_CURSOR_TEARS; i++) {
      const t = this.tears[i];
      const r = computeTearCurrentRadius(t, nowSec);
      buffer[i * 3] = t.x;
      buffer[i * 3 + 1] = t.y;
      buffer[i * 3 + 2] = r;
    }
    return buffer;
  }
}
