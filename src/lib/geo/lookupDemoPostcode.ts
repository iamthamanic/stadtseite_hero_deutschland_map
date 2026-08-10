/**
 * PLZ → pin resolve helpers. Client loads the index lazily from /data.
 * Location: src/lib/geo/lookupDemoPostcode.ts
 */

/** Packed row: [lat, lng, name, ags|null, crestUrl|null] */
export type PlzDemoLookupRow = [
  lat: number,
  lng: number,
  name: string,
  ags: string | null,
  crestUrl: string | null,
];

export type PlzDemoLookupFile = {
  meta: { count: number };
  data: Record<string, PlzDemoLookupRow>;
};

export type DemoPostcodeHit = {
  ok: true;
  postcode: string;
  lat: number;
  lng: number;
  cityName: string | null;
  ags: string | null;
  crestUrl: string | null;
};

export type DemoPostcodeMiss = {
  ok: false;
  error: "invalid_plz" | "not_found";
  postcode?: string;
};

export type DemoPostcodeResult = DemoPostcodeHit | DemoPostcodeMiss;

export function lookupInData(
  data: Record<string, PlzDemoLookupRow>,
  raw: string,
): DemoPostcodeResult {
  const postcode = raw.replace(/\D/g, "").slice(0, 5);
  if (!/^\d{5}$/.test(postcode)) {
    return { ok: false, error: "invalid_plz", postcode };
  }

  const row = data[postcode];
  if (!row) {
    return { ok: false, error: "not_found", postcode };
  }

  const [lat, lng, name, ags, crestUrl] = row;
  return {
    ok: true,
    postcode,
    lat,
    lng,
    cityName: name || null,
    ags,
    crestUrl,
  };
}

const LOOKUP_URL = "/data/plz-demo-lookup.generated.json";

let clientData: Record<string, PlzDemoLookupRow> | null = null;
let clientLoad: Promise<Record<string, PlzDemoLookupRow>> | null = null;

/** Fetch+cache the compact PLZ index (keeps it out of the JS bundle). */
export function loadPlzDemoLookup(): Promise<Record<string, PlzDemoLookupRow>> {
  if (clientData) return Promise.resolve(clientData);
  if (!clientLoad) {
    clientLoad = fetch(LOOKUP_URL)
      .then(async (res) => {
        if (!res.ok) throw new Error(`plz_lookup_${res.status}`);
        const json = (await res.json()) as PlzDemoLookupFile;
        clientData = json.data;
        return clientData;
      })
      .catch((err) => {
        clientLoad = null;
        throw err;
      });
  }
  return clientLoad;
}

/** Async resolve for client form handlers (after loadPlzDemoLookup). */
export async function lookupDemoPostcodeAsync(
  raw: string,
): Promise<DemoPostcodeResult> {
  const data = await loadPlzDemoLookup();
  return lookupInData(data, raw);
}
