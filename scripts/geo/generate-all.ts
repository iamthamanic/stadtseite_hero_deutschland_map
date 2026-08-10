/**
 * Generate all runtime geo assets (no validate/report).
 * Location: scripts/geo/generate-all.ts
 */
import { downloadBkg } from "./download-bkg";
import { downloadDestatis } from "./download-destatis";
import {
  generateCityAssets,
  generateCityIndex,
} from "./generate-city-index";
import { generateMapGeometry } from "./generate-map-geometry";
import { generateGoldenPostcodePoints } from "./generate-postcode-points";
import { generatePlzLocalities } from "./generate-plz-localities";
import { generatePlzDemoLookup } from "./generate-plz-demo-lookup";
import { syncCrestsForLocalities } from "./sync-crests-for-localities";

async function main(): Promise<void> {
  downloadDestatis();
  await downloadBkg();
  generateCityAssets();
  generateMapGeometry();
  // Postcode points first — city index remaps Destatis Sitz-PLZ against them.
  await generateGoldenPostcodePoints();
  generateCityIndex();
  generatePlzLocalities();
  // Re-attach AGS + crest index from Wikidata cache / local files (no Commons download).
  await syncCrestsForLocalities({ enrichOnly: true, svgOnly: true });
  generatePlzDemoLookup();
  console.log("geo:generate complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
