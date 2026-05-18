export type CanvasFactory = (width: number, height: number) => HTMLCanvasElement;

export function createBrowserCanvas(width: number, height: number) {
  if (typeof document === "undefined") {
    throw new Error("paper-ink-engine needs a browser canvas or a custom canvasFactory.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function getReadableContext(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) {
    throw new Error("Could not create a 2D canvas context.");
  }

  return ctx;
}
