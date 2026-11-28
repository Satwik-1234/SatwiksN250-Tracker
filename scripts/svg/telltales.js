/* eslint-disable @typescript-eslint/no-require-imports */
// Generates docs/assets/telltales.svg.  Run: node scripts/svg/telltales.js docs/assets/telltales.svg
const fs = require('fs');
const { G } = require('./hero.js');
G.arrows = '<path d="M-24 0 L-11 -10 V-4 H-3 V4 H-11 V10 Z" fill="C"/><path d="M24 0 L11 -10 V-4 H3 V4 H11 V10 Z" fill="C"/>';
G.doc = '<path d="M-11 -15 H5 L12 -8 V15 H-11 Z" fill="none" stroke="C" stroke-width="2.6" stroke-linejoin="round"/><path d="M5 -15 V-8 H12" fill="none" stroke="C" stroke-width="2.2"/><path d="M-6 -1 H7 M-6 5 H7 M-6 11 H2" stroke="C" stroke-width="2.4" stroke-linecap="round"/>';
G.pumpBig = '<rect x="-13" y="-15" width="16" height="30" rx="2" fill="C"/><rect x="-10" y="-11" width="10" height="8" fill="#0d1017"/><rect x="-16" y="13" width="22" height="4" rx="1" fill="C"/><path d="M3 -8 H7 L12 -3 V9 A2.5 2.5 0 0 0 17 9 V-4 L12 -10" fill="none" stroke="C" stroke-width="2.6" stroke-linejoin="round"/>';

const D = 9;
const items = [
  ['pumpBig', '#ffb020', 'Fuel', ['True km/L from', 'every refill']],
  ['engine', '#ffb020', 'Console', ['17 upkeep lamps,', 'by km or by days']],
  ['oil', '#ff3b30', 'Service', ['Owner-manual chart', 'and invoices']],
  ['arrows', '#34d27b', 'Trips', ['Cluster MID against', 'real economy']],
  ['high', '#3d7dff', 'Analytics', ['Trends, spend', 'and records']],
  ['doc', '#34d27b', 'Papers', ['RC and insurance,', 'expiry alerts']],
];
const g = (name, c, s = 1.25) => `<g transform="scale(${s})">${G[name].replace(/="C"/g, `="${c}"`)}</g>`;
const W = 1200, cellW = 1040 / 6;
let cells = '';
items.forEach(([name, c, title, sub], i) => {
  const x = 80 + cellW * i + cellW / 2;
  const on = (1.9 + 0.32 * i) / D;
  const kt = `0;0.03;0.17;0.2;${on.toFixed(3)};${(on + 0.02).toFixed(3)};0.94;1`;
  const v = '0;1;1;0;0;1;1;0';
  const blink = name === 'arrows' ? '<animate attributeName="opacity" values="1;1;0.15;0.15" keyTimes="0;0.5;0.5001;1" dur="0.8s" repeatCount="indefinite"/>' : '';
  cells += `
  <g transform="translate(${x.toFixed(1)} 98)">
    ${g(name, 'rgba(255,255,255,0.07)')}
    <g opacity="0"><animate attributeName="opacity" values="${v}" keyTimes="${kt}" dur="${D}s" repeatCount="indefinite"/>
      <circle r="34" fill="${c}" opacity="0.22" filter="url(#bloom)"/>
      <g>${blink}${g(name, c)}</g>
    </g>
  </g>
  <text x="${x.toFixed(1)}" y="214" class="t" font-size="24" font-weight="700" fill="#15171c" text-anchor="middle">${title}</text>
  <text x="${x.toFixed(1)}" y="236" class="s" font-size="14" fill="#4a5363" text-anchor="middle">${sub[0]}</text><text x="${x.toFixed(1)}" y="254" class="s" font-size="14" fill="#4a5363" text-anchor="middle">${sub[1]}</text>`;
  if (i > 0) cells += `\n  <line x1="${(80 + cellW * i).toFixed(1)}" y1="58" x2="${(80 + cellW * i).toFixed(1)}" y2="138" stroke="#000" stroke-opacity="0.55" stroke-width="2"/><line x1="${(81.5 + cellW * i).toFixed(1)}" y1="58" x2="${(81.5 + cellW * i).toFixed(1)}" y2="138" stroke="#fff" stroke-opacity="0.05"/>`;
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 280" width="${W}" height="280" role="img" aria-labelledby="t">
  <title id="t">What the app tracks: fuel, console, service, trips, analytics and papers, shown as cluster warning lamps that do an ignition self-test and then light up one by one.</title>
  <defs>
    <linearGradient id="pearl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfdfe"/><stop offset="0.5" stop-color="#eff2f6"/><stop offset="1" stop-color="#dde2ea"/></linearGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e8ee"/><stop offset="0.25" stop-color="#8b93a1"/><stop offset="0.6" stop-color="#3a404b"/><stop offset="1" stop-color="#c9ced6"/></linearGradient>
    <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151920"/><stop offset="1" stop-color="#0b0d12"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.10"/><stop offset="0.45" stop-color="#fff" stop-opacity="0.02"/><stop offset="0.46" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="bloom" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="drop" x="-0.1" y="-0.3" width="1.2" height="1.8"><feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="#14204a" flood-opacity="0.3"/></filter>
    <style>
      .t { font-family: 'Barlow Condensed', 'Roboto Condensed', 'Arial Narrow', 'Segoe UI', sans-serif; }
      .s { font-family: 'Barlow', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
    </style>
  </defs>
  <rect width="${W}" height="280" rx="24" fill="url(#pearl)"/>
  <path d="M0 280 L60 180 H84 L24 280 Z" fill="#1f56d6"/><path d="M34 280 L94 180 H100 L40 280 Z" fill="#d4a942"/>
  <path d="M1200 0 L1140 100 H1116 L1176 0 Z" fill="#1f56d6"/><path d="M1166 0 L1106 100 H1100 L1160 0 Z" fill="#d4a942"/>
  <g filter="url(#drop)">
    <path d="M96 40 H1104 Q1124 40 1120 60 L1112 140 Q1110 156 1092 156 H108 Q90 156 88 140 L80 60 Q76 40 96 40 Z" fill="url(#panel)" stroke="url(#metal)" stroke-width="6"/>
  </g>
  ${cells}
  <path d="M100 46 H1100 L1096 96 H104 Z" fill="url(#glass)"/>
</svg>
`;
fs.writeFileSync(process.argv[2], svg);
console.log('ok', svg.length);
