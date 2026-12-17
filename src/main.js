import './style.css';
import * as st from './state.js';
import { S, now } from './state.js';
import { ITEMS, ANIMALS, FACTORIES, HOUSES, COMMUNITY, DECOR, FIELD } from './data.js';
import { drawWorld, cam, toScreen, toGrid, screenToWorld, worldToScreen, mapBounds, TW, TH } from './render.js';
import * as ui from './ui.js';
import { T, setLang, detectLang } from './i18n.js';
import { loadSave, writeSave, nativeSetup, ads, iap, haptic, onBack, onPause, exitApp, NATIVE } from './platform.js';
import { askBirthYear } from './agegate.js';
import { loadSprites, spr } from './sprites.js';
import { sfx, setMusic, audio, unlockAudio } from './audio.js';
import { CONFIG } from './config.js';

const cv = document.getElementById('map');
const c = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;

const view = { selected: null, ghost: null, placing: null, moving: null, brush: null, floaters: [] };

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  clampCam();
}

function clampCam() {
  cam.z = Math.max(0.55, Math.min(2.2, cam.z));
  // Kamera merkezini açılmış bölgenin biraz dışına kadar sınırla (harita dışına kaçmasın)
  const r = S.data ? S.data.region : { x0: 6, y0: 6, x1: 15, y1: 15 };
  let gx = (cam.y / (TH / 2) + cam.x / (TW / 2)) / 2;
  let gy = (cam.y / (TH / 2) - cam.x / (TW / 2)) / 2;
  gx = Math.max(r.x0 - 0.5, Math.min(r.x1 + 1.5, gx));
  gy = Math.max(r.y0 - 0.5, Math.min(r.y1 + 1.5, gy));
  const s = toScreen(gx, gy);
  cam.x = s.x; cam.y = s.y;
}

function centerOn(gx, gy) {
  const s = toScreen(gx, gy);
  cam.x = s.x; cam.y = s.y; clampCam();
}

/* ---------------- Dokunma ---------------- */
const pointers = new Map();
let gesture = null;

function gridAtScreen(sx, sy) {
  const w = screenToWorld(sx, sy, W, H);
  return toGrid(w.x, w.y);
}

// Ekrandaki noktaya en uygun nesne (binalar dikey olarak yukarı taştığı için biraz aşağıyı da dener)
function pickObject(sx, sy) {
  for (const dy of [0, 14, 28, 44]) {
    const g = gridAtScreen(sx, sy + dy * cam.z);
    const o = st.objectAt(g.x, g.y);
    if (o && (dy === 0 || o.kind !== 'field')) return o;
  }
  return null;
}

cv.addEventListener('pointerdown', e => {
  unlockAudio();
  cv.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z };
    return;
  }
  const o = pickObject(e.clientX, e.clientY);
  gesture = { type: 'maybe', sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, o, t: performance.now(), moved: false, harvested: new Set() };
  if (view.placing || view.moving) {
    const g = gridAtScreen(e.clientX, e.clientY);
    const size = (view.placing ? view.placing.size : view.moving.size);
    if (view.ghost && g.x >= view.ghost.x - 1 && g.x <= view.ghost.x + size && g.y >= view.ghost.y - 1 && g.y <= view.ghost.y + size) gesture.type = 'dragGhost';
  } else if (o && o.kind === 'field' && o.crop && o.readyAt <= now()) {
    gesture.type = 'harvestSwipe';
    swipeHarvest(o, gesture);
  } else if (o && o.kind === 'field' && !o.crop && view.brush) {
    gesture.type = 'plantSwipe';
    swipePlant(o, gesture);
  }
});

cv.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!gesture) return;
  if (gesture.type === 'pinch' && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    cam.z = gesture.z * Math.hypot(a.x - b.x, a.y - b.y) / gesture.d;
    clampCam();
    return;
  }
  const dx = e.clientX - gesture.sx, dy = e.clientY - gesture.sy;
  if (Math.hypot(dx, dy) > 8) gesture.moved = true;
  if (gesture.type === 'harvestSwipe') { const o = pickObject(e.clientX, e.clientY); if (o) swipeHarvest(o, gesture); return; }
  if (gesture.type === 'plantSwipe') { const o = pickObject(e.clientX, e.clientY); if (o) swipePlant(o, gesture); return; }
  if (gesture.type === 'dragGhost') { moveGhostTo(e.clientX, e.clientY); return; }
  if (gesture.moved) {
    gesture.type = 'pan';
    cam.x = gesture.cx - dx / cam.z; cam.y = gesture.cy - dy / cam.z;
    clampCam();
  }
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  if (!gesture) return;
  if (gesture.type === 'pinch') { if (pointers.size === 0) gesture = null; return; }
  if (!gesture.moved && (gesture.type === 'maybe' || gesture.type === 'dragGhost')) onTap(e.clientX, e.clientY, gesture.o);
  if ((gesture.type === 'harvestSwipe' || gesture.type === 'plantSwipe') && !gesture.moved && gesture.type === 'plantSwipe' && !gesture.harvested.size) onTap(e.clientX, e.clientY, gesture.o);
  gesture = null;
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('wheel', e => { e.preventDefault(); cam.z *= e.deltaY < 0 ? 1.1 : 0.9; clampCam(); }, { passive: false });

function swipeHarvest(o, g) {
  if (g.harvested.has(o.id) || o.kind !== 'field') return;
  if (!o.crop || o.readyAt > now()) return;
  const r = st.harvest(o);
  g.harvested.add(o.id);
  if (!r.ok) { ui.failMsg(r); return; }
  sfx('harvest'); haptic.tap();
  floatAt(o, ITEMS[r.item].icon, '+' + r.n);
  if (r.drop) floatAt(o, ITEMS[r.drop].icon, '+1', 0.3);
  refresh();
  tutorialCheck();
}

function swipePlant(o, g) {
  if (g.harvested.has(o.id) || o.kind !== 'field' || o.crop || !view.brush) return;
  g.harvested.add(o.id);
  const r = st.plant(o, view.brush);
  if (!r.ok) { ui.failMsg(r); view.brush = null; ui.setTip(''); return; }
  sfx('plant'); haptic.tap(); refresh(); tutorialCheck();
}

function onTap(sx, sy, o) {
  if (view.placing || view.moving) { moveGhostTo(sx, sy); return; }
  if (ui.isPanelOpen()) ui.closePanels();
  if (!o) { view.selected = null; view.brush = null; ui.setTip(tutorialText()); return; }
  sfx('tap');
  // Hazır olanı hemen topla
  if (o.kind === 'pen' && st.penStatus(o).ready) { view.selected = o; collect(o); return; }
  if (o.kind === 'factory') { st.tickFactory(o); if (o.done.length) { view.selected = o; collect(o); return; } }
  if (o.kind === 'field' && !o.crop && view.brush) {
    const r = st.plant(o, view.brush);
    if (r.ok) { sfx('plant'); refresh(); return; }
  }
  view.brush = null;
  view.selected = o;
  ui.openObject(o);
}

function collect(o) {
  const r = o.kind === 'pen' ? st.collectAnimals(o) : st.collectFactory(o);
  if (!r.ok) { ui.failMsg(r); return r; }
  sfx('harvest'); haptic.good();
  if (r.item) floatAt(o, ITEMS[r.item].icon, '+' + r.n);
  if (r.items) Object.entries(r.items).forEach(([k, n], i) => floatAt(o, ITEMS[k].icon, '+' + n, i * 0.25));
  if (r.drop) floatAt(o, ITEMS[r.drop].icon, '+1', 0.4);
  refresh();
  return r;
}

function floatAt(o, icon, text, delay = 0) {
  const s = toScreen(o.x + o.size / 2, o.y + o.size / 2);
  view.floaters.push({ x: s.x, y: s.y - 30, icon, text, age: -delay, life: 1.2 });
}

/* ---------------- Yerleştirme ---------------- */
function defSize(kind, type) { const d = st.defOf(kind, type); return d.size || 1; }

function startPlacing(kind, type) {
  view.selected = null; view.brush = null;
  const size = defSize(kind, type);
  view.placing = { kind, type, size };
  const g = gridAtScreen(W / 2, H / 2);
  // Ortaya yakın boş bir yer bul
  let best = null;
  for (let r = 0; r < 12 && !best; r++) for (let dx = -r; dx <= r && !best; dx++) for (let dy = -r; dy <= r && !best; dy++) {
    if (st.canPlaceAt(g.x + dx, g.y + dy, size)) best = { x: g.x + dx, y: g.y + dy };
  }
  setGhost(best || g, size);
  ui.setTip(T('place'));
}

function startMoving(o) {
  view.selected = null; view.brush = null;
  view.moving = o;
  setGhost({ x: o.x, y: o.y }, o.size);
}

function setGhost(g, size) {
  view.ghost = { x: g.x, y: g.y, size, ok: st.canPlaceAt(g.x, g.y, size, view.moving ? view.moving.id : null) };
  ui.showPlaceBar(confirmPlace, cancelPlace, view.ghost.ok);
}

function moveGhostTo(sx, sy) {
  const size = view.ghost.size;
  const g = gridAtScreen(sx, sy + 8 * cam.z);
  const x = g.x - Math.floor((size - 1) / 2), y = g.y - Math.floor((size - 1) / 2);
  if (x !== view.ghost.x || y !== view.ghost.y) setGhost({ x, y }, size);
}

function confirmPlace() {
  const g = view.ghost;
  if (!g.ok) { ui.toast(T('cantPlace'), 'bad'); sfx('bad'); return; }
  if (view.placing) {
    const p = view.placing;
    const r = st.buy(p.kind, p.type, g.x, g.y);
    if (!r.ok) { ui.failMsg(r); return; }
    sfx('build'); haptic.good();
    // Tarlaları art arda koymayı kolaylaştır
    if (p.kind === 'field' && st.canBuy('field', 'field').ok) {
      const nx = g.x + 1;
      setGhost({ x: nx, y: g.y }, 1);
      refresh(); tutorialCheck();
      return;
    }
  } else if (view.moving) {
    const r = st.moveObject(view.moving, g.x, g.y);
    if (!r.ok) { ui.failMsg(r); return; }
    sfx('build');
  }
  cancelPlace();
  refresh();
  tutorialCheck();
}

function cancelPlace() {
  view.placing = null; view.moving = null; view.ghost = null;
  ui.hidePlaceBar(); ui.setTip(tutorialText());
}

/* ---------------- Menü küçük resimleri ---------------- */
function thumb(kind, type) {
  const size = defSize(kind, type);
  const oc = document.createElement('canvas');
  oc.width = 160; oc.height = 140;
  const x = oc.getContext('2d');
  const sp = spr(kind === 'field' ? 'soil' : type);
  if (sp) {
    const k = Math.min(150 / sp.w, 132 / sp.h);
    x.drawImage(sp.im, 80 - sp.w * k / 2, 136 - sp.h * k, sp.w * k, sp.h * k);
    if (kind === 'field') { const cs = spr('crop_bugday'); if (cs) { const w = 70, h = w * cs.h / cs.w; x.drawImage(cs.im, 80 - w / 2, 100 - h, w, h); } }
    return oc.toDataURL();
  }
  const fake = { id: -1, kind, type, x: 0, y: 0, size, crop: kind === 'field' ? 'bugday' : null, readyAt: now() - 1, animals: kind === 'pen' ? [{ fed: false }, { fed: false }, { fed: false }] : [], queue: [], done: [], slots: 3, builtAt: 0 };
  x.save();
  const center = toScreen(size / 2, size / 2);
  const sc = size === 1 ? 1.5 : 0.9;
  x.translate(80, 100); x.scale(sc, sc); x.translate(-center.x, -center.y + (size === 1 ? 6 : 14));
  drawSingle(x, fake);
  x.restore();
  return oc.toDataURL();
}
import * as R from './render.js';
function drawSingle(ctx, o) {
  // render.js içindeki çizimi kullanmak için küçük bir dünya kurar
  const saved = S.data;
  S.data = { ...saved, objects: [o], region: { x0: -99, y0: -99, x1: 99, y1: 99 } };
  try { R.drawObjectOnly(ctx, o); } finally { S.data = saved; }
}

/* ---------------- Eğitim ---------------- */
function tutorialText() {
  const t = S.data.tutorial;
  if (t === 0) return T('tut1');
  if (t === 1) return T('tut2');
  if (t === 2) return T('tut3');
  if (t === 3) return S.data.level >= 2 ? T('tut4') : '';
  return '';
}
function tutorialCheck() {
  const d = S.data;
  const before = d.tutorial;
  if (d.tutorial === 0 && d.stats.harvested > 0) d.tutorial = 1;
  if (d.tutorial === 1 && d.objects.some(o => o.kind === 'field' && o.crop)) d.tutorial = 2;
  if (d.tutorial === 2 && d.ordersDone > 0) d.tutorial = 3;
  if (d.tutorial === 3 && st.countKind('factory', 'degirmen')) { d.tutorial = 4; ui.toast(T('tutDone'), 'good'); }
  if (before !== d.tutorial) st.save();
  if (!view.placing && !view.moving) ui.setTip(view.brush ? '' : tutorialText());
}

/* ---------------- Döngü ---------------- */
let last = performance.now(), hudTimer = 0;
function loop(ts) {
  const dt = Math.min(0.1, (ts - last) / 1000); last = ts;
  view.floaters.forEach(f => f.age += dt);
  view.floaters = view.floaters.filter(f => f.age < f.life);
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.fillStyle = '#5f8a34'; c.fillRect(0, 0, W, H);
  drawWorld(c, W, H, view);
  hudTimer += dt;
  if (hudTimer > 0.5) { hudTimer = 0; ui.updateHUD(); ui.tickTimers(); }
  requestAnimationFrame(loop);
}

function refresh() { ui.updateHUD(); }

function applySettings() {
  const d = S.data;
  audio.sound = d.sound !== false;
  setMusic(d.music !== false);
  haptic.on = d.vibration !== false;
  window.__noAds = !!d.noAds;
}

/* ---------------- Başlatma ---------------- */
async function boot() {
  await loadSprites();
  setLang(detectLang());
  resize();
  window.addEventListener('resize', resize);
  await nativeSetup();
  const raw = await loadSave();
  const d = st.sanitize(raw) || st.newGame();
  S.data = d;
  st.setSaver(writeSave);
  ui.bindUI({ startPlacing, startMoving, thumb, collect, refresh, applySettings, setBrush: k => { view.brush = k; ui.setTip(''); }, onPanelClose: () => {} });
  ui.buildHUD();
  applySettings();
  centerOn(10.5, 10.5);
  cam.z = Math.min(1.6, Math.max(0.9, W / 300));
  clampCam();

  st.on((type, p) => {
    if (type === 'levelup') { ui.showLevelUp(p.level, p.reward); haptic.good(); }
    refresh();
  });

  iap.onGrant = id => {
    if (id === CONFIG.IAP.removeAds) { S.data.noAds = true; window.__noAds = true; st.save(); return; }
    const p = CONFIG.IAP.gems.find(g => g.id === id);
    if (p) st.grantGems(p.gems);
    refresh();
  };

  requestAnimationFrame(loop);
  document.getElementById('splash')?.remove();

  if (!d.birthYear) {
    d.birthYear = await askBirthYear();
    st.saveNow();
  }
  ui.setTip(tutorialText());
  setTimeout(() => { ads.init(d.birthYear); iap.init(); }, 400);
  if (st.dailyAvailable() && d.ordersDone > 0) setTimeout(() => ui.openDaily(), 900);

  onBack(() => {
    if (view.placing || view.moving) return cancelPlace();
    if (ui.isPanelOpen()) return ui.closePanels();
    exitApp();
  });
  onPause(() => st.saveNow());
  document.addEventListener('visibilitychange', () => { if (document.hidden) st.saveNow(); });
}

boot();
window.__bk = { S, st, view, cam, scr: (gx, gy) => { const s = toScreen(gx, gy); return worldToScreen(s.x, s.y, W, H); } };
