/**
 * Home — demo entry + quick city/PLZ geo samples.
 * Location: src/app/page.tsx
 */
import Link from "next/link";

const SAMPLES = [
  { ags: "11000000", name: "Berlin", plz: "10178" },
  { ags: "09162000", name: "München", plz: "80331" },
  { ags: "02000000", name: "Hamburg", plz: "20095" },
  { ags: "05315000", name: "Köln", plz: "50667" },
] as const;

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        City Hero Map
      </h1>
      <p className="text-slate-600">
        Deterministischer Stadtseiten-Hero: AGS → Primär-PLZ → Marker. Das
        Bestellformular-PLZ steuert die Karte nicht.
      </p>
      <Link className="btn btn-primary w-fit" href="/demo/halteverbot-berlin">
        Demo Berlin öffnen
      </Link>
      <ul className="space-y-2 text-sm">
        {SAMPLES.map((s) => (
          <li key={s.ags}>
            <Link
              className="link link-hover text-[#0b3a6e]"
              href={`/demo/halteverbot-berlin?ags=${s.ags}`}
            >
              {s.name} · PLZ {s.plz}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
