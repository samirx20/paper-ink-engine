import { renderInkBleed, renderStamp } from "../dist/index.js";

const text = document.querySelector("#text");
const color = document.querySelector("#color");
const mode = document.querySelector("#mode");
const button = document.querySelector("#render");
const canvas = document.querySelector("#canvas");

function render() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (mode.value === "stamp") {
    renderStamp({
      text: text.value,
      font: "Georgia, serif",
      canvas,
      width: 600,
      height: 600,
      dpr,
      color: color.value,
      seed: 1234
    });
    canvas.style.aspectRatio = "1 / 1";
    return;
  }

  renderInkBleed({
    text: text.value,
    font: "80px Georgia, serif",
    canvas,
    width: 600,
    height: 300,
    dpr,
    color: color.value,
    penType: "fountain",
    seed: 1234
  });
  canvas.style.aspectRatio = "2 / 1";
}

button.addEventListener("click", render);
text.addEventListener("input", render);
color.addEventListener("input", render);
mode.addEventListener("change", render);

render();
