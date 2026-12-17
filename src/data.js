// Oyunun bütün içerik tanımları: ürünler, ekinler, hayvanlar, tesisler, binalar, seviyeler.
// Süreler saniye cinsindendir.

export const ITEMS = {
  // Ekinler
  bugday:   { tr: 'Buğday',      en: 'Wheat',       icon: 'wheat',    price: 1,  xp: 1 },
  misir:    { tr: 'Mısır',       en: 'Corn',        icon: 'corn',     price: 3,  xp: 1 },
  havuc:    { tr: 'Havuç',       en: 'Carrot',      icon: 'carrot',   price: 5,  xp: 2 },
  pancar:   { tr: 'Şeker pancarı', en: 'Sugar beet', icon: 'beet',    price: 7,  xp: 2 },
  cay:      { tr: 'Çay yaprağı', en: 'Tea leaves',  icon: 'tealeaf',  price: 9,  xp: 3 },
  pamuk:    { tr: 'Pamuk',       en: 'Cotton',      icon: 'cotton',   price: 11, xp: 3 },
  findik:   { tr: 'Fındık',      en: 'Hazelnut',    icon: 'hazelnut', price: 14, xp: 4 },
  // Hayvan ürünleri
  yem:      { tr: 'Yem',         en: 'Feed',        icon: 'feed',     price: 2,  xp: 1 },
  yumurta:  { tr: 'Yumurta',     en: 'Egg',         icon: 'egg',      price: 9,  xp: 2 },
  sut:      { tr: 'Süt',         en: 'Milk',        icon: 'milk',     price: 15, xp: 3 },
  yun:      { tr: 'Yün',         en: 'Wool',        icon: 'wool',     price: 20, xp: 4 },
  bal:      { tr: 'Bal',         en: 'Honey',       icon: 'honey',    price: 24, xp: 5 },
  // İşlenmiş ürünler
  ekmek:    { tr: 'Ekmek',       en: 'Bread',       icon: 'bread',    price: 12, xp: 3 },
  simit:    { tr: 'Simit',       en: 'Simit',       icon: 'simit',    price: 32, xp: 6 },
  yogurt:   { tr: 'Yoğurt',      en: 'Yogurt',      icon: 'yogurt',   price: 30, xp: 5 },
  peynir:   { tr: 'Peynir',      en: 'Cheese',      icon: 'cheese',   price: 48, xp: 8 },
  seker:    { tr: 'Şeker',       en: 'Sugar',       icon: 'sugar',    price: 20, xp: 4 },
  lokum:    { tr: 'Lokum',       en: 'Turkish delight', icon: 'lokum', price: 55, xp: 9 },
  demlicay: { tr: 'Demlik çay',  en: 'Brewed tea',  icon: 'teapot',   price: 40, xp: 7 },
  kumas:    { tr: 'Kumaş',       en: 'Fabric',      icon: 'fabric',   price: 34, xp: 6 },
  kazak:    { tr: 'Kazak',       en: 'Sweater',     icon: 'sweater',  price: 70, xp: 11 },
  baklava:  { tr: 'Baklava',     en: 'Baklava',     icon: 'baklava',  price: 110, xp: 16 },
  // Malzemeler (ambar ve arsa için)
  civi:     { tr: 'Çivi',        en: 'Nail',        icon: 'nail',     price: 10, xp: 0, material: true },
  tahta:    { tr: 'Tahta',       en: 'Plank',       icon: 'plank',    price: 10, xp: 0, material: true },
  boya:     { tr: 'Boya',        en: 'Paint',       icon: 'paint',    price: 10, xp: 0, material: true },
  kurek:    { tr: 'Kürek',       en: 'Shovel',      icon: 'shovel',   price: 10, xp: 0, material: true },
  balta:    { tr: 'Balta',       en: 'Axe',         icon: 'axe',      price: 10, xp: 0, material: true }
};

export const CROPS = {
  bugday: { time: 30,   seedCost: 0, level: 1, yield: 2 },
  misir:  { time: 90,   seedCost: 1, level: 1, yield: 2 },
  havuc:  { time: 240,  seedCost: 2, level: 3, yield: 2 },
  pancar: { time: 420,  seedCost: 3, level: 5, yield: 2 },
  cay:    { time: 600,  seedCost: 4, level: 8, yield: 2 },
  pamuk:  { time: 900,  seedCost: 5, level: 10, yield: 2 },
  findik: { time: 1500, seedCost: 6, level: 13, yield: 2 }
};

// Hayvan barınakları: yem tüketir, ürün verir. Her barınakta en çok 'slots' hayvan.
export const ANIMALS = {
  kumes: { tr: 'Kümes',   en: 'Coop',   animal: 'tavuk', product: 'yumurta', input: { yem: 1 }, time: 180,  level: 2,  cost: 150,  animalCost: 40,  slots: 6, size: 2 },
  ahir:  { tr: 'Ahır',    en: 'Barn',   animal: 'inek',  product: 'sut',     input: { yem: 2 }, time: 420,  level: 4,  cost: 600,  animalCost: 150, slots: 6, size: 2 },
  agil:  { tr: 'Ağıl',    en: 'Fold',   animal: 'koyun', product: 'yun',     input: { yem: 2 }, time: 720,  level: 7,  cost: 1400, animalCost: 300, slots: 6, size: 2 },
  kovan: { tr: 'Arılık',  en: 'Apiary', animal: 'ari',   product: 'bal',     input: { havuc: 1 }, time: 900, level: 11, cost: 2600, animalCost: 450, slots: 6, size: 2 }
};

export const ANIMAL_NAMES = {
  tavuk: { tr: 'Tavuk', en: 'Chicken' }, inek: { tr: 'İnek', en: 'Cow' },
  koyun: { tr: 'Koyun', en: 'Sheep' }, ari: { tr: 'Arı kovanı', en: 'Beehive' }
};

// Üretim tesisleri ve tarifleri
export const FACTORIES = {
  degirmen: {
    tr: 'Yem Değirmeni', en: 'Feed Mill', level: 2, cost: 100, pop: 0, size: 2,
    recipes: [
      { out: 'yem', qty: 3, in: { bugday: 2, misir: 1 }, time: 60 }
    ]
  },
  firin: {
    tr: 'Fırın', en: 'Bakery', level: 3, cost: 300, pop: 40, size: 2,
    recipes: [
      { out: 'ekmek', qty: 1, in: { bugday: 3 }, time: 120 },
      { out: 'simit', qty: 1, in: { bugday: 2, yumurta: 1 }, time: 300, level: 5 }
    ]
  },
  suthane: {
    tr: 'Süthane', en: 'Dairy', level: 5, cost: 900, pop: 90, size: 2,
    recipes: [
      { out: 'yogurt', qty: 1, in: { sut: 1 }, time: 300 },
      { out: 'peynir', qty: 1, in: { sut: 2 }, time: 600, level: 7 }
    ]
  },
  sekerhane: {
    tr: 'Şeker Fabrikası', en: 'Sugar Factory', level: 6, cost: 1300, pop: 120, size: 2,
    recipes: [
      { out: 'seker', qty: 1, in: { pancar: 2 }, time: 360 }
    ]
  },
  lokumcu: {
    tr: 'Lokumcu', en: 'Delight Shop', level: 8, cost: 2200, pop: 170, size: 2,
    recipes: [
      { out: 'lokum', qty: 1, in: { seker: 1, misir: 2 }, time: 540 }
    ]
  },
  cayocagi: {
    tr: 'Çay Ocağı', en: 'Tea House', level: 9, cost: 2800, pop: 210, size: 2,
    recipes: [
      { out: 'demlicay', qty: 1, in: { cay: 2 }, time: 480 }
    ]
  },
  dokuma: {
    tr: 'Dokuma Atölyesi', en: 'Weaving Mill', level: 10, cost: 3600, pop: 260, size: 2,
    recipes: [
      { out: 'kumas', qty: 1, in: { pamuk: 2 }, time: 600 },
      { out: 'kazak', qty: 1, in: { yun: 2 }, time: 900, level: 12 }
    ]
  },
  pastane: {
    tr: 'Pastane', en: 'Pastry Shop', level: 14, cost: 6000, pop: 380, size: 2,
    recipes: [
      { out: 'baklava', qty: 1, in: { bugday: 3, findik: 2, bal: 1 }, time: 1200 }
    ]
  }
};

// Nüfus veren evler ve nüfus sınırını artıran kamu binaları
export const HOUSES = {
  ev1: { tr: 'Kerpiç Ev',   en: 'Adobe House',  level: 1,  cost: 80,   pop: 15, time: 20,  size: 1, color: '#e9b872' },
  ev2: { tr: 'Taş Ev',      en: 'Stone House',  level: 3,  cost: 260,  pop: 30, time: 60,  size: 1, color: '#c9c3b8' },
  ev3: { tr: 'Ahşap Konak', en: 'Timber Manor', level: 6,  cost: 700,  pop: 55, time: 180, size: 1, color: '#d98a5a' },
  ev4: { tr: 'Apartman',    en: 'Apartment',    level: 10, cost: 1800, pop: 95, time: 420, size: 1, color: '#8fb3d9' }
};

export const COMMUNITY = {
  cesme:  { tr: 'Çeşme',      en: 'Fountain',   level: 1,  cost: 120,  cap: 60,  size: 1 },
  okul:   { tr: 'Okul',       en: 'School',     level: 4,  cost: 900,  cap: 120, size: 2 },
  cami:   { tr: 'Cami',       en: 'Mosque',     level: 7,  cost: 2000, cap: 180, size: 2 },
  park:   { tr: 'Park',       en: 'Park',       level: 9,  cost: 2600, cap: 200, size: 2 },
  hastane:{ tr: 'Sağlık Ocağı', en: 'Clinic',   level: 12, cost: 4200, cap: 260, size: 2 }
};

export const DECOR = {
  agac:   { tr: 'Çınar',      en: 'Plane Tree', level: 1, cost: 30,  size: 1 },
  cicek:  { tr: 'Çiçeklik',   en: 'Flower Bed', level: 2, cost: 45,  size: 1 },
  bank:   { tr: 'Bank',       en: 'Bench',      level: 3, cost: 60,  size: 1 },
  lamba:  { tr: 'Sokak Lambası', en: 'Street Lamp', level: 5, cost: 90, size: 1 }
};

export const FIELD = { tr: 'Tarla', en: 'Field', cost: 10, size: 1 };

// Seviye başına gereken XP ve o seviyede açılan tarla sayısı
export function xpForLevel(lv) {
  return Math.round(30 * Math.pow(lv, 1.55) + 20 * lv);
}
export function maxFields(lv) {
  return Math.min(36, 6 + lv * 2);
}
export const MAX_LEVEL = 30;

export const START = {
  coins: 250, gems: 15, level: 1, xp: 0,
  inventory: { bugday: 6, misir: 2, civi: 1, tahta: 1, boya: 0 },
  barnCap: 50
};

export const MAP_W = 22;
export const MAP_H = 22;
// Başlangıçta açık olan bölge (kare). Genişletme ile büyür.
export const START_REGION = { x0: 6, y0: 6, x1: 15, y1: 15 };
