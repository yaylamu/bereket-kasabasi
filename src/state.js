// Oyun durumu ve kuralları. Arayüzden bağımsızdır; her işlem {ok, msg} döndürür.
import {
  ITEMS, CROPS, ANIMALS, FACTORIES, HOUSES, COMMUNITY, DECOR, FIELD,
  xpForLevel, maxFields, MAX_LEVEL, START, MAP_W, MAP_H, START_REGION
} from './data.js';

export const now = () => Date.now() / 1000;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export const S = { data: null, listeners: new Set(), events: [] };

export function on(fn) { S.listeners.add(fn); return () => S.listeners.delete(fn); }
function emit(type, payload) {
  S.events.push({ type, payload });
  S.listeners.forEach(fn => { try { fn(type, payload); } catch (e) { console.error(e); } });
}

/* ---------------- Başlangıç ve kayıt ---------------- */

export function newGame() {
  const d = {
    v: 1,
    coins: START.coins, gems: START.gems, level: START.level, xp: START.xp,
    inventory: { ...START.inventory },
    barnCap: START.barnCap, barnLevel: 1,
    region: { ...START_REGION },
    objects: [], nextId: 1,
    orders: [], ordersDone: 0,
    lastDaily: '', dailyStreak: 0,
    tutorial: 0,
    sound: true, music: true,
    birthYear: 0, noAds: false,
    lastSeen: now(),
    stats: { harvested: 0, produced: 0, coinsEarned: 0 }
  };
  S.data = d;
  // Başlangıç kasabası
  const c = { x: 10, y: 10 };
  for (let i = 0; i < 6; i++) place('field', 'field', c.x - 3 + (i % 3), c.y + 1 + Math.floor(i / 3), true);
  // İlk tarlalarda buğday ekili ve hazır
  d.objects.filter(o => o.kind === 'field').slice(0, 3).forEach(o => { o.crop = 'bugday'; o.readyAt = now() - 1; });
  place('house', 'ev1', c.x + 1, c.y - 2, true);
  place('house', 'ev1', c.x + 2, c.y - 2, true);
  place('community', 'cesme', c.x - 1, c.y - 2, true);
  place('decor', 'agac', c.x + 3, c.y + 2, true);
  place('decor', 'agac', c.x - 4, c.y - 1, true);
  // Engeller (temizlenebilir ağaç/kaya)
  const obs = [[7, 7, 'tree'], [14, 7, 'rock'], [7, 14, 'rock'], [14, 13, 'tree'], [13, 8, 'tree'], [8, 9, 'tree']];
  obs.forEach(([x, y, t]) => { if (isFree(x, y, 1)) d.objects.push({ id: d.nextId++, kind: 'obstacle', type: t, x, y, size: 1 }); });
  // Bölge dışına da süs ağaçları (genişleyince temizlenecek)
  for (let i = 0; i < 40; i++) {
    const x = rnd(0, MAP_W - 1), y = rnd(0, MAP_H - 1);
    if (!inRegion(x, y) && isFree(x, y, 1)) d.objects.push({ id: d.nextId++, kind: 'obstacle', type: Math.random() < 0.75 ? 'tree' : 'rock', x, y, size: 1 });
  }
  refillOrders();
  return d;
}

export function sanitize(d) {
  if (!d || d.v !== 1 || !Array.isArray(d.objects)) return null;
  d.inventory = d.inventory || {};
  for (const k of Object.keys(d.inventory)) if (!ITEMS[k] || !(d.inventory[k] > 0)) delete d.inventory[k];
  d.coins = Math.max(0, Math.floor(d.coins || 0));
  d.gems = Math.max(0, Math.floor(d.gems || 0));
  d.level = Math.min(MAX_LEVEL, Math.max(1, d.level | 0));
  d.stats = d.stats || { harvested: 0, produced: 0, coinsEarned: 0 };
  d.orders = Array.isArray(d.orders) ? d.orders : [];
  return d;
}

/* ---------------- Yardımcılar ---------------- */

export const t = (obj, lang) => obj[lang] || obj.tr;
export const itemName = (k, lang = 'tr') => t(ITEMS[k], lang);
export const have = k => S.data.inventory[k] || 0;
export function barnUsed() {
  let n = 0;
  for (const [k, v] of Object.entries(S.data.inventory)) if (!ITEMS[k].material) n += v;
  return n;
}
export function barnFree() { return S.data.barnCap - barnUsed(); }

function add(k, n) {
  const inv = S.data.inventory;
  inv[k] = (inv[k] || 0) + n;
  if (inv[k] <= 0) delete inv[k];
}

export function hasAll(req, mult = 1) {
  return Object.entries(req).every(([k, n]) => have(k) >= n * mult);
}
export function missing(req, mult = 1) {
  const m = {};
  for (const [k, n] of Object.entries(req)) if (have(k) < n * mult) m[k] = n * mult - have(k);
  return m;
}
function take(req, mult = 1) { for (const [k, n] of Object.entries(req)) add(k, -n * mult); }

export function inRegion(x, y) {
  const r = S.data.region;
  return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
}

export function objectAt(x, y) {
  return S.data.objects.find(o => x >= o.x && x < o.x + o.size && y >= o.y && y < o.y + o.size);
}

export function isFree(x, y, size, ignoreId = null) {
  for (let dx = 0; dx < size; dx++) for (let dy = 0; dy < size; dy++) {
    const tx = x + dx, ty = y + dy;
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return false;
    const o = objectAt(tx, ty);
    if (o && o.id !== ignoreId) return false;
  }
  return true;
}
export function canPlaceAt(x, y, size, ignoreId = null) {
  for (let dx = 0; dx < size; dx++) for (let dy = 0; dy < size; dy++) if (!inRegion(x + dx, y + dy)) return false;
  return isFree(x, y, size, ignoreId);
}

export function defOf(kind, type) {
  if (kind === 'field') return FIELD;
  if (kind === 'pen') return ANIMALS[type];
  if (kind === 'factory') return FACTORIES[type];
  if (kind === 'house') return HOUSES[type];
  if (kind === 'community') return COMMUNITY[type];
  if (kind === 'decor') return DECOR[type];
  return null;
}

export function population() {
  let pop = 0;
  for (const o of S.data.objects) if (o.kind === 'house' && o.builtAt <= now()) pop += HOUSES[o.type].pop;
  return pop;
}
export function plannedPopulation() {
  let pop = 0;
  for (const o of S.data.objects) if (o.kind === 'house') pop += HOUSES[o.type].pop;
  return pop;
}
export function popCap() {
  let cap = 40;
  for (const o of S.data.objects) if (o.kind === 'community') cap += COMMUNITY[o.type].cap;
  return cap;
}
export const countKind = (kind, type) => S.data.objects.filter(o => o.kind === kind && (!type || o.type === type)).length;

/* ---------------- Yerleştirme / satın alma ---------------- */

function place(kind, type, x, y, free = false) {
  const def = defOf(kind, type);
  const o = { id: S.data.nextId++, kind, type, x, y, size: def.size || 1 };
  if (kind === 'field') { o.crop = null; o.readyAt = 0; }
  if (kind === 'pen') { o.animals = []; }
  if (kind === 'factory') { o.queue = []; o.slots = 3; o.done = []; }
  if (kind === 'house') { o.builtAt = free ? now() - 1 : now() + def.time; }
  S.data.objects.push(o);
  return o;
}

export function buyCost(kind, type) {
  const def = defOf(kind, type);
  if (kind === 'field') {
    const n = countKind('field');
    return Math.round(FIELD.cost * Math.pow(1.12, Math.max(0, n - 6)));
  }
  if (kind === 'decor' || kind === 'field') return def.cost;
  // Aynı binadan ikincisi daha pahalı
  const n = countKind(kind, type);
  return Math.round(def.cost * (1 + n * 0.6));
}

export function canBuy(kind, type) {
  const d = S.data, def = defOf(kind, type);
  if (d.level < (def.level || 1)) return { ok: false, msg: 'lvl', need: def.level };
  if (kind === 'field' && countKind('field') >= maxFields(d.level)) return { ok: false, msg: 'maxFields' };
  if (kind === 'factory' && countKind('factory', type) >= 1) return { ok: false, msg: 'owned' };
  if (kind === 'pen' && countKind('pen', type) >= 2) return { ok: false, msg: 'owned' };
  if (kind === 'community' && countKind('community', type) >= 1) return { ok: false, msg: 'owned' };
  if (kind === 'factory' && population() < def.pop) return { ok: false, msg: 'pop', need: def.pop };
  if (kind === 'house' && plannedPopulation() + def.pop > popCap()) return { ok: false, msg: 'popCap' };
  if (d.coins < buyCost(kind, type)) return { ok: false, msg: 'coins' };
  return { ok: true };
}

export function buy(kind, type, x, y) {
  const chk = canBuy(kind, type);
  if (!chk.ok) return chk;
  const def = defOf(kind, type);
  if (!canPlaceAt(x, y, def.size || 1)) return { ok: false, msg: 'place' };
  const cost = buyCost(kind, type);
  S.data.coins -= cost;
  const o = place(kind, type, x, y);
  if (kind === 'pen') o.animals.push({ readyAt: 0, fed: false });
  gainXp(Math.max(1, Math.round(cost / 40)));
  emit('built', o);
  save();
  return { ok: true, obj: o };
}

export function moveObject(o, x, y) {
  if (o.kind === 'obstacle') return { ok: false };
  if (!canPlaceAt(x, y, o.size, o.id)) return { ok: false, msg: 'place' };
  o.x = x; o.y = y;
  save();
  return { ok: true };
}

export function sellObject(o) {
  if (!['decor'].includes(o.kind)) return { ok: false };
  S.data.objects = S.data.objects.filter(x => x !== o);
  S.data.coins += Math.round(defOf(o.kind, o.type).cost / 2);
  save();
  return { ok: true };
}

export function clearObstacle(o) {
  const cost = o.type === 'tree' ? 20 + S.data.level * 5 : 40 + S.data.level * 8;
  if (!inRegion(o.x, o.y)) return { ok: false, msg: 'region' };
  if (S.data.coins < cost) return { ok: false, msg: 'coins' };
  S.data.coins -= cost;
  S.data.objects = S.data.objects.filter(x => x !== o);
  gainXp(3);
  const drop = maybeMaterial(0.5);
  emit('cleared', { o, drop });
  save();
  return { ok: true, drop };
}
export function obstacleCost(o) { return o.type === 'tree' ? 20 + S.data.level * 5 : 40 + S.data.level * 8; }

/* ---------------- Tarlalar ---------------- */

export function unlockedCrops() {
  return Object.keys(CROPS).filter(k => CROPS[k].level <= S.data.level);
}

export function plant(o, crop) {
  const c = CROPS[crop];
  if (o.kind !== 'field' || o.crop) return { ok: false };
  if (S.data.level < c.level) return { ok: false, msg: 'lvl', need: c.level };
  if (S.data.coins < c.seedCost) return { ok: false, msg: 'coins' };
  // Tohum olarak 1 adet ürün gerekir (buğday hariç ücretsiz ilk tohum)
  if (crop !== 'bugday' && have(crop) < 1 && S.data.coins < c.seedCost + ITEMS[crop].price) return { ok: false, msg: 'seed' };
  if (crop !== 'bugday') {
    if (have(crop) >= 1) add(crop, -1);
    else S.data.coins -= ITEMS[crop].price;
  }
  S.data.coins -= c.seedCost;
  o.crop = crop;
  o.readyAt = now() + c.time;
  save();
  return { ok: true };
}

export function harvest(o) {
  if (o.kind !== 'field' || !o.crop || o.readyAt > now()) return { ok: false };
  const c = CROPS[o.crop];
  if (barnFree() < c.yield) return { ok: false, msg: 'barn' };
  add(o.crop, c.yield);
  gainXp(ITEMS[o.crop].xp);
  S.data.stats.harvested += c.yield;
  const crop = o.crop;
  o.crop = null; o.readyAt = 0;
  const drop = maybeMaterial(0.06);
  emit('harvest', { o, item: crop, n: c.yield, drop });
  save();
  return { ok: true, item: crop, n: c.yield, drop };
}

/* ---------------- Hayvanlar ---------------- */

export function buyAnimal(o) {
  const a = ANIMALS[o.type];
  if (o.animals.length >= a.slots) return { ok: false, msg: 'full' };
  const cost = Math.round(a.animalCost * (1 + o.animals.length * 0.25));
  if (S.data.coins < cost) return { ok: false, msg: 'coins' };
  S.data.coins -= cost;
  o.animals.push({ readyAt: 0, fed: false });
  gainXp(2);
  save();
  return { ok: true };
}
export function animalCost(o) {
  const a = ANIMALS[o.type];
  return Math.round(a.animalCost * (1 + o.animals.length * 0.25));
}

export function feedAll(o) {
  const a = ANIMALS[o.type];
  let fed = 0;
  for (const an of o.animals) {
    if (an.fed) continue;
    if (!hasAll(a.input)) break;
    take(a.input);
    an.fed = true;
    an.readyAt = now() + a.time;
    fed++;
  }
  if (!fed) return { ok: false, msg: 'input', need: a.input };
  save();
  return { ok: true, n: fed };
}

export function collectAnimals(o) {
  const a = ANIMALS[o.type];
  let n = 0, full = false;
  for (const an of o.animals) {
    if (an.fed && an.readyAt <= now()) {
      if (barnFree() < 1) { full = true; break; }
      add(a.product, 1);
      gainXp(ITEMS[a.product].xp);
      an.fed = false; an.readyAt = 0;
      n++;
    }
  }
  if (!n) return { ok: false, msg: full ? 'barn' : 'none' };
  S.data.stats.produced += n;
  const drop = maybeMaterial(0.05 * n);
  emit('collect', { o, item: a.product, n, drop });
  save();
  return { ok: true, n, item: a.product, drop };
}

export function penStatus(o) {
  let ready = 0, working = 0, hungry = 0, next = Infinity;
  for (const an of o.animals) {
    if (!an.fed) hungry++;
    else if (an.readyAt <= now()) ready++;
    else { working++; next = Math.min(next, an.readyAt); }
  }
  return { ready, working, hungry, next };
}

/* ---------------- Fabrikalar ---------------- */

export function recipesOf(o) {
  return FACTORIES[o.type].recipes.map((r, i) => ({ ...r, idx: i, locked: (r.level || 1) > S.data.level }));
}

export function startProduction(o, idx) {
  const r = FACTORIES[o.type].recipes[idx];
  if (!r || (r.level || 1) > S.data.level) return { ok: false, msg: 'lvl', need: r && r.level };
  if (o.queue.length >= o.slots) return { ok: false, msg: 'queue' };
  if (!hasAll(r.in)) return { ok: false, msg: 'input', need: missing(r.in) };
  take(r.in);
  const last = o.queue.length ? o.queue[o.queue.length - 1].endAt : now();
  const start = Math.max(last, now());
  o.queue.push({ idx, endAt: start + r.time, dur: r.time });
  save();
  return { ok: true };
}

// Bitmiş işleri "done" listesine taşı
export function tickFactory(o) {
  while (o.queue.length && o.queue[0].endAt <= now()) {
    const j = o.queue.shift();
    o.done.push(j.idx);
  }
}

export function collectFactory(o) {
  tickFactory(o);
  if (!o.done.length) return { ok: false, msg: 'none' };
  const f = FACTORIES[o.type];
  const got = {};
  while (o.done.length) {
    const r = f.recipes[o.done[0]];
    if (barnFree() < r.qty) { if (!Object.keys(got).length) return { ok: false, msg: 'barn' }; break; }
    o.done.shift();
    add(r.out, r.qty);
    got[r.out] = (got[r.out] || 0) + r.qty;
    gainXp(ITEMS[r.out].xp * r.qty);
    S.data.stats.produced += r.qty;
  }
  const drop = maybeMaterial(0.08);
  emit('collect', { o, items: got, drop });
  save();
  return { ok: true, items: got, drop };
}

export function slotCost(o) { return 10 + (o.slots - 3) * 8; }
export function addSlot(o) {
  if (o.slots >= 6) return { ok: false, msg: 'max' };
  const c = slotCost(o);
  if (S.data.gems < c) return { ok: false, msg: 'gems' };
  S.data.gems -= c;
  o.slots++;
  save();
  return { ok: true };
}

/* ---------------- Hızlandırma ---------------- */

export function remainingOf(o) {
  const n = now();
  if (o.kind === 'field' && o.crop) return Math.max(0, o.readyAt - n);
  if (o.kind === 'house') return Math.max(0, o.builtAt - n);
  if (o.kind === 'factory' && o.queue.length) return Math.max(0, o.queue[0].endAt - n);
  if (o.kind === 'pen') { const s = penStatus(o); return s.working ? Math.max(0, s.next - n) : 0; }
  return 0;
}
export const skipCost = sec => Math.max(1, Math.ceil(sec / 90));

// Bir sonraki işi bitirir. byAd: ödüllü reklamla bedava
export function speedUp(o, byAd = false) {
  const rem = remainingOf(o);
  if (rem <= 0) return { ok: false };
  if (!byAd) {
    const c = skipCost(rem);
    if (S.data.gems < c) return { ok: false, msg: 'gems' };
    S.data.gems -= c;
  }
  const n = now();
  if (o.kind === 'field') o.readyAt = n - 0.1;
  else if (o.kind === 'house') o.builtAt = n - 0.1;
  else if (o.kind === 'factory') {
    const shift = o.queue[0].endAt - n;
    o.queue.forEach(j => { j.endAt -= shift; });
    tickFactory(o);
  } else if (o.kind === 'pen') {
    const s = penStatus(o);
    o.animals.forEach(an => { if (an.fed && an.readyAt <= s.next + 0.01) an.readyAt = n - 0.1; });
  }
  save();
  return { ok: true };
}

/* ---------------- Siparişler ---------------- */

function producibleItems() {
  const d = S.data, list = [];
  unlockedCrops().forEach(k => list.push(k));
  for (const o of d.objects) {
    if (o.kind === 'pen' && o.animals.length) list.push(ANIMALS[o.type].product);
    if (o.kind === 'factory') FACTORIES[o.type].recipes.forEach(r => { if ((r.level || 1) <= d.level) list.push(r.out); });
  }
  return [...new Set(list)];
}

export function makeOrder() {
  let pool = producibleItems();
  const early = (S.data.ordersDone || 0) < 3 && S.data.level < 3;
  if (early) {
    // İlk siparişler kolay: elde olanla teslim edilebilsin
    pool = pool.filter(k => k === 'bugday' || k === 'misir');
    if (S.data.ordersDone === 0 || !pool.length) pool = ['bugday'];
  }
  const nTypes = Math.min(pool.length, early ? 1 : rnd(1, S.data.level < 3 ? 2 : 3));
  const picked = [];
  // Daha değerli (işlenmiş) ürünleri biraz öne çıkar
  const weighted = pool.flatMap(k => (ITEMS[k].price > 10 ? [k, k] : [k]));
  while (picked.length < nTypes) {
    const k = weighted[rnd(0, weighted.length - 1)];
    if (!picked.includes(k)) picked.push(k);
  }
  const items = {};
  let value = 0, xp = 0;
  for (const k of picked) {
    const p = ITEMS[k].price;
    const q = early ? rnd(2, 3) : p <= 3 ? rnd(3, 8) : p <= 15 ? rnd(2, 5) : rnd(1, 3);
    items[k] = q;
    value += p * q; xp += ITEMS[k].xp * q;
  }
  return {
    id: Math.random().toString(36).slice(2, 9),
    items,
    coins: Math.round(value * 1.35 + 5),
    xp: Math.round(xp * 1.2 + 2),
    waitUntil: 0
  };
}

export function refillOrders() {
  const d = S.data;
  while (d.orders.length < 6) d.orders.push(makeOrder());
}

export function deliverOrder(id) {
  const d = S.data, o = d.orders.find(x => x.id === id);
  if (!o || o.waitUntil > now()) return { ok: false };
  if (!hasAll(o.items)) return { ok: false, msg: 'input', need: missing(o.items) };
  take(o.items);
  d.coins += o.coins;
  d.stats.coinsEarned += o.coins;
  gainXp(o.xp);
  d.ordersDone++;
  // Ara sıra elmas ödülü
  let gem = 0;
  if (d.ordersDone % 7 === 0) { gem = 1; d.gems += 1; }
  const idx = d.orders.indexOf(o);
  const fresh = makeOrder();
  fresh.waitUntil = now() + 20;
  d.orders[idx] = fresh;
  emit('order', { coins: o.coins, xp: o.xp, gem });
  save();
  return { ok: true, coins: o.coins, xp: o.xp, gem };
}

export function discardOrder(id) {
  const d = S.data, idx = d.orders.findIndex(x => x.id === id);
  if (idx < 0) return { ok: false };
  const fresh = makeOrder();
  fresh.waitUntil = now() + 60;
  d.orders[idx] = fresh;
  save();
  return { ok: true };
}

/* ---------------- Ambar, pazar, genişleme ---------------- */

export function barnUpgradeNeed() {
  const n = 1 + Math.floor((S.data.barnLevel - 1) * 1.5);
  return { civi: n, tahta: n, boya: n };
}
export function upgradeBarn() {
  const need = barnUpgradeNeed();
  if (!hasAll(need)) return { ok: false, msg: 'input', need: missing(need) };
  take(need);
  S.data.barnLevel++;
  S.data.barnCap += 25;
  gainXp(10);
  save();
  return { ok: true };
}

export function sellItem(k, n) {
  n = Math.min(n, have(k));
  if (n <= 0) return { ok: false };
  add(k, -n);
  const c = ITEMS[k].price * n;
  S.data.coins += c;
  save();
  return { ok: true, coins: c };
}

export function expansionCost() {
  const r = S.data.region;
  const size = r.x1 - r.x0 + 1;
  const steps = size - 10;
  return { coins: 400 + steps * 450, need: { kurek: 1 + steps, balta: 1 + steps } };
}
export function canExpand() {
  const r = S.data.region;
  return r.x0 > 0 || r.y0 > 0 || r.x1 < MAP_W - 1 || r.y1 < MAP_H - 1;
}
export function expand() {
  if (!canExpand()) return { ok: false, msg: 'max' };
  const c = expansionCost();
  if (S.data.coins < c.coins) return { ok: false, msg: 'coins' };
  if (!hasAll(c.need)) return { ok: false, msg: 'input', need: missing(c.need) };
  S.data.coins -= c.coins;
  take(c.need);
  const r = S.data.region;
  r.x0 = Math.max(0, r.x0 - 1); r.y0 = Math.max(0, r.y0 - 1);
  r.x1 = Math.min(MAP_W - 1, r.x1 + 1); r.y1 = Math.min(MAP_H - 1, r.y1 + 1);
  gainXp(20);
  save();
  return { ok: true };
}

/* ---------------- XP, seviye, ödüller ---------------- */

function maybeMaterial(chance) {
  if (Math.random() >= chance) return null;
  const mats = S.data.level >= 4 ? ['civi', 'tahta', 'boya', 'kurek', 'balta'] : ['civi', 'tahta', 'boya'];
  const k = mats[rnd(0, mats.length - 1)];
  add(k, 1);
  return k;
}

export function gainXp(n) {
  const d = S.data;
  if (d.level >= MAX_LEVEL) return;
  d.xp += n;
  while (d.level < MAX_LEVEL && d.xp >= xpForLevel(d.level)) {
    d.xp -= xpForLevel(d.level);
    d.level++;
    const reward = { coins: 50 + d.level * 25, gems: d.level % 3 === 0 ? 3 : 1 };
    d.coins += reward.coins; d.gems += reward.gems;
    emit('levelup', { level: d.level, reward });
  }
}

export function dailyKey() {
  const x = new Date();
  return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`;
}
export function dailyAvailable() { return S.data.lastDaily !== dailyKey(); }
export function claimDaily() {
  const d = S.data;
  if (!dailyAvailable()) return { ok: false };
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yk = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
  d.dailyStreak = d.lastDaily === yk ? Math.min(7, d.dailyStreak + 1) : 1;
  d.lastDaily = dailyKey();
  const coins = 40 * d.dailyStreak + 20;
  const gems = d.dailyStreak === 7 ? 5 : d.dailyStreak >= 4 ? 2 : 1;
  d.coins += coins; d.gems += gems;
  save();
  return { ok: true, coins, gems, streak: d.dailyStreak };
}

export function grantGems(n) { S.data.gems += n; save(); }
export function grantCoins(n) { S.data.coins += n; save(); }

/* ---------------- Kalıcılık ---------------- */

let saver = null;
export function setSaver(fn) { saver = fn; }
let saveTimer = null;
export function save() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; S.data.lastSeen = now(); if (saver) saver(S.data); }, 300);
}
export function saveNow() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  S.data.lastSeen = now();
  if (saver) saver(S.data);
}
