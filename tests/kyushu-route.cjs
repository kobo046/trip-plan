"use strict";

const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const storageKey = "tabinichi-kyushu-newyear-2026-27-v1";
const themes = [
  "HK Express 抵福岡，入住 The Lively",
  "櫛田神社同元祖めんたい重",
  "博多轉熊本，城下町迎除夕",
  "鳥栖 Premium Outlets 新年特賣",
  "水前寺成趣園，或者上通下通",
  "退房去別府，住宿未訂",
  "別府うみたまご，下午泡溫泉",
  "別府地獄，執拾行李",
  "HK Express 由福岡返香港",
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
assert.match(text, /大約 15:00/);
assert.match(text, /休園日係 12\/29/);
assert.match(text, /城南城彩苑/);
assert.match(text, /09:39 櫻花 746/);
assert.match(text, /成人 ¥280/);
assert.match(text, /尚未公布/);
assert.match(text, /上年 9:00–20:00 當成已確認/);
assert.match(text, /大約 21:00/);
assert.match(text, /唔使去阿蘇或者黑川/);
assert.match(text, /熊本熊廣場 1\/3 重開/);
assert.match(text, /沒有舞台表演/);
assert.match(text, /別府酒店未訂，未有酒店名稱/);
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
assert.match(text, /11:00 之前離開別府/);
assert.doesNotMatch(text, /航班未訂|香港航空|13:25/);
assert.doesNotMatch(text, /杉乃井|龜の井|日航/);
const hell = fresh.items.find((item) => item.title.includes("別府地獄"));
assert.equal(hell.date, "2027-01-05");
const jan4 = fresh.items.filter((item) => item.date === "2027-01-04");
assert.ok(jan4.some((item) => item.title.includes("うみたまご")));
assert.ok(!jan4.some((item) => item.title.includes("地獄")));
const jan2 = fresh.items.filter((item) => item.date === "2027-01-02");
assert.match(jan2.map((item) => item.notes).join("\n"), /天草/);
assert.ok(!jan2.some((item) => /うみたまご|水族館/.test(item.title)));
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
assert.equal(upgraded.state.trip.themes["2026-12-31"], "博多轉熊本，城下町迎除夕");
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
assert.equal(renamedApp.state.trip.themes["2027-01-06"], "HK Express 由福岡返香港");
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
assert.match(html, /app\.js\?v=20261209-flights/);
assert.doesNotMatch(html, /香港航空|13:25|航班未訂/);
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

console.log("kyushu route checks passed");
