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
  const pad = Math.min(W, 300) * 0.07, avail = W - 2 * pad, cap = Math.min(W, 300) * 0.42, gap = Math.min(W, 300) * 0.014;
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
};

let artSeq = 0;
/* the whole artwork, or one panel of it (split posters) */
export function posterSVG(p, { W = 300, H = 424, panel = null } = {}) {
  const u = `a${++artSeq}_`;
  const body = STYLES[p.style](W, H, PALETTES[p.pal], rng(p.seed || p.id), p, u);
  const vb = panel ? `${panel.x} 0 ${panel.w} ${H}` : `0 0 ${W} ${H}`;
  return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" font-family="Outfit, system-ui, sans-serif" aria-hidden="true">${body}</svg>`;
}

