/**
 * Production-style order strip: navy trust bar + underline fields + coral CTA.
 * Demo-only: PLZ field drives the map pin via onPlzChange.
 * Location: components/DemoOrderForm.tsx
 */
"use client";

import { useEffect, useState, type ReactNode } from "react";

const CORAL = "#f06a4d";
const NAVY = "#0b2f5b";

type Props = {
  cityName: string;
  pinCityName?: string;
  primaryPostcode: string;
  pinPostcode?: string;
  plzStatus?: "ok" | "missing" | "typing";
  onPlzChange?: (plz: string) => void;
};

function FieldIcon({ children }: { children: ReactNode }) {
  return (
    <span className="mr-1.5 inline-flex h-4 w-4 shrink-0 text-slate-400" aria-hidden="true">
      {children}
    </span>
  );
}

function TrustBadgeTuv({ label }: { label: string }) {
  return (
    <div
      className="flex h-8 w-8 flex-col items-center justify-center rounded-full border-2 text-center leading-none"
      style={{ borderColor: "#3b82c4", color: "#1e4f8c", background: "#fff" }}
      aria-hidden="true"
    >
      <span className="text-[6px] font-bold tracking-wide">TÜV</span>
      <span className="text-[5px] font-semibold">SÜD</span>
      <span className="text-[4px] opacity-80">{label}</span>
    </div>
  );
}

function TrustBadgeRsa() {
  return (
    <div
      className="flex h-8 min-w-[3.75rem] flex-col items-center justify-center rounded border px-1 text-center leading-tight"
      style={{ borderColor: "#222", background: "#111", color: "#f5f5f5" }}
      aria-hidden="true"
    >
      <span className="text-[7px] font-bold">RSA 21</span>
      <span className="text-[5px] opacity-90">IHK zertifiziert</span>
    </div>
  );
}

export function DemoOrderForm({
  cityName,
  pinCityName,
  primaryPostcode,
  pinPostcode,
  plzStatus = "ok",
  onPlzChange,
}: Props) {
  const [plzValue, setPlzValue] = useState(primaryPostcode);

  useEffect(() => {
    setPlzValue(primaryPostcode);
  }, [primaryPostcode]);

  const pinLabel = pinCityName ?? cityName;
  const statusText =
    plzStatus === "missing"
      ? "PLZ unbekannt — Pin unverändert"
      : plzStatus === "typing"
        ? plzValue.length < 5
          ? "5-stellige PLZ tippen → Pin testen"
          : "PLZ wird geprüft…"
        : `Pin: ${pinLabel} · ${pinPostcode ?? plzValue}`;

  return (
    <div className="mx-auto w-full max-w-[1180px] px-3 sm:px-5" data-demo-order-form>
      {/* Navy trust / CTA strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg px-3 py-1.5 text-[13px] text-white sm:px-4"
        style={{ backgroundColor: `${NAVY}eb` }}
      >
        <p className="flex items-center gap-2 text-left font-medium">
          <span style={{ color: CORAL }} aria-hidden="true">
            ↓
          </span>
          <span>
            Jetzt hier Halteverbotzone für{" "}
            <span className="font-semibold" style={{ color: CORAL }}>
              {cityName}
            </span>{" "}
            bestellen
          </span>
        </p>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            <TrustBadgeTuv label="ISO" />
            <TrustBadgeTuv label="SCC" />
            <TrustBadgeRsa />
          </div>
          <p
            className="text-[10px] text-white/75"
            aria-live="polite"
            data-demo-pin-status
          >
            {statusText}
          </p>
        </div>
      </div>

      {/* White underline form */}
      <form
        className="rounded-b-lg bg-white shadow-[0_12px_40px_rgba(15,40,80,0.16)]"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="flex flex-col md:flex-row md:items-stretch">
          <div className="grid min-w-0 flex-1 grid-cols-2 md:grid-cols-5">
            {/* PLZ */}
            <label className="flex flex-col gap-0.5 border-b border-slate-100 px-2.5 py-1.5 text-left md:border-b-0 md:border-r sm:px-3">
              <span className="flex items-center text-[11px] font-medium text-slate-500">
                <FieldIcon>
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-full w-full">
                    <path d="M12 2c-3.3 0-6 2.6-6 5.8 0 4.3 6 11.2 6 11.2s6-6.9 6-11.2C18 4.6 15.3 2 12 2zm0 8.2a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8z" />
                  </svg>
                </FieldIcon>
                Gib deine PLZ ein
              </span>
              <input
                className={`w-full border-0 border-b bg-transparent px-0 pb-0.5 text-[14px] text-slate-800 outline-none placeholder:text-slate-400 focus:border-b-2 ${
                  plzStatus === "missing"
                    ? "border-error focus:border-error"
                    : "border-slate-300 focus:border-[#0b2f5b]"
                }`}
                name="plz"
                inputMode="numeric"
                value={plzValue}
                maxLength={5}
                placeholder="PLZ"
                autoComplete="postal-code"
                aria-describedby="plz-geo-hint"
                onChange={(e) => {
                  const next = e.target.value.replace(/\D/g, "").slice(0, 5);
                  setPlzValue(next);
                  onPlzChange?.(next);
                }}
              />
              <span id="plz-geo-hint" className="sr-only">
                Demo: PLZ setzt den Karten-Pin.
              </span>
            </label>

            {/* Datum von */}
            <label className="flex flex-col gap-0.5 border-b border-slate-100 px-2.5 py-1.5 text-left md:border-b-0 md:border-r sm:px-3">
              <span className="flex items-center text-[11px] font-medium text-slate-500">
                <FieldIcon>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-full w-full">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M3 9h18M8 3v4M16 3v4" />
                  </svg>
                </FieldIcon>
                Datum von
              </span>
              <input
                className="w-full border-0 border-b border-slate-300 bg-transparent px-0 pb-0.5 text-[14px] text-slate-800 outline-none placeholder:text-slate-400 focus:border-b-2 focus:border-[#0b2f5b]"
                name="date_from"
                type="text"
                placeholder="tt.mm.jjjj"
                inputMode="numeric"
              />
            </label>

            {/* Datum bis */}
            <label className="flex flex-col gap-0.5 border-b border-slate-100 px-2.5 py-1.5 text-left md:border-b-0 md:border-r sm:px-3">
              <span className="flex items-center text-[11px] font-medium text-slate-500">
                <FieldIcon>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-full w-full">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M3 9h18M8 3v4M16 3v4" />
                  </svg>
                </FieldIcon>
                Datum bis
              </span>
              <input
                className="w-full border-0 border-b border-slate-300 bg-transparent px-0 pb-0.5 text-[14px] text-slate-800 outline-none placeholder:text-slate-400 focus:border-b-2 focus:border-[#0b2f5b]"
                name="date_to"
                type="text"
                placeholder="tt.mm.jjjj"
                inputMode="numeric"
              />
            </label>

            {/* Länge */}
            <label className="flex flex-col gap-0.5 border-b border-slate-100 px-2.5 py-1.5 text-left md:border-b-0 md:border-r sm:px-3">
              <span className="flex items-center text-[11px] font-medium text-slate-500">
                <FieldIcon>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-full w-full">
                    <path d="M4 20 20 4M7 20h3M14 4h3" />
                  </svg>
                </FieldIcon>
                Länge in m
              </span>
              <select
                className="w-full appearance-none border-0 border-b border-slate-300 bg-transparent px-0 pb-0.5 text-[14px] text-slate-700 outline-none focus:border-b-2 focus:border-[#0b2f5b]"
                name="length"
                defaultValue=""
              >
                <option value="" disabled>
                  Länge auswählen
                </option>
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="30">30</option>
                <option value="50">50</option>
              </select>
            </label>

            {/* Zweck */}
            <label className="col-span-2 flex flex-col gap-0.5 border-b border-slate-100 px-2.5 py-1.5 text-left md:col-span-1 md:border-b-0 sm:px-3">
              <span className="flex items-center text-[11px] font-medium text-slate-500">
                <FieldIcon>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-full w-full">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M5 12h14" />
                  </svg>
                </FieldIcon>
                Halteverbot für?
              </span>
              <select
                className="w-full appearance-none border-0 border-b border-slate-300 bg-transparent px-0 pb-0.5 text-[14px] text-slate-700 outline-none focus:border-b-2 focus:border-[#0b2f5b]"
                name="purpose"
                defaultValue="moebel"
              >
                <option value="moebel">Küchen- / Möbellieferung</option>
                <option value="umzug">Umzug</option>
                <option value="bau">Baustelle</option>
              </select>
            </label>
          </div>

          <div className="flex items-stretch p-1.5 md:min-w-[160px] md:p-1.5">
            <button
              type="submit"
              className="btn h-auto min-h-9 w-full border-none px-4 text-[13px] font-semibold text-white hover:opacity-95 md:rounded-lg"
              style={{ backgroundColor: CORAL }}
            >
              Jetzt bestellen
              <span className="ml-2" aria-hidden="true">
                →
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
