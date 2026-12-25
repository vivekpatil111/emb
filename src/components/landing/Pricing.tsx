"use client";

import Link from "next/link";
import { useState } from "react";

const FREE = [
  "Unlimited image-to-stitch conversions",
  "Up to 12 thread colours",
  "Tatami fill with underlay",
  "Satin borders and outlines",
  "Automatic trims and tie-offs",
  "Sew-out simulation",
  "PES, DST, EXP and PNG export",
  "Commercial use",
];

const PRO = [
  "Everything in Free",
  "JEF and VP3 export",
  "Text lettering with fonts",
  "Saved projects in the cloud",
  "Stitch-by-stitch editing",
  "Priority support",
];

export default function Pricing() {
  const [yearly, setYearly] = useState(true);
  const price = yearly ? 6.67 : 8;

  return (
    <div>
      <div className="mx-auto flex w-fit items-center gap-1 rounded-full bg-ink/5 p-1 text-sm">
        {[false, true].map((y) => (
          <button
            key={String(y)}
            onClick={() => setYearly(y)}
            className={`rounded-full px-4 py-1.5 font-medium transition ${yearly === y ? "bg-white shadow-sm" : "text-ink/60"}`}
          >
            {y ? "Yearly" : "Monthly"}
            {y && <span className="ml-1.5 rounded-full bg-teal/15 px-1.5 py-0.5 text-xs font-semibold text-teal">2 months free</span>}
          </button>
        ))}
      </div>

      <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-ink/10">
          <h3 className="font-display text-xl font-bold">Free</h3>
          <p className="mt-1 text-sm text-ink/60">For makers, hobbyists and small runs.</p>
          <p className="mt-6 font-display text-5xl font-bold">$0</p>
          <p className="text-sm text-ink/50">forever</p>
          <Link href="/editor" className="mt-6 block rounded-xl bg-ink py-3 text-center font-semibold text-white hover:bg-ink/85">
            Start digitizing
          </Link>
          <ul className="mt-8 space-y-3 text-sm">
            {FREE.map((f) => (
              <li key={f} className="flex gap-3"><Check /> {f}</li>
            ))}
          </ul>
        </div>

        <div className="relative rounded-3xl bg-ink p-8 text-white shadow-xl">
          <span className="absolute right-6 top-6 rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink">Coming soon</span>
          <h3 className="font-display text-xl font-bold">Pro</h3>
          <p className="mt-1 text-sm text-white/60">For shops and businesses that sew every day.</p>
          <p className="mt-6 font-display text-5xl font-bold">
            ${price.toFixed(2).replace(/\.00$/, "")}
            <span className="text-lg font-medium text-white/50">/mo</span>
          </p>
          <p className="text-sm text-white/50">{yearly ? "$80 billed yearly" : "billed monthly"}</p>
          <span className="mt-6 block rounded-xl bg-coral py-3 text-center font-semibold opacity-90">Launching soon</span>
          <ul className="mt-8 space-y-3 text-sm">
            {PRO.map((f) => (
              <li key={f} className="flex gap-3"><Check light /> {f}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Check({ light }: { light?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={`mt-0.5 h-4 w-4 shrink-0 ${light ? "text-sun" : "text-teal"}`} aria-hidden>
      <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
