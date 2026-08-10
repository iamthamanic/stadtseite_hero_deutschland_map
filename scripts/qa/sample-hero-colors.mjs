/**
 * Hero color calibration probe — compares the rendered hero against reference artwork.
 *
 * Samples the map zone of a live screenshot and reports the calibration metrics from
 * .qa/acceptance/hero-map-color-calibration.md. Exits non-zero when any channel drifts
 * past tolerance, so the look is regression-checked by numbers instead of by eye.
 *
 * Pixel decoding happens in the browser via canvas — no image library needed.
 *
 * Usage: node scripts/qa/sample-hero-colors.mjs [url] [--write path.png]
 * Location: scripts/qa/sample-hero-colors.mjs
 */
import { chromium } from "playwright";

const DEFAULT_URL = "http://localhost:3000/demo/halteverbot-berlin";
const VIEWPORT = { width: 1440, height: 900 };
/**
 * Reference artwork values, measured once from the approved design screenshot.
 * Percentiles rather than min/max: the extremes track where the order form bar
 * happens to sit, which differs between reference and our viewport.
 */
const REFERENCE = {
  fieldShadow: [25, 64, 136],
  fieldMedian: [56, 103, 173],
  brightestLines: [148, 207, 240],
};
/** Screenshots differ in scale and compression, so demand closeness, not equality. */
const TOLERANCE = 20;
/** Map zone as fractions of the image: right side, clear of header and form. */
const ZONE = { x0: 0.6, y0: 0.18, x1: 0.97, y1: 0.62 };

function hex([r, g, b]) {
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

function maxChannelDrift(actual, expected) {
  return Math.max(...actual.map((c, i) => Math.abs(c - expected[i])));
}

/** Runs inside the page: decode data URL, sample the zone, return aggregates. */
function sampleInPage({ dataUrl, zone }) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error("screenshot failed to decode"));
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const x0 = Math.floor(img.width * zone.x0);
      const y0 = Math.floor(img.height * zone.y0);
      const w = Math.floor(img.width * zone.x1) - x0;
      const h = Math.floor(img.height * zone.y1) - y0;
      const { data } = ctx.getImageData(x0, y0, w, h);

      const pixels = [];
      for (let i = 0; i < data.length; i += 4) {
        pixels.push([data[i], data[i + 1], data[i + 2]]);
      }
      const average = (list) => {
        const sum = list.reduce(
          (acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]],
          [0, 0, 0],
        );
        return sum.map((c) => Math.round(c / list.length));
      };
      const byLuminance = [...pixels].sort(
        (a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]),
      );
      const at = (p) => byLuminance[Math.floor(byLuminance.length * p)];
      const slice = Math.max(1, Math.floor(pixels.length / 50));

      resolve({
        fieldShadow: at(0.1),
        fieldMedian: at(0.5),
        brightestLines: average(byLuminance.slice(-slice)),
      });
    };
    img.src = dataUrl;
  });
}

async function main() {
  const args = process.argv.slice(2);
  const writeIndex = args.indexOf("--write");
  const writePath = writeIndex >= 0 ? args[writeIndex + 1] : null;
  const positional = args.filter(
    (arg, i) => !arg.startsWith("--") && i !== writeIndex + 1,
  );
  const url = positional[0] ?? DEFAULT_URL;

  const browser = await chromium.launch();
  let measured;
  try {
    const page = await browser.newPage({ viewport: VIEWPORT });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForSelector('[data-germany-map="active"]', { timeout: 15000 });
    // Let the radar animation settle so sampling is not caught mid-ripple.
    await page.waitForTimeout(500);
    const buffer = await page.screenshot(
      writePath ? { path: writePath } : undefined,
    );
    const dataUrl = `data:image/png;base64,${buffer.toString("base64")}`;
    measured = await page.evaluate(sampleInPage, { dataUrl, zone: ZONE });
  } finally {
    await browser.close();
  }

  let failed = false;
  console.log(`Hero color calibration — ${url}\n`);
  for (const [key, expected] of Object.entries(REFERENCE)) {
    const actual = measured[key];
    const drift = maxChannelDrift(actual, expected);
    const ok = drift <= TOLERANCE;
    if (!ok) failed = true;
    console.log(
      `${ok ? "PASS" : "FAIL"}  ${key.padEnd(15)} soll ${hex(expected)}  ist ${hex(actual)}  Δmax ${drift}`,
    );
  }
  if (writePath) console.log(`\nScreenshot: ${writePath}`);

  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error("[sample-hero-colors] failed:", err);
  process.exit(1);
});
