/**
 * FormHeader — navy strip title + trust badges (ported from hv123 price-calculator).
 * Location: components/price-form/FormHeader.tsx
 */
"use client";

import Image from "next/image";

type Props = {
  title?: string;
  titleHighlight?: string;
  showBadges?: boolean;
};

export function FormHeader({
  title = "",
  titleHighlight = "",
  showBadges = true,
}: Props) {
  return (
    <div className="price-form__header">
      <div className="price-form__arrow-icon">
        <Image
          src="/assets/icons/down-arrow.svg"
          alt=""
          width={50}
          height={50}
        />
      </div>
      {title || titleHighlight ? (
        <h2 className="price-form__title">
          {title}
          {titleHighlight ? (
            <>
              {" "}
              <span>{titleHighlight}</span>
            </>
          ) : null}
        </h2>
      ) : null}
      {showBadges ? (
        <div className="price-form__badges">
          <Image
            src="/assets/images/iso-14001.webp"
            alt="ISO 14001"
            width={70}
            height={70}
          />
          <Image
            src="/assets/images/iso-9001.webp"
            alt="ISO 9001"
            width={70}
            height={70}
          />
          <Image
            src="/assets/images/ihk-siegel.webp"
            alt="IHK Zertifiziert"
            width={177}
            height={132}
          />
        </div>
      ) : null}
    </div>
  );
}
