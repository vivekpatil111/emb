// Hero illustration: an embroidery hoop whose design "sews itself" in.

const rows = Array.from({ length: 17 }, (_, i) => i);

export default function HoopArt() {
  return (
    <svg viewBox="0 0 400 400" className="h-auto w-full drop-shadow-2xl" role="img" aria-label="An embroidery hoop with a stitched mountain badge">
      <defs>
        <pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#f3efe6" />
          <path d="M0 3h6M3 0v6" stroke="#e4ded1" strokeWidth="1" />
        </pattern>
        <clipPath id="badge"><circle cx="200" cy="200" r="118" /></clipPath>
        <clipPath id="sun"><circle cx="248" cy="150" r="34" /></clipPath>
        <clipPath id="hill"><path d="M70 300 L170 175 L230 250 L265 210 L340 300 Z" /></clipPath>
      </defs>

      {/* Outer wooden hoop */}
      <circle cx="200" cy="200" r="182" fill="none" stroke="#c9915a" strokeWidth="18" />
      <circle cx="200" cy="200" r="182" fill="none" stroke="#e2b17c" strokeWidth="6" />
      <rect x="186" y="6" width="28" height="22" rx="5" fill="#b37a44" />
      <circle cx="200" cy="200" r="172" fill="url(#weave)" />

      {/* Badge fill: navy tatami rows */}
      <g clipPath="url(#badge)" stroke="#1f3a5f" strokeWidth="7" strokeLinecap="round">
        {rows.map((i) => (
          <line key={i} x1="40" y1={70 + i * 18} x2="360" y2={70 + i * 18 - 40} strokeDasharray="320" strokeDashoffset="320" className="sew-path" style={{ animationDelay: `${i * 0.06}s` }} />
        ))}
      </g>
      {/* Sun */}
      <g clipPath="url(#sun)" stroke="#ffb000" strokeWidth="7" strokeLinecap="round">
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={205 + i * 14} y1="110" x2={205 + i * 14 - 30} y2="195" strokeDasharray="100" strokeDashoffset="100" className="sew-path" style={{ animationDelay: `${1 + i * 0.08}s` }} />
        ))}
      </g>
      {/* Mountain */}
      <g clipPath="url(#hill)" stroke="#f4f1ea" strokeWidth="7" strokeLinecap="round">
        {Array.from({ length: 10 }, (_, i) => (
          <line key={i} x1="60" y1={180 + i * 13} x2="350" y2={180 + i * 13} strokeDasharray="300" strokeDashoffset="300" className="sew-path" style={{ animationDelay: `${1.5 + i * 0.07}s` }} />
        ))}
      </g>
      {/* Satin-style border */}
      <circle cx="200" cy="200" r="118" fill="none" stroke="#ff5a36" strokeWidth="10" strokeDasharray="742" strokeDashoffset="742" className="sew-path" style={{ animationDelay: "2.2s" }} />
      <circle cx="200" cy="200" r="118" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 5" />
    </svg>
  );
}
