/**
 * Demo PLZ lookup API — thin wrapper over server sync index.
 * Location: src/app/api/demo/postcode/route.ts
 */
import { NextResponse } from "next/server";
import { lookupDemoPostcode } from "@/lib/geo/lookupDemoPostcode.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const plz = new URL(request.url).searchParams.get("plz") ?? "";
    const result = lookupDemoPostcode(plz);

    if (!result.ok) {
      const status = result.error === "invalid_plz" ? 400 : 404;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/demo/postcode]", err);
    return NextResponse.json(
      { ok: false, error: "server_error" },
      { status: 500 },
    );
  }
}
