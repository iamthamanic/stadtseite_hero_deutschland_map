import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/**
 * Feature e2e for city-hero-map-v1 acceptance (browser-visible criteria).
 * Location: .qa/runs/2026-08-07-city-hero-map-v1.spec.ts
 */
const EVIDENCE = ".qa/evidence/city-hero-map-v1";
const DEMO = "/demo/halteverbot-berlin";

const BLOCKED_HOST_SNIPPETS = [
  "maps.googleapis.com",
  "mapbox.com",
  "api.mapbox.com",
  "tile.openstreetmap.org",
  "nominatim",
  "destatis.de",
  "gdz.bkg.bund.de",
  "raw.githubusercontent.com",
  "github.com/yetzt",
];

test.beforeAll(() => {
  fs.mkdirSync(EVIDENCE, { recursive: true });
});

async function waitForMap(page: Page) {
  await page.waitForSelector('[data-city-hero-visual]', { timeout: 15_000 });
  await page.waitForSelector('[data-germany-map="active"]', { timeout: 15_000 });
  await expect(page.locator('[data-germany-map="active"] svg path').first()).toBeAttached();
}

test.describe("city-hero-map-v1", () => {
  test("demo Berlin: photo + map + HTML content, no live geo requests", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const blockedHits: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("request", (req) => {
      const url = req.url();
      for (const snip of BLOCKED_HOST_SNIPPETS) {
        if (url.includes(snip)) blockedHits.push(url);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(DEMO);
    await waitForMap(page);

    await expect(
      page.getByRole("heading", { name: /Halteverbot für Berlin/i }),
    ).toBeVisible();
    await expect(page.getByText(/nur 89/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Jetzt bestellen/i })).toBeVisible();
    await expect(page.getByPlaceholder(/^PLZ$/i)).toHaveValue("10178");
    await expect(page.locator('[data-city-hero-visual] img').first()).toBeVisible();
    await expect(page.locator('[data-germany-map="active"]')).toBeVisible();
    // SVG paths can be "hidden" to Playwright under filters/masks — assert attached + marker present
    await expect(page.locator('[data-germany-map="active"] svg path').first()).toBeAttached();
    await expect(page.locator('[data-germany-map="active"] svg circle').first()).toBeAttached();

    await page.screenshot({
      path: path.join(EVIDENCE, "01-demo-berlin-desktop.png"),
      fullPage: true,
    });

    expect(pageErrors, pageErrors.join("\n")).toEqual([]);
    expect(blockedHits, `Live geo requests: ${blockedHits.join(", ")}`).toEqual(
      [],
    );
  });

  test("mobile viewport: map visible, content readable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(DEMO);
    await waitForMap(page);

    await expect(
      page.getByRole("heading", { name: /Halteverbot für Berlin/i }),
    ).toBeVisible();
    await expect(page.locator('[data-germany-map="active"] svg path').first()).toBeAttached();

    await page.screenshot({
      path: path.join(EVIDENCE, "02-demo-berlin-mobile.png"),
      fullPage: true,
    });
  });

  test("preset map_focus changes data-preset attribute", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${DEMO}?preset=map_focus`);
    await waitForMap(page);

    await expect(page.locator('[data-city-hero-visual]')).toHaveAttribute(
      "data-preset",
      "map_focus",
    );
    await expect(
      page.getByRole("heading", { name: /Halteverbot für Berlin/i }),
    ).toBeVisible();

    await page.screenshot({
      path: path.join(EVIDENCE, "03-preset-map-focus.png"),
      fullPage: true,
    });
  });

  test("missing crest: label without broken image", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${DEMO}?crest=0`);
    await waitForMap(page);

    // City has no crestUrl — crest toggle true/false both must not show broken image
    const broken = page.locator('img[alt=""], img').filter({ has: page.locator('[src=""]') });
    // Ensure no SVG image with empty href for crest
    const crestImages = page.locator('[data-city-hero-visual] svg image');
    await expect(crestImages).toHaveCount(0);

    await expect(page.locator('[data-city-hero-visual] svg text')).toContainText(
      "Berlin",
    );

    await page.screenshot({
      path: path.join(EVIDENCE, "04-missing-crest.png"),
      fullPage: true,
    });

    void broken;
  });

  test("H-01 deterministic marker across reload", async ({ page }) => {
    await page.goto(DEMO);
    await waitForMap(page);

    const readMarker = async () => {
      return page
        .locator('[data-city-marker="pin"]')
        .evaluate((el) => el.getAttribute("transform") ?? "");
    };

    const first = await readMarker();
    await page.reload();
    await waitForMap(page);
    const second = await readMarker();
    expect(second).toBe(first);
    expect(first.length).toBeGreaterThan(0);
  });

  test("H-10 pin radar uses calm CSS animation", async ({ page }) => {
    await page.goto(DEMO);
    await waitForMap(page);
    const animated = await page
      .locator(".map-pin-radar__ring")
      .evaluateAll((nodes) =>
        nodes.some((n) => {
          const anim = getComputedStyle(n).animationName;
          return Boolean(anim && anim !== "none" && anim.includes("map-radar"));
        }),
      );
    expect(animated).toBe(true);
  });

  test("E10 keyboard can reach order CTA", async ({ page }) => {
    await page.goto(DEMO);
    await waitForMap(page);
    await page.keyboard.press("Tab");
    // Tab through until submit or input focused
    for (let i = 0; i < 12; i++) {
      const tag = await page.evaluate(
        () => document.activeElement?.tagName.toLowerCase() ?? "",
      );
      if (tag === "input" || tag === "button") break;
      await page.keyboard.press("Tab");
    }
    const tag = await page.evaluate(
      () => document.activeElement?.tagName.toLowerCase() ?? "",
    );
    expect(["input", "button"]).toContain(tag);
  });

  test("PLZ link: München AGS resolves different marker + form PLZ", async ({
    page,
  }) => {
    await page.goto(`${DEMO}?ags=09162000`);
    await waitForMap(page);
    await expect(
      page.getByRole("heading", { name: /Halteverbot für München/i }),
    ).toBeVisible();
    await expect(page.getByPlaceholder(/^PLZ$/i)).toHaveValue("80331");
    await expect(page.locator('[data-germany-map="active"] svg text')).toContainText(
      "München",
    );
  });

  test("PLZ input moves pin for known postcode", async ({ page }) => {
    await page.goto(DEMO);
    await waitForMap(page);
    const plz = page.getByPlaceholder(/^PLZ$/i);
    await expect(plz).toHaveValue("10178");
    await plz.fill("80331");
    await expect(page.getByText(/Pin: München/i)).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator("[data-city-pin-label]")).toHaveAttribute(
      "data-city-pin-label",
      "München",
      { timeout: 10_000 },
    );
    await expect(page.locator("[data-city-crest]")).toBeAttached({
      timeout: 10_000,
    });
  });

  test("any Berlin PLZ shows Berlin name and crest", async ({ page }) => {
    await page.goto(DEMO);
    await waitForMap(page);
    const plz = page.getByPlaceholder(/^PLZ$/i);
    await plz.fill("10115");
    await expect(page.getByText(/Pin: Berlin/i)).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator("[data-city-pin-label]")).toHaveAttribute(
      "data-city-pin-label",
      "Berlin",
    );
    await expect(page.locator("[data-city-crest]")).toBeAttached();
  });

  test("non-seed PLZ still shows locality name", async ({ page }) => {
    await page.goto(DEMO);
    await waitForMap(page);
    const plz = page.getByPlaceholder(/^PLZ$/i);
    // 04109 = Leipzig — name always; crest when catalog synced
    await plz.fill("04109");
    await expect(page.locator("[data-city-pin-label]")).toHaveAttribute(
      "data-city-pin-label",
      /Leipzig/i,
      { timeout: 10_000 },
    );
  });

  test("Leipzig PLZ shows crest when local asset exists", async ({ page }) => {
    await page.goto(DEMO);
    await waitForMap(page);
    const plz = page.getByPlaceholder(/^PLZ$/i);
    await plz.fill("04109");
    await expect(page.locator("[data-city-pin-label]")).toHaveAttribute(
      "data-city-pin-label",
      /Leipzig/i,
      { timeout: 10_000 },
    );
    // Soft: crest may still be syncing in CI without network — skip if asset missing
    const crestRes = await page.request.get("/api/demo/postcode?plz=04109");
    const body = (await crestRes.json()) as { crestUrl?: string | null };
    if (body.crestUrl) {
      await expect(page.locator("[data-city-crest]")).toBeAttached({
        timeout: 10_000,
      });
    }
  });

  test("reduced motion still loads map", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(DEMO);
    await waitForMap(page);
    await expect(page.locator('[data-germany-map="active"] svg path').first()).toBeAttached();
  });
});
