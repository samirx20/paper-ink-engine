import { rm } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const targets = ["dist", "coverage", ".turbo", ".tsbuildinfo"];

await Promise.all(
  targets.map((target) =>
    rm(resolve(root, target), {
      recursive: true,
      force: true
    })
  )
);

console.log("Cleaned generated files.");
