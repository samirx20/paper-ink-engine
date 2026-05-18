export type Rgb = {
  r: number;
  g: number;
  b: number;
};

export function hexToRgb(hex: string, fallback: Rgb): Rgb {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);

  if (!result) {
    return fallback;
  }

  return {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  };
}

export function textSeed(text: string, fallback = 42) {
  let seed = 0;

  for (let i = 0; i < text.length; i += 1) {
    seed += text.charCodeAt(i) * (i + 1);
  }

  return seed || fallback;
}
