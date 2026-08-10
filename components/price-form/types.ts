/**
 * Types for production PriceForm (ported from hv123 price-calculator).
 * Location: components/price-form/types.ts
 */

import type { ReactNode } from "react";

export type PriceFormData = {
  postalCode: string;
  dateFrom: string;
  dateTo: string;
  length: string;
  serviceType: string;
};

export type ServiceOption = {
  value: string;
  label: string;
};

export type LengthOption = {
  value: string;
  label: string;
};

export type FormFieldProps = {
  label: string;
  iconSrc?: string;
  iconAlt?: string;
  hasDropdown?: boolean;
  children: ReactNode;
};

export type PriceFormProps = {
  title?: string;
  titleHighlight?: string;
  showBadges?: boolean;
  buttonText?: string;
  serviceOptions?: ServiceOption[];
  lengthOptions?: LengthOption[];
  onSubmit?: (data: PriceFormData) => void;
  labelPlz?: string;
  labelDateFrom?: string;
  labelDateTo?: string;
  labelLength?: string;
  labelService?: string;
  placeholderPlz?: string;
  placeholderDate?: string;
  iconPlz?: string;
  iconCalendar?: string;
  iconScale?: string;
  iconTrafficSignal?: string;
  /** Demo: controlled PLZ for map pin */
  postalCode?: string;
  onPostalCodeChange?: (plz: string) => void;
  plzStatus?: "ok" | "missing" | "typing";
};
