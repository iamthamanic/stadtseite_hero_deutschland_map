/**
 * Demo host shell: production navbar + hero copy + order form.
 * Fits one viewport (100dvh) — no hero scrolling.
 * Location: components/DemoCityHeroContent.tsx
 */
"use client";

import { DemoSiteHeader } from "@components/DemoSiteHeader";
import { DemoOrderForm } from "@components/DemoOrderForm";

const CORAL = "#f06a4d";

type Props = {
  cityName: string;
  /** City name currently on the map pin */
  pinCityName?: string;
  /** Current / primary postcode shown in the form */
  primaryPostcode: string;
  /** Postcode that the map pin currently uses (may differ while typing) */
  pinPostcode?: string;
  plzStatus?: "ok" | "missing" | "typing";
  onPlzChange?: (plz: string) => void;
};

export function DemoCityHeroContent({
  cityName,
  pinCityName,
  primaryPostcode,
  pinPostcode,
  plzStatus = "ok",
  onPlzChange,
}: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        <DemoSiteHeader />
      </div>

      <div className="relative z-[2] flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-3 py-2 text-center">
        <h1
          className="max-w-3xl text-[1.35rem] font-extrabold leading-[1.2] tracking-tight sm:text-2xl lg:text-[2.1rem]"
          style={{
            color: "#ffffff",
            textShadow: "0 2px 18px rgba(4, 16, 40, 0.75)",
          }}
        >
          <span className="block">
            Halteverbot für{" "}
            <span style={{ color: CORAL }}>{cityName}</span> online
          </span>
          <span className="mt-1 block">
            bestellen für{" "}
            <span
              className="inline-block rounded-md px-2 py-0.5 text-white"
              style={{ backgroundColor: CORAL }}
            >
              nur 89&nbsp;€
            </span>
          </span>
        </h1>

        <div
          className="mt-2 inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[12px] text-white shadow-sm sm:mt-3 sm:text-[13px]"
          style={{ backgroundColor: "rgba(30, 41, 59, 0.82)" }}
          aria-label="Google Bewertung 4,8 von 5"
        >
          <span className="font-bold text-[#8ab4f8]">G</span>
          <span className="tracking-tight text-amber-400" aria-hidden="true">
            ★★★★★
          </span>
          <span className="font-medium">4.8 / 5.0</span>
        </div>
      </div>

      <div className="relative z-[3] shrink-0 pb-2 pt-0 sm:pb-3">
        <DemoOrderForm
          cityName={cityName}
          pinCityName={pinCityName}
          primaryPostcode={primaryPostcode}
          pinPostcode={pinPostcode}
          plzStatus={plzStatus}
          onPlzChange={onPlzChange}
        />
      </div>
    </div>
  );
}
