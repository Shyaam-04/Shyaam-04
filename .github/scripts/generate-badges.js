// Generates every visual on the profile README as self-contained SVGs.
// Palette is sampled from the profile picture: espresso background,
// fawn/taupe fur, pixel-black shades, and a single ember accent.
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
  bg: '#14100E',
  card: '#1A1411',
  line: '#2E241F',
  cream: '#EDE4D8',
  fawn: '#C8B49C',
  taupe: '#8C7B6B',
  muted: '#968677',
  ember: '#B4553E',
  shade: '#0A0706',
};
const LANG_COLORS = ['#E6D3B8', '#C8B49C', '#A38B74', '#7E6A5A', '#B4553E', '#5A4A40'];
const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace`;

// ─── content ────────────────────────────────────────────────────────────────
const HEADER = {
  name: 'M. Shyaam Karodiya',
  roles: ['genai backend engineer', 'full-stack developer', 'rag & retrieval systems'],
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
    <feColorMatrix values="0 0 0 0 0.93  0 0 0 0 0.86  0 0 0 0 0.78  ${alpha * 3} 0 0 0 ${-alpha}"/>
  </filter>`;
}

function card(w, h, body, { defs = '', style = '', title = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <defs>
    ${grainDefs()}
    <clipPath id="frame"><rect width="${w}" height="${h}" rx="16"/></clipPath>
    ${defs}
  </defs>
  <style>
    .f { animation: rise .8s cubic-bezier(.2,.7,.2,1) both; }
    @keyframes rise { from { opacity: 0; transform: translateY(8px); } }
    ${style}
  </style>
  <g clip-path="url(#frame)">
    <rect width="${w}" height="${h}" fill="${T.card}"/>
    <rect width="${w}" height="${h}" filter="url(#grain)"/>
    ${body}
  </g>
  <rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="15.5" fill="none" stroke="${T.line}"/>
</svg>`;
}

function cardTitle(x, y, label, right = '') {
  return `<circle cx="${x + 4}" cy="${y - 4}" r="3.5" fill="${T.ember}"/>
    <text x="${x + 16}" y="${y}" fill="${T.muted}" font-family="${MONO}" font-size="12" letter-spacing="1.5">${esc(label)}</text>
    ${right}`;
}

// ─── header ─────────────────────────────────────────────────────────────────
function shadesPixels() {
  // 24 x 4 pixel-art sunglasses, a nod to the avatar
  const px = [];
  for (let c = 0; c < 24; c++) px.push([c, 0, 'k']);
  const lens = [
    [1, 10, 13, 22],
    [1, 10, 13, 22],
    [2, 9, 14, 21],
  ];
  lens.forEach(([a, b, c2, d], i) => {
    for (let c = a; c <= b; c++) px.push([c, i + 1, 'k']);
    for (let c = c2; c <= d; c++) px.push([c, i + 1, 'k']);
  });
  const shine = [[2, 1], [3, 1], [3, 2], [4, 2], [14, 1], [15, 1], [15, 2], [16, 2]];
  return px.map(([c, row, k]) =>
    shine.some(([sc, sr]) => sc === c && sr === row) ? [c, row, 'w'] : [c, row, k]);
}

function makeHeader() {
  const W = 1200, H = 400, cx = W / 2;
  const u = 9;
  const gw = 24 * u;
  const gx = cx - gw / 2, gy = 96;
  const pixels = shadesPixels();
  const glassRects = pixels.map(([c, row, k]) =>
    `<rect x="${gx + c * u}" y="${gy + row * u}" width="${u}" height="${u}" fill="${k === 'w' ? T.cream : T.shade}"/>`).join('');
  const lensClip = pixels.filter(([, row]) => row > 0)
    .map(([c, row]) => `<rect x="${gx + c * u}" y="${gy + row * u}" width="${u}" height="${u}"/>`).join('');

  // typing timeline
  const fs_ = 22, cw = 13.2;
  const roles = HEADER.roles;
  const maxLen = Math.max(...roles.map((s) => s.length));
  const lineW = (maxLen + 2) * cw;
  const px0 = cx - lineW / 2;
  const tx = px0 + 2 * cw;
  const ty = 290;
  const TYPE = 0.075, DEL = 0.03, HOLD = 2.2, GAP = 0.35;
  const slots = roles.map((s) => s.length * TYPE + HOLD + s.length * DEL + GAP);
  const total = slots.reduce((a, b) => a + b, 0);

  const caretEvents = []; // [t, x]
  const roleEvents = roles.map(() => []);
  let t = 0;
  roles.forEach((s, i) => {
    const ev = roleEvents[i];
    for (let k = 1; k <= s.length; k++) { ev.push([t + (k - 1) * TYPE, k * cw]); }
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
    `<text x="${tx}" y="${ty}" clip-path="url(#role${i})" fill="${T.fawn}" font-family="${MONO}" font-size="${fs_}" textLength="${r(s.length * cw)}" lengthAdjust="spacing">${esc(s)}</text>`).join('');

  // footer meta row
  const meta = HEADER.footer.map(esc).join(`  <tspan fill="${T.ember}">/</tspan>  `);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(HEADER.name)}: ${esc(roles.join(', '))}">
  <title>${esc(HEADER.name)}</title>
  <defs>
    ${grainDefs('grain', 0.11)}
    <radialGradient id="glow" cx="50%" cy="38%" r="65%">
      <stop offset="0" stop-color="#3A221B"/>
      <stop offset=".55" stop-color="#1D1512"/>
      <stop offset="1" stop-color="${T.bg}"/>
    </radialGradient>
    <linearGradient id="glint" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${T.cream}" stop-opacity="0"/>
      <stop offset=".5" stop-color="${T.cream}" stop-opacity=".35"/>
      <stop offset="1" stop-color="${T.cream}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
    <clipPath id="lens">${lensClip}</clipPath>
    ${roleClips}
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <rect width="${W}" height="${H}" filter="url(#grain)"/>

    <text x="40" y="48" fill="${T.muted}" font-family="${MONO}" font-size="13" letter-spacing="1">~/${esc(username.toLowerCase())}</text>
    <g font-family="${MONO}" font-size="13" letter-spacing="1">
      <circle cx="${W - 40 - HEADER.status.length * 8.8 - 14}" cy="44" r="4" fill="${T.ember}"/>
      <circle cx="${W - 40 - HEADER.status.length * 8.8 - 14}" cy="44" r="4" fill="none" stroke="${T.ember}" stroke-width="1.5">
        <animate attributeName="r" values="4;12" dur="2.2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values=".9;0" dur="2.2s" repeatCount="indefinite"/>
      </circle>
      <text x="${W - 40}" y="48" text-anchor="end" fill="${T.fawn}">${esc(HEADER.status)}</text>
    </g>

    <g>
      <animateTransform attributeName="transform" type="translate" dur="1.1s" begin="0s" fill="freeze"
        values="0 -240; 0 0; 0 -10; 0 0" keyTimes="0; .62; .8; 1" calcMode="spline"
        keySplines=".55 0 .9 .45; .2 .6 .4 1; .55 0 .9 .45"/>
      ${glassRects}
      <g clip-path="url(#lens)">
        <rect x="${gx - 80}" y="${gy}" width="60" height="${4 * u}" fill="url(#glint)" transform="skewX(-20)">
          <animate attributeName="x" values="${gx - 80};${gx - 80};${gx + gw + 60}" keyTimes="0;.7;1" dur="4.5s" begin="1.4s" repeatCount="indefinite"/>
        </rect>
      </g>
    </g>

    <text x="${cx}" y="226" text-anchor="middle" fill="${T.cream}" font-family="${SANS}" font-size="70" font-weight="700" letter-spacing="-2">${esc(HEADER.name)}</text>

    <text x="${px0}" y="${ty}" fill="${T.ember}" font-family="${MONO}" font-size="${fs_}">›</text>
    ${roleTexts}
    <rect x="${tx}" y="${ty - 19}" width="11" height="24" fill="${T.fawn}" opacity=".9">
      ${anim(caretEvents, 'x', tx)}
      <animate attributeName="fill-opacity" values="1;0" dur="1s" calcMode="discrete" repeatCount="indefinite"/>
    </rect>

    <line x1="40" y1="338" x2="${W - 40}" y2="338" stroke="${T.line}"/>
    <text x="${cx}" y="368" text-anchor="middle" fill="${T.muted}" font-family="${MONO}" font-size="13" letter-spacing="1" xml:space="preserve">${meta}</text>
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
      <text x="${x}" y="${y}" fill="${T.cream}" font-family="${SANS}" font-size="32" font-weight="700" letter-spacing="-1">${esc(v)}${unit ? `<tspan fill="${T.taupe}" font-size="18" font-weight="600" dx="3">${unit}</tspan>` : ''}</text>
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
  const body = `${cardTitle(36, 46, 'LANGUAGES', `<text x="${W - 36}" y="46" text-anchor="end" fill="${T.taupe}" font-family="${MONO}" font-size="11">by bytes, forks excluded</text>`)}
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
    return `<text x="${r(x0 + i * step)}" y="${y1 + 30}" text-anchor="middle" fill="${T.taupe}" font-family="${MONO}" font-size="11">${label}</text>
      <line x1="${r(x0 + i * step)}" y1="${y1}" x2="${r(x0 + i * step)}" y2="${y1 + 5}" stroke="${T.line}"/>`;
  }).join('');

  const grid = [0.5, 1].map((f) => `<line x1="${x0}" y1="${r(y1 - f * (y1 - y0))}" x2="${x1}" y2="${r(y1 - f * (y1 - y0))}" stroke="${T.line}" stroke-dasharray="2 6"/>`).join('');
  const peakLabelAnchor = px > W - 160 ? 'end' : px < 160 ? 'start' : 'middle';

  const defs = `<linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${T.fawn}" stop-opacity=".32"/>
      <stop offset="1" stop-color="${T.fawn}" stop-opacity="0"/>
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
    <path class="draw" pathLength="1" d="${line}" fill="none" stroke="${T.fawn}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <g class="fade">
      <circle class="pulse" cx="${r(px)}" cy="${r(py)}" r="4" fill="none" stroke="${T.ember}" stroke-width="1.5"/>
      <circle cx="${r(px)}" cy="${r(py)}" r="4.5" fill="${T.ember}" stroke="${T.card}" stroke-width="2"/>
      <text x="${r(px)}" y="${r(py) - 14}" text-anchor="${peakLabelAnchor}" fill="${T.fawn}" font-family="${MONO}" font-size="11">peak · ${fmt(sums[peakI])}/wk</text>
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
    const g = `<rect x="${r(cx)}" y="158" width="${r(w)}" height="26" rx="13" fill="#231B17" stroke="#3A2E27"/>
      <text x="${r(cx + 11)}" y="175.5" fill="${T.fawn}" font-family="${MONO}" font-size="11.5" textLength="${r(s.length * chipCw)}" lengthAdjust="spacing">${esc(s)}</text>`;
    cx += w + 8;
    return g;
  }).join('');
  const lines = p.lines.map((l, k) =>
    `<text x="36" y="${114 + k * 22}" fill="${T.cream}" fill-opacity=".82" font-family="${SANS}" font-size="15">${esc(l)}</text>`).join('');
  const metaBits = [];
  if (meta.language) metaBits.push(`<tspan fill="${T.ember}">●</tspan> ${esc(meta.language)}`);
  metaBits.push(`★ ${fmt(meta.stars)}`);
  const metric = p.metric ? `<g class="f" style="animation-delay:.35s">
      <text x="${W - 36}" y="132" text-anchor="end" fill="${T.fawn}" font-family="${SANS}" font-size="40" font-weight="700" letter-spacing="-1.5">${esc(p.metric.value)}</text>
      <text x="${W - 36}" y="154" text-anchor="end" fill="${T.muted}" font-family="${MONO}" font-size="10.5" letter-spacing="1.2">${esc(p.metric.label.toUpperCase())}</text>
    </g>` : '';
  const body = `<rect x="0" y="0" width="3" height="${H}" fill="${T.ember}"/>
    <g class="f">
      <text x="36" y="44" fill="${T.ember}" font-family="${MONO}" font-size="12" letter-spacing="1.5">${String(i + 1).padStart(2, '0')}<tspan fill="${T.muted}" dx="10">${esc(p.kicker.toUpperCase())}</tspan></text>
      <text x="${W - 36}" y="44" text-anchor="end" fill="${T.muted}" font-family="${MONO}" font-size="12" xml:space="preserve">${metaBits.join('    ')}    <tspan fill="${T.fawn}">→</tspan></text>
      <text x="36" y="82" fill="${T.cream}" font-family="${SANS}" font-size="30" font-weight="700" letter-spacing="-.8">${esc(p.title)}</text>
    </g>
    <g class="f" style="animation-delay:.15s">${lines}</g>
    <g class="f" style="animation-delay:.25s">${chips}</g>
    ${metric}`;
  return card(W, H, body, { title: `${p.title}: ${p.kicker}` });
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
