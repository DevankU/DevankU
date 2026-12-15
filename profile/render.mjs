import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const YEARS_DIR = path.join(__dirname, 'years');
const PREVIEW_PATH = path.join(__dirname, 'preview.html');
const README_PATH = path.join(ROOT, 'README.md');

const FONT_REG_PATH = path.join(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = path.join(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'
);

// 5x7 bitmap pixel font for uppercase A-Z, 0-9, space, hyphen, dot
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00', '00', '00', '00', '00', '11', '11'],
};

const FALLBACK_ICONS = {
  linkedin: {
    hex: '0A66C2',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
};

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function shortHash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(7, '0').slice(0, 7);
}

function seededRandom(seed) {
  let x = seed >>> 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function hexLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function getIconData(slug, mode, theme) {
  const key = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1).toLowerCase();
  const si = simpleIcons[key];
  const icon = si ? { hex: si.hex, path: si.path } : FALLBACK_ICONS[slug.toLowerCase()];
  if (!icon) {
    return {
      color: theme.text,
      path: 'M4 4h16v16H4V4zm3 4v8h10V8H7zm2 2h6v4H9v-4z',
    };
  }
  const lum = hexLuminance(icon.hex);
  let color = `#${icon.hex}`;
  if (mode === 'dark' && lum < 45) color = theme.text;
  if (mode === 'light' && lum > 225) color = theme.text;
  return { color, path: icon.path };
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function makeSampleYearCalendar(year) {
  const weeks = [];
  const rand = seededRandom(42026 + year * 97);
  const startDate = new Date(`${year}-01-01T00:00:00Z`);
  const endDate = new Date(`${year}-12-31T00:00:00Z`);
  const totalDays = Math.round((endDate - startDate) / 86400000) + 1;

  const flat = [];
  const streakLen = 10 + (year % 7) * 2;
  const streakStartIdx = 140 + (year % 5) * 20;

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(startDate.getTime() + i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const r = rand();
    let count = 0;
    if (i >= streakStartIdx && i < streakStartIdx + streakLen) count = 4 + Math.floor(r * 7);
    else if (i >= totalDays - 5) count = 2 + Math.floor(r * 4);
    else if (r > 0.72) count = 5 + Math.floor(r * 6);
    else if (r > 0.52) count = 2 + Math.floor(r * 3);
    else if (r > 0.38) count = 1;
    const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4;
    flat.push({ date: iso, count, level });
  }

  for (let i = 0; i < flat.length; i += 7) {
    weeks.push(flat.slice(i, i + 7));
  }

  return {
    year,
    totalContributions: flat.reduce((s, d) => s + d.count, 0),
    weeks,
    currentStreak: {
      days: 5,
      start: flat[flat.length - 5].date,
      end: flat[flat.length - 1].date,
    },
    longestStreak: {
      days: streakLen,
      start: flat[streakStartIdx].date,
      end: flat[streakStartIdx + streakLen - 1].date,
    },
  };
}

function getSampleData() {
  const currentYear = new Date().getUTCFullYear();
  const createdYear = 2023;
  const years = {};
  for (let y = currentYear; y >= createdYear; y--) {
    years[String(y)] = makeSampleYearCalendar(y);
  }

  return {
    isSample: true,
    createdYear,
    currentYear,
    followers: 12,
    stats: {
      commits: 412,
      prs: 28,
      issues: 14,
      stars: 19,
      repos: 28,
    },
    calendar: years[String(currentYear)],
    years,
    languages: [
      { name: 'Python', percent: 44 },
      { name: 'TypeScript', percent: 26 },
      { name: 'JavaScript', percent: 12 },
      { name: 'Kotlin', percent: 9 },
      { name: 'C++', percent: 5 },
      { name: 'Other', percent: 4 },
    ],
  };
}

async function loadData() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const data = JSON.parse(raw);
    return { ...data, isSample: false };
  } catch {
    return getSampleData();
  }
}

function buildNameBitmap(text) {
  const upper = text.toUpperCase();
  const rows = Array.from({ length: 7 }, () => []);
  for (let i = 0; i < upper.length; i++) {
    const glyph = PIXEL_FONT_5X7[upper[i]] || PIXEL_FONT_5X7[' '];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        rows[r].push(glyph[r][c] === '1' ? 1 : 0);
      }
      if (i < upper.length - 1) rows[r].push(0);
    }
  }
  return rows;
}

async function buildFontCss(fontBuffers, text) {
  const uniqueChars = Array.from(new Set((text + ' ').split(''))).join('');
  const [regSub, boldSub] = await Promise.all([
    subsetFont(fontBuffers.regular, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(fontBuffers.bold, uniqueChars, { targetFormat: 'woff2' }),
  ]);
  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${regSub.toString('base64')}) format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${boldSub.toString('base64')}) format('woff2');
    }
  `;
}

async function wrapSvg({ width, height, fontBuffers, textUsed, extraCss, body, title }) {
  const fontCss = await buildFontCss(fontBuffers, textUsed);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <style>
    ${fontCss}
    svg {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      shape-rendering: geometricPrecision;
    }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
  </style>
  ${body}
</svg>
`;
}

function cardFrame(width, height, theme) {
  return `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="1.5"/>`;
}

function cardHeader(title, subtitle, width, theme, isSample = false) {
  const sampleBadge = isSample
    ? `<g transform="translate(${width - 118}, 22)">
        <rect x="0" y="0" width="90" height="22" rx="6" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1"/>
        <text x="45" y="14.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="${theme.secondary}">Sample data</text>
      </g>`
    : '';
  return `
    <rect x="28" y="27" width="10" height="10" rx="2.5" fill="#E1141A"/>
    <text x="48" y="37" font-size="16" font-weight="700" fill="${theme.text}">${escapeXml(title)}</text>
    <text x="${48 + title.length * 10 + 16}" y="37" font-size="13.5" font-weight="400" fill="${theme.secondary}">${escapeXml(subtitle)}</text>
    ${sampleBadge}
  `;
}

// 1. HEADER CARD (1280 x 384) — full-width name grid only
async function renderHeaderCard({ config, mode, theme, fontBuffers }) {
  const width = 1280;
  const height = 384;

  const bitmap = buildNameBitmap(config.shortName);
  const cols = bitmap[0].length + 8; // 4-col pad each side
  const rows = 9; // 1-row pad top/bottom
  const areaX = 48;
  const areaW = width - areaX * 2;
  const pitch = Math.floor(areaW / cols);
  const sqSize = Math.max(12, pitch - 4.5);
  const gridW = cols * pitch;
  const startX = areaX + Math.floor((areaW - gridW) / 2);
  const startY = 34;
  const rand = seededRandom(9911);
  const nameFill = mode === 'dark' ? '#FF3B41' : '#E1141A';

  let nameRects = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const inBitmap = r >= 1 && r <= 7 && c >= 4 && c < cols - 4 && bitmap[r - 1][c - 4] === 1;
      const x = startX + c * pitch;
      const y = startY + r * pitch;
      const colDelay = (c * 0.032).toFixed(2);
      if (inBitmap) {
        nameRects += `<rect class="nm-bg" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="4" fill="${theme.squares[0]}"/>`;
        nameRects += `<rect class="nm-on" style="animation-delay:${colDelay}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="4" fill="${nameFill}"/>`;
      } else {
        const randShade = rand() > 0.72 ? theme.squares[1] : theme.squares[0];
        nameRects += `<rect class="nm-rnd" style="animation-delay:${(rand() * 0.8).toFixed(2)}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="4" fill="${randShade}"/>`;
      }
    }
  }

  const textStartX = startX;
  const textUsed = `${config.role}${config.location}${config.shortName}`;

  const extraCss = `
    .nm-rnd { animation: rndGrid 12s ease-in-out infinite; }
    .nm-on { animation: letterBuild 12s ease-out infinite; }
    .hdr-meta { animation: metaReveal 12s ease-out infinite; }
    @keyframes rndGrid {
      0%, 10% { opacity: 0.9; }
      22%, 86% { opacity: 0.45; }
      93%, 100% { opacity: 0.9; }
    }
    @keyframes letterBuild {
      0%, 4% { opacity: 0; filter: brightness(1); }
      10% { opacity: 1; filter: brightness(1.35); }
      18% { opacity: 1; filter: brightness(1); }
      40% { filter: brightness(1.35); }
      52%, 86% { opacity: 1; filter: brightness(1); }
      93%, 100% { opacity: 0; }
    }
    @keyframes metaReveal {
      0%, 14% { opacity: 0; transform: translateY(6px); }
      22%, 86% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <g>${nameRects}</g>
    <g class="hdr-meta">
      <text x="${textStartX}" y="318" font-size="23" font-weight="700" fill="${theme.text}">${escapeXml(config.role)}</text>
      <rect x="${textStartX}" y="340" width="10" height="10" rx="2.5" fill="#E1141A"/>
      <text x="${textStartX + 18}" y="350" font-size="16" font-weight="400" fill="${theme.secondary}">${escapeXml(config.location)}</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: `${config.fullName} — ${config.role}`,
  });
}

// 2. ABOUT CARD
async function renderAboutCard({ config, mode, theme, fontBuffers }) {
  const width = 1280;
  const rows = config.about.slice(0, 6);
  const rowStep = 40;
  const topY = 74;
  const height = topY + rows.length * rowStep + 22;
  const branchX = 52;
  const lineLen = (rows.length - 1) * rowStep;
  const accentText = mode === 'dark' ? '#FF5A5E' : '#E1141A';

  let textUsed = 'about git log --graph (HEAD -> main) ';
  let rowsSvg = '';

  rows.forEach((item, idx) => {
    const y = topY + idx * rowStep;
    const hash = shortHash(item.message);
    const delay = (0.18 * idx).toFixed(2);
    const isHead = idx === 0;
    const headTag = isHead ? '(HEAD -> main) ' : '';
    const msgX = isHead ? 268 : 138;
    textUsed += `${hash}${headTag}${item.message}${item.date}`;

    rowsSvg += `
      <g class="log-row" style="animation-delay:${delay}s">
        <circle cx="${branchX}" cy="${y - 4}" r="5.5" fill="#E1141A" stroke="${theme.cardBg}" stroke-width="2"/>
        <text x="72" y="${y}" font-size="14" font-weight="400" fill="${theme.secondary}">${hash}</text>
        ${
          isHead
            ? `<text x="138" y="${y}" font-size="14" font-weight="700" fill="${accentText}">(HEAD -&gt; main)</text>`
            : ''
        }
        <text x="${msgX}" y="${y}" font-size="14.5" font-weight="400" fill="${theme.text}">${escapeXml(item.message)}</text>
        <text x="${width - 36}" y="${y}" text-anchor="end" font-size="13.5" font-weight="400" fill="${theme.secondary}">${escapeXml(item.date)}</text>
      </g>
    `;
  });

  const extraCss = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawBranch 12s ease-out infinite;
    }
    .log-row { animation: rowReveal 12s ease-out infinite; }
    @keyframes drawBranch {
      0% { stroke-dashoffset: ${lineLen}; opacity: 0; }
      3% { opacity: 1; }
      18%, 86% { stroke-dashoffset: 0; opacity: 1; }
      93%, 100% { stroke-dashoffset: ${lineLen}; opacity: 0; }
    }
    @keyframes rowReveal {
      0% { opacity: 0; transform: translateX(-8px); }
      6% { opacity: 1; transform: translateX(0); }
      86% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; transform: translateX(-4px); }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    ${cardHeader('about', 'git log --graph', width, theme)}
    <line class="branch-line" x1="${branchX}" y1="${topY - 4}" x2="${branchX}" y2="${topY - 4 + lineLen}" stroke="#E1141A" stroke-width="2.5" stroke-linecap="round"/>
    ${rowsSvg}
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: `About ${config.fullName}`,
  });
}

// 3. STACK CARD
async function renderStackCard({ config, mode, theme, fontBuffers }) {
  const width = 1280;
  const items = config.stack.slice(0, 16);
  const cols = 8;
  const numRows = Math.ceil(items.length / cols);
  const tileW = 136;
  const tileH = 104;
  const gap = 16;
  const x0 = 40;
  const y0 = 64;
  const height = y0 + numRows * tileH + (numRows - 1) * gap + 28;

  let textUsed = `stack ls ~/stack | wc -l ${items.length} `;
  let tilesSvg = '';

  items.forEach((item, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = x0 + c * (tileW + gap);
    const y = y0 + r * (tileH + gap);
    const cx = x + tileW / 2;
    const cy = y + tileH / 2;
    const delay = (idx * 0.08).toFixed(2);
    const icon = getIconData(item.icon, mode, theme);
    textUsed += item.name;

    tilesSvg += `
      <g class="stack-tile" style="transform-origin:${cx}px ${cy}px; animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1.2"/>
        <g transform="translate(${x + 50}, ${y + 20}) scale(1.5)">
          <path d="${icon.path}" fill="${icon.color}"/>
        </g>
        <text x="${cx}" y="${y + 82}" text-anchor="middle" font-size="13" font-weight="400" fill="${theme.text}">${escapeXml(item.name)}</text>
      </g>
    `;
  });

  const extraCss = `
    .stack-tile { animation: tileFlip 12s ease-out infinite; }
    @keyframes tileFlip {
      0% { opacity: 0; transform: scaleY(0.1) scaleX(0.92); }
      6% { opacity: 1; transform: scaleY(1) scaleX(1); }
      86% { opacity: 1; transform: scaleY(1) scaleX(1); }
      93%, 100% { opacity: 0; transform: scaleY(0.1); }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    ${cardHeader('stack', `ls ~/stack | wc -l ${items.length}`, width, theme)}
    ${tilesSvg}
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: `${config.fullName} Tech Stack`,
  });
}

// 4. STATS CARD (630 x 340)
async function renderStatsCard({ data, theme, fontBuffers }) {
  const width = 630;
  const height = 340;
  const metrics = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos },
  ];

  const maxBlocks = 11;
  const baseY = 266;
  const blockW = 46;
  const blockH = 12;
  const blockGap = 4;
  const colPositions = [78, 186, 294, 402, 510];
  let textUsed = 'stats gh api graphql Sample data ';
  let towersSvg = '';

  metrics.forEach((m, i) => {
    const cx = colPositions[i];
    const blocks = Math.min(maxBlocks, Math.max(1, Math.round(Math.log10(m.value + 1) * 3.8)));
    const valStr = String(m.value);
    textUsed += m.label + valStr;

    let towerBlocks = '';
    for (let b = 0; b < blocks; b++) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, 1 + Math.floor((b / Math.max(1, blocks - 1)) * 3.9));
      const delay = (i * 0.14 + b * 0.06).toFixed(2);
      towerBlocks += `<rect class="stat-blk" style="animation-delay:${delay}s" x="${cx - blockW / 2}" y="${by}" width="${blockW}" height="${blockH}" rx="3" fill="${theme.squares[shadeIdx]}"/>`;
    }

    const topY = baseY - blocks * (blockH + blockGap) - 10;
    const valDelay = (i * 0.14 + blocks * 0.06).toFixed(2);

    towersSvg += `
      ${towerBlocks}
      <text class="stat-val" style="animation-delay:${valDelay}s" x="${cx}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${theme.text}">${valStr}</text>
      <text x="${cx}" y="${baseY + 26}" text-anchor="middle" font-size="13" font-weight="400" fill="${theme.secondary}">${m.label}</text>
    `;
  });

  const extraCss = `
    .stat-blk { animation: dropBlock 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    .stat-val { animation: fadeVal 12s ease-out infinite; }
    @keyframes dropBlock {
      0% { opacity: 0; transform: translateY(-22px); }
      5% { opacity: 1; transform: translateY(0); }
      86% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(6px); }
    }
    @keyframes fadeVal {
      0%, 2% { opacity: 0; transform: translateY(-6px); }
      7%, 86% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    ${cardHeader('stats', 'gh api graphql', width, theme, data.isSample)}
    <line x1="36" y1="${baseY + 4}" x2="${width - 36}" y2="${baseY + 4}" stroke="${theme.border}" stroke-width="1"/>
    ${towersSvg}
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: 'GitHub Stats',
  });
}

// 5. LANGUAGES CARD (630 x 340)
async function renderLanguagesCard({ data, mode, theme, fontBuffers }) {
  const width = 630;
  const height = 340;
  const topLangs = data.languages.slice(0, 5);
  const restPct = Math.max(0, 100 - topLangs.reduce((s, l) => s + Math.round(l.percent), 0));
  const items = topLangs.map((l) => ({ name: l.name, pct: Math.round(l.percent) }));
  if (restPct > 0 && items.length < 6) {
    items.push({ name: 'Other', pct: restPct });
  }

  let sum = items.reduce((s, i) => s + i.pct, 0) || 100;
  const counts = items.map((i) => Math.round((i.pct / sum) * 100));
  let diff = 100 - counts.reduce((s, c) => s + c, 0);
  if (counts.length > 0) counts[0] += diff;

  const palette =
    mode === 'dark'
      ? ['#FF5A5E', '#E1141A', '#A81219', '#F08A80', '#701016', '#5E4B49']
      : ['#E1141A', '#9A0B10', '#F08A80', '#C43E3A', '#6E060A', '#9E8581'];

  const cellColors = [];
  items.forEach((item, idx) => {
    for (let k = 0; k < counts[idx]; k++) {
      cellColors.push(palette[idx % palette.length]);
    }
  });
  while (cellColors.length < 100) cellColors.push(theme.squares[0]);

  const gridX0 = 38;
  const gridY0 = 76;
  const pitch = 22.5;
  const sqSize = 18.5;
  let squaresSvg = '';
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      const idx = r * 10 + c;
      const x = (gridX0 + c * pitch).toFixed(1);
      const y = (gridY0 + r * pitch).toFixed(1);
      const delay = (idx * 0.022).toFixed(2);
      squaresSvg += `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.5" fill="${theme.squares[0]}"/>`;
      squaresSvg += `<rect class="lang-sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.5" fill="${cellColors[idx]}"/>`;
    }
  }

  let textUsed = 'languages linguist --10x10 Sample data ';
  let legendSvg = '';
  items.forEach((item, idx) => {
    const ly = 96 + idx * 36;
    const pctLabel = `${counts[idx]}%`;
    textUsed += item.name + pctLabel;
    const delay = (0.2 + idx * 0.12).toFixed(2);
    legendSvg += `
      <g class="lang-leg" style="animation-delay:${delay}s">
        <rect x="296" y="${ly - 12}" width="14" height="14" rx="3.5" fill="${palette[idx % palette.length]}"/>
        <text x="322" y="${ly}" font-size="14.5" font-weight="400" fill="${theme.text}">${escapeXml(item.name)}</text>
        <text x="${width - 36}" y="${ly}" text-anchor="end" font-size="14.5" font-weight="700" fill="${theme.secondary}">${pctLabel}</text>
      </g>
    `;
  });

  const extraCss = `
    .lang-sq { animation: langFill 12s ease-out infinite; }
    .lang-leg { animation: legFade 12s ease-out infinite; }
    @keyframes langFill {
      0% { opacity: 0; transform: scale(0.4); }
      4% { opacity: 1; transform: scale(1); }
      86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; }
    }
    @keyframes legFade {
      0% { opacity: 0; transform: translateX(6px); }
      6%, 86% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    ${cardHeader('languages', 'linguist --10x10', width, theme, data.isSample)}
    ${squaresSvg}
    ${legendSvg}
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: 'Languages Breakdown',
  });
}

// 6. STREAK CARD (1280 x 330) — works for both rolling 1y and any specific year
async function renderStreakCard({ cal, yearLabel, isSample, mode, theme, fontBuffers }) {
  const width = 1280;
  const height = 330;
  const weeks = cal.weeks.slice(-53);
  const longestStart = cal.longestStreak.start;
  const longestEnd = cal.longestStreak.end;

  const gx0 = 38;
  const gy0 = 70;
  const pitch = weeks.length > 52 ? 15.5 : 15.8;
  const sqSize = 12.6;
  const streakHighlight = mode === 'dark' ? '#FF5A5E' : '#E1141A';

  let gridSvg = '';
  let streakIdx = 0;
  weeks.forEach((week, wIdx) => {
    week.forEach((day, dIdx) => {
      const x = (gx0 + wIdx * pitch).toFixed(1);
      const y = (gy0 + dIdx * pitch).toFixed(1);
      const baseFill = theme.squares[day.level] || theme.squares[0];
      const baseDelay = (wIdx * 0.025).toFixed(2);
      const inLongest =
        longestStart && longestEnd && day.date >= longestStart && day.date <= longestEnd && day.count > 0;

      gridSvg += `<rect class="cal-sq" style="animation-delay:${baseDelay}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${baseFill}"/>`;
      if (inLongest) {
        const sDelay = (1.5 + streakIdx * 0.07).toFixed(2);
        streakIdx += 1;
        gridSvg += `<rect class="streak-sq" style="animation-delay:${sDelay}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${streakHighlight}" stroke="${theme.text}" stroke-width="0.9"/>`;
      }
    });
  });

  const panelX = 886;
  const panelW = 356;
  const cards = [
    {
      title: `Total Contributions (${yearLabel})`,
      value: `${cal.totalContributions}`,
      sub: yearLabel === '1y' ? 'Last 365 days' : `Jan - Dec ${yearLabel}`,
    },
    {
      title:
        yearLabel === '1y' || yearLabel === String(new Date().getUTCFullYear())
          ? 'Current Streak'
          : 'Year-End Streak',
      value: `${cal.currentStreak.days} days`,
      sub: cal.currentStreak.start ? `${cal.currentStreak.start} -> ${cal.currentStreak.end}` : 'No active streak',
    },
    {
      title: 'Longest Streak',
      value: `${cal.longestStreak.days} days`,
      sub: cal.longestStreak.start ? `${cal.longestStreak.start} -> ${cal.longestStreak.end}` : '-',
    },
  ];

  const subtitle = yearLabel === '1y' ? 'contributions --1y' : `contributions --year ${yearLabel}`;
  let textUsed = `streak ${subtitle} Sample data Less More `;
  let panelsSvg = '';
  cards.forEach((c, i) => {
    const py = 68 + i * 78;
    const delay = (0.3 + i * 0.25).toFixed(2);
    textUsed += c.title + c.value + c.sub;
    panelsSvg += `
      <g class="st-box" style="animation-delay:${delay}s">
        <rect x="${panelX}" y="${py}" width="${panelW}" height="68" rx="10" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1.2"/>
        <text x="${panelX + 16}" y="${py + 25}" font-size="12.5" font-weight="400" fill="${theme.secondary}">${escapeXml(c.title)}</text>
        <text x="${panelX + 16}" y="${py + 50}" font-size="18" font-weight="700" fill="${theme.text}">${escapeXml(c.value)}</text>
        <text x="${panelX + panelW - 16}" y="${py + 48}" text-anchor="end" font-size="11.5" font-weight="400" fill="${theme.secondary}">${escapeXml(c.sub)}</text>
      </g>
    `;
  });

  const footerNote = longestStart
    ? `Longest streak in ${yearLabel}: ${cal.longestStreak.days} days (${longestStart} to ${longestEnd})`
    : `Contribution activity in ${yearLabel}`;
  textUsed += footerNote;

  const extraCss = `
    .cal-sq { animation: calIn 12s ease-out infinite; }
    .streak-sq { animation: streakPop 12s ease-out infinite; }
    .st-box { animation: boxIn 12s ease-out infinite; }
    @keyframes calIn {
      0% { opacity: 0; transform: scale(0.5); }
      5% { opacity: 1; transform: scale(1); }
      86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; }
    }
    @keyframes streakPop {
      0%, 8% { opacity: 0; transform: scale(0.6); }
      14% { opacity: 1; transform: scale(1.18); }
      18%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; }
    }
    @keyframes boxIn {
      0% { opacity: 0; transform: translateX(10px); }
      7%, 86% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    ${cardHeader('streak', subtitle, width, theme, isSample)}
    ${gridSvg}
    <text x="38" y="216" font-size="12.5" font-weight="400" fill="${theme.secondary}">${escapeXml(footerNote)}</text>
    <g transform="translate(38, 240)">
      <text x="0" y="14" font-size="11.5" font-weight="400" fill="${theme.secondary}">Less</text>
      ${theme.squares
        .map((col, i) => `<rect x="${40 + i * 18}" y="3" width="13" height="13" rx="2.5" fill="${col}"/>`)
        .join('')}
      <text x="136" y="14" font-size="11.5" font-weight="400" fill="${theme.secondary}">More</text>
    </g>
    ${panelsSvg}
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: `Contribution Streak (${yearLabel})`,
  });
}

// 6b. YEAR BUTTON SVG (124 x 44) — GitHub-style year switcher pill
async function renderYearButtonCard({ year, active, mode, theme, fontBuffers }) {
  const width = 124;
  const height = 44;
  const fill = active ? (mode === 'dark' ? '#E1141A' : '#E1141A') : theme.tileBg;
  const stroke = active ? (mode === 'dark' ? '#FF5A5E' : '#9A0B10') : theme.border;
  const textColor = active ? '#FBF3EC' : theme.secondary;
  const dotColor = active ? '#FBF3EC' : theme.squares[2];
  const label = String(year);

  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
    <rect x="20" y="17" width="10" height="10" rx="2.5" fill="${dotColor}"/>
    <text x="72" y="27.5" text-anchor="middle" font-size="15.5" font-weight="700" fill="${textColor}">${label}</text>
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed: label,
    extraCss: '',
    body,
    title: `Switch contributions to ${label}`,
  });
}

// 7a. PROJECTS HEADING CARD (1280 x 72)
async function renderProjectsHeadingCard({ theme, fontBuffers }) {
  const width = 1280;
  const height = 72;
  const textUsed = 'projects ls ~/projects | head -4';
  const squares = Array.from({ length: 12 }, (_, i) => {
    const fill = theme.squares[i % 5];
    const delay = (i * 0.06).toFixed(2);
    return `<rect class="ph-sq" style="animation-delay:${delay}s" x="${width - 230 + i * 16}" y="28" width="12" height="12" rx="2.5" fill="${fill}"/>`;
  }).join('');

  const extraCss = `
    .ph-sq { animation: phPop 12s ease-out infinite; }
    @keyframes phPop {
      0% { opacity: 0; transform: scale(0.4); }
      5%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    ${cardHeader('projects', 'ls ~/projects | head -4', width, theme)}
    ${squares}
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: 'Featured Projects',
  });
}

// 7b. PROJECT CARD (630 x 210)
async function renderProjectCard({ project, index, mode, theme, fontBuffers }) {
  const width = 630;
  const height = 210;
  const lines = wrapText(project.description, 56).slice(0, 3);
  const accent = mode === 'dark' ? '#FF5A5E' : '#E1141A';

  let textUsed = `${project.name}${project.description}${project.language}${project.tags.join('')}`;
  const linesSvg = lines
    .map(
      (line, i) =>
        `<text x="28" y="${84 + i * 22}" font-size="13.5" font-weight="400" fill="${theme.secondary}">${escapeXml(line)}</text>`
    )
    .join('');

  let tagX = 132;
  const tagsSvg = (project.tags || [])
    .slice(0, 3)
    .map((tag, i) => {
      const tw = tag.length * 8.2 + 22;
      const delay = (0.15 * index + 0.1 * i).toFixed(2);
      const out = `
        <g class="pj-tag" style="animation-delay:${delay}s">
          <rect x="${tagX}" y="156" width="${tw}" height="26" rx="6" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1"/>
          <text x="${tagX + tw / 2}" y="173" text-anchor="middle" font-size="11.5" font-weight="400" fill="${theme.text}">${escapeXml(tag)}</text>
        </g>
      `;
      tagX += tw + 10;
      return out;
    })
    .join('');

  const barSquares = Array.from({ length: 5 }, (_, i) => {
    const delay = (0.12 * index + 0.06 * i).toFixed(2);
    return `<rect class="pj-sq" style="animation-delay:${delay}s" x="${width - 108 + i * 15}" y="27" width="11" height="11" rx="2.5" fill="${theme.squares[i]}"/>`;
  }).join('');

  const extraCss = `
    .pj-body { animation: pjFade 12s ease-out infinite; animation-delay: ${(index * 0.14).toFixed(2)}s; }
    .pj-tag, .pj-sq { animation: pjTag 12s ease-out infinite; }
    @keyframes pjFade {
      0% { opacity: 0; transform: translateY(6px); }
      7%, 86% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; }
    }
    @keyframes pjTag {
      0% { opacity: 0; transform: scale(0.75); }
      6%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <g class="pj-body">
      <rect x="28" y="28" width="10" height="10" rx="2.5" fill="${accent}"/>
      <text x="48" y="38" font-size="17" font-weight="700" fill="${theme.text}">${escapeXml(project.name)}</text>
      ${linesSvg}
      <circle cx="34" cy="169" r="5" fill="${accent}"/>
      <text x="48" y="173" font-size="13" font-weight="700" fill="${theme.text}">${escapeXml(project.language)}</text>
    </g>
    ${barSquares}
    ${tagsSvg}
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: project.name,
  });
}

// 8. LINK BUTTON CARD (300 x 88)
async function renderLinkCard({ link, index, mode, theme, fontBuffers }) {
  const width = 300;
  const height = 88;
  const icon = getIconData(link.icon, mode, theme);
  const textUsed = `${link.label}${link.handle}`;
  const delay = (index * 0.12).toFixed(2);

  const extraCss = `
    .lnk-inner {
      animation: lnkIn 12s ease-out infinite;
      animation-delay: ${delay}s;
    }
    @keyframes lnkIn {
      0% { opacity: 0; transform: translateY(6px); }
      6%, 86% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <g class="lnk-inner">
      <rect x="16" y="18" width="52" height="52" rx="10" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1"/>
      <g transform="translate(28, 30) scale(1.16)">
        <path d="${icon.path}" fill="${icon.color}"/>
      </g>
      <text x="82" y="40" font-size="15" font-weight="700" fill="${theme.text}">${escapeXml(link.label)}</text>
      <text x="82" y="61" font-size="11.5" font-weight="400" fill="${theme.secondary}">${escapeXml(link.handle)}</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: `${link.label} — ${link.handle}`,
  });
}

// 9. FOOTER CARD (1280 x 112)
async function renderFooterCard({ mode, theme, fontBuffers }) {
  const width = 1280;
  const height = 112;
  const cmdText = '$ git push origin main';
  const doneText = 'Everything up-to-date';
  const textUsed = `${cmdText}${doneText}`;
  const barCount = 36;
  const bx0 = 36;
  const pitch = 19;
  const accent = mode === 'dark' ? '#FF5A5E' : '#E1141A';

  let barSvg = '';
  for (let i = 0; i < barCount; i++) {
    const x = bx0 + i * pitch;
    const shade = theme.squares[1 + Math.min(3, Math.floor((i / barCount) * 4))];
    const delay = (0.04 * i).toFixed(2);
    barSvg += `<rect x="${x}" y="66" width="14" height="14" rx="3" fill="${theme.squares[0]}"/>`;
    barSvg += `<rect class="ft-sq" style="animation-delay:${delay}s" x="${x}" y="66" width="14" height="14" rx="3" fill="${shade}"/>`;
  }

  const extraCss = `
    .ft-sq { animation: ftFill 12s ease-out infinite; }
    .ft-done { animation: ftDone 12s ease-out infinite; }
    @keyframes ftFill {
      0% { opacity: 0; transform: scale(0.5); }
      4%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; }
    }
    @keyframes ftDone {
      0%, 12% { opacity: 0; transform: translateX(-6px); }
      18%, 86% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <rect x="36" y="31" width="10" height="10" rx="2.5" fill="${accent}"/>
    <text x="56" y="41" font-size="15" font-weight="700" fill="${theme.text}">${escapeXml(cmdText)}</text>
    ${barSvg}
    <text class="ft-done" x="${bx0 + barCount * pitch + 18}" y="78" font-size="14.5" font-weight="700" fill="${accent}">${escapeXml(doneText)}</text>
  `;

  return wrapSvg({
    width,
    height,
    fontBuffers,
    textUsed,
    extraCss,
    body,
    title: 'git push origin main — Everything up-to-date',
  });
}

function validateSvg(svg, filename) {
  if (!svg.startsWith('<svg ') || !svg.trim().endsWith('</svg>')) {
    throw new Error(`Invalid SVG envelope in ${filename}`);
  }
  const openTags = (svg.match(/<svg\b/g) || []).length;
  const closeTags = (svg.match(/<\/svg>/g) || []).length;
  if (openTags !== 1 || closeTags !== 1) {
    throw new Error(`Mismatched <svg> tags in ${filename}`);
  }
}

function pictureTag({ prefix, baseName, alt, width }) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${prefix}${baseName}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="${prefix}${baseName}-light.svg" />
  <img alt="${escapeXml(alt)}" src="${prefix}${baseName}-light.svg" width="${width}" />
</picture>`;
}

function generateProfileMarkdown({ config, years, activeYear, isRoot }) {
  const prefix = isRoot ? 'profile/cards/' : '../cards/';
  const latestYear = years[0];

  const yearButtons = years
    .map((y) => {
      const state = y === activeYear ? 'active' : 'inactive';
      const pic = pictureTag({
        prefix,
        baseName: `year-${y}-${state}`,
        alt: `Year ${y}`,
        width: '124',
      });
      const href =
        y === latestYear
          ? `https://github.com/${config.username}`
          : isRoot
            ? `profile/years/${y}.md`
            : `${y}.md`;
      return `<a href="${escapeXml(href)}">\n${pic}\n</a>`;
    })
    .join('\n');

  const linkTags = config.links
    .slice(0, 4)
    .map((l, i) => {
      const pic = pictureTag({
        prefix,
        baseName: `link-${i + 1}`,
        alt: `${l.label}: ${l.handle}`,
        width: '23%',
      });
      return `<a href="${escapeXml(l.url)}">\n${pic}\n</a>`;
    })
    .join('\n');

  const projectTags = config.projects
    .slice(0, 4)
    .map((p, i) =>
      pictureTag({
        prefix,
        baseName: `project-${i + 1}`,
        alt: `${p.name} — ${p.description}`,
        width: '49%',
      })
    )
    .join('\n');

  return `<p align="center">
${pictureTag({ prefix, baseName: 'header', alt: `${config.fullName} — ${config.role}`, width: '100%' })}
</p>

<p align="center">
${pictureTag({ prefix, baseName: 'about', alt: `About ${config.fullName}`, width: '100%' })}
</p>

<p align="center">
${pictureTag({ prefix, baseName: 'stack', alt: 'Tech Stack', width: '100%' })}
</p>

<p align="center">
${pictureTag({ prefix, baseName: 'stats', alt: 'GitHub Stats', width: '49%' })}
${pictureTag({ prefix, baseName: 'languages', alt: 'Most Used Languages', width: '49%' })}
</p>

<p align="center">
${pictureTag({ prefix, baseName: `streak-${activeYear}`, alt: `GitHub Contribution Streak (${activeYear})`, width: '100%' })}
</p>

<p align="center">
${yearButtons}
</p>

<p align="center">
${pictureTag({ prefix, baseName: 'projects-heading', alt: 'Featured Projects', width: '100%' })}
</p>

<p align="center">
${projectTags}
</p>

<p align="center">
${linkTags}
</p>

<p align="center">
${pictureTag({ prefix, baseName: 'footer', alt: 'git push origin main — Everything up-to-date', width: '100%' })}
</p>
`;
}

function generatePreviewHtml(config, years) {
  const latestYear = years[0];
  const renderSection = (mode) => {
    const bg = mode === 'dark' ? '#0d1117' : '#ffffff';
    const fg = mode === 'dark' ? '#e6edf3' : '#1f2328';
    const border = mode === 'dark' ? '#30363d' : '#d0d7de';
    const img = (name, w, extra = '') =>
      `<img ${extra} src="cards/${name}-${mode}.svg" style="width:${w};display:inline-block;vertical-align:top;margin-bottom:8px;" alt="${name}" />`;

    const yearBtns = years
      .map(
        (y) =>
          `<button type="button" data-mode="${mode}" data-year="${y}" onclick="selectYear('${mode}', '${y}')" style="background:none;border:none;padding:0;cursor:pointer;">
            <img id="yr-btn-${mode}-${y}" src="cards/year-${y}-${y === latestYear ? 'active' : 'inactive'}-${mode}.svg" style="width:112px;display:block;" alt="${y}" />
          </button>`
      )
      .join('\n');

    const projects = config.projects
      .slice(0, 4)
      .map((_, i) => img(`project-${i + 1}`, '49.3%'))
      .join('\n');

    const links = config.links
      .slice(0, 4)
      .map((l, i) => `<a href="${escapeXml(l.url)}" style="text-decoration:none;">${img(`link-${i + 1}`, '24%')}</a>`)
      .join('\n');

    return `
      <section style="background:${bg};color:${fg};border:1px solid ${border};border-radius:12px;padding:24px;max-width:896px;margin:24px auto;">
        <div style="font:600 13px/1.4 system-ui,sans-serif;margin-bottom:14px;opacity:0.75;text-transform:uppercase;letter-spacing:0.06em;">GitHub ${mode} mode preview (896px README width)</div>
        ${img('header', '100%')}
        ${img('about', '100%')}
        ${img('stack', '100%')}
        <div style="display:flex;justify-content:space-between;gap:1.4%;">${img('stats', '49.3%')}${img('languages', '49.3%')}</div>
        ${img(`streak-${latestYear}`, '100%', `id="streak-img-${mode}"`)}
        <div style="display:flex;justify-content:center;gap:10px;margin:2px 0 12px;">${yearBtns}</div>
        ${img('projects-heading', '100%')}
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:1.4%;">${projects}</div>
        <div style="display:flex;justify-content:space-between;gap:1.3%;">${links}</div>
        ${img('footer', '100%')}
      </section>
    `;
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeXml(config.fullName)} — Profile Cards Preview</title>
  <style>
    body { margin: 0; padding: 24px; background: #161b22; font-family: system-ui, sans-serif; }
  </style>
  <script>
    const YEARS = ${JSON.stringify(years)};
    function selectYear(mode, year) {
      document.getElementById('streak-img-' + mode).src = 'cards/streak-' + year + '-' + mode + '.svg';
      for (const y of YEARS) {
        const btnImg = document.getElementById('yr-btn-' + mode + '-' + y);
        if (btnImg) {
          btnImg.src = 'cards/year-' + y + '-' + (y === year ? 'active' : 'inactive') + '-' + mode + '.svg';
        }
      }
    }
  </script>
</head>
<body>
  ${renderSection('dark')}
  ${renderSection('light')}
</body>
</html>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const data = await loadData();
  const fontBuffers = {
    regular: await fs.readFile(FONT_REG_PATH),
    bold: await fs.readFile(FONT_BOLD_PATH),
  };

  await fs.mkdir(CARDS_DIR, { recursive: true });
  await fs.mkdir(YEARS_DIR, { recursive: true });

  const years = Object.keys(data.years || {}).sort((a, b) => Number(b) - Number(a));
  const latestYear = years[0] || String(new Date().getUTCFullYear());

  const outputs = [];
  for (const mode of ['light', 'dark']) {
    const theme = config.theme[mode];

    outputs.push([`header-${mode}.svg`, await renderHeaderCard({ config, mode, theme, fontBuffers })]);
    outputs.push([`about-${mode}.svg`, await renderAboutCard({ config, mode, theme, fontBuffers })]);
    outputs.push([`stack-${mode}.svg`, await renderStackCard({ config, mode, theme, fontBuffers })]);
    outputs.push([`stats-${mode}.svg`, await renderStatsCard({ data, mode, theme, fontBuffers })]);
    outputs.push([`languages-${mode}.svg`, await renderLanguagesCard({ data, mode, theme, fontBuffers })]);
    outputs.push([
      `streak-${mode}.svg`,
      await renderStreakCard({
        cal: data.calendar,
        yearLabel: '1y',
        isSample: data.isSample,
        mode,
        theme,
        fontBuffers,
      }),
    ]);

    for (const y of years) {
      outputs.push([
        `streak-${y}-${mode}.svg`,
        await renderStreakCard({
          cal: data.years[y],
          yearLabel: y,
          isSample: data.isSample,
          mode,
          theme,
          fontBuffers,
        }),
      ]);
      outputs.push([
        `year-${y}-active-${mode}.svg`,
        await renderYearButtonCard({ year: y, active: true, mode, theme, fontBuffers }),
      ]);
      outputs.push([
        `year-${y}-inactive-${mode}.svg`,
        await renderYearButtonCard({ year: y, active: false, mode, theme, fontBuffers }),
      ]);
    }

    outputs.push([`projects-heading-${mode}.svg`, await renderProjectsHeadingCard({ theme, fontBuffers })]);

    for (let i = 0; i < Math.min(4, config.projects.length); i++) {
      outputs.push([
        `project-${i + 1}-${mode}.svg`,
        await renderProjectCard({ project: config.projects[i], index: i, mode, theme, fontBuffers }),
      ]);
    }

    for (let i = 0; i < Math.min(4, config.links.length); i++) {
      outputs.push([
        `link-${i + 1}-${mode}.svg`,
        await renderLinkCard({ link: config.links[i], index: i, mode, theme, fontBuffers }),
      ]);
    }

    outputs.push([`footer-${mode}.svg`, await renderFooterCard({ mode, theme, fontBuffers })]);
  }

  for (const [filename, svg] of outputs) {
    validateSvg(svg, filename);
    await fs.writeFile(path.join(CARDS_DIR, filename), svg, 'utf8');
  }

  await fs.writeFile(
    README_PATH,
    generateProfileMarkdown({ config, years, activeYear: latestYear, isRoot: true }),
    'utf8'
  );

  for (const y of years) {
    await fs.writeFile(
      path.join(YEARS_DIR, `${y}.md`),
      generateProfileMarkdown({ config, years, activeYear: y, isRoot: false }),
      'utf8'
    );
  }

  await fs.writeFile(PREVIEW_PATH, generatePreviewHtml(config, years), 'utf8');

  console.log(
    `Rendered ${outputs.length} SVG cards (${years.join(', ')}) into profile/cards/ (${data.isSample ? 'sample data' : 'live GitHub data'}).`
  );
  console.log(`Updated README.md, profile/years/{${years.join(',')}}.md, and profile/preview.html`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
