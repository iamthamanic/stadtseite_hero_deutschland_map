import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/**
 * Universal smoke — home + demo link.
 * Location: e2e/smoke.app-loads.spec.ts
 */
const EVIDENCE_DIR = ".qa/evidence/smoke";

test.beforeAll(() => {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
});

test("app loads and shows main shell", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /City Hero Map/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Demo Berlin öffnen/i })).toBeVisible();

  await page.screenshot({
    path: path.join(EVIDENCE_DIR, "01-app-loads.png"),
    fullPage: true,
  });

  expect(errors, `Console errors: ${errors.join(", ")}`).toEqual([]);
});

test("primary navigation reaches Berlin demo", async ({ page }) => {
  await page.goto("/");
  await Promise.all([
    page.waitForURL(/\/demo\/halteverbot-berlin/),
    page.getByRole("link", { name: /Demo Berlin öffnen/i }).click(),
  ]);
  await expect(
    page.getByRole("heading", { name: /Halteverbot für Berlin/i }),
  ).toBeVisible();
  await page.screenshot({
    path: path.join(EVIDENCE_DIR, "02-nav-demo-berlin.png"),
    fullPage: true,
  });
});
