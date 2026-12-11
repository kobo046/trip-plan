"use strict";

const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const storageKey = "tabinichi-kyushu-newyear-2026-27-v1";
const themes = [
  "HK Express 抵福岡，中洲河邊散步",
  "櫛田神社、承天寺同明太子午餐",
  "櫻花號去熊本，除夕晚餐",
  "鳥栖 Premium Outlets 新年特賣",
  "熊本城同水前寺成趣園",
  "經博多去別府，入住 AMANEK",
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
assert.match(text, /櫻花 755（Sakura）：博多 15:01 → 熊本 15:39/);
assert.match(text, /車票未買/);
assert.match(text, /JR Pass 未買，待決定/);
assert.match(text, /休園日係 12\/29/);
assert.match(text, /城彩苑有風險/);
assert.match(text, /HERO海/);
assert.match(text, /未訂/);
assert.match(text, /櫻花 746（Sakura）：熊本 09:39 → 新鳥栖 10:07/);
assert.match(text, /櫻花 763（Sakura）：新鳥栖 19:14 → 熊本 19:42/);
assert.match(text, /Tsubame 337/);
assert.match(text, /成人 ¥280/);
assert.match(text, /尚未公布/);
assert.match(text, /上年 9:00–20:00 當成已確認/);
assert.match(text, /唔使去阿蘇或者黑川/);
assert.match(text, /熊本熊廣場 12 月 29 日至 1 月 3 日休館/);
assert.match(text, /AMANEK Beppu YULA-RE/);
assert.match(text, /1808877905/);
assert.match(text, /HKD 2,760\.40/);
assert.match(text, /Superior Twin/);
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
assert.match(text, /西中洲 6-15/);
assert.match(text, /7:00–22:30/);
assert.match(text, /網上排隊/);
assert.match(text, /只做外賣/);
assert.match(text, /うみたまご/);
assert.match(text, /高崎山自然動物園前/);
assert.match(text, /大人 ¥3,000/);
assert.match(text, /1\/19–1\/21/);
assert.match(text, /香港快運 UO669/);
assert.match(text, /16:05/);
assert.match(text, /19:05/);
assert.match(text, /08:51/);
assert.match(text, /勝烈亭/);
assert.match(text, /Klook 大約 HK\$39/);
assert.match(text, /海風土/);
assert.match(text, /久留米大砲拉麵/);
const titles = fresh.items.map((item) => item.title).join("\n");
assert.doesNotMatch(titles, /城彩苑|熊本熊|尚未預訂/);
assert.match(titles, /HERO海（未訂）/);
assert.match(titles, /勝烈亭（未訂位）/);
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
assert.ok(!jan2.some((item) => /うみたまご|水族館/.test(item.title)));
const dec31 = fresh.items.filter((item) => item.date === "2026-12-31");
const sakura755 = dec31.find((item) => item.title.includes("櫻花 755"));
assert.equal(sakura755.start, "15:01");
assert.equal(sakura755.end, "15:39");
assert.ok(!dec31.some((item) => /熊本城|城彩苑/.test(item.title)));
const jan1 = fresh.items.filter((item) => item.date === "2027-01-01");
const sakura746 = jan1.find((item) => item.title.includes("櫻花 746"));
const sakura763 = jan1.find((item) => item.title.includes("櫻花 763"));
assert.equal(sakura746.start, "09:39");
assert.equal(sakura746.end, "10:07");
assert.equal(sakura763.start, "19:14");
assert.equal(sakura763.end, "19:42");
const jan3 = fresh.items.filter((item) => item.date === "2027-01-03");
assert.equal(jan3.find((item) => item.title.includes("櫻花 752")).start, "11:42");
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
assert.equal(upgraded.state.trip.themes["2026-12-31"], "櫻花號去熊本，除夕晚餐");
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
assert.match(html, /app\.js\?v=20261211-pdf/);
assert.doesNotMatch(html, /香港航空|13:25|航班未訂|別府住宿未訂/);
assert.match(html, /AMANEK Beppu/);
assert.match(html, /1808877905/);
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
assert.equal(flightsApp.state.trip.themes["2026-12-31"], "櫻花號去熊本，除夕晚餐");
assert.equal(flightsApp.state.trip.themes["2027-01-03"], "經博多去別府，入住 AMANEK");
assert.match(
  flightsApp.state.items.map((item) => `${item.title}\n${item.notes}`).join("\n"),
  /1808877905/,
);
assert.doesNotMatch(
  flightsApp.state.items.map((item) => item.notes).join("\n"),
  /別府酒店未訂|別府住宿未訂/,
);
assert.equal(
  flightsApp.state.items.find((item) => item.title.includes("櫻花 755")).start,
  "15:01",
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

console.log("kyushu route checks passed");
