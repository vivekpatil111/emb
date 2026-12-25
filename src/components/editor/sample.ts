// A built-in sample so people can try the digitizer without an upload.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
<rect width="600" height="600" fill="#ffffff"/>
<circle cx="300" cy="300" r="250" fill="#1f3a5f"/>
<circle cx="390" cy="210" r="60" fill="#ffb000"/>
<path d="M80 420 L230 230 L320 340 L380 270 L520 420 Z" fill="#f4f1ea"/>
<path d="M80 420 L230 230 L260 268 L215 300 L180 290 Z" fill="#9fb4c8"/>
<path d="M95 440 Q300 380 505 440 L470 500 Q300 560 130 500 Z" fill="#2e8b57"/>
</svg>`;

export const SAMPLE_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
