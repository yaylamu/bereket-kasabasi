// DOM arayüzü: üst çubuk, alt menü, paneller, alt sayfa, bildirimler.
import * as st from './state.js';
import { S, now } from './state.js';
import { ITEMS, CROPS, ANIMALS, ANIMAL_NAMES, FACTORIES, HOUSES, COMMUNITY, DECOR, FIELD, xpForLevel, maxFields } from './data.js';
import { iconURL } from './icons.js';
import { T, getLang } from './i18n.js';
import { ads, iap, haptic, NATIVE } from './platform.js';
import { CONFIG } from './config.js';
import { sfx } from './audio.js';

const $ = (s, r = document) => r.querySelector(s);
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
const L = () => getLang();
const nm = o => (o[L()] || o.tr);
const img = (k, cls = 'ic') => `<img class="${cls}" src="${iconURL(k)}" alt="">`;
const itemImg = (k, cls) => img(ITEMS[k].icon, cls);
export function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  if (sec < 60) return sec + (L() === 'tr' ? ' sn' : 's');
  const m = Math.floor(sec / 60), s = sec % 60;
  if (m < 60) return m + (L() === 'tr' ? ' dk' : 'm') + (s && m < 10 ? ' ' + s + (L() === 'tr' ? ' sn' : 's') : '');
  const h = Math.floor(m / 60);
  return h + (L() === 'tr' ? ' sa ' : 'h ') + (m % 60) + (L() === 'tr' ? ' dk' : 'm');
}
const fmtNum = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'B'.replace('B', L() === 'tr' ? 'B' : 'K') : String(n);

let G = null; // main.js tarafından verilen kontrol nesnesi
export function bindUI(ctrl) { G = ctrl; }

/* ---------------- Bildirim ---------------- */
let toastTimer = null;
export function toast(msg, kind = '') {
  const t = $('#toast');
  t.className = 'toast show ' + kind;
  t.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast'; }, 2200);
}

export function failMsg(r) {
  if (!r || r.ok) return;
  const m = {
    coins: T('noCoins'), gems: T('noGems'), barn: T('barnFull'), place: T('cantPlace'), queue: T('queueFull'),
    popCap: T('popCap'), owned: T('owned'), maxFields: T('maxFields'), region: T('regionOut'),
    lvl: T('needLevel', { n: r.need }), pop: T('needPop', { n: r.need })
  }[r.msg];
  if (r.msg === 'input' && r.need) {
    const list = Object.entries(st.missing(r.need)).length ? st.missing(r.need) : r.need;
    toast(T('missing', { x: Object.entries(list).map(([k, n]) => n + ' ' + st.itemName(k, L())).join(', ') }), 'bad');
    sfx('bad');
    return;
  }
  if (m) { toast(m, 'bad'); sfx('bad'); }
}

/* ---------------- Üst çubuk ---------------- */
export function buildHUD() {
  const hud = el('div', 'hud');
  hud.innerHTML = `
    <div class="lvl"><div class="lvlnum" id="hLvl">1</div><div class="xpbar"><div id="hXp"></div></div></div>
    <div class="chip" id="hPop">${img('pop')}<span></span></div>
    <div class="chip" id="hCoins">${img('coin')}<span></span></div>
    <div class="chip gem" id="hGems">${img('gem')}<span></span><b>+</b></div>`;
  document.body.appendChild(hud);
  $('#hGems').onclick = () => openShop();

  const bar = el('div', 'bottombar');
  bar.innerHTML = `
    <button id="bOrders"><i class="bi orders"></i><span>${T('orders')}</span><em id="ordBadge"></em></button>
    <button id="bBarn"><i class="bi barn"></i><span>${T('barn')}</span></button>
    <button id="bBuild" class="main"><i class="bi build"></i><span>${T('build')}</span></button>
    <button id="bDaily"><i class="bi gift"></i><span>${T('gift')}</span><em id="dailyBadge"></em></button>
    <button id="bSet"><i class="bi gear"></i><span>${T('settings')}</span></button>`;
  document.body.appendChild(bar);
  $('#bOrders').onclick = () => openOrders();
  $('#bBarn').onclick = () => openBarn();
  $('#bBuild').onclick = () => openBuild();
  $('#bDaily').onclick = () => openDaily();
  $('#bSet').onclick = () => openSettings();

  document.body.appendChild(el('div', 'toast', '')).id = 'toast';
  const tip = el('div', 'tip'); tip.id = 'tip'; document.body.appendChild(tip);
  updateHUD();
}

export function updateHUD() {
  const d = S.data;
  $('#hLvl').textContent = d.level;
  $('#hXp').style.width = Math.min(100, d.xp / xpForLevel(d.level) * 100) + '%';
  $('#hCoins span').textContent = fmtNum(d.coins);
  $('#hGems span').textContent = fmtNum(d.gems);
  $('#hPop span').textContent = st.population() + '/' + st.popCap();
  const ready = d.orders.filter(o => o.waitUntil <= now() && st.hasAll(o.items)).length;
  $('#ordBadge').textContent = ready || '';
  $('#ordBadge').style.display = ready ? '' : 'none';
  $('#dailyBadge').style.display = st.dailyAvailable() ? '' : 'none';
  $('#dailyBadge').textContent = '!';
}

export function setTip(text) {
  const t = $('#tip');
  if (!text) { t.classList.remove('show'); return; }
  t.textContent = text; t.classList.add('show');
}

/* ---------------- Panel altyapısı ---------------- */
let openPanel = null;
export function closePanels() {
  document.querySelectorAll('.panel,.sheet').forEach(p => p.remove());
  openPanel = null;
  if (G) G.onPanelClose();
}
export function isPanelOpen() { return !!document.querySelector('.panel,.sheet'); }

function panel(title, cls = '') {
  closePanels();
  const back = el('div', 'panel ' + cls);
  back.innerHTML = `<div class="pbox"><div class="phead"><h2>${title}</h2><button class="x" aria-label="${T('close')}">✕</button></div><div class="pbody"></div></div>`;
  back.addEventListener('pointerdown', e => { if (e.target === back) closePanels(); });
  $('.x', back).onclick = () => { sfx('tap'); closePanels(); };
  document.body.appendChild(back);
  openPanel = back;
  sfx('open');
  return $('.pbody', back);
}

function sheet(title, sub = '') {
  document.querySelectorAll('.sheet').forEach(p => p.remove());
  const s = el('div', 'sheet');
  s.innerHTML = `<div class="shead"><div><h3>${title}</h3>${sub ? `<small>${sub}</small>` : ''}</div><button class="x">✕</button></div><div class="sbody"></div>`;
  $('.x', s).onclick = () => { sfx('tap'); closePanels(); };
  document.body.appendChild(s);
  return $('.sbody', s);
}

function btn(label, cls, fn) {
  const b = el('button', 'btn ' + (cls || ''), label);
  b.onclick = e => { e.stopPropagation(); haptic.tap(); fn(b); };
  return b;
}

/* ---------------- İnşa menüsü ---------------- */
const TABS = ['fields', 'animals', 'factories', 'houses', 'community', 'decor'];
let buildTab = 'fields';
export function openBuild(tab) {
  if (tab) buildTab = tab;
  const body = panel(T('build'), 'wide');
  const tabs = el('div', 'tabs');
  TABS.forEach(k => {
    const b = el('button', 'tab' + (k === buildTab ? ' on' : ''), T(k));
    b.onclick = () => { buildTab = k; sfx('tap'); openBuild(); };
    tabs.appendChild(b);
  });
  body.appendChild(tabs);
  const grid = el('div', 'cards');
  const entries = {
    fields: [['field', 'field', FIELD]],
    animals: Object.entries(ANIMALS).map(([k, v]) => ['pen', k, v]),
    factories: Object.entries(FACTORIES).map(([k, v]) => ['factory', k, v]),
    houses: Object.entries(HOUSES).map(([k, v]) => ['house', k, v]),
    community: Object.entries(COMMUNITY).map(([k, v]) => ['community', k, v]),
    decor: Object.entries(DECOR).map(([k, v]) => ['decor', k, v])
  }[buildTab];
  for (const [kind, type, def] of entries) {
    const chk = st.canBuy(kind, type);
    const cost = st.buyCost(kind, type);
    const locked = chk.msg === 'lvl';
    const card = el('div', 'card' + (chk.ok ? '' : ' dim') + (locked ? ' locked' : ''));
    let info = '';
    if (kind === 'field') info = `${st.countKind('field')}/${maxFields(S.data.level)}`;
    else if (kind === 'pen') info = `${itemImg(def.product, 'ic s')} ${fmtTime(def.time)}`;
    else if (kind === 'factory') info = def.recipes.map(r => itemImg(r.out, 'ic s')).join('') + (def.pop ? ` · ${img('pop', 'ic s')}${def.pop}` : '');
    else if (kind === 'house') info = `+${def.pop} ${img('pop', 'ic s')}`;
    else if (kind === 'community') info = `+${def.cap} ${T('capacity')}`;
    card.innerHTML = `
      <div class="cimg">${buildingThumb(kind, type)}</div>
      <div class="cname">${nm(def)}</div>
      <div class="cinfo">${info}</div>
      <div class="cprice">${locked ? '🔒 ' + T('level') + ' ' + def.level : img('coin', 'ic s') + ' ' + cost}</div>`;
    card.onclick = () => {
      haptic.tap();
      const c2 = st.canBuy(kind, type);
      if (!c2.ok) return failMsg(c2);
      closePanels();
      G.startPlacing(kind, type);
    };
    grid.appendChild(card);
  }
  body.appendChild(grid);
  if (buildTab === 'fields' || buildTab === 'decor') {
    const exp = st.expansionCost();
    const ex = el('div', 'expand');
    ex.innerHTML = `<b>${T('expand')}</b><span>${img('coin', 'ic s')} ${exp.coins} · ${Object.entries(exp.need).map(([k, n]) => itemImg(k, 'ic s') + ' ' + st.have(k) + '/' + n).join(' ')}</span>`;
    ex.appendChild(btn(T('expand'), 'green', () => {
      const r = st.expand();
      if (!r.ok) return failMsg(r);
      sfx('level'); toast(T('expandDone'), 'good'); openBuild(); G.refresh();
    }));
    if (st.canExpand()) body.appendChild(ex);
  }
}

// Menü için küçük çizim
const thumbCache = new Map();
function buildingThumb(kind, type) {
  const k = kind + type;
  if (!thumbCache.has(k)) thumbCache.set(k, G.thumb(kind, type));
  return `<img src="${thumbCache.get(k)}" alt="">`;
}

/* ---------------- Ambar ---------------- */
export function openBarn() {
  const body = panel(T('barn'));
  const d = S.data;
  const used = st.barnUsed();
  const head = el('div', 'barnhead');
  head.innerHTML = `<div class="cap"><div class="capbar"><div style="width:${Math.min(100, used / d.barnCap * 100)}%"></div></div><span>${used}/${d.barnCap}</span></div>`;
  body.appendChild(head);
  const up = el('div', 'upgrade');
  const need = st.barnUpgradeNeed();
  up.innerHTML = `<b>${T('upgrade')} (+25)</b><span>${Object.entries(need).map(([k, n]) => `<i class="${st.have(k) >= n ? 'ok' : 'no'}">${itemImg(k, 'ic s')} ${st.have(k)}/${n}</i>`).join(' ')}</span>`;
  up.appendChild(btn(T('upgrade'), 'green', () => {
    const r = st.upgradeBarn();
    if (!r.ok) return failMsg(r);
    sfx('level'); toast(T('capacity') + ': ' + S.data.barnCap, 'good'); openBarn(); G.refresh();
  }));
  body.appendChild(up);
  const inv = Object.entries(d.inventory).filter(([, n]) => n > 0);
  if (!inv.length) { body.appendChild(el('p', 'muted', T('empty'))); return; }
  for (const group of ['products', 'materials']) {
    const list = inv.filter(([k]) => !!ITEMS[k].material === (group === 'materials'));
    if (!list.length) continue;
    body.appendChild(el('h4', '', T(group)));
    const g = el('div', 'invgrid');
    for (const [k, n] of list) {
      const c = el('div', 'inv');
      c.innerHTML = `${itemImg(k)}<b>${n}</b><small>${st.itemName(k, L())}</small>`;
      c.onclick = () => sellDialog(k);
      g.appendChild(c);
    }
    body.appendChild(g);
  }
}

function sellDialog(k) {
  let n = 1;
  const body = sheet(st.itemName(k, L()), `${T('price')}: ${ITEMS[k].price} ${img('coin', 'ic s')}`);
  const row = el('div', 'sellrow');
  const val = el('b', '', '1');
  const upd = () => { val.textContent = n; total.innerHTML = `${img('coin', 'ic s')} ${n * ITEMS[k].price}`; };
  const total = el('span', 'total');
  row.append(btn('−', 'round', () => { n = Math.max(1, n - 1); upd(); }), val, btn('+', 'round', () => { n = Math.min(st.have(k), n + 1); upd(); }), btn(T('sellAll') + ' ×' + st.have(k), 'small', () => { n = st.have(k); upd(); }));
  body.append(row, total);
  body.appendChild(btn(T('sell'), 'green wide', () => {
    const r = st.sellItem(k, n);
    if (!r.ok) return;
    sfx('coin'); toast('+' + r.coins, 'good'); G.refresh(); openBarn();
  }));
  upd();
}

/* ---------------- Siparişler ---------------- */
export function openOrders() {
  const body = panel(T('orders'), 'wide');
  const grid = el('div', 'orders');
  for (const o of S.data.orders) {
    const c = el('div', 'order');
    if (o.waitUntil > now()) {
      c.classList.add('wait');
      c.innerHTML = `<div class="truck"></div><small>${T('waiting')}</small><b>${fmtTime(o.waitUntil - now())}</b>`;
      grid.appendChild(c);
      continue;
    }
    const can = st.hasAll(o.items);
    if (can) c.classList.add('can');
    c.innerHTML = `<div class="oitems">${Object.entries(o.items).map(([k, n]) => `<div class="oi ${st.have(k) >= n ? 'ok' : ''}">${itemImg(k)}<span>${st.have(k)}/${n}</span></div>`).join('')}</div>
      <div class="orew">${img('coin', 'ic s')} ${o.coins} &nbsp; ${img('xp', 'ic s')} ${o.xp}</div>`;
    const row = el('div', 'orow');
    row.appendChild(btn(T('deliver'), can ? 'green' : 'gray', () => {
      const r = st.deliverOrder(o.id);
      if (!r.ok) return failMsg(r);
      sfx('coin'); haptic.good();
      toast(`+${r.coins} ${T('reward')}` + (r.gem ? ' +1💎' : ''), 'good');
      G.refresh(); openOrders();
      ads.maybeInter(S.data.ordersDone);
    }));
    row.appendChild(btn('🗑', 'icon', () => { st.discardOrder(o.id); sfx('tap'); openOrders(); }));
    c.appendChild(row);
    grid.appendChild(c);
  }
  body.appendChild(grid);
}

/* ---------------- Günlük ödül ---------------- */
export function openDaily() {
  const body = panel(T('daily'));
  const d = S.data;
  const days = el('div', 'days');
  const cur = st.dailyAvailable() ? (d.dailyStreak >= 7 ? 1 : d.dailyStreak + 1) : d.dailyStreak;
  for (let i = 1; i <= 7; i++) {
    const c = el('div', 'day' + (i < cur || (!st.dailyAvailable() && i === cur) ? ' got' : '') + (i === cur && st.dailyAvailable() ? ' now' : ''));
    const coins = 40 * i + 20, gems = i === 7 ? 5 : i >= 4 ? 2 : 1;
    c.innerHTML = `<small>${i}</small>${img('coin', 'ic s')}${coins}<br>${img('gem', 'ic s')}${gems}`;
    days.appendChild(c);
  }
  body.appendChild(days);
  if (st.dailyAvailable()) {
    body.appendChild(btn(T('claim'), 'green wide', () => {
      const r = st.claimDaily();
      if (r.ok) { sfx('level'); toast(`+${r.coins} · +${r.gems} 💎`, 'good'); G.refresh(); closePanels(); }
    }));
  }
  const adb = btn(T('adReward', { n: 2 }), 'blue wide', async () => {
    if (!ads.rewardReady()) { ads.loadReward(); return toast(T('noAdNow'), 'bad'); }
    const ok = await ads.rewarded();
    if (ok) { st.grantGems(2); sfx('coin'); toast('+2 💎', 'good'); G.refresh(); }
  });
  body.appendChild(adb);
}

/* ---------------- Elmas mağazası ---------------- */
export function openShop() {
  const body = panel(T('gemPacks'));
  const g = el('div', 'gemgrid');
  for (const p of CONFIG.IAP.gems) {
    const c = el('div', 'gemcard' + (p.tag ? ' ' + p.tag : ''));
    c.innerHTML = `${img('gem', 'ic l')}<b>${p.gems}</b><span>${iap.prices[p.id] || p.fallback}</span>`;
    c.onclick = () => buy(p.id);
    g.appendChild(c);
  }
  body.appendChild(g);
  if (!S.data.noAds) {
    const r = el('div', 'noads');
    r.innerHTML = `<b>${T('removeAds')}</b><span>${iap.prices[CONFIG.IAP.removeAds] || '₺59,99'}</span>`;
    r.onclick = () => buy(CONFIG.IAP.removeAds);
    body.appendChild(r);
  }
  body.appendChild(btn(T('adReward', { n: 2 }), 'blue wide', async () => {
    if (!ads.rewardReady()) { ads.loadReward(); return toast(T('noAdNow'), 'bad'); }
    if (await ads.rewarded()) { st.grantGems(2); sfx('coin'); toast('+2 💎', 'good'); G.refresh(); openShop(); }
  }));
}

async function buy(id) {
  const res = await iap.buy(id);
  if (res === 'ok') { sfx('level'); toast(T('thanks'), 'good'); G.refresh(); openShop(); }
  else if (res === 'unavailable') toast(T('storeUnavailable'), 'bad');
  else if (res === 'failed') toast(T('buyFailed'), 'bad');
}

/* ---------------- Ayarlar ---------------- */
export function openSettings() {
  const body = panel(T('settings'));
  const d = S.data;
  const tog = (key, label) => {
    const r = el('label', 'toggle');
    r.innerHTML = `<span>${label}</span><input type="checkbox" ${d[key] !== false ? 'checked' : ''}><i></i>`;
    $('input', r).onchange = e => { d[key] = e.target.checked; st.save(); G.applySettings(); };
    return r;
  };
  body.append(tog('sound', T('sound')), tog('music', T('music')), tog('vibration', T('vibration')));
  const links = el('div', 'links');
  links.appendChild(btn(T('privacy'), 'gray wide', () => window.open(CONFIG.PRIVACY_URL, '_blank')));
  if (ads.privacyRequired) links.appendChild(btn(T('adPrefs'), 'gray wide', () => ads.privacyOptions()));
  if (NATIVE) links.appendChild(btn(T('restore'), 'gray wide', async () => { const ok = await iap.restoreNoAds(false); toast(ok ? T('thanks') : '—'); G.refresh(); }));
  body.appendChild(links);
  body.appendChild(el('p', 'muted small', `${T('title')} · v1.0 · ${CONFIG.SUPPORT_EMAIL}`));
}

/* ---------------- Seviye atlama ---------------- */
export function showLevelUp(level, reward) {
  const body = panel(T('levelUp', { n: level }), 'celebrate');
  const unl = [];
  for (const [k, c] of Object.entries(CROPS)) if (c.level === level) unl.push(itemImg(k) + `<small>${st.itemName(k, L())}</small>`);
  for (const [, v] of Object.entries({ ...ANIMALS, ...FACTORIES, ...HOUSES, ...COMMUNITY, ...DECOR })) if (v.level === level) unl.push(`<span class="tx">${nm(v)}</span>`);
  body.innerHTML = `<div class="burst">${img('xp', 'ic xl')}<b>${level}</b></div>
    <div class="rew">${img('coin', 'ic')} +${reward.coins} &nbsp; ${img('gem', 'ic')} +${reward.gems}</div>
    ${unl.length ? `<h4>${T('unlocked')}</h4><div class="unl">${unl.map(u => `<div>${u}</div>`).join('')}</div>` : ''}`;
  body.appendChild(btn(T('confirm'), 'green wide', () => closePanels()));
  sfx('level');
}

/* ---------------- Nesne alt sayfası ---------------- */
export function openObject(o) {
  if (!o) return;
  if (o.kind === 'field') return fieldSheet(o);
  if (o.kind === 'pen') return penSheet(o);
  if (o.kind === 'factory') return factorySheet(o);
  if (o.kind === 'house') return houseSheet(o);
  if (o.kind === 'obstacle') return obstacleSheet(o);
  return simpleSheet(o);
}

function speedRow(o, body) {
  const rem = st.remainingOf(o);
  if (rem <= 0) return;
  const row = el('div', 'speed');
  row.innerHTML = `<span>${img('clock', 'ic s')} <b class="cd" data-id="${o.id}">${fmtTime(rem)}</b></span>`;
  row.appendChild(btn(`${T('speed')} ${img('gem', 'ic s')} ${st.skipCost(rem)}`, 'blue small', () => {
    const r = st.speedUp(o);
    if (!r.ok) { failMsg(r); if (r.msg === 'gems') openShop(); return; }
    sfx('coin'); G.refresh(); openObject(o);
  }));
  if (rem > 30) row.appendChild(btn(`▶ ${T('free')}`, 'small', async () => {
    if (!ads.rewardReady()) { ads.loadReward(); return toast(T('noAdNow'), 'bad'); }
    if (await ads.rewarded()) { st.speedUp(o, true); sfx('coin'); G.refresh(); openObject(o); }
  }));
  body.appendChild(row);
}

function fieldSheet(o) {
  if (o.crop) {
    const body = sheet(st.itemName(o.crop, L()), T('fields'));
    speedRow(o, body);
    moveRow(o, body);
    return;
  }
  const body = sheet(T('choose'), T('fields'));
  const row = el('div', 'crops');
  for (const [k, c] of Object.entries(CROPS)) {
    const locked = c.level > S.data.level;
    const b = el('div', 'crop' + (locked ? ' locked' : ''));
    b.innerHTML = `${itemImg(k)}<small>${locked ? '🔒' + c.level : fmtTime(c.time)}</small>${!locked && k !== 'bugday' ? `<i>${st.have(k)}</i>` : ''}`;
    b.onclick = () => {
      if (locked) return failMsg({ ok: false, msg: 'lvl', need: c.level });
      const r = st.plant(o, k);
      if (!r.ok) return failMsg(r);
      sfx('plant'); haptic.tap();
      G.setBrush(k);
      closePanels();
      G.refresh();
    };
    row.appendChild(b);
  }
  body.appendChild(row);
  moveRow(o, body);
}

function penSheet(o) {
  const a = ANIMALS[o.type];
  const s = st.penStatus(o);
  const body = sheet(nm(a), T('animalsCount', { n: o.animals.length, m: a.slots }));
  const info = el('div', 'peninfo');
  info.innerHTML = `<div>${Object.entries(a.input).map(([k, n]) => `${n}× ${itemImg(k, 'ic s')}`).join(' ')} → 1× ${itemImg(a.product, 'ic s')} · ${fmtTime(a.time)}</div>
    <div class="dots">${o.animals.map(an => `<i class="${!an.fed ? 'h' : an.readyAt <= now() ? 'r' : 'w'}"></i>`).join('')}</div>`;
  body.appendChild(info);
  const row = el('div', 'acts');
  if (s.ready) row.appendChild(btn(`${T('collect')} ${itemImg(a.product, 'ic s')} ${s.ready}`, 'green', () => { const r = G.collect(o); if (r && r.ok) openObject(o); }));
  if (s.hungry) row.appendChild(btn(`${T('feed')} ${Object.keys(a.input).map(k => itemImg(k, 'ic s') + ' ' + st.have(k)).join('')}`, 'orange', () => {
    const r = st.feedAll(o);
    if (!r.ok) return failMsg(r);
    sfx('plant'); G.refresh(); openObject(o);
  }));
  if (o.animals.length < a.slots) row.appendChild(btn(`${T('buyAnimal')} ${img('coin', 'ic s')} ${st.animalCost(o)}`, 'gray', () => {
    const r = st.buyAnimal(o);
    if (!r.ok) return failMsg(r);
    sfx('coin'); G.refresh(); openObject(o);
  }));
  body.appendChild(row);
  speedRow(o, body);
  moveRow(o, body);
}

function factorySheet(o) {
  st.tickFactory(o);
  const f = FACTORIES[o.type];
  const body = sheet(nm(f), `${T('queue')}: ${o.queue.length}/${o.slots}`);
  if (o.done.length) {
    body.appendChild(btn(`${T('collect')} ${o.done.map(i => itemImg(f.recipes[i].out, 'ic s')).join('')}`, 'green wide', () => { const r = G.collect(o); if (r && r.ok) openObject(o); }));
  }
  const rec = el('div', 'recipes');
  for (const r of st.recipesOf(o)) {
    const can = st.hasAll(r.in);
    const c = el('div', 'recipe' + (r.locked ? ' locked' : '') + (can ? '' : ' dim'));
    c.innerHTML = `<div class="rout">${itemImg(r.out)}${r.qty > 1 ? `<i>×${r.qty}</i>` : ''}</div>
      <div class="rin">${r.locked ? '🔒 ' + T('level') + ' ' + r.level : Object.entries(r.in).map(([k, n]) => `<span class="${st.have(k) >= n ? 'ok' : 'no'}">${itemImg(k, 'ic s')}${st.have(k)}/${n}</span>`).join('')}</div>
      <small>${fmtTime(r.time)}</small>`;
    c.onclick = () => {
      if (r.locked) return failMsg({ ok: false, msg: 'lvl', need: r.level });
      const res = st.startProduction(o, r.idx);
      if (!res.ok) return failMsg(res);
      sfx('plant'); haptic.tap(); G.refresh(); openObject(o);
    };
    rec.appendChild(c);
  }
  body.appendChild(rec);
  const q = el('div', 'queue');
  for (let i = 0; i < o.slots; i++) {
    const j = o.queue[i];
    const s = el('div', 'slot' + (j ? ' busy' : ''));
    if (j) s.innerHTML = itemImg(f.recipes[j.idx].out, 'ic s') + (i === 0 ? `<small class="cd" data-id="${o.id}">${fmtTime(j.endAt - now())}</small>` : '');
    q.appendChild(s);
  }
  if (o.slots < 6) {
    const add = el('div', 'slot add', `+<small>${img('gem', 'ic s')}${st.slotCost(o)}</small>`);
    add.onclick = () => { const r = st.addSlot(o); if (!r.ok) return failMsg(r); sfx('coin'); openObject(o); G.refresh(); };
    q.appendChild(add);
  }
  body.appendChild(q);
  speedRow(o, body);
  moveRow(o, body);
}

function houseSheet(o) {
  const h = HOUSES[o.type];
  const body = sheet(nm(h), o.builtAt > now() ? T('builtSoon') : `+${h.pop} ${T('pop')}`);
  speedRow(o, body);
  moveRow(o, body);
}

function obstacleSheet(o) {
  const body = sheet(T(o.type === 'tree' ? 'tree' : 'rock'), T('obstacle'));
  body.appendChild(btn(`${T('clear')} ${img('coin', 'ic s')} ${st.obstacleCost(o)}`, 'orange wide', () => {
    const r = st.clearObstacle(o);
    if (!r.ok) return failMsg(r);
    sfx('chop'); G.refresh(); closePanels();
    if (r.drop) toast('+1 ' + st.itemName(r.drop, L()), 'good');
  }));
}

function simpleSheet(o) {
  const def = st.defOf(o.kind, o.type);
  const sub = o.kind === 'community' ? `+${def.cap} ${T('capacity')}` : '';
  const body = sheet(nm(def), sub);
  moveRow(o, body);
  if (o.kind === 'decor') body.appendChild(btn(`${T('sell')} +${Math.round(def.cost / 2)}`, 'gray', () => { st.sellObject(o); sfx('coin'); G.refresh(); closePanels(); }));
}

function moveRow(o, body) {
  body.appendChild(btn('✥ ' + T('move'), 'gray small', () => { closePanels(); G.startMoving(o); }));
}

// Açık panellerde geri sayımları güncelle
export function tickTimers() {
  document.querySelectorAll('.cd').forEach(e => {
    const o = S.data.objects.find(x => x.id === +e.dataset.id);
    if (!o) return;
    const rem = st.remainingOf(o);
    e.textContent = fmtTime(rem);
    if (rem <= 0 && !e.dataset.done) { e.dataset.done = 1; setTimeout(() => { if (document.querySelector('.sheet')) openObject(o); }, 50); }
  });
}

/* ---------------- Yerleştirme düğmeleri ---------------- */
export function showPlaceBar(onOk, onCancel, okEnabled) {
  let bar = $('#placebar');
  if (!bar) {
    bar = el('div', 'placebar'); bar.id = 'placebar';
    document.body.appendChild(bar);
  }
  bar.innerHTML = '';
  const no = el('button', 'pb no', '✕'); no.onclick = () => { sfx('tap'); onCancel(); };
  const ok = el('button', 'pb ok' + (okEnabled ? '' : ' off'), '✓'); ok.onclick = () => onOk();
  bar.append(no, ok);
}
export function hidePlaceBar() { const b = $('#placebar'); if (b) b.remove(); }
