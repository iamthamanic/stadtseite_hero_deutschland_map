/**
 * FormField — icon + label row wrapper (ported from hv123 price-calculator).
 * Location: components/price-form/FormField.tsx
 */
"use client";

import Image from "next/image";
import type { FormFieldProps } from "./types";

export function FormField({
  label,
  iconSrc,
  iconAlt = "",
  hasDropdown = false,
  children,
}: FormFieldProps) {
  return (
    <div className="price-form__field">
      <div className="price-form__label-row">
        {iconSrc ? (
          <Image
            src={iconSrc}
            alt={iconAlt}
            width={18}
            height={18}
            className="price-form__label-icon"
          />
        ) : null}
        <span className="price-form__label">{label}</span>
      </div>

      <div className="price-form__input-row">
        {children}
        {hasDropdown ? (
          <Image
            src="/assets/icons/chevron-down.svg"
            alt=""
            width={10}
            height={6}
            className="price-form__dropdown-icon"
          />
        ) : null}
      </div>
    </div>
  );
}
