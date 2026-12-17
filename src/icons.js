import { ICON_KEYS, iconImg } from './sprites.js';
// Ürün simgeleri: kodla çizilir, hem harita hem arayüz için kullanılır.
const cache = new Map();

function circle(c, x, y, r, fill, stroke) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
}
function rr(c, x, y, w, h, r, fill, stroke) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}
function grad(c, x0, y0, x1, y1, a, b) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }

// Her simge 64x64 kutuya çizilir
const DRAW = {
  wheat(c) {
    c.strokeStyle = '#b8862b'; c.lineWidth = 3;
    for (const dx of [-10, 0, 10]) {
      c.beginPath(); c.moveTo(32 + dx * 0.3, 58); c.quadraticCurveTo(32 + dx * 0.6, 34, 32 + dx, 14); c.stroke();
      for (let i = 0; i < 5; i++) { ell(c, 32 + dx - 4, 16 + i * 6, 4, 6, '#f2c14e', -0.5); ell(c, 32 + dx + 4, 16 + i * 6, 4, 6, '#e8b23a', 0.5); }
    }
  },
  corn(c) {
    ell(c, 32, 32, 11, 22, grad(c, 20, 10, 44, 54, '#ffe066', '#f4b400'));
    c.fillStyle = 'rgba(200,140,0,.35)';
    for (let y = 16; y < 52; y += 6) for (let x = 25; x < 40; x += 6) c.fillRect(x, y, 3, 3);
    c.fillStyle = '#5bab3a';
    c.beginPath(); c.moveTo(20, 58); c.quadraticCurveTo(14, 30, 26, 14); c.quadraticCurveTo(24, 40, 32, 58); c.fill();
    c.beginPath(); c.moveTo(44, 58); c.quadraticCurveTo(52, 30, 38, 16); c.quadraticCurveTo(40, 40, 32, 58); c.fill();
  },
  carrot(c) {
    c.fillStyle = grad(c, 20, 20, 44, 60, '#ff9a3c', '#e3631b');
    c.beginPath(); c.moveTo(20, 22); c.quadraticCurveTo(32, 18, 44, 22); c.lineTo(33, 60); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(160,60,10,.5)'; c.lineWidth = 1.5;
    for (const y of [30, 38, 46]) { c.beginPath(); c.moveTo(26, y); c.lineTo(32, y + 1); c.stroke(); }
    c.fillStyle = '#4caf50';
    for (const a of [-0.5, 0, 0.5]) { c.save(); c.translate(32, 22); c.rotate(a); ell(c, 0, -10, 4, 11, '#4caf50'); c.restore(); }
  },
  beet(c) {
    circle(c, 32, 38, 17, grad(c, 18, 24, 46, 56, '#c2185b', '#7b1040'));
    c.fillStyle = '#7b1040'; c.beginPath(); c.moveTo(29, 52); c.lineTo(32, 62); c.lineTo(35, 52); c.fill();
    for (const a of [-0.6, 0, 0.6]) { c.save(); c.translate(32, 22); c.rotate(a); ell(c, 0, -8, 5, 10, '#66bb6a'); c.restore(); }
  },
  tealeaf(c) {
    for (const [x, y, r] of [[22, 36, -0.6], [42, 36, 0.6], [32, 24, 0]]) {
      c.save(); c.translate(x, y); c.rotate(r);
      ell(c, 0, 0, 9, 16, grad(c, -9, -16, 9, 16, '#7cc576', '#2e7d32'));
      c.strokeStyle = '#1b5e20'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -14); c.lineTo(0, 14); c.stroke();
      c.restore();
    }
  },
  cotton(c) {
    c.fillStyle = '#8d6e63'; c.beginPath(); c.moveTo(18, 50); c.lineTo(32, 42); c.lineTo(46, 50); c.lineTo(32, 58); c.fill();
    for (const [x, y] of [[24, 34], [40, 34], [32, 26], [32, 40]]) circle(c, x, y, 10, '#fdfdfd', '#ddd');
  },
  hazelnut(c) {
    ell(c, 32, 38, 16, 18, grad(c, 18, 22, 46, 56, '#c48a4a', '#7a4a1e'));
    ell(c, 32, 20, 14, 7, '#6d8b3a');
    ell(c, 26, 34, 4, 6, 'rgba(255,255,255,.25)');
  },
  feed(c) {
    rr(c, 14, 20, 36, 38, 8, grad(c, 14, 20, 50, 58, '#d7b98a', '#b08a52'));
    c.fillStyle = '#8d6e3f'; c.fillRect(14, 20, 36, 7);
    for (const [x, y] of [[24, 40], [32, 36], [40, 44], [28, 48], [38, 50]]) circle(c, x, y, 3, '#f2c14e');
  },
  egg(c) {
    ell(c, 32, 36, 15, 20, grad(c, 18, 16, 46, 56, '#fffaf0', '#e8d5b5'));
    ell(c, 26, 28, 4, 7, 'rgba(255,255,255,.8)');
  },
  milk(c) {
    c.fillStyle = grad(c, 18, 16, 46, 58, '#ffffff', '#dfe7ee');
    c.beginPath(); c.moveTo(24, 10); c.lineTo(40, 10); c.lineTo(40, 18); c.lineTo(46, 28); c.lineTo(46, 58); c.lineTo(18, 58); c.lineTo(18, 28); c.lineTo(24, 18); c.closePath(); c.fill();
    c.strokeStyle = '#9fb3c4'; c.lineWidth = 2; c.stroke();
    rr(c, 22, 6, 20, 7, 3, '#3a7bd5');
    rr(c, 20, 34, 24, 14, 3, '#3a7bd5');
  },
  wool(c) {
    for (const [x, y, r] of [[22, 34, 12], [40, 32, 13], [32, 24, 12], [30, 42, 12], [44, 44, 9]]) circle(c, x, y, r, '#f5f1e8', '#d8d0bf');
  },
  honey(c) {
    rr(c, 16, 22, 32, 36, 9, grad(c, 16, 22, 48, 58, '#ffca28', '#e08e0b'));
    rr(c, 18, 14, 28, 10, 4, '#a1887f');
    ell(c, 25, 36, 4, 8, 'rgba(255,255,255,.4)');
  },
  bread(c) {
    ell(c, 32, 38, 24, 15, grad(c, 8, 24, 56, 54, '#e0a458', '#a5652a'));
    c.strokeStyle = '#f5d39a'; c.lineWidth = 3;
    for (const x of [-12, 0, 12]) { c.beginPath(); c.moveTo(32 + x - 4, 30); c.lineTo(32 + x + 4, 44); c.stroke(); }
  },
  simit(c) {
    circle(c, 32, 34, 21, grad(c, 10, 12, 54, 56, '#d48a3c', '#8c4a17'));
    circle(c, 32, 34, 8, '#00000000');
    c.save(); c.globalCompositeOperation = 'destination-out'; circle(c, 32, 34, 8, '#000'); c.restore();
    c.fillStyle = '#fff8e1';
    for (let i = 0; i < 18; i++) { const a = i * 0.35, r = 14 + (i % 3) * 2.5; c.fillRect(32 + Math.cos(a) * r, 34 + Math.sin(a) * r, 2, 2); }
  },
  yogurt(c) {
    c.fillStyle = grad(c, 14, 24, 50, 58, '#ffffff', '#dde6ee');
    c.beginPath(); c.moveTo(14, 26); c.lineTo(50, 26); c.lineTo(45, 58); c.lineTo(19, 58); c.closePath(); c.fill();
    ell(c, 32, 26, 18, 6, '#f7f7f7'); rr(c, 18, 36, 28, 10, 3, '#43a047');
  },
  cheese(c) {
    c.fillStyle = grad(c, 10, 20, 54, 56, '#ffe082', '#f9a825');
    c.beginPath(); c.moveTo(10, 46); c.lineTo(54, 30); c.lineTo(54, 50); c.lineTo(10, 58); c.closePath(); c.fill();
    c.fillStyle = '#fff3c4'; c.beginPath(); c.moveTo(10, 46); c.lineTo(36, 22); c.lineTo(54, 30); c.closePath(); c.fill();
    for (const [x, y, r] of [[22, 52, 3], [38, 46, 4], [48, 52, 2.5]]) circle(c, x, y, r, '#e0a800');
  },
  sugar(c) {
    rr(c, 14, 16, 36, 42, 6, '#ffffff', '#cfd8dc');
    rr(c, 14, 16, 36, 10, 6, '#1e88e5');
    for (const [x, y] of [[22, 36], [32, 42], [42, 34], [28, 50], [40, 50]]) rr(c, x - 3, y - 3, 6, 6, 1, '#eceff1', '#b0bec5');
  },
  lokum(c) {
    const cols = ['#f48fb1', '#ffffff', '#f48fb1', '#ffffff'];
    [[14, 36], [32, 36], [23, 22], [41, 22]].forEach(([x, y], i) => {
      rr(c, x, y, 16, 16, 3, cols[i], 'rgba(0,0,0,.08)');
      c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x + 2, y + 2, 3, 3); c.fillRect(x + 9, y + 8, 3, 3);
    });
  },
  teapot(c) {
    ell(c, 30, 40, 18, 15, grad(c, 12, 26, 48, 56, '#e53935', '#8e1b1b'));
    rr(c, 22, 20, 16, 8, 3, '#b71c1c'); circle(c, 30, 18, 3, '#ffd54f');
    c.strokeStyle = '#8e1b1b'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(46, 36); c.quadraticCurveTo(58, 30, 56, 22); c.stroke();
    c.beginPath(); c.arc(12, 40, 7, 1.2, 5); c.stroke();
    c.fillStyle = '#ffd54f'; c.fillRect(14, 40, 32, 3);
  },
  fabric(c) {
    c.save(); c.translate(32, 34); c.rotate(-0.3);
    rr(c, -22, -16, 44, 32, 5, grad(c, -22, -16, 22, 16, '#5c6bc0', '#303f9f'));
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
    for (let x = -16; x < 22; x += 8) { c.beginPath(); c.moveTo(x, -16); c.lineTo(x, 16); c.stroke(); }
    c.restore();
  },
  sweater(c) {
    c.fillStyle = grad(c, 8, 12, 56, 58, '#ef5350', '#b71c1c');
    c.beginPath(); c.moveTo(20, 12); c.lineTo(44, 12); c.lineTo(58, 26); c.lineTo(50, 34); c.lineTo(46, 30); c.lineTo(46, 58); c.lineTo(18, 58); c.lineTo(18, 30); c.lineTo(14, 34); c.lineTo(6, 26); c.closePath(); c.fill();
    c.fillStyle = '#fff'; for (let x = 20; x < 46; x += 6) c.fillRect(x, 36, 3, 3);
    ell(c, 32, 13, 7, 4, '#8e1b1b');
  },
  baklava(c) {
    c.fillStyle = grad(c, 8, 20, 56, 56, '#f6c35b', '#c07a1c');
    c.beginPath(); c.moveTo(32, 14); c.lineTo(56, 36); c.lineTo(32, 58); c.lineTo(8, 36); c.closePath(); c.fill();
    c.strokeStyle = '#8d5a17'; c.lineWidth = 1.5;
    for (const d of [-8, 0, 8]) { c.beginPath(); c.moveTo(20 + d, 36 - d); c.lineTo(44 + d, 36 - d); c.stroke(); }
    circle(c, 32, 34, 4, '#7cb342');
  },
  nail(c) {
    c.save(); c.translate(32, 32); c.rotate(-0.7);
    rr(c, -3, -22, 6, 40, 2, grad(c, -3, 0, 3, 0, '#cfd8dc', '#78909c'));
    rr(c, -9, -26, 18, 6, 2, '#90a4ae');
    c.restore();
  },
  plank(c) {
    c.save(); c.translate(32, 32); c.rotate(-0.35);
    rr(c, -26, -9, 52, 18, 3, grad(c, 0, -9, 0, 9, '#d7a465', '#a26b2e'));
    c.strokeStyle = 'rgba(90,50,10,.4)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-22, -2); c.lineTo(20, -3); c.stroke(); circle(c, 8, 3, 2.5, '#8a5523');
    c.restore();
  },
  paint(c) {
    rr(c, 16, 22, 32, 34, 4, grad(c, 16, 22, 48, 56, '#90caf9', '#1e88e5'));
    ell(c, 32, 22, 16, 5, '#bbdefb');
    c.fillStyle = '#e53935'; c.beginPath(); c.moveTo(22, 22); c.quadraticCurveTo(26, 34, 30, 22); c.fill();
    c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.arc(32, 22, 18, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  },
  shovel(c) {
    c.save(); c.translate(32, 32); c.rotate(0.6);
    rr(c, -2.5, -26, 5, 34, 2, '#8d6e63'); rr(c, -7, -28, 14, 5, 2, '#5d4037');
    c.fillStyle = grad(c, -10, 8, 10, 28, '#b0bec5', '#607d8b');
    c.beginPath(); c.moveTo(-10, 8); c.lineTo(10, 8); c.lineTo(8, 22); c.lineTo(0, 30); c.lineTo(-8, 22); c.closePath(); c.fill();
    c.restore();
  },
  axe(c) {
    c.save(); c.translate(32, 32); c.rotate(-0.5);
    rr(c, -2.5, -24, 5, 50, 2, '#8d6e63');
    c.fillStyle = grad(c, 0, -22, 20, -2, '#cfd8dc', '#607d8b');
    c.beginPath(); c.moveTo(2, -22); c.quadraticCurveTo(22, -24, 20, -10); c.quadraticCurveTo(14, -6, 2, -8); c.closePath(); c.fill();
    c.restore();
  },
  coin(c) {
    circle(c, 32, 32, 24, grad(c, 10, 10, 54, 54, '#ffe57f', '#f9a825'), '#c17900');
    circle(c, 32, 32, 16, null, 'rgba(193,121,0,.6)');
    c.fillStyle = '#c17900'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₺', 32, 34);
  },
  gem(c) {
    c.fillStyle = grad(c, 10, 10, 54, 54, '#80deea', '#00838f');
    c.beginPath(); c.moveTo(20, 14); c.lineTo(44, 14); c.lineTo(56, 28); c.lineTo(32, 56); c.lineTo(8, 28); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(20, 14); c.lineTo(32, 28); c.lineTo(8, 28); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(44, 14); c.lineTo(56, 28); c.lineTo(32, 28); c.closePath(); c.fill();
  },
  xp(c) {
    c.fillStyle = grad(c, 10, 10, 54, 54, '#b388ff', '#6200ea');
    c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 25, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(32 + Math.cos(a) * r, 33 + Math.sin(a) * r); }
    c.closePath(); c.fill();
  },
  pop(c) {
    circle(c, 22, 22, 8, '#ffb74d'); ell(c, 22, 44, 12, 12, '#42a5f5');
    circle(c, 42, 24, 7, '#ffcc80'); ell(c, 42, 46, 10, 10, '#ef5350');
  },
  clock(c) {
    circle(c, 32, 32, 22, '#fff', '#5d4037');
    c.strokeStyle = '#5d4037'; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 32); c.lineTo(32, 18); c.moveTo(32, 32); c.lineTo(42, 36); c.stroke();
  }
};

export function iconCanvas(key, size = 64) {
  const ck = key + '@' + size;
  if (cache.has(ck)) return cache.get(ck);
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.height = Math.round(size * dpr);
  const c = cv.getContext('2d');
  c.scale(size * dpr / 64, size * dpr / 64);
  (DRAW[key] || DRAW.coin)(c);
  cache.set(ck, cv);
  return cv;
}

const urlCache = new Map();
export function iconURL(key) {
  if (ICON_KEYS.has(key)) return `ic/${key}.webp`;
  if (urlCache.has(key)) return urlCache.get(key);
  const u = iconCanvas(key, 64).toDataURL('image/png');
  urlCache.set(key, u);
  return u;
}

export function drawIcon(ctx, key, x, y, size) {
  const im = iconImg(key);
  if (im) { const k = size / Math.max(im.width, im.height); ctx.drawImage(im, x - im.width * k / 2, y - im.height * k / 2, im.width * k, im.height * k); return; }
  ctx.drawImage(iconCanvas(key, 64), x - size / 2, y - size / 2, size, size);
}
