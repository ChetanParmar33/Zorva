// Poster artwork drawn in code: every design is an SVG built from a style, a palette and its words.
// Seeded by the design's id, so a design always draws the same.

export const PALETTES = {
  night: ['#0E0B1F', '#7B5CFF', '#C04BF2', '#F5E9FF', '#FFFFFF'],
  ember: ['#1A0F0A', '#FF6B3D', '#FFB547', '#FFE7C2', '#FFF6EA'],
  sand: ['#F1E6D6', '#D9773B', '#2F4858', '#E9B872', '#2A1E17'],
  sea: ['#0B2233', '#2EC4B6', '#9FE3DC', '#F4F1DE', '#F4F1DE'],
  rose: ['#2B0F1E', '#FF5D8F', '#FFB3C6', '#FFE5EC', '#FFF0F4'],
  mint: ['#E8F3EC', '#1B998B', '#2D3047', '#F8C630', '#1F2433'],
  mono: ['#111111', '#F2F2F2', '#8A8A8A', '#FFFFFF', '#FFFFFF'],
  paper: ['#F4F0E8', '#E4572E', '#2E86AB', '#F3B61F', '#1D1D1F'],
  lilac: ['#ECE7FF', '#5B4BF5', '#1A1433', '#FF8A5B', '#1A1433'],
  saffron: ['#3B0D0C', '#FF9933', '#FFD166', '#FFF3D6', '#FFF3D6'],
  forest: ['#0F2419', '#5FAD56', '#F2C14E', '#F7F3E3', '#F7F3E3'],
  dusk: ['#231942', '#E0B1CB', '#9F86C0', '#FFE6A7', '#FFFFFF'],
  turf: ['#0E2A1B', '#2E7D4B', '#F2C14E', '#F3F1E4', '#F3F1E4'],
  chalk: ['#1F3B30', '#F2C14E', '#FF7A5C', '#E8F0EA', '#E8F0EA'],
  pitlane: ['#141418', '#E5312B', '#F2F2F2', '#F5C518', '#FFFFFF'],
  blueprint: ['#16437E', '#E8F0FA', '#8CB8E8', '#FFFFFF', '#FFFFFF'],
  neon: ['#0D0A1E', '#00E0A4', '#FF3D7F', '#7C5CFF', '#F3F0FF'],
  sky: ['#16233F', '#FF9F6B', '#4F8EDC', '#FFD8B5', '#FFFFFF'],
  sakura: ['#2A1B3D', '#FF8FB1', '#F7C6D9', '#FFE9F0', '#FFF5F8'],
};

/* ---------- seeded random, so a design always draws the same ---------- */

function seedFrom(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}
function rng(str) {
  let a = seedFrom(str);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/* ---------- poster artwork ---------- */

const f1 = (n) => Math.round(n * 10) / 10;
export const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150;
};

function caption(W, H, fill, title, no) {
  const s = Math.min(W, 300) / 300;
  return `<text x="${f1(18 * s)}" y="${f1(H - 16 * s)}" font-size="${f1(8.5 * s)}" letter-spacing="${f1(2.2 * s)}" font-weight="600" fill="${fill}" opacity=".78">${esc(title.toUpperCase())}</text>` +
    `<text x="${f1(W - 18 * s)}" y="${f1(H - 16 * s)}" font-size="${f1(8.5 * s)}" letter-spacing="${f1(1.6 * s)}" fill="${fill}" opacity=".5" text-anchor="end">No. ${String(no).padStart(3, '0')}</text>`;
}

function arc(cx, cy, r, a0, a1) {
  const rad = (a) => (a * Math.PI) / 180;
  const x0 = cx + r * Math.cos(rad(a0)), y0 = cy + r * Math.sin(rad(a0));
  const x1 = cx + r * Math.cos(rad(a1)), y1 = cy + r * Math.sin(rad(a1));
  return `M${f1(x0)},${f1(y0)} A${f1(r)},${f1(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f1(x1)},${f1(y1)}`;
}

/* stacked words that fill the width, like a type poster */
function wordStack(W, H, words, colorFor, styleFor, top, bottom) {
  const pad = Math.min(W, 300) * 0.07, avail = W - 2 * pad, cap = (W > H ? H : Math.min(W, 300)) * 0.42, gap = Math.min(W, 300) * 0.014;
  let fs = words.map((w) => avail / (w.length * 0.64));
  const capped = fs.map((f) => f > cap);
  fs = fs.map((f) => Math.min(f, cap));
  const room = H - top - bottom;
  const need = fs.reduce((t, f) => t + f * 0.8, 0) + gap * (words.length - 1);
  const k = Math.min(1, room / need);
  fs = fs.map((f) => f * k);
  let y = top + (room - (need * k + gap * (words.length - 1) * (1 - k))) / 2;
  let out = '';
  words.forEach((w, i) => {
    y += fs[i] * 0.8;
    const fit = capped[i] ? '' : ` textLength="${f1(w.length * fs[i] * 0.64)}" lengthAdjust="spacingAndGlyphs"`;
    out += `<text x="${f1(pad)}" y="${f1(y)}" font-size="${f1(fs[i])}" font-weight="800"${fit} ${styleFor(i)} fill="${colorFor(i)}">${esc(w)}</text>`;
    y += gap;
  });
  return out;
}

/* one centred line of big type that always fits the width */
function headline(W, H, y, text, fill, k = 0.11) {
  const fs = Math.min(Math.min(W, 300) * k, (Math.min(W, 520) * 0.86) / (text.length * 0.6));
  return `<text x="${f1(W / 2)}" y="${f1(y)}" text-anchor="middle" font-size="${f1(fs)}" font-weight="800" letter-spacing="${f1(fs * 0.03)}" fill="${fill}">${esc(text)}</text>`;
}

const pts = (list) => list.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');
function polygonAt(cx, cy, rad, n, rot) {
  return pts(Array.from({ length: n }, (_, k) => {
    const t = ((rot + (k * 360) / n) * Math.PI) / 180;
    return [cx + rad * Math.cos(t), cy + rad * Math.sin(t)];
  }));
}

/* a scoreboard panel: rows of label and value, and a bar along the bottom */
function board(W, H, s, rows, bar, barFill) {
  const x0 = W / 2 - Math.min(W * 0.4, 130 * s * 1.6), w = W - 2 * x0, y0 = H * 0.1, rh = 44 * s, h = rows.length * rh + 66 * s;
  let out = `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(6 * s)}" fill="#121016"/>` +
    `<rect x="${f1(x0 + 6 * s)}" y="${f1(y0 + 6 * s)}" width="${f1(w - 12 * s)}" height="${f1(h - 12 * s)}" rx="${f1(3 * s)}" fill="none" stroke="#ffffff" stroke-opacity=".12"/>`;
  rows.forEach(([label, value], i) => {
    const y = y0 + 20 * s + i * rh;
    out += `<text x="${f1(x0 + 20 * s)}" y="${f1(y + 26 * s)}" font-size="${f1(12 * s)}" font-weight="600" letter-spacing="${f1(2.4 * s)}" fill="#bdb6c9">${esc(label)}</text>` +
      `<text x="${f1(x0 + w - 20 * s)}" y="${f1(y + 30 * s)}" text-anchor="end" font-size="${f1(30 * s)}" font-weight="800" letter-spacing="${f1(1.5 * s)}" fill="#FFD23F">${esc(value)}</text>` +
      (i ? `<rect x="${f1(x0 + 20 * s)}" y="${f1(y - 2 * s)}" width="${f1(w - 40 * s)}" height=".8" fill="#ffffff" opacity=".1"/>` : '');
  });
  const by = y0 + h - 40 * s;
  return out + `<rect x="${f1(x0 + 14 * s)}" y="${f1(by)}" width="${f1(w - 28 * s)}" height="${f1(26 * s)}" rx="${f1(3 * s)}" fill="${barFill}"/>` +
    `<text x="${f1(W / 2)}" y="${f1(by + 18 * s)}" text-anchor="middle" font-size="${f1(13 * s)}" font-weight="800" letter-spacing="${f1(2.6 * s)}" fill="${isLight(barFill) ? '#121016' : '#ffffff'}">${esc(bar)}</text>`;
}

/* cars and bikes, drawn 100 units long with the ground at 0 and the front on the right; no make, no badge */
const CARS = {
  coupe: {
    body: 'M3,-6 L2,-12 C2,-14 4,-15.5 8,-15.5 C18,-17 28,-24 42,-27 C48,-28 54,-27 58,-24 L64,-19 C76,-17.5 88,-15.5 95,-13 C98,-12 99.5,-10 99,-7 L98,-5.5 L4,-5.5 Z',
    glass: 'M19,-17.6 C27,-22 35,-25 43,-25.6 C48,-26 52,-25.2 55.5,-23 L60.5,-19 Z', pillar: 'M44,-25.6 L42,-18.6',
    wheels: [[20, 7.2], [80, 7.2]], lamp: [95.5, -12, 1.8, 0.9], tail: [2, -13.5, 2.4, 2],
    extra: (t) => `<path d="M9,-11 C40,-12.5 70,-13 93,-11.5" fill="none" stroke="${t}" stroke-width=".5" opacity=".5"/><path d="M58.5,-20.6 l3.2,-.6 l.6,1.7 l-3.2,.4 Z" fill="#121214"/>`,
  },
  classic: {
    body: 'M4,-6 C2,-7 2,-12 5,-14 C12,-15.5 20,-16 26,-16.5 C30,-25 38,-29 50,-29 C60,-29 66,-26 70,-18 C80,-17.5 90,-16.5 95,-14.5 C98,-13 98.5,-9 97,-6.5 L4,-6 Z',
    glass: 'M30,-17.2 C33,-24 40,-27 50,-27 C58,-27 63,-24.5 66,-18 Z', pillar: 'M49,-27 L49,-17.4',
    wheels: [[21, 7], [79, 7]], lamp: [96.3, -12.2, 1.6, 1.6], tail: [2.6, -12.8, 1.6, 2.2], whitewall: true,
    extra: () => '<rect x=".6" y="-9.8" width="4.6" height="2.6" rx="1.2" fill="#D9D6CF"/><rect x="95" y="-9.8" width="4.6" height="2.6" rx="1.2" fill="#D9D6CF"/><path d="M7,-11.5 L94,-11.5" stroke="#D9D6CF" stroke-width=".6"/>',
  },
  offroad: {
    body: 'M3.2,-10 L3.2,-33 C3.2,-34.5 4,-35 5.6,-35 L65.6,-35 L70.4,-24 L76.8,-23 C78,-23 78.8,-22 78.8,-20.5 L78.8,-10 Z',
    glass: 'M8,-32 h15 v8 h-15 Z M26.4,-32 h16.8 v8 h-16.8 Z M46.4,-32 h17.6 l3.7,7.6 h-21.3 Z', pillar: '',
    wheels: [[18, 10], [64, 10]], lamp: [78, -20, 1.3, 1.6], tail: [3.4, -27, 1.4, 4], len: 79,
    extra: (t) => '<circle cx="2.4" cy="-21" r="6.6" fill="#121214"/><circle cx="2.4" cy="-21" r="3.4" fill="' + t + '"/>' +
      '<rect x="11" y="-38" width="46" height="1.3" fill="#121214"/><rect x="14" y="-37" width="1.2" height="2.2" fill="#121214"/><rect x="53" y="-37" width="1.2" height="2.2" fill="#121214"/>' +
      '<path d="M71.6,-23.4 L71.6,-33 L69.2,-35.5" fill="none" stroke="#121214" stroke-width="1.4"/><rect x="77.2" y="-13.4" width="3.6" height="3.6" rx=".6" fill="#121214"/>' +
      [18, 64].map((x) => `<path d="M${x - 12.4},-10 A12.4,12.4 0 0 1 ${x + 12.4},-10" fill="none" stroke="#121214" stroke-width="2.4"/>`).join(''),
  },
};
function car(type, cx, g, k, body, trim, line = false) {
  const c = CARS[type], tf = `transform="translate(${f1(cx - ((c.len || 100) * k) / 2)} ${f1(g)}) scale(${(k).toFixed(3)})"`;
  if (line) {
    return `<g ${tf} fill="none" stroke="${trim}" stroke-width="${f1(1.4 / k)}" stroke-linejoin="round"><path d="${c.body}"/><path d="${c.glass}"/>${c.pillar ? `<path d="${c.pillar}"/>` : ''}` +
      c.wheels.map(([x, rr]) => `<circle cx="${x}" cy="${-rr}" r="${rr}"/><circle cx="${x}" cy="${-rr}" r="${f1(rr * 0.55)}"/>`).join('') + '</g>';
  }
  const [lx, ly, lw, lh] = c.lamp, [tx, ty, tw, th] = c.tail;
  return `<g ${tf}><ellipse cx="${(c.len || 100) / 2}" cy=".6" rx="${(c.len || 100) * 0.48}" ry="1.8" fill="#000" opacity=".35"/>` +
    `<path d="${c.body}" fill="${body}"/><path d="${c.glass}" fill="#141420" opacity=".82"/>${c.pillar ? `<path d="${c.pillar}" stroke="${body}" stroke-width="1.6"/>` : ''}` +
    `<ellipse cx="${lx}" cy="${ly}" rx="${lw}" ry="${lh}" fill="#FFF4D6"/><rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx=".6" fill="#E5312B"/>` + c.extra(trim) +
    c.wheels.map(([x, rr]) => `<circle cx="${x}" cy="${-rr}" r="${f1(rr * 1.13)}" fill="#000" opacity=".35"/><circle cx="${x}" cy="${-rr}" r="${rr}" fill="#121214"/>` +
      (c.whitewall ? `<circle cx="${x}" cy="${-rr}" r="${f1(rr * 0.76)}" fill="none" stroke="#EDEBE6" stroke-width="1.5"/>` : '') +
      `<circle cx="${x}" cy="${-rr}" r="${f1(rr * 0.56)}" fill="${trim}"/><circle cx="${x}" cy="${-rr}" r="${f1(rr * 0.16)}" fill="#121214"/>`).join('') + '</g>';
}

const BIKES = {
  cafe: {
    wheels: [19, 81], head: [68, -45], fork: [81, -15], seat: 'M19,-35.5 L39,-35.5 L39,-33 L18.5,-33 C16.5,-33 16.5,-37.5 18.5,-41 Z',
    tank: 'M39,-35 C43,-42 58,-44 66,-39.5 L64.5,-34 C56,-33 46,-33 39,-35 Z', bar: 'M67,-43.5 L73.5,-40.5', lamp: [74.5, -39.5, 3.6],
    pipe: 'M50,-13 C38,-13 22,-16 9,-21', fender: 'M74,-27 A14,14 0 0 1 90,-22',
  },
  cruiser: {
    wheels: [16, 84], head: [66, -44], fork: [84, -15], seat: 'M22,-31 C28,-27 38,-27 42,-30 L42,-27 C36,-24 26,-24 20,-28 Z',
    tank: 'M42,-31 C46,-39 58,-41 64,-37 L62,-31 C55,-29 48,-29 42,-31 Z', bar: 'M65,-45 L62,-55 L56,-54', lamp: [71.5, -40, 4.6],
    pipe: 'M52,-11 L4,-11 M50,-14.5 L6,-14.5', fender: 'M1,-24 A16,16 0 0 1 28,-26',
  },
  scrambler: {
    wheels: [19, 81], head: [68, -47], fork: [81, -15], seat: 'M18,-38 L50,-38 C51,-38 51,-35.5 50,-35.5 L18,-35.5 C16.5,-35.5 16.5,-38 18,-38 Z',
    tank: 'M44,-36.5 C47,-43 60,-45 66,-41 L65,-36 C58,-35 50,-35 44,-36.5 Z', bar: 'M67,-48 L64.5,-53 L58,-53.5', lamp: [73.5, -42, 3.4],
    pipe: 'M52,-22 C42,-26 28,-31 14,-33', fender: 'M70,-33 C76,-37 86,-37 92,-32',
  },
};
function bike(type, x0, g, k, body, trim) {
  const b = BIKES[type], [h0, h1] = b.head, [fx, fy] = b.fork;
  const wheel = (x) => {
    let spokes = '';
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; spokes += `M${x},-15 L${f1(x + 12 * Math.cos(t))},${f1(-15 + 12 * Math.sin(t))} `; }
    return `<circle cx="${x}" cy="-15" r="13.6" fill="none" stroke="#121214" stroke-width="${type === 'scrambler' ? 4.4 : 3.4}"/><circle cx="${x}" cy="-15" r="12" fill="none" stroke="${trim}" stroke-width=".9"/>` +
      `<path d="${spokes}" stroke="${trim}" stroke-width=".35" opacity=".85"/><circle cx="${x}" cy="-15" r="2.2" fill="${trim}"/>`;
  };
  let fins = '';
  for (let i = 0; i < 5; i++) fins += `<rect x="${42 + i * 0.4}" y="${-34 + i * 1.7}" width="${13 - i * 0.8}" height="1.1" rx=".5" fill="#3A3A42"/>`;
  return `<g transform="translate(${f1(x0)} ${f1(g)}) scale(${k.toFixed(3)})" stroke-linecap="round" stroke-linejoin="round">` +
    `<ellipse cx="50" cy=".8" rx="44" ry="1.8" fill="#000" opacity=".35"/>` + b.wheels.map(wheel).join('') +
    `<path d="M38,-18 L${b.wheels[0]},-15" stroke="#121214" stroke-width="2.6"/><path d="M36,-34 L27,-19" stroke="${trim}" stroke-width="1.8"/>` +
    `<path d="M${h0},${h1} L36,-34.5 L${b.wheels[0] - 3},-30 M${h0},${h1} L55,-14 L38,-18" fill="none" stroke="#121214" stroke-width="2.2"/>` +
    `<path d="${b.fender}" fill="none" stroke="${body}" stroke-width="2"/>` +
    `<rect x="40" y="-26" width="18" height="13" rx="3" fill="#2B2B30"/>${fins}<circle cx="45" cy="-18" r="3.2" fill="#3A3A42"/>` +
    `<path d="${b.pipe}" fill="none" stroke="${trim}" stroke-width="2.4"/>` +
    `<path d="M${h0 + 1},${h1 - 1} L${fx},${fy}" stroke="${trim}" stroke-width="2.4"/><path d="M${h0 - 1.6},${h1} L${fx - 1.6},${fy + 0.6}" stroke="#121214" stroke-width="1.4"/>` +
    `<path d="${b.tank}" fill="${body}"/><path d="${b.seat}" fill="#1A1A1E"/>` +
    `<path d="${b.bar}" fill="none" stroke="#121214" stroke-width="1.8"/><circle cx="${b.lamp[0]}" cy="${b.lamp[1]}" r="${b.lamp[2]}" fill="${trim}"/>` +
    `<circle cx="${b.lamp[0] + 0.6}" cy="${b.lamp[1]}" r="${f1(b.lamp[2] * 0.6)}" fill="#FFF4D6"/></g>`;
}

const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export const STYLES = {
  quote(W, H, [bg, a, , , ink], r, d) {
    const words = d.words.split(' ');
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<rect x="${f1(Math.min(W, 300) * 0.07)}" y="${f1(H * 0.08)}" width="${f1(Math.min(W, 300) * 0.16)}" height="4" fill="${a}"/>` +
      wordStack(W, H, words, (i) => (i === words.length - 1 ? a : ink), () => '', H * 0.13, H * 0.14) +
      caption(W, H, ink, d.name, d.no);
  },

  outline(W, H, [bg, a, b, , ink], r, d) {
    const words = d.words.split(' ');
    const R = Math.min(W, H) * 0.42;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<circle cx="${f1(W * 0.78)}" cy="${f1(H * 0.22)}" r="${f1(R)}" fill="${b}" opacity=".22"/>` +
      wordStack(W, H, words, (i) => (i % 2 ? a : 'none'), (i) => (i % 2 ? '' : `stroke="${ink}" stroke-width="1.3"`), H * 0.1, H * 0.14) +
      caption(W, H, ink, d.name, d.no);
  },

  road(W, H, [bg, a, b, c, ink], r, d, u) {
    const hz = H * 0.56, cx = W / 2, R = Math.min(W, H) * 0.2, s = Math.min(W, 300) / 300;
    let stripes = '';
    for (let i = 0; i < 6; i++) stripes += `<rect x="${f1(cx - R)}" y="${f1(hz - R * 0.08 - i * R * 0.17)}" width="${f1(2 * R)}" height="${f1((6 - i) * 1.3 * s + 1)}" fill="#000"/>`;
    let ridge = `M0,${f1(hz)}`;
    for (let x = 0; x <= W; x += W / 10) ridge += ` L${f1(x)},${f1(hz - r() * H * 0.1)}`;
    ridge += ` L${W},${f1(hz)} Z`;
    let dashes = '';
    for (let i = 0; i < 9; i++) {
      const t0 = Math.pow(i / 9, 1.7), t1 = Math.pow((i + 0.5) / 9, 1.7);
      const y0 = hz + (H - hz) * t0, y1 = hz + (H - hz) * t1, w0 = 1 + t0 * W * 0.012, w1 = 1 + t1 * W * 0.012;
      dashes += `<polygon points="${f1(cx - w0)},${f1(y0)} ${f1(cx + w0)},${f1(y0)} ${f1(cx + w1)},${f1(y1)} ${f1(cx - w1)},${f1(y1)}" fill="${c}"/>`;
    }
    const title = d.words;
    const fs = Math.min(Math.min(W, 300) * 0.15, (W * 0.86) / (title.length * 0.62));
    return `<defs><linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${a}"/></linearGradient>` +
      `<mask id="${u}m"><rect width="${W}" height="${H}" fill="#fff"/>${stripes}</mask></defs>` +
      `<rect width="${W}" height="${hz}" fill="url(#${u}s)"/>` +
      `<circle cx="${cx}" cy="${f1(hz)}" r="${f1(R)}" fill="${b}" mask="url(#${u}m)"/>` +
      `<path d="${ridge}" fill="${bg}" opacity=".9"/>` +
      `<rect y="${f1(hz)}" width="${W}" height="${f1(H - hz)}" fill="${bg}"/>` +
      `<polygon points="${f1(cx - 3)},${f1(hz)} ${f1(cx + 3)},${f1(hz)} ${f1(cx + W * 0.62)},${H} ${f1(cx - W * 0.62)},${H}" fill="${c}" opacity=".1"/>` +
      `<path d="M${f1(cx - 3)},${f1(hz)} L${f1(cx - W * 0.62)},${H} M${f1(cx + 3)},${f1(hz)} L${f1(cx + W * 0.62)},${H}" stroke="${c}" stroke-width="${f1(1.4 * s)}" opacity=".55"/>` +
      dashes +
      `<text x="${cx}" y="${f1(H * 0.17)}" text-anchor="middle" font-size="${f1(fs)}" font-weight="800" letter-spacing="${f1(fs * 0.04)}" fill="${ink}">${esc(title)}</text>`;
  },

  racing(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300;
    const x0 = W * 0.6;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<rect x="${f1(x0)}" width="${f1(22 * s)}" height="${H}" fill="${a}"/>` +
      `<rect x="${f1(x0 + 28 * s)}" width="${f1(12 * s)}" height="${H}" fill="${b}"/>` +
      `<rect x="${f1(x0 + 46 * s)}" width="${f1(6 * s)}" height="${H}" fill="${c}"/>` +
      `<text x="${f1(W * 0.06)}" y="${f1(H * 0.66)}" font-size="${f1(H * 0.52)}" font-weight="800" letter-spacing="${f1(-H * 0.02)}" fill="${ink}">${esc(d.num)}</text>` +
      `<text x="${f1(W * 0.07)}" y="${f1(H * 0.76)}" font-size="${f1(15 * s)}" font-weight="700" letter-spacing="${f1(3 * s)}" fill="${a}">${esc(d.words)}</text>` +
      caption(W, H, ink, 'Race edition', d.no);
  },

  gauge(W, H, [bg, a, b, c, ink], r, d) {
    const cx = W / 2, cy = H * 0.44, R = Math.min(W, H) * 0.37;
    let ticks = '', labels = '';
    for (let i = 0; i <= 48; i++) {
      const ang = (-225 + (i * 270) / 48) * (Math.PI / 180), major = i % 6 === 0;
      const r0 = R * (major ? 0.8 : 0.9);
      ticks += `<line x1="${f1(cx + r0 * Math.cos(ang))}" y1="${f1(cy + r0 * Math.sin(ang))}" x2="${f1(cx + R * Math.cos(ang))}" y2="${f1(cy + R * Math.sin(ang))}" stroke="${i >= 40 ? a : ink}" stroke-width="${major ? 2.4 : 1}"/>`;
      if (major) labels += `<text x="${f1(cx + R * 0.64 * Math.cos(ang))}" y="${f1(cy + R * 0.64 * Math.sin(ang) + R * 0.04)}" font-size="${f1(R * 0.1)}" text-anchor="middle" fill="${ink}" opacity=".8">${i * 5}</text>`;
    }
    const na = (-225 + 270 * 0.88) * (Math.PI / 180);
    const words = d.words;
    const fs = Math.min(Math.min(W, 300) * 0.13, (W * 0.84) / (words.length * 0.62));
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<path d="${arc(cx, cy, R * 1.08, 135, 405)}" stroke="${b}" stroke-width="2" fill="none" opacity=".5"/>` +
      ticks + labels +
      `<line x1="${cx}" y1="${f1(cy)}" x2="${f1(cx + R * 0.86 * Math.cos(na))}" y2="${f1(cy + R * 0.86 * Math.sin(na))}" stroke="${a}" stroke-width="3.2" stroke-linecap="round"/>` +
      `<circle cx="${cx}" cy="${f1(cy)}" r="${f1(R * 0.07)}" fill="${a}"/>` +
      `<text x="${cx}" y="${f1(cy + R * 0.42)}" font-size="${f1(R * 0.09)}" letter-spacing="2" text-anchor="middle" fill="${ink}" opacity=".7">KM/H</text>` +
      `<text x="${cx}" y="${f1(H * 0.85)}" font-size="${f1(fs)}" font-weight="800" text-anchor="middle" fill="${ink}">${esc(words)}</text>` +
      caption(W, H, ink, d.name, d.no);
  },

  planet(W, H, [bg, a, b, c, ink], r, d, u) {
    const cx = W / 2, cy = H * 0.44, R = Math.min(W, H) * 0.25;
    let stars = '';
    const n = Math.round(70 * (W / 300));
    for (let i = 0; i < n; i++) stars += `<circle cx="${f1(r() * W)}" cy="${f1(r() * H)}" r="${f1(r() * 1.1 + 0.25)}" fill="#fff" opacity="${f1(r() * 0.7 + 0.2)}"/>`;
    const rx = R * 1.8, ry = R * 0.42, sw = R * 0.1;
    return `<defs><radialGradient id="${u}p" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${c}"/><stop offset=".45" stop-color="${a}"/><stop offset="1" stop-color="${bg}"/></radialGradient></defs>` +
      `<rect width="${W}" height="${H}" fill="${bg}"/>` + stars +
      `<g transform="rotate(-16 ${cx} ${f1(cy)})">` +
      `<ellipse cx="${cx}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="none" stroke="${b}" stroke-width="${f1(sw)}" opacity=".85"/>` +
      `<circle cx="${cx}" cy="${f1(cy)}" r="${f1(R)}" fill="url(#${u}p)"/>` +
      `<path d="M${f1(cx - rx)},${f1(cy)} A${f1(rx)},${f1(ry)} 0 0 0 ${f1(cx + rx)},${f1(cy)}" fill="none" stroke="${b}" stroke-width="${f1(sw)}" opacity=".95"/>` +
      `</g>` +
      `<text x="${cx}" y="${f1(H * 0.84)}" text-anchor="middle" font-size="${f1(Math.min(W, 300) * 0.1)}" font-weight="800" letter-spacing="1" fill="${ink}">${esc(d.name.toUpperCase())}</text>` +
      caption(W, H, ink, 'Deep space series', d.no);
  },

  moons(W, H, [bg, , , c, ink], r, d) {
    const n = 6, wide = W > H;
    const D = wide ? Math.min(H * 0.22, (W * 0.8) / n * 0.7) : Math.min(W * 0.17, (H * 0.68) / n * 0.72);
    let out = `<rect width="${W}" height="${H}" fill="${bg}"/>`;
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1);
      const x = wide ? W * 0.1 + ((W * 0.8) / (n - 1)) * k : W / 2;
      const y = wide ? H * 0.45 : H * 0.1 + ((H * 0.66) / (n - 1)) * k;
      out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(D / 2)}" fill="${c}"/>` +
        `<circle cx="${f1(x + D * 1.05 * t)}" cy="${f1(y)}" r="${f1(D / 2 + 0.6)}" fill="${bg}"/>` +
        `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(D / 2)}" fill="none" stroke="${c}" stroke-width=".8" opacity=".35"/>`;
    }
    return out +
      `<text x="${f1(W / 2)}" y="${f1(H * 0.88)}" text-anchor="middle" font-size="${f1(Math.min(W, 300) * 0.085)}" font-weight="700" letter-spacing="3" fill="${ink}">${esc(d.name.toUpperCase())}</text>` +
      caption(W, H, ink, 'Lunar cycle', d.no);
  },

  orbit(W, H, [bg, a, b, c, ink], r, d) {
    const cx = W / 2, cy = H * 0.44, m = Math.min(W, H), R0 = m * 0.08;
    let out = `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${cx}" cy="${f1(cy)}" r="${f1(R0 * 0.62)}" fill="${a}"/>`;
    for (let i = 1; i <= 5; i++) {
      const R = R0 + i * m * 0.062;
      const t = r() * Math.PI * 2;
      out += `<circle cx="${cx}" cy="${f1(cy)}" r="${f1(R)}" fill="none" stroke="${ink}" stroke-width=".8" opacity=".3"/>` +
        `<circle cx="${f1(cx + R * Math.cos(t))}" cy="${f1(cy + R * Math.sin(t))}" r="${f1(2.2 + r() * 6)}" fill="${[a, b, c][i % 3]}"/>`;
    }
    return out +
      `<text x="${cx}" y="${f1(H * 0.85)}" text-anchor="middle" font-size="${f1(Math.min(W, 300) * 0.09)}" font-weight="800" letter-spacing="2" fill="${ink}">${esc(d.name.toUpperCase())}</text>` +
      caption(W, H, ink, 'Deep space series', d.no);
  },

  mandala(W, H, [bg, a, b, c, ink], r, d) {
    const cx = W / 2, cy = H * 0.45, Rm = Math.min(W, H) * 0.4;
    const rings = [[8, 0.24, 0.07, 0.14, a], [12, 0.47, 0.07, 0.15, b], [16, 0.7, 0.055, 0.12, c], [28, 0.9, 0.035, 0.08, a]];
    let out = `<rect width="${W}" height="${H}" fill="${bg}"/>`;
    out += `<rect x="12" y="12" width="${W - 24}" height="${H - 24}" fill="none" stroke="${a}" stroke-width="1" opacity=".5"/>`;
    [0.35, 0.58, 0.8, 1].forEach((k) => (out += `<circle cx="${cx}" cy="${f1(cy)}" r="${f1(Rm * k)}" fill="none" stroke="${ink}" stroke-width=".7" opacity=".3"/>`));
    rings.forEach(([n, dist, rx, ry, col]) => {
      for (let i = 0; i < n; i++) out += `<ellipse cx="${cx}" cy="${f1(cy - dist * Rm)}" rx="${f1(rx * Rm)}" ry="${f1(ry * Rm)}" fill="${col}" opacity=".92" transform="rotate(${f1((i * 360) / n)} ${cx} ${f1(cy)})"/>`;
    });
    for (let i = 0; i < 36; i++) {
      const t = (i / 36) * Math.PI * 2;
      out += `<circle cx="${f1(cx + Rm * 1.04 * Math.cos(t))}" cy="${f1(cy + Rm * 1.04 * Math.sin(t))}" r="1.6" fill="${c}"/>`;
    }
    return out + `<circle cx="${cx}" cy="${f1(cy)}" r="${f1(Rm * 0.1)}" fill="${c}"/>` + caption(W, H, ink, d.name, d.no);
  },

  om(W, H, [bg, a, b, c, ink], r, d) {
    const cx = W / 2, cy = H * 0.44, R = Math.min(W, H) * 0.29, L = Math.hypot(W, H);
    let rays = '';
    for (let i = 0; i < 36; i++) {
      const t0 = (i / 36) * Math.PI * 2, t1 = t0 + Math.PI / 72;
      rays += `<polygon points="${cx},${f1(cy)} ${f1(cx + L * Math.cos(t0))},${f1(cy + L * Math.sin(t0))} ${f1(cx + L * Math.cos(t1))},${f1(cy + L * Math.sin(t1))}" fill="${a}" opacity="${i % 2 ? 0.1 : 0.2}"/>`;
    }
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` + rays +
      `<circle cx="${cx}" cy="${f1(cy)}" r="${f1(R * 1.12)}" fill="none" stroke="${b}" stroke-width="1.2" opacity=".7"/>` +
      `<circle cx="${cx}" cy="${f1(cy)}" r="${f1(R)}" fill="${a}"/>` +
      `<text x="${cx}" y="${f1(cy + R * 0.36)}" text-anchor="middle" font-size="${f1(R * 1.15)}" font-family="'Noto Sans Devanagari','Nirmala UI',Mangal,sans-serif" font-weight="700" fill="${c}">ॐ</text>` +
      `<text x="${cx}" y="${f1(H * 0.84)}" text-anchor="middle" font-size="${f1(Math.min(W, 300) * 0.08)}" font-weight="700" letter-spacing="4" fill="${ink}">${esc(d.words)}</text>` +
      caption(W, H, ink, d.name, d.no);
  },

  sun(W, H, [bg, a, b, c, ink], r, d, u) {
    const cx = W / 2, cy = H * 0.5, R = Math.min(W, H) * 0.3, sea = H * 0.62;
    let stripes = '';
    for (let i = 0; i < 7; i++) stripes += `<rect x="${f1(cx - R)}" y="${f1(cy + i * R * 0.14 - R * 0.1)}" width="${f1(2 * R)}" height="${f1(1.5 + i * 1.7)}" fill="#000"/>`;
    let glints = '';
    for (let i = 0; i < 7; i++) {
      const w = R * (1.5 - i * 0.18);
      glints += `<rect x="${f1(cx - w / 2)}" y="${f1(sea + 10 + i * (H - sea - 50) / 7)}" width="${f1(w)}" height="2.4" rx="1.2" fill="${c}" opacity="${f1(0.6 - i * 0.06)}"/>`;
    }
    return `<defs><linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${b}"/></linearGradient>` +
      `<linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${a}"/></linearGradient>` +
      `<mask id="${u}m"><rect width="${W}" height="${H}" fill="#fff"/>${stripes}</mask></defs>` +
      `<rect width="${W}" height="${H}" fill="url(#${u}k)"/>` +
      `<circle cx="${cx}" cy="${f1(cy)}" r="${f1(R)}" fill="url(#${u}g)" mask="url(#${u}m)"/>` +
      `<rect y="${f1(sea)}" width="${W}" height="${f1(H - sea)}" fill="${bg}"/>` + glints +
      `<text x="${cx}" y="${f1(H * 0.15)}" text-anchor="middle" font-size="${f1(Math.min(W, 300) * 0.11)}" font-weight="800" letter-spacing="2" fill="${ink}">${esc(d.words)}</text>` +
      caption(W, H, ink, d.name, d.no);
  },

  rainbow(W, H, [bg, a, b, c, ink], r, d) {
    const cx = W / 2, cy = H * 0.66, m = Math.min(W, H), S = m * 0.075;
    const cols = [a, c, b, ink];
    let out = `<rect width="${W}" height="${H}" fill="${bg}"/>`;
    cols.forEach((col, i) => {
      const R = m * 0.12 + i * S * 1.08 + S / 2;
      out += `<path d="M${f1(cx - R)},${f1(cy)} A${f1(R)},${f1(R)} 0 0 1 ${f1(cx + R)},${f1(cy)}" fill="none" stroke="${col}" stroke-width="${f1(S)}"/>`;
    });
    return out +
      `<circle cx="${f1(W * 0.78)}" cy="${f1(H * 0.18)}" r="${f1(m * 0.07)}" fill="${c}"/>` +
      `<rect x="${f1(W * 0.12)}" y="${f1(cy)}" width="${f1(W * 0.76)}" height="1.4" fill="${ink}" opacity=".5"/>` +
      `<text x="${cx}" y="${f1(H * 0.82)}" text-anchor="middle" font-size="${f1(Math.min(W, 300) * 0.085)}" font-weight="700" letter-spacing="3" fill="${ink}">${esc(d.words)}</text>` +
      caption(W, H, ink, d.name, d.no);
  },

  waves(W, H, [bg, a, b, c, ink], r, d) {
    let out = `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${f1(W * 0.74)}" cy="${f1(H * 0.17)}" r="${f1(Math.min(W, H) * 0.08)}" fill="${c}"/>`;
    const n = 8, freq = (W / 300) * 1.4, cols = [a, b, c];
    for (let j = 0; j < n; j++) {
      const y = H * 0.3 + j * H * 0.075, amp = 6 + r() * 8, ph = r() * 6;
      let p = `M0,${f1(y)}`;
      for (let x = 0; x <= W; x += W / 40) p += ` L${f1(x)},${f1(y + Math.sin((x / W) * Math.PI * 2 * freq + ph) * amp)}`;
      p += ` L${W},${H} L0,${H} Z`;
      out += `<path d="${p}" fill="${cols[j % 3]}" opacity="${f1(0.35 + (j / n) * 0.6)}"/>`;
    }
    return out + caption(W, H, ink, d.name, d.no);
  },

  mountains(W, H, [bg, a, b, c, ink], r, d, u) {
    let out = `<defs><linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>` +
      `<rect width="${W}" height="${H}" fill="url(#${u}k)"/><circle cx="${f1(W * 0.68)}" cy="${f1(H * 0.28)}" r="${f1(Math.min(W, H) * 0.11)}" fill="${a}"/>`;
    for (let j = 0; j < 4; j++) {
      const base = H * (0.46 + j * 0.11);
      let p = `M0,${H} L0,${f1(base)}`;
      const steps = Math.round(8 * (W / 300));
      for (let i = 1; i <= steps; i++) p += ` L${f1((i / steps) * W)},${f1(base - r() * H * 0.12 + (i % 2) * H * 0.04)}`;
      p += ` L${W},${H} Z`;
      out += `<path d="${p}" fill="${bg}" opacity="${f1(0.38 + j * 0.2)}"/>`;
    }
    return out + caption(W, H, isLight(bg) ? ink : c, d.name, d.no);
  },

  bauhaus(W, H, [bg, a, b, c, ink], r, d) {
    const m = Math.min(W, H) * 0.09;
    const rows = 4, cell = (H - 2 * m - 30) / rows, cols = Math.max(3, Math.floor((W - 2 * m) / cell));
    const ox = (W - cols * cell) / 2, oy = m;
    const palette = [a, b, c, ink];
    let out = `<rect width="${W}" height="${H}" fill="${bg}"/>`;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const X = ox + x * cell, Y = oy + y * cell, s = cell, col = palette[Math.floor(r() * 4)], rot = Math.floor(r() * 4) * 90, k = Math.floor(r() * 6);
      const t = `transform="rotate(${rot} ${f1(X + s / 2)} ${f1(Y + s / 2)})"`;
      if (k === 0) out += `<circle cx="${f1(X + s / 2)}" cy="${f1(Y + s / 2)}" r="${f1(s * 0.44)}" fill="${col}"/>`;
      else if (k === 1) out += `<path d="M${f1(X)},${f1(Y + s)} A${f1(s / 2)},${f1(s / 2)} 0 0 1 ${f1(X + s)},${f1(Y + s)} Z" fill="${col}" ${t}/>`;
      else if (k === 2) out += `<path d="M${f1(X)},${f1(Y)} L${f1(X + s)},${f1(Y)} A${f1(s)},${f1(s)} 0 0 1 ${f1(X)},${f1(Y + s)} Z" fill="${col}" ${t}/>`;
      else if (k === 3) out += `<rect x="${f1(X + s * 0.08)}" y="${f1(Y + s * 0.08)}" width="${f1(s * 0.84)}" height="${f1(s * 0.84)}" fill="${col}"/>`;
      else if (k === 4) out += `<polygon points="${f1(X)},${f1(Y + s)} ${f1(X + s)},${f1(Y + s)} ${f1(X)},${f1(Y)}" fill="${col}" ${t}/>`;
      else out += `<circle cx="${f1(X + s / 2)}" cy="${f1(Y + s / 2)}" r="${f1(s * 0.12)}" fill="${col}"/>`;
    }
    return out + caption(W, H, ink, d.name, d.no);
  },

  arches(W, H, [bg, a, b, c, ink], r, d) {
    const cx = W / 2, base = H * 0.8, m = Math.min(W, 300);
    const cols = [b, a, c, bg];
    let out = `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${cx}" cy="${f1(H * 0.2)}" r="${f1(m * 0.07)}" fill="${a}"/>`;
    cols.forEach((col, i) => {
      const w = m * (0.66 - i * 0.14), h = H * (0.5 - i * 0.09), x = cx - w / 2, y = base - h;
      out += `<path d="M${f1(x)},${f1(base)} L${f1(x)},${f1(y + w / 2)} A${f1(w / 2)},${f1(w / 2)} 0 0 1 ${f1(x + w)},${f1(y + w / 2)} L${f1(x + w)},${f1(base)} Z" fill="${col}"/>`;
    });
    return out + `<rect x="${f1(W * 0.1)}" y="${f1(base)}" width="${f1(W * 0.8)}" height="1.4" fill="${ink}"/>` + caption(W, H, ink, d.name, d.no);
  },

  /* ---------- cricket ---------- */

  // a ball in flight, seam and stitches; white for the mono and paper palettes
  ball(W, H, [bg, , , c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, R = Math.min(W, H) * 0.3, cx = W / 2 + R * 0.25, cy = H * 0.42, rx = R * 0.5;
    const white = d.pal === 'mono' || d.pal === 'paper';
    const [hi, lo, seam] = white ? ['#FBF8F1', '#B9B2A4', '#6F6A62'] : ['#E2403F', '#7E1015', '#F4E6C8'];
    let trail = '';
    for (let i = 0; i < 7; i++) {
      const y = cy - R * 0.7 + (i * R * 1.4) / 6, len = R * (0.9 + r() * 1.5);
      trail += `<rect x="${f1(cx - R * 0.2 - len)}" y="${f1(y)}" width="${f1(len)}" height="${f1(2.4 * s)}" rx="${f1(1.2 * s)}" fill="${c}" opacity="${f1(0.2 + r() * 0.4)}"/>`;
    }
    const at = (k, deg) => { const t = (deg * Math.PI) / 180; return [cx + rx * k * Math.cos(t), cy + R * Math.sin(t)]; };
    let stitches = '';
    for (let deg = -78; deg <= 78; deg += 9) {
      const [x1, y1] = at(0.6, deg), [x2, y2] = at(0.8, deg + 3), [x3, y3] = at(1.2, deg + 3), [x4, y4] = at(1.4, deg);
      stitches += `<path d="M${f1(x1)},${f1(y1)} L${f1(x2)},${f1(y2)} M${f1(x3)},${f1(y3)} L${f1(x4)},${f1(y4)}" stroke="${seam}" stroke-width="${f1(1.3 * s)}" stroke-linecap="round"/>`;
    }
    const line = (k) => `<path d="M${f1(cx)},${f1(cy - R)} A${f1(rx * k)},${f1(R)} 0 0 1 ${f1(cx)},${f1(cy + R)}" fill="none" stroke="${seam}" stroke-width="${f1(1.5 * s)}"/>`;
    return `<defs><radialGradient id="${u}b" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></radialGradient>` +
      `<clipPath id="${u}c"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}"/></clipPath></defs>` +
      `<rect width="${W}" height="${H}" fill="${bg}"/>` + trail +
      `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="url(#${u}b)"/>` +
      `<g clip-path="url(#${u}c)" transform="rotate(-22 ${f1(cx)} ${f1(cy)})">${line(0.86)}${line(1.14)}${stitches}</g>` +
      `<ellipse cx="${f1(cx - R * 0.36)}" cy="${f1(cy - R * 0.42)}" rx="${f1(R * 0.32)}" ry="${f1(R * 0.18)}" fill="#fff" opacity=".2" transform="rotate(-32 ${f1(cx - R * 0.36)} ${f1(cy - R * 0.42)})"/>` +
      headline(W, H, H * 0.86, d.words, ink, 0.14) + caption(W, H, ink, d.name, d.no);
  },

  // the ground from above: outfield, 30-yard circle, the pitch and the fielders
  pitch(W, H, [bg, a, b, c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, v = H >= W, cx = W / 2, cy = v ? H * 0.52 : H * 0.54;
    const rx = v ? W * 0.42 : Math.min(W * 0.44, H * 0.75), ry = v ? H * 0.33 : H * 0.38;
    let crowd = '';
    for (let i = 0; i < 260 * (v ? 1 : 2); i++) {
      const t = r() * Math.PI * 2, k = 1.04 + r() * 0.1;
      crowd += `<circle cx="${f1(cx + rx * k * Math.cos(t))}" cy="${f1(cy + ry * k * Math.sin(t))}" r="${f1((0.7 + r() * 0.7) * s)}" fill="${[a, b, c][i % 3]}" opacity=".55"/>`;
    }
    let stripes = '';
    const n = 12;
    for (let i = 0; i < n; i += 2) stripes += v
      ? `<rect x="${f1(cx - rx)}" y="${f1(cy - ry + (i * 2 * ry) / n)}" width="${f1(2 * rx)}" height="${f1((2 * ry) / n)}" fill="#000" opacity=".1"/>`
      : `<rect x="${f1(cx - rx + (i * 2 * rx) / n)}" y="${f1(cy - ry)}" width="${f1((2 * rx) / n)}" height="${f1(2 * ry)}" fill="#000" opacity=".1"/>`;
    const pl = (v ? ry : rx) * 0.4, pw = (v ? rx : ry) * 0.11;
    const strip = v ? [cx - pw / 2, cy - pl / 2, pw, pl] : [cx - pl / 2, cy - pw / 2, pl, pw];
    const crease = (k) => (v ? `M${f1(cx - pw * 0.9)},${f1(cy + k * pl * 0.42)} h${f1(pw * 1.8)}` : `M${f1(cx + k * pl * 0.42)},${f1(cy - pw * 0.9)} v${f1(pw * 1.8)}`);
    let field = '';
    for (let i = 0; i < 9; i++) {
      const t = r() * Math.PI * 2, k = 0.3 + r() * 0.58;
      field += `<circle cx="${f1(cx + rx * k * Math.cos(t))}" cy="${f1(cy + ry * k * Math.sin(t))}" r="${f1(3.4 * s)}" fill="${ink}"/>`;
    }
    const ends = [-1, 1].map((k) => (v ? [cx, cy + k * pl * 0.46] : [cx + k * pl * 0.46, cy]));
    return `<defs><clipPath id="${u}o"><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}"/></clipPath></defs>` +
      `<rect width="${W}" height="${H}" fill="${bg}"/>` + crowd +
      `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${a}"/>` +
      `<g clip-path="url(#${u}o)">${stripes}</g>` +
      `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx * 0.95)}" ry="${f1(ry * 0.95)}" fill="none" stroke="${c}" stroke-width="${f1(2 * s)}"/>` +
      `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx * 0.56)}" ry="${f1(ry * 0.56)}" fill="none" stroke="${c}" stroke-width="${f1(1.2 * s)}" stroke-dasharray="${f1(4 * s)} ${f1(4 * s)}" opacity=".8"/>` +
      `<rect x="${f1(strip[0])}" y="${f1(strip[1])}" width="${f1(strip[2])}" height="${f1(strip[3])}" fill="${c}" opacity=".9"/>` +
      `<path d="${crease(-1)} ${crease(1)}" stroke="${ink}" stroke-width="${f1(1 * s)}" opacity=".6"/>` +
      ends.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(3 * s)}" fill="${b}"/>`).join('') + field +
      headline(W, H, H * 0.1, d.words, ink, 0.1) + caption(W, H, ink, d.name, d.no);
  },

  // three stumps, the bails in the air and the ball that did it
  stumps(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, cx = W / 2, g = H * 0.84, sh = H * 0.34, sw = 9.5 * s, gap = 19 * s;
    const stump = (x, rot) => `<rect x="${f1(x - sw / 2)}" y="${f1(g - sh)}" width="${f1(sw)}" height="${f1(sh)}" rx="${f1(2.5 * s)}" fill="${c}" transform="rotate(${rot} ${f1(x)} ${f1(g)})"/>`;
    const hit = [cx + 4 * s, g - sh * 0.5];
    let chips = '';
    for (let i = 0; i < 7; i++) {
      const t = (-150 + i * 22) * (Math.PI / 180), r0 = 14 * s, r1 = r0 + (10 + r() * 14) * s;
      chips += `<line x1="${f1(hit[0] + r0 * Math.cos(t))}" y1="${f1(hit[1] + r0 * Math.sin(t))}" x2="${f1(hit[0] + r1 * Math.cos(t))}" y2="${f1(hit[1] + r1 * Math.sin(t))}" stroke="${a}" stroke-width="${f1(2 * s)}" stroke-linecap="round"/>`;
    }
    const bail = (x, y, rot) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(20 * s)}" height="${f1(4.5 * s)}" rx="${f1(2.2 * s)}" fill="${c}" transform="rotate(${rot} ${f1(x + 10 * s)} ${f1(y + 2 * s)})"/>`;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<ellipse cx="${f1(cx)}" cy="${f1(g)}" rx="${f1(W * 0.42)}" ry="${f1(H * 0.05)}" fill="${b}" opacity=".18"/>` +
      `<rect x="${f1(W * 0.08)}" y="${f1(g)}" width="${f1(W * 0.84)}" height="${f1(1.6 * s)}" fill="${ink}" opacity=".5"/>` +
      wordStack(W, H, d.words.split(' '), (i) => (i ? a : ink), () => '', H * 0.05, H * 0.6) +
      stump(cx - gap, -3) + stump(cx, 13) + stump(cx + gap, 4) +
      bail(cx - 46 * s, g - sh - 34 * s, -38) + bail(cx + 18 * s, g - sh - 52 * s, 52) + chips +
      `<rect x="${f1(hit[0] + 12 * s)}" y="${f1(hit[1] - 2 * s)}" width="${f1(W * 0.34)}" height="${f1(4 * s)}" rx="${f1(2 * s)}" fill="${a}" opacity=".35"/>` +
      `<circle cx="${f1(hit[0] + 10 * s)}" cy="${f1(hit[1])}" r="${f1(9 * s)}" fill="#C8262C"/>` +
      `<path d="M${f1(hit[0] + 10 * s)},${f1(hit[1] - 9 * s)} v${f1(18 * s)}" stroke="#F4E6C8" stroke-width="${f1(1.2 * s)}"/>` +
      caption(W, H, ink, d.name, d.no);
  },

  // the last over on the scoreboard, worked out so the sums add up
  scorecard(W, H, [bg, a, , , ink], r, d) {
    const s = Math.min(W, 300) / 300, target = 150 + Math.floor(r() * 70), need = 2 + Math.floor(r() * 5);
    const rows = [['TARGET', String(target)], ['RUNS', String(target - need)], ['WICKETS', String(3 + Math.floor(r() * 6))], ['OVERS', '19.5']];
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` + board(W, H, s, rows, `NEED ${need} OFF 1`, a) +
      headline(W, H, H * 0.86, d.words, ink, 0.13) + caption(W, H, ink, d.name, d.no);
  },

  /* ---------- football ---------- */

  // the classic ball of pentagons, on the centre circle
  football(W, H, [bg, a, b, c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, R = Math.min(W, H) * 0.29, cx = W / 2, cy = H * 0.44, dark = '#1D1B22';
    const centre = [cx + R * 0.06, cy - R * 0.04], p0 = R * 0.26;
    const vert = (x, y, rad, rot, k) => { const t = ((rot + k * 72) * Math.PI) / 180; return [x + rad * Math.cos(t), y + rad * Math.sin(t)]; };
    let outer = '', seams = '';
    const tips = [];
    for (let k = 0; k < 5; k++) {
      const t = ((-90 + k * 72) * Math.PI) / 180, ox = centre[0] + R * 0.86 * Math.cos(t), oy = centre[1] + R * 0.86 * Math.sin(t);
      const rot = -90 + k * 72 + 180;
      outer += `<polygon points="${polygonAt(ox, oy, R * 0.24, 5, rot)}" fill="${dark}"/>`;
      const [ix, iy] = vert(ox, oy, R * 0.24, rot, 0), [vx, vy] = vert(...centre, p0, -90, k);
      seams += `<line x1="${f1(vx)}" y1="${f1(vy)}" x2="${f1(ix)}" y2="${f1(iy)}"/>`;
      tips.push([vert(ox, oy, R * 0.24, rot, 1), vert(ox, oy, R * 0.24, rot, 4)]);
    }
    tips.forEach(([, left], k) => { const [right] = tips[(k + 1) % 5]; seams += `<line x1="${f1(left[0])}" y1="${f1(left[1])}" x2="${f1(right[0])}" y2="${f1(right[1])}"/>`; });
    return `<defs><clipPath id="${u}c"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}"/></clipPath>` +
      `<radialGradient id="${u}g" cx=".34" cy=".3" r=".85"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient></defs>` +
      `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<rect y="${f1(cy - 0.6 * s)}" width="${W}" height="${f1(1.6 * s)}" fill="${c}" opacity=".3"/>` +
      `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 1.55)}" fill="none" stroke="${c}" stroke-width="${f1(1.6 * s)}" opacity=".3"/>` +
      `<path d="M${f1(W * 0.06)},${f1(H * 0.72)} Q${f1(W * 0.2)},${f1(cy - R * 0.6)} ${f1(cx - R * 0.9)},${f1(cy + R * 0.2)}" fill="none" stroke="${a}" stroke-width="${f1(2 * s)}" stroke-dasharray="${f1(5 * s)} ${f1(6 * s)}"/>` +
      `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="#F6F4EF"/>` +
      `<g clip-path="url(#${u}c)"><polygon points="${polygonAt(...centre, p0, 5, -90)}" fill="${dark}"/>${outer}` +
      `<g stroke="${dark}" stroke-width="${f1(1.4 * s)}">${seams}</g><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="url(#${u}g)"/></g>` +
      headline(W, H, H * 0.86, d.words, ink, 0.14) + caption(W, H, ink, d.name, d.no);
  },

  // a tactics board: the pitch, one side in a formation, the other as crosses, and the runs
  tactics(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, v = H >= W;
    const L = v ? H * 0.64 : W * 0.84, Wd = v ? W * 0.76 : H * 0.6, cx = W / 2, cy = v ? H * 0.53 : H * 0.53;
    const forms = [[4, 3, 3], [4, 4, 2], [3, 5, 2], [4, 2, 3, 1]], form = forms[Math.floor(r() * forms.length)];
    // map (along, across) in 0..1 to the page, along = from our goal to theirs
    const P = (al, ac) => (v ? [cx - Wd / 2 + ac * Wd, cy + L / 2 - al * L] : [cx - L / 2 + al * L, cy - Wd / 2 + ac * Wd]);
    const line = (a0, c0, a1, c1) => { const [x0, y0] = P(a0, c0), [x1, y1] = P(a1, c1); return `M${f1(x0)},${f1(y0)} L${f1(x1)},${f1(y1)}`; };
    const box = (a0, a1, w) => line(a0, 0.5 - w, a1, 0.5 - w) + ' ' + line(a1, 0.5 - w, a1, 0.5 + w) + ' ' + line(a1, 0.5 + w, a0, 0.5 + w);
    const [ox, oy] = P(0, 0), [ex, ey] = P(1, 1);
    let marks = '';
    const rowsAt = form.map((_, i) => 0.18 + (i * 0.3) / (form.length - 1));
    const ours = [[0.05, 0.5]];
    form.forEach((n, i) => { for (let k = 0; k < n; k++) ours.push([rowsAt[i], (k + 1) / (n + 1)]); });
    ours.forEach(([al, ac]) => { const [x, y] = P(al, ac); marks += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(6 * s)}" fill="${a}"/>`; });
    for (let i = 0; i < 10; i++) {
      const [x, y] = P(0.52 + r() * 0.42, 0.1 + r() * 0.8), k = 5 * s;
      marks += `<path d="M${f1(x - k)},${f1(y - k)} L${f1(x + k)},${f1(y + k)} M${f1(x + k)},${f1(y - k)} L${f1(x - k)},${f1(y + k)}" stroke="${b}" stroke-width="${f1(2.2 * s)}" stroke-linecap="round"/>`;
    }
    let runs = '';
    for (let i = 0; i < 3; i++) {
      const [al, ac] = ours[ours.length - 1 - i * 2];
      const [x0, y0] = P(al + 0.02, ac), [x1, y1] = P(Math.min(0.92, al + 0.22), Math.min(0.9, Math.max(0.1, ac + (r() - 0.5) * 0.5))), [qx, qy] = P(al + 0.12, ac + (r() - 0.5) * 0.4);
      runs += `<path d="M${f1(x0)},${f1(y0)} Q${f1(qx)},${f1(qy)} ${f1(x1)},${f1(y1)}" fill="none" stroke="${ink}" stroke-width="${f1(1.6 * s)}" stroke-dasharray="${f1(4 * s)} ${f1(4 * s)}"/>`;
    }
    const [mx, my] = P(0.5, 0.5);
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<g fill="none" stroke="${c}" stroke-width="${f1(1.4 * s)}" opacity=".7">` +
      `<rect x="${f1(Math.min(ox, ex))}" y="${f1(Math.min(oy, ey))}" width="${f1(Math.abs(ex - ox))}" height="${f1(Math.abs(ey - oy))}"/>` +
      `<path d="${line(0.5, 0, 0.5, 1)} ${box(0, 0.16, 0.3)} ${box(1, 0.84, 0.3)} ${box(0, 0.055, 0.13)} ${box(1, 0.945, 0.13)}"/>` +
      `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(Wd * 0.14)}"/></g>` + runs + marks +
      headline(W, H, v ? H * 0.12 : H * 0.15, d.words, ink, 0.1) + caption(W, H, ink, `Formation ${form.join('-')}`, d.no);
  },

  // full time on the board
  fulltime(W, H, [bg, a, , , ink], r, d) {
    const s = Math.min(W, 300) / 300, home = 1 + Math.floor(r() * 3), away = Math.floor(r() * home);
    const shots = 8 + Math.floor(r() * 10);
    const rows = [['HOME', String(home)], ['AWAY', String(away)], ['SHOTS', `${shots}-${Math.floor(shots / 2 + r() * 4)}`], ['TIME', `90+${2 + Math.floor(r() * 5)}`]];
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` + board(W, H, s, rows, 'FULL TIME', a) +
      headline(W, H, H * 0.86, d.words, ink, 0.13) + caption(W, H, ink, d.name, d.no);
  },

  // a stadium at night: towers of lights, their beams, the stands and the grass
  floodlights(W, H, [bg, a, b, c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, n = Math.max(2, Math.round(W / 170)), stand = H * 0.64, grass = H * 0.8;
    let towers = '', beams = '';
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? W / 2 : W * 0.14 + (i * W * 0.72) / (n - 1), top = H * (0.22 + (i % 2) * 0.04), tilt = x < W / 2 ? 8 : -8;
      let bulbs = '';
      for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) bulbs += `<circle cx="${f1(x - 16 * s + col * 8 * s)}" cy="${f1(top - 10 * s + row * 8 * s)}" r="${f1(2.4 * s)}" fill="#fff"/>`;
      beams += `<polygon points="${pts([[x - 14 * s, top], [x + 14 * s, top], [W / 2 + (x - W / 2) * 0.1 + W * 0.3, grass], [W / 2 + (x - W / 2) * 0.1 - W * 0.3, grass]])}" fill="url(#${u}l)"/>`;
      towers += `<circle cx="${f1(x)}" cy="${f1(top - 2 * s)}" r="${f1(46 * s)}" fill="url(#${u}h)"/>` +
        `<rect x="${f1(x - 2.5 * s)}" y="${f1(top)}" width="${f1(5 * s)}" height="${f1(stand - top)}" fill="${c}" opacity=".35"/>` +
        `<g transform="rotate(${tilt} ${f1(x)} ${f1(top)})"><rect x="${f1(x - 22 * s)}" y="${f1(top - 16 * s)}" width="${f1(44 * s)}" height="${f1(28 * s)}" rx="${f1(2 * s)}" fill="${c}" opacity=".3"/>${bulbs}</g>`;
    }
    let crowd = '';
    for (let i = 0; i < Math.round(420 * (W / 300)); i++) crowd += `<circle cx="${f1(r() * W)}" cy="${f1(stand + 8 * s + r() * (grass - stand - 12 * s))}" r="${f1((0.6 + r() * 0.8) * s)}" fill="${[a, b, c, '#fff'][i % 4]}" opacity="${f1(0.35 + r() * 0.4)}"/>`;
    let stripes = '';
    for (let i = 0; i < 6; i++) stripes += `<rect y="${f1(grass + (i * (H - grass)) / 6)}" width="${W}" height="${f1((H - grass) / 12)}" fill="#000" opacity=".12"/>`;
    return `<defs><linearGradient id="${u}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<radialGradient id="${u}h"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>` +
      `<rect width="${W}" height="${H}" fill="${bg}"/>` + beams + towers +
      `<path d="M0,${f1(stand + 10 * s)} Q${f1(W / 2)},${f1(stand - 14 * s)} ${W},${f1(stand + 10 * s)} L${W},${f1(grass)} L0,${f1(grass)} Z" fill="#000" opacity=".45"/>` + crowd +
      `<rect y="${f1(grass)}" width="${W}" height="${f1(H - grass)}" fill="#1F5E36"/>` + stripes +
      headline(W, H, H * 0.12, d.words, ink, 0.12) + caption(W, H, '#fff', d.name, d.no);
  },

  /* ---------- racing ---------- */

  // an invented circuit: a smooth closed track in three sectors, its turns numbered, its numbers below
  circuit(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, v = H >= W, cx = W / 2, cy = v ? H * 0.44 : H * 0.47;
    const Rx = v ? W * 0.38 : Math.min(W * 0.4, H * 0.95), Ry = v ? H * 0.24 : H * 0.27;
    const n = 9 + Math.floor(r() * 4), hair = 1 + Math.floor(r() * (n - 2));
    const P = Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.35, k = i === hair ? 0.3 : 0.58 + r() * 0.42;
      return [cx + Rx * k * Math.cos(t), cy + Ry * k * Math.sin(t)];
    });
    const at = (i) => P[(i + n) % n];
    let under = '', track = '', turns = '';
    for (let i = 0; i < n; i++) {
      const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const seg = `M${f1(p1[0])},${f1(p1[1])} C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])},${f1(p2[1])}`;
      under += `<path d="${seg}"/>`;
      track += `<path d="${seg}" stroke="${[a, b, c][Math.floor((i * 3) / n)]}"/>`;
      if (i) {
        const dx = p1[0] - cx, dy = p1[1] - cy, l = Math.hypot(dx, dy) || 1, tx = p1[0] + (dx / l) * 15 * s, ty = p1[1] + (dy / l) * 15 * s;
        turns += `<text x="${f1(tx)}" y="${f1(ty + 3 * s)}" text-anchor="middle" font-size="${f1(8.5 * s)}" font-weight="700" fill="${ink}" opacity=".7">${i}</text>`;
      }
    }
    const [sx, sy] = P[0], [nx, ny] = at(1), ang = (Math.atan2(ny - sy, nx - sx) * 180) / Math.PI;
    const stats = [[`${(3.2 + r() * 2.6).toFixed(2)} km`, 'Length'], [String(n), 'Turns'], [`1:${18 + Math.floor(r() * 24)}.${Math.floor(r() * 10)}`, 'Lap record']];
    const colW = Math.min(W, 300) * 0.3;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<g fill="none" stroke="${ink}" stroke-width="${f1(15 * s)}" stroke-linecap="round" opacity=".08">${under}</g>` +
      `<g fill="none" stroke-width="${f1(5.5 * s)}" stroke-linecap="round">${track}</g>` +
      `<g transform="rotate(${f1(ang + 90)} ${f1(sx)} ${f1(sy)})"><rect x="${f1(sx - 9 * s)}" y="${f1(sy - 2 * s)}" width="${f1(18 * s)}" height="${f1(4 * s)}" fill="${ink}"/>` +
      `<rect x="${f1(sx - 9 * s)}" y="${f1(sy - 2 * s)}" width="${f1(4.5 * s)}" height="${f1(2 * s)}" fill="${bg}"/><rect x="${f1(sx)}" y="${f1(sy - 2 * s)}" width="${f1(4.5 * s)}" height="${f1(2 * s)}" fill="${bg}"/>` +
      `<rect x="${f1(sx - 4.5 * s)}" y="${f1(sy)}" width="${f1(4.5 * s)}" height="${f1(2 * s)}" fill="${bg}"/><rect x="${f1(sx + 4.5 * s)}" y="${f1(sy)}" width="${f1(4.5 * s)}" height="${f1(2 * s)}" fill="${bg}"/></g>` +
      turns + headline(W, H, H * 0.1, d.words, ink, 0.1) +
      stats.map(([val, label], j) => {
        const x = W / 2 + (j - 1) * colW;
        return `<text x="${f1(x)}" y="${f1(H * 0.82)}" text-anchor="middle" font-size="${f1(17 * s)}" font-weight="800" fill="${ink}">${esc(val)}</text>` +
          `<text x="${f1(x)}" y="${f1(H * 0.82 + 14 * s)}" text-anchor="middle" font-size="${f1(8 * s)}" letter-spacing="${f1(1.6 * s)}" fill="${ink}" opacity=".6">${esc(label.toUpperCase())}</text>`;
      }).join('') + caption(W, H, ink, d.name, d.no);
  },

  // five pods of red lights, all lit: the second before the start
  lights(W, H, [bg, a, , c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, pw = Math.min(W * 0.14, 42 * s * 1.2), gap = pw * 0.28, total = 5 * pw + 4 * gap, x0 = W / 2 - total / 2, y0 = H * 0.14, lr = pw * 0.3;
    let pods = '';
    for (let i = 0; i < 5; i++) {
      const x = x0 + i * (pw + gap);
      pods += `<rect x="${f1(x)}" y="${f1(y0)}" width="${f1(pw)}" height="${f1(pw * 2.9)}" rx="${f1(pw * 0.16)}" fill="#141414" stroke="#2a2a2a"/>`;
      for (let k = 0; k < 4; k++) {
        const ly = y0 + pw * 0.42 + k * pw * 0.68, lit = k < 2;
        pods += (lit ? `<circle cx="${f1(x + pw / 2)}" cy="${f1(ly)}" r="${f1(lr * 2.6)}" fill="url(#${u}g)"/>` : '') +
          `<circle cx="${f1(x + pw / 2)}" cy="${f1(ly)}" r="${f1(lr)}" fill="${lit ? '#FF2B2B' : '#2c2c2c'}"/>`;
      }
    }
    return `<defs><radialGradient id="${u}g"><stop offset="0" stop-color="#FF2B2B" stop-opacity=".55"/><stop offset="1" stop-color="#FF2B2B" stop-opacity="0"/></radialGradient></defs>` +
      `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<rect x="${f1(x0 - pw * 0.4)}" y="${f1(y0 - pw * 0.4)}" width="${f1(total + pw * 0.8)}" height="${f1(pw * 0.22)}" fill="${c}" opacity=".3"/>` + pods +
      wordStack(W, H, d.words.split(' '), (i) => (i ? a : ink), () => '', y0 + pw * 3.2, H * 0.12) + caption(W, H, ink, d.name, d.no);
  },

  // a chequered flag in the wind
  flag(W, H, [bg, a, , c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, fw = Math.min(W * 0.66, H * 0.9), fh = fw * 0.66, x0 = W / 2 - fw / 2 + 6 * s, y0 = H * 0.13, cols = 9, rows = 6;
    const A = fh * 0.09, ph = r() * 6, wave = (i) => Math.sin((i / cols) * Math.PI * 2.2 + ph);
    const pt = (i, j) => [x0 + (i * fw) / cols, y0 + (j * fh) / rows + A * wave(i) + (i / cols) * fh * 0.05];
    let cells = '';
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], shade = Math.max(0, Math.cos((i / cols) * Math.PI * 2.2 + ph)) * 0.28;
      cells += `<polygon points="${pts(q)}" fill="${(i + j) % 2 ? '#141414' : '#F4F2EC'}"/>` + (shade > 0.02 ? `<polygon points="${pts(q)}" fill="#000" opacity="${f1(shade)}"/>` : '');
    }
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<circle cx="${f1(W / 2)}" cy="${f1(y0 + fh * 0.6)}" r="${f1(fw * 0.62)}" fill="${a}" opacity=".16"/>` +
      `<rect x="${f1(x0 - 5 * s)}" y="${f1(y0 - 8 * s)}" width="${f1(4 * s)}" height="${f1(fh * 1.45)}" rx="${f1(2 * s)}" fill="${c}"/>` +
      `<circle cx="${f1(x0 - 3 * s)}" cy="${f1(y0 - 10 * s)}" r="${f1(4.5 * s)}" fill="${c}"/>` + cells +
      wordStack(W, H, d.words.split(' '), (i) => (i ? a : ink), () => '', H * 0.6, H * 0.1) + caption(W, H, ink, d.name, d.no);
  },

  // an open-wheel race car from the side, no team and no badges, on the kerb
  formula(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, L = Math.min(W * 0.9, H * 1.1), k = L / 100, x0 = W / 2 - L / 2, g = H * 0.62;
    const X = (x) => f1(x0 + x * k), Y = (y) => f1(g + y * k);
    const wheel = (x, rr) => `<circle cx="${X(x)}" cy="${Y(-rr)}" r="${f1(rr * k)}" fill="#111"/><circle cx="${X(x)}" cy="${Y(-rr)}" r="${f1(rr * 0.78 * k)}" fill="none" stroke="${c}" stroke-width="${f1(0.5 * k)}" opacity=".7"/>` +
      `<circle cx="${X(x)}" cy="${Y(-rr)}" r="${f1(rr * 0.5 * k)}" fill="#2a2a2e"/><circle cx="${X(x)}" cy="${Y(-rr)}" r="${f1(rr * 0.14 * k)}" fill="${c}"/>`;
    let speed = '';
    for (let i = 0; i < 8; i++) speed += `<rect x="${f1(x0 - W * (0.1 + r() * 0.4))}" y="${f1(g - (3 + r() * 16) * k)}" width="${f1(W * (0.25 + r() * 0.3))}" height="${f1(1.6 * s)}" rx="${f1(0.8 * s)}" fill="${c}" opacity="${f1(0.15 + r() * 0.3)}"/>`;
    let kerb = '';
    const kw = 18 * s;
    for (let x = 0, i = 0; x < W; x += kw, i++) kerb += `<rect x="${f1(x)}" y="${f1(g + 10 * s)}" width="${f1(kw)}" height="${f1(9 * s)}" fill="${i % 2 ? '#F4F2EC' : a}"/>`;
    const body = `M${X(99)},${Y(-4.6)} L${X(88)},${Y(-7.6)} L${X(70)},${Y(-10)} L${X(61)},${Y(-12)} L${X(53)},${Y(-11.2)} L${X(46)},${Y(-17.5)} L${X(41)},${Y(-17.5)} L${X(24)},${Y(-11)} L${X(18)},${Y(-10)} L${X(17)},${Y(-4.5)} L${X(97)},${Y(-3.6)} Z`;
    const pod = `M${X(67)},${Y(-4.4)} L${X(63)},${Y(-9.4)} L${X(36)},${Y(-9.8)} L${X(28)},${Y(-4.6)} Z`;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<text x="${f1(W / 2)}" y="${f1(g - 18 * k)}" text-anchor="middle" font-size="${f1(Math.min(W, 300) * 0.62)}" font-weight="800" fill="${ink}" opacity=".07">${esc(d.num || '08')}</text>` + speed +
      `<rect y="${f1(g)}" width="${W}" height="${f1(H - g)}" fill="#000" opacity=".3"/>` + kerb +
      `<path d="M0,${f1(g + 40 * s)} C${f1(W * 0.3)},${f1(g + 30 * s)} ${f1(W * 0.6)},${f1(g + 58 * s)} ${W},${f1(g + 44 * s)} M0,${f1(g + 50 * s)} C${f1(W * 0.3)},${f1(g + 40 * s)} ${f1(W * 0.6)},${f1(g + 68 * s)} ${W},${f1(g + 54 * s)}" fill="none" stroke="#000" stroke-width="${f1(5 * s)}" opacity=".35"/>` +
      `<ellipse cx="${X(52)}" cy="${Y(0.4)}" rx="${f1(46 * k)}" ry="${f1(1.6 * k)}" fill="#000" opacity=".45"/>` +
      `<rect x="${X(10)}" y="${Y(-4)}" width="${f1(80 * k)}" height="${f1(1.4 * k)}" fill="#1a1a1a"/>` +
      `<path d="${body}" fill="${a}"/><path d="${pod}" fill="${b}"/>` +
      `<path d="M${X(96)},${Y(-5.2)} L${X(70)},${Y(-8.6)} L${X(46)},${Y(-9)}" fill="none" stroke="${c}" stroke-width="${f1(0.9 * k)}"/>` +
      `<circle cx="${X(56)}" cy="${Y(-13.2)}" r="${f1(2.7 * k)}" fill="${c}"/><rect x="${X(56.3)}" y="${Y(-14.2)}" width="${f1(2.6 * k)}" height="${f1(1.3 * k)}" rx="${f1(0.4 * k)}" fill="#111"/>` +
      `<rect x="${X(1)}" y="${Y(-19.5)}" width="${f1(11 * k)}" height="${f1(2 * k)}" fill="${a}"/><rect x="${X(1.5)}" y="${Y(-16.6)}" width="${f1(10 * k)}" height="${f1(1.5 * k)}" fill="${b}"/>` +
      `<rect x="${X(1)}" y="${Y(-21)}" width="${f1(1.2 * k)}" height="${f1(13 * k)}" fill="#1a1a1a"/><path d="M${X(11)},${Y(-15)} L${X(19)},${Y(-10.5)}" stroke="#1a1a1a" stroke-width="${f1(1 * k)}"/>` +
      `<rect x="${X(86)}" y="${Y(-2.6)}" width="${f1(14 * k)}" height="${f1(1.2 * k)}" fill="${b}"/><rect x="${X(98.6)}" y="${Y(-6)}" width="${f1(1.2 * k)}" height="${f1(4.4 * k)}" fill="#1a1a1a"/>` +
      `<text x="${X(47)}" y="${Y(-5.6)}" text-anchor="middle" font-size="${f1(3.4 * k)}" font-weight="800" fill="${bg}">${esc(d.num || '08')}</text>` +
      wheel(14, 7.6) + wheel(80, 6.6) +
      headline(W, H, H * 0.14, d.words, ink, 0.12) + caption(W, H, ink, d.name, d.no);
  },

  /* ---------- cars ---------- */

  // a fastback coupe in front of a striped sun
  coupe(W, H, [bg, a, b, c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, g = H * 0.68, L = Math.min(W * 0.86, H * 1.05), R = Math.min(W, H) * 0.36, cx = W / 2, sy = g - R * 0.3;
    let cut = '', glints = '';
    for (let i = 0; i < 6; i++) cut += `<rect x="${f1(cx - R)}" y="${f1(sy + R * 0.05 + i * R * 0.13)}" width="${f1(2 * R)}" height="${f1((2 + i * 1.8) * s)}" fill="#000"/>`;
    for (let i = 0; i < 6; i++) glints += `<rect x="${f1(cx - R * (0.9 - i * 0.12))}" y="${f1(g + 14 * s + i * 13 * s)}" width="${f1(2 * R * (0.9 - i * 0.12))}" height="${f1(2 * s)}" rx="${f1(1 * s)}" fill="${c}" opacity="${f1(0.4 - i * 0.05)}"/>`;
    return `<defs><linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${b}"/></linearGradient>` +
      `<mask id="${u}m"><rect width="${W}" height="${H}" fill="#fff"/>${cut}</mask></defs>` +
      `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${f1(cx)}" cy="${f1(sy)}" r="${f1(R)}" fill="url(#${u}g)" mask="url(#${u}m)"/>` +
      `<rect y="${f1(g)}" width="${W}" height="${f1(H - g)}" fill="#000" opacity=".4"/>` + glints +
      car('coupe', cx, g, L / 100, a, c) +
      headline(W, H, H * 0.13, d.words, ink, 0.12) + caption(W, H, ink, d.name, d.no);
  },

  // a rounded sixties car on a big circle
  classic(W, H, [bg, a, b, c, ink], r, d) {
    const g = H * 0.66, L = Math.min(W * 0.86, H * 1.05), R = Math.min(W, H) * 0.38, cx = W / 2;
    return `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${f1(cx)}" cy="${f1(g - R * 0.55)}" r="${f1(R)}" fill="${c}"/>` +
      `<rect x="${f1(W * 0.06)}" y="${f1(g)}" width="${f1(W * 0.88)}" height="1.6" fill="${ink}" opacity=".6"/>` +
      car('classic', cx, g, L / 100, a, b) +
      headline(W, H, H * 0.84, d.words, ink, 0.11) + caption(W, H, ink, d.name, d.no);
  },

  // a boxy four-by-four in the dunes
  offroad(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, g = H * 0.7, L = Math.min(W * 0.8, H * 0.95), cx = W / 2;
    const dune = (y, amp, col, op) => {
      let p = `M0,${f1(y)}`;
      for (let x = 0; x <= W; x += W / 24) p += ` L${f1(x)},${f1(y - Math.sin((x / W) * Math.PI * 1.3 + r() * 0.2) * amp)}`;
      return `<path d="${p} L${W},${H} L0,${H} Z" fill="${col}" opacity="${op}"/>`;
    };
    return `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${f1(W * 0.72)}" cy="${f1(H * 0.3)}" r="${f1(Math.min(W, H) * 0.12)}" fill="${c}"/>` +
      dune(H * 0.56, H * 0.06, b, 0.55) + dune(H * 0.64, H * 0.05, a, 0.75) + `<rect y="${f1(g)}" width="${W}" height="${f1(H - g)}" fill="${a}"/>` +
      `<path d="M0,${f1(g + 26 * s)} C${f1(W * 0.3)},${f1(g + 18 * s)} ${f1(W * 0.7)},${f1(g + 34 * s)} ${W},${f1(g + 24 * s)}" fill="none" stroke="#000" stroke-width="${f1(3 * s)}" opacity=".18"/>` +
      car('offroad', cx, g, L / 80, ink, c) +
      headline(W, H, H * 0.14, d.words, ink, 0.12) + caption(W, H, ink, d.name, d.no);
  },

  // a technical drawing: the car in outline, its length and height, a title block
  blueprint(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, type = ['coupe', 'classic', 'offroad'][Math.floor(r() * 3)], k = Math.min(W * 0.8, H * 0.95) / 100, L = (CARS[type].len || 100) * k, x0 = W / 2 - L / 2, g = H * 0.52;
    const cl = CARS[type].len || 100, top = type === 'offroad' ? 35 : type === 'classic' ? 29 : 27.5, len = 4200 + Math.floor(r() * 600), ht = Math.round((len * top) / cl / 10) * 10;
    let grid = '';
    const step = 14 * s;
    for (let x = 0; x <= W; x += step) grid += `M${f1(x)},0 V${H} `;
    for (let y = 0; y <= H; y += step) grid += `M0,${f1(y)} H${W} `;
    const dy = g + 16 * s, xr = x0 + L + 12 * s, tick = 5 * s;
    const bx = W - 18 * s - 120 * s, by = H - 92 * s;
    return `<rect width="${W}" height="${H}" fill="${bg}"/><path d="${grid}" stroke="${b}" stroke-width=".5" opacity=".28"/>` +
      `<text x="${f1(18 * s)}" y="${f1(30 * s)}" font-size="${f1(9 * s)}" letter-spacing="${f1(2 * s)}" fill="${c}" opacity=".8">SIDE ELEVATION</text>` +
      car(type, W / 2, g, k, 'none', c, true) +
      `<rect x="${f1(x0)}" y="${f1(g)}" width="${f1(L)}" height=".8" fill="${c}" opacity=".6"/>` +
      `<g stroke="${a}" stroke-width="${f1(0.9 * s)}"><path d="M${f1(x0)},${f1(dy)} H${f1(x0 + L)} M${f1(x0)},${f1(dy - tick)} v${f1(2 * tick)} M${f1(x0 + L)},${f1(dy - tick)} v${f1(2 * tick)}"/>` +
      `<path d="M${f1(xr)},${f1(g)} V${f1(g - top * k)} M${f1(xr - tick)},${f1(g)} h${f1(2 * tick)} M${f1(xr - tick)},${f1(g - top * k)} h${f1(2 * tick)}"/></g>` +
      `<text x="${f1(W / 2)}" y="${f1(dy + 13 * s)}" text-anchor="middle" font-size="${f1(9 * s)}" fill="${a}">${thousands(len)} mm</text>` +
      `<text x="${f1(xr + 5 * s)}" y="${f1(g - (top * k) / 2)}" font-size="${f1(9 * s)}" fill="${a}" transform="rotate(-90 ${f1(xr + 5 * s)} ${f1(g - (top * k) / 2)})" text-anchor="middle" dy="${f1(6 * s)}">${thousands(ht)} mm</text>` +
      `<g fill="none" stroke="${c}" stroke-width="${f1(0.9 * s)}"><rect x="${f1(bx)}" y="${f1(by)}" width="${f1(120 * s)}" height="${f1(62 * s)}"/><path d="M${f1(bx)},${f1(by + 36 * s)} h${f1(120 * s)} M${f1(bx + 60 * s)},${f1(by + 36 * s)} v${f1(26 * s)}"/></g>` +
      `<text x="${f1(bx + 8 * s)}" y="${f1(by + 25 * s)}" font-size="${f1(Math.min(15 * s, (104 * s) / (d.words.length * 0.6)))}" font-weight="800" fill="${ink}">${esc(d.words)}</text>` +
      `<text x="${f1(bx + 8 * s)}" y="${f1(by + 53 * s)}" font-size="${f1(7.5 * s)}" letter-spacing="${f1(1 * s)}" fill="${c}" opacity=".8">SCALE 1:20</text>` +
      `<text x="${f1(bx + 68 * s)}" y="${f1(by + 53 * s)}" font-size="${f1(7.5 * s)}" letter-spacing="${f1(1 * s)}" fill="${c}" opacity=".8">SHEET 1 OF 1</text>` +
      caption(W, H, ink, d.name, d.no);
  },

  /* ---------- bikes ---------- */

  cafe(W, H, pal, r, d) { return ride(W, H, pal, d, 'cafe'); },
  cruiser(W, H, pal, r, d) { return ride(W, H, pal, d, 'cruiser'); },
  scrambler(W, H, pal, r, d) { return ride(W, H, pal, d, 'scrambler'); },

  // a mountain pass from above: hairpins stacked up the slope, contour lines, the height at the top
  switchback(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, legs = 6, y0 = H * 0.86, y1 = H * 0.24, step = (y0 - y1) / legs, R = step / 2;
    const xl = W / 2 - Math.min(W * 0.32, 110 * s * 1.4), xr = W / 2 + Math.min(W * 0.32, 110 * s * 1.4);
    let contours = '';
    for (let j = 0; j < 14; j++) {
      const y = H * 0.12 + j * H * 0.065, amp = 6 + r() * 10, ph = r() * 6;
      let p = `M0,${f1(y)}`;
      for (let x = 0; x <= W; x += W / 30) p += ` L${f1(x)},${f1(y + Math.sin((x / W) * Math.PI * 2 + ph) * amp)}`;
      contours += `<path d="${p}"/>`;
    }
    let road = `M${f1(W / 2)},${H} L${f1(xl)},${f1(y0)}`, y = y0;
    for (let i = 0; i < legs; i++) {
      const right = i % 2 === 0, xe = right ? xr : xl;
      road += ` L${f1(xe)},${f1(y - step * 0.12)} A${f1(R * 0.94)},${f1(R * 0.94)} 0 0 ${right ? 0 : 1} ${f1(xe)},${f1(y - step * 0.12 - 2 * R * 0.94)}`;
      y -= step;
    }
    road += ` L${f1(W / 2)},${f1(y - step * 0.6)}`;
    const alt = 4200 + Math.floor(r() * 1400);
    return `<rect width="${W}" height="${H}" fill="${bg}"/><g fill="none" stroke="${c}" stroke-width=".8" opacity=".22">${contours}</g>` +
      `<path d="${road}" fill="none" stroke="${c}" stroke-width="${f1(12 * s)}" stroke-linejoin="round"/>` +
      `<path d="${road}" fill="none" stroke="#2B2B30" stroke-width="${f1(9 * s)}" stroke-linejoin="round"/>` +
      `<path d="${road}" fill="none" stroke="${b}" stroke-width="${f1(0.9 * s)}" stroke-dasharray="${f1(4 * s)} ${f1(4 * s)}"/>` +
      `<circle cx="${f1(xr - 30 * s)}" cy="${f1(y0 - step * 0.12 - 1 * s)}" r="${f1(3.4 * s)}" fill="${a}"/>` +
      headline(W, H, H * 0.1, d.words, ink, 0.11) +
      `<text x="${f1(W / 2)}" y="${f1(H * 0.1 + 18 * s)}" text-anchor="middle" font-size="${f1(10 * s)}" letter-spacing="${f1(2.4 * s)}" fill="${a}">${thousands(alt)} M ABOVE SEA LEVEL</text>` +
      caption(W, H, ink, d.name, d.no);
  },

  /* ---------- gym ---------- */

  // a loaded dumbbell at an angle
  dumbbell(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, cx = W / 2, cy = H * 0.36, L = Math.min(W * 0.86, H * 0.9), hw = L * 0.4, hh = L * 0.05;
    let knurl = '';
    for (let x = cx - hw / 2 + 4 * s; x < cx + hw / 2 - 2 * s; x += 3 * s) knurl += `<rect x="${f1(x)}" y="${f1(cy - hh / 2)}" width="${f1(1 * s)}" height="${f1(hh)}" fill="#000" opacity=".18"/>`;
    const side = (dir) => {
      let out = `<rect x="${f1(dir > 0 ? cx + hw / 2 : cx - hw / 2 - L * 0.035)}" y="${f1(cy - L * 0.06)}" width="${f1(L * 0.035)}" height="${f1(L * 0.12)}" rx="${f1(2 * s)}" fill="#2B2B30"/>`;
      [[0.42, a], [0.34, a], [0.25, b]].forEach(([h, col], i) => {
        const w = L * 0.05, x = dir > 0 ? cx + hw / 2 + L * 0.04 + i * (w + 2 * s) : cx - hw / 2 - L * 0.04 - (i + 1) * w - i * 2 * s;
        out += `<rect x="${f1(x)}" y="${f1(cy - (L * h) / 2)}" width="${f1(w)}" height="${f1(L * h)}" rx="${f1(4 * s)}" fill="${col}"/>` +
          `<rect x="${f1(x + w * 0.35)}" y="${f1(cy - (L * h) / 2 + 4 * s)}" width="${f1(w * 0.3)}" height="${f1(L * h - 8 * s)}" rx="${f1(2 * s)}" fill="#000" opacity=".16"/>`;
      });
      return out;
    };
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<g transform="rotate(-16 ${f1(cx)} ${f1(cy)})"><rect x="${f1(cx - hw / 2)}" y="${f1(cy - hh / 2)}" width="${f1(hw)}" height="${f1(hh)}" rx="${f1(hh / 2)}" fill="${c}"/>${knurl}${side(1)}${side(-1)}</g>` +
      wordStack(W, H, d.words.split(' '), (i) => (i ? a : ink), () => '', H * 0.6, H * 0.1) + caption(W, H, ink, d.name, d.no);
  },

  // competition plates leaning together, each with its weight
  plates(W, H, [bg, , , c, ink], r, d) {
    const s = Math.min(W, 300) / 300, R = Math.min(W, H) * 0.27, cx = W / 2, cy = H * 0.42;
    const plate = (x, y, rr, col, kg) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${col}"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr * 0.86)}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="${f1(2 * s)}"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr * 0.42)}" fill="#000" opacity=".2"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr * 0.33)}" fill="#D9D6CF"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr * 0.13)}" fill="${bg}"/>` +
      `<text x="${f1(x)}" y="${f1(y - rr * 0.56)}" text-anchor="middle" font-size="${f1(rr * 0.17)}" font-weight="800" letter-spacing="${f1(rr * 0.01)}" fill="#fff">${kg} KG</text>`;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<ellipse cx="${f1(cx)}" cy="${f1(cy + R * 1.12)}" rx="${f1(R * 1.5)}" ry="${f1(R * 0.12)}" fill="#000" opacity=".3"/>` +
      plate(cx + R * 0.55, cy - R * 0.12, R * 0.86, '#1B6FD8', 20) + plate(cx - R * 0.5, cy - R * 0.02, R * 0.94, '#D7263D', 25) + plate(cx + R * 0.15, cy + R * 0.32, R * 0.74, '#F2B830', 15) +
      headline(W, H, H * 0.87, d.words, ink, 0.13) + caption(W, H, ink, d.name, d.no);
  },

  // a kettlebell with its weight cast on the front
  kettlebell(W, H, [bg, a, , c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, R = Math.min(W, H) * 0.29, cx = W / 2, cy = H * 0.5;
    return `<defs><radialGradient id="${u}k" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient></defs>` +
      `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 1.6)}" fill="${c}" opacity=".07"/>` +
      `<path d="M${f1(cx - R * 0.56)},${f1(cy - R * 0.6)} C${f1(cx - R * 0.62)},${f1(cy - R * 1.62)} ${f1(cx + R * 0.62)},${f1(cy - R * 1.62)} ${f1(cx + R * 0.56)},${f1(cy - R * 0.6)}" fill="none" stroke="${a}" stroke-width="${f1(R * 0.22)}" stroke-linecap="round"/>` +
      `<rect x="${f1(cx - R * 0.56)}" y="${f1(cy + R * 0.7)}" width="${f1(R * 1.12)}" height="${f1(R * 0.26)}" rx="${f1(4 * s)}" fill="${a}"/>` +
      `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="${a}"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="url(#${u}k)"/>` +
      `<text x="${f1(cx)}" y="${f1(cy + R * 0.22)}" text-anchor="middle" font-size="${f1(R * 0.62)}" font-weight="800" fill="${bg}">${esc(d.num || '24')}</text>` +
      `<text x="${f1(cx)}" y="${f1(cy + R * 0.48)}" text-anchor="middle" font-size="${f1(R * 0.16)}" font-weight="700" letter-spacing="${f1(R * 0.04)}" fill="${bg}">KG</text>` +
      headline(W, H, H * 0.12, d.words, ink, 0.12) + caption(W, H, ink, d.name, d.no);
  },

  /* ---------- gaming ---------- */

  // a game controller, no maker's shape or symbols
  controller(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, L = Math.min(W * 0.84, H * 0.9), k = L / 100, cx = W / 2, cy = H * 0.42;
    let rings = '';
    for (let i = 1; i <= 6; i++) rings += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(L * 0.14 * i)}" fill="none" stroke="${c}" stroke-width="${f1(1 * s)}" opacity="${f1(0.22 - i * 0.025)}"/>`;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` + rings +
      `<g transform="translate(${f1(cx - 50 * k)} ${f1(cy - 31 * k)}) scale(${k.toFixed(3)}) rotate(-10 50 31)">` +
      `<path d="M22,2 C10,2 2,12 3,28 C4,46 8,62 19,62 C27,62 31,52 37,47 L63,47 C69,52 73,62 81,62 C92,62 96,46 97,28 C98,12 90,2 78,2 Z" fill="${a}"/>` +
      `<path d="M22,2 C14,2 8,6 6,12 L94,12 C92,6 86,2 78,2 Z" fill="#000" opacity=".14"/>` +
      `<rect x="19.6" y="15.5" width="8.8" height="17" rx="1.6" fill="#1A1A1E"/><rect x="15.5" y="19.6" width="17" height="8.8" rx="1.6" fill="#1A1A1E"/>` +
      [[76, 15, b], [83, 22, c], [76, 29, ink], [69, 22, bg]].map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r="3.8" fill="${f}" stroke="#000" stroke-opacity=".25" stroke-width=".6"/>`).join('') +
      [37, 63].map((x) => `<circle cx="${x}" cy="35" r="7.2" fill="#1A1A1E"/><circle cx="${x}" cy="35" r="4.6" fill="#2B2B30"/>`).join('') +
      `<rect x="41" y="18" width="6" height="2.6" rx="1.3" fill="#1A1A1E"/><rect x="53" y="18" width="6" height="2.6" rx="1.3" fill="#1A1A1E"/><rect x="42" y="7.5" width="16" height="1.8" rx=".9" fill="${c}" opacity=".85"/></g>` +
      headline(W, H, H * 0.86, d.words, ink, 0.13) + caption(W, H, ink, d.name, d.no);
  },

  // a pixel creature made from the design's seed, a score, a health bar and scanlines
  pixel(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, cell = Math.min(W, H) * 0.05, cols = 11, rows = 8, cx = W / 2, cy = H * 0.44;
    // a body that fills toward the middle, two eyes, legs on the last row
    const half = Array.from({ length: rows }, (_, y) => Array.from({ length: 6 }, (_, x) => {
      if (y === 3 && x === 3) return 0;
      if (y === rows - 1) return x % 2 === 0 && r() < 0.8 ? 1 : 0;
      if (y >= 2 && y <= 5 && x >= 2) return 1;
      return r() < (y === 0 ? 0.35 : 0.55) - (5 - x) * 0.04 ? 1 : 0;
    }));
    let sprite = '';
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (!half[y][x < 6 ? x : 10 - x]) continue;
      const X = cx - (cols / 2) * cell + x * cell, Y = cy - (rows / 2) * cell + y * cell;
      sprite += `<rect x="${f1(X + cell * 0.18)}" y="${f1(Y + cell * 0.18)}" width="${f1(cell)}" height="${f1(cell)}" fill="${b}" opacity=".55"/><rect x="${f1(X)}" y="${f1(Y)}" width="${f1(cell)}" height="${f1(cell)}" fill="${a}"/>`;
    }
    let ground = '', stars = '', hp = '', scan = '';
    for (let x = 0; x < W; x += cell * 1.1) ground += `<rect x="${f1(x)}" y="${f1(H * 0.66)}" width="${f1(cell)}" height="${f1(cell)}" fill="${c}" opacity=".85"/>`;
    for (let i = 0; i < 26 * (W / 300); i++) stars += `<rect x="${f1(r() * W)}" y="${f1(H * 0.14 + r() * H * 0.48)}" width="${f1(2.4 * s)}" height="${f1(2.4 * s)}" fill="${ink}" opacity="${f1(0.25 + r() * 0.5)}"/>`;
    const lives = 4 + Math.floor(r() * 6);
    for (let i = 0; i < 10; i++) hp += `<rect x="${f1(W * 0.06 + 20 * s + i * 9 * s)}" y="${f1(H * 0.72)}" width="${f1(7 * s)}" height="${f1(9 * s)}" fill="${i < lives ? b : ink}" opacity="${i < lives ? 1 : 0.2}"/>`;
    for (let y = 0; y < H; y += 3 * s) scan += `M0,${f1(y)} H${W} `;
    const score = String(Math.floor(r() * 99999) * 10).padStart(6, '0'), hi = String(100000 + Math.floor(r() * 899999)).padStart(6, '0');
    const small = (x, y, t, anchor = 'start') => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" font-size="${f1(10 * s)}" font-weight="700" letter-spacing="${f1(2 * s)}" fill="${ink}">${t}</text>`;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` + stars + sprite + ground +
      small(W * 0.06, H * 0.08, `SCORE ${score}`) + small(W * 0.94, H * 0.08, `HI ${hi}`, 'end') +
      small(W * 0.06, H * 0.72 + 8 * s, 'HP') + hp +
      headline(W, H, H * 0.86, d.words, ink, 0.12) +
      `<path d="${scan}" stroke="#000" stroke-width="${f1(1 * s)}" opacity=".12"/>` + caption(W, H, ink, d.name, d.no);
  },

  /* ---------- anime-style scenes, no characters ---------- */

  // a big summer sky: a tall cloud, power lines and rooftops
  skyline(W, H, [bg, a, b, c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, base = H * 0.5, ccx = W * (0.38 + r() * 0.24), cw = Math.min(W * 0.7, 230 * s * 1.3), roof = H * 0.8, dark = '#1A1626';
    let puffs = '';
    for (let i = 0; i < 11; i++) {
      const t = i / 10, rr = cw * (0.1 + Math.sin(t * Math.PI) * 0.16 + r() * 0.04);
      puffs += `<circle cx="${f1(ccx - cw / 2 + t * cw)}" cy="${f1(base - rr * 0.7 - Math.sin(t * Math.PI) * cw * 0.25)}" r="${f1(rr)}"/>`;
    }
    const poles = W > H ? [0.12, 0.42, 0.72, 0.95] : [0.16, 0.86];
    let wires = '', posts = '';
    const tops = poles.map((p, i) => [W * p, H * (0.28 + (i % 2) * 0.04)]);
    for (let w = 0; w < 3; w++) {
      const pts2 = [[-10, H * (0.36 + w * 0.03)], ...tops.map(([x, y]) => [x, y + w * 9 * s]), [W + 10, H * (0.33 + w * 0.03)]];
      for (let i = 0; i < pts2.length - 1; i++) {
        const [x0, y0] = pts2[i], [x1, y1] = pts2[i + 1];
        wires += `M${f1(x0)},${f1(y0)} Q${f1((x0 + x1) / 2)},${f1(Math.max(y0, y1) + 22 * s)} ${f1(x1)},${f1(y1)} `;
      }
    }
    tops.forEach(([x, y]) => {
      posts += `<rect x="${f1(x - 2.6 * s)}" y="${f1(y - 6 * s)}" width="${f1(5.2 * s)}" height="${f1(roof - y + 10 * s)}" fill="${dark}"/>` +
        `<rect x="${f1(x - 22 * s)}" y="${f1(y - 2 * s)}" width="${f1(44 * s)}" height="${f1(3 * s)}" fill="${dark}"/><rect x="${f1(x - 16 * s)}" y="${f1(y + 7 * s)}" width="${f1(32 * s)}" height="${f1(2.6 * s)}" fill="${dark}"/>`;
    });
    let roofs = '', lit = '';
    for (let x = -10; x < W; ) {
      const w = (30 + r() * 50) * s, h = (16 + r() * 40) * s;
      roofs += `<rect x="${f1(x)}" y="${f1(roof - h)}" width="${f1(w + 1)}" height="${f1(H - roof + h)}"/>`;
      if (r() < 0.6) lit += `<rect x="${f1(x + w * 0.3)}" y="${f1(roof - h + 8 * s)}" width="${f1(5 * s)}" height="${f1(4 * s)}"/>`;
      x += w;
    }
    return `<defs><linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>` +
      `<clipPath id="${u}c"><rect width="${W}" height="${f1(base)}"/></clipPath></defs>` +
      `<rect width="${W}" height="${H}" fill="url(#${u}k)"/>` +
      `<g clip-path="url(#${u}c)" fill="#fff" opacity=".93">${puffs}</g><ellipse cx="${f1(ccx)}" cy="${f1(base - 4 * s)}" rx="${f1(cw * 0.48)}" ry="${f1(6 * s)}" fill="${a}" opacity=".25"/>` +
      `<path d="${wires}" fill="none" stroke="${dark}" stroke-width="${f1(1.1 * s)}"/>` + posts +
      `<g fill="${dark}">${roofs}</g><g fill="${c}" opacity=".85">${lit}</g>` +
      headline(W, H, H * 0.91, d.words, ink, 0.09) + caption(W, H, ink, d.name, d.no);
  },

  // a vermilion gate standing in still water at sunset
  torii(W, H, [bg, a, b, c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, cx = W / 2, sea = H * 0.66, G = Math.min(W * 0.66, H * 0.5), top = sea - G * 0.66, red = '#D8432E', dark = '#1A1626';
    const gate = `<rect x="${f1(cx - G * 0.36)}" y="${f1(top)}" width="${f1(G * 0.07)}" height="${f1(sea - top)}" fill="${red}"/><rect x="${f1(cx + G * 0.29)}" y="${f1(top)}" width="${f1(G * 0.07)}" height="${f1(sea - top)}" fill="${red}"/>` +
      `<path d="M${f1(cx - G * 0.58)},${f1(top - G * 0.12)} Q${f1(cx)},${f1(top + G * 0.0)} ${f1(cx + G * 0.58)},${f1(top - G * 0.12)} L${f1(cx + G * 0.52)},${f1(top + G * 0.01)} Q${f1(cx)},${f1(top + G * 0.08)} ${f1(cx - G * 0.52)},${f1(top + G * 0.01)} Z" fill="${dark}"/>` +
      `<rect x="${f1(cx - G * 0.5)}" y="${f1(top + G * 0.02)}" width="${f1(G)}" height="${f1(G * 0.06)}" fill="${red}"/>` +
      `<rect x="${f1(cx - G * 0.44)}" y="${f1(top + G * 0.2)}" width="${f1(G * 0.88)}" height="${f1(G * 0.05)}" fill="${red}"/>` +
      `<rect x="${f1(cx - G * 0.03)}" y="${f1(top + G * 0.08)}" width="${f1(G * 0.06)}" height="${f1(G * 0.12)}" fill="${red}"/>`;
    let ripples = '';
    for (let i = 0; i < 9; i++) ripples += `<rect x="${f1(cx - (G * (0.2 + r() * 0.5)) / 2 + (r() - 0.5) * G * 0.3)}" y="${f1(sea + 8 * s + i * ((H - sea - 40 * s) / 9))}" width="${f1(G * (0.2 + r() * 0.5))}" height="${f1(1.6 * s)}" rx="${f1(0.8 * s)}" fill="${c}" opacity=".45"/>`;
    let ridge = `M0,${f1(sea)}`;
    for (let x = 0; x <= W; x += W / 8) ridge += ` L${f1(x)},${f1(sea - H * 0.04 - r() * H * 0.07)}`;
    return `<defs><linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${b}"/></linearGradient>` +
      `<clipPath id="${u}w"><rect y="${f1(sea)}" width="${W}" height="${f1(H - sea)}"/></clipPath></defs>` +
      `<rect width="${W}" height="${H}" fill="url(#${u}k)"/><circle cx="${f1(cx)}" cy="${f1(top + G * 0.1)}" r="${f1(G * 0.42)}" fill="${c}"/>` +
      `<path d="${ridge} L${W},${f1(sea)} Z" fill="${dark}" opacity=".45"/>` +
      `<rect y="${f1(sea)}" width="${W}" height="${f1(H - sea)}" fill="${bg}"/>` +
      `<g clip-path="url(#${u}w)" opacity=".26"><g transform="translate(0 ${f1(2 * sea)}) scale(1 -1)">${gate}</g></g>` + gate + ripples +
      headline(W, H, H * 0.12, d.words, ink, 0.1) + caption(W, H, ink, d.name, d.no);
  },

  // a cherry branch across the moon, petals falling
  blossom(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, dark = '#1A1626';
    const P = [[-6, H * 0.1], [W * 0.32, H * 0.06], [W * 0.42, H * 0.34], [W * 0.84, H * 0.36]];
    const at = (t) => [0, 1].map((k) => (1 - t) ** 3 * P[0][k] + 3 * (1 - t) ** 2 * t * P[1][k] + 3 * (1 - t) * t * t * P[2][k] + t ** 3 * P[3][k]);
    let twigs = '', flowers = '', petals = '';
    [0.3, 0.55, 0.78].forEach((t, i) => {
      const [x, y] = at(t), dx = (i % 2 ? 1 : -0.6) * 40 * s, dy = (i % 2 ? -1 : 1) * 34 * s;
      twigs += `<path d="M${f1(x)},${f1(y)} Q${f1(x + dx * 0.4)},${f1(y + dy * 0.8)} ${f1(x + dx)},${f1(y + dy)}" fill="none" stroke="${dark}" stroke-width="${f1(2.4 * s)}" stroke-linecap="round"/>`;
    });
    const flower = (x, y, p) => {
      let f = '';
      for (let k = 0; k < 5; k++) { const t = (k / 5) * Math.PI * 2 + 0.3; f += `<circle cx="${f1(x + p * 0.9 * Math.cos(t))}" cy="${f1(y + p * 0.9 * Math.sin(t))}" r="${f1(p)}"/>`; }
      return `<g fill="${b}">${f}</g><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(p * 0.45)}" fill="${a}"/>`;
    };
    for (let i = 0; i < 24; i++) {
      const [x, y] = at(0.12 + r() * 0.88);
      flowers += flower(x + (r() - 0.5) * 34 * s, y + (r() - 0.5) * 30 * s, (3.4 + r() * 3) * s);
    }
    for (let i = 0; i < 16; i++) {
      const x = r() * W, y = H * 0.42 + r() * H * 0.4;
      petals += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(3.6 * s)}" ry="${f1(2 * s)}" fill="${b}" opacity="${f1(0.5 + r() * 0.4)}" transform="rotate(${Math.floor(r() * 180)} ${f1(x)} ${f1(y)})"/>`;
    }
    return `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${f1(W * 0.62)}" cy="${f1(H * 0.36)}" r="${f1(Math.min(W, H) * 0.26)}" fill="${c}" opacity=".95"/>` +
      `<path d="M${P.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ').replace(' ', ' C')}" fill="none" stroke="${dark}" stroke-width="${f1(6 * s)}" stroke-linecap="round"/>` +
      twigs + flowers + petals +
      headline(W, H, H * 0.88, d.words, ink, 0.11) + caption(W, H, ink, d.name, d.no);
  },

  // a bowl of ramen from above
  ramen(W, H, [bg, a, , c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, R = Math.min(W, H) * 0.36, cx = W / 2, cy = H * 0.44, br = R * 0.84;
    let noodles = '', onions = '';
    for (let i = 0; i < 9; i++) {
      const y = cy - br * 0.55 + i * br * 0.14, ph = r() * 6;
      let p = `M${f1(cx - br)},${f1(y)}`;
      for (let x = -br; x <= br; x += br / 10) p += ` L${f1(cx + x)},${f1(y + Math.sin(x / (br * 0.18) + ph) * br * 0.05)}`;
      noodles += `<path d="${p}"/>`;
    }
    for (let i = 0; i < 14; i++) onions += `<circle cx="${f1(cx + (r() - 0.5) * br * 1.4)}" cy="${f1(cy + (r() - 0.5) * br * 1.4)}" r="${f1(R * 0.035)}"/>`;
    const egg = (x, y) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(R * 0.2)}" ry="${f1(R * 0.16)}" fill="#FBF7EE"/><circle cx="${f1(x + R * 0.02)}" cy="${f1(y)}" r="${f1(R * 0.09)}" fill="#F59E1B"/>`;
    const naruto = (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R * 0.12)}" fill="#FBF7EE"/><path d="M${f1(x)},${f1(y)} m${f1(-R * 0.02)},0 a${f1(R * 0.03)},${f1(R * 0.03)} 0 1 1 ${f1(R * 0.05)},0 a${f1(R * 0.06)},${f1(R * 0.06)} 0 1 1 ${f1(-R * 0.1)},0 a${f1(R * 0.085)},${f1(R * 0.085)} 0 1 1 ${f1(R * 0.15)},0" fill="none" stroke="#F06A9A" stroke-width="${f1(R * 0.018)}"/>`;
    const pork = (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R * 0.19)}" fill="#B5653A"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R * 0.16)}" fill="none" stroke="#F0C9A0" stroke-width="${f1(R * 0.025)}"/>`;
    return `<defs><radialGradient id="${u}b" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#EDB06C"/><stop offset="1" stop-color="#C9773A"/></radialGradient>` +
      `<clipPath id="${u}c"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(br)}"/></clipPath></defs>` +
      `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${f1(cx + 6 * s)}" cy="${f1(cy + 8 * s)}" r="${f1(R)}" fill="#000" opacity=".3"/>` +
      `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="${a}"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 0.93)}" fill="none" stroke="${c}" stroke-width="${f1(2 * s)}" stroke-dasharray="${f1(3 * s)} ${f1(5 * s)}" opacity=".6"/>` +
      `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(br)}" fill="url(#${u}b)"/>` +
      `<g clip-path="url(#${u}c)"><g fill="none" stroke="#F6D98B" stroke-width="${f1(3.4 * s)}" stroke-linecap="round">${noodles}</g>` +
      pork(cx - br * 0.4, cy + br * 0.3) + pork(cx - br * 0.12, cy + br * 0.52) + egg(cx + br * 0.32, cy - br * 0.32) + egg(cx + br * 0.52, cy - br * 0.02) +
      naruto(cx + br * 0.25, cy + br * 0.45) + `<g fill="none" stroke="#5FAD56" stroke-width="${f1(R * 0.02)}">${onions}</g></g>` +
      `<rect x="${f1(cx - br * 0.92)}" y="${f1(cy - br * 0.62)}" width="${f1(R * 0.3)}" height="${f1(R * 0.62)}" fill="#1F2A1E" transform="rotate(-14 ${f1(cx - br * 0.8)} ${f1(cy - br * 0.3)})"/>` +
      `<g transform="rotate(32 ${f1(cx)} ${f1(cy)})"><rect x="${f1(cx - R * 0.1)}" y="${f1(cy - R * 1.25)}" width="${f1(R * 0.05)}" height="${f1(R * 1.5)}" rx="${f1(R * 0.02)}" fill="#D9B07C"/><rect x="${f1(cx + R * 0.02)}" y="${f1(cy - R * 1.22)}" width="${f1(R * 0.05)}" height="${f1(R * 1.5)}" rx="${f1(R * 0.02)}" fill="#D9B07C"/></g>` +
      headline(W, H, H * 0.88, d.words, ink, 0.11) + caption(W, H, ink, d.name, d.no);
  },

  /* ---------- movies & series ---------- */

  // a cinema ticket: the big line, row, seat and show, and a torn stub
  ticket(W, H, [bg, a, b, c, ink], r, d) {
    const tw = Math.min(W * 0.84, W > H ? H * 1.4 : H * 0.62), s = tw / 252, cx = W / 2, cy = H * (W > H ? 0.47 : 0.44), th = tw * 0.46, x0 = cx - tw / 2, y0 = cy - th / 2, stub = x0 + tw * 0.74, nr = th * 0.1;
    const shape = `M${f1(x0)},${f1(y0)} H${f1(x0 + tw)} V${f1(cy - nr)} A${f1(nr)},${f1(nr)} 0 0 0 ${f1(x0 + tw)},${f1(cy + nr)} V${f1(y0 + th)} H${f1(x0)} V${f1(cy + nr)} A${f1(nr)},${f1(nr)} 0 0 0 ${f1(x0)},${f1(cy - nr)} Z`;
    const main = tw * 0.74, fs = Math.min(26 * s, (main * 0.84) / (d.words.length * 0.58));
    const row = 'ABCDEFGHJK'[Math.floor(r() * 10)], seat = 1 + Math.floor(r() * 24), show = ['12:15 PM', '3:30 PM', '6:45 PM', '9:30 PM'][Math.floor(r() * 4)], serial = String(Math.floor(r() * 9000) + 1000);
    const col = (x, label, val) => `<text x="${f1(x)}" y="${f1(y0 + th * 0.72)}" font-size="${f1(7 * s)}" letter-spacing="${f1(1.4 * s)}" fill="${bg}" opacity=".6">${label}</text>` +
      `<text x="${f1(x)}" y="${f1(y0 + th * 0.88)}" font-size="${f1(12 * s)}" font-weight="800" fill="${bg}">${esc(val)}</text>`;
    let rays = '';
    for (let i = 0; i < 9; i++) rays += `<polygon points="${pts([[cx, -20], [cx - W * 0.9 + i * W * 0.22, H], [cx - W * 0.8 + i * W * 0.22, H]])}" fill="${c}" opacity=".05"/>`;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` + rays +
      `<g transform="rotate(-7 ${f1(cx)} ${f1(cy)})"><path d="${shape}" fill="#000" opacity=".3" transform="translate(${f1(5 * s)} ${f1(7 * s)})"/><path d="${shape}" fill="${c}"/>` +
      `<rect x="${f1(x0 + 8 * s)}" y="${f1(y0 + 8 * s)}" width="${f1(stub - x0 - 16 * s)}" height="${f1(th - 16 * s)}" fill="none" stroke="${a}" stroke-width="${f1(1.2 * s)}"/>` +
      `<path d="M${f1(stub)},${f1(y0 + 4 * s)} V${f1(y0 + th - 4 * s)}" stroke="${bg}" stroke-width="${f1(1.2 * s)}" stroke-dasharray="${f1(3 * s)} ${f1(3 * s)}" opacity=".5"/>` +
      `<text x="${f1(x0 + main / 2)}" y="${f1(y0 + th * 0.26)}" text-anchor="middle" font-size="${f1(7.5 * s)}" letter-spacing="${f1(2.6 * s)}" fill="${a}">SCREEN ${1 + Math.floor(r() * 4)}</text>` +
      `<text x="${f1(x0 + main / 2)}" y="${f1(y0 + th * 0.5)}" text-anchor="middle" font-size="${f1(fs)}" font-weight="800" fill="${bg}">${esc(d.words)}</text>` +
      col(x0 + main * 0.14, 'ROW', row) + col(x0 + main * 0.4, 'SEAT', String(seat)) + col(x0 + main * 0.64, 'SHOW', show) +
      `<text x="${f1(stub + (tw - (stub - x0)) / 2)}" y="${f1(cy)}" text-anchor="middle" font-size="${f1(9 * s)}" font-weight="800" letter-spacing="${f1(1.6 * s)}" fill="${a}" transform="rotate(-90 ${f1(stub + (tw - (stub - x0)) / 2)} ${f1(cy)})">No. ${serial}</text></g>` +
      caption(W, H, ink, d.name, d.no);
  },

  // a striped bucket of popcorn
  popcorn(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, cx = W / 2, bw = Math.min(W * 0.56, H * 0.42), bb = bw * 0.72, top = H * 0.42, bot = top + bw * 0.95;
    let stripes = '';
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      stripes += `<polygon points="${pts([[cx - bw / 2 + t0 * bw, top], [cx - bw / 2 + t1 * bw, top], [cx - bb / 2 + t1 * bb, bot], [cx - bb / 2 + t0 * bb, bot]])}" fill="${i % 2 ? '#F7F3EA' : a}"/>`;
    }
    let corn = '';
    for (let i = 0; i < 46; i++) {
      const t = r(), x = cx - bw * 0.52 + t * bw * 1.04, h = Math.sin(t * Math.PI) * bw * 0.32 + r() * bw * 0.08, y = top - h * r() - 4 * s, rr = (7 + r() * 6) * s;
      corn += `<circle cx="${f1(x + 2 * s)}" cy="${f1(y + 2 * s)}" r="${f1(rr)}" fill="#E8C779"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="#FFF3D1"/>`;
    }
    for (let i = 0; i < 6; i++) {
      const x = cx + (r() - 0.5) * W * 0.8, y = H * 0.12 + r() * H * 0.18;
      corn += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1((5 + r() * 4) * s)}" fill="#FFF3D1"/>`;
    }
    let dots = '';
    for (let y = 10 * s; y < H; y += 16 * s) for (let x = ((y / (16 * s)) % 2) * 8 * s; x < W; x += 16 * s) dots += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.4 * s)}"/>`;
    return `<rect width="${W}" height="${H}" fill="${bg}"/><g fill="${c}" opacity=".1">${dots}</g>` + corn + stripes +
      `<rect x="${f1(cx - bw / 2 - 5 * s)}" y="${f1(top - 4 * s)}" width="${f1(bw + 10 * s)}" height="${f1(10 * s)}" rx="${f1(3 * s)}" fill="#F7F3EA"/>` +
      `<ellipse cx="${f1(cx)}" cy="${f1(bot + 4 * s)}" rx="${f1(bb * 0.6)}" ry="${f1(5 * s)}" fill="#000" opacity=".3"/>` +
      headline(W, H, H * 0.9, d.words, ink, 0.12) + caption(W, H, ink, d.name, d.no);
  },

  // a clapperboard, its stick open
  clapper(W, H, [bg, a, b, c, ink], r, d) {
    const s = Math.min(W, 300) / 300, cx = W / 2, bw = Math.min(W * 0.74, H * 0.54), bh = bw * 0.72, x0 = cx - bw / 2, y0 = H * 0.3, slate = '#1C1C22', chalk = '#EDEBE6';
    const bar = (y, h) => {
      let out = `<rect x="${f1(x0)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(h)}" fill="${slate}"/>`;
      for (let i = 0; i < 7; i++) { const x = x0 + i * bw * 0.16; out += `<polygon points="${pts([[x + h * 0.6, y], [x + bw * 0.08 + h * 0.6, y], [x + bw * 0.08, y + h], [x, y + h]])}" fill="${chalk}"/>`; }
      return out;
    };
    const lab = (x, y, t, v) => `<text x="${f1(x)}" y="${f1(y)}" font-size="${f1(7 * s)}" letter-spacing="${f1(1.6 * s)}" fill="${chalk}" opacity=".6">${t}</text>` +
      `<text x="${f1(x)}" y="${f1(y + 20 * s)}" font-size="${f1(17 * s)}" font-weight="800" fill="${chalk}">${esc(v)}</text>`;
    const h = bh * 0.14;
    return `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${f1(cx)}" cy="${f1(y0 + bh * 0.4)}" r="${f1(bw * 0.78)}" fill="${a}" opacity=".18"/>` +
      `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(bw)}" height="${f1(bh)}" rx="${f1(3 * s)}" fill="${slate}"/>` + bar(y0, h) +
      `<g transform="rotate(-16 ${f1(x0)} ${f1(y0 - 2 * s)})">${bar(y0 - h - 3 * s, h)}</g>` +
      `<g stroke="${chalk}" stroke-width="${f1(1 * s)}" opacity=".45"><path d="M${f1(x0 + 8 * s)},${f1(y0 + h + bh * 0.24)} H${f1(x0 + bw - 8 * s)} M${f1(x0 + 8 * s)},${f1(y0 + h + bh * 0.52)} H${f1(x0 + bw - 8 * s)} M${f1(x0 + bw / 3)},${f1(y0 + h + bh * 0.24)} V${f1(y0 + bh - 6 * s)} M${f1(x0 + (2 * bw) / 3)},${f1(y0 + h + bh * 0.24)} V${f1(y0 + bh - 6 * s)}"/></g>` +
      `<text x="${f1(cx)}" y="${f1(y0 + h + bh * 0.17)}" text-anchor="middle" font-size="${f1(Math.min(16 * s, (bw * 0.86) / (d.name.length * 0.58)))}" font-weight="800" fill="${chalk}">${esc(d.name.toUpperCase())}</text>` +
      lab(x0 + 10 * s, y0 + h + bh * 0.33, 'SCENE', String(1 + Math.floor(r() * 60))) + lab(x0 + bw / 3 + 8 * s, y0 + h + bh * 0.33, 'TAKE', String(1 + Math.floor(r() * 9))) + lab(x0 + (2 * bw) / 3 + 8 * s, y0 + h + bh * 0.33, 'ROLL', `A0${1 + Math.floor(r() * 9)}`) +
      headline(W, H, H * 0.88, d.words, ink, 0.13) + caption(W, H, ink, d.name, d.no);
  },

  // an old television showing colour bars or static
  tv(W, H, [bg, a, b, c, ink], r, d, u) {
    const s = Math.min(W, 300) / 300, cx = W / 2, tw = Math.min(W * 0.74, H * 0.56), th = tw * 0.76, x0 = cx - tw / 2, y0 = H * 0.3;
    const sx = x0 + tw * 0.07, sy = y0 + th * 0.1, sw = tw * 0.64, sh = th * 0.72;
    let screen = '';
    if (r() < 0.5) {
      ['#C0C0C0', '#C0C000', '#00C0C0', '#00C000', '#C000C0', '#C00000', '#0000C0'].forEach((col, i) => (screen += `<rect x="${f1(sx + (i * sw) / 7)}" y="${f1(sy)}" width="${f1(sw / 7 + 0.5)}" height="${f1(sh * 0.72)}" fill="${col}"/>`));
      screen += `<rect x="${f1(sx)}" y="${f1(sy + sh * 0.72)}" width="${f1(sw)}" height="${f1(sh * 0.28)}" fill="#1a1a1a"/><rect x="${f1(sx + sw * 0.3)}" y="${f1(sy + sh * 0.76)}" width="${f1(sw * 0.4)}" height="${f1(sh * 0.2)}" fill="#f2f2f2"/>`;
    } else {
      screen += `<rect x="${f1(sx)}" y="${f1(sy)}" width="${f1(sw)}" height="${f1(sh)}" fill="#6b6b6b"/>`;
      for (let i = 0; i < 380; i++) screen += `<rect x="${f1(sx + r() * (sw - 3 * s))}" y="${f1(sy + r() * (sh - 2 * s))}" width="${f1(3 * s)}" height="${f1(1.6 * s)}" fill="${r() < 0.5 ? '#d8d8d8' : '#2a2a2a'}"/>`;
    }
    let grille = '';
    for (let i = 0; i < 6; i++) grille += `<rect x="${f1(x0 + tw * 0.76)}" y="${f1(y0 + th * 0.5 + i * 6 * s)}" width="${f1(tw * 0.17)}" height="${f1(2 * s)}" rx="${f1(1 * s)}" fill="#000" opacity=".3"/>`;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>` +
      `<path d="M${f1(cx)},${f1(y0)} L${f1(cx - tw * 0.26)},${f1(y0 - th * 0.42)} M${f1(cx)},${f1(y0)} L${f1(cx + tw * 0.2)},${f1(y0 - th * 0.46)}" stroke="${c}" stroke-width="${f1(2 * s)}"/>` +
      `<circle cx="${f1(cx - tw * 0.26)}" cy="${f1(y0 - th * 0.42)}" r="${f1(3.4 * s)}" fill="${c}"/><circle cx="${f1(cx + tw * 0.2)}" cy="${f1(y0 - th * 0.46)}" r="${f1(3.4 * s)}" fill="${c}"/>` +
      `<rect x="${f1(x0 + tw * 0.16)}" y="${f1(y0 + th - 2 * s)}" width="${f1(tw * 0.06)}" height="${f1(th * 0.16)}" fill="${b}" transform="rotate(12 ${f1(x0 + tw * 0.19)} ${f1(y0 + th)})"/>` +
      `<rect x="${f1(x0 + tw * 0.78)}" y="${f1(y0 + th - 2 * s)}" width="${f1(tw * 0.06)}" height="${f1(th * 0.16)}" fill="${b}" transform="rotate(-12 ${f1(x0 + tw * 0.81)} ${f1(y0 + th)})"/>` +
      `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(tw)}" height="${f1(th)}" rx="${f1(12 * s)}" fill="${a}"/>` +
      `<rect x="${f1(sx - 4 * s)}" y="${f1(sy - 4 * s)}" width="${f1(sw + 8 * s)}" height="${f1(sh + 8 * s)}" rx="${f1(14 * s)}" fill="#1a1a1a"/>` +
      `<g><clipPath id="${u}t"><rect x="${f1(sx)}" y="${f1(sy)}" width="${f1(sw)}" height="${f1(sh)}" rx="${f1(11 * s)}"/></clipPath><g clip-path="url(#${u}t)">${screen}</g></g>` +
      `<rect x="${f1(sx)}" y="${f1(sy)}" width="${f1(sw)}" height="${f1(sh)}" rx="${f1(11 * s)}" fill="#fff" opacity=".08"/>` +
      `<circle cx="${f1(x0 + tw * 0.845)}" cy="${f1(y0 + th * 0.2)}" r="${f1(tw * 0.055)}" fill="#1a1a1a"/><circle cx="${f1(x0 + tw * 0.845)}" cy="${f1(y0 + th * 0.37)}" r="${f1(tw * 0.04)}" fill="#1a1a1a"/>` + grille +
      headline(W, H, H * 0.9, d.words, ink, 0.11) + caption(W, H, ink, d.name, d.no);
  },
};

// a motorcycle on the road in front of a big sun
function ride(W, H, [bg, a, b, c, ink], d, type) {
  const g = H * 0.7, L = Math.min(W * 0.82, H * 0.95), R = Math.min(W, H) * 0.36, cx = W / 2;
  return `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${f1(cx)}" cy="${f1(g - R * 0.7)}" r="${f1(R)}" fill="${b}" opacity=".9"/>` +
    `<rect y="${f1(g)}" width="${W}" height="${f1(H - g)}" fill="#000" opacity=".28"/>` +
    `<rect x="${f1(W * 0.06)}" y="${f1(g)}" width="${f1(W * 0.88)}" height="1.4" fill="${c}" opacity=".6"/>` +
    bike(type, cx - L / 2, g, L / 100, a, c) +
    headline(W, H, H * 0.86, d.words, ink, 0.12) + caption(W, H, ink, d.name, d.no);
}

let artSeq = 0;
/* the whole artwork, or one panel of it (split posters) */
export function posterSVG(p, { W = 300, H = 424, panel = null } = {}) {
  const u = `a${++artSeq}_`;
  const body = STYLES[p.style](W, H, PALETTES[p.pal], rng(p.seed || p.id), p, u);
  const vb = panel ? `${panel.x} 0 ${panel.w} ${H}` : `0 0 ${W} ${H}`;
  return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" font-family="'Anek Latin', Mukta, system-ui, sans-serif" aria-hidden="true">${body}</svg>`;
}

