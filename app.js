"use strict";

// Everything stays on this device. No accounts, analytics, or remote data services.
const STORAGE_KEY = "tabinichi-kyushu-newyear-2026-27-v1";
const DAY_MS = 86400000;
const DEFAULT_DATES = dateRange("2026-12-29", "2027-01-06");
const DEFAULT_DESTINATION = "福岡・熊本・別府";
const DEFAULT_STAMP = "福岡・熊本・別府 九州新年之旅";
// Header text on the sample published in 873fa43. Compared only so a renamed
// title, stamp, or exchange rate can be kept while that old itinerary is replaced.
const PUBLISHED_KYUSHU_ROUTE = {
  title: "旅日手帳",
  destination: "福岡・別府・熊本",
  eyebrow: "福岡、別府、熊本，慢慢迎新年",
  stamp: "福岡・別府・熊本 九州新年之旅",
  exchangeRate: 0.049,
  currency: "JPY",
  timeZone: "Asia/Tokyo",
};
const CATEGORIES = {
  sight: { name: "景點", color: "#f2ce70" },
  food: { name: "餐飲", color: "#ee9c92" },
  stay: { name: "住宿", color: "#9bc9dc" },
  transport: { name: "交通", color: "#accf98" },
};
const DEFAULT_GROUPS = ["衣服", "證件", "電子", "藥品", "其他"];
const DEFAULT_THEMES = [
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
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const currencyLabel = () => (state.trip.currency === "JPY" ? "JPY" : "MOP$");
const money = (value) =>
  `${currencyLabel()}${Math.round(value).toLocaleString("zh-TW")}`;
const escapeHTML = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const minutes = (value) =>
  Number(value.split(":")[0]) * 60 + Number(value.split(":")[1]);
const clockTime = (value) =>
  `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
const shortDate = (date) => date.slice(5).replace("-", "/");
const weekday = (date) =>
  ["週日", "週一", "週二", "週三", "週四", "週五", "週六"][
    new Date(`${date}T12:00:00`).getDay()
  ];
const newId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

function validISODate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < "0001-01-01"
  )
    return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return (
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}
function dateRange(start, end) {
  if (!validISODate(start) || !validISODate(end))
    throw new Error("請填寫有效的出發日和回程日。");
  const count =
    (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) /
      DAY_MS +
    1;
  if (count < 1) throw new Error("回程日不能早過出發日。");
  if (count > 30) throw new Error("每趟旅程請設定為 1 至 30 日。");
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.parse(`${start}T00:00:00Z`) + i * DAY_MS)
      .toISOString()
      .slice(0, 10),
  );
}
function defaultTrip() {
  return {
    title: "旅日手帳",
    destination: DEFAULT_DESTINATION,
    eyebrow: "福岡、熊本、別府，慢慢迎新年",
    stamp: DEFAULT_STAMP,
    startDate: DEFAULT_DATES[0],
    endDate: DEFAULT_DATES.at(-1),
    currency: "JPY",
    timeZone: "Asia/Tokyo",
    exchangeRate: 0.049,
    themes: Object.fromEntries(
      DEFAULT_DATES.map((date, i) => [date, DEFAULT_THEMES[i]]),
    ),
  };
}
const tripDates = () => dateRange(state.trip.startDate, state.trip.endDate);
const hasSampleRoute = (trip) =>
  trip.destination === DEFAULT_DESTINATION &&
  trip.startDate === DEFAULT_DATES[0] &&
  trip.endDate === DEFAULT_DATES.at(-1);

const SVG = (body, viewBox = "0 0 100 70", extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;
const STATION = SVG(
  '<path d="M15 27 50 13 85 27v30H15Z" fill="#b68665"/><path d="m15 27 35-14 35 14Z" fill="#6a5548"/><path d="M31 34h10v10H31zm17 0h10v10H48zm17 0h10v10H65z" fill="#f7e3b0" stroke="#fff8e8"/><path d="M4 53h30c7 0 16 9 19 16H4Z" fill="#fffdf5"/><path d="M10 58h22c5 0 9 4 12 6H10Z" fill="#9bc9dc" stroke="none"/><rect x="56" y="49" width="38" height="23" rx="5" fill="#b7d999"/><path d="M63 55h9m7 0h8M63 64h24M8 73h86"/><circle cx="64" cy="73" r="2" fill="#393530"/><circle cx="85" cy="73" r="2" fill="#393530"/>',
  "0 6 100 73",
);
const SCENERY = SVG(
  '<path d="M3 56c14-12 34-12 52-4" stroke="#a7bf88" stroke-width="4"/><path d="M13 38h23v17H13Z" fill="#fbf3d7"/><path d="m8 38 17-12 17 12Z" fill="#98c8d6"/><path d="m12 28 13-10 13 10Z" fill="#98c8d6"/><path d="M21 46h7v9" fill="#e7c769"/><path d="m6 39 20-4 18 4M10 28l15-4 16 4"/><circle cx="69" cy="20" r="9" fill="#f3cf6f"/><path d="M45 43h34c9 0 18 6 21 12H45Z" fill="#fffdf8"/><path d="M47 51h45" stroke="#e8908b" stroke-width="4"/><path d="M51 45h8m5 0h7m5 0h6M46 59h48"/><path d="m110 46 6-10h11l9 10h9v10h-40V46Z" fill="#ed9d92"/><path d="M117 44h11l-5-6h-3Z" fill="#abd0d8"/><circle cx="114" cy="56" r="4" fill="#514e49"/><circle cx="136" cy="56" r="4" fill="#514e49"/><path d="m153 59 12-29 12 29Z" fill="#b8d79b"/><circle cx="165" cy="28" r="15" fill="#fff9e9"/><path d="M165 13v30m-15-15h30m-25-11 21 22m-22 0 22-22"/><circle cx="165" cy="28" r="3" fill="#e9c668"/><rect x="161" y="9" width="8" height="6" rx="2" fill="#f1cc68"/><rect x="145" y="25" width="7" height="6" rx="2" fill="#9bc9dc"/><rect x="178" y="25" width="7" height="6" rx="2" fill="#ee9c92"/><path d="M152 60h26"/>',
  "0 5 190 60",
);
const WALK = SVG(
  '<circle cx="15" cy="5" r="3" fill="currentColor" stroke="none"/><path d="m14 11-5 7m5-7 5 7 5 2m-10-7-2 12-6 9m6-9 8 9M9 18l-5 2" stroke-width="3.2"/>',
  "0 0 28 36",
);
const TRAIN = SVG(
  '<rect x="5" y="2" width="20" height="27" rx="5" fill="currentColor" stroke="none"/><rect x="9" y="7" width="12" height="10" rx="2" fill="#fffdf7" stroke="none"/><circle cx="10" cy="23" r="1.5" fill="#fffdf7" stroke="none"/><circle cx="20" cy="23" r="1.5" fill="#fffdf7" stroke="none"/><path d="m9 29-3 5m15-5 3 5M8 32h14"/>',
  "0 0 30 36",
);
const LOCK = SVG(
  '<rect x="4" y="10" width="16" height="13" rx="3" fill="#f2e6bd"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v3"/>',
  "0 0 24 26",
);

function seedState() {
  const items = [];
  const add = (day, category, title, start, end, notes, extra = {}) => {
    const item = {
      id: `sample-${items.length + 1}`,
      date: DEFAULT_DATES[day - 1],
      category,
      title,
      start,
      end,
      cost: extra.cost ?? 0,
      notes: `${notes} 時間可以喺手帳改。`,
      costLabel: extra.costLabel ?? "兩人示範",
      locked: false,
    };
    if (extra.routeFrom) item.routeFrom = extra.routeFrom;
    if (extra.routeTo) item.routeTo = extra.routeTo;
    if (extra.breakdown) item.breakdown = extra.breakdown;
    items.push(item);
  };
  add(
    1,
    "transport",
    "香港快運 UO668・香港 → 福岡",
    "11:05",
    "15:10",
    "已訂。香港快運 UO668，香港國際機場二號客運大樓 11:05 起飛，福岡機場 15:10 到。經濟艙，不含餐。乘客 Cheung Yik Hang。如要換北部九州 JR Pass（未買，待決定）：福岡機場兌換櫃位 9:00–17:00，博多站 7:00–22:00。要帶兩人護照正本、付款信用卡同印好嘅 QR 換領單。",
    { routeFrom: "香港國際機場 T2", routeTo: "福岡機場" },
  );
  add(
    1,
    "stay",
    "入住 THE LIVELY FUKUOKA HAKATA",
    "16:15",
    "16:45",
    "入境同取行李後，預計 16:15–16:45 入住。THE LIVELY FUKUOKA HAKATA（The Lively 福岡），中洲 5-2-18，中洲川端站 2 號出口步行大約 1 分鐘。Agoda 訂單 1086150610，已付款、已確認，酒店已經經 Agoda 回覆。一間房、兩位成人、非吸煙。入住由 15:00 起，12/29 住到 12/31。",
  );
  add(
    1,
    "sight",
    "中洲河邊散步",
    "17:00",
    "18:30",
    "沿住酒店附近嘅中洲河行下。今晚留喺附近，唔去遠嘅景點。",
  );
  add(
    1,
    "food",
    "燒鳥 鳥鶏研究団（已訂）",
    "20:45",
    "22:15",
    "已訂 20:45，2 人，確認編號 J6JWJV。地址：博多駅前 4-18-19。¥6,800／位「極み焼鳥コース」，信用卡擔保、毋須預付。24 小時內取消或遲到逾 30 分鐘會收取消費。由酒店行約 20 分鐘，或由中洲川端搭地鐵兩站再步行。用餐完結時間係預留。飯後可去 goodie's soul music bar（西中洲 11-4，距酒店步行約 9 分鐘，平日 20:00–04:00；年末安排未核實）。",
  );
  add(
    2,
    "food",
    "酒店附近早餐（候選）",
    "09:00",
    "10:00",
    "未揀。山水水出珈琲（博多 Riverain）約 09:00 開，有多士＋蛋早餐，年末時間未核實。パンストック 天神店 08:00 開，明太子法包可能 09:00 前賣晒，年末安排未確認。元祖博多めんたい重（西中洲）07:00–22:30，¥1,980 起，排隊約 30 分鐘至 2 小時，EPARK 07:30–08:30 可預約。FIKA COFFEE 逢星期三休息，12/30 唔安排。",
  );
  add(
    2,
    "transport",
    "西鐵・福岡（天神）→ 太宰府",
    "10:00",
    "11:00",
    "約 10:00 由酒店出發。行約 15 分鐘去天神，或由中洲川端搭地鐵一站；轉西鐵福岡（天神）站去太宰府，約 26–33 分鐘，¥480 單程，可用 Suica 等 IC 卡。朝早約 09:18–11:48 有直達急行，其他時間喺西鐵二日市轉車。",
    { routeFrom: "西鐵福岡（天神）", routeTo: "太宰府" },
  );
  add(
    2,
    "sight",
    "太宰府天滿宮・參道（自助）",
    "11:00",
    "14:00",
    "太宰府站沿參道行約 5 分鐘到天滿宮。半日自助遊，順路食梅枝餅。九州國立博物館 12/24–12/31 休館，唔安排入去。已決定自助去，無跟團。預計 14:00–15:00 返市區。",
  );
  add(
    2,
    "sight",
    "返福岡市區・午後選項（四揀一）",
    "15:00",
    "18:00",
    "由太宰府返市區後任揀，門票未買。① 天神地下街／大名行街，運動用品順路睇；久留米大砲拉麵天神今泉店 10:30–22:00，1/1 休息。② 大濠公園散步，夜晚可去福岡城跡 teamLab 光之祭（開到 22:00，另買飛）。③ teamLab Forest（12/30 09:00–19:00，大人 ¥2,700，先買指定時段飛）＋福岡塔夜景（年末開到 22:00，大人 ¥1,000）。④ 酒店附近櫛田神社（04:00–22:00）＋川端通商店街。柳橋連合市場建議朝早去。PDF 建議天神行街，夜晚再去光之祭；夜間選項可按晚餐調整。",
  );
  add(
    2,
    "food",
    "福岡晚餐（未訂）",
    "18:00",
    "19:30",
    "候選博多とりかわぐるり（中洲 4-1-24，中洲川端站行約 3 分鐘，18:00–22:00，散叫、只收現金），12/13 查有網上位，現時要再查，未訂。後備：藁焼き炉端 海風土、魚がし うお助、博多 魚一番 本店（約 ¥3,000–3,999／人），或 24 小時營業嘅一蘭本店。蛋糕候選：フランス菓子16区、チョコレートショップ 博多の石畳（Amu Plaza 博多 1F）、キル フェ ボン 福岡店（天神 11:00–18:00）。運動用品順路睇就得；羽毛球可考慮ツクダスポーツ（大名 1-1-3 石井ビル 3F，11:00–19:00，年末未核實）。",
  );
  add(
    2,
    "stay",
    "返 The Lively 福岡",
    "20:00",
    "21:00",
    "今晚仍然住 THE LIVELY FUKUOKA HAKATA（中洲 5-2-18）。Agoda 1086150610，已付款、已確認。",
  );
  add(
    3,
    "stay",
    "退房 The Lively・博多站寄行李",
    "10:00",
    "11:30",
    "朝早由 THE LIVELY FUKUOKA HAKATA 退房，行李放博多站儲物櫃，晚飯後收返行李再上車。具體退房時間跟酒店。",
  );
  add(
    3,
    "sight",
    "除夕福岡市區自由行",
    "11:30",
    "17:30",
    "日間留喺福岡，天神／大名、中洲、博多站一帶任揀。留時間喺福岡食晚飯、返博多站攞行李。",
  );
  add(
    3,
    "food",
    "福岡除夕晚餐（未揀・未訂）",
    "18:00",
    "19:30",
    "留喺福岡食除夕晚餐，食完先搭 20:39 晚車去熊本。餐廳未揀、未訂，訂位前再查營業時間同空位。預留時間返博多站儲物櫃攞行李。",
  );
  add(
    3,
    "transport",
    "つばめ341・博多 → 熊本",
    "20:39",
    "21:26",
    "つばめ341：博多 20:39 → 熊本 21:26，指定席 12/15 查有位（○），未訂位、車票未買。提早去熊本嘅後備係さくら755（博多 15:01 → 熊本 15:39）。北部九州 5 日 JR Pass 未買，暫時唔急。按 PDF 12/15 查，JR 九州官網線上售票自 12/4 起暫停，¥16,000／人暫買唔到，網上指定席據報仍可訂；車站／代理基本價 ¥17,000／人。如 12/31 起用，覆蓋至 1/4；最多 6 次免費指定席（日本車站訂位），網上預訂每段每人 ¥1,000。12/15 查價：KKday 兩人 HK$1,646，PayMe 碼 263PAY75 可能減至 HK$1,571，未於結帳驗證；Hopetrip HK$845／人；Klook 顯示 HK$767／人未核實，同 12/13 截圖 HK$807／人有出入。1/6 Sonic 14 要另買。",
    { routeFrom: "博多", routeTo: "熊本" },
  );
  add(
    3,
    "stay",
    "入住 Via Inn Prime 熊本〈雲雀の湯〉",
    "21:35",
    "22:00",
    "21:26 到熊本後去近 JR 熊本站嘅 JR西日本集團 Via Inn Prime 熊本〈Hibari no Yu／雲雀の湯〉辦入住。Trip.com 訂單 1359049955251428。2026/12/31 至 2027/01/03 住三晚、兩位成人。入住 15:00 之後，退房 10:00 之前。約 HK$1,859.91 稍後付款，另加日圓 1,200 要喺入住前付。免費取消到 2026/12/30 23:59（酒店當地時間）。",
  );
  add(
    4,
    "transport",
    "櫻花 746・熊本 → 新鳥栖",
    "09:39",
    "10:07",
    "已核實班次，車票未買。櫻花 746（Sakura）：熊本 09:39 → 新鳥栖 10:07。之後轉長崎本線本地列車，幾分鐘到鳥栖。1 月 1 日呢班行唔行，訂位時再確認。",
    { routeFrom: "熊本", routeTo: "新鳥栖" },
  );
  add(
    4,
    "transport",
    "本地線同巴士去鳥栖 Premium Outlets",
    "10:15",
    "10:40",
    "新鳥栖轉本地線去鳥栖（約 3 分鐘），再由鳥栖站搭巴士約 15–16 分鐘去 Outlet，成人 ¥280 單程。回程都係巴士接駁，班次疏，出發前先查時間。",
    {
      routeFrom: "新鳥栖",
      routeTo: "鳥栖 Premium Outlets",
      breakdown: { walk1: 0, train: 15, walk2: 0 },
    },
  );
  add(
    4,
    "sight",
    "鳥栖 Premium Outlets 新年特賣",
    "11:00",
    "18:30",
    "按 12/15 PDF，新年特賣係 1/1–1/3，營業 09:00–20:00。行程預留 11:00–18:30 喺商場，午餐喺商場食；離開時間按回程巴士調整。",
  );
  add(
    4,
    "transport",
    "櫻花 763・新鳥栖 → 熊本",
    "19:14",
    "19:42",
    "已核實班次，車票未買。櫻花 763（Sakura）：新鳥栖 19:14 → 熊本 19:42。舊稿寫 19:30 冇呢班。另一個選擇係 Tsubame 337：19:49 → 20:25，而家用 763。1 月 1 日櫻花 763 行唔行，訂位時再確認。Outlet 18:30 之後要搭回程巴士去鳥栖再轉新鳥栖，巴士班次疏，出發前先查時間表。",
    { routeFrom: "新鳥栖", routeTo: "熊本" },
  );
  add(
    4,
    "stay",
    "返 Via Inn Prime 熊本",
    "20:00",
    "20:45",
    "19:42 到熊本，返 Via Inn Prime 熊本〈雲雀の湯〉。訂單 1359049955251428。1 月 2 日都係住呢度。",
  );
  add(
    5,
    "sight",
    "熊本城",
    "09:00",
    "11:30",
    "09:00–17:00，最後入園 16:00，大人 ¥800。只休 12/29，門票未買。",
  );
  add(
    5,
    "food",
    "熊本午餐（未訂）",
    "12:00",
    "13:15",
    "午餐未揀、未訂。熊本餐廳備忘（12/10 查）：大漁食堂 HERO海 熊本駅店（12/31、1/1、1/2 顯示有位，11:00–23:00）；天草HERO鮨 熊本駅店（肥後よかモン市場，個別新年時間未確認）；ミライザカ 熊本下通り（12/31 17:00–02:00，新年附加費 10%）。",
  );
  add(
    5,
    "sight",
    "水前寺成趣園・出水神社",
    "13:30",
    "15:45",
    "08:30–17:00，全年無休，大人 ¥500。由市電「水前寺公園」站步行約 5 分鐘，順便參拜出水神社。",
  );
  add(
    5,
    "sight",
    "江津湖睇黃昏",
    "16:00",
    "17:45",
    "江津湖近水前寺一帶，免費。睇完黃昏返上通／下通食晚飯。",
  );
  add(
    5,
    "food",
    "上通／下通晚餐（未訂）",
    "18:00",
    "19:30",
    "晚餐未揀、未訂。後備：とんかつ勝烈亭 アミュプラザくまもと店（12/31 同 1/2 開，1/1 休息，唔接受訂位）。",
  );
  add(
    5,
    "stay",
    "返 Via Inn Prime 熊本",
    "20:00",
    "21:00",
    "今晚仍然住 Via Inn Prime 熊本〈雲雀の湯〉。聽朝 10:00 前要退房。",
  );
  add(
    6,
    "stay",
    "退房 Via Inn Prime 熊本",
    "08:30",
    "10:00",
    "1/3 要 10:00 之前退房。Via Inn Prime 熊本〈雲雀の湯〉，Trip.com 訂單 1359049955251428。熊本熊廣場 12 月 29 日至 1 月 3 日休館，已從行程剔除，唔好安排今日去。",
  );
  add(
    6,
    "transport",
    "櫻花 752・熊本 → 博多（自由席）",
    "11:42",
    "12:21",
    "櫻花 752（Sakura）：熊本 11:42 → 博多 12:21。指定席 12/15 查已滿，坐 1–3 號車自由席，車票未買。提早去月台排隊，可能要企 39 分鐘；如買咗有效 JR Pass，可直接搭自由席。到博多轉 Sonic 25。",
    { routeFrom: "熊本", routeTo: "博多" },
  );
  add(
    6,
    "transport",
    "Sonic 25・博多 → 別府",
    "13:00",
    "14:52",
    "Sonic 25：博多 13:00 → 別府 14:52。指定席 12/15 查有位（○），未訂位、車票未買。博多去別府大約每小時 :00／:20 有車。",
    { routeFrom: "博多", routeTo: "別府" },
  );
  add(
    6,
    "stay",
    "入住 AMANEK Beppu YULA-RE",
    "15:00",
    "16:00",
    "已訂。AMANEK Beppu YULA-RE，Agoda 預訂編號 1808877905。1 月 3 日 15:00 入住，1 月 6 日 11:00 退房，共 3 晚。房型 Superior Twin，兩位成人，淨房（唔包早餐）。已付 HKD 2,760.40（房價 HKD 2,507.15 + 稅費 HKD 253.25），不可退款、不可更改。特別要求：非吸煙房、高層、大床。酒店已確認收到訂房同要求，但唔保證做到。位置：別府市 Ekimae Honmachi 6-35，JR 別府站行約 4 分鐘。14:52 到，大約 15:00 入住。早餐未決定加購，酒店即場 ¥3,300／人（1 樓自助餐 06:30–10:00，最後入座 09:30）。溫泉：14 樓大浴場 06:00–10:00 同 15:00–24:00；帶房內毛巾落去，浴場不派毛巾。15 樓天台泳池要自備泳衣，或者向接待處租（男 ¥500／女 ¥1,000，數量有限）。入住時可能要另付城市稅或入湯稅。訂房現金回贈 HKD 32.12 會喺退房後 60 日內生效，Agoda 會電郵通知填卡資料。",
  );
  add(
    6,
    "food",
    "別府晚餐（未訂）",
    "18:00",
    "19:30",
    "晚餐未訂。跟附近有咩開。今晚住 AMANEK Beppu YULA-RE。",
  );
  add(
    7,
    "transport",
    "巴士・別府站 → 高崎山",
    "09:20",
    "09:45",
    "由別府站搭巴士大約 15 分鐘，喺高崎山自然動物園前落車，去うみたまご。班次當日再查。",
    {
      routeFrom: "別府站",
      routeTo: "高崎山自然動物園前",
      breakdown: { walk1: 0, train: 15, walk2: 0 },
    },
  );
  add(
    7,
    "sight",
    "うみたまご",
    "10:00",
    "13:00",
    "うみたまご（大分海洋宮殿水族館）喺別府灣，別府同大分中間。大人 ¥3,000。9:00–17:00，最後入場 16:30。2027 年只係 1/19–1/21 休息，所以 1/4 會開。預留 2–3 個鐘。",
  );
  add(
    7,
    "transport",
    "巴士返別府",
    "13:20",
    "13:45",
    "睇完返別府。同樣喺高崎山自然動物園前搭巴士，大約 15 分鐘。班次當日再查。",
    { routeFrom: "高崎山自然動物園前", routeTo: "別府" },
  );
  add(
    7,
    "sight",
    "返別府泡溫泉",
    "15:00",
    "17:30",
    "下午浸溫泉。可以返 AMANEK 14 樓大浴場（15:00–24:00；帶房內毛巾，浴場不派毛巾）。15 樓天台泳池要自備泳衣，或向接待處租（男 ¥500／女 ¥1,000，數量有限）。市營溫泉亦可以，跟當日營業再查。",
  );
  add(
    7,
    "food",
    "別府晚餐（未訂）",
    "18:00",
    "19:30",
    "晚餐未訂。食完返 AMANEK。",
  );
  add(
    7,
    "stay",
    "返 AMANEK Beppu YULA-RE",
    "20:00",
    "21:00",
    "今晚住 AMANEK Beppu YULA-RE（Agoda 1808877905）。房價唔包早餐；1 樓自助餐 06:30–10:00，可以即場加購 ¥3,300／人。",
  );
  add(
    8,
    "sight",
    "別府地獄めぐり（揀一區）",
    "10:00",
    "13:30",
    "鐵輪／柴石兩區揀一區重點行。午餐未安排。營業時間同票價出發前再查。",
  );
  add(
    8,
    "sight",
    "下午浸溫泉",
    "15:00",
    "16:00",
    "下午浸溫泉。AMANEK 14 樓大浴場 15:00 再開，開到 24:00；帶房內毛巾，浴場不派毛巾。16:00 開始執拾行李。市營溫泉亦可以。",
  );
  add(
    8,
    "stay",
    "執拾行李",
    "16:00",
    "17:30",
    "16:00 開始執拾行李。今晚係 AMANEK 最後一晚（Agoda 1808877905）。退房限期係聽日 11:00，但要趕 08:51 嘅 Sonic 14，今晚執好。",
  );
  add(
    8,
    "food",
    "別府晚餐（未訂）",
    "18:00",
    "19:30",
    "晚餐未訂。食一餐想食嘅，早啲休息。聽日 07:45 早餐之後就要去別府站。",
  );
  add(
    9,
    "food",
    "早餐，然後退房",
    "07:45",
    "08:30",
    "07:45 食早餐，之後退房去別府站。退房限期 11:00，但 Sonic 14 係 08:51，要提早走。房價唔包早餐，可以酒店即場加購 ¥3,300／人（1 樓自助餐 06:30–10:00，最後入座 09:30）；唔加購就喺站內食輕食。",
  );
  add(
    9,
    "transport",
    "Sonic 14・別府 → 博多",
    "08:51",
    "10:49",
    "已核實班次，車票未買。Sonic 14：別府 08:51 → 博多 10:49。呢程唔喺北部九州 5 日 JR Pass 有效期內，要另買。參考票價，未記入帳本：車站 ¥6,910／人；Kyushu Net Kippu ¥3,500／人；Hayatoku 3 ¥2,950／人（適用與否買票時再確認）。",
    { routeFrom: "別府", routeTo: "博多" },
  );
  add(
    9,
    "transport",
    "博多 → 福岡機場",
    "13:00",
    "13:45",
    "10:49 到博多，距 16:05 起飛約五個鐘。可以喺博多先食午飯，再轉地鐵去福岡機場。接駁時段係預留，記得留足時間寄艙、安檢同登機。",
    { routeFrom: "博多", routeTo: "福岡機場" },
  );
  add(
    9,
    "transport",
    "香港快運 UO669・福岡 → 香港",
    "16:05",
    "19:05",
    "已訂。香港快運 UO669，福岡機場 16:05 起飛，香港國際機場一號客運大樓 19:05 到。",
    { routeFrom: "福岡機場", routeTo: "香港國際機場 T1" },
  );
  const packing = {
    衣服: [
      "保暖外套",
      "保暖內層及替換衣物",
      "頸巾或手套",
      "舒適步行鞋",
      "溫泉用換洗衣物",
      "泳衣（AMANEK 天台泳池）",
    ],
    證件: ["護照及所需入境證件", "信用卡及少量日圓"],
    電子: ["手機", "充電器及充電線", "流動電源"],
    藥品: ["常備藥", "潤唇膏及保濕用品"],
    其他: ["摺疊傘", "手信摺疊袋"],
  };
  return {
    version: 2,
    trip: defaultTrip(),
    groups: [...DEFAULT_GROUPS],
    items,
    expenses: [],
    packing: DEFAULT_GROUPS.flatMap((group) =>
      packing[group].map((title, index) => ({
        id: `pack-${group}-${index}`,
        group,
        title,
        checked: false,
      })),
    ),
    selectedDay: DEFAULT_DATES[0],
    tab: "plan",
    view: "week",
    collapsed: false,
    globalLock: false,
  };
}

// v1 backups predate trip settings: retain their original Nagoya dates and themes.
function legacyTrip() {
  const dates = dateRange("2026-12-03", "2026-12-10");
  const themes = [
    "初次見面，名古屋",
    "城郭、綠意與榮町散步",
    "犬山城下町慢慢走",
    "金城埠頭，鐵道與海風",
    "神宮參拜與老街午茶",
    "汽車故事與暖暖咖啡",
    "大須挖寶，帶一點回憶回家",
    "帶著滿滿回憶，回家囉",
  ];
  return {
    title: "旅日手帳",
    destination: "名古屋",
    eyebrow: "日本・名古屋",
    stamp: "冬日小旅行",
    startDate: dates[0],
    endDate: dates.at(-1),
    exchangeRate: 0.052,
    themes: Object.fromEntries(dates.map((date, i) => [date, themes[i]])),
  };
}
// One validator serves local saves and imports. Backup format remains version 2.
function normalizeState(s) {
  const fail = () => {
    throw new Error(
      "檔案內容不完整或格式不正確，請選擇由手帳匯出的 JSON 備份。",
    );
  };
  if (!s || ![1, 2].includes(s.version)) return fail();
  const trip = s.version === 1 ? legacyTrip() : s.trip;
  if (
    !trip ||
    !["title", "destination", "eyebrow", "stamp"].every(
      (k) =>
        typeof trip[k] === "string" && trip[k].trim() && trip[k].length <= 100,
    )
  )
    return fail();
  const dates = dateRange(trip.startDate, trip.endDate);
  if (
    !Number.isFinite(trip.exchangeRate) ||
    trip.exchangeRate <= 0 ||
    trip.exchangeRate > 1000
  )
    return fail();
  if (
    !trip.themes ||
    typeof trip.themes !== "object" ||
    Array.isArray(trip.themes) ||
    !dates.every(
      (d) =>
        typeof trip.themes[d] === "string" &&
        trip.themes[d].trim() &&
        trip.themes[d].length <= 100,
    )
  )
    return fail();
  const groups = s.version === 1 ? [...DEFAULT_GROUPS] : s.groups;
  if (
    !Array.isArray(groups) ||
    !groups.length ||
    groups.length > 30 ||
    !groups.every((g) => typeof g === "string" && g.trim() && g.length <= 60) ||
    new Set(groups).size !== groups.length
  )
    return fail();
  const validDate = (d) => dates.includes(d);
  const validCost = (n) => Number.isFinite(n) && n >= 0 && n <= 999999999;
  const validTime = (t) =>
    typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const validBase = (i) =>
    i &&
    typeof i.id === "string" &&
    i.id &&
    typeof i.title === "string" &&
    i.title.trim() &&
    validDate(i.date) &&
    validCost(i.cost) &&
    ["notes", "costLabel", "routeFrom", "routeTo"].every(
      (k) => i[k] === undefined || typeof i[k] === "string",
    );
  const unique = (list) => new Set(list.map((i) => i.id)).size === list.length;
  if (
    !Array.isArray(s.items) ||
    !s.items.every(
      (i) =>
        validBase(i) &&
        Object.hasOwn(CATEGORIES, i.category) &&
        validTime(i.start) &&
        validTime(i.end) &&
        minutes(i.end) > minutes(i.start) &&
        (!i.breakdown ||
          ["walk1", "train", "walk2"].every(
            (k) =>
              Number.isFinite(i.breakdown[k]) &&
              i.breakdown[k] >= 0 &&
              i.breakdown[k] <= 1440,
          )),
    ) ||
    !Array.isArray(s.expenses) ||
    !s.expenses.every(
      (i) =>
        validBase(i) &&
        (Object.hasOwn(CATEGORIES, i.category) || i.category === "other"),
    ) ||
    !Array.isArray(s.packing) ||
    !s.packing.every(
      (i) =>
        i &&
        typeof i.id === "string" &&
        i.id &&
        typeof i.title === "string" &&
        i.title.trim() &&
        groups.includes(i.group),
    ) ||
    ![s.items, s.expenses, s.packing].every(unique)
  )
    return fail();
  return {
    version: 2,
    trip: {
      ...trip,
      currency: trip.currency === "MOP" ? "MOP" : "JPY",
      timeZone: trip.timeZone === "Asia/Macau" ? "Asia/Macau" : "Asia/Tokyo",
      themes: Object.fromEntries(dates.map((d) => [d, trip.themes[d]])),
    },
    groups: [...groups],
    items: s.items,
    expenses: s.expenses,
    packing: s.packing,
    selectedDay: validDate(s.selectedDay) ? s.selectedDay : dates[0],
    tab: ["plan", "expenses", "packing"].includes(s.tab) ? s.tab : "plan",
    view: s.view === "day" ? "day" : "week",
    collapsed: Boolean(s.collapsed),
    globalLock: Boolean(s.globalLock),
  };
}
// Dates, day titles, activities, and expenses. Header labels, the exchange rate,
// the packing list, and browsing state are excluded, so those edits survive.
// A changed day title, card, date range, or expense keeps the whole notebook.
// Hashes cover the original Fukuoka → Beppu → Kumamoto sample (873fa43),
// the defaults before and after the flights were booked, and the 12/11 PDF
// default published in 9aeef41. The last three share the same header defaults.
const PUBLISHED_KYUSHU_SAMPLE_CORE =
  "bff630c1794b4cbbe9a6c4c519da5e0e33622d140d470d70b04b7aec0e25f6b6";
const PREVIOUS_ROUTE_SAMPLE = {
  title: "旅日手帳",
  destination: "福岡・熊本・別府",
  eyebrow: "福岡、熊本、別府，慢慢迎新年",
  stamp: "福岡・熊本・別府 九州新年之旅",
  exchangeRate: 0.049,
  currency: "JPY",
  timeZone: "Asia/Tokyo",
};
const PREVIOUS_ROUTE_SAMPLE_CORE =
  "9694269f7e96b6d16c1e9e831057be5d4094bdf7c9a3cc499ad12b140e10f244";
const FLIGHTS_ROUTE_SAMPLE_CORE =
  "e723e369fd9c2bf34713dbb6c2df9484296e0b5d12bc04a8370eb1f51a173567";
const DEC11_ROUTE_SAMPLE_CORE =
  "2ea112d1c18e2d581b7e6dc0b6915a3a0cd62c75836885cd2c91b2ca4eeeedb2";
const KYUSHU_REPLACEABLE_SAMPLES = [
  { hash: PUBLISHED_KYUSHU_SAMPLE_CORE, route: PUBLISHED_KYUSHU_ROUTE },
  { hash: PREVIOUS_ROUTE_SAMPLE_CORE, route: PREVIOUS_ROUTE_SAMPLE },
  { hash: FLIGHTS_ROUTE_SAMPLE_CORE, route: PREVIOUS_ROUTE_SAMPLE },
  { hash: DEC11_ROUTE_SAMPLE_CORE, route: PREVIOUS_ROUTE_SAMPLE },
];

function stableStringify(value) {
  if (Array.isArray(value))
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}
function sha256Hex(bytes) {
  const k = Uint32Array.from([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const bitLength = bytes.length * 8;
  const padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bitLength / 0x100000000));
  view.setUint32(padded.length - 4, bitLength >>> 0);
  const h = Uint32Array.from([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 =
        (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
      const s1 =
        (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h[0],
      b = h[1],
      c = h[2],
      d = h[3],
      e = h[4],
      f = h[5],
      g = h[6],
      hh = h[7];
    for (let i = 0; i < 64; i++) {
      const s1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const temp1 = (hh + s1 + ch + k[i] + w[i]) >>> 0;
      const s0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (s0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }
  return [...h].map((n) => n.toString(16).padStart(8, "0")).join("");
}
function hashText(text) {
  return sha256Hex(new TextEncoder().encode(text));
}
function sampleItineraryCore(s) {
  return {
    startDate: s.trip.startDate,
    endDate: s.trip.endDate,
    themes: s.trip.themes,
    items: s.items.map((item) => ({
      id: item.id,
      date: item.date,
      category: item.category,
      title: item.title,
      start: item.start,
      end: item.end,
      cost: item.cost,
      notes: item.notes || "",
      costLabel: item.costLabel || "",
      locked: Boolean(item.locked),
      routeFrom: item.routeFrom || "",
      routeTo: item.routeTo || "",
      breakdown: item.breakdown
        ? {
            walk1: item.breakdown.walk1,
            train: item.breakdown.train,
            walk2: item.breakdown.walk2,
          }
        : null,
    })),
    expenses: s.expenses.map((item) => ({
      id: item.id,
      date: item.date,
      category: item.category,
      title: item.title,
      cost: item.cost,
      notes: item.notes || "",
      costLabel: item.costLabel || "",
    })),
  };
}
function matchingKyushuSample(s) {
  if (!s || s.version !== 2 || !s.trip) return null;
  const hash = hashText(stableStringify(sampleItineraryCore(s)));
  return KYUSHU_REPLACEABLE_SAMPLES.find((sample) => sample.hash === hash) || null;
}
function shouldReplacePublishedKyushuSample(s) {
  return !!matchingKyushuSample(s);
}
function replacePublishedKyushuSample(saved, route = PUBLISHED_KYUSHU_ROUTE) {
  const next = seedState();
  const trip = saved.trip;
  if (trip.title !== route.title) next.trip.title = trip.title;
  if (trip.destination !== route.destination) next.trip.destination = trip.destination;
  if (trip.eyebrow !== route.eyebrow) next.trip.eyebrow = trip.eyebrow;
  if (trip.stamp !== route.stamp) next.trip.stamp = trip.stamp;
  if (trip.exchangeRate !== route.exchangeRate)
    next.trip.exchangeRate = trip.exchangeRate;
  if (trip.currency !== route.currency) next.trip.currency = trip.currency;
  if (trip.timeZone !== route.timeZone) next.trip.timeZone = trip.timeZone;
  next.groups = [...saved.groups];
  next.packing = saved.packing.map((item) => ({ ...item }));
  if (["plan", "expenses", "packing"].includes(saved.tab)) next.tab = saved.tab;
  if (saved.view === "day" || saved.view === "week") next.view = saved.view;
  next.collapsed = Boolean(saved.collapsed);
  next.globalLock = Boolean(saved.globalLock);
  if (dateRange(next.trip.startDate, next.trip.endDate).includes(saved.selectedDay))
    next.selectedDay = saved.selectedDay;
  return next;
}
let loadWarning = "";
let needsMigration = false;
let sampleRouteUpgraded = false;
function loadState() {
  needsMigration = false;
  sampleRouteUpgraded = false;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const saved = JSON.parse(raw);
    const migrated = normalizeState(saved);
    const sample = matchingKyushuSample(migrated);
    if (sample) {
      needsMigration = true;
      sampleRouteUpgraded = true;
      return replacePublishedKyushuSample(migrated, sample.route);
    }
    needsMigration = saved.version === 1;
    return migrated;
  } catch {
    loadWarning = "暫時讀不到儲存資料，先顯示示範手帳；原存檔未被覆蓋。";
    needsMigration = false;
    sampleRouteUpgraded = false;
    return seedState();
  }
}
let state = loadState();
let editor = null;
let previewId = null;
let toastTimer;
let tapTimer;
let lastTap = { id: null, time: 0 };
function toast(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").classList.add("visible");
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 3200);
}
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    toast("瀏覽器無法儲存資料，這次變更僅保留至關閉頁面。");
    return false;
  }
}
function changed(message) {
  const saved = persist();
  render();
  if (saved && message) toast(message);
}
const isProtected = (item) => Boolean(state.globalLock && item.locked);

let manifestTemplate;
let manifestObjectURL;
let manifestName = "";
function updateManifest(trip) {
  const name = `${trip.title} · ${trip.stamp}`;
  const signature = JSON.stringify([
    name,
    trip.startDate,
    trip.endDate,
    trip.destination,
  ]);
  if (signature === manifestName) return;
  manifestName = signature;
  manifestTemplate ??= fetch("./manifest.webmanifest").then((response) => {
    if (!response.ok) throw new Error("manifest unavailable");
    return response.json();
  });
  manifestTemplate
    .then((template) => {
      if (signature !== manifestName) return;
      if (
        name === template.name &&
        trip.title === template.short_name &&
        hasSampleRoute(trip)
      ) {
        $('link[rel="manifest"]').href = "./manifest.webmanifest";
        if (manifestObjectURL) URL.revokeObjectURL(manifestObjectURL);
        manifestObjectURL = undefined;
        return;
      }
      const manifest = {
        ...template,
        name,
        description: `${trip.stamp}：${trip.startDate}–${trip.endDate}，${trip.destination}旅行手帳。`,
        short_name: trip.title,
        id: new URL(template.id, document.baseURI).href,
        start_url: new URL(template.start_url, document.baseURI).href,
        scope: new URL(template.scope, document.baseURI).href,
        icons: template.icons.map((icon) => ({
          ...icon,
          src: new URL(icon.src, document.baseURI).href,
        })),
      };
      const previousURL = manifestObjectURL;
      manifestObjectURL = URL.createObjectURL(
        new Blob([JSON.stringify(manifest)], {
          type: "application/manifest+json",
        }),
      );
      $('link[rel="manifest"]').href = manifestObjectURL;
      if (previousURL) URL.revokeObjectURL(previousURL);
    })
    .catch(() => {
      // Direct file access may block fetch; the relative static manifest stays usable.
    });
}

// Use the trip time zone, independent of the device. Old backups retain Tokyo.
function renderCountdown() {
  const { startDate, endDate, destination } = state.trip;
  const now = Date.now();
  const offset = state.trip.timeZone === "Asia/Macau" ? 8 : 9;
  const today = new Date(now + offset * 3600000).toISOString().slice(0, 10);
  const calendarDays = (date) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;
  const start = Date.parse(`${startDate}T00:00:00+0${offset}:00`);
  $("#countdown-zone").textContent =
    state.trip.timeZone === "Asia/Macau"
      ? "以澳門時間計 · Asia/Macau（UTC+8）· 出發日 00:00 起"
      : "以日本時間計 · Asia/Tokyo（UTC+9）· 出發日 00:00 起";
  let status, detail;
  if (today < startDate) {
    const days = calendarDays(startDate) - calendarDays(today);
    const hoursLeft = Math.max(0, Math.floor((start - now) / 3600000));
    status = `仲有 <strong>${days}</strong> 日就出發`;
    detail = `${Math.floor(hoursLeft / 24)} 日 ${hoursLeft % 24} 小時 · 慢慢儲起期待`;
  } else if (today <= endDate) {
    const day = calendarDays(today) - calendarDays(startDate) + 1;
    status = `行程進行中 · 第 ${day} 天`;
    detail = `第 ${day} / ${tripDates().length} 天 · 把今日收進手帳 ♡`;
  } else {
    status = "旅程已結束 · 期待下一次";
    detail = "回憶留低，下次再一齊出發 ♡";
  }
  // Only the day/status is live. Minute refreshes do not repeatedly announce it.
  const statusNode = $("#countdown-status");
  if (statusNode.innerHTML !== status) statusNode.innerHTML = status;
  $("#countdown-detail").textContent = detail;
  $("#countdown-date").textContent =
    `出發 ${startDate.replaceAll("-", "/")} · 回程 ${endDate.replaceAll("-", "/")}`;
  $("#countdown-heading").textContent = `下一站・${destination}`;
}
let countdownTimer;
function stopCountdown() {
  clearInterval(countdownTimer);
  countdownTimer = undefined;
}
function startCountdown() {
  stopCountdown();
  renderCountdown();
  if (!document.hidden) countdownTimer = setInterval(renderCountdown, 60000);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopCountdown();
  else startCountdown();
});
window.addEventListener("pagehide", stopCountdown);
window.addEventListener("pageshow", startCountdown);

function renderHighlights() {
  // Derive stamps from actual activity titles, so replacement imports have no stale highlights.
  const highlights = [
    [/太宰府天滿宮/, "太宰府天滿宮"],
    [/櫛田神社/, "櫛田神社"],
    [/承天寺/, "承天寺"],
    [/中洲/, "中洲"],
    [/運河城/, "運河城"],
    [/熊本城/, "熊本城"],
    [/城彩苑/, "城彩苑"],
    [/Premium Outlets/, "鳥栖 Outlets"],
    [/めんたい重/, "元祖めんたい重"],
    [/水前寺/, "水前寺"],
    [/江津湖/, "江津湖"],
    [/熊本熊/, "熊本熊廣場"],
    [/うみたまご/, "うみたまご"],
    [/別府地獄/, "別府地獄"],
  ].filter(([pattern]) => state.items.some((item) => pattern.test(item.title)));
  $("#trip-highlights").hidden = state.tab !== "plan" || !highlights.length;
  $("#highlight-chips").innerHTML = highlights
    .map(([, label]) => `<li>${label}</li>`)
    .join("");
}

function render() {
  const trip = state.trip;
  document.title = `${trip.title} · ${trip.stamp}`;
  updateManifest(trip);
  const description = `${trip.stamp}，${trip.startDate.replaceAll("-", "/")}–${trip.endDate.replaceAll("-", "/")}。可編輯嘅行程、出發倒數、旅費同行李清單。`;
  $('meta[name="description"]').content = description;
  $("#cost-currency").textContent = currencyLabel();
  $("#rate-currency").textContent = `${currencyLabel()}1`;
  $("#rate-example").textContent =
    `${trip.currency === "MOP" ? "澳門幣大約跟港幣掛鉤。" : ""}例如 ${trip.exchangeRate}，即 ${currencyLabel()}1 ≈ HK$${trip.exchangeRate}。呢個係估算，可自行修改；費用總覽會即時重新計算。`;
  $("#brand-title").textContent = trip.title;
  $("#brand-eyebrow").textContent = trip.eyebrow;
  $("#stamp-label").textContent = trip.stamp;
  $("#stamp-dates").textContent =
    `${shortDate(trip.startDate).replace("/", ".")} — ${shortDate(trip.endDate).replace("/", ".")}`;
  const sampleRoute = hasSampleRoute(trip);
  $("#sample-trip-note").hidden = !sampleRoute;
  $("#trip-summary").textContent =
    `${sampleRoute ? "九州" : trip.destination} ${tripDates().length} 天${sampleRoute ? "示範" : ""}行程・所有內容都可以編輯`;
  for (const input of [$("#selected-date"), $("#editor-form").elements.date]) {
    input.min = trip.startDate;
    input.max = trip.endDate;
  }
  $$(".main-tabs button").forEach((button) => {
    if (button.dataset.tab === state.tab)
      button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  ["plan", "expenses", "packing"].forEach(
    (tab) => ($(`#${tab}-panel`).hidden = tab !== state.tab),
  );
  renderPlan();
  renderExpenses();
  renderPacking();
  renderCountdown();
  renderHighlights();
}
function renderPlan() {
  const dates = tripDates();
  $(".calendar-title p").textContent =
    `${Number(state.selectedDay.slice(0, 4))} 年 ${Number(state.selectedDay.slice(5, 7))} 月`;
  $("#week-strip").style.setProperty("--days", dates.length);
  const single = state.view === "day";
  $("#plan-panel").classList.toggle("single-day", single);
  $("#week-section").hidden = single || state.collapsed;
  $("#day-navigation").hidden = !(single || state.collapsed);
  $("#collapse-week").textContent = single || state.collapsed ? "↓" : "↑";
  $("#collapse-week").setAttribute(
    "aria-label",
    single ? "展開週行事曆" : state.collapsed ? "展開日期列" : "收起日期列",
  );
  $("#collapse-week").setAttribute(
    "aria-expanded",
    String(!single && !state.collapsed),
  );
  $$("[data-view]").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.view === state.view)),
  );
  $("#week-strip").innerHTML = tripDates()
    .map(
      (d) =>
        `<button type="button" class="day-button" data-date="${d}" aria-pressed="${d === state.selectedDay}" aria-label="${Number(d.slice(5, 7))}月${Number(d.slice(-2))}日 ${weekday(d)}"><span class="weekday">${weekday(d)}</span><span class="date-number">${Number(d.slice(-2))}</span></button>`,
    )
    .join("");
  const stripScroll = $(".week-scroll");
  stripScroll.scrollLeft = Math.max(
    0,
    dates.indexOf(state.selectedDay) *
      ($("#week-strip").scrollWidth / dates.length) -
      stripScroll.clientWidth / 2,
  );
  const day = tripDates().indexOf(state.selectedDay);
  $("#day-title").textContent =
    `第 ${day + 1} 天 · ${shortDate(state.selectedDay)}`;
  $("#day-subtitle").textContent = state.trip.themes[state.selectedDay];
  $("#day-illustration").style.filter =
    day === 3 ? "none" : `hue-rotate(${(day - 3) * 11}deg)`;
  $("#selected-date").value = state.selectedDay;
  $("#previous-day").disabled = day === 0;
  $("#next-day").disabled = day === tripDates().length - 1;
  const items = state.items
    .filter((i) => i.date === state.selectedDay)
    .sort(
      (a, b) => minutes(a.start) - minutes(b.start) || a.id.localeCompare(b.id),
    );
  $("#activity-list").innerHTML = items.length
    ? items.map((i) => activityMarkup(i)).join("")
    : '<div class="empty-state">這天還有好多可能 ✳<br>留一段新的旅行回憶吧。<br><button type="button" class="small-button" data-add-empty>＋ 新增行程</button></div>';
  $("#scroll-hint").hidden = single || !items.length;
  $("#global-lock").checked = state.globalLock;
  renderRail(items);
}
function breakdownMarkup(item) {
  if (!item.breakdown) return "";
  const b = item.breakdown;
  const steps = [
    { icon: WALK, value: b.walk1, name: "步行" },
    { icon: TRAIN, value: b.train, name: "乘車" },
    { icon: WALK, value: b.walk2, name: "步行" },
  ].filter((s) => s.value > 0);
  if (!steps.length) return "";
  return `<span class="transport-breakdown" aria-label="${steps.map((s) => `${s.name} ${s.value}`).join(" → ")} 分鐘">${steps.map((s, index) => `${index ? '<span class="arrow" aria-hidden="true">→</span>' : ""}<span class="transport-step" aria-hidden="true">${s.icon}<span>${s.value}</span></span>`).join("")}<small aria-hidden="true">分鐘</small></span>`;
}
function activityMarkup(item, preview = false) {
  const category = CATEGORIES[item.category];
  const duration = minutes(item.end) - minutes(item.start);
  const price =
    item.cost > 0
      ? ` · ${item.costLabel ? `${escapeHTML(item.costLabel)} ` : ""}${money(item.cost)}`
      : "";
  const element = preview ? "article" : "button";
  return `<${element} ${preview ? "" : 'type="button"'} class="activity-card" style="--category:${category.color}" ${preview ? "" : `data-item="${escapeHTML(item.id)}" aria-label="${escapeHTML(item.title)}，${item.start}至${item.end}，單擊預覽、雙擊編輯"`}>
    ${preview ? `<p class="activity-date">${Number(item.date.slice(5, 7))} 月 ${Number(item.date.slice(-2))} 日 · ${weekday(item.date)}${item.locked ? " · 已確認" : ""}</p>` : ""}
    <span class="category-tag">${category.name}</span>${item.locked ? `<span class="item-lock" title="已確認${state.globalLock ? "・時間鎖定中" : ""}" aria-label="已確認">${LOCK}</span>` : ""}
    <span class="activity-name">${escapeHTML(item.title)}</span><span class="activity-time">${item.start}–${item.end} · ${duration}分鐘${price}</span>
    ${item.routeFrom || item.routeTo ? `<span class="activity-route">${escapeHTML(item.routeFrom || "出發地")} → ${escapeHTML(item.routeTo || "目的地")}</span>` : ""}
    ${item.notes ? `<span class="activity-note">${escapeHTML(item.notes)}</span>` : ""}
    ${item.category === "transport" ? breakdownMarkup(item) : ""}
  </${element}>`;
}
function renderRail(items) {
  const start = Math.min(510, ...items.map((i) => minutes(i.start)));
  const end = Math.max(1120, ...items.map((i) => minutes(i.end)));
  const position = (t) => ((t - start) / (end - start)) * 100;
  const ticks = [start];
  for (let t = Math.ceil((start + 1) / 60) * 60; t < end; t += 60)
    ticks.push(t);
  ticks.push(end);
  const segments = items
    .map((i, index) => {
      const overlaps = items
        .slice(0, index)
        .some(
          (other) =>
            minutes(other.start) < minutes(i.end) &&
            minutes(other.end) > minutes(i.start),
        );
      return `<span class="rail-segment${overlaps ? " overlap" : ""}" style="top:${position(minutes(i.start))}%;height:${((minutes(i.end) - minutes(i.start)) / (end - start)) * 100}%;background:${CATEGORIES[i.category].color}" title="${escapeHTML(i.title)} ${i.start}–${i.end}"></span>`;
    })
    .join("");
  let minor = "";
  for (let t = Math.ceil(start / 30) * 30; t < end; t += 30) {
    if (!ticks.includes(t))
      minor += `<span class="rail-minor" style="top:${position(t)}%"></span>`;
  }
  $("#time-rail").innerHTML =
    minor +
    ticks
      .map(
        (t) =>
          `<div class="rail-tick" style="top:${position(t)}%"><span>${clockTime(t)}</span></div>`,
      )
      .join("") +
    segments +
    '<span class="rail-start"></span>';
}
function expenseEntries() {
  return [
    ...state.items
      .filter((i) => i.cost > 0)
      .map((i) => ({ ...i, source: "linked-expense" })),
    ...state.expenses.map((i) => ({ ...i, source: "expense" })),
  ].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.start || "").localeCompare(b.start || ""),
  );
}
function renderExpenses() {
  const entries = expenseEntries();
  const total = entries.reduce((sum, i) => sum + i.cost, 0);
  $("#grand-total").textContent = money(total);
  $("#hkd-total").textContent =
    `約 HK$${Math.round(total * state.trip.exchangeRate).toLocaleString("zh-TW")}`;
  $("#per-person-total").textContent =
    `兩人平分 · 每人約 ${money(total / 2)} / HK$${Math.round((total * state.trip.exchangeRate) / 2).toLocaleString("zh-TW")}`;
  $("#budget-label").textContent = state.items.every(
    (i) => i.costLabel === "兩人示範",
  )
    ? "兩人示範預算"
    : "兩人旅費總計";
  $("#exchange-note").textContent =
    `估算匯率 ${currencyLabel()}1 ≈ HK$${state.trip.exchangeRate} · 可在旅程設定修改`;
  const cats = { ...CATEGORIES, other: { name: "其他", color: "#d9c2d9" } };
  const sums = Object.entries(cats).map(([key, cat]) => ({
    key,
    ...cat,
    total: entries
      .filter((i) => i.category === key)
      .reduce((sum, i) => sum + i.cost, 0),
  }));
  $("#expense-chart").innerHTML = sums
    .filter((c) => c.total > 0)
    .map(
      (c) =>
        `<span style="width:${(c.total / total) * 100}%;background:${c.color}" title="${c.name} ${money(c.total)}"></span>`,
    )
    .join("");
  $("#expense-categories").innerHTML = sums
    .map(
      (c) =>
        `<div class="expense-category"><i class="dot" style="background:${c.color}"></i><span>${c.name}</span><strong>${money(c.total)}</strong></div>`,
    )
    .join("");
  $("#expense-list").innerHTML = entries.length
    ? entries
        .map(
          (i) =>
            `<button type="button" class="expense-item" data-expense="${escapeHTML(i.id)}" data-source="${i.source}" aria-label="編輯${escapeHTML(i.title)}的費用"><i class="dot" style="background:${cats[i.category].color}"></i><span class="expense-info"><strong>${escapeHTML(i.title)}</strong><small>${shortDate(i.date)} · ${cats[i.category].name} · ${i.source === "expense" ? "獨立支出" : "來自行程"}</small></span><span class="amount">${money(i.cost)}</span><span class="edit-arrow" aria-hidden="true">›</span></button>`,
        )
        .join("")
    : '<p class="empty-state">還沒有支出，記下旅途的第一筆吧。</p>';
}
function renderPacking() {
  const selectedGroup = $("#packing-group").value;
  $("#packing-group").innerHTML = state.groups
    .map((g) => `<option>${escapeHTML(g)}</option>`)
    .join("");
  if (state.groups.includes(selectedGroup))
    $("#packing-group").value = selectedGroup;
  const done = state.packing.filter((i) => i.checked).length;
  $("#packing-count").textContent = `${done} / ${state.packing.length} 已收拾`;
  $("#packing-message").textContent =
    state.packing.length && done === state.packing.length
      ? "準備完成！帶著好心情出發吧 ♡"
      : "一樣一樣來，出發就更安心。";
  $("#packing-progress").max = state.packing.length || 1;
  $("#packing-progress").value = done;
  const marks = ["❋", "▤", "ϟ", "✚", "✿"];
  $("#packing-groups").innerHTML = state.groups
    .map((group, index) => {
      const items = state.packing.filter((i) => i.group === group);
      return `<section class="packing-group"><h3><b aria-hidden="true">${marks[index % marks.length]}</b>${escapeHTML(group)}<span>${items.filter((i) => i.checked).length}/${items.length}</span></h3>${items.map((i) => `<div class="packing-row"><label class="packing-check"><input type="checkbox" data-packing="${escapeHTML(i.id)}" ${i.checked ? "checked" : ""}><span>${escapeHTML(i.title)}</span></label><button type="button" class="packing-edit" data-edit-packing="${escapeHTML(i.id)}" aria-label="編輯${escapeHTML(i.title)}">編輯</button><button type="button" class="packing-remove" data-remove-packing="${escapeHTML(i.id)}" aria-label="刪除${escapeHTML(i.title)}">×</button></div>`).join("") || '<p class="help-text">還沒有用品，可從上方新增。</p>'}</section>`;
    })
    .join("");
}

function selectDay(date) {
  if (!tripDates().includes(date)) return;
  clearTimeout(tapTimer);
  state.selectedDay = date;
  persist();
  renderPlan();
  $("#activity-list").scrollTop = 0;
}
function previewItem(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  previewId = id;
  $("#preview-content").innerHTML = activityMarkup(item, true);
  $("#preview-dialog").showModal();
}
function configureCategoryOptions(standalone) {
  $("#editor-form").elements.category.innerHTML =
    Object.entries(CATEGORIES)
      .map(
        ([key, c]) =>
          `<option value="${key}">${c.name}${key === "transport" ? "／航班" : ""}</option>`,
      )
      .join("") + (standalone ? '<option value="other">其他</option>' : "");
}
function openEditor(kind = "activity", id = null) {
  clearTimeout(tapTimer);
  const item = id
    ? (kind === "expense" ? state.expenses : state.items).find(
        (i) => i.id === id,
      )
    : null;
  if (id && !item) return;
  editor = { kind, id };
  const isActivity = kind === "activity";
  const form = $("#editor-form");
  form.reset();
  configureCategoryOptions(kind === "expense");
  $$(".itinerary-field").forEach((el) => (el.hidden = !isActivity));
  form.elements.start.required = isActivity;
  form.elements.end.required = isActivity;
  const defaults = {
    date: state.selectedDay,
    category: isActivity ? "sight" : "food",
    title: "",
    start: "09:00",
    end: "10:00",
    cost: 0,
    costLabel: "",
    notes: "",
    routeFrom: "",
    routeTo: "",
  };
  Object.entries({ ...defaults, ...item }).forEach(([key, value]) => {
    if (form.elements[key] && key !== "locked")
      form.elements[key].value = value ?? "";
  });
  form.elements.locked.checked = Boolean(item?.locked);
  ["walk1", "train", "walk2"].forEach(
    (key) => (form.elements[key].value = item?.breakdown?.[key] ?? ""),
  );
  const protectedItem = Boolean(
    item && kind !== "expense" && isProtected(item),
  );
  ["date", "start", "end"].forEach(
    (key) => (form.elements[key].disabled = protectedItem),
  );
  $("#editor-lock-note").hidden = !protectedItem;
  $("#delete-item").hidden = !id;
  $("#delete-item").disabled = protectedItem && isActivity;
  $("#delete-item").textContent =
    kind === "linked-expense" ? "移除費用" : "刪除";
  $("#editor-title").textContent = isActivity
    ? id
      ? "編輯這段旅程"
      : "新增一段旅程"
    : id
      ? "編輯旅行費用"
      : "記下一筆花費";
  $("#form-error").textContent = "";
  updateTransportFields();
  $("#editor-dialog").showModal();
}
function updateTransportFields() {
  $(".transport-fields").hidden = !(
    editor?.kind === "activity" &&
    $("#editor-form").elements.category.value === "transport"
  );
}
async function confirmAction(title, message, accept = "確認") {
  $("#confirm-title").textContent = title;
  $("#confirm-message").textContent = message;
  $("#confirm-accept").textContent = accept;
  const dialog = $("#confirm-dialog");
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((resolve) =>
    dialog.addEventListener(
      "close",
      () => resolve(dialog.returnValue === "yes"),
      { once: true },
    ),
  );
}
function saveEditor(event) {
  event.preventDefault();
  if (!editor) return;
  const form = event.currentTarget;
  const value = (name) => form.elements[name].value.trim();
  const isActivity = editor.kind === "activity";
  const collection = editor.kind === "expense" ? state.expenses : state.items;
  const existing = collection.find((i) => i.id === editor.id);
  const cost = Number(value("cost"));
  const error = (message) => {
    $("#form-error").textContent = message;
  };
  if (!value("title")) return error("幫這段回憶取個名字吧。");
  if (!tripDates().includes(value("date")))
    return error(
      `請選擇 ${state.trip.startDate} 至 ${state.trip.endDate} 的旅行日期。`,
    );
  if (
    !Number.isFinite(cost) ||
    cost < 0 ||
    !Number.isInteger(cost) ||
    cost > 999999999
  )
    return error("請輸入有效的日圓金額（0 至 999,999,999）。");
  if (
    isActivity &&
    (!value("start") ||
      !value("end") ||
      minutes(value("end")) <= minutes(value("start")))
  )
    return error("結束時間需晚於開始時間。跨日行程請分成兩天記錄。");
  if (
    existing &&
    editor.kind !== "expense" &&
    isProtected(existing) &&
    (value("date") !== existing.date ||
      (isActivity &&
        (value("start") !== existing.start || value("end") !== existing.end)))
  )
    return error("此行程的時間已鎖定，請先解除確認或關閉全域時間鎖定。");
  const item = {
    ...existing,
    id: existing?.id || newId(),
    date: value("date"),
    category: value("category"),
    title: value("title"),
    cost,
    notes: value("notes"),
  };
  if (isActivity) {
    Object.assign(item, {
      start: value("start"),
      end: value("end"),
      costLabel: value("costLabel"),
      routeFrom: value("routeFrom"),
      routeTo: value("routeTo"),
      locked: form.elements.locked.checked,
    });
    if (
      item.category === "transport" &&
      ["walk1", "train", "walk2"].some((key) => value(key) !== "")
    )
      item.breakdown = Object.fromEntries(
        ["walk1", "train", "walk2"].map((key) => [
          key,
          Number(value(key)) || 0,
        ]),
      );
    else delete item.breakdown;
  }
  if (existing) collection[collection.indexOf(existing)] = item;
  else collection.push(item);
  if (isActivity) state.selectedDay = item.date;
  $("#editor-dialog").close();
  editor = null;
  changed("已收進旅行手帳 ♡");
}
async function deleteEditorItem() {
  if (!editor?.id) return;
  const current = { ...editor };
  const collection = current.kind === "expense" ? state.expenses : state.items;
  const item = collection.find((i) => i.id === current.id);
  if (!item) return;
  if (current.kind === "activity" && isProtected(item)) {
    toast("此行程已確認，請先解除時間鎖定。");
    return;
  }
  const linked = current.kind === "linked-expense";
  if (
    !(await confirmAction(
      linked ? "移除這筆費用？" : "刪除這筆記錄？",
      `「${item.title}」${linked ? "的金額將歸零，行程內容會保留。" : "刪除後無法復原。"}`,
      linked ? "移除費用" : "確認刪除",
    ))
  )
    return;
  if (linked) item.cost = 0;
  else collection.splice(collection.indexOf(item), 1);
  $("#editor-dialog").close();
  editor = null;
  changed(linked ? "費用已移除，行程仍在。" : "已刪除這筆記錄");
}

let settingsDraft = null;
function settingsError(message) {
  $("#settings-error").textContent = message;
  if (message) $("#settings-error").scrollIntoView({ block: "nearest" });
}
function openSettings() {
  clearTimeout(tapTimer);
  settingsDraft = JSON.parse(JSON.stringify(state));
  const form = $("#settings-form");
  form.reset();
  const trip = settingsDraft.trip;
  for (const key of [
    "destination",
    "eyebrow",
    "stamp",
    "startDate",
    "endDate",
    "exchangeRate",
  ])
    form.elements[key].value = trip[key];
  form.elements.tripTitle.value = trip.title;
  settingsError("");
  $("#backup-error").textContent = "";
  $("#backup-status").textContent = "";
  $("#settings-themes").replaceChildren();
  renderSettingsDates();
  renderSettingsGroups();
  $("#settings-dialog").showModal();
  $("#settings-dialog").scrollTop = 0;
}
function rememberThemes() {
  $$("[data-theme-date]").forEach((input) => {
    settingsDraft.trip.themes[input.dataset.themeDate] = input.value;
  });
}
function renderSettingsDates() {
  const form = $("#settings-form");
  rememberThemes();
  try {
    const dates = dateRange(
      form.elements.startDate.value,
      form.elements.endDate.value,
    );
    $("#settings-day-count").textContent = `共 ${dates.length} 日`;
    $("#settings-themes").innerHTML = dates
      .map((date, index) => {
        const theme = settingsDraft.trip.themes[date] ?? `第 ${index + 1} 天`;
        return `<label>第 ${index + 1} 天 · ${shortDate(date)}<input data-theme-date="${date}" value="${escapeHTML(theme)}" maxlength="100" required /></label>`;
      })
      .join("");
  } catch (error) {
    $("#settings-day-count").textContent = error.message;
  }
}
function syncSettingsGroups() {
  const inputs = $$("[data-group-name]");
  const names = inputs.map((input) => input.value.trim());
  if (
    names.some((g) => !g || g.length > 60) ||
    new Set(names).size !== names.length
  ) {
    settingsError("分類名稱請填 1–60 個字，每個分類要有唔同名稱。");
    return false;
  }
  const mapping = new Map(settingsDraft.groups.map((g, i) => [g, names[i]]));
  settingsDraft.packing.forEach((item) => {
    item.group = mapping.get(item.group);
  });
  settingsDraft.groups = names;
  return true;
}
function renderSettingsGroups() {
  $("#settings-groups").innerHTML = settingsDraft.groups
    .map((group, index, groups) => {
      const count = settingsDraft.packing.filter(
        (i) => i.group === group,
      ).length;
      return `<div class="settings-group-row">
      <label>分類 ${index + 1} · ${count} 件用品<input data-group-name="${index}" value="${escapeHTML(group)}" maxlength="60" required /></label>
      <label>刪除時，用品搬去<select data-group-target="${index}" ${groups.length === 1 ? "disabled" : ""}>${groups.map((g, i) => (i === index ? "" : `<option value="${i}">${escapeHTML(g)}</option>`)).join("")}</select></label>
      <button type="button" class="delete-button" data-delete-group="${index}" ${groups.length === 1 ? "disabled" : ""}>刪除此分類</button>
    </div>`;
    })
    .join("");
}
async function saveSettings(event) {
  event.preventDefault();
  settingsError("");
  const form = event.currentTarget;
  const value = (key) => form.elements[key].value.trim();
  rememberThemes();
  try {
    if (
      !["tripTitle", "destination", "eyebrow", "stamp"].every(
        (k) => value(k) && value(k).length <= 100,
      )
    )
      throw new Error(
        "手帳標題、目的地、小標同印章文案都要填寫，最多 100 個字。",
      );
    const dates = dateRange(value("startDate"), value("endDate"));
    const rate = Number(value("exchangeRate"));
    if (
      !value("exchangeRate") ||
      !Number.isFinite(rate) ||
      rate <= 0 ||
      rate > 1000
    )
      throw new Error("匯率請填大過 0、不超過 1000 的數字，例如 0.97。");
    const themes = Object.fromEntries(
      dates.map((d, i) => [
        d,
        (settingsDraft.trip.themes[d] ?? `第 ${i + 1} 天`).trim(),
      ]),
    );
    if (Object.values(themes).some((t) => !t || t.length > 100))
      throw new Error("每日標題請填 1–100 個字。");
    if (!syncSettingsGroups()) return;
    const removedItems = state.items.filter((i) => !dates.includes(i.date));
    const removedExpenses = state.expenses.filter(
      (i) => !dates.includes(i.date),
    );
    if (removedItems.length || removedExpenses.length) {
      const removedDates = [
        ...new Set([...removedItems, ...removedExpenses].map((i) => i.date)),
      ].sort();
      const accepted = await confirmAction(
        "呢幾日嘅資料要一併刪除？",
        `新日期範圍：${value("startDate")} 至 ${value("endDate")}。\n移出範圍：${removedDates.join("、")}\n會刪除 ${removedItems.length} 筆行程（包括其費用）及 ${removedExpenses.length} 筆獨立支出，已確認或鎖定嘅行程亦包括在內。刪除後無法復原，建議先匯出備份。\n撳「取消」可保留現有資料，設定唔會套用。`,
        "一併刪除並儲存",
      );
      if (!accepted) return;
    }
    const next = normalizeState({
      ...state,
      trip: {
        ...state.trip,
        title: value("tripTitle"),
        destination: value("destination"),
        eyebrow: value("eyebrow"),
        stamp: value("stamp"),
        startDate: dates[0],
        endDate: dates.at(-1),
        exchangeRate: rate,
        themes,
      },
      groups: settingsDraft.groups,
      packing: settingsDraft.packing,
      items: state.items.filter((i) => dates.includes(i.date)),
      expenses: state.expenses.filter((i) => dates.includes(i.date)),
    });
    state = next;
    $("#settings-dialog").close();
    changed("旅程設定已儲存 ♡");
  } catch (error) {
    settingsError(error.message);
  }
}
function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `旅行手帳備份-${state.trip.startDate}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  $("#backup-status").textContent = "備份已準備好，請保留下載嘅 JSON 檔案。";
}
async function importBackup(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  $("#backup-error").textContent = "";
  try {
    if (file.size > 10 * 1024 * 1024)
      throw new Error("備份檔案太大，請選擇 10 MB 以內的手帳 JSON。");
    const next = normalizeState(JSON.parse(await file.text()));
    if (
      !(await confirmAction(
        "用備份取代目前手帳？",
        `備份：${next.trip.title}・${next.trip.destination}\n${next.trip.startDate} 至 ${next.trip.endDate}\n${next.items.length} 筆行程、${next.expenses.length} 筆獨立支出、${next.packing.length} 件用品。\n目前全部資料及未儲存設定都會被取代，無法復原。建議先匯出目前手帳。`,
        "取代並匯入",
      ))
    )
      return;
    clearTimeout(tapTimer);
    state = next;
    $("#settings-dialog").close();
    changed("備份已匯入，旅程帶過嚟了 ♡");
  } catch (error) {
    $("#backup-error").textContent =
      error instanceof SyntaxError
        ? "呢份檔案唔係有效的 JSON，請選擇手帳匯出的備份。原有資料已保留。"
        : `${error.message} 原有資料已保留。`;
    $("#backup-error").scrollIntoView({ block: "nearest" });
  }
}
$("#open-settings").addEventListener("click", openSettings);
$("#settings-form").addEventListener("submit", saveSettings);
for (const key of ["startDate", "endDate"])
  $("#settings-form").elements[key].addEventListener(
    "change",
    renderSettingsDates,
  );
$("#settings-groups").addEventListener("input", (event) => {
  if (!event.target.matches("[data-group-name]")) return;
  const index = event.target.dataset.groupName;
  $$("[data-group-target] option")
    .filter((option) => option.value === index)
    .forEach((option) => {
      option.textContent = event.target.value;
    });
});
$("#add-group").addEventListener("click", () => {
  if (!syncSettingsGroups()) return;
  const name = $("#new-group-name").value.trim();
  if (!name || name.length > 60 || settingsDraft.groups.includes(name))
    return settingsError("請填寫一個唔重複的新分類名稱（1–60 個字）。");
  if (settingsDraft.groups.length >= 30)
    return settingsError("最多可有 30 個用品分類。");
  settingsDraft.groups.push(name);
  $("#new-group-name").value = "";
  settingsError("");
  renderSettingsGroups();
});
$("#settings-groups").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-delete-group]");
  if (!button || !syncSettingsGroups()) return;
  const index = Number(button.dataset.deleteGroup);
  const group = settingsDraft.groups[index];
  const target =
    settingsDraft.groups[Number($(`[data-group-target="${index}"]`).value)];
  if (!target || target === group || settingsDraft.groups.length <= 1) return;
  const count = settingsDraft.packing.filter((i) => i.group === group).length;
  if (
    !(await confirmAction(
      "刪除呢個分類？",
      `刪除「${group}」，${count} 件用品會全部搬去「${target}」，勾選狀態亦會保留。撳「儲存設定」後先會套用。`,
      "搬移用品並刪除分類",
    ))
  )
    return;
  settingsDraft.packing.forEach((i) => {
    if (i.group === group) i.group = target;
  });
  settingsDraft.groups.splice(index, 1);
  settingsError("");
  renderSettingsGroups();
});
$("#export-backup").addEventListener("click", exportBackup);
$("#import-backup").addEventListener("click", () => $("#backup-file").click());
$("#backup-file").addEventListener("change", importBackup);

// Event delegation keeps dynamically added cards and checklist rows interactive.
$(".main-tabs").addEventListener("click", (event) => {
  const b = event.target.closest("[data-tab]");
  if (!b) return;
  clearTimeout(tapTimer);
  state.tab = b.dataset.tab;
  persist();
  render();
});
$$("[data-view]").forEach((b) =>
  b.addEventListener("click", () => {
    state.view = b.dataset.view;
    if (state.view === "week") state.collapsed = false;
    persist();
    renderPlan();
  }),
);
$("#collapse-week").addEventListener("click", () => {
  if (state.view === "day") {
    state.view = "week";
    state.collapsed = false;
  } else state.collapsed = !state.collapsed;
  persist();
  renderPlan();
});
$("#week-strip").addEventListener("click", (e) => {
  const b = e.target.closest("[data-date]");
  if (b) selectDay(b.dataset.date);
});
$("#selected-date").addEventListener("change", (e) =>
  selectDay(e.target.value),
);
$("#previous-day").addEventListener("click", () =>
  selectDay(tripDates()[tripDates().indexOf(state.selectedDay) - 1]),
);
$("#next-day").addEventListener("click", () =>
  selectDay(tripDates()[tripDates().indexOf(state.selectedDay) + 1]),
);
$("#add-activity").addEventListener("click", () => openEditor());
$("#activity-list").addEventListener("click", (e) => {
  if (e.target.closest("[data-add-empty]")) {
    openEditor();
    return;
  }
  const b = e.target.closest("[data-item]");
  if (!b) return;
  const id = b.dataset.item;
  const now = Date.now();
  if (e.detail === 0) {
    previewItem(id);
    return;
  }
  if (lastTap.id === id && now - lastTap.time < 340) {
    clearTimeout(tapTimer);
    lastTap = { id: null, time: 0 };
    openEditor("activity", id);
  } else {
    clearTimeout(tapTimer);
    lastTap = { id, time: now };
    tapTimer = setTimeout(() => {
      lastTap = { id: null, time: 0 };
      previewItem(id);
    }, 340);
  }
});
$("#activity-list").addEventListener("dblclick", (e) => e.preventDefault());
$("#activity-list").addEventListener(
  "scroll",
  () => {
    clearTimeout(tapTimer);
    lastTap = { id: null, time: 0 };
  },
  { passive: true },
);
$("#global-lock").addEventListener("change", (e) => {
  state.globalLock = e.target.checked;
  changed(
    state.globalLock ? "已保護確認行程的日期與時間" : "已解除全域時間鎖定",
  );
});
$$("[data-close]").forEach((b) =>
  b.addEventListener("click", () =>
    document.getElementById(b.dataset.close).close(),
  ),
);
$$("dialog").forEach((dialog) =>
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }),
);
$("#preview-edit").addEventListener("click", () => {
  $("#preview-dialog").close();
  openEditor("activity", previewId);
});
$("#editor-form").addEventListener("submit", saveEditor);
$("#editor-form").elements.category.addEventListener(
  "change",
  updateTransportFields,
);
$("#delete-item").addEventListener("click", deleteEditorItem);
$("#confirm-cancel").addEventListener("click", () =>
  $("#confirm-dialog").close("no"),
);
$("#confirm-accept").addEventListener("click", () =>
  $("#confirm-dialog").close("yes"),
);
$("#add-expense").addEventListener("click", () => openEditor("expense"));
$("#expense-list").addEventListener("click", (e) => {
  const b = e.target.closest("[data-expense]");
  if (b) openEditor(b.dataset.source, b.dataset.expense);
});
$("#packing-add-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const title = $("#packing-new").value.trim();
  if (!title) return;
  state.packing.push({
    id: newId(),
    title,
    group: $("#packing-group").value,
    checked: false,
  });
  $("#packing-new").value = "";
  changed("又準備好一點了！");
  $("#packing-new").focus();
});
$("#packing-groups").addEventListener("change", (e) => {
  const id = e.target.dataset.packing;
  if (!id) return;
  const item = state.packing.find((i) => i.id === id);
  if (item) {
    item.checked = e.target.checked;
    persist();
    renderPacking();
    $(`[data-packing="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  }
});
let packingEditorId = null;
$("#packing-groups").addEventListener("click", (event) => {
  const button = event.target.closest("[data-edit-packing]");
  const item = state.packing.find((i) => i.id === button?.dataset.editPacking);
  if (!item) return;
  packingEditorId = item.id;
  const form = $("#packing-editor-form");
  form.elements.title.value = item.title;
  form.elements.group.innerHTML = state.groups
    .map((g) => `<option>${escapeHTML(g)}</option>`)
    .join("");
  form.elements.group.value = item.group;
  $("#packing-editor-error").textContent = "";
  $("#packing-editor-dialog").showModal();
});
$("#packing-editor-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const title = form.elements.title.value.trim();
  const item = state.packing.find((i) => i.id === packingEditorId);
  if (
    !title ||
    title.length > 60 ||
    !state.groups.includes(form.elements.group.value)
  ) {
    $("#packing-editor-error").textContent =
      "請填寫用品名稱（1–60 個字），並選擇分類。";
    return;
  }
  if (!item) return;
  item.title = title;
  item.group = form.elements.group.value;
  $("#packing-editor-dialog").close();
  changed("用品已儲存");
});
$("#packing-groups").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-remove-packing]");
  if (!b) return;
  const item = state.packing.find((i) => i.id === b.dataset.removePacking);
  if (!item) return;
  if (
    await confirmAction(
      "不需要帶這個了？",
      `從清單移除「${item.title}」。`,
      "移除用品",
    )
  ) {
    state.packing = state.packing.filter((i) => i.id !== item.id);
    changed("已從行李清單移除");
  }
});
async function resetData() {
  if (
    await confirmAction(
      "重新翻開示範手帳？",
      `目前全部行程、費用、行李及旅程設定都會被「${DEFAULT_STAMP}」示範資料取代，無法復原。建議先匯出備份。`,
      "還原示範資料",
    )
  ) {
    clearTimeout(tapTimer);
    state = seedState();
    $("#settings-dialog").close();
    changed(`「${DEFAULT_STAMP}」示範行程已還原`);
  }
}
$("#reset-data").addEventListener("click", resetData);
$("#settings-reset").addEventListener("click", resetData);
// Keep another open tab in sync without overwriting its unsaved editor.
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY && !$("dialog[open]")) {
    state = loadState();
    render();
  }
});
$("#station-scene").innerHTML = STATION;
$("#day-illustration").innerHTML = SCENERY;
render();
startCountdown();
if (needsMigration) persist();
if (loadWarning) toast(loadWarning);
else if (sampleRouteUpgraded)
  toast(
    "已更新至 12 月 15 日行程。行李清單同個人設定已保留。",
  );
