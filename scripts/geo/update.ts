/**
 * Monthly-style update: download → generate → validate → report (opens as PR in CI later).
 * Location: scripts/geo/update.ts
 */
import { downloadBkg } from "./download-bkg";
import { downloadDestatis } from "./download-destatis";
import {
  generateCityAssets,
  generateCityIndex,
} from "./generate-city-index";
import { generateGeoReport } from "./generate-geo-report";
import { generateMapGeometry } from "./generate-map-geometry";
import { generateGoldenPostcodePoints } from "./generate-postcode-points";
import { validateGeoData } from "./validate-geo-data";

async function main(): Promise<void> {
  downloadDestatis();
  await downloadBkg();
  generateCityAssets();
  generateMapGeometry();
  await generateGoldenPostcodePoints();
  generateCityIndex();
  validateGeoData();
  generateGeoReport();
  console.log("geo:update complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
