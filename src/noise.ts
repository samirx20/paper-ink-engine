export type RandomSource = () => number;

export function mulberry32(seed: number): RandomSource {
  let state = seed | 0;

  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function createFiberNoise(
  width: number,
  height: number,
  scale: number,
  random: RandomSource
) {
  const gridWidth = Math.ceil(width / scale) + 1;
  const gridHeight = Math.ceil(height / scale) + 1;
  const grid = new Float32Array(gridWidth * gridHeight);

  for (let i = 0; i < grid.length; i += 1) {
    grid[i] = random();
  }

  return (x: number, y: number) => {
    const gx = x / scale;
    const gy = y / scale;
    const gxi = Math.floor(gx);
    const gyi = Math.floor(gy);
    const tx = gx - gxi;
    const ty = gy - gyi;
    const sx = smoothstep(tx);
    const sy = smoothstep(ty);

    const c00 = grid[gyi * gridWidth + gxi] ?? 0;
    const c10 = grid[gyi * gridWidth + gxi + 1] ?? c00;
    const c01 = grid[(gyi + 1) * gridWidth + gxi] ?? c00;
    const c11 = grid[(gyi + 1) * gridWidth + gxi + 1] ?? c01;

    return lerp(lerp(c00, c10, sx), lerp(c01, c11, sx), sy);
  };
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smoothstep(t: number) {
  return t * t * (3 - 2 * t);
}
