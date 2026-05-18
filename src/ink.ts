import { createBrowserCanvas, getReadableContext, type CanvasFactory } from "./canvas";
import { hexToRgb, textSeed } from "./color";
import { createFiberNoise, mulberry32 } from "./noise";

export type PenType = "fountain" | "ballpoint" | "marker";

export type InkBleedOptions = {
  text: string;
  font: string;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr?: number;
  color?: string;
  penType?: PenType;
  includeBackground?: boolean;
  seed?: number;
  canvasFactory?: CanvasFactory;
};

export function renderInkBleed(options: InkBleedOptions) {
  const {
    text,
    font,
    canvas,
    width,
    height,
    dpr = 1,
    color = "#0a1232",
    penType = "fountain",
    includeBackground = true,
    seed = textSeed(text),
    canvasFactory = createBrowserCanvas
  } = options;

  const ctx = getReadableContext(canvas);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const rgb = hexToRgb(color, { r: 10, g: 18, b: 50 });
  const random = mulberry32(seed);
  const realWidth = canvas.width;
  const realHeight = canvas.height;
  const paperNoise = createPaperNoise(realWidth, realHeight, random);

  if (includeBackground) {
    drawPaperBackground(ctx, realWidth, realHeight, paperNoise);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  if (!text.trim()) {
    return;
  }

  const sourceCanvas = canvasFactory(realWidth, realHeight);
  const sourceCtx = getReadableContext(sourceCanvas);
  sourceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const rotation = (random() - 0.5) * 2;
  const settings = getPenSettings(penType);

  sourceCtx.translate(width / 2, height / 2);
  sourceCtx.rotate((rotation * Math.PI) / 180);
  sourceCtx.translate(-width / 2, -height / 2);
  sourceCtx.font = font;
  sourceCtx.fillStyle = "#000";
  sourceCtx.textBaseline = "middle";
  sourceCtx.textAlign = "center";
  sourceCtx.shadowColor = "#000";
  sourceCtx.shadowBlur = settings.shadowBlur;
  sourceCtx.fillText(text, width / 2, height / 2);

  const sourcePixels = sourceCtx.getImageData(0, 0, realWidth, realHeight).data;
  const result = new Float32Array(realWidth * realHeight * 4);

  displaceInk({
    result,
    sourcePixels,
    width: realWidth,
    height: realHeight,
    paperNoise,
    random,
    rgb,
    displacementScale: 4,
    starvationRate: settings.starvationRate
  });

  addEdgeBleed({
    result,
    width: realWidth,
    height: realHeight,
    paperNoise,
    random,
    rgb,
    bleedDistance: settings.bleedDistance
  });

  compositeInk(ctx, result, includeBackground);
  drawPoolingLayer(ctx, text, font, width, height, rotation, color, includeBackground);
}

function createPaperNoise(width: number, height: number, random: () => number) {
  const noise1 = createFiberNoise(width, height, 4, random);
  const noise2 = createFiberNoise(width, height, 12, random);
  const noise3 = createFiberNoise(width, height, 32, random);

  return (x: number, y: number) => noise1(x, y) * 0.5 + noise2(x, y) * 0.3 + noise3(x, y) * 0.2;
}

function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  paperNoise: (x: number, y: number) => number
) {
  const imageData = ctx.createImageData(width, height);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const n = paperNoise(x, y);
      imageData.data[idx] = 238 + n * 10;
      imageData.data[idx + 1] = 234 + n * 12;
      imageData.data[idx + 2] = 224 + n * 16;
      imageData.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

function getPenSettings(penType: PenType) {
  if (penType === "ballpoint") {
    return { shadowBlur: 0.5, bleedDistance: 1, starvationRate: 0.7 };
  }

  if (penType === "marker") {
    return { shadowBlur: 3.5, bleedDistance: 8, starvationRate: 0.98 };
  }

  return { shadowBlur: 1.8, bleedDistance: 6, starvationRate: 0.9 };
}

type InkDisplacementOptions = {
  result: Float32Array;
  sourcePixels: Uint8ClampedArray;
  width: number;
  height: number;
  paperNoise: (x: number, y: number) => number;
  random: () => number;
  rgb: { r: number; g: number; b: number };
  displacementScale: number;
  starvationRate: number;
};

function displaceInk(options: InkDisplacementOptions) {
  const { result, sourcePixels, width, height, paperNoise, random, rgb, displacementScale, starvationRate } = options;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sourceIndex = (y * width + x) * 4;
      const alpha = sourcePixels[sourceIndex + 3] / 255;

      if (alpha < 0.02) {
        continue;
      }

      const grain = paperNoise(x, y);
      const dx = (paperNoise(Math.min(x + 1, width - 1), y) - grain) * displacementScale;
      const dy = (paperNoise(x, Math.min(y + 1, height - 1)) - grain) * displacementScale;
      const sourceX = Math.round(x - dx);
      const sourceY = Math.round(y - dy);

      if (sourceX < 0 || sourceX >= width || sourceY < 0 || sourceY >= height) {
        continue;
      }

      const displacedAlpha = sourcePixels[(sourceY * width + sourceX) * 4 + 3] / 255;

      if (displacedAlpha <= 0.05 || (grain > starvationRate && random() > 0.8)) {
        continue;
      }

      const targetIndex = (y * width + x) * 4;
      const finalAlpha = displacedAlpha * (0.6 + (1 - grain) * 0.4);

      if (finalAlpha * 255 > result[targetIndex + 3]) {
        result[targetIndex] = rgb.r;
        result[targetIndex + 1] = rgb.g;
        result[targetIndex + 2] = rgb.b;
        result[targetIndex + 3] = finalAlpha * 255;
      }
    }
  }
}

type EdgeBleedOptions = {
  result: Float32Array;
  width: number;
  height: number;
  paperNoise: (x: number, y: number) => number;
  random: () => number;
  rgb: { r: number; g: number; b: number };
  bleedDistance: number;
};

function addEdgeBleed(options: EdgeBleedOptions) {
  const { result, width, height, paperNoise, random, rgb, bleedDistance } = options;

  for (let y = bleedDistance; y < height - bleedDistance; y += 1) {
    for (let x = bleedDistance; x < width - bleedDistance; x += 1) {
      const sourceIndex = (y * width + x) * 4;

      if (result[sourceIndex + 3] < 60) {
        continue;
      }

      const isEdge =
        result[((y - 1) * width + x) * 4 + 3] < 20 ||
        result[((y + 1) * width + x) * 4 + 3] < 20;

      if (!isEdge) {
        continue;
      }

      const grain = paperNoise(x, y);
      const angle = grain * Math.PI * 4;
      const bx = Math.cos(angle);
      const by = Math.sin(angle);
      const length = 1 + random() * bleedDistance * (1 - grain + 0.2);

      for (let step = 1; step <= length; step += 1) {
        const tx = Math.round(x + bx * step + (random() - 0.5) * 1.5);
        const ty = Math.round(y + by * step + (random() - 0.5) * 1.5);

        if (tx < 0 || tx >= width || ty < 0 || ty >= height) {
          continue;
        }

        const targetIndex = (ty * width + tx) * 4;
        const isFar = step / length > 0.5;
        const bleedAlpha = (1 - step / length) * 120 * (0.4 + random() * 0.6);

        if (bleedAlpha > result[targetIndex + 3]) {
          result[targetIndex] = isFar ? 20 + random() * 20 : rgb.r;
          result[targetIndex + 1] = isFar ? 40 + random() * 30 : rgb.g + 10;
          result[targetIndex + 2] = isFar ? 120 + random() * 40 : rgb.b + 20;
          result[targetIndex + 3] = bleedAlpha;
        }
      }
    }
  }
}

function compositeInk(ctx: CanvasRenderingContext2D, result: Float32Array, includeBackground: boolean) {
  const finalImageData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);

  for (let i = 0; i < result.length; i += 4) {
    const alpha = result[i + 3] / 255;

    if (alpha <= 0) {
      continue;
    }

    if (includeBackground) {
      const paperR = finalImageData.data[i];
      const paperG = finalImageData.data[i + 1];
      const paperB = finalImageData.data[i + 2];
      const multiplyR = (paperR * result[i]) / 255;
      const multiplyG = (paperG * result[i + 1]) / 255;
      const multiplyB = (paperB * result[i + 2]) / 255;

      finalImageData.data[i] = paperR * (1 - alpha) + multiplyR * alpha;
      finalImageData.data[i + 1] = paperG * (1 - alpha) + multiplyG * alpha;
      finalImageData.data[i + 2] = paperB * (1 - alpha) + multiplyB * alpha;
    } else {
      finalImageData.data[i] = result[i];
      finalImageData.data[i + 1] = result[i + 1];
      finalImageData.data[i + 2] = result[i + 2];
      finalImageData.data[i + 3] = result[i + 3];
    }
  }

  ctx.putImageData(finalImageData, 0, 0);
}

function drawPoolingLayer(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: string,
  width: number,
  height: number,
  rotation: number,
  color: string,
  includeBackground: boolean
) {
  ctx.save();
  ctx.globalCompositeOperation = includeBackground ? "multiply" : "source-over";
  ctx.globalAlpha = 0.25;
  ctx.translate(width / 2, height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.translate(-width / 2, -height / 2);
  ctx.font = font;
  ctx.fillStyle = includeBackground ? "#020308" : color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(text, width / 2, height / 2);
  ctx.restore();
}
