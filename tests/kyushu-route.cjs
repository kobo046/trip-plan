"use strict";

const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const storageKey = "tabinichi-kyushu-newyear-2026-27-v1";
const themes = [
  "抵達福岡、中洲散步、已訂燒鳥",
  "太宰府自助遊，午後返福岡市區",
  "福岡食除夕晚餐，晚車去熊本",
  "鳥栖 Premium Outlets 新年特賣",
  "熊本城、水前寺同江津湖黃昏",
  "新幹線自由席經博多去別府",
  "別府うみたまご，下午泡溫泉",
  "別府地獄めぐり，執拾行李",
  "Sonic 返博多，HK Express 返香港",
];

function memoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    dump() {
      return Object.fromEntries(store);
    },
  };
}

function loadApp(storage) {
  const code = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const cut = code.indexOf('document.addEventListener("visibilitychange"');
  assert.ok(cut > 0, "could not isolate app.js from the DOM startup");
  const context = {
    localStorage: storage,
    console,
    URL,
    TextEncoder,
    Uint32Array,
    DataView,
    crypto: globalThis.crypto,
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(
    `${code.slice(0, cut)}
globalThis.__exports = {
  get state() { return state; },
  get needsMigration() { return needsMigration; },
  get sampleRouteUpgraded() { return sampleRouteUpgraded; },
  get loadWarning() { return loadWarning; },
  seedState,
  normalizeState,
  loadState,
  hashText,
  stableStringify,
  sampleItineraryCore,
  shouldReplacePublishedKyushuSample,
  replacePublishedKyushuSample,
  PUBLISHED_KYUSHU_SAMPLE_CORE,
  PREVIOUS_ROUTE_SAMPLE_CORE,
  FLIGHTS_ROUTE_SAMPLE_CORE,
  DEC11_ROUTE_SAMPLE_CORE,
  DEFAULT_THEMES,
  DEFAULT_DESTINATION,
};
`,
    context,
    { filename: "app.js" },
  );
  return context.__exports;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

const oldSeed = JSON.parse(
  fs.readFileSync(
    path.join(root, "tests/fixtures/published-kyushu-873fa43.json"),
    "utf8",
  ),
);
const empty = loadApp(memoryStorage());
const nodeHash = crypto
  .createHash("sha256")
  .update(
    empty.stableStringify(
      empty.sampleItineraryCore(empty.normalizeState(clone(oldSeed))),
    ),
  )
  .digest("hex");

assert.equal(empty.hashText("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
assert.equal(empty.hashText("中"), crypto.createHash("sha256").update("中").digest("hex"));
assert.equal(empty.hashText(empty.stableStringify(empty.sampleItineraryCore(empty.normalizeState(clone(oldSeed))))), nodeHash);
assert.equal(empty.PUBLISHED_KYUSHU_SAMPLE_CORE, nodeHash);
assert.equal(empty.shouldReplacePublishedKyushuSample(empty.normalizeState(clone(oldSeed))), true);

const fresh = empty.seedState();
const freshHash = empty.hashText(
  empty.stableStringify(
    empty.sampleItineraryCore(empty.normalizeState(clone(fresh))),
  ),
);
assert.notEqual(freshHash, nodeHash);
assert.deepEqual(Object.values(fresh.trip.themes), themes);
assert.deepEqual(empty.DEFAULT_THEMES, themes);
assert.equal(fresh.trip.destination, "福岡・熊本・別府");
assert.equal(fresh.trip.stamp, "福岡・熊本・別府 九州新年之旅");
assert.equal(fresh.trip.eyebrow, "福岡、熊本、別府，慢慢迎新年");
assert.equal(fresh.trip.startDate, "2026-12-29");
assert.equal(fresh.trip.endDate, "2027-01-06");
assert.equal(fresh.trip.timeZone, "Asia/Tokyo");
assert.equal(fresh.trip.exchangeRate, 0.049);
assert.equal(fresh.expenses.length, 0);

const text = fresh.items.map((item) => `${item.title}\n${item.notes}`).join("\n");
assert.match(text, /Agoda 訂單 1086150610/);
assert.match(text, /已確認/);
assert.match(text, /非吸煙/);
assert.match(text, /Trip\.com 訂單 1359049955251428/);
assert.match(text, /HK\$1,859\.91/);
assert.match(text, /1,200/);
assert.match(text, /2026\/12\/30 23:59/);
assert.match(text, /15:00 之後/);
assert.match(text, /10:00 之前/);
assert.match(text, /後備係さくら755（博多 15:01 → 熊本 15:39）/);
assert.match(text, /車票未買/);
assert.match(text, /JR Pass 未買，暫時唔急/);
assert.match(text, /官網線上售票自 12\/4 起暫停/);
assert.match(text, /只休 12\/29，門票未買/);
assert.match(text, /HERO海/);
assert.match(text, /未訂/);
assert.match(text, /櫻花 746（Sakura）：熊本 09:39 → 新鳥栖 10:07/);
assert.match(text, /櫻花 763（Sakura）：新鳥栖 19:14 → 熊本 19:42/);
assert.match(text, /Tsubame 337/);
assert.match(text, /成人 ¥280/);
assert.match(text, /新年特賣係 1\/1–1\/3，營業 09:00–20:00/);
assert.doesNotMatch(text, /開門時間尚未公布|城彩苑有風險/);
assert.match(text, /熊本熊廣場 12 月 29 日至 1 月 3 日休館/);
assert.match(text, /AMANEK Beppu YULA-RE/);
assert.match(text, /1808877905/);
assert.match(text, /HKD 2,760\.40/);
assert.match(text, /Superior Twin/);
assert.match(text, /酒店已確認收到訂房同要求，但唔保證做到/);
assert.match(text, /不可退款、不可更改/);
assert.match(text, /¥3,300／人/);
assert.match(text, /15:00–24:00/);
assert.match(text, /自備泳衣/);
assert.match(text, /櫻花 752（Sakura）：熊本 11:42 → 博多 12:21/);
assert.match(text, /Sonic 25：博多 13:00 → 別府 14:52/);
assert.match(text, /Sonic 14：別府 08:51 → 博多 10:49/);
assert.match(text, /唔喺北部九州 5 日 JR Pass 有效期內/);
assert.doesNotMatch(text, /別府酒店未訂|別府住宿未訂|尚未預訂/);
assert.doesNotMatch(text, /大約 15:00 由博多|大約 21:00|熊本熊廣場 1\/3 重開/);
assert.match(text, /香港快運 UO668/);
assert.match(text, /Cheung Yik Hang/);
assert.match(text, /11:05/);
assert.match(text, /15:10/);
assert.match(text, /經濟艙，不含餐/);
assert.match(text, /中洲 5-2-18/);
assert.match(text, /已付款、已確認/);
assert.match(text, /元祖博多めんたい重/);
assert.match(text, /EPARK 07:30–08:30 可預約/);
assert.match(text, /博多とりかわぐるり/);
assert.match(text, /うみたまご/);
assert.match(text, /高崎山自然動物園前/);
assert.match(text, /大人 ¥3,000/);
assert.match(text, /1\/19–1\/21/);
assert.match(text, /香港快運 UO669/);
assert.match(text, /16:05/);
assert.match(text, /19:05/);
assert.match(text, /08:51/);
assert.match(text, /勝烈亭/);
assert.match(text, /海風土/);
assert.match(text, /久留米大砲拉麵/);
const titles = fresh.items.map((item) => item.title).join("\n");
assert.doesNotMatch(titles, /城彩苑|熊本熊|尚未預訂/);
assert.doesNotMatch(titles, /HERO海|勝烈亭|櫻花 755|元祖博多めんたい重/);
assert.equal(fresh.items.every((item) => item.cost === 0), true);
assert.equal(fresh.items.every((item) => item.locked === false), true);
assert.doesNotMatch(text, /航班未訂|香港航空|13:25/);
assert.doesNotMatch(text, /杉乃井|龜の井|日航/);
const hell = fresh.items.find((item) => item.title.includes("別府地獄"));
assert.equal(hell.date, "2027-01-05");
const jan4 = fresh.items.filter((item) => item.date === "2027-01-04");
assert.ok(jan4.some((item) => item.title.includes("うみたまご")));
assert.ok(!jan4.some((item) => item.title.includes("地獄")));
const jan2 = fresh.items.filter((item) => item.date === "2027-01-02");
assert.match(jan2.map((item) => item.notes).join("\n"), /天草/);
assert.ok(jan2.some((item) => item.title === "熊本城"));
assert.ok(jan2.some((item) => item.title.includes("水前寺")));
assert.ok(jan2.some((item) => item.title === "江津湖睇黃昏"));
assert.ok(!jan2.some((item) => /うみたまご|水族館/.test(item.title)));
const dec31 = fresh.items.filter((item) => item.date === "2026-12-31");
const tsubame341 = dec31.find((item) => item.title.includes("つばめ341"));
assert.equal(tsubame341.start, "20:39");
assert.equal(tsubame341.end, "21:26");
assert.ok(dec31.some((item) => item.title.includes("博多站寄行李")));
assert.ok(dec31.some((item) => item.title === "福岡除夕晚餐（未揀・未訂）"));
assert.ok(!dec31.some((item) => /熊本城|城彩苑/.test(item.title)));
const jan1 = fresh.items.filter((item) => item.date === "2027-01-01");
const sakura746 = jan1.find((item) => item.title.includes("櫻花 746"));
const sakura763 = jan1.find((item) => item.title.includes("櫻花 763"));
assert.equal(sakura746.start, "09:39");
assert.equal(sakura746.end, "10:07");
assert.equal(sakura763.start, "19:14");
assert.equal(sakura763.end, "19:42");
const jan3 = fresh.items.filter((item) => item.date === "2027-01-03");
const sakura752 = jan3.find((item) => item.title.includes("櫻花 752"));
assert.equal(sakura752.start, "11:42");
assert.match(sakura752.notes, /指定席 12\/15 查已滿，坐 1–3 號車自由席/);
assert.equal(jan3.find((item) => item.title.includes("Sonic 25")).end, "14:52");
assert.ok(jan3.some((item) => item.title.includes("AMANEK")));
assert.ok(!jan3.some((item) => item.title.includes("熊本熊")));
const jan6 = fresh.items.filter((item) => item.date === "2027-01-06");
const sonic14 = jan6.find((item) => item.title.includes("Sonic 14"));
assert.equal(sonic14.start, "08:51");
assert.equal(sonic14.end, "10:49");
assert.equal(sonic14.cost, 0);
const arrival = fresh.items.find((item) => item.date === "2026-12-29" && item.category === "transport");
assert.equal(arrival.start, "11:05");
assert.equal(arrival.end, "15:10");
const dec29 = fresh.items.filter((item) => item.date === "2026-12-29");
assert.equal(dec29.find((item) => item.title.startsWith("入住")).start, "16:15");
const yakitori = dec29.find((item) => item.title === "燒鳥 鳥鶏研究団（已訂）");
assert.equal(yakitori.start, "20:45");
assert.match(yakitori.notes, /J6JWJV.*¥6,800／位.*毋須預付/);
const dec30 = fresh.items.filter((item) => item.date === "2026-12-30");
assert.ok(dec30.some((item) => item.title === "太宰府天滿宮・參道（自助）"));
assert.match(dec30.find((item) => item.title.includes("四揀一")).notes,
  /天神地下街.*大濠公園.*teamLab Forest.*櫛田神社/);
for (const item of fresh.items) {
  assert.ok(item.title.length <= 100, item.title);
  assert.ok(item.notes.length <= 2000, item.title);
  const [sh, sm] = item.start.split(":").map(Number);
  const [eh, em] = item.end.split(":").map(Number);
  assert.ok(eh * 60 + em > sh * 60 + sm, item.title);
}
const byDate = new Map();
for (const item of fresh.items) {
  const list = byDate.get(item.date) || [];
  list.push(item);
  byDate.set(item.date, list);
}
for (const [date, items] of byDate) {
  const sorted = [...items].sort((a, b) => a.start.localeCompare(b.start));
  for (let i = 1; i < sorted.length; i++) {
    assert.ok(
      sorted[i - 1].end <= sorted[i].start,
      `${date} overlaps ${sorted[i - 1].title} and ${sorted[i].title}`,
    );
  }
}
assert.equal(byDate.size, 9);

const browsed = clone(oldSeed);
browsed.selectedDay = "2027-01-02";
browsed.tab = "packing";
browsed.view = "day";
browsed.collapsed = true;
browsed.globalLock = true;
browsed.packing[0].checked = true;
browsed.packing.push({
  id: "pack-custom",
  group: "其他",
  title: "轉換插頭",
  checked: false,
});
const browsedStorage = memoryStorage({ [storageKey]: JSON.stringify(browsed) });
const upgraded = loadApp(browsedStorage);
assert.equal(upgraded.sampleRouteUpgraded, true);
assert.equal(upgraded.needsMigration, true);
assert.equal(upgraded.state.trip.destination, "福岡・熊本・別府");
assert.equal(upgraded.state.trip.themes["2026-12-31"], themes[2]);
assert.equal(upgraded.state.selectedDay, "2027-01-02");
assert.equal(upgraded.state.tab, "packing");
assert.equal(upgraded.state.view, "day");
assert.equal(upgraded.state.collapsed, true);
assert.equal(upgraded.state.globalLock, true);
assert.equal(upgraded.state.packing[0].checked, true);
assert.equal(upgraded.state.packing.at(-1).title, "轉換插頭");
assert.notEqual(upgraded.state.items[0].title, oldSeed.items[0].title);

const renamed = clone(oldSeed);
renamed.trip.title = "我哋嘅手帳";
renamed.trip.destination = "九州慢慢行";
renamed.trip.stamp = "自己嘅印章";
renamed.trip.eyebrow = "自己嘅小標";
renamed.trip.exchangeRate = 0.052;
const renamedApp = loadApp(memoryStorage({ [storageKey]: JSON.stringify(renamed) }));
assert.equal(renamedApp.sampleRouteUpgraded, true);
assert.equal(renamedApp.state.trip.title, "我哋嘅手帳");
assert.equal(renamedApp.state.trip.destination, "九州慢慢行");
assert.equal(renamedApp.state.trip.stamp, "自己嘅印章");
assert.equal(renamedApp.state.trip.eyebrow, "自己嘅小標");
assert.equal(renamedApp.state.trip.exchangeRate, 0.052);
assert.equal(renamedApp.state.trip.themes["2027-01-06"], "Sonic 返博多，HK Express 返香港");
assert.match(renamedApp.state.items.map((item) => item.title).join("\n"), /The Lively/);

const edited = clone(oldSeed);
edited.items[4].title = "自己改咗去大濠";
const editedApp = loadApp(memoryStorage({ [storageKey]: JSON.stringify(edited) }));
assert.equal(editedApp.sampleRouteUpgraded, false);
assert.equal(editedApp.needsMigration, false);
assert.equal(editedApp.state.items[4].title, "自己改咗去大濠");
assert.equal(editedApp.state.trip.destination, "福岡・別府・熊本");

const themed = clone(oldSeed);
themed.trip.themes["2026-12-29"] = "自己改嘅第一日";
const themedApp = loadApp(memoryStorage({ [storageKey]: JSON.stringify(themed) }));
assert.equal(themedApp.sampleRouteUpgraded, false);
assert.equal(themedApp.state.trip.themes["2026-12-29"], "自己改嘅第一日");
assert.equal(themedApp.state.items[0].title, oldSeed.items[0].title);

const dated = clone(oldSeed);
dated.trip.endDate = "2027-01-07";
dated.trip.themes["2027-01-07"] = "多留一日";
const datedApp = loadApp(memoryStorage({ [storageKey]: JSON.stringify(dated) }));
assert.equal(datedApp.sampleRouteUpgraded, false);
assert.equal(datedApp.state.trip.endDate, "2027-01-07");
assert.equal(datedApp.state.items[0].title, oldSeed.items[0].title);

const spent = clone(oldSeed);
spent.expenses.push({
  id: "expense-1",
  date: "2026-12-30",
  category: "food",
  title: "自己記低嘅晚餐",
  cost: 2400,
  notes: "",
  costLabel: "兩人",
});
const spentApp = loadApp(memoryStorage({ [storageKey]: JSON.stringify(spent) }));
assert.equal(spentApp.sampleRouteUpgraded, false);
assert.equal(spentApp.state.expenses[0].title, "自己記低嘅晚餐");
assert.equal(spentApp.state.trip.destination, "福岡・別府・熊本");

const freshApp = loadApp(memoryStorage());
assert.equal(freshApp.sampleRouteUpgraded, false);
assert.equal(freshApp.state.trip.destination, "福岡・熊本・別府");
assert.equal(freshApp.state.items.some((item) => item.title.includes("The Lively")), true);

const broken = loadApp(memoryStorage({ [storageKey]: "{not json" }));
assert.equal(broken.sampleRouteUpgraded, false);
assert.equal(broken.needsMigration, false);
assert.match(broken.loadWarning, /原存檔未被覆蓋/);
assert.equal(broken.state.trip.destination, "福岡・熊本・別府");

const persisted = memoryStorage({ [storageKey]: JSON.stringify(oldSeed) });
const first = loadApp(persisted);
persisted.setItem(storageKey, JSON.stringify(first.state));
const second = loadApp(persisted);
assert.equal(second.sampleRouteUpgraded, false);
assert.equal(second.state.trip.destination, "福岡・熊本・別府");
assert.equal(second.state.trip.themes["2027-01-01"], "鳥栖 Premium Outlets 新年特賣");
second.state.trip.exchangeRate = 0.05;
second.state.items[0].notes = "之後先改嘅備註";
persisted.setItem(storageKey, JSON.stringify(second.state));
const third = loadApp(persisted);
assert.equal(third.sampleRouteUpgraded, false);
assert.equal(third.state.trip.exchangeRate, 0.05);
assert.equal(third.state.items[0].notes, "之後先改嘅備註");

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const manifest = fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8");
assert.equal((html.match(/福岡・別府・熊本/g) || []).length, 0);
assert.equal((manifest.match(/福岡・別府・熊本/g) || []).length, 0);
assert.match(html, /福岡・熊本・別府/);
assert.match(html, /app\.js\?v=20261215-pdf/);
assert.doesNotMatch(html, /香港航空|13:25|航班未訂|別府住宿未訂/);
assert.match(html, /AMANEK Beppu/);
assert.match(html, /20:45 燒鳥/);
assert.match(html, /20:39 つばめ341/);
assert.match(html, /車票未買/);
assert.match(manifest, /福岡・熊本・別府/);

const previousRoute = JSON.parse(
  fs.readFileSync(
    path.join(root, "tests/fixtures/pr-route-default-before-flights.json"),
    "utf8",
  ),
);
const previousHash = crypto
  .createHash("sha256")
  .update(
    empty.stableStringify(
      empty.sampleItineraryCore(empty.normalizeState(clone(previousRoute))),
    ),
  )
  .digest("hex");
assert.equal(empty.PREVIOUS_ROUTE_SAMPLE_CORE, previousHash);
assert.equal(
  empty.shouldReplacePublishedKyushuSample(empty.normalizeState(clone(previousRoute))),
  true,
);
assert.notEqual(freshHash, previousHash);

const previousApp = loadApp(
  memoryStorage({ [storageKey]: JSON.stringify(previousRoute) }),
);
assert.equal(previousApp.sampleRouteUpgraded, true);
assert.equal(previousApp.state.items[0].title, "香港快運 UO668・香港 → 福岡");
assert.equal(previousApp.state.trip.themes["2027-01-04"], "別府うみたまご，下午泡溫泉");
assert.equal(previousApp.state.trip.destination, "福岡・熊本・別府");
assert.doesNotMatch(
  previousApp.state.items.map((item) => item.notes).join("\n"),
  /航班未訂|香港航空|13:25/,
);

const previousRate = clone(previousRoute);
previousRate.trip.exchangeRate = 0.051;
previousRate.trip.title = "手機上嘅手帳";
previousRate.packing[1].checked = true;
const previousRateApp = loadApp(
  memoryStorage({ [storageKey]: JSON.stringify(previousRate) }),
);
assert.equal(previousRateApp.sampleRouteUpgraded, true);
assert.equal(previousRateApp.state.trip.exchangeRate, 0.051);
assert.equal(previousRateApp.state.trip.title, "手機上嘅手帳");
assert.equal(previousRateApp.state.packing[1].checked, true);
assert.equal(previousRateApp.state.items[0].title, "香港快運 UO668・香港 → 福岡");

const previousEdited = clone(previousRoute);
previousEdited.items[0].notes = "我自己改過抵達備註";
const previousEditedApp = loadApp(
  memoryStorage({ [storageKey]: JSON.stringify(previousEdited) }),
);
assert.equal(previousEditedApp.sampleRouteUpgraded, false);
assert.equal(previousEditedApp.state.items[0].title, "抵達福岡機場，前往 The Lively 福岡");
assert.equal(previousEditedApp.state.items[0].notes, "我自己改過抵達備註");
assert.equal(previousEditedApp.state.trip.themes["2026-12-29"], "抵達福岡，入住 The Lively");

const previousThemed = clone(previousRoute);
previousThemed.trip.themes["2027-01-04"] = "自己改咗第四日";
const previousThemedApp = loadApp(
  memoryStorage({ [storageKey]: JSON.stringify(previousThemed) }),
);
assert.equal(previousThemedApp.sampleRouteUpgraded, false);
assert.equal(previousThemedApp.state.trip.themes["2027-01-04"], "自己改咗第四日");
assert.equal(previousThemedApp.state.items[0].title, "抵達福岡機場，前往 The Lively 福岡");

const flightsDefault = JSON.parse(
  fs.readFileSync(
    path.join(root, "tests/fixtures/flights-default-before-pdf.json"),
    "utf8",
  ),
);
const flightsHash = crypto
  .createHash("sha256")
  .update(
    empty.stableStringify(
      empty.sampleItineraryCore(empty.normalizeState(clone(flightsDefault))),
    ),
  )
  .digest("hex");
assert.equal(empty.FLIGHTS_ROUTE_SAMPLE_CORE, flightsHash);
assert.equal(
  empty.shouldReplacePublishedKyushuSample(empty.normalizeState(clone(flightsDefault))),
  true,
);
assert.notEqual(freshHash, flightsHash);
assert.match(flightsDefault.items.map((item) => item.notes).join("\n"), /別府酒店未訂/);

const flightsApp = loadApp(
  memoryStorage({ [storageKey]: JSON.stringify(flightsDefault) }),
);
assert.equal(flightsApp.sampleRouteUpgraded, true);
assert.equal(flightsApp.state.trip.themes["2026-12-31"], themes[2]);
assert.equal(flightsApp.state.trip.themes["2027-01-03"], themes[5]);
assert.match(
  flightsApp.state.items.map((item) => `${item.title}\n${item.notes}`).join("\n"),
  /1808877905/,
);
assert.doesNotMatch(
  flightsApp.state.items.map((item) => item.notes).join("\n"),
  /別府酒店未訂|別府住宿未訂/,
);
assert.equal(
  flightsApp.state.items.find((item) => item.title.includes("つばめ341")).start,
  "20:39",
);

const flightsKept = clone(flightsDefault);
flightsKept.selectedDay = "2027-01-05";
flightsKept.trip.title = "手機上嘅手帳";
flightsKept.trip.exchangeRate = 0.051;
flightsKept.packing[0].checked = true;
flightsKept.packing.push({
  id: "pack-swim",
  group: "衣服",
  title: "自己加嘅薄外套",
  checked: false,
});
const flightsKeptApp = loadApp(
  memoryStorage({ [storageKey]: JSON.stringify(flightsKept) }),
);
assert.equal(flightsKeptApp.sampleRouteUpgraded, true);
assert.equal(flightsKeptApp.state.selectedDay, "2027-01-05");
assert.equal(flightsKeptApp.state.trip.title, "手機上嘅手帳");
assert.equal(flightsKeptApp.state.trip.exchangeRate, 0.051);
assert.equal(flightsKeptApp.state.packing[0].checked, true);
assert.equal(flightsKeptApp.state.packing.at(-1).title, "自己加嘅薄外套");
assert.match(flightsKeptApp.state.items.map((item) => item.title).join("\n"), /AMANEK/);

const flightsEdited = clone(flightsDefault);
flightsEdited.items[0].notes = "我自己改過航班備註";
const flightsEditedApp = loadApp(
  memoryStorage({ [storageKey]: JSON.stringify(flightsEdited) }),
);
assert.equal(flightsEditedApp.sampleRouteUpgraded, false);
assert.equal(flightsEditedApp.state.items[0].notes, "我自己改過航班備註");
assert.match(flightsEditedApp.state.items.map((item) => item.notes).join("\n"), /別府酒店未訂/);

const flightsThemed = clone(flightsDefault);
flightsThemed.trip.themes["2027-01-03"] = "自己改咗去別府";
const flightsThemedApp = loadApp(
  memoryStorage({ [storageKey]: JSON.stringify(flightsThemed) }),
);
assert.equal(flightsThemedApp.sampleRouteUpgraded, false);
assert.equal(flightsThemedApp.state.trip.themes["2027-01-03"], "自己改咗去別府");

const flightsSpent = clone(flightsDefault);
flightsSpent.expenses.push({
  id: "expense-flights",
  date: "2026-12-31",
  category: "food",
  title: "自己記低嘅除夕",
  cost: 8000,
  notes: "",
  costLabel: "兩人",
});
const flightsSpentApp = loadApp(
  memoryStorage({ [storageKey]: JSON.stringify(flightsSpent) }),
);
assert.equal(flightsSpentApp.sampleRouteUpgraded, false);
assert.equal(flightsSpentApp.state.expenses[0].title, "自己記低嘅除夕");
assert.match(flightsSpentApp.state.items.map((item) => item.title).join("\n"), /城南城彩苑晚餐/);

const dec11Default = JSON.parse(
  fs.readFileSync(path.join(root, "tests/fixtures/published-kyushu-9aeef41.json"), "utf8"),
);
const dec11Hash = crypto
  .createHash("sha256")
  .update(empty.stableStringify(empty.sampleItineraryCore(empty.normalizeState(dec11Default))))
  .digest("hex");
assert.equal(empty.DEC11_ROUTE_SAMPLE_CORE, dec11Hash);
assert.notEqual(freshHash, dec11Hash);

const dec11WithPreferences = clone(dec11Default);
dec11WithPreferences.trip.title = "我嘅九州手帳";
dec11WithPreferences.trip.exchangeRate = 0.05;
dec11WithPreferences.packing[0].checked = true;
dec11WithPreferences.selectedDay = "2026-12-31";
const dec11Storage = memoryStorage({ [storageKey]: JSON.stringify(dec11WithPreferences) });
const dec11Upgraded = loadApp(dec11Storage);
assert.equal(dec11Upgraded.sampleRouteUpgraded, true);
assert.equal(dec11Upgraded.needsMigration, true);
assert.deepEqual(Object.values(dec11Upgraded.state.trip.themes), themes);
assert.equal(dec11Upgraded.state.trip.title, "我嘅九州手帳");
assert.equal(dec11Upgraded.state.trip.exchangeRate, 0.05);
assert.equal(dec11Upgraded.state.packing[0].checked, true);
assert.equal(dec11Upgraded.state.selectedDay, "2026-12-31");
dec11Storage.setItem(storageKey, JSON.stringify(dec11Upgraded.state));
assert.equal(loadApp(dec11Storage).sampleRouteUpgraded, false);

const dec11Edited = clone(dec11Default);
dec11Edited.items[0].notes = "我自己改嘅航班備註";
const dec11EditedApp = loadApp(memoryStorage({ [storageKey]: JSON.stringify(dec11Edited) }));
assert.equal(dec11EditedApp.sampleRouteUpgraded, false);
assert.equal(dec11EditedApp.needsMigration, false);
assert.equal(dec11EditedApp.state.items[0].notes, "我自己改嘅航班備註");
assert.equal(dec11EditedApp.state.trip.themes["2026-12-31"], dec11Default.trip.themes["2026-12-31"]);

console.log("kyushu route checks passed");
