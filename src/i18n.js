// Türkçe ve İngilizce metinler
let lang = 'tr';
export function detectLang() {
  const l = (navigator.language || 'tr').toLowerCase();
  return l.startsWith('tr') ? 'tr' : 'en';
}
export function setLang(l) { lang = l === 'en' ? 'en' : 'tr'; }
export function getLang() { return lang; }

const S = {
  tr: {
    title: 'Bereket Kasabası', level: 'Seviye', build: 'İnşa', barn: 'Ambar', orders: 'Siparişler', shop: 'Elmas',
    settings: 'Ayarlar', close: 'Kapat', plant: 'Ekim', harvest: 'Topla', ready: 'Hazır', feed: 'Yem ver',
    collect: 'Topla', buyAnimal: 'Hayvan al', produce: 'Üret', queue: 'Sıra', speed: 'Hızlandır',
    watchAd: 'Reklam izle', free: 'Bedava', deliver: 'Teslim et', discard: 'Sil', waiting: 'Yeni sipariş geliyor',
    move: 'Taşı', sell: 'Sat', clear: 'Temizle', place: 'Yerleştir', cancel: 'Vazgeç', confirm: 'Tamam',
    fields: 'Tarlalar', animals: 'Hayvanlar', factories: 'Tesisler', houses: 'Evler', community: 'Kamu', decor: 'Süsler',
    needLevel: 'Seviye {n} gerekir', needPop: '{n} nüfus gerekir', owned: 'Zaten var', maxFields: 'Bu seviyede en fazla tarla sayısına ulaştın',
    popCap: 'Nüfus sınırı dolu. Çeşme, okul gibi kamu binaları kur.', noCoins: 'Yeterli altın yok', noGems: 'Yeterli elmas yok',
    barnFull: 'Ambar dolu! Ambarı büyüt ya da ürün sat.', cantPlace: 'Buraya yerleştirilemez', missing: 'Eksik: {x}',
    queueFull: 'Üretim sırası dolu', regionOut: 'Önce bölgeyi genişlet', upgrade: 'Büyüt', capacity: 'Kapasite',
    expand: 'Bölgeyi genişlet', expandDone: 'Kasaba genişledi!', levelUp: 'Seviye {n}!', unlocked: 'Yeni açılanlar',
    daily: 'Günlük ödül', gift: 'Hediye', dailyGot: '{d}. gün ödülü', claim: 'Al', streak: 'Seri', pop: 'Nüfus', addSlot: 'Sıra ekle',
    sellAll: 'Sat', price: 'Fiyat', empty: 'Ambar boş', materials: 'Malzemeler', products: 'Ürünler',
    sound: 'Ses', music: 'Müzik', vibration: 'Titreşim', privacy: 'Gizlilik politikası', adPrefs: 'Reklam tercihleri',
    restore: 'Satın alımları geri yükle', removeAds: 'Reklamları kaldır', gemPacks: 'Elmas paketleri',
    buyFailed: 'Satın alma tamamlanamadı', storeUnavailable: 'Mağazaya şu an ulaşılamıyor, biraz sonra tekrar dene',
    thanks: 'Teşekkürler!', choose: 'Ne ekelim?', recipes: 'Tarifler', input: 'Gerekenler', time: 'Süre',
    animalsCount: '{n}/{m} hayvan', hungry: 'Aç', producing: 'Üretiyor', reward: 'Ödül', tapToContinue: 'Devam etmek için dokun',
    construction: 'Yapılıyor', builtSoon: 'İnşaat sürüyor', obstacle: 'Engel', tree: 'Ağaç', rock: 'Kaya',
    tut1: 'Hazır buğdaylara dokunarak topla.', tut2: 'Boş tarlaya dokun ve buğday ek.', tut3: 'Siparişler panosundan ilk siparişi teslim et.',
    tut4: 'İnşa menüsünden Yem Değirmeni kur (Seviye 2).', tutDone: 'Harika! Kasabanı büyütmeye devam et.',
    noAdNow: 'Şu an reklam yok, birazdan tekrar dene', adReward: 'Reklam izle, {n} elmas kazan', offline: 'Sen yokken {n} iş tamamlandı'
  },
  en: {
    title: 'Harvest Town', level: 'Level', build: 'Build', barn: 'Barn', orders: 'Orders', shop: 'Gems',
    settings: 'Settings', close: 'Close', plant: 'Plant', harvest: 'Harvest', ready: 'Ready', feed: 'Feed',
    collect: 'Collect', buyAnimal: 'Buy animal', produce: 'Make', queue: 'Queue', speed: 'Speed up',
    watchAd: 'Watch ad', free: 'Free', deliver: 'Deliver', discard: 'Discard', waiting: 'New order coming',
    move: 'Move', sell: 'Sell', clear: 'Clear', place: 'Place', cancel: 'Cancel', confirm: 'OK',
    fields: 'Fields', animals: 'Animals', factories: 'Factories', houses: 'Houses', community: 'Community', decor: 'Decor',
    needLevel: 'Requires level {n}', needPop: 'Requires {n} population', owned: 'Already built', maxFields: 'Field limit reached for this level',
    popCap: 'Population limit reached. Build community buildings.', noCoins: 'Not enough coins', noGems: 'Not enough gems',
    barnFull: 'Barn is full! Upgrade it or sell goods.', cantPlace: 'Cannot place here', missing: 'Missing: {x}',
    queueFull: 'Production queue is full', regionOut: 'Expand your land first', upgrade: 'Upgrade', capacity: 'Capacity',
    expand: 'Expand land', expandDone: 'Your town grew!', levelUp: 'Level {n}!', unlocked: 'Unlocked',
    daily: 'Daily reward', gift: 'Gifts', dailyGot: 'Day {d} reward', claim: 'Claim', streak: 'Streak', pop: 'Population', addSlot: 'Add slot',
    sellAll: 'Sell', price: 'Price', empty: 'Barn is empty', materials: 'Materials', products: 'Goods',
    sound: 'Sound', music: 'Music', vibration: 'Vibration', privacy: 'Privacy policy', adPrefs: 'Ad preferences',
    restore: 'Restore purchases', removeAds: 'Remove ads', gemPacks: 'Gem packs',
    buyFailed: 'Purchase could not be completed', storeUnavailable: 'Store is not reachable right now, try again shortly',
    thanks: 'Thank you!', choose: 'What to plant?', recipes: 'Recipes', input: 'Needs', time: 'Time',
    animalsCount: '{n}/{m} animals', hungry: 'Hungry', producing: 'Producing', reward: 'Reward', tapToContinue: 'Tap to continue',
    construction: 'Building', builtSoon: 'Under construction', obstacle: 'Obstacle', tree: 'Tree', rock: 'Rock',
    tut1: 'Tap the ripe wheat to harvest.', tut2: 'Tap an empty field and plant wheat.', tut3: 'Deliver your first order from the Orders board.',
    tut4: 'Build a Feed Mill from the Build menu (Level 2).', tutDone: 'Great! Keep growing your town.',
    noAdNow: 'No ad available right now', adReward: 'Watch an ad, get {n} gems', offline: '{n} jobs finished while you were away'
  }
};

export function T(key, vars) {
  let s = (S[lang] && S[lang][key]) || S.tr[key] || key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace('{' + k + '}', v);
  return s;
}
