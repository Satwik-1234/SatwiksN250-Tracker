/* eslint-disable @typescript-eslint/no-require-imports */
// Generates docs/assets/hero.svg.  Run: node scripts/svg/hero.js docs/assets/hero.svg
const fs = require('fs');
const D = 12, DT = 0.05, N = Math.round(D / DT);
const ease = (a, b, p) => a + (b - a) * (1 - Math.pow(1 - p, 2.2));
const lin = (a, b, p) => a + (b - a) * p;
// [t0, t1, rpm%0, rpm%1, gear, speed0, speed1, easing]
const T = [
  [0, 0.3, 0, 0, 'n', 0, 0, lin],
  [0.3, 0.9, 0, 100, 'n', 0, 0, ease],
  [0.9, 1.5, 100, 0, 'n', 0, 0, ease],
  [1.5, 2.2, 13, 13, 'n', 0, 0, lin],
  [2.2, 3.6, 13, 80, '1', 0, 42, ease],
  [3.6, 5.0, 50, 84, '2', 42, 71, ease],
  [5.0, 6.5, 56, 87, '3', 71, 98, ease],
  [6.5, 8.1, 60, 90, '4', 98, 121, ease],
  [8.1, 9.6, 66, 70, '5', 121, 128, ease],
  [9.6, 10.1, 70, 38, '5', 128, 104, lin],
  [10.1, 10.5, 50, 32, '4', 104, 80, lin],
  [10.5, 10.85, 42, 28, '3', 80, 55, lin],
  [10.85, 11.2, 38, 22, '2', 55, 28, lin],
  [11.2, 11.5, 32, 13, '1', 28, 0, lin],
  [11.5, 12.01, 13, 13, 'n', 0, 0, lin],
];
const at = (t) => {
  const s = T.find((x) => t >= x[0] && t < x[1]) || T[T.length - 1];
  const p = (t - s[0]) / (s[1] - s[0]);
  return { t, rpm: s[7](s[2], s[3], p), gear: s[4], spd: Math.round(s[7](s[5], s[6], p)) };
};
const S = [];
for (let i = 0; i <= N; i++) S.push(at(Math.min(i * DT, D - 0.001)));
const kt = (i) => (i / N).toFixed(4);
function disc(fn, attr = 'opacity') {
  const vals = [], keys = [];
  let prev;
  S.forEach((s, i) => { const v = fn(s, i); if (v !== prev) { vals.push(v); keys.push(kt(i)); prev = v; } });
  keys[0] = '0';
  if (vals.length === 1) { vals.push(vals[0]); keys.push('1'); }
  return `<animate attributeName="${attr}" values="${vals.join(';')}" keyTimes="${keys.join(';')}" calcMode="discrete" dur="${D}s" repeatCount="indefinite"/>`;
}
const selfTest = (s) => s.t >= 0.3 && s.t < 1.5;

// ---------- slanted 7-segment digits ----------
const MAP = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcfgd', n: 'ceg', ' ': '' };
function segPolys(x, y, h, th) {
  const w = h * 0.5, g = th * 0.32, hh = h / 2, t2 = th / 2;
  const f = (n) => n.toFixed(1);
  const H = (x0, y0, len) => [[x0 + g, y0], [x0 + g + t2, y0 - t2], [x0 + len - g - t2, y0 - t2], [x0 + len - g, y0], [x0 + len - g - t2, y0 + t2], [x0 + g + t2, y0 + t2]].map((p) => p.map(f).join(',')).join(' ');
  const V = (x0, y0, len) => [[x0, y0 + g], [x0 + t2, y0 + g + t2], [x0 + t2, y0 + len - g - t2], [x0, y0 + len - g], [x0 - t2, y0 + len - g - t2], [x0 - t2, y0 + g + t2]].map((p) => p.map(f).join(',')).join(' ');
  return { a: H(x, y, w), g: H(x, y + hh, w), d: H(x, y + h, w), f: V(x, y, hh), e: V(x, y + hh, hh), b: V(x + w, y, hh), c: V(x + w, y + hh, hh) };
}
// skew around the digit's own baseline so it stays where it is placed
function digit(x, y, h, th, fill, ghost, ch) {
  const P = segPolys(x, y, h, th);
  let out = `<g transform="translate(0 ${y + h}) skewX(-8) translate(0 ${-(y + h)})">`;
  for (const k of 'abcdefg') {
    if (ghost) out += `<polygon points="${P[k]}" fill="${ghost}"/>`;
    if (typeof ch === 'string') { if (MAP[ch].includes(k)) out += `<polygon points="${P[k]}" fill="${fill}"/>`; }
    else out += `<polygon points="${P[k]}" fill="${fill}" opacity="0">${disc((s) => (MAP[ch(s)].includes(k) ? 1 : 0))}</polygon>`;
  }
  return out + '</g>';
}
function race(x, y, h, str, fill, gap) {
  const k = h / 58, sw = 14 * k, L = 7 * k, R = 27 * k, T = 7 * k, B = 51 * k, M = 29 * k, W = 34 * k, H = 58 * k;
  const P = { N: `M${L} ${H} V${T} L${R} ${B} V0`, 2: `M0 ${T} H${R} V${M} H${L} V${B} H${W}`, 5: `M${W} ${T} H${L} V${M} H${R} V${B} H0`, 0: `M${L} ${T} H${R} V${B} H${L} Z` };
  return [...str].map((c, i) => `<path transform="translate(${x + i * gap} ${y}) translate(0 ${H}) skewX(-10) translate(0 ${-H})" d="${P[c]}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="bevel"/>`).join('');
}
const word = (x, y, h, th, str, fill, ghost, gap) => [...str].map((c, i) => (c === '.' ? `<circle cx="${x + i * gap - gap * 0.25}" cy="${y + h}" r="${th * 0.55}" fill="${fill}"/>` : c === ':' ? '' : digit(x + i * gap, y, h, th, fill, ghost, c))).join('');

// ---------- geometry ----------
const cx = 600, cy = 360;
const TH = (r) => (190 * r) / 12; // degrees clockwise from 9 o'clock
const pt = (deg, R) => { const a = (deg * Math.PI) / 180; return [cx - R * Math.cos(a), cy - R * Math.sin(a)]; };
const f1 = (n) => n.toFixed(1);
let ticks = '';
for (let i = 0; i <= 48; i++) {
  const r = i / 4, d = TH(r), major = i % 4 === 0, half = i % 2 === 0;
  const [x1, y1] = pt(d, 152), [x2, y2] = pt(d, major ? 128 : half ? 138 : 143);
  const red = r >= 10;
  ticks += `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${red ? '#ff3b30' : major ? '#f4f6fa' : '#8b93a1'}" stroke-width="${major ? 4 : 2}" stroke-linecap="round"/>`;
  if (major) {
    const [tx, ty] = pt(d, 110);
    ticks += `<text x="${f1(tx)}" y="${f1(ty + 7)}" class="dial" font-size="21" font-weight="700" fill="${red ? '#ff5a4f' : '#f4f6fa'}" text-anchor="middle">${r}</text>`;
  }
}
const [r10a, r10b] = [pt(TH(10), 156), pt(TH(12), 156)];
const [r10c, r10d] = [pt(TH(12), 146), pt(TH(10), 146)];
const redZone = `M${f1(r10a[0])} ${f1(r10a[1])} A156 156 0 0 1 ${f1(r10b[0])} ${f1(r10b[1])} L${f1(r10c[0])} ${f1(r10c[1])} A146 146 0 0 0 ${f1(r10d[0])} ${f1(r10d[1])} Z`;
const needleVals = S.map((s) => `${f1(TH((s.rpm / 100) * 12))} ${cx} ${cy}`).join(';');

// wing panels
const LW_OUT = '462,196 288,236 128,452 146,480 462,528';
const LW_IN = '446,214 302,248 152,452 164,468 446,510';
const RW_OUT = '738,196 912,236 1072,452 1054,480 738,528';
const RW_IN = '754,214 898,248 1048,452 1036,468 754,510';

// ---------- ISO-style telltale glyphs (centered at 0,0, ~30px) ----------
const G = {
  battery: '<rect x="-14" y="-8" width="28" height="18" rx="2" fill="none" stroke="C" stroke-width="2.6"/><rect x="-10" y="-12" width="5" height="4" fill="C"/><rect x="5" y="-12" width="5" height="4" fill="C"/><path d="M-9 1h6M6 -2v6M3 1h6" stroke="C" stroke-width="2.2"/>',
  oil: '<path d="M-16 2 H-6 L-3 -4 H6 L16 -10 L17 -7 L8 3 V10 H-12 V5 Z" fill="none" stroke="C" stroke-width="2.4" stroke-linejoin="round"/><path d="M17 1 C17 1 20 5 20 7 A3 3 0 0 1 14 7 C14 5 17 1 17 1 Z" fill="C"/>',
  temp: '<path d="M0 -14 V4" stroke="C" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="7" r="4.5" fill="C"/><path d="M2 -10 H8 M2 -5 H6 M2 0 H8" stroke="C" stroke-width="2"/><path d="M-15 13 q3.75 -4 7.5 0 t7.5 0 t7.5 0 t7.5 0" fill="none" stroke="C" stroke-width="2.2"/>',
  stand: '<circle cx="-6" cy="-10" r="4" fill="none" stroke="C" stroke-width="2.4"/><path d="M-6 -6 L-2 6 L-8 15 M-2 6 L6 -2 M2 3 L12 15 M8 15 H16" fill="none" stroke="C" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  abs: '<circle r="10" fill="none" stroke="C" stroke-width="2.4"/><path d="M-13 -9 A15 15 0 0 0 -13 9 M13 -9 A15 15 0 0 1 13 9" fill="none" stroke="C" stroke-width="2.4"/><text y="3.5" font-size="8.5" font-weight="800" text-anchor="middle" fill="C" class="lab">ABS</text>',
  engine: '<path d="M-17 -4 H-12 V-9 H-6 V-13 H5 V-9 H9 L13 -4 H17 V8 H13 L9 13 H-6 L-9 8 H-12 V3 H-17 Z" fill="none" stroke="C" stroke-width="2.4" stroke-linejoin="round"/>',
  neutral: '<text y="9" font-size="27" font-weight="800" text-anchor="middle" fill="C" class="dial">N</text>',
  low: '<path d="M2 -12 C18 -12 18 12 2 12 Z" fill="none" stroke="C" stroke-width="2.6" stroke-linejoin="round"/><path d="M-14 -6 L-3 -9 M-14 0 L-3 -3 M-14 6 L-3 3 M-14 12 L-3 9" stroke="C" stroke-width="2.4" stroke-linecap="round"/>',
  high: '<path d="M2 -12 C18 -12 18 12 2 12 Z" fill="none" stroke="C" stroke-width="2.6" stroke-linejoin="round"/><path d="M-14 -8 H-3 M-14 -3 H-3 M-14 3 H-3 M-14 8 H-3" stroke="C" stroke-width="2.4" stroke-linecap="round"/>',
  wrench: '<path d="M-10 10 L3 -3 A7 7 0 1 0 -3 -9 L1 -5 L-1 -1 L-5 1 L-9 -3 A7 7 0 0 0 -3 3" fill="none" stroke="C" stroke-width="2.4" stroke-linejoin="round"/>',
  pump: '<rect x="-10" y="-11" width="12" height="22" rx="1.5" fill="C"/><rect x="-7.5" y="-8" width="7" height="6" fill="#bcd3ff"/><path d="M2 -6 H5 L9 -2 V7 A2 2 0 0 0 13 7 V-3 L9 -8" fill="none" stroke="C" stroke-width="2"/>',
};
const glyph = (name, x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${G[name].replace(/="C"/g, `="${c}"`)}</g>`;
// a lamp: dim ghost always, lit copy driven by a rule
function lamp(name, x, y, c, rule) {
  return `${glyph(name, x, y, 'rgba(255,255,255,0.07)')}<g opacity="0">${disc((s) => (rule(s) ? 1 : 0))}<circle cx="${x}" cy="${y}" r="20" fill="${c}" opacity="0.22" filter="url(#bloom)"/>${glyph(name, x, y, c)}</g>`;
}
const LCD = '#0b1d42', GHOST = 'rgba(11,29,66,0.07)';
const blinkL = (s) => s.t >= 9.4 && s.t < 11.4 && Math.floor(s.t / 0.4) % 2 === 0;
const tripDigit = (s) => String(Math.floor(s.t * 3) % 10);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600" width="1200" height="600" role="img" aria-labelledby="t d">
  <title id="t">N250 Tracker</title>
  <desc id="d">A Pulsar N250 style instrument cluster on a pearl white livery panel. After an ignition self-test the bike pulls through the gears: the tachometer needle climbs, the shift light flashes at the top of each gear, and the speed and gear readouts update.</desc>
  <defs>
    <linearGradient id="pearl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfdfe"/><stop offset="0.5" stop-color="#eff2f6"/><stop offset="1" stop-color="#dde2ea"/></linearGradient>
    <radialGradient id="irid" cx="0.2" cy="0.1" r="0.8"><stop offset="0" stop-color="#e6eeff" stop-opacity="0.9"/><stop offset="0.45" stop-color="#f7eff8" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e8ee"/><stop offset="0.18" stop-color="#8b93a1"/><stop offset="0.5" stop-color="#3a404b"/><stop offset="0.82" stop-color="#6f7888"/><stop offset="1" stop-color="#c9ced6"/></linearGradient>
    <radialGradient id="dialFace" cx="0.5" cy="0.38" r="0.65"><stop offset="0" stop-color="#262b34"/><stop offset="0.7" stop-color="#15181e"/><stop offset="1" stop-color="#08090c"/></radialGradient>
    <linearGradient id="lcd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9e6ff"/><stop offset="1" stop-color="#9dbdfb"/></linearGradient>
    <linearGradient id="turn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dffb0"/><stop offset="1" stop-color="#1fae5c"/></linearGradient>
    <linearGradient id="badge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset="1" stop-color="#dfe4eb"/></linearGradient>
    <linearGradient id="reflect" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.16"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <pattern id="carbon" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#16191f"/><rect width="3" height="3" fill="#1e222a"/><rect x="3" y="3" width="3" height="3" fill="#1e222a"/></pattern>
    <filter id="bloom" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="5"/></filter>
    <filter id="needleGlow" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="drop" x="-0.2" y="-0.2" width="1.4" height="1.5"><feDropShadow dx="0" dy="22" stdDeviation="20" flood-color="#14204a" flood-opacity="0.38"/></filter>
    <clipPath id="frame"><rect width="1200" height="600" rx="28"/></clipPath>
    <clipPath id="lw"><polygon points="${LW_IN}"/></clipPath>
    <clipPath id="rw"><polygon points="${RW_IN}"/></clipPath>
    <clipPath id="lcdClip"><path d="M442.8 390 H757.2 A160 160 0 0 1 442.8 390 Z"/></clipPath>
    <clipPath id="dialClip"><circle cx="${cx}" cy="${cy}" r="168"/></clipPath>
    <style>
      .lab { font-family: 'Barlow', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
      .dial { font-family: 'Barlow Condensed', 'Roboto Condensed', 'Arial Narrow', 'Segoe UI', sans-serif; }
    </style>
  </defs>

  <g clip-path="url(#frame)">
    <rect width="1200" height="600" fill="url(#pearl)"/>
    <rect width="1200" height="600" fill="url(#irid)"/>

    <!-- tank livery behind the cluster -->
    <path d="M780 600 L1200 170 V262 L904 600 Z" fill="#1f56d6"/>
    <path d="M940 600 L1200 334 V368 L972 600 Z" fill="#3d7dff"/>
    <path d="M996 600 L1200 392 V401 L1004 600 Z" fill="#d4a942"/>
    <path d="M0 470 L250 600 H190 L0 500 Z" fill="#1f56d6" opacity="0.92"/>
    <path d="M0 520 L150 600 H134 L0 530 Z" fill="#d4a942"/>

    <rect x="-320" y="-40" width="240" height="700" fill="url(#sheen)" opacity="0.55" transform="skewX(-20)">
      <animate attributeName="x" values="-320;1700" dur="2.6s" begin="0.2s" fill="freeze"/>
    </rect>

    <!-- wordmark -->
    <g>
      <animate attributeName="opacity" values="0;1" dur="0.8s" fill="freeze"/>
      <g fill="#15171c">
        ${race(62, 46, 60, 'N25', '#15171c', 42)}
        ${race(188, 46, 60, '0', '#1f56d6', 42)}
      </g>
      <text x="246" y="104" class="dial" font-size="30" font-weight="600" letter-spacing="7" fill="#3a4250">TRACKER</text>
      <text x="1140" y="74" class="lab" font-size="19" fill="#2a303b" text-anchor="end">Every refill, service and ride,</text>
      <text x="1140" y="100" class="lab" font-size="19" fill="#2a303b" text-anchor="end">read like the bike's own cluster.</text>
    </g>

    <!-- ===== cluster ===== -->
    <g transform="translate(600 374) scale(1.08) translate(-600 -360)">
    <g filter="url(#drop)">
      <polygon points="${LW_OUT}" fill="url(#carbon)" stroke="url(#metal)" stroke-width="8" stroke-linejoin="round"/>
      <polygon points="${RW_OUT}" fill="url(#carbon)" stroke="url(#metal)" stroke-width="8" stroke-linejoin="round"/>
    </g>

    <!-- left wing: turn lamp, warnings by colour, badge -->
    <g clip-path="url(#lw)">
      <rect x="100" y="200" width="380" height="330" fill="#101318"/>
      <rect x="100" y="214" width="380" height="74" fill="#0f2a1b"/>
      <rect x="100" y="214" width="380" height="74" fill="url(#turn)" opacity="0">${disc((s) => (blinkL(s) || selfTest(s) ? 1 : 0))}</rect>
      <path d="M330 251 L352 235 V244 H378 V258 H352 V267 Z" fill="#0b1a10" opacity="0.6"/>
      <path d="M100 290 H480 M100 340 H480 M100 390 H480 M100 440 H480" stroke="#1d222b" stroke-width="2"/>
      ${lamp('battery', 275, 316, '#ff3b30', selfTest)}
      ${lamp('oil', 325, 316, '#ff3b30', selfTest)}
      ${lamp('temp', 375, 316, '#ff3b30', selfTest)}
      ${lamp('stand', 275, 366, '#ffb020', selfTest)}
      ${lamp('abs', 325, 366, '#ffb020', (s) => s.t >= 0.3 && s.t < 3.0)}
      ${lamp('engine', 375, 366, '#ffb020', selfTest)}
      ${lamp('neutral', 275, 416, '#34d27b', (s) => selfTest(s) || (s.t >= 1.5 && s.gear === 'n'))}
      ${lamp('low', 325, 416, '#34d27b', (s) => s.t >= 0.3)}
      ${lamp('high', 375, 416, '#3d7dff', selfTest)}
      <rect x="100" y="442" width="380" height="90" fill="url(#badge)"/>
      <g fill="#1f56d6">
        ${race(292, 452, 24, 'N250', '#1f56d6', 18)}
      </g>
    </g>
    <polygon points="${LW_IN}" fill="none" stroke="#000" stroke-opacity="0.6" stroke-width="2"/>

    <!-- right wing: LCD + buttons -->
    <g clip-path="url(#rw)">
      <rect x="720" y="200" width="380" height="330" fill="#101318"/>
      <rect x="720" y="214" width="380" height="74" fill="#0f2a1b"/>
      <rect x="720" y="214" width="380" height="74" fill="url(#turn)" opacity="0">${disc((s) => (selfTest(s) ? 1 : 0))}</rect>
      <rect x="720" y="290" width="380" height="152" fill="url(#lcd)"/>
      <!-- fuel bar F..E -->
      <text x="815" y="306" class="lab" font-size="11" font-weight="800" fill="${LCD}">F</text>
      <text x="815" y="438" class="lab" font-size="11" font-weight="800" fill="${LCD}">E</text>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${812 + i * 0.8}" y="${312 + i * 14.5}" width="${12 + i * 1.6}" height="10" rx="1" fill="${LCD}" opacity="${i >= 2 ? 1 : 0.08}"/>`).join('')}
      <!-- trip -->
      <text x="852" y="306" class="lab" font-size="10" font-weight="700" fill="${LCD}">TRIP 1</text>
      ${word(852, 312, 22, 3.4, '128', LCD, GHOST, 15)}
      <circle cx="897" cy="334" r="2.4" fill="${LCD}"/>
      ${digit(902, 312, 22, 3.4, LCD, GHOST, '4')}
      ${digit(917, 312, 22, 3.4, LCD, GHOST, tripDigit)}
      <text x="934" y="334" class="lab" font-size="9" fill="${LCD}">km</text>
      <!-- clock -->
      ${word(852, 348, 36, 5, '08', LCD, GHOST, 24)}
      <g fill="${LCD}"><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5001;1" dur="1s" repeatCount="indefinite"/><rect x="901" y="356" width="5" height="5"/><rect x="899" y="372" width="5" height="5"/></g>
      ${word(912, 348, 36, 5, '42', LCD, GHOST, 24)}
      <text x="964" y="384" class="lab" font-size="11" font-weight="700" fill="${LCD}">AM</text>
      <!-- DTE -->
      ${glyph('pump', 860, 418, LCD, 0.7)}
      <text x="872" y="410" class="lab" font-size="10" font-weight="700" fill="${LCD}">DTE</text>
      ${word(902, 402, 26, 5, '212', LCD, GHOST, 17)}
      <text x="958" y="428" class="lab" font-size="10" fill="${LCD}">km</text>
      <!-- buttons -->
      <rect x="720" y="444" width="380" height="90" fill="url(#badge)"/>
      <path d="M836 480 L822 471 V489 Z" fill="#2a303b"/>
      <rect x="848" y="452" width="88" height="58" fill="#1f56d6"/>
      <text x="892" y="488" class="lab" font-size="18" font-weight="700" fill="#fff" text-anchor="middle" letter-spacing="1">SET</text>
      <path d="M952 471 L966 480 L952 489 Z" fill="#2a303b"/>
    </g>
    <polygon points="${RW_IN}" fill="none" stroke="#000" stroke-opacity="0.6" stroke-width="2"/>

    <!-- centre pod -->
    <g filter="url(#drop)">
      <circle cx="${cx}" cy="${cy}" r="204" fill="url(#metal)"/>
    </g>
    <circle cx="${cx}" cy="${cy}" r="194" fill="#1b1e24"/>
    <circle cx="${cx}" cy="${cy}" r="194" fill="url(#carbon)" opacity="0.6"/>
    <circle cx="${cx}" cy="${cy}" r="171" fill="#050608"/>
    <circle cx="${cx}" cy="${cy}" r="168" fill="url(#dialFace)"/>
    <circle cx="${cx}" cy="${cy}" r="166" fill="none" stroke="#3d7dff" stroke-width="2.5" opacity="0.55" filter="url(#needleGlow)"/>

    <g clip-path="url(#dialClip)">
      <path d="${redZone}" fill="#ff3b30" opacity="0.9"/>
      ${ticks}
      <text x="${cx}" y="${cy - 52}" class="dial" font-size="17" font-weight="600" fill="#c9ced6" text-anchor="middle">x1000 r/min</text>

      <!-- digital lower half -->
      <path d="M442.8 390 H757.2 A160 160 0 0 1 442.8 390 Z" fill="url(#lcd)"/>
      <g clip-path="url(#lcdClip)">
        ${glyph('wrench', 476, 410, LCD, 0.8)}
        ${glyph('pump', 506, 410, LCD, 0.8)}
        <text x="556" y="414" class="lab" font-size="10" font-weight="800" fill="${LCD}">ODO</text>
        ${word(584, 401, 16, 2.6, '00042', LCD, GHOST, 11.5)}
        ${digit(641.5, 401, 16, 2.6, LCD, GHOST, (s) => String(Math.floor(s.t / 1.2) % 10))}
        <text x="656" y="415" class="lab" font-size="9" fill="${LCD}">km</text>
        ${digit(532, 428, 60, 8, LCD, GHOST, (s) => String(s.spd).padStart(3, ' ')[0])}
        ${digit(576, 428, 60, 8, LCD, GHOST, (s) => String(s.spd).padStart(3, ' ')[1])}
        ${digit(620, 428, 60, 8, LCD, GHOST, (s) => String(s.spd).padStart(3, ' ')[2])}
        <text x="${cx}" y="510" class="lab" font-size="12" font-weight="800" fill="${LCD}" text-anchor="middle">km/h</text>
        <text x="702" y="440" class="lab" font-size="9" font-weight="800" fill="${LCD}" text-anchor="middle">GEAR</text>
        <rect x="688" y="446" width="28" height="40" rx="3" fill="none" stroke="${LCD}" stroke-width="1.5"/>
        ${digit(695, 452, 28, 4, LCD, GHOST, (s) => s.gear)}
      </g>
      <path d="M442.8 390 H757.2" stroke="#050608" stroke-width="3"/>

      <!-- needle -->
      <g filter="url(#needleGlow)">
        <animateTransform attributeName="transform" type="rotate" values="${needleVals}" dur="${D}s" repeatCount="indefinite"/>
        <path d="M${cx + 26} ${cy - 3} L${cx - 146} ${cy - 1} L${cx - 150} ${cy} L${cx - 146} ${cy + 1} L${cx + 26} ${cy + 3} Z" fill="#ff3b30"/>
        <path d="M${cx} ${cy - 1} L${cx - 140} ${cy} L${cx} ${cy + 1} Z" fill="#ffd2cf"/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="28" fill="#2a2f38" stroke="#4a5160" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="18" fill="#15181e"/>
      <!-- glass -->
      <path d="M${cx - 168} ${cy - 40} A168 168 0 0 1 ${cx + 120} ${cy - 118} L${cx - 40} ${cy + 40} Z" fill="url(#reflect)"/>
    </g>

    <!-- high-rpm shift light on the bezel, next to the redline -->
    <circle cx="772" cy="262" r="9" fill="#2a1312" stroke="#0b0d12" stroke-width="2"/>
    <g opacity="0">${disc((s, k) => (selfTest(s) || (s.rpm >= 79 && s.t > 2) ? (Math.floor(k / 2) % 2 && !selfTest(s) ? 0.2 : 1) : 0))}
      <circle cx="772" cy="262" r="20" fill="#ff3b30" opacity="0.45" filter="url(#bloom)"/>
      <circle cx="772" cy="262" r="7" fill="#ff3b30"/><circle cx="770" cy="260" r="2.2" fill="#fff" opacity="0.8"/>
    </g>
    </g>
  </g>
</svg>
`;
if (require.main === module) fs.writeFileSync(process.argv[2], svg);
module.exports = { G };
if (require.main === module) console.log('bytes', svg.length);
