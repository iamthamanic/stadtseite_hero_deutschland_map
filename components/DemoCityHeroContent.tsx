/**
 * Demo host shell: production SiteHeader + hero copy + PriceForm.
 * These are NOT part of the Storyblok `city_hero_map_visual` block — only scaffolding
 * so we can judge the visual behind real host chrome (PRD §5.3).
 * Location: components/DemoCityHeroContent.tsx
 */
"use client";

import { SiteHeader } from "@components/site-header/SiteHeader";
import { PriceForm } from "@components/price-form/PriceForm";
import { DemoGoogleBadge } from "@components/DemoGoogleBadge";

const CORAL = "#FF543F";

type Props = {
  cityName: string;
  /** Current / primary postcode shown in the form */
  primaryPostcode: string;
  plzStatus?: "ok" | "missing" | "typing";
  onPlzChange?: (plz: string) => void;
};

export function DemoCityHeroContent({
  cityName,
  primaryPostcode,
  plzStatus = "ok",
  onPlzChange,
}: Props) {
  return (
    <div className="demo-city-shell flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-2 sm:px-4 lg:px-6">
        <SiteHeader />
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

        <div className="mt-2 sm:mt-3">
          <DemoGoogleBadge />
        </div>
      </div>

      <div className="relative z-[3] mx-auto w-full max-w-[1180px] shrink-0 px-3 pb-2 pt-0 sm:px-5 sm:pb-3">
        <PriceForm
          title="Jetzt hier Halteverbotzone für"
          titleHighlight={cityName}
          showBadges
          buttonText="Jetzt bestellen"
          postalCode={primaryPostcode}
          onPostalCodeChange={onPlzChange}
          plzStatus={plzStatus}
        />
      </div>
    </div>
  );
}
