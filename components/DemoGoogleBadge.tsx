/**
 * Static Google rating badge (no live Places API — demo shell).
 * Location: components/DemoGoogleBadge.tsx
 */
"use client";

import Image from "next/image";

type Props = {
  score?: number;
  maxScore?: number;
  className?: string;
};

export function DemoGoogleBadge({
  score = 4.8,
  maxScore = 5.0,
  className = "",
}: Props) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full bg-slate-800/80 px-2.5 py-1 text-[13px] text-white shadow-sm ${className}`}
      aria-label={`Google Bewertung ${score.toFixed(1)} von ${maxScore.toFixed(1)}`}
    >
      <Image
        src="/assets/icons/google.svg"
        alt=""
        width={18}
        height={18}
      />
      <span className="flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <Image
            key={i}
            src="/assets/icons/star.svg"
            alt=""
            width={14}
            height={14}
          />
        ))}
      </span>
      <span className="font-medium">
        {score.toFixed(1)} / {maxScore.toFixed(1)}
      </span>
    </div>
  );
}
