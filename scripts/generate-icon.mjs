import { Resvg } from "@resvg/resvg-js";
import { readFileSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const svgPath = resolve(__dirname, "../src-tauri/icons/app-icon.svg");
const pngPath = resolve(__dirname, "../src-tauri/icons/app-icon-1024.png");

const svg = readFileSync(svgPath, "utf8");
const resvg = new Resvg(svg, {
  fitTo: { mode: "width", value: 1024 },
});
const rendered = resvg.render();
const png = rendered.asPng();
writeFileSync(pngPath, png);
console.log("Icon PNG written to:", pngPath);
