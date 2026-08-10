/**
 * Server-only sync PLZ lookup (bundles JSON on the server, not in client JS).
 * Location: src/lib/geo/lookupDemoPostcode.server.ts
 */
import lookupJson from "@/data/generated/plz-demo-lookup.generated.json";
import {
  lookupInData,
  type DemoPostcodeResult,
  type PlzDemoLookupFile,
} from "./lookupDemoPostcode";

const DATA = (lookupJson as unknown as PlzDemoLookupFile).data;

export function lookupDemoPostcode(raw: string): DemoPostcodeResult {
  return lookupInData(DATA, raw);
}
