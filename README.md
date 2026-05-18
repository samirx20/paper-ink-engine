# Paper Ink Engine

A small TypeScript library for drawing paper-like ink and stamp effects on an HTML canvas.

This project is meant to be easy to copy into a browser app, a Vite demo, a Next.js tool, or a small design prototype. It does not need a server.

## Setup

Clone the repo and install dependencies:

```bash
npm install
```

Build the library:

```bash
npm run build
```

Open the demo:

```bash
npm run build
```

Then open `demo/index.html` in your browser.

The demo imports from `dist/`, so run the build command first.

## Use It

```ts
import { renderInkBleed } from "paper-ink-engine";

const canvas = document.querySelector("canvas");

if (canvas) {
  renderInkBleed({
    canvas,
    text: "Ada Lovelace",
    font: "80px Georgia, serif",
    width: 600,
    height: 300,
    dpr: window.devicePixelRatio || 1,
    color: "#0a1232",
    penType: "fountain",
    seed: 1234
  });
}
```

Stamp example:

```ts
import { renderStamp } from "paper-ink-engine";

const canvas = document.querySelector("canvas");

if (canvas) {
  await renderStamp({
    canvas,
    text: "Example Studio",
    font: "Georgia, serif",
    width: 600,
    height: 600,
    dpr: window.devicePixelRatio || 1,
    color: "#be1e2d",
    seed: 1234
  });
}
```

## Scripts

```bash
npm run build
npm run typecheck
npm run clean
npm run ci
```

`npm run clean` removes generated files like `dist/` and `coverage/`.

## Project Checklist

Before publishing a release:

- `npm install` has been run from this folder.
- `npm run ci` passes.
- `CHANGELOG.md` has the new version notes.
- `README.md` examples still match the public API.
- The demo works after `npm run build`.
- No `.env` file or private credential is committed.

## Notes

This library works in browsers. If you want to use it in Node.js, pass a `canvasFactory` that returns a compatible canvas implementation.

The rendering is seeded. Use the same `seed`, `text`, size, and options when you want repeatable output.

## Responsible Use

This project is for canvas rendering, synthetic data, visual prototyping, and document-effect research. Do not use it to impersonate real signatures, official approvals, or legal documents.
