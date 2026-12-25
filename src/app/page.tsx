import Link from "next/link";
import { Logo } from "@/components/Logo";
import HoopArt from "@/components/landing/HoopArt";
import Pricing from "@/components/landing/Pricing";

const STEPS = [
  {
    n: "01",
    title: "Upload your artwork",
    body: "Drop a logo, sketch or illustration. PNG, JPG, WEBP and SVG all work, and transparent backgrounds are respected.",
  },
  {
    n: "02",
    title: "Tune the stitches",
    body: "LoomIQ reduces the image to thread colours and lays down fill stitches with underlay. Adjust size, density and angle and the preview updates live.",
  },
  {
    n: "03",
    title: "Export and sew",
    body: "Download a PES, DST or EXP file, copy it to your machine over USB, and hoop up. The thread order is listed for you.",
  },
];

const FEATURES = [
  { icon: "◐", title: "Automatic colour reduction", body: "Picks the best 1–12 thread colours from your image and cleans up stray specks so you don't sew noise." },
  { icon: "▤", title: "Fill and satin stitches", body: "Staggered tatami fill with underlay, plus glossy satin borders around each colour or a patch-style outline around the whole design." },
  { icon: "↯", title: "Smart pathing and trims", body: "Rows are sewn back and forth in blocks to cut travel. Long jumps get tie-offs and trims automatically." },
  { icon: "▶", title: "Sew-out simulation", body: "Watch the design stitch itself in the order your machine will sew it, with jumps shown when you want them." },
  { icon: "⚿", title: "Private by design", body: "Digitizing runs entirely in your browser. Your artwork is never uploaded to a server." },
  { icon: "⇩", title: "Machine-ready files", body: "PES, DST and EXP export with colour stops, trims and the Brother thread palette. A PNG preview is one click away." },
];

const FAQ = [
  {
    q: "Which embroidery machines does it work with?",
    a: "PES is the native format for Brother and Babylock machines. DST is read by most Janome, Tajima, Barudan, Ricoma and Happy machines. EXP covers Melco and Bernina. JEF and VP3 export are coming with Pro.",
  },
  {
    q: "What kind of images give the best results?",
    a: "Flat artwork with clear shapes and a handful of colours: logos, icons, badges and clip-art. Photos work, but reduce them to 4–6 colours and keep the design at least 60 mm wide.",
  },
  {
    q: "Is my artwork uploaded anywhere?",
    a: "No. The image is read and digitized inside your browser using a background worker. Nothing leaves your device unless you download a file.",
  },
  {
    q: "What do the density and stitch length settings do?",
    a: "Row spacing controls how close the fill rows are: 0.4–0.5 mm suits most fabric, wider spacing for light fabric or a looser look. Stitch length sets how far apart needle points are along each row.",
  },
  {
    q: "Can I use the designs commercially?",
    a: "Yes. Anything you make from your own artwork is yours to sell, as long as you have the rights to the original image.",
  },
  {
    q: "Does it work on a phone or tablet?",
    a: "Yes. The editor adapts to small screens, though a laptop or tablet gives you the most room to preview stitches.",
  },
];

export default function Home() {
  return (
    <div className="overflow-x-clip">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-ink/5 bg-paper/80 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold">
            <Logo /> LoomIQ
          </Link>
          <div className="hidden items-center gap-8 text-sm font-medium text-ink/70 md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#pricing" className="hover:text-ink">Pricing</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
          </div>
          <Link href="/editor" className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink/85">
            Open editor
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 md:grid-cols-[1.1fr_1fr] md:pt-24">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink/70 ring-1 ring-ink/10">
            <span className="h-1.5 w-1.5 rounded-full bg-teal" /> Free, in your browser, no install
          </p>
          <h1 className="font-display text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl">
            Your artwork,
            <br />
            <span className="relative text-coral">
              stitched.
              <svg viewBox="0 0 300 20" className="absolute -bottom-3 left-0 w-full" aria-hidden>
                <path d="M4 12 Q75 2 150 10 T296 8" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 8" />
              </svg>
            </span>
          </h1>
          <p className="mt-8 max-w-lg text-lg text-ink/70">
            LoomIQ turns logos and illustrations into machine embroidery files in seconds. Upload an image, watch the stitches appear, and export a file your machine can sew.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/editor" className="rounded-2xl bg-coral px-6 py-3.5 font-semibold text-white shadow-lg shadow-coral/25 transition hover:-translate-y-0.5 hover:brightness-95">
              Start digitizing, free
            </Link>
            <Link href="/editor?sample=1" className="rounded-2xl bg-white px-6 py-3.5 font-semibold ring-1 ring-ink/10 transition hover:bg-ink/5">
              Try a sample design
            </Link>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute -inset-8 -z-10 rounded-full bg-gradient-to-br from-sun/30 via-coral/20 to-teal/20 blur-3xl" />
          <HoopArt />
        </div>
      </section>

      {/* Marquee */}
      <div className="border-y border-ink/10 bg-ink py-4 text-white">
        <div className="flex w-max marquee gap-12 whitespace-nowrap font-display text-lg font-semibold">
          {Array.from({ length: 2 }).map((_, k) => (
            <div key={k} className="flex gap-12" aria-hidden={k === 1}>
              {["PES export", "DST export", "EXP export", "Tatami fill", "Satin borders", "Auto underlay", "Automatic trims", "Sew-out preview", "Up to 12 colours", "Runs offline in your browser"].map((t) => (
                <span key={t} className="flex items-center gap-12">
                  {t} <span className="text-coral">✕</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <p className="text-sm font-semibold uppercase tracking-wider text-coral">How it works</p>
        <h2 className="mt-2 max-w-2xl font-display text-4xl font-bold tracking-tight md:text-5xl">From image to hoop in three steps</h2>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="stitch-border rounded-sm p-7 text-ink/15">
              <p className="font-display text-5xl font-extrabold text-coral">{s.n}</p>
              <h3 className="mt-4 font-display text-xl font-bold text-ink">{s.title}</h3>
              <p className="mt-2 text-ink/65">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 bg-white py-24">
        <div className="mx-auto max-w-6xl px-5">
          <p className="text-sm font-semibold uppercase tracking-wider text-coral">Features</p>
          <h2 className="mt-2 max-w-2xl font-display text-4xl font-bold tracking-tight md:text-5xl">Easy to start, with the controls you need</h2>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="group rounded-3xl bg-paper p-7 transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink text-xl text-sun transition group-hover:bg-coral group-hover:text-white">{f.icon}</div>
                <h3 className="mt-5 font-display text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/65">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Devices / privacy band */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-24 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-coral">Works anywhere</p>
          <h2 className="mt-2 font-display text-4xl font-bold tracking-tight md:text-5xl">Nothing to install, nothing to upload</h2>
          <p className="mt-5 text-lg text-ink/70">
            LoomIQ runs in any modern browser on a laptop, desktop or tablet. Digitizing happens on your device, so it is fast and your artwork stays private.
          </p>
          <Link href="/editor" className="mt-8 inline-block rounded-2xl bg-ink px-6 py-3.5 font-semibold text-white hover:bg-ink/85">
            Open the editor
          </Link>
        </div>
        <div className="fabric relative aspect-[4/3] overflow-hidden rounded-3xl ring-1 ring-ink/10">
          <div className="absolute inset-x-6 top-6 flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-coral" />
            <span className="h-3 w-3 rounded-full bg-sun" />
            <span className="h-3 w-3 rounded-full bg-teal" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="grid grid-cols-3 gap-3 rounded-2xl bg-white/80 p-6 text-center shadow-xl backdrop-blur">
              {[["Upload", "⇪"], ["Digitize", "▤"], ["Export", "⇩"]].map(([t, i]) => (
                <div key={t} className="rounded-xl bg-paper px-5 py-4">
                  <div className="text-2xl text-coral">{i}</div>
                  <div className="mt-1 text-sm font-semibold">{t}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 bg-white py-24">
        <div className="mx-auto max-w-6xl px-5 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-coral">Pricing</p>
          <h2 className="mx-auto mt-2 max-w-2xl font-display text-4xl font-bold tracking-tight md:text-5xl">Free to start, with more on the way</h2>
          <p className="mx-auto mt-4 max-w-xl text-ink/60">No credit card, no trial clock. Pro adds formats and editing tools for people who sew every day.</p>
          <div className="mt-10 text-left">
            <Pricing />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-24">
        <p className="text-center text-sm font-semibold uppercase tracking-wider text-coral">FAQ</p>
        <h2 className="mt-2 text-center font-display text-4xl font-bold tracking-tight md:text-5xl">Questions, answered</h2>
        <div className="mt-12 divide-y divide-ink/10 rounded-3xl bg-white px-6 ring-1 ring-ink/10">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {f.q}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-paper text-coral transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 pr-10 text-ink/65">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-coral px-8 py-16 text-center text-white md:py-20">
          <div aria-hidden className="absolute inset-3 rounded-3xl border-2 border-dashed border-white/30" />
          <h2 className="relative font-display text-4xl font-extrabold tracking-tight md:text-6xl">Your next design starts here.</h2>
          <p className="relative mt-4 text-lg text-white/85">Free to use, nothing to install.</p>
          <Link href="/editor" className="relative mt-8 inline-block rounded-2xl bg-white px-7 py-4 font-semibold text-ink shadow-lg transition hover:-translate-y-0.5">
            Start digitizing
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-ink/10 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold">
              <Logo /> LoomIQ
            </Link>
            <p className="mt-3 max-w-xs text-sm text-ink/60">Image-to-embroidery digitizing that runs in your browser.</p>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Product</h4>
            <ul className="mt-3 space-y-2 text-sm text-ink/60">
              <li><Link href="/editor" className="hover:text-ink">Editor</Link></li>
              <li><a href="#features" className="hover:text-ink">Features</a></li>
              <li><a href="#pricing" className="hover:text-ink">Pricing</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Help</h4>
            <ul className="mt-3 space-y-2 text-sm text-ink/60">
              <li><a href="#how" className="hover:text-ink">How it works</a></li>
              <li><a href="#faq" className="hover:text-ink">FAQ</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-ink/5">
          <p className="mx-auto max-w-6xl px-5 py-6 text-xs text-ink/50">© 2026 LoomIQ. All rights reserved.</p>
        </div>
        <p aria-hidden className="select-none overflow-hidden text-center font-display text-[22vw] font-extrabold leading-[0.8] tracking-tighter text-ink/[0.04]">
          LoomIQ
        </p>
      </footer>
    </div>
  );
}
