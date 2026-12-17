// İzometrik harita çizimi. Görseller varsa onlar, yoksa kodla çizim kullanılır.
import { S, now, inRegion, penStatus, tickFactory, remainingOf } from './state.js';
import { CROPS, ANIMALS, FACTORIES, HOUSES, MAP_W, MAP_H, ITEMS } from './data.js';
import { drawIcon } from './icons.js';
import { spr } from './sprites.js';

const GP = { pat: null, ctx: null };
const TOPS = new WeakMap(); // nesnenin ekrandaki tepe noktası (balonlar için)

// Taban karolu sprite: karonun alt köşesi, ayak izinin alt köşesine oturur
function tileSprite(c, o, key, extra = 1) {
  const s = spr(key); if (!s) return false;
  const k = (o.size * TW * extra * (o.size === 1 && o.kind !== 'field' ? 1.12 : 1)) / s.tw;
  const b = toScreen(o.x + o.size, o.y + o.size);
  const x = b.x - s.cx * k, y = b.y - s.by * k + s.slab * k * 0.55;
  c.drawImage(s.im, x, y, s.w * k, s.h * k);
  TOPS.set(o, y + s.top * k);
  return true;
}
// Karosuz sprite (ağaç, kaya, süs): karonun ortasına oturur
function freeSprite(c, o, key, width) {
  const s = spr(key); if (!s) return false;
  const k = width / s.w;
  const m = toScreen(o.x + o.size / 2, o.y + o.size / 2);
  const y = m.y + 6 - s.h * k;
  c.drawImage(s.im, m.x - s.w * k / 2, y, s.w * k, s.h * k);
  TOPS.set(o, y);
  return true;
}

export const TW = 64, TH = 32;

export const cam = { x: 0, y: 0, z: 1 };

export function toScreen(gx, gy) {
  return { x: (gx - gy) * TW / 2, y: (gx + gy) * TH / 2 };
}
export function toGrid(wx, wy) {
  const gx = (wy / (TH / 2) + wx / (TW / 2)) / 2;
  const gy = (wy / (TH / 2) - wx / (TW / 2)) / 2;
  return { x: Math.floor(gx), y: Math.floor(gy) };
}
export function screenToWorld(sx, sy, W, H) {
  return { x: (sx - W / 2) / cam.z + cam.x, y: (sy - H / 2) / cam.z + cam.y };
}
export function worldToScreen(wx, wy, W, H) {
  return { x: (wx - cam.x) * cam.z + W / 2, y: (wy - cam.y) * cam.z + H / 2 };
}

// Kare karo (elmas) yolu
function diamond(c, gx, gy, w = 1, h = 1) {
  const a = toScreen(gx, gy), b = toScreen(gx + w, gy), d = toScreen(gx + w, gy + h), e = toScreen(gx, gy + h);
  c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.closePath();
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r * f)));
  g = Math.max(0, Math.min(255, Math.round(g * f)));
  b = Math.max(0, Math.min(255, Math.round(b * f)));
  return `rgb(${r},${g},${b})`;
}

// İzometrik kutu: taban gx,gy w×h karo, yükseklik px
function box(c, gx, gy, w, h, height, color, inset = 0.12) {
  const x0 = gx + inset, y0 = gy + inset, x1 = gx + w - inset, y1 = gy + h - inset;
  const A = toScreen(x0, y0), B = toScreen(x1, y0), C = toScreen(x1, y1), D = toScreen(x0, y1);
  // sol yüz (D-C kenarı önde, sol: D..A?) -> görünen yüzler: C-D (sol ön) ve B-C (sağ ön)
  c.fillStyle = shade(color, 0.78);
  c.beginPath(); c.moveTo(D.x, D.y); c.lineTo(C.x, C.y); c.lineTo(C.x, C.y - height); c.lineTo(D.x, D.y - height); c.closePath(); c.fill();
  c.fillStyle = shade(color, 0.62);
  c.beginPath(); c.moveTo(C.x, C.y); c.lineTo(B.x, B.y); c.lineTo(B.x, B.y - height); c.lineTo(C.x, C.y - height); c.closePath(); c.fill();
  c.fillStyle = color;
  c.beginPath(); c.moveTo(A.x, A.y - height); c.lineTo(B.x, B.y - height); c.lineTo(C.x, C.y - height); c.lineTo(D.x, D.y - height); c.closePath(); c.fill();
  return { A, B, C, D, height };
}

// Beşik çatı (sırt x yönünde)
function gableRoof(c, b, roofH, color) {
  const { A, B, C, D, height: h } = b;
  const mAD = { x: (A.x + D.x) / 2, y: (A.y + D.y) / 2 - h - roofH };
  const mBC = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 - h - roofH };
  const ov = 4;
  // ön eğim (D-C tarafı)
  c.fillStyle = shade(color, 0.85);
  c.beginPath(); c.moveTo(D.x - ov, D.y - h + 2); c.lineTo(C.x + ov * 0.3, C.y - h + 3); c.lineTo(mBC.x, mBC.y); c.lineTo(mAD.x - ov, mAD.y); c.closePath(); c.fill();
  // arka eğim
  c.fillStyle = color;
  c.beginPath(); c.moveTo(A.x, A.y - h); c.lineTo(B.x + ov, B.y - h); c.lineTo(mBC.x + ov * 0.5, mBC.y); c.lineTo(mAD.x, mAD.y); c.closePath(); c.fill();
  // üçgen alın (B-C ucu)
  c.fillStyle = shade(color, 0.6);
  c.beginPath(); c.moveTo(C.x, C.y - h); c.lineTo(B.x, B.y - h); c.lineTo(mBC.x, mBC.y); c.closePath(); c.fill();
  c.strokeStyle = shade(color, 0.5); c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(mAD.x, mAD.y); c.lineTo(mBC.x, mBC.y); c.stroke();
}

function pyramidRoof(c, b, roofH, color) {
  const { A, B, C, D, height: h } = b;
  const top = { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 - h - roofH };
  c.fillStyle = shade(color, 0.9);
  c.beginPath(); c.moveTo(D.x, D.y - h); c.lineTo(C.x, C.y - h); c.lineTo(top.x, top.y); c.closePath(); c.fill();
  c.fillStyle = shade(color, 0.7);
  c.beginPath(); c.moveTo(C.x, C.y - h); c.lineTo(B.x, B.y - h); c.lineTo(top.x, top.y); c.closePath(); c.fill();
}

function windows(c, b, color = '#5d8fc9', n = 2, y = 0.45) {
  const { D, C, B, height: h } = b;
  c.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = D.x + (C.x - D.x) * t, yy = D.y + (C.y - D.y) * t - h * y;
    c.fillRect(x - 3, yy - 4, 6, 7);
  }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = C.x + (B.x - C.x) * t, yy = C.y + (B.y - C.y) * t - h * y;
    c.fillStyle = shade('#5d8fc9', 0.75); c.fillRect(x - 3, yy - 4, 6, 7);
  }
}
function door(c, b, color = '#6d4c41') {
  const { D, C } = b;
  const x = (D.x + C.x) / 2, y = (D.y + C.y) / 2;
  c.fillStyle = color; c.fillRect(x - 4, y - 13, 8, 12);
}

function tree(c, x, y, s = 1, col = '#3f9b3a') {
  c.fillStyle = '#6d4c41'; c.fillRect(x - 2 * s, y - 12 * s, 4 * s, 12 * s);
  c.fillStyle = shade(col, 0.8); c.beginPath(); c.arc(x + 3 * s, y - 18 * s, 10 * s, 0, 7); c.fill();
  c.fillStyle = col; c.beginPath(); c.arc(x - 2 * s, y - 21 * s, 10 * s, 0, 7); c.fill();
  c.fillStyle = shade(col, 1.2); c.beginPath(); c.arc(x - 5 * s, y - 24 * s, 5 * s, 0, 7); c.fill();
}
function pine(c, x, y, s = 1) {
  c.fillStyle = '#5d4037'; c.fillRect(x - 2 * s, y - 8 * s, 4 * s, 8 * s);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i % 2 ? '#2e7d32' : '#388e3c';
    c.beginPath(); c.moveTo(x, y - (34 - i * 8) * s); c.lineTo(x + (13 - i * 2) * s, y - (8 + i * 8) * s); c.lineTo(x - (13 - i * 2) * s, y - (8 + i * 8) * s); c.closePath(); c.fill();
  }
}
function rock(c, x, y) {
  c.fillStyle = '#8d9399'; c.beginPath(); c.ellipse(x, y - 6, 15, 10, 0, 0, 7); c.fill();
  c.fillStyle = '#aab0b5'; c.beginPath(); c.ellipse(x - 4, y - 10, 8, 6, 0, 0, 7); c.fill();
  c.fillStyle = '#6f757a'; c.beginPath(); c.ellipse(x + 8, y - 3, 6, 4, 0, 0, 7); c.fill();
}

function shadow(c, gx, gy, w, h) {
  c.fillStyle = 'rgba(0,0,0,.12)';
  diamond(c, gx + 0.05, gy + 0.15, w, h); c.fill();
}

/* ---------------- Nesneler ---------------- */

const CROP_COL = {
  bugday: ['#9ccc65', '#f2c14e'], misir: ['#7cb342', '#ffd54f'], havuc: ['#66bb6a', '#ff8a3c'],
  pancar: ['#81c784', '#c2185b'], cay: ['#43a047', '#2e7d32'], pamuk: ['#8d6e63', '#fafafa'], findik: ['#689f38', '#a0682f']
};

function drawField(c, o, t) {
  const soil = spr('soil');
  if (soil) {
    tileSprite(c, o, 'soil', 1.02);
    if (!o.crop) return;
    const cr = CROPS[o.crop];
    const p = Math.min(1, 1 - (o.readyAt - t) / cr.time);
    const key = p < 0.45 ? 'crop_sprout' : 'crop_' + o.crop;
    const cs = spr(key) || spr('crop_sprout');
    if (cs) {
      const sc = p < 0.45 ? 0.55 + p : 0.6 + 0.4 * Math.min(1, (p - 0.45) / 0.55);
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const m = toScreen(o.x + 0.3 + i * 0.42, o.y + 0.3 + j * 0.42);
        const w = 30 * sc, h = w * cs.h / cs.w;
        c.drawImage(cs.im, m.x - w / 2, m.y + 4 - h, w, h);
      }
      return;
    }
  }
  diamond(c, o.x, o.y); c.fillStyle = '#8b5a2b'; c.fill();
  diamond(c, o.x + 0.06, o.y + 0.06, 0.88, 0.88); c.fillStyle = '#a0692f'; c.fill();
  c.strokeStyle = 'rgba(80,45,15,.45)'; c.lineWidth = 1.5;
  for (let i = 1; i < 4; i++) {
    const a = toScreen(o.x + 0.1, o.y + i / 4), b = toScreen(o.x + 0.9, o.y + i / 4);
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  }
  if (!o.crop) return;
  const cr = CROPS[o.crop];
  const p = Math.min(1, 1 - (o.readyAt - t) / cr.time);
  const [stem, fruit] = CROP_COL[o.crop];
  const ready = o.readyAt <= t;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const s = toScreen(o.x + 0.22 + i * 0.28, o.y + 0.22 + j * 0.28);
    const hgt = 4 + p * 12;
    c.strokeStyle = stem; c.lineWidth = 2;
    c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x, s.y - hgt); c.stroke();
    c.fillStyle = stem; c.beginPath(); c.ellipse(s.x - 3, s.y - hgt * 0.5, 3, 1.6, -0.6, 0, 7); c.fill();
    if (p > 0.55) {
      c.fillStyle = fruit;
      c.beginPath(); c.ellipse(s.x, s.y - hgt - 2, ready ? 3.5 : 2.5, ready ? 4.5 : 3, 0, 0, 7); c.fill();
    }
  }
}

function fence(c, gx, gy, w, h) {
  c.strokeStyle = '#a1764a'; c.lineWidth = 2;
  const pts = [[gx, gy], [gx + w, gy], [gx + w, gy + h], [gx, gy + h], [gx, gy]];
  for (let k = 0; k < 4; k++) {
    const a = toScreen(...pts[k]), b = toScreen(...pts[k + 1]);
    for (const off of [5, 10]) { c.beginPath(); c.moveTo(a.x, a.y - off); c.lineTo(b.x, b.y - off); c.stroke(); }
    for (let i = 0; i <= 4; i++) {
      const x = a.x + (b.x - a.x) * i / 4, y = a.y + (b.y - a.y) * i / 4;
      c.fillStyle = '#8d6238'; c.fillRect(x - 1.5, y - 13, 3, 13);
    }
  }
}

function animalSprite(c, kind, x, y, phase) {
  const bob = Math.sin(phase) * 1.2;
  if (kind === 'tavuk') {
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y - 6 + bob, 6, 5, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(x + 5, y - 11 + bob, 3.5, 0, 7); c.fill();
    c.fillStyle = '#e53935'; c.fillRect(x + 4, y - 16 + bob, 3, 2.5);
    c.fillStyle = '#ffa000'; c.beginPath(); c.moveTo(x + 8, y - 11 + bob); c.lineTo(x + 11, y - 10 + bob); c.lineTo(x + 8, y - 9 + bob); c.fill();
  } else if (kind === 'inek') {
    c.fillStyle = '#fafafa'; c.beginPath(); c.ellipse(x, y - 9 + bob * 0.5, 11, 7, 0, 0, 7); c.fill();
    c.fillStyle = '#212121'; c.beginPath(); c.ellipse(x - 3, y - 10, 4, 3, 0.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 5, y - 7, 3, 2, 0, 0, 7); c.fill();
    c.fillStyle = '#fafafa'; c.beginPath(); c.ellipse(x + 11, y - 12 + bob, 5, 4, 0, 0, 7); c.fill();
    c.fillStyle = '#f8bbd0'; c.beginPath(); c.ellipse(x + 14, y - 11 + bob, 2.5, 2, 0, 0, 7); c.fill();
    c.fillStyle = '#424242'; for (const dx of [-7, -3, 4, 8]) c.fillRect(x + dx, y - 3, 2, 4);
  } else if (kind === 'koyun') {
    c.fillStyle = '#f5f1e8';
    for (const [dx, dy] of [[-5, -9], [0, -11], [5, -9], [0, -6], [-3, -6], [4, -6]]) { c.beginPath(); c.arc(x + dx, y + dy + bob * 0.5, 5, 0, 7); c.fill(); }
    c.fillStyle = '#3e2723'; c.beginPath(); c.ellipse(x + 10, y - 10 + bob, 3.5, 4, 0, 0, 7); c.fill();
    for (const dx of [-5, 4]) c.fillRect(x + dx, y - 3, 2, 4);
  } else if (kind === 'ari') {
    c.fillStyle = '#ffca28'; c.beginPath(); c.ellipse(x, y - 9, 8, 10, 0, 0, 7); c.fill();
    c.strokeStyle = '#a1662f'; c.lineWidth = 1.5;
    for (const dy of [-14, -9, -4]) { c.beginPath(); c.moveTo(x - 7, y + dy); c.lineTo(x + 7, y + dy); c.stroke(); }
    c.fillStyle = '#5d4037'; c.beginPath(); c.arc(x, y - 6, 2, 0, 7); c.fill();
    const bx = x + Math.cos(phase * 3) * 10, by = y - 20 + Math.sin(phase * 4) * 4;
    c.fillStyle = '#212121'; c.beginPath(); c.ellipse(bx, by, 2.5, 2, 0, 0, 7); c.fill();
    c.fillStyle = '#ffd54f'; c.fillRect(bx - 1, by - 1, 2, 2);
  }
}

function drawPen(c, o, t) {
  const a = ANIMALS[o.type];
  if (tileSprite(c, o, o.type)) return;
  diamond(c, o.x, o.y, 2, 2);
  c.fillStyle = o.type === 'kovan' ? '#9ccc65' : '#c8b07a'; c.fill();
  // küçük barınak
  const b = box(c, o.x + 1.25, o.y + 0.05, 0.75, 0.75, 18, o.type === 'kumes' ? '#d84315' : o.type === 'ahir' ? '#a1452b' : o.type === 'agil' ? '#8d6e63' : '#f9a825', 0.05);
  gableRoof(c, b, 8, '#6d4c41');
  fence(c, o.x + 0.05, o.y + 0.05, 1.9, 1.9);
  const n = o.animals.length;
  for (let i = 0; i < n; i++) {
    const gx = o.x + 0.35 + (i % 3) * 0.45, gy = o.y + 0.85 + Math.floor(i / 3) * 0.5;
    const s = toScreen(gx, gy);
    animalSprite(c, a.animal, s.x, s.y, t * 2 + i);
  }
}

const FSTYLE = {
  degirmen: { wall: '#e8dcc0', roof: '#8d6e63', h: 30 },
  firin: { wall: '#f0c29a', roof: '#c0392b', h: 28 },
  suthane: { wall: '#e3f2fd', roof: '#1e88e5', h: 28 },
  sekerhane: { wall: '#eceff1', roof: '#78909c', h: 34 },
  lokumcu: { wall: '#fce4ec', roof: '#d81b60', h: 28 },
  cayocagi: { wall: '#e8f5e9', roof: '#2e7d32', h: 26 },
  dokuma: { wall: '#ede7f6', roof: '#5e35b1', h: 32 },
  pastane: { wall: '#fff3e0', roof: '#ef6c00', h: 30 }
};

function drawFactory(c, o, t) {
  const st = FSTYLE[o.type];
  if (tileSprite(c, o, o.type)) {
    if (o.queue.length > 0) {
      const top = TOPS.get(o), m = toScreen(o.x + o.size / 2, o.y + o.size / 2);
      for (let i = 0; i < 3; i++) {
        const p = ((t * 0.6 + i / 3) % 1);
        c.fillStyle = `rgba(240,240,240,${0.55 * (1 - p)})`;
        c.beginPath(); c.arc(m.x + 18 + p * 8, top + 14 - p * 26, 5 + p * 7, 0, 7); c.fill();
      }
    }
    return;
  }
  diamond(c, o.x, o.y, 2, 2); c.fillStyle = '#cfc6b2'; c.fill();
  const b = box(c, o.x + 0.15, o.y + 0.15, 1.7, 1.7, st.h, st.wall, 0.05);
  windows(c, b, '#6fa8dc', 3);
  door(c, b);
  gableRoof(c, b, 20, st.roof);
  // tabela
  const out = FACTORIES[o.type].recipes[0].out;
  const top = toScreen(o.x + 1, o.y + 1);
  const busy = o.queue.length > 0;
  if (o.type === 'degirmen') {
    // yel değirmeni pervanesi
    const cx = top.x + 2, cy = top.y - st.h - 6;
    c.save(); c.translate(cx, cy); c.rotate(busy ? t * 1.6 : 0.3);
    c.fillStyle = '#fafafa';
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(-2, -26, 6, 22); }
    c.restore();
    c.fillStyle = '#5d4037'; c.beginPath(); c.arc(cx, cy, 3, 0, 7); c.fill();
  } else {
    // baca ve duman
    const cx = top.x + 14, cy = top.y - st.h - 18;
    c.fillStyle = '#8d6e63'; c.fillRect(cx - 4, cy, 8, 16);
    if (busy) {
      for (let i = 0; i < 3; i++) {
        const p = ((t * 0.6 + i / 3) % 1);
        c.fillStyle = `rgba(230,230,230,${0.6 * (1 - p)})`;
        c.beginPath(); c.arc(cx + p * 8, cy - 4 - p * 26, 4 + p * 6, 0, 7); c.fill();
      }
    }
  }
  drawIcon(c, ITEMS[out].icon, top.x - 18, top.y - st.h * 0.42 + 8, 16);
}

function drawHouse(c, o, t) {
  const h = HOUSES[o.type];
  const building = o.builtAt > t;
  if (building) {
    diamond(c, o.x, o.y); c.fillStyle = '#c9b48a'; c.fill();
    const b = box(c, o.x, o.y, 1, 1, 14, '#d7ccc8', 0.18);
    c.strokeStyle = '#8d6e63'; c.lineWidth = 2;
    const s = toScreen(o.x + 0.5, o.y + 0.5);
    for (const dx of [-14, 0, 14]) { c.beginPath(); c.moveTo(s.x + dx, s.y + 6); c.lineTo(s.x + dx, s.y - 30); c.stroke(); }
    for (const dy of [-10, -22]) { c.beginPath(); c.moveTo(s.x - 16, s.y + dy); c.lineTo(s.x + 16, s.y + dy); c.stroke(); }
    return;
  }
  if (tileSprite(c, o, o.type)) return;
  const tall = o.type === 'ev4' ? 46 : o.type === 'ev3' ? 26 : 20;
  const b = box(c, o.x, o.y, 1, 1, tall, h.color, 0.14);
  windows(c, b, '#ffe9a8', o.type === 'ev4' ? 2 : 1, 0.55);
  if (o.type === 'ev4') windows(c, { ...b }, '#ffe9a8', 2, 0.25);
  door(c, b);
  if (o.type === 'ev4') pyramidRoof(c, b, 6, '#546e7a');
  else gableRoof(c, b, 13, o.type === 'ev1' ? '#b5651d' : o.type === 'ev2' ? '#8e3b2e' : '#6d4c41');
}

function drawCommunity(c, o, t) {
  if (tileSprite(c, o, o.type)) return;
  const s = toScreen(o.x + o.size / 2, o.y + o.size / 2);
  if (o.type === 'cesme') {
    diamond(c, o.x, o.y); c.fillStyle = '#cfc6b2'; c.fill();
    c.fillStyle = '#b0a58f'; c.beginPath(); c.ellipse(s.x, s.y, 22, 11, 0, 0, 7); c.fill();
    c.fillStyle = '#4fc3f7'; c.beginPath(); c.ellipse(s.x, s.y - 2, 18, 8, 0, 0, 7); c.fill();
    c.fillStyle = '#9e9e9e'; c.fillRect(s.x - 3, s.y - 20, 6, 18);
    const k = Math.sin(t * 4) * 2;
    c.fillStyle = 'rgba(179,229,252,.9)'; c.beginPath(); c.arc(s.x, s.y - 22 + k * 0.3, 5, 0, 7); c.fill();
    return;
  }
  diamond(c, o.x, o.y, o.size, o.size); c.fillStyle = o.type === 'park' ? '#7cb342' : '#cfc6b2'; c.fill();
  if (o.type === 'park') {
    c.fillStyle = '#d7ccc8'; diamond(c, o.x + 0.8, o.y, 0.4, 2); c.fill();
    tree(c, toScreen(o.x + 0.4, o.y + 0.5).x, toScreen(o.x + 0.4, o.y + 0.5).y, 0.9, '#43a047');
    tree(c, toScreen(o.x + 1.6, o.y + 1.4).x, toScreen(o.x + 1.6, o.y + 1.4).y, 0.9, '#66bb6a');
    const p = toScreen(o.x + 1.5, o.y + 0.5);
    c.fillStyle = '#f06292'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(p.x - 8 + i * 3, p.y - 2 + (i % 2) * 3, 2.5, 0, 7); c.fill(); }
    return;
  }
  if (o.type === 'cami') {
    const b = box(c, o.x + 0.2, o.y + 0.2, 1.6, 1.6, 28, '#eeeeee', 0.05);
    windows(c, b, '#4db6ac', 3);
    const top = toScreen(o.x + 1, o.y + 1);
    c.fillStyle = '#90a4ae'; c.beginPath(); c.arc(top.x, top.y - 28, 22, Math.PI, 0); c.fill();
    c.fillStyle = '#b0bec5'; c.beginPath(); c.arc(top.x - 6, top.y - 34, 8, Math.PI, 0); c.fill();
    const m = toScreen(o.x + 1.85, o.y + 0.25);
    c.fillStyle = '#f5f5f5'; c.fillRect(m.x - 4, m.y - 66, 8, 66);
    c.fillStyle = '#90a4ae'; c.beginPath(); c.moveTo(m.x - 5, m.y - 66); c.lineTo(m.x, m.y - 82); c.lineTo(m.x + 5, m.y - 66); c.fill();
    c.fillStyle = '#e0e0e0'; c.fillRect(m.x - 6, m.y - 46, 12, 3);
    return;
  }
  const col = o.type === 'okul' ? '#ffcc80' : '#f5f5f5';
  const b = box(c, o.x + 0.15, o.y + 0.15, 1.7, 1.7, 30, col, 0.05);
  windows(c, b, '#81d4fa', 3);
  door(c, b, '#455a64');
  gableRoof(c, b, 16, o.type === 'okul' ? '#c62828' : '#2e7d32');
  const top = toScreen(o.x + 1, o.y + 1);
  if (o.type === 'okul') {
    c.fillStyle = '#e53935'; c.fillRect(top.x + 18, top.y - 70, 2, 26);
    c.fillStyle = '#e53935'; c.fillRect(top.x + 20, top.y - 70, 14, 9);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(top.x + 26, top.y - 65.5, 2.5, 0, 7); c.fill();
  } else {
    c.fillStyle = '#e53935'; c.fillRect(top.x - 3, top.y - 62, 6, 16); c.fillRect(top.x - 8, top.y - 57, 16, 6);
  }
}

function drawDecor(c, o, t) {
  if (freeSprite(c, o, o.type, o.type === 'agac' ? 50 : o.type === 'lamba' ? 22 : 44)) return;
  const s = toScreen(o.x + 0.5, o.y + 0.5);
  if (o.type === 'agac') tree(c, s.x, s.y + 4, 1.1);
  else if (o.type === 'cicek') {
    c.fillStyle = '#8d6e63'; c.beginPath(); c.ellipse(s.x, s.y, 16, 8, 0, 0, 7); c.fill();
    c.fillStyle = '#5d4037'; c.beginPath(); c.ellipse(s.x, s.y - 2, 13, 6, 0, 0, 7); c.fill();
    const cols = ['#e91e63', '#ffeb3b', '#ab47bc', '#ff7043'];
    for (let i = 0; i < 8; i++) { c.fillStyle = cols[i % 4]; c.beginPath(); c.arc(s.x - 10 + (i % 4) * 7, s.y - 4 - Math.floor(i / 4) * 4, 3, 0, 7); c.fill(); }
  } else if (o.type === 'bank') {
    c.fillStyle = '#6d4c41'; c.fillRect(s.x - 14, s.y - 4, 3, 7); c.fillRect(s.x + 11, s.y - 4, 3, 7);
    c.fillStyle = '#a1764a'; c.fillRect(s.x - 16, s.y - 8, 32, 5); c.fillRect(s.x - 16, s.y - 16, 32, 4);
  } else if (o.type === 'lamba') {
    c.fillStyle = '#37474f'; c.fillRect(s.x - 1.5, s.y - 40, 3, 40);
    c.fillStyle = '#ffe082'; c.beginPath(); c.arc(s.x, s.y - 42, 5, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,224,130,.25)'; c.beginPath(); c.arc(s.x, s.y - 42, 12, 0, 7); c.fill();
  }
}

function drawObstacle(c, o) {
  if (freeSprite(c, o, o.type === 'tree' ? 'tree_obs' : 'rock_obs', o.type === 'tree' ? 40 : 40)) return;
  const s = toScreen(o.x + 0.5, o.y + 0.5);
  if (o.type === 'tree') pine(c, s.x, s.y + 4, 1);
  else rock(c, s.x, s.y + 4);
}

/* ---------------- Durum balonları ---------------- */

function bubble(c, x, y, icon, pulse) {
  const r = 15 + (pulse ? Math.sin(pulse * 5) * 1.5 : 0);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(x + 1, y + 2, r, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x - 5, y + r - 3); c.lineTo(x, y + r + 6); c.lineTo(x + 5, y + r - 3); c.fill();
  drawIcon(c, icon, x, y, 22);
}
function progress(c, x, y, p) {
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(x - 20, y - 4, 40, 8, 4); c.fill();
  c.fillStyle = '#7cd651'; c.beginPath(); c.roundRect(x - 19, y - 3, 38 * Math.max(0.05, Math.min(1, p)), 6, 3); c.fill();
}

export function objectStatus(o, t) {
  if (o.kind === 'field' && o.crop) {
    if (o.readyAt <= t) return { ready: ITEMS[o.crop].icon };
    return { p: 1 - (o.readyAt - t) / CROPS[o.crop].time };
  }
  if (o.kind === 'pen') {
    const s = penStatus(o);
    if (s.ready) return { ready: ITEMS[ANIMALS[o.type].product].icon };
    if (s.working) { const a = ANIMALS[o.type]; return { p: 1 - (s.next - t) / a.time }; }
    if (s.hungry && o.animals.length) return { hungry: ITEMS[Object.keys(ANIMALS[o.type].input)[0]].icon };
  }
  if (o.kind === 'factory') {
    tickFactory(o);
    if (o.done.length) return { ready: ITEMS[FACTORIES[o.type].recipes[o.done[0]].out].icon };
    if (o.queue.length) { const j = o.queue[0]; return { p: 1 - (j.endAt - t) / j.dur }; }
  }
  if (o.kind === 'house' && o.builtAt > t) return { p: 1 - (o.builtAt - t) / HOUSES[o.type].time };
  return null;
}

/* ---------------- Ana çizim ---------------- */

export function drawWorld(c, W, H, opts) {
  const t = now();
  const anim = performance.now() / 1000;
  const d = S.data;
  c.save();
  c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);

  // Zemin
  const g = spr('grass');
  if (g) {
    if (!GP.pat || GP.ctx !== c) { GP.pat = c.createPattern(g.im, 'repeat'); GP.pat.setTransform(new DOMMatrix().scale(0.28)); GP.ctx = c; }
    g.pat = GP.pat;
    diamond(c, -6, -6, MAP_W + 12, MAP_H + 12); c.fillStyle = g.pat; c.fill();
    c.fillStyle = 'rgba(15,40,8,.42)';
    diamond(c, -6, -6, MAP_W + 12, MAP_H + 12); c.fill();
    const rr = d.region;
    diamond(c, rr.x0, rr.y0, rr.x1 - rr.x0 + 1, rr.y1 - rr.y0 + 1); c.fillStyle = g.pat; c.fill();
  } else for (let gy = 0; gy < MAP_H; gy++) for (let gx = 0; gx < MAP_W; gx++) {
    diamond(c, gx, gy);
    const inside = inRegion(gx, gy);
    const odd = (gx + gy) % 2;
    c.fillStyle = inside ? (odd ? '#8bc34a' : '#86bd45') : (odd ? '#6f9a3c' : '#6b9539');
    c.fill();
  }
  // Bölge sınırı
  const r = d.region;
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.setLineDash([6, 5]);
  diamond(c, r.x0, r.y0, r.x1 - r.x0 + 1, r.y1 - r.y0 + 1); c.stroke(); c.setLineDash([]);

  // Yerleştirme önizlemesi
  if (opts.ghost) {
    const g = opts.ghost;
    diamond(c, g.x, g.y, g.size, g.size);
    c.fillStyle = g.ok ? 'rgba(120,255,120,.45)' : 'rgba(255,80,80,.45)'; c.fill();
  }

  // Nesneleri derinlik sırasına göre çiz
  const objs = d.objects.slice().sort((a, b) => (a.x + a.y + a.size) - (b.x + b.y + b.size) || a.x - b.x);
  for (const o of objs) {
    if (opts.moving && opts.moving.id === o.id) continue;
    if (o.kind !== 'field' && o.kind !== 'obstacle' && o.kind !== 'decor' && !spr(o.type)) shadow(c, o.x, o.y, o.size, o.size);
    if (o.kind === 'field') drawField(c, o, t);
    else if (o.kind === 'pen') drawPen(c, o, anim);
    else if (o.kind === 'factory') drawFactory(c, o, anim);
    else if (o.kind === 'house') drawHouse(c, o, t);
    else if (o.kind === 'community') drawCommunity(c, o, anim);
    else if (o.kind === 'decor') drawDecor(c, o, anim);
    else if (o.kind === 'obstacle') drawObstacle(c, o);
    if (opts.selected && opts.selected.id === o.id) {
      c.strokeStyle = '#fff59d'; c.lineWidth = 3; diamond(c, o.x, o.y, o.size, o.size); c.stroke();
    }
  }
  // Taşınan nesne hayalet olarak
  if (opts.moving && opts.ghost) {
    const m = { ...opts.moving, x: opts.ghost.x, y: opts.ghost.y };
    c.globalAlpha = 0.75;
    if (m.kind === 'field') drawField(c, m, t);
    else if (m.kind === 'pen') drawPen(c, m, anim);
    else if (m.kind === 'factory') drawFactory(c, m, anim);
    else if (m.kind === 'house') drawHouse(c, m, t);
    else if (m.kind === 'community') drawCommunity(c, m, anim);
    else if (m.kind === 'decor') drawDecor(c, m, anim);
    c.globalAlpha = 1;
  }

  // Balonlar en üstte
  for (const o of objs) {
    const st = objectStatus(o, t);
    if (!st) continue;
    const top = toScreen(o.x + o.size / 2, o.y + o.size / 2);
    let hgt = o.kind === 'field' ? 22 : o.kind === 'pen' ? 40 : o.kind === 'house' ? 50 : 66;
    const ty = TOPS.get(o);
    if (ty !== undefined && o.kind !== 'field') hgt = Math.max(30, top.y - ty - 4);
    if (st.ready) bubble(c, top.x, top.y - hgt, st.ready, anim + o.id);
    else if (st.hungry) { c.globalAlpha = 0.85; bubble(c, top.x, top.y - hgt, st.hungry, 0); c.globalAlpha = 1; }
    else if (st.p !== undefined && (opts.selected?.id === o.id || o.kind !== 'field')) progress(c, top.x, top.y - hgt + 10, st.p);
  }

  // Uçan ödüller
  if (opts.floaters) for (const f of opts.floaters) {
    c.globalAlpha = Math.max(0, 1 - f.age / f.life);
    drawIcon(c, f.icon, f.x, f.y - f.age * 40, 24);
    if (f.text) { c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.font = 'bold 15px sans-serif'; c.textAlign = 'left'; c.strokeText(f.text, f.x + 14, f.y - f.age * 40 + 5); c.fillText(f.text, f.x + 14, f.y - f.age * 40 + 5); }
    c.globalAlpha = 1;
  }
  c.restore();
}

export function mapBounds() {
  const top = toScreen(0, 0), right = toScreen(MAP_W, 0), bottom = toScreen(MAP_W, MAP_H), left = toScreen(0, MAP_H);
  return { minX: left.x, maxX: right.x, minY: top.y - 80, maxY: bottom.y };
}

export function drawObjectOnly(c, o) {
  const t = now(), anim = performance.now() / 1000;
  if (o.kind !== 'field' && o.kind !== 'obstacle' && o.kind !== 'decor') shadow(c, o.x, o.y, o.size, o.size);
  if (o.kind === 'field') drawField(c, o, t);
  else if (o.kind === 'pen') drawPen(c, o, anim);
  else if (o.kind === 'factory') drawFactory(c, o, anim);
  else if (o.kind === 'house') drawHouse(c, o, t);
  else if (o.kind === 'community') drawCommunity(c, o, anim);
  else if (o.kind === 'decor') drawDecor(c, o, anim);
}
