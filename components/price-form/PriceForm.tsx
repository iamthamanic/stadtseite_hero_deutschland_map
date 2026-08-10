/**
 * PriceForm — hero order strip from hv123 price-calculator (demo PLZ → map pin).
 * Location: components/price-form/PriceForm.tsx
 */
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { FormField } from "./FormField";
import { FormHeader } from "./FormHeader";
import type { PriceFormProps } from "./types";
import "../hv123-shell.css";

const DEFAULT_LENGTH_OPTIONS = [
  { value: "", label: "Länge auswählen" },
  { value: "10", label: "10m" },
  { value: "15", label: "15m" },
  { value: "20", label: "20m" },
  { value: "25", label: "25m" },
  { value: "30", label: "30m" },
];

const DEFAULT_SERVICE_OPTIONS = [
  { value: "umzug", label: "Umzug" },
  { value: "baustelle", label: "Baustelle" },
  { value: "lieferung", label: "Lieferung" },
  { value: "event", label: "Event" },
];

export function PriceForm({
  title,
  titleHighlight,
  showBadges = true,
  lengthOptions = DEFAULT_LENGTH_OPTIONS,
  serviceOptions = DEFAULT_SERVICE_OPTIONS,
  buttonText = "Preis berechnen",
  onSubmit,
  labelPlz = "Gib deine PLZ ein",
  labelDateFrom = "Datum von",
  labelDateTo = "Datum bis",
  labelLength = "Länge in m",
  labelService = "Halteverbot für?",
  placeholderPlz = "PLZ",
  placeholderDate = "tt.mm.jjj",
  iconPlz = "/assets/icons/location.svg",
  iconCalendar = "/assets/icons/calendar.svg",
  iconScale = "/assets/icons/scale.svg",
  iconTrafficSignal = "/assets/icons/traffic-signal.svg",
  postalCode,
  onPostalCodeChange,
  plzStatus = "ok",
}: PriceFormProps) {
  const [plzValue, setPlzValue] = useState(postalCode ?? "");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [length, setLength] = useState("");
  const [serviceType, setServiceType] = useState(
    serviceOptions[0]?.value ?? "",
  );

  useEffect(() => {
    if (postalCode !== undefined) setPlzValue(postalCode);
  }, [postalCode]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit?.({
      postalCode: plzValue,
      dateFrom,
      dateTo,
      length,
      serviceType,
    });
  }

  return (
    <div className="price-form" data-demo-order-form>
      <FormHeader
        title={title || ""}
        titleHighlight={titleHighlight || ""}
        showBadges={showBadges}
      />

      <div className="price-form__inner-container">
        <form className="price-form__fields" onSubmit={handleSubmit}>
          <FormField label={labelPlz} iconSrc={iconPlz}>
            <input
              type="text"
              className={`price-form__input${
                plzStatus === "missing" ? " price-form__input--error" : ""
              }`}
              name="plz"
              placeholder={placeholderPlz}
              maxLength={5}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="postal-code"
              value={plzValue}
              aria-describedby="plz-geo-hint"
              onChange={(e) => {
                const next = e.target.value.replace(/\D/g, "").slice(0, 5);
                setPlzValue(next);
                onPostalCodeChange?.(next);
              }}
            />
            <span id="plz-geo-hint" className="sr-only">
              Demo: PLZ setzt den Karten-Pin.
            </span>
          </FormField>

          <FormField label={labelDateFrom} iconSrc={iconCalendar}>
            <input
              type="text"
              className="price-form__input"
              placeholder={placeholderDate}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </FormField>

          <FormField label={labelDateTo} iconSrc={iconCalendar}>
            <input
              type="text"
              className="price-form__input"
              placeholder={placeholderDate}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </FormField>

          <FormField label={labelLength} iconSrc={iconScale} hasDropdown>
            <select
              className="price-form__select"
              aria-label={labelLength}
              value={length}
              onChange={(e) => setLength(e.target.value)}
            >
              {lengthOptions.map((opt) => (
                <option key={opt.value || "empty"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label={labelService} iconSrc={iconTrafficSignal} hasDropdown>
            <select
              className="price-form__select"
              aria-label={labelService}
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
            >
              {serviceOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>

          <button type="submit" className="price-form__submit">
            {buttonText}
            <Image
              src="/assets/icons/arrow-right.svg"
              alt=""
              width={18}
              height={14}
            />
          </button>
        </form>
      </div>
    </div>
  );
}
