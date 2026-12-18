// Generates every visual on the profile README as self-contained SVGs.
// Palette: synthwave purple. Deep indigo-black, violet and lavender,
// hot-pink accent, electric-cyan highlights.
//
//   GITHUB_TOKEN=... node generate-badges.js            -> dist/*.svg (live data)
//   node generate-badges.js --mock                       -> dist/*.svg (sample data, no network)

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', '..', 'dist');
const username = process.env.GITHUB_USER || 'Shyaam-04';
const MOCK = process.argv.includes('--mock');
const token = process.env.GITHUB_TOKEN;

// ─── theme ──────────────────────────────────────────────────────────────────
const T = {
  bg: '#0A0716',
  card: '#100A20',
  line: '#2C2152',
  cream: '#F5F0FF',
  primary: '#C4A1FF',   // lavender
  soft: '#9B87F5',      // periwinkle
  muted: '#A89FD4',
  accent: '#FF4FD8',    // hot pink
  cyan: '#3DF2FF',      // electric highlight
  violet: '#A855FF',
};
const LANG_COLORS = ['#C4A1FF', '#FF4FD8', '#3DF2FF', '#7B5CFF', '#FFB3EC', '#5B4A99'];
const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace`;

// ─── content ────────────────────────────────────────────────────────────────
const HEADER = {
  name: 'M. Shyaam Karodiya',
  roles: ['genai backend engineer', 'full-stack developer'],
  footer: ['chennai, india', 'cse (iot) @ shiv nadar university', 'open to sde + genai backend roles'],
  status: 'available for internships',
};

const PROJECTS = [
  {
    repo: 'Aegion',
    title: 'Aegion',
    kicker: 'clinical drug-interaction safety engine',
    lines: [
      'Fully on-device: Qwen 2.5 on Ollama, so no patient data leaves the machine.',
      'Hybrid RAG fuses PubMedBERT embeddings with BM25 via Reciprocal Rank Fusion.',
    ],
    stack: ['python', 'fastapi', 'react', 'ollama', 'chromadb', 'pubmedbert'],
    metric: { value: 'local', label: 'zero data egress' },
  },
  {
    repo: 'Certus',
    title: 'Certus',
    kicker: 'healthcare document ai ingestion pipeline',
    lines: [
      'Parses hospital transfer charts with OpenDataLoader, routing scanned faxes to OCR.',
      'Hybrid RAG on Qdrant (bge-small + BM25 via RRF), with click-to-highlight PDF citations.',
    ],
    stack: ['python', 'fastapi', 'opendataloader', 'qdrant', 'litellm', 'react'],
    metric: { value: '2-lane', label: 'digital + ocr parsing' },
  },
  {
    repo: 'Criclytics',
    title: 'Criclytics',
    kicker: 'full-stack ipl analytics dashboard',
    lines: [
      'Multi-level drill-downs across players and teams, unified with SQL joins.',
      'Leaderboards ranked server-side, so the client only renders.',
    ],
    stack: ['react', 'vite', 'node.js', 'express', 'mysql'],
    metric: null,
  },
];

// ─── helpers ────────────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = (n) => Number(n).toLocaleString('en-US');
const r = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

function grainDefs(id = 'grain', alpha = 0.09) {
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 0.88  0 0 0 0 0.85  0 0 0 0 1  ${alpha * 3} 0 0 0 ${-alpha}"/>
  </filter>`;
}

function card(w, h, body, { defs = '', style = '', title = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <defs>
    ${grainDefs()}
    <clipPath id="frame"><rect width="${w}" height="${h}" rx="16"/></clipPath>
    <radialGradient id="cglow" cx="8%" cy="0%" r="85%">
      <stop offset="0" stop-color="${T.violet}" stop-opacity=".22"/>
      <stop offset="1" stop-color="${T.violet}" stop-opacity="0"/>
    </radialGradient>
    ${defs}
  </defs>
  <style>
    .f { animation: rise .8s cubic-bezier(.2,.7,.2,1) both; }
    @keyframes rise { from { opacity: 0; transform: translateY(8px); } }
    ${style}
  </style>
  <g clip-path="url(#frame)">
    <rect width="${w}" height="${h}" fill="${T.card}"/>
    <rect width="${w}" height="${h}" fill="url(#cglow)"/>
    <rect width="${w}" height="${h}" filter="url(#grain)"/>
    ${body}
  </g>
  <rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="15.5" fill="none" stroke="${T.line}"/>
</svg>`;
}

function cardTitle(x, y, label, right = '') {
  return `<circle cx="${x + 4}" cy="${y - 4}" r="3.5" fill="${T.accent}"/>
    <text x="${x + 16}" y="${y}" fill="${T.muted}" font-family="${MONO}" font-size="12" letter-spacing="1.5">${esc(label)}</text>
    ${right}`;
}

// ─── header ─────────────────────────────────────────────────────────────────
// Retro sunset: striped sun on the horizon, a perspective grid scrolling
// toward the viewer, embers rising, a shimmer across the name, typed roles.
function makeHeader() {
  const W = 1200, H = 400, cx = W / 2;
  const HZ = 292;          // horizon
  const SR = 96;           // sun radius
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // typing timeline
  const fs_ = 22, cw = 13.2;
  const roles = HEADER.roles;
  const maxLen = Math.max(...roles.map((s) => s.length));
  const lineW = (maxLen + 2) * cw;
  const px0 = cx - lineW / 2;
  const tx = px0 + 2 * cw;
  const ty = 180;
  const TYPE = 0.075, DEL = 0.03, HOLD = 2.4, GAP = 0.4;
  const slots = roles.map((s) => s.length * TYPE + HOLD + s.length * DEL + GAP);
  const total = slots.reduce((a, b) => a + b, 0);
  const caretEvents = [];
  const roleEvents = roles.map(() => []);
  let t = 0;
  roles.forEach((s, i) => {
    const ev = roleEvents[i];
    for (let k = 1; k <= s.length; k++) ev.push([t + (k - 1) * TYPE, k * cw]);
    let td = t + s.length * TYPE + HOLD;
    for (let k = s.length - 1; k >= 0; k--) { ev.push([td, k * cw]); td += DEL; }
    ev.forEach(([et, w]) => caretEvents.push([et, tx + w]));
    t += slots[i];
  });
  const anim = (events, attr, start) => {
    const pts = [[0, start], ...events.filter(([et]) => et > 0)];
    if (events.length && events[0][0] === 0) pts[0] = [0, events[0][1]];
    const kt = [], vals = [];
    let last = -1;
    for (const [et, v] of pts) {
      const k = r(et / total, 5);
      if (k <= last) { vals[vals.length - 1] = r(v); continue; }
      kt.push(k); vals.push(r(v)); last = k;
    }
    return `<animate attributeName="${attr}" dur="${r(total)}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${kt.join(';')}" values="${vals.join(';')}"/>`;
  };
  const roleClips = roles.map((_, i) =>
    `<clipPath id="role${i}"><rect x="${tx}" y="${ty - 24}" width="0" height="34">${anim(roleEvents[i], 'width', 0)}</rect></clipPath>`).join('');
  const roleTexts = roles.map((s, i) =>
    `<text x="${tx}" y="${ty}" clip-path="url(#role${i})" fill="${T.primary}" font-family="${MONO}" font-size="${fs_}" textLength="${r(s.length * cw)}" lengthAdjust="spacing">${esc(s)}</text>`).join('');

  // sun stripes (mask), drifting down into the horizon
  const bands = Array.from({ length: 6 }, (_, i) =>
    `<rect x="${cx - SR}" y="${r(HZ - 60 + i * 11)}" width="${SR * 2}" height="${r(1 + i * 1.3)}" fill="#000"/>`).join('');

  // grid: verticals converge to the vanishing point; horizontals scroll toward us
  const verts = [];
  for (let k = -18; k <= 18; k++) verts.push(`<line x1="${cx}" y1="${HZ}" x2="${cx + k * 95}" y2="${H + 30}"/>`);
  const yAt = (d) => (d <= 0.12 ? H + 40 : Math.min(H + 40, HZ + ((H - HZ) * 0.95) / d));
  const N = 10, S = 16, GD = 1.4;
  const horiz = [];
  for (let k = 1; k <= N; k++) {
    const vals = [], kts = [];
    for (let j = 0; j <= S; j++) { vals.push(r(yAt(k - j / S))); kts.push(r(j / S, 4)); }
    const a = (attr) => `<animate attributeName="${attr}" dur="${GD}s" repeatCount="indefinite" keyTimes="${kts.join(';')}" values="${vals.join(';')}"/>`;
    horiz.push(`<line x1="0" x2="${W}" y1="${vals[0]}" y2="${vals[0]}">${a('y1')}${a('y2')}</line>`);
  }

  // embers
  const embers = Array.from({ length: 22 }, () => {
    const x = r(cx + (rnd() - 0.5) * 820), rise = r(70 + rnd() * 140), dur = r(3 + rnd() * 4), rad = r(1 + rnd() * 1.8);
    const drift = r((rnd() - 0.5) * 40), begin = r(-rnd() * dur);
    const col = rnd() > 0.5 ? T.cyan : T.accent;
    return `<circle cx="${x}" cy="${HZ}" r="${rad}" fill="${col}" opacity="0">
      <animate attributeName="cy" values="${HZ - 2};${HZ - rise}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>
      <animate attributeName="cx" values="${x};${r(x + drift)}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;1;.8;0" keyTimes="0;.15;.6;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>
    </circle>`;
  }).join('');

  // twinkling star field in the upper sky
  const stars = Array.from({ length: 46 }, () => {
    const x = r(20 + rnd() * (W - 40)), y = r(14 + rnd() * (HZ - 70)), rad = r(0.5 + rnd() * 1.1);
    const dur = r(2 + rnd() * 4), begin = r(-rnd() * dur), lo = r(0.1 + rnd() * 0.25);
    const col = rnd() > 0.75 ? T.cyan : T.cream;
    return `<circle cx="${x}" cy="${y}" r="${rad}" fill="${col}" opacity=".6"><animate attributeName="opacity" values="${lo};1;${lo}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`;
  }).join('');

  const meta = HEADER.footer.map(esc).join(`  <tspan fill="${T.accent}">/</tspan>  `);
  const statusX = W - 40 - HEADER.status.length * 8.8 - 14;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(HEADER.name)}: ${esc(roles.join(', '))}">
  <title>${esc(HEADER.name)}</title>
  <defs>
    ${grainDefs('grain', 0.07)}
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${T.bg}"/>
      <stop offset=".45" stop-color="#140A2E"/>
      <stop offset=".73" stop-color="#3D1170"/>
    </linearGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFE3F8"/>
      <stop offset=".42" stop-color="#FF5FCF"/>
      <stop offset="1" stop-color="#7B2FF7"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${T.violet}" stop-opacity=".6"/>
      <stop offset=".5" stop-color="${T.accent}" stop-opacity=".14"/>
      <stop offset="1" stop-color="${T.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="floorFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".35" stop-color="#fff" stop-opacity=".55"/>
      <stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="floorMask"><rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#floorFade)"/></mask>
    <linearGradient id="footFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${T.bg}" stop-opacity="0"/>
      <stop offset="1" stop-color="${T.bg}" stop-opacity=".92"/>
    </linearGradient>
    <mask id="stripes">
      <rect x="${cx - SR}" y="${HZ - SR}" width="${SR * 2}" height="${SR}" fill="#fff"/>
      <g>${bands}<animateTransform attributeName="transform" type="translate" values="0 0;0 11" dur="1.4s" repeatCount="indefinite"/></g>
    </mask>
    <clipPath id="sky-only"><rect width="${W}" height="${HZ}"/></clipPath>
    <linearGradient id="nameFill" gradientUnits="userSpaceOnUse" x1="${cx - 420}" y1="0" x2="${cx + 420}" y2="0">
      <stop offset="0" stop-color="${T.cream}"/>
      <stop offset=".4" stop-color="${T.cream}"/>
      <stop offset=".46" stop-color="${T.accent}"/>
      <stop offset=".54" stop-color="${T.cyan}"/>
      <stop offset=".6" stop-color="${T.cream}"/>
      <stop offset="1" stop-color="${T.cream}"/>
      <animateTransform attributeName="gradientTransform" type="translate" values="-1000 0;1000 0" dur="6s" repeatCount="indefinite"/>
    </linearGradient>
    <filter id="blur18" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
    <filter id="blur3" x="-5%" y="-200%" width="110%" height="500%"><feGaussianBlur stdDeviation="3"/></filter>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
    ${roleClips}
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="url(#sky)"/>

    ${stars}
    <ellipse cx="${cx}" cy="${HZ + 30}" rx="${W * 0.55}" ry="90" fill="${T.accent}" opacity=".16" filter="url(#blur18)"/>
    <circle cx="${cx}" cy="${HZ}" r="${SR * 2.6}" fill="url(#halo)">
      <animate attributeName="opacity" values=".75;1;.75" dur="4s" repeatCount="indefinite"/>
    </circle>
    <g clip-path="url(#sky-only)">
      <circle cx="${cx}" cy="${HZ}" r="${SR}" fill="url(#sun)" mask="url(#stripes)"/>
    </g>

    <rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="#07041A"/>
    <g mask="url(#floorMask)" stroke="${T.violet}" stroke-width="1.3" fill="none">
      ${verts.join('')}
      ${horiz.join('')}
    </g>
    <line x1="0" y1="${HZ}" x2="${W}" y2="${HZ}" stroke="${T.accent}" stroke-width="5" opacity=".75" filter="url(#blur3)"/>
    <line x1="0" y1="${HZ}" x2="${W}" y2="${HZ}" stroke="#FFC2F0" stroke-width="1.2"/>

    ${embers}

    <rect width="${W}" height="${H}" filter="url(#grain)"/>
    <rect x="0" y="${H - 70}" width="${W}" height="70" fill="url(#footFade)"/>

    <text x="40" y="48" fill="${T.muted}" font-family="${MONO}" font-size="13" letter-spacing="1">~/${esc(username.toLowerCase())}</text>
    <g font-family="${MONO}" font-size="13" letter-spacing="1">
      <circle cx="${statusX}" cy="44" r="4" fill="${T.cyan}"/>
      <circle cx="${statusX}" cy="44" r="4" fill="none" stroke="${T.cyan}" stroke-width="1.5">
        <animate attributeName="r" values="4;12" dur="2.2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values=".9;0" dur="2.2s" repeatCount="indefinite"/>
      </circle>
      <text x="${W - 40}" y="48" text-anchor="end" fill="${T.primary}">${esc(HEADER.status)}</text>
    </g>

    <text x="${cx}" y="124" text-anchor="middle" fill="${T.violet}" opacity=".6" filter="url(#blur18)" font-family="${SANS}" font-size="68" font-weight="800" letter-spacing="-2">${esc(HEADER.name)}</text>
    <text x="${cx}" y="124" text-anchor="middle" fill="url(#nameFill)" font-family="${SANS}" font-size="68" font-weight="800" letter-spacing="-2">${esc(HEADER.name)}</text>

    <text x="${px0}" y="${ty}" fill="${T.accent}" font-family="${MONO}" font-size="${fs_}">›</text>
    ${roleTexts}
    <rect x="${tx}" y="${ty - 19}" width="11" height="24" fill="${T.cyan}">
      ${anim(caretEvents, 'x', tx)}
      <animate attributeName="fill-opacity" values="1;0" dur="1s" calcMode="discrete" repeatCount="indefinite"/>
    </rect>

    <text x="${cx}" y="${H - 22}" text-anchor="middle" fill="${T.cream}" fill-opacity=".8" font-family="${MONO}" font-size="13" letter-spacing="1" xml:space="preserve">${meta}</text>
  </g>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="19.5" fill="none" stroke="${T.line}"/>
</svg>`;
}

// ─── stats card ─────────────────────────────────────────────────────────────
function makeStats(s) {
  const W = 480, H = 240;
  const items = [
    [fmt(s.contributions), 'contribs / yr'],
    [fmt(s.currentStreak), 'current streak', 'd'],
    [fmt(s.longestStreak), 'longest streak', 'd'],
    [fmt(s.repos), 'public repos'],
    [fmt(s.stars), 'stars earned'],
    [fmt(s.followers), 'followers'],
  ];
  const cols = [36, 184, 332];
  const rows = [118, 196];
  const cells = items.map(([v, label, unit], i) => {
    const x = cols[i % 3], y = rows[Math.floor(i / 3)];
    return `<g class="f" style="animation-delay:${0.15 + i * 0.09}s">
      <text x="${x}" y="${y}" fill="${T.cream}" font-family="${SANS}" font-size="32" font-weight="700" letter-spacing="-1">${esc(v)}${unit ? `<tspan fill="${T.soft}" font-size="18" font-weight="600" dx="3">${unit}</tspan>` : ''}</text>
      <text x="${x}" y="${y + 22}" fill="${T.muted}" font-family="${MONO}" font-size="10.5" letter-spacing="1.2">${esc(label.toUpperCase())}</text>
    </g>`;
  }).join('');
  const body = `${cardTitle(36, 46, 'OVERVIEW')}
    <line x1="36" y1="64" x2="${W - 36}" y2="64" stroke="${T.line}"/>
    ${cells}`;
  return card(W, H, body, { title: `GitHub overview for ${username}` });
}

// ─── languages card ─────────────────────────────────────────────────────────
function makeLangs(langs) {
  const W = 480, H = 240;
  const top = langs.slice(0, 5);
  const restPct = langs.slice(5).reduce((a, l) => a + l.pct, 0);
  if (restPct > 0.05) top.push({ lang: 'Other', pct: restPct });
  const bx = 36, bw = W - 72, by = 84, bh = 10;
  let acc = 0;
  const segs = top.map((l, i) => {
    const w = (l.pct / 100) * bw;
    const seg = `<rect x="${r(bx + acc)}" y="${by}" width="${r(Math.max(w - 2, 1))}" height="${bh}" fill="${LANG_COLORS[i % LANG_COLORS.length]}"/>`;
    acc += w;
    return seg;
  }).join('');
  const colX = [36, 260], colEnd = [214, 444];
  const legend = top.map((l, i) => {
    const c = i % 2, row = Math.floor(i / 2);
    const y = 136 + row * 32;
    const pct = l.pct < 1 ? l.pct.toFixed(1) : l.pct.toFixed(1);
    return `<g class="f" style="animation-delay:${0.5 + i * 0.07}s">
      <circle cx="${colX[c] + 4}" cy="${y - 4}" r="4" fill="${LANG_COLORS[i % LANG_COLORS.length]}"/>
      <text x="${colX[c] + 16}" y="${y}" fill="${T.cream}" font-family="${SANS}" font-size="13.5">${esc(l.lang)}</text>
      <text x="${colEnd[c]}" y="${y}" text-anchor="end" fill="${T.muted}" font-family="${MONO}" font-size="12">${pct}%</text>
    </g>`;
  }).join('');
  const defs = `<clipPath id="bar"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="5">
      <animate attributeName="width" from="0" to="${bw}" dur="1.2s" begin="0s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".2 .7 .2 1"/>
    </rect></clipPath>`;
  const body = `${cardTitle(36, 46, 'LANGUAGES', `<text x="${W - 36}" y="46" text-anchor="end" fill="${T.soft}" font-family="${MONO}" font-size="11">by bytes, forks excluded</text>`)}
    <line x1="36" y1="64" x2="${W - 36}" y2="64" stroke="${T.line}"/>
    <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="5" fill="${T.line}"/>
    <g clip-path="url(#bar)">${segs}</g>
    ${legend}`;
  return card(W, H, body, { defs, title: `Top languages for ${username}` });
}

// ─── activity graph ─────────────────────────────────────────────────────────
function smoothPath(pts, maxY = Infinity) {
  let d = `M${r(pts[0][0])},${r(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = Math.min(maxY, p1[1] + (p2[1] - p0[1]) / 6);
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = Math.min(maxY, p2[1] - (p3[1] - p1[1]) / 6);
    d += ` C${r(c1x)},${r(c1y)} ${r(c2x)},${r(c2y)} ${r(p2[0])},${r(p2[1])}`;
  }
  return d;
}

function makeActivity(weeks, total) {
  const W = 984, H = 270;
  const x0 = 36, x1 = W - 36, y0 = 92, y1 = 214;
  const sums = weeks.map((w) => w.days.reduce((a, d) => a + d.count, 0));
  const max = Math.max(1, ...sums);
  const step = (x1 - x0) / Math.max(1, sums.length - 1);
  const pts = sums.map((v, i) => [x0 + i * step, y1 - (v / max) * (y1 - y0)]);
  const line = smoothPath(pts, y1); // clamped so the curve never dips below the baseline
  const area = `${line} L${x1},${y1} L${x0},${y1} Z`;
  const peakI = sums.indexOf(Math.max(...sums));
  const [px, py] = pts[peakI];

  let lastMonth = -1;
  const months = weeks.map((w, i) => {
    const m = new Date(w.days[0].date + 'T00:00:00Z').getUTCMonth();
    if (m === lastMonth) return '';
    lastMonth = m;
    if (i === 0 || i > sums.length - 2) return '';
    const label = new Date(Date.UTC(2000, m, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toLowerCase();
    return `<text x="${r(x0 + i * step)}" y="${y1 + 30}" text-anchor="middle" fill="${T.soft}" font-family="${MONO}" font-size="11">${label}</text>
      <line x1="${r(x0 + i * step)}" y1="${y1}" x2="${r(x0 + i * step)}" y2="${y1 + 5}" stroke="${T.line}"/>`;
  }).join('');

  const grid = [0.5, 1].map((f) => `<line x1="${x0}" y1="${r(y1 - f * (y1 - y0))}" x2="${x1}" y2="${r(y1 - f * (y1 - y0))}" stroke="${T.line}" stroke-dasharray="2 6"/>`).join('');
  const peakLabelAnchor = px > W - 160 ? 'end' : px < 160 ? 'start' : 'middle';

  const defs = `<linearGradient id="stroke" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${T.violet}"/>
      <stop offset=".55" stop-color="${T.accent}"/>
      <stop offset="1" stop-color="${T.cyan}"/>
    </linearGradient>
    <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${T.violet}" stop-opacity=".38"/>
      <stop offset="1" stop-color="${T.violet}" stop-opacity="0"/>
    </linearGradient>`;
  const style = `.draw { stroke-dasharray: 1; animation: draw 2.4s cubic-bezier(.4,0,.2,1) both; }
    @keyframes draw { from { stroke-dashoffset: 1; } }
    .fade { animation: fade 1.6s ease .6s both; }
    @keyframes fade { from { opacity: 0; } }
    .pulse { animation: pulse 2.4s ease-out 2.4s infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes pulse { from { transform: scale(1); opacity: .8; } to { transform: scale(3.2); opacity: 0; } }`;
  const body = `${cardTitle(36, 46, 'CONTRIBUTIONS · LAST 12 MONTHS',
      `<text x="${W - 36}" y="47" text-anchor="end" fill="${T.cream}" font-family="${SANS}" font-size="20" font-weight="700">${fmt(total)}<tspan fill="${T.muted}" font-family="${MONO}" font-size="11" font-weight="400" dx="8" letter-spacing="1.2">TOTAL</tspan></text>`)}
    ${grid}
    <line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" stroke="${T.line}"/>
    <path class="fade" d="${area}" fill="url(#area)"/>
    <path class="draw" pathLength="1" d="${line}" fill="none" stroke="url(#stroke)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    <g class="fade">
      <circle class="pulse" cx="${r(px)}" cy="${r(py)}" r="4" fill="none" stroke="${T.accent}" stroke-width="1.5"/>
      <circle cx="${r(px)}" cy="${r(py)}" r="4.5" fill="${T.accent}" stroke="${T.card}" stroke-width="2"/>
      <text x="${r(px)}" y="${r(py) - 14}" text-anchor="${peakLabelAnchor}" fill="${T.primary}" font-family="${MONO}" font-size="11">peak · ${fmt(sums[peakI])}/wk</text>
    </g>
    ${months}`;
  return card(W, H, body, { defs, style, title: `${fmt(total)} contributions in the last year` });
}

// ─── project cards ──────────────────────────────────────────────────────────
function makeProject(p, i, meta) {
  const W = 984, H = 214;
  const chipCw = 6.9;
  let cx = 36;
  const chips = p.stack.map((s) => {
    const w = s.length * chipCw + 22;
    const g = `<rect x="${r(cx)}" y="158" width="${r(w)}" height="26" rx="13" fill="#1A1233" stroke="#3A2D6B"/>
      <text x="${r(cx + 11)}" y="175.5" fill="${T.primary}" font-family="${MONO}" font-size="11.5" textLength="${r(s.length * chipCw)}" lengthAdjust="spacing">${esc(s)}</text>`;
    cx += w + 8;
    return g;
  }).join('');
  const lines = p.lines.map((l, k) =>
    `<text x="36" y="${114 + k * 22}" fill="${T.cream}" fill-opacity=".82" font-family="${SANS}" font-size="15">${esc(l)}</text>`).join('');
  const metaBits = [];
  if (meta.language) metaBits.push(`<tspan fill="${T.accent}">●</tspan> ${esc(meta.language)}`);
  metaBits.push(`★ ${fmt(meta.stars)}`);
  const metric = p.metric ? `<g class="f" style="animation-delay:.35s">
      <text x="${W - 36}" y="132" text-anchor="end" fill="url(#metric)" font-family="${SANS}" font-size="40" font-weight="700" letter-spacing="-1.5">${esc(p.metric.value)}</text>
      <text x="${W - 36}" y="154" text-anchor="end" fill="${T.muted}" font-family="${MONO}" font-size="10.5" letter-spacing="1.2">${esc(p.metric.label.toUpperCase())}</text>
    </g>` : '';
  const body = `<rect x="0" y="0" width="4" height="${H}" fill="url(#bar)"/>
    <g class="f">
      <text x="36" y="44" fill="${T.accent}" font-family="${MONO}" font-size="12" letter-spacing="1.5">${String(i + 1).padStart(2, '0')}<tspan fill="${T.muted}" dx="10">${esc(p.kicker.toUpperCase())}</tspan></text>
      <text x="${W - 36}" y="44" text-anchor="end" fill="${T.muted}" font-family="${MONO}" font-size="12" xml:space="preserve">${metaBits.join('    ')}    <tspan fill="${T.primary}">→</tspan></text>
      <text x="36" y="82" fill="${T.cream}" font-family="${SANS}" font-size="30" font-weight="700" letter-spacing="-.8">${esc(p.title)}</text>
    </g>
    <g class="f" style="animation-delay:.15s">${lines}</g>
    <g class="f" style="animation-delay:.25s">${chips}</g>
    ${metric}`;
  const defs = `<linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${T.cyan}"/><stop offset=".5" stop-color="${T.accent}"/><stop offset="1" stop-color="${T.violet}"/>
    </linearGradient>
    <linearGradient id="metric" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${T.accent}"/><stop offset="1" stop-color="${T.primary}"/>
    </linearGradient>`;
  return card(W, H, body, { defs, title: `${p.title}: ${p.kicker}` });
}

// ─── data ───────────────────────────────────────────────────────────────────
async function fetchJSON(url) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'readme-svg-generator', Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function graphql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'readme-svg-generator' },
    body: JSON.stringify({ query, variables }),
  });
  const data = await res.json();
  if (data.errors) throw new Error(JSON.stringify(data.errors));
  return data.data;
}

function streaks(days) {
  let longest = 0, run = 0;
  for (const d of days) { run = d.count > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  // today not counting yet shouldn't break the current streak
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let current = 0;
  for (; i >= 0 && days[i].count > 0; i--) current++;
  return { current, longest };
}

async function liveData() {
  const user = await fetchJSON(`https://api.github.com/users/${username}`);
  const repos = [];
  for (let page = 1; ; page++) {
    const batch = await fetchJSON(`https://api.github.com/users/${username}/repos?per_page=100&type=owner&page=${page}`);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  const stars = repos.reduce((a, rp) => a + (rp.stargazers_count || 0), 0);
  const sizes = {};
  for (const rp of repos.filter((x) => !x.fork)) {
    try {
      const langs = await fetchJSON(rp.languages_url);
      for (const [k, v] of Object.entries(langs)) {
        const key = k === 'Jupyter Notebook' ? 'Python' : k;
        sizes[key] = (sizes[key] || 0) + v;
      }
    } catch { /* skip */ }
  }
  const totalBytes = Object.values(sizes).reduce((a, b) => a + b, 0) || 1;
  const langs = Object.entries(sizes).map(([lang, b]) => ({ lang, pct: (b / totalBytes) * 100 })).sort((a, b) => b.pct - a.pct);

  const q = `query($login:String!){ user(login:$login){ contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } }`;
  const cal = (await graphql(q, { login: username })).user.contributionsCollection.contributionCalendar;
  const weeks = cal.weeks.map((w) => ({ days: w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })) }));

  const byName = Object.fromEntries(repos.map((rp) => [rp.name.toLowerCase(), rp]));
  const projectMeta = PROJECTS.map((p) => {
    const rp = byName[p.repo.toLowerCase()];
    return { language: rp?.language || null, stars: rp?.stargazers_count || 0 };
  });

  return {
    stats: { followers: user.followers, repos: user.public_repos, stars, contributions: cal.totalContributions, ...rename(streaks(weeks.flatMap((w) => w.days))) },
    langs, weeks, total: cal.totalContributions, projectMeta,
  };
}

const rename = ({ current, longest }) => ({ currentStreak: current, longestStreak: longest });

function mockData() {
  const weeks = [];
  const start = new Date(Date.UTC(2025, 11, 21));
  let total = 0;
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start.getTime() + (w * 7 + d) * 864e5).toISOString().slice(0, 10);
      const count = Math.max(0, Math.round(3 + 4 * Math.sin(w / 5) + Math.random() * 5 - 2));
      total += count; days.push({ date, count });
    }
    weeks.push({ days });
  }
  return {
    stats: { followers: 10, repos: 95, stars: 2, contributions: total, ...rename(streaks(weeks.flatMap((w) => w.days))) },
    langs: [['Python', 41.2], ['JavaScript', 22.5], ['Java', 12.1], ['TypeScript', 8.4], ['HTML', 6.2], ['CSS', 4.3], ['C', 3.1], ['Shell', 2.2]].map(([lang, pct]) => ({ lang, pct })),
    weeks, total, projectMeta: [{ language: 'Python', stars: 1 }, { language: 'Python', stars: 0 }, { language: 'JavaScript', stars: 1 }],
  };
}

// ─── main ───────────────────────────────────────────────────────────────────
async function main() {
  if (!MOCK && !token) { console.error('GITHUB_TOKEN is required (or pass --mock)'); process.exit(1); }
  fs.mkdirSync(distDir, { recursive: true });
  const write = (name, svg) => { fs.writeFileSync(path.join(distDir, name), svg, 'utf8'); console.log('wrote', name); };

  const data = MOCK ? mockData() : await liveData();
  write('header.svg', makeHeader());
  write('github-stats.svg', makeStats(data.stats));
  write('github-top-langs.svg', makeLangs(data.langs));
  write('github-activity.svg', makeActivity(data.weeks, data.total));
  PROJECTS.forEach((p, i) => write(`project-${p.repo.toLowerCase()}.svg`, makeProject(p, i, data.projectMeta[i])));
}

main().catch((err) => { console.error(err); process.exit(1); });
