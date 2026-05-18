import { createBrowserCanvas, getReadableContext, type CanvasFactory } from "./canvas";
import { hexToRgb, textSeed } from "./color";
import { createFiberNoise, mulberry32 } from "./noise";

export type StampOptions = {
  text: string;
  font: string;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr?: number;
  fontSize?: number;
  color?: string;
  logo?: CanvasImageSource | null;
  includeBackground?: boolean;
  seed?: number;
  canvasFactory?: CanvasFactory;
};

export async function renderStamp(options: StampOptions) {
  const {
    text,
    font,
    canvas,
    width,
    height,
    dpr = 1,
    fontSize = 80,
    color = "#be1e2d",
    logo = null,
    includeBackground = true,
    seed = textSeed(text),
    canvasFactory = createBrowserCanvas
  } = options;

  const ctx = getReadableContext(canvas);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const random = mulberry32(seed);
  const realWidth = canvas.width;
  const realHeight = canvas.height;
  const rgb = hexToRgb(color, { r: 190, g: 30, b: 45 });
  const paperNoise = createPaperNoise(realWidth, realHeight, random);

  if (includeBackground) {
    drawPaperBackground(ctx, realWidth, realHeight, paperNoise);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  const sourceCanvas = canvasFactory(realWidth, realHeight);
  const sourceCtx = getReadableContext(sourceCanvas);
  sourceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawCleanStamp(sourceCtx, {
    text,
    font,
    width,
    height,
    fontSize,
    logo,
    rotation: (random() - 0.5) * 6
  });

  const sourcePixels = sourceCtx.getImageData(0, 0, realWidth, realHeight).data;
  const result = new Float32Array(realWidth * realHeight * 4);

  displaceStampInk({
    sourcePixels,
    result,
    width: realWidth,
    height: realHeight,
    paperNoise,
    random,
    rgb
  });

  addStampBleed({
    result,
    width: realWidth,
    height: realHeight,
    paperNoise,
    random,
    rgb
  });

  compositeStamp(ctx, result, includeBackground);
}

function drawCleanStamp(
  ctx: CanvasRenderingContext2D,
  options: {
    text: string;
    font: string;
    width: number;
    height: number;
    fontSize: number;
    logo: CanvasImageSource | null;
    rotation: number;
  }
) {
  const { text, font, width, height, fontSize, logo, rotation } = options;
  const centerX = width / 2;
  const centerY = height / 2;
  const outerRadius = Math.min(width, height) * 0.42;
  const innerRadius = outerRadius * 0.95;
  const middleRadius = outerRadius * 0.74;
  const textRadius = outerRadius * 0.845;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.translate(-centerX, -centerY);

  ctx.strokeStyle = "#000";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(centerX, centerY, middleRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = `bold ${fontSize * 0.35}px ${font}`;
  ctx.fillStyle = "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  drawTextOnArc(ctx, text.toUpperCase(), centerX, centerY, textRadius, 0);

  if (logo) {
    const logoSize = middleRadius * 1.6;
    const image = logo as { width?: number; height?: number };
    const imageWidth = image.width || logoSize;
    const imageHeight = image.height || logoSize;
    const aspect = imageWidth / imageHeight;
    let drawWidth = logoSize;
    let drawHeight = logoSize / aspect;

    if (drawHeight > logoSize) {
      drawHeight = logoSize;
      drawWidth = logoSize * aspect;
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, middleRadius * 0.94, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logo, centerX - drawWidth / 2, centerY - drawHeight / 2, drawWidth, drawHeight);
    ctx.restore();
  } else {
    ctx.font = `bold ${fontSize * 0.5}px serif`;
    ctx.fillText("*", centerX, centerY);
  }

  ctx.restore();
}

function drawTextOnArc(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  radius: number,
  startAngle: number
) {
  const characters = text.split("");
  const totalAngle = Math.PI * 0.8;
  const anglePerChar = totalAngle / Math.max(characters.length, 1);

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(startAngle - totalAngle / 2 + anglePerChar / 2);

  for (const character of characters) {
    ctx.save();
    ctx.translate(0, -radius);
    ctx.fillText(character, 0, 0);
    ctx.restore();
    ctx.rotate(anglePerChar);
  }

  ctx.restore();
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

function displaceStampInk(options: {
  sourcePixels: Uint8ClampedArray;
  result: Float32Array;
  width: number;
  height: number;
  paperNoise: (x: number, y: number) => number;
  random: () => number;
  rgb: { r: number; g: number; b: number };
}) {
  const { sourcePixels, result, width, height, paperNoise, random, rgb } = options;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sourceIndex = (y * width + x) * 4;
      const alpha = sourcePixels[sourceIndex + 3] / 255;

      if (alpha < 0.02) {
        continue;
      }

      const grain = paperNoise(x, y);
      const dx = (paperNoise(Math.min(x + 1, width - 1), y) - grain) * 12;
      const dy = (paperNoise(x, Math.min(y + 1, height - 1)) - grain) * 12;
      const sourceX = Math.round(x - dx);
      const sourceY = Math.round(y - dy);

      if (sourceX < 0 || sourceX >= width || sourceY < 0 || sourceY >= height) {
        continue;
      }

      const displacedAlpha = sourcePixels[(sourceY * width + sourceX) * 4 + 3] / 255;

      if (displacedAlpha <= 0.05 || (grain > 0.75 && random() > 0.3)) {
        continue;
      }

      const targetIndex = (y * width + x) * 4;
      const finalAlpha = displacedAlpha * (0.35 + (1 - grain) * 0.65);

      if (finalAlpha * 255 > result[targetIndex + 3]) {
        result[targetIndex] = rgb.r;
        result[targetIndex + 1] = rgb.g;
        result[targetIndex + 2] = rgb.b;
        result[targetIndex + 3] = finalAlpha * 255;
      }
    }
  }
}

function addStampBleed(options: {
  result: Float32Array;
  width: number;
  height: number;
  paperNoise: (x: number, y: number) => number;
  random: () => number;
  rgb: { r: number; g: number; b: number };
}) {
  const { result, width, height, paperNoise, random, rgb } = options;
  const bleedDistance = 2;

  for (let y = bleedDistance; y < height - bleedDistance; y += 1) {
    for (let x = bleedDistance; x < width - bleedDistance; x += 1) {
      const sourceIndex = (y * width + x) * 4;

      if (result[sourceIndex + 3] < 80) {
        continue;
      }

      const isEdge =
        result[((y - 1) * width + x) * 4 + 3] < 30 ||
        result[((y + 1) * width + x) * 4 + 3] < 30;

      if (!isEdge) {
        continue;
      }

      const grain = paperNoise(x, y);
      const angle = grain * Math.PI * 4;
      const bx = Math.cos(angle);
      const by = Math.sin(angle);
      const length = 1 + random() * bleedDistance * (1 - grain + 0.1);

      for (let step = 1; step <= length; step += 1) {
        const tx = Math.round(x + bx * step + (random() - 0.5) * 1.5);
        const ty = Math.round(y + by * step + (random() - 0.5) * 1.5);

        if (tx < 0 || tx >= width || ty < 0 || ty >= height) {
          continue;
        }

        const targetIndex = (ty * width + tx) * 4;
        const isFar = step / length > 0.6;
        const alpha = (1 - step / length) * 100 * (0.3 + random() * 0.7);

        if (alpha > result[targetIndex + 3]) {
          result[targetIndex] = isFar ? Math.min(255, rgb.r + 15 + random() * 20) : rgb.r;
          result[targetIndex + 1] = isFar ? Math.min(255, rgb.g + 80 + random() * 30) : rgb.g + 10;
          result[targetIndex + 2] = isFar ? Math.min(255, rgb.b + 85 + random() * 40) : rgb.b + 15;
          result[targetIndex + 3] = alpha;
        }
      }
    }
  }
}

function compositeStamp(ctx: CanvasRenderingContext2D, result: Float32Array, includeBackground: boolean) {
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
