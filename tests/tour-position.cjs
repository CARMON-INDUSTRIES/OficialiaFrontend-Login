const fs = require("node:fs");
const assert = require("node:assert/strict");
const source = fs.readFileSync("src/lib/tourPosition.js", "utf8").replace("export function", "function");
const position = new Function(source + ";return positionTour;")();
for (const width of [320, 390, 768, 1440]) {
  for (const target of [
    null,
    { top: 20, bottom: 64, left: width - 64, width: 44 },
    { top: 710, bottom: 766, left: width - 80, width: 56 },
    { top: 250, bottom: 280, left: 10, width: 20 },
  ]) {
    const panel = position(target, { height: 240 }, { width, height: 800 });
    assert(panel.left >= 12);
    assert(panel.left + panel.width <= width - 12);
    assert(panel.top >= 12);
    assert(panel.top + 240 <= 788);
    if (panel.arrow) {
      assert(panel.arrow.left >= 18 && panel.arrow.left <= panel.width - 18);
    }
  }
}
const below = position({ top: 20, bottom: 64, left: 100, width: 40 }, { height: 240 }, { width: 800, height: 800 });
assert.equal(below.arrow.side, "top");
const above = position({ top: 710, bottom: 766, left: 100, width: 40 }, { height: 240 }, { width: 800, height: 800 });
assert.equal(above.arrow.side, "bottom");
console.log("Notas y flechas dentro de pantalla verificadas en cuatro anchos.");
