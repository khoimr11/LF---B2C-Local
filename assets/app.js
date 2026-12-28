/* Living Furniture · Shopee Performance dashboard */
(() => {
'use strict';

/* ================= helpers ================= */
const TZ = 7 * 3600, DAY = 86400;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const nf = new Intl.NumberFormat('vi-VN');
const full = v => nf.format(Math.round(v || 0));
const money = v => full(v) + ' ₫';
const short = v => {
  const a = Math.abs(v || 0);
  if (a >= 1e9) return (v / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ';
  if (a >= 1e6) return (v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: a >= 1e8 ? 0 : 2 }) + ' tr';
  if (a >= 1e3) return (v / 1e3).toLocaleString('vi-VN', { maximumFractionDigits: a >= 1e4 ? (a % 1e3 >= 50 && a < 1e5 ? 1 : 0) : 1 }) + 'k';
  return full(v);
};
const pct = (v, d = 1) => (isFinite(v) ? (v * 100).toLocaleString('vi-VN', { maximumFractionDigits: d }) + '%' : '–');
const star1 = v => (isFinite(v) ? v.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '–');
const num2 = v => (isFinite(v) ? v.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : '–');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dayKey = t => Math.floor((t + TZ) / DAY);
const keyToDate = k => new Date(k * DAY * 1000);
const keyToISO = k => keyToDate(k).toISOString().slice(0, 10);
const isoToKey = s => Math.floor(Date.parse(s + 'T00:00:00Z') / 1000 / DAY);
const p2 = n => String(n).padStart(2, '0');
const dmy = k => { const d = keyToDate(k); return p2(d.getUTCDate()) + '/' + p2(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear(); };
const dm = k => { const d = keyToDate(k); return p2(d.getUTCDate()) + '/' + p2(d.getUTCMonth() + 1); };
const tsLabel = t => { const d = new Date((t + TZ) * 1000); return p2(d.getUTCDate()) + '/' + p2(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear() + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); };
const monthKey = k => { const d = keyToDate(k); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
const monthLabel = mk => 'T' + ((mk % 12) + 1) + '/' + Math.floor(mk / 12);
const monthStart = mk => Date.UTC(Math.floor(mk / 12), mk % 12, 1) / 1000 / DAY;
const monthEnd = mk => monthStart(mk + 1) - 1;
const todayKey = () => dayKey(Date.now() / 1000);
const sum = (arr, f) => arr.reduce((s, x) => s + (f(x) || 0), 0);
const store = {
  get(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
  set(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {} }
};
const ICON = {
  sales: '<svg viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  fee: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/></svg>',
  health: '<svg viewBox="0 0 24 24"><path d="M3 12h4l2-5 4 10 2-5h6"/></svg>',
  promo: '<svg viewBox="0 0 24 24"><path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
  ads: '<svg viewBox="0 0 24 24"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>'
};

/* ================= reference data ================= */
const REGIONS = {
  'Miền Bắc': ['hà nội', 'hải phòng', 'quảng ninh', 'bắc ninh', 'hưng yên', 'ninh bình', 'thái nguyên', 'phú thọ', 'lào cai', 'tuyên quang', 'cao bằng', 'lạng sơn', 'điện biên', 'lai châu', 'sơn la', 'hải dương', 'thái bình', 'nam định', 'hà nam', 'vĩnh phúc', 'bắc giang', 'hòa bình', 'hoà bình', 'yên bái', 'hà giang', 'bắc kạn'],
  'Miền Trung': ['thanh hóa', 'thanh hoá', 'nghệ an', 'hà tĩnh', 'quảng trị', 'huế', 'đà nẵng', 'quảng ngãi', 'gia lai', 'đắk lắk', 'đắc lắc', 'khánh hòa', 'khánh hoà', 'lâm đồng', 'quảng bình', 'quảng nam', 'bình định', 'kon tum', 'phú yên', 'ninh thuận', 'bình thuận', 'đắk nông'],
  'Miền Nam': ['hồ chí minh', 'đồng nai', 'tây ninh', 'đồng tháp', 'an giang', 'vĩnh long', 'cần thơ', 'cà mau', 'bình dương', 'bà rịa', 'vũng tàu', 'bình phước', 'long an', 'tiền giang', 'bến tre', 'trà vinh', 'sóc trăng', 'hậu giang', 'kiên giang', 'bạc liêu']
};
const regionOf = p => { const s = (p || '').toLowerCase(); for (const r in REGIONS) if (REGIONS[r].some(k => s.includes(k))) return r; return 'Khác'; };
const REGION_COLORS = { 'Miền Bắc': 'var(--c-blue)', 'Miền Trung': 'var(--c-ads)', 'Miền Nam': 'var(--c-brand)', 'Khác': 'var(--label-3)' };
const CARRIER_NAMES = { GHN: 'Giao Hàng Nhanh', SPX: 'SPX Express', VNP: 'VNPost', GHTK: 'Giao Hàng Tiết Kiệm', 'J&T': 'J&T Express', NJV: 'Ninja Van', BEST: 'BEST Express' };
const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WARD_PREFIX = /^(Phường|Xã|Thị trấn|Đặc khu|Quận|Huyện|Thị xã)\s/;

/* ================= crypto ================= */
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64e = u => btoa(String.fromCharCode(...u));
async function deriveRaw(email, pass, salt, iter) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(email.trim().toLowerCase() + '\n' + pass), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, 256));
}
async function decryptWith(raw, file) {
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(file.iv) }, key, b64d(file.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
const SHOPS = {
  lf: { file: 'data/data.enc.json', name: 'Living Furniture', sub: 'Shopee · living_furniture', logo: 'assets/logo.png', slug: 'living-furniture' },
  nikon: { file: 'data/nikon.enc.json', name: 'Nikon Việt Nam', sub: 'Shopee · TikTok Shop · Nikon', logo: 'assets/nikon.png', slug: 'nikon' }
};
let VIDEOS = [], VIDAT = null, LIVES = [], VDAY = [], LDAY = [], VLM = {};
let SHOP = 'lf', KEYS = {}, BOUND = false;
async function fetchEnc(shop = 'lf') {
  const r = await fetch(SHOPS[shop].file + '?ts=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('Không tải được dữ liệu (' + r.status + ')');
  return r.json();
}

/* ================= state & data model ================= */
let ORDERS = [], ADS = [], PRODUCTS = [], LIST = {}, LEDGER = [], ADSPLIT = {}, REVIEWS = [], META = {}, PROMO = { fs: [], disc: [], vch: [], kpi: [] };
let WALLET = { paidIn: 0, freeIn: 0, paidUsed: 0, freeUsed: 0, freeBal: 0, paidBal: 0, hasLedger: false };
const S = { from: 0, to: 0, preset: '30', cmp: 'prev', sku: '', region: '', carrier: '', hour: null, prov: '', pf: '',
  grain: null, monthlyMetric: 'nmv', q: '', status: '', sort: 't', dir: -1, page: 0 };

// các nhãn viết riêng cho Living Furniture (Ads "LF nạp", đơn vị "kệ") đổi sang chữ chung khi xem shop khác
function relabel() {
  const w = document.createTreeWalker($('#app'), NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const t = n.nodeValue; if (/LF nạp|kệ/.test(t)) n.nodeValue = t.replace(/LF nạp/g, 'shop nạp').replace(/(^|[^\p{L}\p{N}])kệ(?=$|[^\p{L}\p{N}])/gu, '$1sp').replace(/(^|[^\p{L}\p{N}])Kệ(?=$|[^\p{L}\p{N}])/gu, '$1Sản phẩm'); }
}
/* ================= SKU chuẩn (shop nhiều sản phẩm, vd Nikon) =================
   Mỗi dòng đơn: [sku, sl, giá, item_id, model_id, cờ]. SKU hiệu lực lấy theo phân loại hiện tại trong catalog
   (item_id/model_id) để sửa các dòng chỉ mang SKU cha; tách hậu tố _COMBOX2 (bộ 2 cái), SKU ghép bằng "-" (bộ nhiều
   sản phẩm), hậu tố màu (-Green); quà tặng (giá 0 / GIFT...) để riêng. */
let CATALOG = [], MIDX = {}, LIDX = {}, MASTER = {}, MAPSTAT = { lines: 0, mapped: 0, bySku: 0, fromModel: 0, unknown: {} };
const CODE_RE = /^[A-Z]{2,5}\d{2,}[A-Z0-9]*$/;
const GROUPS = [[/máy ảnh|camera(?!.*(phụ kiện|ống kính))/i, 'Máy ảnh'], [/^(nắp|loa che|kính lọc|ngàm)/i, 'Phụ kiện ống kính'], [/ống kính$|^ống kính/i, 'Ống kính'], [/ống nhòm|kính thiên văn|rangefinder|đo khoảng cách/i, 'Ống nhòm & quang học'], [/kính lọc|loa che|nắp ống kính|ngàm/i, 'Phụ kiện ống kính'], [/.*/, 'Phụ kiện & khác']];
// nắp, loa che, kính lọc, ngàm chuyển… bị xếp chung danh mục "Ống kính" trên Shopee → tách ra phụ kiện
const LENS_ACC_RE = /nắp|lens hood|loa che|\bhood\b|\bcap\b|kính lọc|filter|ngàm chuyển|adapter|\b(BF|LF|LC|HB|HN|FTZ)-?[A-Z0-9]/i;
const groupOf = cat => cat ? GROUPS.find(g => g[0].test(cat.split(' > ').slice(-1)[0]) || (g[1] === 'Máy ảnh' && /Máy ảnh >/.test(cat)))[1] : 'Phụ kiện & khác';
const LINE_RE = /\b(Z\s?\d{1,2}\s?II|Z\s?\d{1,2}|Zfc|Zf|Z\s?f|D\d{3,4}|COOLPIX\s?[A-Z]?\d+|Prostaff\s?P?\d+[a-z]?|PROSTAFF\s?\w+|Monarch\s?(?:HG|M\d|\d+)?|MONARCH\s?\w+|Aculon\s?\w+|ACULON\s?\w+|Travelite|Sportstar|Coolshot\s?\w+|Action\s?EX|Z\s?DX|NIKKOR\s?Z)/i;
function cleanTitle(t) { return String(t || '').replace(/^(Máy ảnh( kỹ thuật số| không gương lật)?|Ống kính|Ống nhòm( 2 mắt)?( cao cấp)?|Kính lọc( Filter)?|Ống Nhòm|Ống Nhóm)\s+/i, '').replace(/\s*(chính hãng|chuyên dụng).*$/i, '').split(/\s[-|–]\s/)[0].trim().slice(0, 52); }
function normalizeSkus(d) {
  CATALOG = d.catalog || []; MIDX = {}; LIDX = {}; MASTER = {}; MAPSTAT = { lines: 0, mapped: 0, bySku: 0, fromModel: 0, unknown: {} };
  CATALOG.forEach(l => { const [iid, name, psku, st, sold, cat, models] = l; LIDX[iid] = { iid, name, psku, st, sold, cat, models, group: groupOf(cat), n: models.length };
    models.forEach(m => { MIDX[m[0]] = { iid, mid: m[0], mname: m[1], sku: m[2] || (models.length === 1 ? psku : ''), price: m[3], promo: m[4], stock: m[5], sold: m[6] }; }); });
  (d.products || []).forEach(p => { if (!MIDX[p[1]]) MIDX[p[1]] = { iid: p[0], mid: p[1], mname: p[3], sku: p[4], price: p[5], promo: p[6], stock: p[7], sold: 0, name: p[2] }; });
  if (!CATALOG.length) return;
  const parse = raw => { let s = String(raw || '').trim(), mult = 1; const cm = s.match(/_COMBOX(\d+)$/i); if (cm) { mult = +cm[1]; s = s.slice(0, cm.index); }
    const tok = s.split('-'), codes = tok.filter(x => CODE_RE.test(x)), attrs = tok.filter(x => x && !CODE_RE.test(x)); return { base: codes.length > 1 ? codes.join('-') : (codes[0] || s), codes: codes.length ? codes : [s], attrs, mult }; };
  const info = (code, mid, iid) => { const m = MIDX[mid] || {}, l = LIDX[m.iid || iid] || {};
    if (!MASTER[code]) MASTER[code] = { code, names: {}, group: l.group || groupOf(l.cat), cat: l.cat || '', line: '', listings: new Set(), mids: new Set() };
    const M = MASTER[code]; const nm = (cleanTitle(l.name || m.name) + (l.n > 1 && m.mname ? ' · ' + m.mname : '')).trim(); if (nm) M.names[nm] = (M.names[nm] || 0) + 1;
    if (l.iid) M.listings.add(l.iid); if (mid) M.mids.add(mid); if (!M.line && l.group && l.group !== 'Phụ kiện & khác' && l.group !== 'Phụ kiện ống kính') { const lm = ((l.name || m.name || '') + ' ' + (m.mname || '')).match(LINE_RE); if (lm) M.line = lm[1].replace(/\s+/g, ' ').replace(/^z\s?/i, 'Z').replace(/ ?II$/i, ' II'); }
    if (l.group && M.group === 'Phụ kiện & khác') M.group = l.group; return M; };
  // gán SKU chuẩn cho mọi phân loại đang có trong catalog (để bảng SKU có cả mã chưa bán)
  Object.values(MIDX).forEach(m => { if (m.sku) info(parse(m.sku).base, m.mid, m.iid); });
  ORDERS.forEach(o => {
    const raw = o._items || []; if (!raw.length) { o.skus = o.sku ? [o.sku] : []; return; }
    o.lines = raw.map(([sku, q, p, iid, mid, fl]) => { const cm = (MIDX[mid] || {}).sku, eff = cm || sku, P = parse(eff), gift = !p || /^GIFT/i.test(eff);
      MAPSTAT.lines++; if (cm || MIDX[mid]) MAPSTAT.mapped++; else if (P.codes.every(c => CODE_RE.test(c)) || gift) MAPSTAT.bySku++; else MAPSTAT.unknown[eff] = (MAPSTAT.unknown[eff] || 0) + q; if (cm && cm !== sku) MAPSTAT.fromModel++;
      const M = info(P.base, mid, iid); return { raw: sku, eff, master: P.base, comps: P.codes, attrs: P.attrs, units: q * P.mult, q, p, v: q * p, iid, mid, gift, bundle: P.codes.length > 1 || P.mult > 1, flag: fl || '', M }; });
    const sell = o.lines.filter(l => !l.gift);
    o.skus = [...new Set(sell.map(l => l.master))]; o.sku = o.skus.join('/'); o.q = sell.reduce((s, l) => s + l.units, 0) || o.q;
    o.gifts = o.lines.filter(l => l.gift).length; o.grp = sell[0] ? sell[0].M.group : '';
  });
  Object.values(MASTER).forEach(M => { M.name = Object.entries(M.names).sort((a, b) => b[1] - a[1])[0]?.[0] || M.code; if (M.group === 'Ống kính' && LENS_ACC_RE.test(M.name)) M.group = 'Phụ kiện ống kính'; M.stock = [...M.mids].reduce((s, mid) => s + (MIDX[mid] && parse(MIDX[mid].sku).base === M.code ? +(MIDX[mid].stock || 0) : 0), 0); });
}
let SKU_GROUP = '', SKU_Q = '';
// Dòng sản phẩm cho mã không thuộc dòng máy/ống kính/ống nhòm: phân theo loại phụ kiện thay vì gộp "(khác)"
function lineFallback(M) {
  const t = ((M.name || '') + ' ' + (M.code || '')).normalize('NFC');
  const rules = [[/^GIFT|quà tặng/i, 'Quà tặng'], [/coolshot|đo khoảng cách/i, 'Coolshot (đo khoảng cách)'], [/\bmarine\b/i, 'Marine'], [/\baction\b/i, 'Action'],
    [/cinema\s*zr|\bZR\b/i, 'ZR'], [/\bZ\s?MC\b|nikkor|\bZ\s?\d{2,3}(-\d{2,3})?\s?mm/i, 'NIKKOR Z'], [/EN-EL|\bpin\b/i, 'Pin máy ảnh'], [/MH-\d|sạc/i, 'Bộ sạc'],
    [/lens hood|\bHB-\d|loa che/i, 'Loa che (lens hood)'], [/\bNC[- ]?\d|kính lọc|filter/i, 'Kính lọc'], [/nắp|BF-N|LF-N|LC-\d/i, 'Nắp body / ống kính'],
    [/micro|\bME-/i, 'Micro thu âm'], [/dây đeo|strap/i, 'Dây đeo'], [/túi|balo|bag/i, 'Túi máy ảnh'], [/thẻ nhớ|memory|cfexpress|\bSD\b/i, 'Thẻ nhớ'], [/ngàm|FTZ|adapter/i, 'Ngàm chuyển']];
  for (const [re, l] of rules) if (re.test(t)) return l;
  return (M.group || 'Khác') + ' (khác)';
}
function renderSkus() {
  const on = CATALOG.length > 0 && SHOP !== 'lf'; $('#skuSection').hidden = !on; if (!on) return;
  const lines = C.ok.flatMap(o => (o.lines || []).map(l => ({ ...l, o })));
  const sell = lines.filter(l => !l.gift), nmv = sum(sell, l => l.v) || 1;
  const by = new Map(); sell.forEach(l => { const k = l.master; if (!by.has(k)) by.set(k, { M: l.M, q: 0, v: 0, n: new Set(), lst: {}, prices: [] }); const x = by.get(k); x.q += l.units; x.v += l.v; x.n.add(l.o.sn); x.lst[l.iid] = (x.lst[l.iid] || 0) + l.units; x.prices.push(l.p / (l.units / l.q)); });
  const grp = {}; by.forEach(x => { const g = x.M.group; grp[g] = grp[g] || { v: 0, q: 0, n: 0 }; grp[g].v += x.v; grp[g].q += x.q; grp[g].n++; });
  const ln = {}; by.forEach(x => { const k = x.M.line || lineFallback(x.M); ln[k] = ln[k] || { v: 0, q: 0, skus: new Set() }; ln[k].v += x.v; ln[k].q += x.q; ln[k].skus.add(x.M.code); });
  const gifts = lines.filter(l => l.gift), bundles = sell.filter(l => l.bundle), mapRate = MAPSTAT.lines ? (MAPSTAT.mapped + MAPSTAT.bySku) / MAPSTAT.lines : 1;
  const active = CATALOG.filter(l => l[3] === 1).length;
  $('#skuTiles').innerHTML = [['SKU chuẩn đã bán', String(by.size), `${sum([...by.values()], x => x.q)} sản phẩm · ${C.orders} đơn`], ['Khớp SKU', pct(mapRate, 1), `${MAPSTAT.mapped + MAPSTAT.bySku}/${MAPSTAT.lines} dòng đơn (mọi thời gian)`, mapRate === 1 ? 'free' : 'fs'],
    ['Listing đang bán', String(active), `${CATALOG.length} listing · ${Object.keys(MIDX).length} phân loại`], ['Bộ / combo', String(bundles.length), bundles.length ? short(sum(bundles, l => l.v)) + ' ₫ NMV' : 'không có trong kỳ'], ['Quà tặng kèm', String(sum(gifts, l => l.q)), gifts.length ? 'món 0₫, không tính NMV' : 'không có trong kỳ']]
    .map(([l, v, f, k]) => `<div class="tile ${k || ''}"><span class="tile-l">${l}</span><span class="tile-v">${v}</span><span class="tile-f"><em>${f}</em></span></div>`).join('');
  barList($('#groupChart'), Object.entries(grp).sort((a, b) => b[1].v - a[1].v).map(([g, x]) => ({ key: g, l: g, v: x.v, sub: `${x.n} SKU · ${x.q} sp`, label: `${short(x.v)} ₫ <span>${pct(x.v / nmv, 0)}</span>`, c: SKU_GROUP === g ? 'var(--c-brand)' : 'var(--c-blue)' })),
    { active: SKU_GROUP, tipFn: r => `<b>${esc(r.l)}</b>` + tipRows([['NMV', money(r.v)], ['% NMV', pct(r.v / nmv)], ['Sản phẩm / SKU', r.sub]]), onClick: k => { SKU_GROUP = SKU_GROUP === k ? '' : k; renderSkus(); } });
  barList($('#lineChart'), Object.entries(ln).sort((a, b) => b[1].v - a[1].v).slice(0, 14).map(([k, x]) => ({ key: k, l: k, v: x.v, sub: `${x.skus.size} SKU · ${x.q} sp`, label: `${short(x.v)} ₫ <span>${pct(x.v / nmv, 0)}</span>`, c: 'var(--c-brand)' })),
    { tipFn: r => `<b>${esc(r.l)}</b>` + tipRows([['NMV', money(r.v)], ['% NMV', pct(r.v / nmv)], ['Sản phẩm / SKU', r.sub]]) });
  const q = SKU_Q.trim().toLowerCase();
  const rows = [...by.values()].filter(x => (!SKU_GROUP || x.M.group === SKU_GROUP) && (!q || (x.M.code + ' ' + x.M.name + ' ' + x.M.line).toLowerCase().includes(q))).sort((a, b) => b.v - a.v);
  $('#masterSub').textContent = `${rows.length} SKU chuẩn${SKU_GROUP ? ' · ' + SKU_GROUP : ''} · cộng dồn mọi listing và phân loại bán ra cùng một mã`;
  $('#masterTable').innerHTML = rows.length ? `<table><thead><tr><th>SKU chuẩn</th><th>Sản phẩm</th><th>Nhóm</th><th class="r">SL</th><th class="r">NMV</th><th class="r">% NMV</th><th class="r">Giá TB</th><th class="r">Listing bán</th><th class="r">Tồn</th></tr></thead><tbody>` +
    rows.map(x => { const nl = Object.keys(x.lst).length, lstTxt = Object.entries(x.lst).map(([iid, u]) => { const L = LIDX[iid] || {}; return `${L.n > 1 ? 'gộp ' + L.n + ' phân loại' : 'riêng'}: ${u}`; }).join(' · ');
      return `<tr data-sku="${esc(x.M.code)}"><td class="sn">${esc(x.M.code)}</td><td><span class="cell2">${esc(x.M.name)}<em>${esc(x.M.line || '')}</em></span></td><td>${esc(x.M.group)}</td><td class="r"><b>${x.q}</b></td><td class="r">${full(x.v)}</td><td class="r">${pct(x.v / nmv)}</td><td class="r">${short(x.v / x.q)}</td><td class="r" title="${esc(lstTxt)}"><span class="cell2">${nl}<em>${esc(lstTxt)}</em></span></td><td class="r">${x.M.stock ?? '–'}</td></tr>`; }).join('') + '</tbody></table>' : '<p class="empty-note">Không có SKU nào khớp bộ lọc.</p>';
  $$('#masterTable tr[data-sku]').forEach(tr => tr.addEventListener('click', () => { S.sku = S.sku === tr.dataset.sku ? '' : tr.dataset.sku; S.page = 0; $('#skuSel').value = S.sku; render(); }));
  const byL = new Map(); sell.forEach(l => { if (!byL.has(l.iid)) byL.set(l.iid, { q: 0, v: 0, skus: new Set() }); const x = byL.get(l.iid); x.q += l.units; x.v += l.v; x.skus.add(l.master); });
  const lrows = [...byL.entries()].sort((a, b) => b[1].v - a[1].v);
  $('#listingTable').innerHTML = lrows.length ? `<table><thead><tr><th>Listing</th><th class="r">Phân loại</th><th class="r">SL</th><th class="r">NMV</th></tr></thead><tbody>` +
    lrows.map(([iid, x]) => { const L = LIDX[iid] || {}; return `<tr><td><span class="cell2">${esc(cleanTitle(L.name) || iid)}<em>${L.n > 1 ? 'Listing gộp · ' : 'Listing riêng · '}${[...x.skus].map(esc).join(', ')}${L.st && L.st !== 1 ? ' · đã ẩn' : ''}</em></span></td><td class="r">${L.n || '–'}</td><td class="r">${x.q}</td><td class="r">${full(x.v)}</td></tr>`; }).join('') + '</tbody></table>' : '<p class="empty-note">Chưa có đơn.</p>';
  const unk = Object.entries(MAPSTAT.unknown);
  $('#mapSub').textContent = `Mọi thời gian: ${MAPSTAT.mapped} dòng khớp phân loại đang có trên Shopee · ${MAPSTAT.bySku} dòng khớp theo SKU ghi trên đơn (phân loại đã xóa/đổi) · ${Object.keys(MAPSTAT.unknown).length} SKU chưa nhận ra · ${MAPSTAT.fromModel} dòng được sửa từ SKU cha sang SKU phân loại`;
  const combos = [...by.values()].filter(x => x.M.code && sell.some(l => l.master === x.M.code && l.bundle));
  $('#mapCheck').innerHTML = `<div class="mrows">` +
    (unk.length ? unk.map(([k, n]) => `<div class="mr"><span class="mr-k">Chưa nhận ra: <b>${esc(k || '(trống)')}</b></span><span class="mr-v">${n} sp</span><span></span><span></span></div>`).join('') : `<div class="mr"><span class="mr-k">100% dòng đơn đã quy về SKU chuẩn</span><span class="mr-v up">✓</span><span></span><span></span></div>`) +
    sell.filter(l => l.bundle).slice(0, 8).map(l => `<div class="mr"><span class="mr-k">Bộ ${esc(l.eff)} → ${l.units / l.q > 1 ? (l.units / l.q) + ' × ' + esc(l.comps[0]) : l.comps.map(esc).join(' + ')}</span><span class="mr-v">${l.q} bộ</span><span></span><span></span></div>`).join('') +
    `</div><p class="foot-note">SKU chuẩn = SKU của phân loại hiện tại trên Shopee (tra theo item_id + model_id); hậu tố _COMBOXn tính n sản phẩm cùng mã; SKU ghép bằng "-" là một bộ (combo) riêng, liệt kê từng mã thành phần. Món 0₫ hoặc mã GIFT… là quà tặng, không tính NMV.</p>`;
}

function prepare(d) {
  META = d.meta || {}; PRODUCTS = d.products || []; PROJ = d.projection || null;
  LIST = {}; PRODUCTS.forEach(p => { LIST[p[4]] = { list: p[5], promo: p[6], stock: p[7], model: p[3], name: p[2], item: p[0] }; });
  // row: [sn,t,st,status,qty,value,paid,model,price,province,carrier,fx,sv,pi,tx,voucherShop,voucherShopee,income,sku,return,itemId,ward,shipBuyer,shipFee,shipSubsidy,final,surcharge]
  ORDERS = (d.orders || []).concat(d.ttOrders || []).map(r => {
    const o = { sn: String(r[0]), t: +r[1], st: r[2], s: r[3] || '', q: r[4] || 0, v: r[5] || 0, paid: r[6] || 0, m: r[7] || '', p: r[8] || 0, prov: r[9] || '', car: r[10] || '',
      fx: r[11] || 0, sv: r[12] || 0, pi: r[13] || 0, tx: r[14] || 0, sh: r[15] || 0, pv: r[16] || 0, inc: r[17], sku: r[18] || '', ret: !!r[19], iid: r[20],
      ward: r[21] || '', sb: r[22] || 0, sf: r[23] || 0, ss: r[24] || 0, fin: !!r[25], surcharge: r[26], deal: r[27] || '', chan: r[28] || '', exp: r[29] == null ? null : !!r[29], tp: r[30] || null, td: r[31] || null, _items: r[32] || null, slot: r[33] || null, af: r[34] || 0, pf: r[35] || 'shopee', estInc: r[36] || null,
      rf: r[37] || 0, fr: !!r[38], cr: r[39] ?? null, pk: r[40] ?? null, cb: r[41] ?? null };
    if (!o.slot) o.tp = null; // tp cũ (trước khi lấy từ logistics) là giờ hẹn lấy, không phải giờ lấy thật
    o.day = dayKey(o.t); o.hour = Math.floor(((o.t + TZ) % DAY) / 3600); o.wd = keyToDate(o.day).getUTCDay();
    o.region = regionOf(o.prov); o.cx = /hủy/i.test(o.s) || o.st === 5;
    // hoàn tiền (trả hàng / hoàn tiền một phần): NMV = giá bán − số tiền hoàn lại; GMV giữ giá gốc của đơn
    o.gv = o.v; if (!o.cx && o.rf) o.v = Math.max(0, o.v - o.rf);
    // boom hàng = Shopee tự hủy vì giao thất bại (khách không nhận, mã 202); hủy khi đang giao = khách hủy sau khi ĐVVC đã lấy hàng
    o.boom = o.cx && o.cr === 202; o.cxShip = o.cx && !o.boom && o.pk === 1 && o.cb === 1;
    o.cls = o.cx ? 'cx' : /trả hàng|hoàn tiền/i.test(o.s) ? 'cx' : /^Đã giao( hàng)?$|đã nhận|hoàn thành|hoàn tất/i.test(o.s) ? 'ok' : /ĐVVC|đang giao|trung chuyển|^Đã gửi/i.test(o.s) ? 'ship' : 'wait';
    const lp = (LIST[o.sku] || {}).list || 0; o.promo = lp > o.p ? (lp - o.p) * o.q : 0;
    // phí khác trong Phụ phí mà chưa tách riêng (dữ liệu cũ chưa có cột affiliate): lấy phần chênh của Phụ phí
    o.oth = o.surcharge != null ? Math.max(0, Math.round(o.surcharge - (o.fx + o.sv + o.tx + o.pi + o.af))) : 0;
    if (o.pf === 'shopee' && !o.af && o.oth) { o.af = o.oth; o.oth = 0; } // phần chênh hiện chỉ gặp ở hoa hồng Tiếp thị liên kết
    o.fee = o.fx + o.sv + o.tx + o.pi + o.af + o.oth;
    o.prodNet = o.v - o.sh - o.fee;                     // thực thu từ sản phẩm
    o.shipNet = o.sb - o.sf + o.ss;                     // tiền ship đi qua (khách trả + Shopee trợ giá − phí ship)
    o.income = o.inc != null ? o.inc : o.prodNet + o.shipNet;
    if (o.pf === 'tiktok' && o.inc == null && o.estInc) o.income = o.estInc; // TikTok: thu nhập ước tính tới khi quyết toán
    o.recon = o.inc == null ? null : Math.round(o.inc - (o.prodNet + o.shipNet));            // 0 = khớp
    o.surOk = o.surcharge == null ? null : Math.round(o.surcharge - o.fee) === 0;           // phụ phí = tổng 4 loại phí
    return o;
  }).sort((a, b) => b.t - a.t);
  normalizeSkus(d);
  // trả hàng hoàn tiền toàn bộ: sản phẩm không tính là đã bán; hoàn một phần (khách giữ hàng): giữ số lượng, giảm giá trị
  ORDERS.forEach(o => { if (!o.rf || o.cx) return; const f = o.gv ? o.v / o.gv : 1;
    (o.lines || []).forEach(l => { l.v = Math.round(l.v * f); if (o.fr) l.units = 0; }); if (o.fr) { o.gq = o.q; o.q = 0; } });
  // ward names masked by Shopee ("***ường An Khánh") -> match with a full name in the same province
  const fullW = {}; ORDERS.forEach(o => { if (WARD_PREFIX.test(o.ward)) (fullW[o.prov] = fullW[o.prov] || new Set()).add(o.ward); });
  ORDERS.forEach(o => { if (o.ward && !WARD_PREFIX.test(o.ward)) { const m = [...(fullW[o.prov] || [])].find(w => w.endsWith(o.ward)); o.ward = m || '…' + o.ward; } if (!o.ward) o.ward = 'Không rõ'; });
  ORDERS.forEach(remapPlace);

  VIDEOS = (d.videos || []).map(r => ({ t: r[0], title: r[1], views: r[2] || 0, likes: r[3] || 0, cmt: r[4] || 0, prods: r[5] || 0, dur: r[6] || '' })).sort((x, y) => y.t - x.t); VIDAT = d.videosAt || null; LIVES = d.lives || []; VLM = d.vlMonths || {}; LIVE_S = normLive(d.liveRaw); LIVE_PROF = liveProfiles(d.liveMeta);
  // [ngày, xem, người xem, xem >3s, tg xem TB ms, GMV đặt, GMV xác nhận, đơn đặt, đơn xác nhận, sp, người mua, thêm giỏ, hiển thị SP, click SP, thích, bình luận, chia sẻ, follow mới, tỷ lệ xem hết]
  VDAY = (d.videoDaily || []).map(r => ({ day: dayKey(r[0]), views: r[1], viewers: r[2], eff: r[3], avgMs: r[4], gmvP: r[5], gmv: r[6], ordP: r[7], ord: r[8], items: r[9], buyers: r[10], atc: r[11], imp: r[12], clk: r[13], like: r[14], cmt: r[15], share: r[16], fol: r[17] }));
  // [ngày, số phiên, tổng thời lượng ms, người xem, lượt xem, PCU, tg xem TB ms, người xem tương tác, GMV đặt, GMV xác nhận, đơn đặt, đơn xác nhận, sp, người mua, thêm giỏ, click SP, thích, bình luận, chia sẻ, follow mới]
  LDAY = (d.liveDaily || []).map(r => ({ day: dayKey(r[0]), sess: r[1], durMs: r[2], viewers: r[3], views: r[4], pcu: r[5], avgMs: r[6], engaged: r[7], gmvP: r[8], gmv: r[9], ordP: r[10], ord: r[11], items: r[12], buyers: r[13], atc: r[14], clk: r[15], like: r[16], cmt: r[17], share: r[18], fol: r[19] }));
  LEDGER = (d.ledger || []).map(r => ({ day: dayKey(r[0]), kind: r[1], amt: r[2] || 0, type: r[3] || '', from: r[4] || '' }))
    .sort((a, b) => a.day - b.day || (a.kind === 'spend') - (b.kind === 'spend'));
  ADSPLIT = {}; WALLET = { paidIn: 0, freeIn: 0, paidUsed: 0, freeUsed: 0, freeBal: 0, paidBal: 0, hasLedger: LEDGER.length > 0 };
  let fb = 0, pb = 0;
  LEDGER.forEach(e => {
    if (e.kind === 'free') { fb += e.amt; WALLET.freeIn += e.amt; }
    else if (e.kind === 'paid') { pb += e.amt; WALLET.paidIn += e.amt; }
    else if (e.kind === 'spend') {
      let f = Math.min(e.amt, Math.max(0, fb)), p = e.amt - f;
      if (p > 0 && p < 5 && pb < 5) { f += p; p = 0; }          // sai số làm tròn của Shopee
      fb -= f; pb -= p; WALLET.freeUsed += f; WALLET.paidUsed += p;
      const x = ADSPLIT[e.day] || (ADSPLIT[e.day] = { free: 0, paid: 0 }); x.free += f; x.paid += p;
    }
  });
  WALLET.freeBal = fb; WALLET.paidBal = pb;
  ADS = (d.ads || []).map(r => {
    const a = { day: dayKey(r[0]), imp: r[1] || 0, clk: r[2] || 0, cost: r[3] || 0, ord: r[4] || 0, gmv: r[5] || 0, dord: r[6] || 0, dgmv: r[7] || 0, atc: r[8] || 0, units: r[9] || 0 };
    const x = ADSPLIT[a.day]; if (!x || !(x.free + x.paid)) { a.free = WALLET.hasLedger ? 0 : 0; a.paid = a.cost; if (WALLET.hasLedger && !x) { a.free = 0; a.paid = a.cost; } }
    else { const fr = x.free / (x.free + x.paid); a.free = a.cost * fr; a.paid = a.cost - a.free; }
    return a;
  }).sort((a, b) => a.day - b.day);
  // promotions: flash sale slots, shop discounts / combos / add-ons, vouchers, Shopee 7-day tool metrics
  const pr = d.promo || {};
  PROMO = { fs: (pr.fs || []).map(f => ({ id: f[0], a: f[1], b: f[1] + f[2], price: f[3], stock: f[4], lim: f[5], clk: f[6], rem: f[7] })).sort((x, y) => y.a - x.a),
    disc: (pr.disc || []).map(x => ({ id: x[0], kind: x[1], name: x[2], a: x[3], b: x[4], price: x[5] })).sort((x, y) => y.a - x.a),
    vch: (pr.vch || []).map(v => ({ id: v[0], name: v[1], code: v[2], a: v[3], b: v[4], pct: v[5], val: v[6], max: v[7], min: v[8], lim: v[9], used: v[10], claimed: v[11], seller: v[12] })).sort((x, y) => y.a - x.a),
    kpi: pr.kpi || [] };
  // each order's price source: Flash Sale (in a slot and at the slot price), shop discount price, combo/add-on, or other
  ORDERS.forEach(o => {
    const f = PROMO.fs.find(x => o.t >= x.a && o.t < x.b && Math.abs(x.price - o.p) < 1);
    const dc = !f && PROMO.disc.find(x => x.kind === 'discount' && o.t >= x.a && o.t <= x.b && x.price && Math.abs(x.price - o.p) < 1);
    o.fs = f ? f.id : ''; o.src = f ? 'fs' : o.deal ? 'deal' : dc ? 'disc' : 'other'; o.discName = dc ? dc.name : '';
  });
  REVIEWS = (d.reviews || []).map(r => ({ t: r[0], day: dayKey(r[0]), star: r[1], text: r[2] || '', media: r[3] || 0, sn: r[4], replied: !!r[5], rt: r[6] || 0, hidden: !!r[7] })).sort((a, b) => b.t - a.t);
}

/* ================= ranges ================= */
function dataBounds() {
  const ks = ORDERS.map(o => o.day).concat(ADS.map(a => a.day));
  return ks.length ? [Math.min(...ks), Math.max(todayKey(), Math.max(...ks))] : [todayKey(), todayKey()];
}
function presetRange(p) {
  const t = todayKey(), d = keyToDate(t), y = d.getUTCFullYear(), m = d.getUTCMonth();
  switch (p) {
    case 'today': return [t, t];
    case 'yesterday': return [t - 1, t - 1];
    case '7': return [t - 6, t];
    case '30': return [t - 29, t];
    case 'month': return [Date.UTC(y, m, 1) / 864e5, t];
    case 'lastmonth': return [Date.UTC(y, m - 1, 1) / 864e5, Date.UTC(y, m, 1) / 864e5 - 1];
    case 'year': return [Date.UTC(y, 0, 1) / 864e5, t];
    default: return dataBounds();
  }
}
function cmpRange() {
  if (S.cmp === 'none') return null;
  const len = S.to - S.from + 1;
  if (S.cmp === 'yoy') return [S.from - 365, S.to - 365];
  const f = keyToDate(S.from), tt = keyToDate(S.to + 1);
  if (f.getUTCDate() === 1 && tt.getUTCDate() === 1) { const mk = monthKey(S.from), n = monthKey(S.to) - mk + 1; return [monthStart(mk - n), monthStart(mk) - 1]; }
  return [S.from - len, S.from - 1];
}

/* ================= aggregation ================= */
function filterOrders(a, b, o2 = {}) {
  return ORDERS.filter(o => o.day >= a && o.day <= b && (!S.sku || o.sku === S.sku || (o.skus && o.skus.includes(S.sku))) && (!S.region || o.region === S.region) &&
    (!S.carrier || o.car === S.carrier) && (!S.pf || o.pf === S.pf) && (o2.ignoreHour || S.hour === null || o.hour === S.hour));
}
function agg(a, b) {
  const os = filterOrders(a, b), ok = os.filter(o => !o.cx);
  const ads = S.pf === 'tiktok' ? [] : ADS.filter(r => r.day >= a && r.day <= b); // Ads hiện chỉ có Shopee Ads
  const A = { imp: sum(ads, r => r.imp), clk: sum(ads, r => r.clk), cost: sum(ads, r => r.cost), ord: sum(ads, r => r.ord), gmv: sum(ads, r => r.gmv), atc: sum(ads, r => r.atc), units: sum(ads, r => r.units), free: sum(ads, r => r.free), paid: sum(ads, r => r.paid) };
  const nmv = sum(ok, o => o.v), units = sum(ok, o => o.q), fee = sum(ok, o => o.fee), sh = sum(ok, o => o.sh);
  const adsUnits = Math.min(A.units || A.ord, units), mkt = A.paid + sh;
  const R = {
    a, b, days: b - a + 1, os, ok, ads, A, nmv, gmv: sum(os, o => o.gv), units, orders: ok.length, aov: ok.length ? nmv / ok.length : 0, asp: units ? nmv / units : 0,
    fx: sum(ok, o => o.fx), sv: sum(ok, o => o.sv), tx: sum(ok, o => o.tx), pi: sum(ok, o => o.pi), af: sum(ok, o => o.af), oth: sum(ok, o => o.oth), ttEst: ok.filter(o => o.pf === 'tiktok' && !o.fin).length, affN: ok.filter(o => o.af > 0).length, fee, sh, pv: sum(ok, o => o.pv), promo: sum(ok, o => o.promo),
    prodNet: sum(ok, o => o.prodNet), shipNet: sum(ok, o => o.shipNet), income: sum(ok, o => o.income),
    mkt, net: nmv - fee - mkt, cogs: COGS_UNIT[SHOP] ? units * COGS_UNIT[SHOP] : null, gp: COGS_UNIT[SHOP] ? nmv - fee - mkt - units * COGS_UNIT[SHOP] : null, adsUnits, organicUnits: Math.max(0, units - adsUnits),
    cxN: os.filter(o => o.cx).length, retN: ok.filter(o => o.ret).length, totalN: os.length,
    waitN: ok.filter(o => o.cls === 'wait').length, shipN: ok.filter(o => o.cls === 'ship').length, doneN: ok.filter(o => o.cls === 'ok').length,
    multiN: ok.filter(o => o.q >= 2).length,
    doneU: sum(ok.filter(o => o.cls === 'ok'), o => o.q), shipU: sum(ok.filter(o => o.cls === 'ship'), o => o.q), waitU: sum(ok.filter(o => o.cls === 'wait'), o => o.q),
    refundN: ok.filter(o => o.rf > 0).length, refundV: sum(ok, o => o.rf), frN: ok.filter(o => o.fr).length,
    boomN: os.filter(o => o.boom).length, boomV: sum(os.filter(o => o.boom), o => o.gv), boomQ: sum(os.filter(o => o.boom), o => o.q),
    cxShipN: os.filter(o => o.cxShip).length, cxKnown: os.filter(o => o.cx && o.cr != null).length,
    fxBase: sum(ok.filter(o => o.fx > 0), o => o.v - o.sh), fxPos: sum(ok.filter(o => o.fx > 0), o => o.fx), fxFreeN: ok.filter(o => o.fx === 0 && o.fee > 0).length,
    reconN: ok.filter(o => o.recon === 0).length, reconChecked: ok.filter(o => o.recon !== null).length, finalN: ok.filter(o => o.fin).length
  };
  R.cxRate = R.totalN ? R.cxN / R.totalN : NaN; R.sentN = R.shipN + R.doneN + R.boomN + R.cxShipN; R.boomRate = R.sentN ? R.boomN / R.sentN : NaN; R.backRate = R.sentN ? (R.boomN + R.cxShipN) / R.sentN : NaN; R.retRate = R.orders ? R.retN / R.orders : NaN; R.take = nmv ? fee / nmv : NaN;
  R.multiRate = R.orders ? R.multiN / R.orders : NaN; R.upo = R.orders ? units / R.orders : NaN; R.unitNet = units ? R.prodNet / units : 0;
  return R;
}
function delta(c, p, invert) {
  if (p == null || !isFinite(c) || !isFinite(p)) return null;
  if (p === 0) return c === 0 ? { t: '0%', c: 'flat' } : { t: 'Mới', c: 'flat' };
  const r = c / p - 1; if (Math.abs(r) < .0005) return { t: '0%', c: 'flat' };
  return { t: (r > 0 ? '▲ ' : '▼ ') + Math.abs(r * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%', c: (invert ? r < 0 : r > 0) ? 'up' : 'down' };
}
const ptDelta = (c, p, invert) => {
  if (p == null || !isFinite(c) || !isFinite(p)) return null;
  const d = (c - p) * 100; if (Math.abs(d) < .05) return { t: '0 đ%', c: 'flat' };
  return { t: (d > 0 ? '▲ ' : '▼ ') + Math.abs(d).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' đ%', c: (invert ? d < 0 : d > 0) ? 'up' : 'down' };
};
const badge = d => d ? `<span class="badge ${d.c}">${d.t}</span>` : '';
const groupBy = (arr, kf) => { const m = new Map(); arr.forEach(o => { const k = kf(o); if (!m.has(k)) m.set(k, []); m.get(k).push(o); }); return m; };

/* ================= tooltip ================= */
const tipEl = $('#tooltip');
function tip(e, html) {
  tipEl.innerHTML = html; tipEl.classList.add('on');
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight; let x = e.clientX + 16, y = e.clientY - h - 14;
  if (x + w > innerWidth - 8) x = e.clientX - w - 16; if (x < 8) x = 8; if (y < 8) y = e.clientY + 20;
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
}
const untip = () => tipEl.classList.remove('on');
document.addEventListener('scroll', untip, { passive: true });
const tipRows = rows => rows.filter(Boolean).map(([k, v, c]) => `<div class="tr"><span>${c ? `<i style="background:${c}"></i>` : ''}${k}</span><b>${v}</b></div>`).join('');
function bindTips(root, fn, sel = '[data-tip]') {
  root.querySelectorAll(sel).forEach(el => {
    const show = e => { root.querySelectorAll('.hov').forEach(x => x.classList.remove('hov')); el.classList.add('hov'); tip(e, fn(el.dataset.tip, el)); };
    el.addEventListener('pointermove', show); el.addEventListener('pointerdown', show);
    el.addEventListener('pointerleave', () => { el.classList.remove('hov'); untip(); });
  });
}

/* ================= charts ================= */
const niceMax = v => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
/* Column chart: stacked bar series + optional line on a right axis, value labels, hover band and rich tooltip. */
function colChart(el, o) {
  const { labels, series, height = 260, tipFn, onClick, active, yFmt = short, y2Fmt = short, barLabel = short, lineLabel } = o;
  const lines = (o.lines || (o.line ? [o.line] : [])).filter(Boolean), line = lines[0], grouped = !!o.grouped;
  const W = Math.max(280, Math.round(el.clientWidth || 600)), H = height, L = 46, R = line ? 46 : 8, T = 22, B = 26, iw = W - L - R, ih = H - T - B, n = labels.length;
  const totals = labels.map((_, i) => grouped ? Math.max(0, ...series.map(se => se.vals[i] || 0)) : series.reduce((s, se) => s + (se.vals[i] || 0), 0));
  let mx = niceMax(Math.max(...totals, 0)), ml = line ? niceMax(Math.max(0, ...lines.flatMap(l => l.vals))) : 1; if (o.sharedAxis && line) { mx = ml = niceMax(Math.max(...totals, ...lines.flatMap(l => l.vals.map(v => v || 0)), 0)); }
  const bw = iw / Math.max(n, 1), gap = Math.min(14, bw * .3), w = Math.max(2, bw - gap);
  const y = v => T + ih - v / mx * ih, yl = v => T + ih - v / ml * ih, cx = i => L + i * bw + bw / 2;
  const every = o.every || Math.max(1, Math.ceil(n / Math.max(3, Math.floor(iw / 56))));
  const showBarLabels = o.barLabels !== false && bw >= 26;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.aria || '')}">`;
  const gid = 'g' + Math.random().toString(36).slice(2, 8), gmap = new Map();
  const gfill = c => { if (!gmap.has(c)) gmap.set(c, gid + gmap.size); return `url(#${gmap.get(c)})`; };

  for (let i = 0; i <= 4; i++) { const v = mx * i / 4; s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${yFmt(v)}</text>`; if (line) s += `<text class="ax" x="${W - R + 7}" y="${yl(ml * i / 4) + 4}">${y2Fmt(ml * i / 4)}</text>`; }
  labels.forEach((lb, i) => { s += `<rect class="band" data-tip="${i}" x="${(L + i * bw).toFixed(1)}" y="${T - 6}" width="${bw.toFixed(1)}" height="${ih + 6}"/>`; });
  labels.forEach((lb, i) => {
    let acc = 0; const op = active == null || active === i ? 1 : .32;
    if (grouped) { const gw = w / series.length; series.forEach((se, k) => { const v = se.vals[i] || 0; if (v <= 0) return;
      s += `<rect class="bar" x="${(cx(i) - w / 2 + k * gw).toFixed(1)}" y="${y(v).toFixed(1)}" width="${Math.max(1, gw - 1).toFixed(1)}" height="${Math.max(.5, y(0) - y(v)).toFixed(1)}" rx="${Math.min(4, gw / 2).toFixed(1)}" fill="${gfill(se.color)}" opacity="${op}"/>`; });
      if (i % every === 0) s += `<text class="ax" x="${cx(i).toFixed(1)}" y="${H - 7}" text-anchor="middle">${esc(lb)}</text>`; return; }
    series.forEach((se, k) => { const v = se.vals[i] || 0; if (v <= 0) return; const y0 = y(acc), y1 = y(acc + v); acc += v;
      const top = k === series.length - 1 || !series.slice(k + 1).some(x => x.vals[i] > 0);
      s += `<rect class="bar" x="${(cx(i) - w / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(.5, y0 - y1).toFixed(1)}" rx="${top ? Math.min(5, w / 2).toFixed(1) : 0}" fill="${gfill(se.color)}" opacity="${op}"/>`; });
    if (showBarLabels && totals[i] > 0 && String(barLabel(totals[i])).length * 5.9 <= bw + 4) s += `<text class="vl" x="${cx(i).toFixed(1)}" y="${(y(totals[i]) - 5).toFixed(1)}" text-anchor="middle">${barLabel(totals[i])}</text>`;
    if (i % every === 0) s += `<text class="ax" x="${cx(i).toFixed(1)}" y="${H - 7}" text-anchor="middle">${esc(lb)}</text>`;
  });
  lines.forEach((ln, li) => {
    if (!ln.vals.some(v => v)) return;
    const pts = ln.vals.map((v, i) => [cx(i), yl(v)]), dots = n <= 62;
    let dd = '', pen = false; pts.forEach((p, i) => { if (ln.vals[i] == null) { pen = false; return; } dd += (pen ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); pen = true; });
    s += `<path d="${dd}" stroke="${ln.color}" stroke-width="${ln.width || 2.2}" fill="none" class="ln"${ln.dash ? ` stroke-dasharray="${ln.dash}"` : ''}/>`;
    const lblLine = li === 0 && lineLabel && n <= 16 && bw >= 30;
    ln.vals.forEach((v, i) => { if (!v || !dots || ln.dash) return; s += `<circle cx="${pts[i][0].toFixed(1)}" cy="${pts[i][1].toFixed(1)}" r="${lines.length > 1 ? 2.8 : 3.6}" fill="var(--card)" stroke="${ln.color}" stroke-width="2"/>`;
      const bt = y(totals[i]) - 5, near = showBarLabels && totals[i] > 0 && Math.abs(pts[i][1] - 9 - bt) < 13, ly = near ? (pts[i][1] < bt ? pts[i][1] - 9 : pts[i][1] + 17) : pts[i][1] - 9;
      if (lblLine) s += `<text class="vl ln-l" x="${pts[i][0].toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" style="fill:${ln.color}">${lineLabel(v)}</text>`; });
  });
  if (gmap.size) s = s.replace('</svg-defs>', '') + `<defs>${[...gmap].map(([c, id]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${c}"/><stop offset="1" style="stop-color:${c};stop-opacity:.45"/></linearGradient>`).join('')}</defs>`;
  el.innerHTML = s + '</svg>';
  if (tipFn) bindTips(el, i => tipFn(+i) + (onClick && !o.noHint ? '<div class="tr muted"><span>Bấm để lọc cả dashboard theo mốc này</span></div>' : ''));
  if (onClick) el.querySelectorAll('.band').forEach(h => { h.style.cursor = 'pointer'; h.addEventListener('click', () => { untip(); onClick(+h.dataset.tip); }); });
}
/* Horizontal bar list with value labels, tooltip and click */
function barList(el, rows, o = {}) {
  if (!rows.length) { el.innerHTML = '<p class="empty-note">Chưa có đơn trong khoảng này.</p>'; return; }
  const mx = Math.max(...rows.map(r => r.v), 1);
  el.innerHTML = `<div class="blist">` + rows.map((r, i) => `<div class="bl ${o.onClick ? 'click' : ''} ${o.active === r.key ? 'act' : ''}" data-tip="${i}" data-key="${esc(r.key ?? r.l)}">
    <div class="bl-l"><span class="bl-name" title="${esc(r.l)}">${esc(r.l)}</span>${r.sub ? `<span class="bl-sub">${r.sub}</span>` : ''}</div>
    <div class="bl-bar"><b style="--w:${(r.v / mx * 100).toFixed(1)}%;--c:${r.c || 'var(--c-brand)'}"></b></div>
    <div class="bl-v">${r.label}</div></div>`).join('') + '</div>';
  if (o.tipFn) bindTips(el, i => o.tipFn(rows[+i]));
  if (o.onClick) el.querySelectorAll('.bl').forEach(b => b.addEventListener('click', () => { untip(); o.onClick(b.dataset.key); }));
}
function donut(el, parts, centerTop, centerBottom, tipFn) {
  const tot = parts.reduce((s, p) => s + p.v, 0) || 1, R = 72, r = 50, C = 86; let a0 = -Math.PI / 2, s = `<svg viewBox="0 0 172 172">`;
  const nz = parts.filter(p => p.v);
  if (!nz.length) s += `<circle cx="${C}" cy="${C}" r="${(R + r) / 2}" stroke="var(--fill)" stroke-width="${R - r}" fill="none"/>`;
  parts.forEach((p, i) => {
    if (!p.v) return; const frac = p.v / tot;
    if (frac > .9999) { s += `<circle cx="${C}" cy="${C}" r="${(R + r) / 2}" stroke="${p.c}" stroke-width="${R - r}" fill="none" data-tip="${i}" class="seg-arc"/>`; return; }
    const a1 = a0 + frac * Math.PI * 2 - (nz.length > 1 ? .025 : 0), lg = a1 - a0 > Math.PI ? 1 : 0, pt = (rad, a) => [C + rad * Math.cos(a), C + rad * Math.sin(a)];
    const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1), [x2, y2] = pt(r, a1), [x3, y3] = pt(r, a0);
    s += `<path class="seg-arc" d="M${x0} ${y0}A${R} ${R} 0 ${lg} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${lg} 0 ${x3} ${y3}Z" fill="${p.c}" data-tip="${i}"/>`;
    a0 += frac * Math.PI * 2;
  });
  s += `<text x="${C}" y="${C - 1}" text-anchor="middle" class="dn-t">${esc(centerTop)}</text><text x="${C}" y="${C + 17}" text-anchor="middle" class="dn-s">${esc(centerBottom)}</text></svg>`;
  el.className = 'donut'; el.innerHTML = s;
  bindTips(el, i => tipFn ? tipFn(parts[+i]) : `<b>${esc(parts[+i].l)}</b>${tipRows([['Giá trị', short(parts[+i].v) + ' ₫'], ['Tỷ trọng', pct(parts[+i].v / tot)]])}`);
}
function spark(vals, color, id) {
  if (vals.length < 2 || !vals.some(v => v)) return '';
  const w = 220, h = 36, mx = Math.max(...vals, 1), pts = vals.map((v, i) => [i / (vals.length - 1) * w, h - 3 - v / mx * (h - 7)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" data-spark="${id}"><path d="${d}L${w} ${h}L0 ${h}Z" fill="${color}" opacity=".14" stroke="none"/><path d="${d}" stroke="${color}" stroke-width="1.7" fill="none" vector-effect="non-scaling-stroke"/></svg>`;
}

/* ================= render ================= */
let C = null, P = null;
function render() {
  { const bb = $('#backRange'); if (bb) { bb.hidden = !S.back; if (S.back) bb.textContent = '← Quay lại ' + (S.back.a === S.back.b ? dmy(S.back.a) : dmy(S.back.a) + ' – ' + dmy(S.back.b)); } }
  C = agg(S.from, S.to); const cr = cmpRange(); P = cr ? agg(cr[0], cr[1]) : null;
  const pEmpty = P && !P.totalN && !P.A.cost && !P.A.imp, pLabel = P ? (P.a === P.b ? dmy(P.a) : dmy(P.a) + ' – ' + dmy(P.b)) : '';
  if (pEmpty) P = null;
  const rangeTxt = S.from === S.to ? dmy(S.from) : dmy(S.from) + ' – ' + dmy(S.to);
  $('#heroRange').textContent = rangeTxt; $('#tbRange').textContent = document.body.dataset.role ? '' : rangeTxt;
  $('#cmpLabel').innerHTML = P ? `So sánh với<br><b>${pLabel}</b>` : pEmpty ? `Kỳ so sánh ${pLabel}<br><b>chưa có dữ liệu</b>` : 'Không so sánh';
  const filt = [S.pf && (S.pf === 'tiktok' ? 'TikTok Shop' : 'Shopee'), S.sku && 'SKU ' + S.sku, S.region, S.carrier && (CARRIER_NAMES[S.carrier] || S.carrier), S.hour !== null && 'Giờ ' + S.hour + 'h'].filter(Boolean);
  $('#activeFilters').innerHTML = filt.map(f => `<span>${esc(f)}</span>`).join('');
  $('#heroNote').textContent = (filt.length ? 'Đang lọc: ' + filt.join(' · ') + ' · ' : '') + `${C.orders} đơn hợp lệ · ${C.units} sản phẩm (${C.doneU} đã giao) · ${C.cxN} đơn hủy${C.boomN ? ` (${C.boomN} boom)` : ''}`;
  syncControls();
  [renderBiz, renderWaterfall, renderGroups, renderTarget, renderKpi, renderVideos, renderVL, renderLiveDeep, renderChannels, renderDaily, renderMonthly, renderWeekday, renderColors, renderPfMix, renderHand, renderDeliv, renderTypeMix, renderPrice, renderMulti, renderSku,
   renderSkus, renderPromos, renderRegion, renderProv, renderWard, renderHour, renderCarrier, renderExpress, renderReviews, renderAds, renderOrders].forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
  if (SHOP !== 'lf') relabel();
}

// tên các khoản phí theo nền tảng đang xem (Shopee và TikTok gọi khác nhau)
const FEE_LABELS = {
  shopee: { fx: 'Phí cố định', sv: 'Phí dịch vụ', tx: 'Phí xử lý giao dịch', pi: 'Phí dịch vụ PiShip', af: 'Hoa hồng Affiliate', oth: 'Phí khác', s: ['Cố định', 'Dịch vụ', 'Xử lý GD', 'PiShip'] },
  tiktok: { fx: 'Phí hoa hồng TikTok Shop', sv: 'Phí dịch vụ Voucher Xtra', tx: 'Phí giao dịch', pi: 'Phí xử lý đơn hàng', af: 'Hoa hồng liên kết (Affiliate)', oth: 'Phí khác (gồm ship người bán trả)', s: ['Hoa hồng', 'Voucher Xtra', 'Giao dịch', 'Xử lý đơn'] },
  all: { fx: 'Phí cố định / hoa hồng sàn', sv: 'Phí dịch vụ (Voucher Xtra)', tx: 'Phí xử lý giao dịch', pi: 'PiShip / phí xử lý đơn', af: 'Hoa hồng Affiliate', oth: 'Phí khác', s: ['Cố định/hoa hồng', 'Dịch vụ', 'Giao dịch', 'PiShip/xử lý đơn'] }
};
const FL = (pf = S.pf) => FEE_LABELS[pf || (ORDERS.some(o => o.pf === 'tiktok') ? 'all' : 'shopee')];
function seriesBy(f) { const out = Array(C.days).fill(0); C.ok.forEach(o => { const i = o.day - C.a; if (i >= 0 && i < out.length) out[i] += f(o); }); return out; }
function renderBiz() {
  const vv = v => { const t = short(v); const m = t.match(/^(.*?)( tr| tỷ|k)?$/); return `${m[1]}<small>${m[2] || ''} ₫</small>`; };
  const K = [
    { l: 'NMV thực nhận', v: C.net, d: P && delta(C.net, P.net), f: `${pct(C.net / C.nmv)} NMV sau phí sàn, voucher shop, Ads LF nạp`, cls: 'lead', sp: seriesBy(o => o.prodNet), c: SHOP === 'nikon' ? '#111111' : '#ffffff', tip: [['NMV', money(C.nmv)], ['− Phí sàn', money(C.fee)], ['− Voucher shop', money(C.sh)], ['− Ads LF nạp', money(C.A.paid)], ['= NMV thực nhận', money(C.net)], ...(C.cogs != null ? [['− Giá vốn (' + short(COGS_UNIT[SHOP]) + ' × ' + C.units + ')', money(C.cogs)], ['= Lợi nhuận gộp', money(C.gp) + ' · ' + pct(C.gp / (C.nmv || 1))]] : [])] },
    { l: 'NMV', v: C.nmv, d: P && delta(C.nmv, P.nmv), f: `${C.orders} đơn · ${C.units} sản phẩm · AOV ${short(C.aov)} ₫`, sp: seriesBy(o => o.v), c: 'var(--c-brand)', tip: [['NMV', money(C.nmv)], ['GMV (gồm hủy)', money(C.gmv)], ['Đơn hợp lệ', C.orders], ['Sản phẩm', C.units]] },
    { l: 'Chi phí sàn', v: C.fee, d: P && delta(C.fee, P.fee, true), f: `${pct(C.take)} NMV`, sp: seriesBy(o => o.fee), c: 'var(--c-ads)', tip: [[FL().fx, money(C.fx)], [FL().sv, money(C.sv)], [FL().tx, money(C.tx)], [FL().pi, money(C.pi)], C.af ? [FL().af, money(C.af)] : null, C.oth ? [FL().oth, money(C.oth)] : null, ['Tổng', money(C.fee) + ' · ' + pct(C.take)]].filter(Boolean) },
    { l: 'Thực thu / sản phẩm', v: C.unitNet, d: P && delta(C.unitNet, P.unitNet), f: `Giá bán TB ${short(C.asp)} ₫ · giữ lại ${pct(C.prodNet / C.nmv)}`, sp: seriesBy(o => o.prodNet), c: 'var(--c-blue)', tip: [['Giá bán TB/sp', money(C.asp)], ['Voucher shop TB/sp', money(C.units ? C.sh / C.units : 0)], ['Phí sàn TB/sp', money(C.units ? C.fee / C.units : 0)], ['Thực thu TB/sp', money(C.unitNet)]] }
  ];
  $('#biz').innerHTML = K.map((k, i) => `<div class="kpi ${k.cls || ''}" data-tip="${i}"><div class="kpi-l">${k.l}</div><div class="kpi-v">${vv(k.v)}</div>${C.days > 1 ? spark(k.sp, k.c, i) : ''}<div class="kpi-f">${badge(k.d)}<span>${k.f}</span></div></div>`).join('');
  bindTips($('#biz'), i => `<b>${K[+i].l}</b>${tipRows(K[+i].tip)}${P ? `<div class="tr muted"><span>Kỳ so sánh</span><b>${badge(K[+i].d) || '–'}</b></div>` : ''}`, '.kpi');
}

function renderWaterfall() {
  const n = C.nmv || 1;
  const steps = [
    { l: 'NMV', v: C.nmv, kind: 'base', note: 'Giá shop bán × số lượng' },
    { l: FL().fx, v: -C.fx, kind: 'fee' }, { l: FL().sv, v: -C.sv, kind: 'fee' }, { l: FL().tx, v: -C.tx, kind: 'fee' }, { l: FL().pi, v: -C.pi, kind: 'fee' }, ...(C.oth ? [{ l: FL().oth, v: -C.oth, kind: 'fee' }] : []), ...(C.af ? [{ l: FL().af, v: -C.af, kind: 'fee', note: C.affN + ' đơn qua Tiếp thị liên kết' }] : []),
    { l: 'Voucher shop', v: -C.sh, kind: 'promo' }, ...(S.pf === 'tiktok' ? [] : [{ l: 'Ads LF nạp tiền', v: -C.A.paid, kind: 'ads', note: C.A.free ? `Không gồm ${short(C.A.free)} ₫ Ads Shopee tặng` : '' }]),
    { l: 'NMV thực nhận', v: C.net, kind: 'total' },
    ...(C.cogs != null ? [{ l: 'Giá vốn (COGS)', v: -C.cogs, kind: 'cogs', note: `${short(COGS_UNIT[SHOP])} ₫ × ${C.units} sản phẩm` }, { l: 'Lợi nhuận gộp', v: C.gp, kind: 'total gp', note: `${pct(C.gp / (C.nmv || 1))} NMV · ${short(C.gp / (C.units || 1))} ₫/sản phẩm · chưa trừ thuế khoán, commission` }] : [])
  ];
  let run = C.nmv;
  $('#waterfall').innerHTML = `<div class="wf">` + steps.map((st, i) => {
    let a, b; if (st.kind === 'base' || st.kind.startsWith('total')) { a = Math.min(0, st.v); b = Math.max(0, st.v); } else { b = run; a = run + st.v; run = a; }
    const L = Math.max(0, a / n * 100), Wd = Math.max(st.v ? .6 : 0, Math.abs(b - a) / n * 100);
    return `<div class="wf-r ${st.kind}" data-tip="${i}"><div class="wf-l">${st.l}${st.note ? `<span>${esc(st.note)}</span>` : ''}</div>
      <div class="wf-track"><b style="left:${L.toFixed(2)}%;width:${Wd.toFixed(2)}%"></b></div>
      <div class="wf-v">${st.kind === 'base' || st.kind.startsWith('total') ? (st.v < 0 ? '−' : '') : '−'}${full(Math.abs(st.v))} ₫<span>${pct(Math.abs(st.v) / n)}</span></div></div>`;
  }).join('') + '</div>';
  bindTips($('#waterfall'), i => { const st = steps[+i]; return `<b>${st.l}</b>${tipRows([['Số tiền', money(Math.abs(st.v))], ['% NMV', pct(Math.abs(st.v) / n, 2)], st.note ? ['Ghi chú', esc(st.note)] : null])}`; }, '.wf-r');
  const chk = C.reconChecked;
  $('#reconChip').innerHTML = chk ? `<span class="recon-pill ${C.reconN === chk ? 'ok' : 'warn'}">${ICON.check}Đối soát ${C.reconN}/${chk} đơn khớp số Shopee</span>` : '';
  $('#reconChip').title = 'Với mỗi đơn: giá bán − voucher shop − phí sàn + tiền ship đi qua = "Doanh thu đơn hàng" Shopee báo';
}

function mcard(o) {
  // o: { icon, title, color, hero:{label, value, sub, d}, viz, rows:[{k, v, ratio, d, cls}], note }
  const rows = o.rows.map(r => `<div class="mr ${r.cls || ''}"><span class="mr-k">${r.k}</span><span class="mr-v">${r.v}</span>${r.ratio != null ? `<span class="mr-p">${r.ratio}</span>` : '<span></span>'}<span class="mr-d ${r.d ? r.d.c : ''}">${r.d ? r.d.t : ''}</span></div>`).join('');
  return `<article class="mcard" style="--c:${o.color}"><header><span class="mi">${o.icon}</span><h3>${o.title}</h3></header>
    <div class="mhero"><div><div class="mh-v">${o.hero.value}</div><div class="mh-l">${o.hero.label}</div></div>${o.hero.d ? badge(o.hero.d) : ''}</div>
    ${o.viz || ''}<div class="mrows">${rows}</div>${o.note ? `<p class="note">${o.note}</p>` : ''}</article>`;
}
function stackBar(parts) { const t = parts.reduce((s, p) => s + p.v, 0) || 1; return `<div class="stack">${parts.map(p => `<i style="width:${(p.v / t * 100).toFixed(2)}%;background:${p.c}" title="${esc(p.l)}: ${pct(p.v / t)}"></i>`).join('')}</div><div class="stack-lg">${parts.map(p => `<span><i style="background:${p.c}"></i>${esc(p.l)} ${pct(p.v / t, 0)}</span>`).join('')}</div>`; }
function renderGroups() {
  const n = C.nmv || NaN, D = (f, inv) => P ? delta(f(C), f(P), inv) : null, PT = (f, inv) => P ? ptDelta(f(C), f(P), inv) : null, rp = v => pct(v / n);
  const cards = [
    mcard({ icon: ICON.sales, title: 'Hiệu suất bán hàng', color: 'var(--c-brand)', hero: { label: 'NMV', value: money(C.nmv), d: D(x => x.nmv) },
      viz: `<div class="quad"><div><b>${C.orders}</b><span>đơn hợp lệ</span></div><div><b>${C.units}</b><span>sản phẩm</span></div><div><b>${short(C.aov)}</b><span>AOV ₫/đơn</span></div><div><b>${short(C.asp)}</b><span>giá TB ₫/sp</span></div></div>`,
      rows: [{ k: 'GMV (gồm đơn hủy)', v: money(C.gmv), d: D(x => x.gmv) }, { k: 'NMV thực nhận', v: money(C.net), ratio: rp(C.net), d: D(x => x.net) }, { k: 'Thực thu TB / sản phẩm', v: money(C.unitNet), d: D(x => x.unitNet) }, { k: 'Sản phẩm đã giao thành công', v: C.doneU + ' sp', ratio: pct(C.doneU / (C.units || 1)), d: D(x => x.doneU) }, { k: 'Sản phẩm đang giao / chờ lấy', v: C.shipU + ' / ' + C.waitU + ' sp', cls: 'dim' }, { k: 'Đơn mua ≥ 2 sản phẩm', v: C.multiN + ' đơn', ratio: pct(C.multiRate), d: PT(x => x.multiRate) }] }),
    mcard({ icon: ICON.fee, title: 'Chi phí sàn', color: 'var(--c-ads)', hero: { label: `Tổng phí sàn · ${pct(C.take)} NMV`, value: money(C.fee), d: D(x => x.fee, 1) },
      viz: stackBar([{ l: FL().s[0], v: C.fx, c: 'var(--c-ads)' }, { l: FL().s[1], v: C.sv, c: 'var(--c-warn-2)' }, { l: FL().s[2], v: C.tx, c: 'var(--c-amber)' }, { l: FL().s[3], v: C.pi, c: 'var(--label-3)' }, { l: 'Affiliate', v: C.af, c: 'var(--c-indigo)' }, { l: 'Khác', v: C.oth, c: 'var(--label-2)' }].filter(x => x.v || !['Khác', 'Affiliate'].includes(x.l))),
      rows: [{ k: FL().fx, v: money(C.fx), ratio: rp(C.fx), d: D(x => x.fx, 1) }, { k: FL().sv, v: money(C.sv), ratio: rp(C.sv), d: D(x => x.sv, 1) }, { k: FL().tx, v: money(C.tx), ratio: rp(C.tx), d: D(x => x.tx, 1) }, { k: FL().pi, v: money(C.pi), ratio: rp(C.pi), d: D(x => x.pi, 1) }, ...(C.af || (P && P.af) ? [{ k: `${FL().af} · ${C.affN} đơn`, v: money(C.af), ratio: rp(C.af), d: D(x => x.af, 1) }] : []), ...(C.oth ? [{ k: FL().oth, v: money(C.oth), ratio: rp(C.oth), d: D(x => x.oth, 1) }] : [])],
      note: [C.ttEst ? `${C.ttEst} đơn TikTok chưa quyết toán: phí là số ước tính của TikTok, sẽ tự cập nhật khi quyết toán.` : '', S.pf !== 'tiktok' && C.fxFreeN ? `${C.fxFreeN} đơn được Shopee để phí cố định ₫0 nên tỷ lệ chung thấp hơn. Ở các đơn có thu, phí cố định = ${pct(C.fxPos / C.fxBase)} giá bán sau voucher shop.` : ''].filter(Boolean).join(' ') }),
    mcard({ icon: ICON.health, title: 'Sức khỏe đơn hàng', color: 'var(--c-bad)', hero: { label: 'Tỷ lệ hủy (trên tổng đơn đặt)', value: pct(C.cxRate), d: PT(x => x.cxRate, 1) },
      note: C.cxKnown ? `Boom và hủy khi đang giao tính trên ${C.sentN} đơn đã giao cho ĐVVC (đã giao, đang giao, bị hoàn về). Hàng hoàn về vẫn tốn phí ship hai chiều.` : 'Chưa có lý do hủy trong dữ liệu — bấm ⚡ Cập nhật dữ liệu một lần để có số boom hàng.',
      viz: stackBar([{ l: 'Đã giao', v: C.doneN, c: 'var(--c-good)' }, { l: 'Đang giao', v: C.shipN, c: 'var(--c-blue)' }, { l: 'Chờ xử lý', v: C.waitN, c: 'var(--c-warn)' }, { l: 'Boom / hoàn về', v: C.boomN + C.cxShipN, c: 'var(--c-ads)' }, { l: 'Hủy trước khi gửi', v: C.cxN - C.boomN - C.cxShipN, c: 'var(--c-bad)' }]),
      rows: [{ k: 'Tổng đơn đặt', v: C.totalN + ' đơn', d: D(x => x.totalN) }, { k: 'Đơn hủy', v: C.cxN + ' đơn', ratio: pct(C.cxRate), d: D(x => x.cxN, 1) }, { k: 'Boom hàng (khách không nhận, giao thất bại)', v: C.cxKnown ? C.boomN + ' đơn · ' + short(C.boomV) + ' ₫' : '–', ratio: C.cxKnown ? pct(C.boomRate) : null, d: C.cxKnown ? D(x => x.boomN, 1) : null }, { k: 'Khách hủy khi hàng đang giao', v: C.cxKnown ? C.cxShipN + ' đơn' : '–', ratio: C.cxKnown ? pct(C.cxShipN / (C.sentN || 1)) : null, d: C.cxKnown ? D(x => x.cxShipN, 1) : null }, { k: 'Trả hàng / hoàn tiền', v: C.retN + ' đơn' + (C.refundV ? ' · hoàn ' + short(C.refundV) + ' ₫' : ''), ratio: pct(C.retRate), d: D(x => x.retN, 1) }, { k: 'Đã chốt doanh thu', v: C.finalN + ' đơn', ratio: pct(C.finalN / (C.orders || 1)) }, { k: 'Giao hỏa tốc', v: C.ok.some(o => o.exp !== null) ? C.ok.filter(o => o.exp).length + ' đơn' : '–', ratio: C.ok.some(o => o.exp !== null) ? pct(C.ok.filter(o => o.exp).length / (C.ok.filter(o => o.exp !== null).length || 1)) : null }] }),
    mcard({ icon: ICON.promo, title: 'Khuyến mãi', color: 'var(--c-indigo)', hero: { label: `Voucher shop (shop tự chi) · ${pct(C.sh / n)} NMV`, value: money(C.sh), d: D(x => x.sh, 1) },
      viz: stackBar([{ l: 'Voucher shop', v: C.sh, c: 'var(--c-indigo)' }, { l: 'Voucher sàn', v: C.pv, c: 'var(--c-teal)' }]),
      rows: [{ k: 'NMV từ Flash Sale', v: money(sum(C.ok.filter(o => o.src === 'fs'), o => o.v)), ratio: rp(sum(C.ok.filter(o => o.src === 'fs'), o => o.v)) }, { k: 'Voucher shop (shop trả)', v: money(C.sh), ratio: rp(C.sh), d: D(x => x.sh, 1) }, { k: 'Voucher & trợ giá sàn (sàn trả)', v: money(C.pv), ratio: rp(C.pv), d: D(x => x.pv) }, { k: 'Giảm giá so giá niêm yết', v: money(C.promo), ratio: rp(C.promo), d: D(x => x.promo), cls: 'dim' }],
      note: 'Giảm giá so với giá niêm yết đã nằm trong giá bán (NMV) nên không trừ thêm. Chỉ voucher shop là chi phí.' }),
    mcard({ icon: ICON.ads, title: 'Marketing & Ads', color: 'var(--c-blue)', hero: { label: `Tổng chi phí Ads chạy · trong đó LF nạp ${money(C.A.paid)} (${pct(C.A.paid / n)} NMV)`, value: money(C.A.cost), d: D(x => x.A.cost, 1) },
      viz: stackBar([{ l: 'Ads LF nạp', v: C.A.paid, c: 'var(--c-blue)' }, { l: 'Ads Shopee tặng', v: C.A.free, c: 'var(--c-good)' }]),
      rows: [{ k: 'Ads LF nạp tiền', v: money(C.A.paid), ratio: rp(C.A.paid), d: D(x => x.A.paid, 1) }, { k: 'Ads Shopee tặng (nhiệm vụ)', v: money(C.A.free), ratio: rp(C.A.free), d: D(x => x.A.free), cls: 'dim' }, { k: 'Doanh số từ Ads', v: money(C.A.gmv), ratio: rp(C.A.gmv), d: D(x => x.A.gmv) }, { k: 'ROAS (doanh số ÷ chi phí)', v: C.A.cost ? num2(C.A.gmv / C.A.cost) : '–' }, { k: 'Sản phẩm bán qua Ads', v: C.adsUnits + ' sp', ratio: pct(C.adsUnits / (C.units || 1)), d: D(x => x.adsUnits) }, { k: 'Sản phẩm tự nhiên', v: C.organicUnits + ' sp', ratio: pct(C.organicUnits / (C.units || 1)), d: D(x => x.organicUnits) }],
      note: 'Chỉ phần Ads LF nạp tiền mới trừ vào NMV thực nhận. Voucher shop nằm ở thẻ Khuyến mãi.' }),
    reviewMiniCard()
  ];
  if (S.pf === 'tiktok') { // Ads và đánh giá hiện chỉ lấy từ Shopee → không hiện số 0 gây hiểu nhầm
    const na = (icon, title, color, txt) => `<article class="mcard na" style="--c:${color}"><header><span class="mi">${icon}</span><h3>${title}</h3></header><p class="mcard-na">${txt}</p></article>`;
    cards[4] = na(ICON.ads, 'Marketing & Ads', 'var(--c-blue)', 'Chưa kết nối TikTok Ads. Số Ads ở dashboard hiện chỉ là Shopee Ads — chọn "Tất cả" hoặc "Shopee" để xem.');
    cards[5] = na(ICON.star, 'Khách hàng', 'var(--c-amber)', 'Chưa lấy đánh giá TikTok Shop. Đánh giá hiện có là của Shopee — chọn "Tất cả" hoặc "Shopee" để xem.');
  }
  $('#groups').innerHTML = cards.join('');
}
function reviewMiniCard() {
  const rv = REVIEWS.filter(r => r.day >= S.from && r.day <= S.to), avg = rv.length ? sum(rv, r => r.star) / rv.length : NaN;
  const delivered = C.doneN, rate = delivered ? Math.min(1, rv.length / delivered) : NaN;
  return mcard({ icon: ICON.star, title: 'Khách hàng', color: 'var(--c-amber)', hero: { label: `${rv.length} đánh giá trong kỳ`, value: isFinite(avg) ? `${star1(avg)} <small>/ 5 ★</small>` : '—' },
    viz: `<div class="stars-row">${[5, 4, 3, 2, 1].map(s => { const c = rv.filter(r => r.star === s).length; return `<div><span>${s}★</span><i><b style="width:${rv.length ? c / rv.length * 100 : 0}%"></b></i><em>${c}</em></div>`; }).join('')}</div>`,
    rows: [{ k: 'Tỷ lệ đánh giá / đơn đã giao', v: isFinite(rate) ? pct(rate, 0) : '–' }, { k: 'Đánh giá có nội dung', v: rv.filter(r => r.text.trim()).length + ' / ' + rv.length }, { k: 'Shop đã phản hồi', v: rv.filter(r => r.replied).length + ' / ' + rv.length }, { k: 'Đơn mua ≥ 2 sản phẩm', v: pct(C.multiRate) }, { k: 'Sản phẩm trung bình / đơn', v: num2(C.upo) + ' sp' }] });
}

/* Kế hoạch kệ 3 tầng (bảng target): kệ/tháng, giá sàn 315.000₫, thực thu mục tiêu 189.051₫/kệ */
const PLAN = { months: { '2026-11': 95, '2026-12': 300, '2027-01': 555, '2027-02': 333, '2027-03': 400, '2027-04': 480, '2027-05': 537 }, floor: 315000, netUnit: 189051 };
function planUnits(a, b) { // kế hoạch kệ trong khoảng ngày, chia đều theo ngày của từng tháng
  let u = 0; for (let k = a; k <= b; k++) { const d = keyToDate(k), ym = d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1), n = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); u += (PLAN.months[ym] || 0) / n; } return u;
}
function renderTarget() {
  const UW = SHOP === 'lf' ? 'kệ' : 'sp', key = 'lf-target-' + (SHOP === 'lf' ? '' : SHOP + '-') + S.from + '-' + S.to, manual = +(store.get(key) || 0), t = todayKey();
  // only days covered by the plan (T11/2026–T5/2027) are compared with the plan
  const inPlan = k => { if (SHOP !== 'lf') return false; const d = keyToDate(k); return !!PLAN.months[d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1)]; };
  // a range that ends today runs to the end of this month, so the plan is the whole month and the projection is month-end
  const endK = S.to === t ? monthEnd(monthKey(t)) : S.to;
  let pa = null, pb = null; for (let k = S.from; k <= endK; k++) if (inPlan(k)) { if (pa === null) pa = k; pb = k; }
  const hasPlan = pa !== null && !manual, a = hasPlan ? pa : S.from, b = hasPlan ? pb : S.to;
  const R = (a === S.from && b === S.to) ? C : agg(a, Math.min(b, t));
  const pu = hasPlan ? planUnits(a, b) : 0, tgtU = Math.round(pu), tgt = manual || Math.round(pu * PLAN.floor);
  const live = t >= a && t <= b, last = Math.min(b, t), elapsed = Math.max(1, last - a + 1), days = b - a + 1;
  const fut = t < a, projU = live ? R.units / elapsed * days : R.units, proj = live ? R.nmv / elapsed * days : R.nmv;
  const rate = tgt ? R.nmv / tgt : 0, rateU = tgtU ? R.units / tgtU : 0, puToDate = hasPlan && live ? planUnits(a, last) : pu;
  const netU = R.units ? (R.nmv - R.fee - R.sh - R.A.paid) / R.units : 0;
  const clipped = hasPlan && (a !== S.from || b !== S.to);
  const sub = hasPlan ? `Kế hoạch ${full(tgtU)} ${UW} × giá sàn ${short(PLAN.floor)} ₫ = ${short(tgt)} ₫${clipped ? ` · chỉ tính ${dmy(a)} – ${dmy(b)} (trong kỳ kế hoạch)` : ''}` : manual ? 'Đang dùng mục tiêu NMV nhập tay' : (SHOP === 'lf' ? 'Ngoài kỳ kế hoạch T11/2026–T5/2027' : 'Shop này chưa có bảng kế hoạch') + ' · nhập mục tiêu NMV vào ô bên phải';
  const tiles = [
    `<div><b>${full(R.units)}${tgtU ? ' / ' + full(tgtU) : ''} ${UW}</b><span>${tgtU ? 'Đã bán / kế hoạch' : 'Đã bán'}${live && hasPlan ? ` · tiến độ đến hôm nay ${full(Math.round(puToDate))} ${UW}` : ''}</span></div>`,
    `<div><b>${short(R.nmv)} ₫</b><span>Net GMV${tgt ? ' · ' + pct(rate, 0) + ' của ' + short(tgt) + ' ₫' : ''}</span></div>`,
    live && !fut ? `<div><b>${full(Math.round(projU))} ${UW} · ${short(proj)} ₫</b><span>Dự phóng cuối kỳ${tgtU ? ' · ' + pct(projU / tgtU, 0) + ' kế hoạch' : ''}</span></div>`
      : `<div><b class="${tgtU && R.units < tgtU ? 'bad' : 'good'}">${tgtU ? (R.units >= tgtU ? '+' : '−') + full(Math.abs(tgtU - R.units)) + ' ' + UW : '—'}</b><span>${tgtU ? (R.units >= tgtU ? 'Vượt kế hoạch' : 'Thiếu so với kế hoạch') : 'Chênh lệch kế hoạch'}</span></div>`,
    `<div><b class="${SHOP === 'lf' && R.units && netU < PLAN.netUnit ? 'bad' : ''}">${R.units ? short(netU) + ' ₫' : '—'}</b><span>Thực về/${UW} (sau phí sàn, voucher, Ads)${SHOP === 'lf' ? ' · KH ' + short(PLAN.netUnit) + ' ₫' : ''}</span></div>`,
    tgtU && live ? `<div><b>${full(Math.max(0, Math.ceil((tgtU - R.units) / Math.max(1, b - t + 1))))} ${UW}/ngày</b><span>Cần bán mỗi ngày còn lại đến ${dmy(b)} (${b - t + 1} ngày, gồm hôm nay)</span></div>` : ''
  ];
  $('#targetCard').innerHTML = `<div class="card-h"><div><h3>${SHOP === 'lf' ? 'Mục tiêu theo kế hoạch' : 'Mục tiêu NMV'}</h3><p class="card-sub">${sub}</p></div>
    <label class="target-input"><input id="targetInput" inputmode="numeric" placeholder="${tgtU ? 'Theo kế hoạch: ' + full(Math.round(pu * PLAN.floor)) : 'Nhập mục tiêu, VD 30.000.000'}" value="${manual ? full(manual) : ''}" aria-label="Mục tiêu NMV"></label></div>
    <div class="ring-row"><div class="ring" style="--p:${Math.min(100, (tgtU ? rateU : rate) * 100).toFixed(1)}"><b>${tgtU ? pct(rateU, 0) : tgt ? pct(rate, 0) : '—'}</b><span>${tgtU ? UW + ' đã đạt' : 'NMV đã đạt'}</span></div>
    <div class="target-meta">${tiles.join('')}</div></div>`;
  $('#targetInput').addEventListener('change', e => { const v = +String(e.target.value).replace(/\D/g, ''); if (v) store.set(key, v); else store.del(key); renderTarget(); });
}

/* ===== KPI P&L kệ 3 tầng (bảng kế hoạch T11/2026–T5/2027) ===== */
const KPI_M = ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05'];
const KPI_PLAN = {
  units: [95, 300, 555, 333, 400, 480, 537],
  fx: [3944115, 12455100, 23041935, 13825161, 16606800, 19928160, 22294629],
  tx: [1795500, 5670000, 10489500, 6293700, 7560000, 9072000, 10149300],
  sv: [1556100, 4914000, 9090900, 5454540, 6552000, 7862400, 8796060],
  aff: [2992500, 9450000, 17482500, 10489500, 12600000, 15120000, 16915500],
  pi: [479940, 1515600, 2803860, 1682316, 2020800, 2424960, 2712924],
  ads: [1197000, 3780000, 6993000, 4195800, 5040000, 6048000, 6766200]
};
const COGS_UNIT = { lf: 185000 }; // giá vốn 1 sản phẩm theo shop
const KPI_LIST = 700000, KPI_TAX = 20000000, KPI_COM = 0.03;
let KPI_SEL = null, PROJ = null, PROJ_SC = null;
function kpiPlan(i) { // i = index tháng, hoặc 'all'
  const ix = i === 'all' ? KPI_M.map((_, j) => j) : [i], g = k => ix.reduce((s, j) => s + KPI_PLAN[k][j], 0);
  const u = g('units'), nmv = u * PLAN.floor, fee = g('fx') + g('tx') + g('sv') + g('aff') + g('pi'), ads = g('ads'), tax = KPI_TAX * ix.length;
  const netRev = nmv - fee - ads, com = Math.round(netRev * KPI_COM);
  const cogs = u * COGS_UNIT.lf;
  return { cogs, profitC: netRev - com - tax - cogs, u, gmv: u * KPI_LIST, nmv, fx: g('fx'), tx: g('tx'), sv: g('sv'), aff: g('aff'), pi: g('pi'), fee, ads, sh: 0, feeAds: fee + ads, tax, netRev, com, profit: netRev - com - tax };
}
function kpiActual(a, b) {
  const R = agg(a, b), gmv = sum(R.ok, o => ((LIST[o.sku] || {}).list || KPI_LIST) * o.q), ads = R.A.paid;
  const netRev = R.nmv - R.fee - R.sh - ads, com = Math.round(netRev * KPI_COM), months = new Set(); for (let k = a; k <= b; k += 28) months.add(monthKey(k)); months.add(monthKey(b));
  const tax = KPI_TAX * months.size;
  const cogs = R.units * COGS_UNIT.lf;
  return { cogs, profitC: netRev - com - tax - cogs, u: R.units, gmv, nmv: R.nmv, fx: R.fx, tx: R.tx, sv: R.sv, aff: R.af, pi: R.pi, fee: R.fee, ads, sh: R.sh, feeAds: R.fee + R.sh + ads, tax, netRev, com, profit: netRev - com - tax, orders: R.orders };
}
function kpiCharts(i, all, t) {
  const ms = KPI_M.map(m => isoToKey(m + '-01')), act = ms.map((a, j) => t >= a ? kpiActual(a, Math.min(monthEnd(monthKey(a)), t)) : null);
  colChart($('#kpiAllChart'), { labels: KPI_M.map(m => 'T' + +m.slice(5)), series: [{ vals: KPI_PLAN.units, color: 'var(--fill-3, #c9c9c9)' }, { vals: act.map(x => x ? x.u : 0), color: 'var(--c-brand)' }], grouped: true,
    lines: [{ vals: KPI_M.map((_, j) => kpiPlan(j).netRev), color: 'var(--label-2)', dash: '5 4', width: 1.8 }, { vals: act.map(x => x ? x.netRev : null), color: 'var(--c-blue)' }],
    yFmt: full, y2Fmt: short, barLabels: false, height: 240, every: 1, active: all ? null : i, aria: 'Kệ và Net Revenue kế hoạch so với thực tế theo tháng',
    tipFn: j => { const p = kpiPlan(j), a = act[j]; return `<b>Tháng ${KPI_M[j].slice(5)}/${KPI_M[j].slice(0, 4)}</b>` + tipRows([['Kệ KH / thực tế', `${full(p.u)} / ${a ? full(a.u) : '–'}`, 'var(--c-brand)'], ['Net GMV KH / thực tế', `${short(p.nmv)} / ${a ? short(a.nmv) : '–'}`], ['Net Revenue KH / thực tế', `${short(p.netRev)} / ${a ? short(a.netRev) : '–'}`, 'var(--c-blue)'], ['Profit KH / thực tế', `${short(p.profit)} / ${a ? short(a.profit) : '–'}`]]) + '<div class="tr muted"><span>Bấm để xem tháng này</span></div>'; },
    onClick: j => { KPI_SEL = j; renderKpi(); }, noHint: true });
  let labels, bars, cumA, cumP, tips;
  if (all) {
    labels = KPI_M.map(m => 'T' + +m.slice(5)); bars = act.map(x => x ? x.u : 0); let s1 = 0, s2 = 0;
    cumA = act.map(x => x ? (s1 += x.u) : null); cumP = KPI_PLAN.units.map(u => (s2 += u)); tips = labels.map((l, j) => 'Tháng ' + KPI_M[j].slice(5) + '/' + KPI_M[j].slice(0, 4));
    $('#kpiOneTitle').textContent = 'Lũy kế cả kỳ · kệ';
  } else {
    const a = isoToKey(KPI_M[i] + '-01'), e = monthEnd(monthKey(a)), nd = e - a + 1, per = KPI_PLAN.units[i] / nd; labels = []; bars = []; cumA = []; cumP = []; tips = [];
    const byDay = {}; ORDERS.forEach(o => { if (!o.cx && o.day >= a && o.day <= e) byDay[o.day] = (byDay[o.day] || 0) + o.q; });
    let c = 0; for (let d = a; d <= e; d++) { labels.push(String(keyToDate(d).getUTCDate())); bars.push(byDay[d] || 0); c += byDay[d] || 0; cumA.push(d <= t ? c : null); cumP.push(Math.round(per * (d - a + 1) * 10) / 10); tips.push(dmy(d)); }
    $('#kpiOneTitle').textContent = `Tháng ${+KPI_M[i].slice(5)}/${KPI_M[i].slice(0, 4)} · kệ theo ngày`;
  }
  colChart($('#kpiOneChart'), { labels, series: [{ vals: bars, color: 'var(--c-brand)' }], lines: [{ vals: cumP, color: 'var(--label-2)', dash: '5 4', width: 1.8 }, { vals: cumA, color: 'var(--c-blue)' }],
    yFmt: full, y2Fmt: full, barLabel: full, height: 240, aria: 'Kệ bán và lũy kế so với kế hoạch',
    tipFn: j => `<b>${tips[j]}</b>` + tipRows([['Kệ bán', full(bars[j]), 'var(--c-brand)'], ['Lũy kế thực tế', cumA[j] != null ? full(cumA[j]) : '–', 'var(--c-blue)'], ['Lũy kế kế hoạch', full(Math.round(cumP[j]))], cumA[j] != null ? ['Chênh lệch', (cumA[j] - cumP[j] >= 0 ? '+' : '') + full(Math.round(cumA[j] - cumP[j])) + ' kệ'] : null]) });
}
function renderKpi() {
  const el = $('#kpiCard'); if (!el) return;
  if (SHOP !== 'lf') { el.innerHTML = ''; return; }
  const t = todayKey(), curM = KPI_M.indexOf(keyToISO(t).slice(0, 7));
  if (KPI_SEL === null) KPI_SEL = curM >= 0 ? curM : 0;
  const all = KPI_SEL === 'all', i = KPI_SEL;
  const a = all ? isoToKey(KPI_M[0] + '-01') : isoToKey(KPI_M[i] + '-01');
  const mEnd = all ? monthEnd(monthKey(isoToKey(KPI_M[6] + '-01'))) : monthEnd(monthKey(a));
  const b = Math.min(mEnd, t), live = t >= a && t < mEnd, el2 = Math.max(1, b - a + 1), span = mEnd - a + 1;
  const P_ = kpiPlan(i), A_ = t >= a ? kpiActual(a, b) : null, f = live ? span / el2 : 1;
  const rows = [
    ['Sản lượng bán (kệ)', 'u', 'n', 'up'], ['GMV niêm yết', 'gmv', 'm', 'up'], ['Doanh thu thực tế (Net GMV)', 'nmv', 'm', 'up', 'b'],
    ['Phí cố định sàn', 'fx', 'm', 'dn', 's'], ['Phí xử lý giao dịch', 'tx', 'm', 'dn', 's'], ['Phí dịch vụ (gói Voucher Xtra)', 'sv', 'm', 'dn', 's'],
    ['Hoa hồng Affiliate (10%)', 'aff', 'm', 'dn', 's'], ['Phí hạ tầng / PiShip', 'pi', 'm', 'dn', 's'], ['Tổng chi phí sàn', 'fee', 'm', 'dn', 'b'],
    ['Voucher shop', 'sh', 'm', 'dn', 's'], ['Chi phí quảng cáo (LF nạp)', 'ads', 'm', 'dn', 's'], ['Tổng chi phí sàn & Ads', 'feeAds', 'm', 'dn', 'b'],
    ['Thuế khoán', 'tax', 'm', 'dn', 's'], ['Doanh thu thuần thực về (Net Revenue)', 'netRev', 'm', 'up', 'hl'], ['Commission (3%)', 'com', 'm', 'dn', 's'],
    ['Profit (chưa gồm COGS)', 'profit', 'm', 'up', 'hl'], ['Giá vốn hàng bán (COGS 185k/kệ)', 'cogs', 'm', 'dn', 's'], ['Lợi nhuận sau COGS', 'profitC', 'm', 'up', 'hl2']
  ];
  const fmt = (v, k) => v == null ? '<span class="muted">chưa có</span>' : k === 'n' ? full(v) : full(v);
  const proj = (k, v) => v == null ? null : (k === 'tax' ? v : k === 'com' ? null : v * f);
  let projNet = A_ ? (A_.netRev) * f : 0; const projProfit = A_ ? projNet - projNet * KPI_COM - A_.tax : 0, projProfitC = A_ ? projProfit - A_.cogs * f : 0;
  const body = rows.map(([l, k, ty, dir, cls]) => {
    const pv = P_[k], av = A_ ? A_[k] : null; let pj = A_ ? proj(k, av) : null;
    if (k === 'com' && A_) pj = Math.round(projNet * KPI_COM); if (k === 'profit' && A_) pj = projProfit; if (k === 'profitC' && A_) pj = projProfitC; if (k === 'netRev' && A_) pj = projNet;
    const cmp = live ? pj : av, r = pv && cmp != null ? cmp / pv : null;
    const good = r == null || k === 'cogs' ? '' : (dir === 'up' ? r >= 1 : r <= 1) ? 'good' : 'bad';
    const rTxt = r == null || !pv ? '–' : ((k === 'profit' || k === 'profitC') && pv < 0) ? (cmp >= pv ? '<span class="good">tốt hơn</span>' : '<span class="bad">kém hơn</span>') : `<span class="${good}">${pct(r, 0)}</span>`;
    return `<tr class="${cls || ''}"><td>${l}</td><td class="r">${fmt(pv, ty)}</td><td class="r">${A_ ? fmt(av, ty) : '–'}</td>${live ? `<td class="r">${pj == null ? '–' : fmt(Math.round(pj), ty)}</td>` : ''}<td class="r">${rTxt}</td></tr>`;
  }).join('');
  const ratio = A_ && A_.nmv ? A_.netRev / A_.nmv : null, unitNet = A_ && A_.u ? A_.netRev / A_.u : null;
  const opts = KPI_M.map((m, j) => `<option value="${j}"${j === i ? ' selected' : ''}>Tháng ${+m.slice(5)}/${m.slice(0, 4)}</option>`).join('') + `<option value="all"${all ? ' selected' : ''}>Tổng lũy kế T11/2026–T5/2027</option>`;
  el.innerHTML = `<div class="card-h"><div><h3>KPI kế hoạch kệ 3 tầng</h3><p class="card-sub">Bảng KPI so với thực tế Shopee${live ? ` · thực tế đến ${dmy(b)}, dự phóng = thực tế ÷ ${el2} ngày × ${span} ngày` : ''}. % đạt ${live ? 'tính theo dự phóng' : 'tính theo thực tế'}.</p></div>
    <label class="target-input"><select id="kpiSel" aria-label="Chọn tháng KPI">${opts}</select></label></div>
    <div class="kpi-mini"><div><b>${A_ ? full(A_.u) : 0} / ${full(P_.u)}</b><span>Kệ thực tế / kế hoạch</span></div>
      <div><b>${unitNet != null ? short(unitNet) + ' ₫' : '—'}</b><span>Thực về TB/kệ · KH ${short(PLAN.netUnit)} ₫</span></div>
      <div><b>${ratio != null ? pct(ratio) : '—'}</b><span>Biên thực thu / Net GMV · KH 60,02%</span></div>
      <div><b class="${A_ && (live ? projProfitC : A_.profitC) >= P_.profitC ? 'good' : 'bad'}">${A_ ? short(live ? projProfitC : A_.profitC) + ' ₫' : '—'}</b><span>${live ? 'Lợi nhuận sau COGS dự phóng' : 'Lợi nhuận sau COGS'} · KH ${short(P_.profitC)} ₫ · trước COGS ${A_ ? short(live ? projProfit : A_.profit) : '—'} ₫</span></div></div>
    <div class="cards-2 kpi-charts"><div><h4>Cả kỳ kế hoạch · theo tháng</h4><div class="chart" id="kpiAllChart"></div><div class="legend"><span><i class="lg-bar" style="--c:var(--fill-3, #c9c9c9)"></i>Kệ kế hoạch</span><span><i class="lg-bar" style="--c:var(--c-brand)"></i>Kệ thực tế</span><span><i class="lg-line lg-dash" style="--c:var(--label-2)"></i>Net Revenue KH</span><span><i class="lg-line" style="--c:var(--c-blue)"></i>Net Revenue thực tế (₫, trục phải)</span></div></div>
      <div><h4 id="kpiOneTitle"></h4><div class="chart" id="kpiOneChart"></div><div class="legend"><span><i class="lg-bar" style="--c:var(--c-brand)"></i>Kệ bán</span><span><i class="lg-line lg-dash" style="--c:var(--label-2)"></i>Lũy kế kế hoạch</span><span><i class="lg-line" style="--c:var(--c-blue)"></i>Lũy kế thực tế (trục phải)</span></div></div></div>
    <div class="tbl-scroll"><table class="kpitable"><thead><tr><th>Hạng mục</th><th class="r">Kế hoạch</th><th class="r">Thực tế</th>${live ? '<th class="r">Dự phóng</th>' : ''}<th class="r">% đạt</th></tr></thead><tbody>${body}</tbody></table></div>
    <p class="card-sub" style="margin-top:10px">Thực tế: Phí dịch vụ Shopee gộp gói Voucher Xtra; hoa hồng Affiliate lấy theo từng đơn từ Shopee. Ads tính phần LF nạp (không gồm Ads Shopee tặng). Net Revenue thực tế đã trừ thêm voucher shop. Thuế khoán 20 tr/tháng. Giá vốn 185.000 ₫/kệ × số kệ bán.</p>`;
  kpiCharts(i, all, t);
  $('#kpiSel').addEventListener('change', e => { KPI_SEL = e.target.value === 'all' ? 'all' : +e.target.value; renderKpi(); });
}
function renderChannels() {
  const hasTT = ORDERS.some(o => o.pf === 'tiktok'), by = pf => C.ok.filter(o => o.pf === pf), tot = C.nmv || 0;
  const rows = [['Shopee', 'shopee', true], ['TikTok Shop', 'tiktok', hasTT], ['Lazada', '', false], ['Website', '', false]];
  $('#channelCard').innerHTML = `<div class="card-h"><div><h3>Thị phần theo kênh</h3><p class="card-sub">NMV · tổng ${short(tot)} ₫${S.pf ? ' · đang lọc ' + (S.pf === 'tiktok' ? 'TikTok Shop' : 'Shopee') : ''}</p></div></div>` +
    rows.map(([nm, pf, on]) => { const os = on ? by(pf) : [], v = sum(os, o => o.v), r = tot ? v / tot : 0;
      return `<div class="ch-row ${on ? '' : 'na'}" ${on ? `data-pf="${pf}" title="Bấm để lọc ${nm}" style="cursor:pointer"` : ''}><span>${nm}</span><div class="bar"><b style="width:${(r * 100).toFixed(1)}%"></b></div><span class="v">${on ? `${pct(r)} · ${short(v)} ₫ · ${os.length} đơn` : 'Chưa kết nối'}</span></div>`; }).join('') +
    `<p class="foot-note">NMV = giá shop bán × số lượng, đơn hợp lệ, cùng định nghĩa cho mọi kênh.${hasTT ? ' TikTok: phí sàn chỉ có sau khi TikTok quyết toán; trước đó dùng thu nhập ước tính.' : ''}</p>`;
  $$('#channelCard [data-pf]').forEach(r => r.addEventListener('click', () => setPf(S.pf === r.dataset.pf ? '' : r.dataset.pf)));
}

/* ---------- sales ---------- */
const dayTip = (title, os, ads) => {
  const ok = os.filter(o => !o.cx), nmv = sum(ok, o => o.v), q = sum(ok, o => o.q), net = sum(ok, o => o.prodNet), fee = sum(ok, o => o.fee);
  return `<b>${title}</b>` + tipRows([['NMV', money(nmv), 'var(--c-brand)'], ['GMV', money(sum(os, o => o.gv))], ['Đơn hợp lệ / hủy', `${ok.length} / ${os.length - ok.length}`], ['Sản phẩm', q], ['Phí sàn', money(fee) + (nmv ? ' · ' + pct(fee / nmv) : '')], ['Thực thu sản phẩm', money(net)],
    ads && (ads.cost || ads.imp) ? ['Chi phí Ads', money(ads.cost) + (ads.free ? ` (tặng ${short(ads.free)})` : ''), 'var(--c-ads)'] : null]);
};
function renderDaily() {
  const n = C.days, g = S.grain || (n > 400 ? 'month' : n > 120 ? 'week' : 'day');
  $$('#dailyMetric button').forEach(b => b.classList.toggle('on', b.dataset.m === g));
  const keyOf = d => g === 'day' ? d : g === 'week' ? d - ((keyToDate(d).getUTCDay() + 6) % 7) : monthStart(monthKey(d));
  const starts = []; for (let d = C.a; d <= C.b; d++) { const k = keyOf(d); if (!starts.length || starts[starts.length - 1] !== k) starts.push(k); }
  const idx = new Map(starts.map((k, i) => [k, i])), B = starts.length;
  const units = Array(B).fill(0), nmv = Array(B).fill(0), gmv = Array(B).fill(0), cost = Array(B).fill(0), buckets = Array.from({ length: B }, () => []), adsB = Array.from({ length: B }, () => ({ cost: 0, free: 0, imp: 0 }));
  C.os.forEach(o => { const i = idx.get(keyOf(o.day)); if (i == null) return; buckets[i].push(o); gmv[i] += o.gv; if (!o.cx) { units[i] += o.q; nmv[i] += o.v; } });
  C.ads.forEach(r => { const i = idx.get(keyOf(r.day)); if (i == null) return; cost[i] += r.cost; adsB[i].cost += r.cost; adsB[i].free += r.free; adsB[i].imp += r.imp; });
  const lab = k => g === 'month' ? monthLabel(monthKey(k)) : dm(k);
  const title = (k, i) => g === 'day' ? dmy(k) : g === 'week' ? `Tuần ${dm(Math.max(k, C.a))} – ${dm(Math.min(k + 6, C.b))}` : monthLabel(monthKey(k));
  colChart($('#dailyChart'), { onClick: i => focusBucket(keyOf, starts[i]), labels: starts.map(lab), series: [{ vals: units, color: 'var(--c-brand)' }],
    lines: [{ vals: nmv, color: 'var(--c-blue)' }, { vals: gmv, color: 'var(--label-2)', dash: '5 4', width: 1.8 }, { vals: cost, color: 'var(--c-ads)' }],
    yFmt: full, barLabel: v => full(v), y2Fmt: short, height: 290, aria: 'Sản phẩm bán, NMV, GMV và Ads theo ' + { day: 'ngày', week: 'tuần', month: 'tháng' }[g],
    tipFn: i => dayTip(title(starts[i], i), buckets[i], adsB[i]) });
  $('#dailyLegend').innerHTML = `<span><i class="lg-bar" style="--c:var(--c-brand)"></i>Cột: sản phẩm bán (trục trái)</span><span><i class="lg-line" style="--c:var(--c-blue)"></i>NMV</span><span><i class="lg-line lg-dash" style="--c:var(--label-2)"></i>GMV (gồm đơn hủy)</span><span><i class="lg-line" style="--c:var(--c-ads)"></i>Chi phí Ads (đường: ₫, trục phải)</span>`;
  $('#dailyNote').textContent = { day: 'Theo ngày', week: 'Theo tuần (thứ 2 – CN)', month: 'Theo tháng' }[g] + ' · số trên đầu cột là sản phẩm bán';
  $('#dailyTitle').textContent = 'Doanh số theo ' + { day: 'ngày', week: 'tuần', month: 'tháng' }[g];
}
/* ---------- màu sắc (LF: Trắng / Xanh lá …) ---------- */
const COLOR_C = { 'Trắng': '#cdbfae', 'Xanh lá': 'var(--c-teal)', 'Xanh dương': 'var(--c-blue)', 'Đen': 'var(--label-2)', 'Xám': '#a9a3b5', 'Hồng': 'var(--c-indigo)', 'Vàng': 'var(--c-amber)' };
const COLOR_EXTRA = ['var(--c-ads)', 'var(--c-indigo)', 'var(--c-blue)', '#a9a3b5'];
const colorName = t => { t = String(t || '').normalize('NFC').trim().toLowerCase(); if (!t) return 'Không rõ'; return t.charAt(0).toUpperCase() + t.slice(1); };
function colorLines(os) {
  // mỗi dòng sản phẩm (không tính quà tặng) -> { color, units, v, o }
  const skuColor = {}; CATALOG.forEach(l => (l[6] || []).forEach(m => { if (m[2] && m[1]) skuColor[m[2]] = m[1]; }));
  const out = [];
  os.forEach(o => {
    const ls = (o.lines || []).filter(l => !l.gift);
    if (ls.length) ls.forEach(l => out.push({ color: colorName((MIDX[l.mid] || {}).mname || skuColor[l.eff] || skuColor[l.master] || ''), units: l.units, v: l.v, o }));
    else { const parts = String(o.m || '').split('/'); out.push({ color: colorName(parts.length === 1 ? parts[0] : ''), units: o.q, v: o.v, o }); }
  });
  return out;
}
function renderColors() {
  const card = $('#colorCard'); if (!card) return; card.hidden = SHOP !== 'lf'; if (card.hidden) return;
  const L = colorLines(C.ok), totU = sum(L, l => l.units) || 1, totV = sum(L, l => l.v) || 1;
  const by = new Map(); L.forEach(l => { if (!by.has(l.color)) by.set(l.color, { u: 0, v: 0, n: new Set() }); const x = by.get(l.color); x.u += l.units; x.v += l.v; x.n.add(l.o.sn); });
  const names = [...by.keys()].sort((a, b) => by.get(b).u - by.get(a).u); let ex = 0;
  const col = k => COLOR_C[k] || COLOR_EXTRA[ex++ % COLOR_EXTRA.length], cmap = {}; names.forEach(k => cmap[k] = col(k));
  if (!L.length) { $('#colorDonut').innerHTML = ''; $('#colorTable').innerHTML = '<p class="empty-note">Chưa có đơn trong khoảng này.</p>'; $('#colorChart').innerHTML = ''; $('#colorLegend').innerHTML = ''; return; }
  const parts = names.map(k => ({ l: k, v: by.get(k).u, c: cmap[k] }));
  donut($('#colorDonut'), parts, String(totU), 'sản phẩm', p => { const x = by.get(p.l); return `<b>${esc(p.l)}</b>` + tipRows([['Sản phẩm', `${x.u} · ${pct(x.u / totU)}`], ['NMV', `${money(x.v)} · ${pct(x.v / totV)}`], ['Đơn có màu này', x.n.size], ['Giá bán TB/sp', money(x.v / (x.u || 1))]]); });
  $('#colorTable').innerHTML = `<table><thead><tr><th>Màu</th><th class="r">SP</th><th class="r">% SP</th><th class="r">NMV</th><th class="r">% NMV</th></tr></thead><tbody>` +
    names.map(k => { const x = by.get(k); return `<tr><td><span class="dot" style="background:${cmap[k]}"></span>${esc(k)}</td><td class="r"><b>${x.u}</b></td><td class="r">${pct(x.u / totU)}</td><td class="r">${short(x.v)} ₫</td><td class="r">${pct(x.v / totV)}</td></tr>`; }).join('') + '</tbody></table>';
  // theo thời gian: cột chồng số sản phẩm mỗi màu
  const n = C.days, g = S.colorGrain || (n > 400 ? 'month' : n > 120 ? 'week' : 'day');
  $$('#colorGrain button').forEach(b => b.classList.toggle('on', b.dataset.m === g));
  const keyOf = d => g === 'day' ? d : g === 'week' ? d - ((keyToDate(d).getUTCDay() + 6) % 7) : monthStart(monthKey(d));
  const starts = []; for (let d = C.a; d <= C.b; d++) { const k = keyOf(d); if (!starts.length || starts[starts.length - 1] !== k) starts.push(k); }
  const idx = new Map(starts.map((k, i) => [k, i])), B = starts.length, M = {}, V = {}; names.forEach(k => { M[k] = Array(B).fill(0); V[k] = Array(B).fill(0); });
  L.forEach(l => { const i = idx.get(keyOf(l.o.day)); if (i == null) return; M[l.color][i] += l.units; V[l.color][i] += l.v; });
  const lab = k => g === 'month' ? monthLabel(monthKey(k)) : dm(k);
  const title = k => g === 'day' ? dmy(k) : g === 'week' ? `Tuần ${dm(Math.max(k, C.a))} – ${dm(Math.min(k + 6, C.b))}` : monthLabel(monthKey(k));
  const tot = starts.map((_, i) => names.reduce((s, k) => s + M[k][i], 0));
  colChart($('#colorChart'), { onClick: i => focusBucket(keyOf, starts[i]), labels: starts.map(lab), series: names.map(k => ({ vals: M[k], color: cmap[k] })), yFmt: full, barLabel: v => full(v), height: 250,
    aria: 'Sản phẩm bán theo màu', tipFn: i => `<b>${title(starts[i])}</b>` + tipRows(names.filter(k => M[k][i]).map(k => [k, `${M[k][i]} sp · ${pct(M[k][i] / (tot[i] || 1), 0)} · ${short(V[k][i])} ₫`, cmap[k]]).concat([['Tổng', tot[i] + ' sp']])) });
  $('#colorLegend').innerHTML = names.map(k => `<span><i class="lg-bar" style="--c:${cmap[k]}"></i>${esc(k)}</span>`).join('') + '<span>Cột chồng: số sản phẩm mỗi màu</span>';
  const first = {}; ORDERS.filter(o => !o.cx).forEach(o => colorLines([o]).forEach(l => { if (!first[l.color] || o.day < first[l.color]) first[l.color] = o.day; }));
  $('#colorNote').textContent = 'Tỷ trọng sản phẩm bán và NMV của từng màu trong khoảng đang chọn · ' + names.map(k => `${k} bán từ ${first[k] ? dmy(first[k]) : '–'}`).join(' · ');
}
/* ---------- thẻ đóng góp dùng chung: tròn + bảng + cột chồng theo Ngày/Tuần/Tháng ---------- */
const MIX_GRAIN = {};
function renderMix(card, cfg) {
  // cfg: { title, sub, unit, items: [{k, u, v, o}], colors: {k: color}, order: [k...] }
  const L = cfg.items, totU = sum(L, l => l.u) || 0, totV = sum(L, l => l.v) || 0, id = card.id;
  const by = new Map(); L.forEach(l => { if (!by.has(l.k)) by.set(l.k, { u: 0, v: 0, n: new Set() }); const x = by.get(l.k); x.u += l.u; x.v += l.v; x.n.add(l.o.sn); });
  const names = [...by.keys()].sort((a, b) => cfg.order ? cfg.order.indexOf(a) - cfg.order.indexOf(b) : by.get(b).v - by.get(a).v);
  const g = MIX_GRAIN[id] || (C.days > 400 ? 'month' : C.days > 120 ? 'week' : 'day');
  card.innerHTML = `<div class="card-h"><div><h3>${cfg.title}</h3><p class="card-sub">${cfg.sub}</p></div><div class="seg">${[['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng']].map(([m, l]) => `<button data-m="${m}" class="${g === m ? 'on' : ''}">${l}</button>`).join('')}</div></div>` +
    `<div class="color-top"><div class="donut-wrap"><div class="mx-donut"></div><div class="mx-table"></div></div></div><div class="chart mx-chart"></div><div class="legend mx-legend"></div>`;
  [...card.querySelectorAll('.seg button')].forEach(b => b.addEventListener('click', () => { MIX_GRAIN[id] = b.dataset.m; renderMix(card, cfg); }));
  if (!L.length) { card.querySelector('.mx-table').innerHTML = '<p class="empty-note">Chưa có đơn trong khoảng này.</p>'; return; }
  const cm = cfg.colors;
  donut(card.querySelector('.mx-donut'), names.map(k => ({ l: k, v: by.get(k).v, c: cm[k] })), short(totV), '₫ NMV', p => { const x = by.get(p.l); return `<b>${esc(p.l)}</b>` + tipRows([['NMV', `${money(x.v)} · ${pct(x.v / (totV || 1))}`], [cfg.unit, `${x.u} · ${pct(x.u / (totU || 1))}`], ['Đơn', x.n.size]]); });
  card.querySelector('.mx-table').innerHTML = `<table><thead><tr><th>${cfg.col}</th><th class="r">NMV</th><th class="r">% NMV</th><th class="r">${cfg.unitShort}</th><th class="r">Đơn</th></tr></thead><tbody>` +
    names.map(k => { const x = by.get(k); return `<tr><td><span class="dot" style="background:${cm[k]}"></span>${esc(k)}</td><td class="r"><b>${short(x.v)} ₫</b></td><td class="r">${pct(x.v / (totV || 1))}</td><td class="r">${x.u}</td><td class="r">${x.n.size}</td></tr>`; }).join('') + '</tbody></table>';
  const keyOf = d => g === 'day' ? d : g === 'week' ? d - ((keyToDate(d).getUTCDay() + 6) % 7) : monthStart(monthKey(d));
  const starts = []; for (let d = C.a; d <= C.b; d++) { const k = keyOf(d); if (!starts.length || starts[starts.length - 1] !== k) starts.push(k); }
  const idx = new Map(starts.map((k, i) => [k, i])), V = {}, U = {}; names.forEach(k => { V[k] = Array(starts.length).fill(0); U[k] = Array(starts.length).fill(0); });
  L.forEach(l => { const i = idx.get(keyOf(l.o.day)); if (i == null) return; V[l.k][i] += l.v; U[l.k][i] += l.u; });
  const lab = k => g === 'month' ? monthLabel(monthKey(k)) : dm(k), title = k => g === 'day' ? dmy(k) : g === 'week' ? `Tuần ${dm(Math.max(k, C.a))} – ${dm(Math.min(k + 6, C.b))}` : monthLabel(monthKey(k));
  const tot = starts.map((_, i) => names.reduce((a, k) => a + V[k][i], 0));
  colChart(card.querySelector('.mx-chart'), { onClick: i => focusBucket(keyOf, starts[i]), labels: starts.map(lab), series: names.map(k => ({ vals: V[k], color: cm[k] })), yFmt: short, height: 240, aria: cfg.title,
    tipFn: i => `<b>${title(starts[i])}</b>` + tipRows(names.filter(k => V[k][i]).map(k => [k, `${short(V[k][i])} ₫ · ${pct(V[k][i] / (tot[i] || 1), 0)} · ${U[k][i]} ${cfg.unitShort.toLowerCase()}`, cm[k]]).concat([['Tổng NMV', money(tot[i])]])) });
  card.querySelector('.mx-legend').innerHTML = names.map(k => `<span><i class="lg-bar" style="--c:${cm[k]}"></i>${esc(k)}</span>`).join('') + '<span>Cột chồng: NMV</span>';
}
const PF_NAME = { shopee: 'Shopee', tiktok: 'TikTok Shop' }, PF_COLOR = { 'Shopee': 'var(--c-ads)', 'TikTok Shop': 'var(--c-indigo)' };
const TYPE4 = g => g === 'Máy ảnh' ? 'Máy ảnh' : g === 'Ống kính' ? 'Ống kính' : /ống nhòm/i.test(g || '') ? 'Ống nhòm' : 'Phụ kiện';
const TYPE_ORDER = ['Máy ảnh', 'Ống kính', 'Ống nhòm', 'Phụ kiện'], TYPE_COLOR = { 'Máy ảnh': 'var(--c-blue)', 'Ống kính': 'var(--c-teal)', 'Ống nhòm': 'var(--c-ads)', 'Phụ kiện': 'var(--c-indigo)' };
function renderPfMix() {
  const card = $('#pfMixCard'); if (!card) return; card.hidden = !ORDERS.some(o => o.pf === 'tiktok'); if (card.hidden) return;
  renderMix(card, { title: 'Đóng góp theo nền tảng', sub: `NMV và số đơn của từng sàn trong khoảng đang chọn${S.pf ? ' · đang lọc ' + PF_NAME[S.pf] : ''}`, col: 'Nền tảng', unit: 'Sản phẩm', unitShort: 'SP',
    items: C.ok.map(o => ({ k: PF_NAME[o.pf] || o.pf, u: o.q, v: o.v, o })), colors: PF_COLOR, order: ['Shopee', 'TikTok Shop'] });
}
function renderTypeMix() {
  const card = $('#typeMixCard'); if (!card) return; card.hidden = SHOP !== 'nikon'; if (card.hidden) return;
  const items = []; C.ok.forEach(o => { const ls = (o.lines || []).filter(l => !l.gift);
    if (ls.length) ls.forEach(l => items.push({ k: TYPE4(l.M && l.M.group), u: l.units, v: l.v, o })); else items.push({ k: TYPE4(o.grp), u: o.q, v: o.v, o }); });
  renderMix(card, { title: 'Đóng góp theo loại sản phẩm', sub: 'Máy ảnh · Ống kính · Ống nhòm · Phụ kiện — NMV theo từng dòng sản phẩm trong đơn (đơn nhiều món tách theo món)', col: 'Loại', unit: 'Sản phẩm', unitShort: 'SP',
    items, colors: TYPE_COLOR, order: TYPE_ORDER });
}
function renderMonthly() {
  const all = ORDERS.filter(o => (!S.pf || o.pf === S.pf) && (!S.sku || o.sku === S.sku || (o.skus && o.skus.includes(S.sku))) && (!S.region || o.region === S.region) && (!S.carrier || o.car === S.carrier) && (S.hour === null || o.hour === S.hour));
  if (!all.length) { $('#monthlyChart').innerHTML = '<p class="empty-note">Chưa có dữ liệu.</p>'; return; }
  const m0 = monthKey(Math.min(...all.map(o => o.day))), m1 = monthKey(todayKey()), mk = []; for (let k = m0; k <= m1; k++) mk.push(k);
  const m = S.monthlyMetric, f = { nmv: o => (o.cx ? 0 : o.v), gmv: o => o.gv, units: o => (o.cx ? 0 : o.q) }[m], isMoney = m !== 'units';
  const groups = mk.map(k => all.filter(o => monthKey(o.day) === k)), adsM = mk.map(k => { const a = ADS.filter(r => monthKey(r.day) === k); return { cost: sum(a, r => r.cost), free: sum(a, r => r.free), imp: sum(a, r => r.imp) }; });
  colChart($('#monthlyChart'), { labels: mk.map(monthLabel), series: [{ vals: groups.map(g => sum(g, f)), color: 'var(--c-brand)' }], line: { vals: adsM.map(a => a.cost), color: 'var(--c-ads)' }, yFmt: isMoney ? short : full, barLabel: isMoney ? short : full, height: 250, 
    tipFn: i => dayTip(monthLabel(mk[i]), groups[i], adsM[i]) + '<div class="tr muted"><span>Bấm để xem tháng này</span></div>',
    onClick: i => setRange(monthStart(mk[i]), monthEnd(mk[i]), 'm' + mk[i]) });
  $('#monthlyLegend').innerHTML = `<span><i class="lg-bar" style="--c:var(--c-brand)"></i>Cột: ${{ nmv: 'NMV', gmv: 'GMV', units: 'Số sản phẩm' }[m]}</span><span><i class="lg-line" style="--c:var(--c-ads)"></i>Đường: chi phí Ads (trục phải)</span>`;
}
function renderWeekday() {
  const order = [1, 2, 3, 4, 5, 6, 0], g = order.map(d => C.os.filter(o => o.wd === d));
  colChart($('#weekdayChart'), { labels: order.map(d => WEEKDAYS[d]), series: [{ vals: g.map(x => sum(x.filter(o => !o.cx), o => o.v)), color: 'var(--c-brand)' }], line: { vals: g.map(x => sum(x.filter(o => !o.cx), o => o.q)), color: 'var(--c-ads)' }, y2Fmt: full, lineLabel: full, height: 250, every: 1,
    tipFn: i => dayTip('Thứ ' + (order[i] === 0 ? 'Chủ nhật' : order[i] + 1), g[i]) });
}

/* ---------- products ---------- */
function renderPrice() {
  const rows = [...groupBy(C.ok, o => o.p).entries()].map(([p, os]) => ({ p, os, q: sum(os, o => o.q), n: os.length, v: sum(os, o => o.v), net: sum(os, o => o.prodNet), fee: sum(os, o => o.fee), sh: sum(os, o => o.sh), sku: os[0].sku })).sort((a, b) => a.p - b.p);
  if (!rows.length) { $('#priceChart').innerHTML = '<p class="empty-note">Chưa có đơn trong khoảng này.</p>'; $('#priceTable').innerHTML = ''; return; }
  const top = rows.reduce((m, r) => (r.q > m.q ? r : m), rows[0]), tq = C.units || 1;
  colChart($('#priceChart'), { labels: rows.map(r => full(r.p)), series: [{ vals: rows.map(r => r.q), color: 'var(--c-brand)' }], line: { vals: rows.map(r => r.net / r.q), color: 'var(--c-blue)' },
    yFmt: full, barLabel: v => v + ' sp', lineLabel: short, height: 270, every: 1, aria: 'Số sản phẩm và thực thu theo giá bán',
    tipFn: i => { const r = rows[i], lp = (LIST[r.sku] || {}).list; return `<b>Giá bán ${money(r.p)}</b>` + tipRows([['Số sản phẩm', `${r.q} (${pct(r.q / tq, 0)} tổng)`, 'var(--c-brand)'], ['Số đơn', r.n], lp ? ['Giảm so giá niêm yết', pct(1 - r.p / lp, 0)] : null, ['Voucher shop TB/sp', money(r.sh / r.q)], ['Phí sàn TB/sp', money(r.fee / r.q)], ['Thực thu TB/sp', money(r.net / r.q), 'var(--c-blue)'], ['Tỷ lệ thực thu', pct(r.net / r.v)]]); } });
  $('#priceTable').innerHTML = `<table class="ptable"><thead><tr><th>Giá bán</th><th class="r">Số SP</th><th class="r">Tỷ trọng số lượng</th><th class="r">Thực thu / sp</th><th class="r">Tỷ lệ thực thu</th><th class="r">Phí sàn / sp</th><th class="r">Voucher shop / sp</th><th class="r">Số đơn</th></tr></thead><tbody>` +
    rows.map(r => `<tr${r === top ? ' class="hl"' : ''}><td><b>${money(r.p)}</b>${r === top ? ' <span class="pill free">mua nhiều nhất</span>' : ''}</td><td class="r">${r.q}</td><td class="r"><span class="minibar"><i style="width:${(r.q / tq * 100).toFixed(0)}%"></i></span>${pct(r.q / tq, 0)}</td><td class="r"><b>${money(r.net / r.q)}</b></td><td class="r">${pct(r.net / r.v)}</td><td class="r">${full(r.fee / r.q)}</td><td class="r">${full(r.sh / r.q)}</td><td class="r">${r.n}</td></tr>`).join('') +
    `<tr class="total"><td><b>Cả kỳ</b></td><td class="r"><b>${C.units}</b></td><td class="r">100%</td><td class="r"><b>${money(C.unitNet)}</b></td><td class="r">${pct(C.prodNet / C.nmv)}</td><td class="r">${full(C.fee / tq)}</td><td class="r">${full(C.sh / tq)}</td><td class="r">${C.orders}</td></tr></tbody></table>`;
}
function renderMulti() {
  const bucket = q => (q >= 3 ? '3+' : String(q)), keys = ['1', '2', '3+'];
  const g = keys.map(k => C.ok.filter(o => bucket(o.q) === k)), on = C.orders || 1;
  $('#multiTop').innerHTML = `<div class="big-stat"><b>${pct(C.multiRate)}</b><span>đơn mua từ 2 sản phẩm trở lên (${C.multiN}/${C.orders} đơn)</span></div><div class="big-stat sm"><b>${num2(C.upo)}</b><span>sản phẩm / đơn trung bình</span></div><div class="big-stat sm"><b>${pct(sum(C.ok.filter(o => o.q >= 2), o => o.v) / (C.nmv || 1), 0)}</b><span>NMV đến từ đơn ≥ 2 sp</span></div>`;
  colChart($('#multiChart'), { labels: keys.map(k => k + ' sp/đơn'), series: [{ vals: g.map(x => x.length), color: 'var(--c-indigo)' }], line: { vals: g.map(x => sum(x, o => o.v)), color: 'var(--c-brand)' }, yFmt: full, barLabel: v => v + ' đơn', lineLabel: short, height: 220, every: 1,
    tipFn: i => `<b>Đơn ${keys[i]} sản phẩm</b>` + tipRows([['Số đơn', `${g[i].length} (${pct(g[i].length / on, 0)})`, 'var(--c-indigo)'], ['NMV', money(sum(g[i], o => o.v)), 'var(--c-brand)'], ['Thực thu TB/sp', money(sum(g[i], o => o.prodNet) / (sum(g[i], o => o.q) || 1))], ['Voucher shop TB/đơn', money(sum(g[i], o => o.sh) / (g[i].length || 1))]]) });
}
function renderSku() {
  const rows = [...groupBy(C.ok, o => o.sku || '—').entries()].map(([k, os]) => ({ k, os, v: sum(os, o => o.v), q: sum(os, o => o.q), net: sum(os, o => o.prodNet) })).sort((a, b) => b.v - a.v);
  $('#skuTable').innerHTML = rows.length ? `<table><thead><tr><th>Phân loại</th><th class="r">SP</th><th class="r">NMV</th><th class="r">% NMV</th><th class="r">Thực thu/sp</th></tr></thead><tbody>` +
    rows.map(r => `<tr><td><b>${esc(r.k)}</b> <span class="muted">${esc((LIST[r.k] || {}).model || r.os[0].m)}</span></td><td class="r">${r.q}</td><td class="r">${short(r.v)} ₫</td><td class="r">${pct(r.v / C.nmv)}</td><td class="r">${short(r.net / r.q)} ₫</td></tr>`).join('') + '</tbody></table>' : '<p class="empty-note">Chưa có đơn.</p>';
  const t = todayKey(), last30 = ORDERS.filter(o => !o.cx && o.day > t - 30);
  $('#stockNote').textContent = 'Tồn kho hiện tại · tốc độ bán tính trên 30 ngày gần nhất';
  $('#stockTable').innerHTML = PRODUCTS.length ? `<table class="mt"><thead><tr><th>Tồn kho</th><th class="r">Giá niêm yết</th><th class="r">Giá KM</th><th class="r">Tồn</th><th class="r">Bán/ngày</th><th class="r">Đủ bán</th></tr></thead><tbody>` +
    PRODUCTS.map(p => { const sold = sum(last30.filter(o => o.sku === p[4]), o => o.q) / 30, cover = sold ? p[7] / sold : null;
      const st = p[7] === 0 ? '<span class="status cx">Hết hàng</span>' : cover != null ? `<span class="status ${cover < 14 ? 'wait' : 'ok'}">${full(cover)} ngày</span>` : '<span class="muted">Chưa bán</span>';
      return `<tr><td><b>${esc(p[4])}</b> <span class="muted">${esc(p[3])}</span></td><td class="r">${short(p[5])}</td><td class="r">${p[6] ? short(p[6]) : '–'}</td><td class="r">${p[7] ?? '–'}</td><td class="r">${num2(sold)}</td><td class="r">${st}</td></tr>`; }).join('') + '</tbody></table>' : '';
}

/* ---------- promotions ---------- */
const SRC = { fs: ['Flash Sale', 'var(--c-ads)'], disc: ['Giá khuyến mãi thường', 'var(--c-brand)'], deal: ['Combo / mua kèm', 'var(--c-indigo)'], other: ['Giá khác', 'var(--label-3)'] };
const hm = t => { const d = new Date((t + TZ) * 1000); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); };
const slotLabel = f => dm(dayKey(f.a)) + ' ' + hm(f.a) + '–' + hm(f.b);
const inRange = (a, b) => b >= (S.from * DAY - TZ) && a <= ((S.to + 1) * DAY - TZ);
function renderVideos() {
  const el = $('#videoTiles'); if (!el) return;
  const inR = r => r.day >= C.a && r.day <= C.b, V = VDAY.filter(inR), L = LDAY.filter(inR), sm = (a, k) => sum(a, x => x[k] || 0);
  const vViews = sm(V, 'views'), vGmv = sm(V, 'gmv'), vOrd = sm(V, 'ord'), lSess = sm(L, 'sess'), lGmv = sm(L, 'gmv'), lOrd = sm(L, 'ord');
  const hasAny = VDAY.length || LDAY.length || VIDEOS.length;
  $('#videoSub').textContent = hasAny ? `Số liệu từ Creator Center (Live & Video) theo ngày, trong khoảng đang chọn · GMV = đơn đã xác nhận` : 'Shop chưa đăng video và chưa livestream trên Shopee (Creator Center không có số liệu).';
  const T = [['Lượt xem video', full(vViews), `${full(sm(V, 'viewers'))} người xem · ${full(sm(V, 'eff'))} lượt >3s`], ['Doanh thu từ video', short(vGmv) + ' ₫', `${vOrd} đơn · ${sm(V, 'atc')} lượt thêm giỏ`],
    ['Tương tác video', full(sm(V, 'like') + sm(V, 'cmt') + sm(V, 'share')), `${sm(V, 'like')} thích · ${sm(V, 'cmt')} bình luận · +${sm(V, 'fol')} follow`],
    ['Phiên livestream', full(lSess), lSess ? `${(sm(L, 'durMs') / 3.6e6).toFixed(1)} giờ live · PCU cao nhất ${Math.max(0, ...L.map(x => x.pcu))}` : 'Không có phiên trong kỳ'],
    ['Doanh thu từ live', short(lGmv) + ' ₫', `${lOrd} đơn · ${full(sm(L, 'viewers'))} người xem`], ['Tương tác live', full(sm(L, 'like') + sm(L, 'cmt') + sm(L, 'share')), `${full(sm(L, 'like'))} thích · ${sm(L, 'cmt')} bình luận · +${sm(L, 'fol')} follow`]];
  el.innerHTML = T.map(([l, v, f]) => `<div class="tile"><span class="tile-l">${l}</span><span class="tile-v">${v}</span><span class="tile-f"><em>${f}</em></span></div>`).join('');
  const days = [...new Set([...V, ...L].map(x => x.day))].sort((a, b) => a - b);
  const ch = $('#videoChart');
  if (ch) { if (days.length) { const vm = new Map(V.map(x => [x.day, x])), lm = new Map(L.map(x => [x.day, x]));
      colChart(ch, { onClick: i => focusDays(days[i], days[i]), labels: days.map(dm), series: [{ vals: days.map(d => (vm.get(d) || {}).views || 0), color: 'var(--c-indigo)' }, { vals: days.map(d => (lm.get(d) || {}).views || 0), color: 'var(--c-teal)' }],
        lines: [{ vals: days.map(d => ((vm.get(d) || {}).gmv || 0) + ((lm.get(d) || {}).gmv || 0)), color: 'var(--c-blue)' }], yFmt: full, y2Fmt: short, barLabels: false, height: 220, aria: 'Lượt xem video, live và doanh thu theo ngày',
        tipFn: i => { const v = vm.get(days[i]) || {}, l = lm.get(days[i]) || {}; return `<b>${dmy(days[i])}</b>` + tipRows([['Video: lượt xem', full(v.views || 0), 'var(--c-indigo)'], ['Video: doanh thu', full(v.gmv || 0) + ' ₫'], l.sess ? ['Live: phiên / người xem', `${l.sess} / ${full(l.viewers)}`, 'var(--c-teal)'] : null, l.sess ? ['Live: doanh thu', full(l.gmv || 0) + ' ₫'] : null]); } });
    } else ch.innerHTML = '<p class="empty-note">Không có hoạt động video/live trong khoảng này.</p>'; }
  const v = VIDEOS;
  $('#videoTable').innerHTML = v.length ? `<h4 class="tbl-cap">Video đã đăng${VIDAT ? ' · số liệu chụp ' + dmy(dayKey(VIDAT)) : ''}</h4><table><thead><tr><th>Ngày đăng</th><th>Video</th><th class="r">Thời lượng</th><th class="r">Lượt xem</th><th class="r">Thích</th><th class="r">Bình luận</th><th class="r">SP gắn</th></tr></thead><tbody>${v.map(x => `<tr><td>${dmy(dayKey(x.t))}</td><td>${esc(x.title)}</td><td class="r">${x.dur}</td><td class="r">${full(x.views)}</td><td class="r">${x.likes}</td><td class="r">${x.cmt}</td><td class="r">${x.prods}</td></tr>`).join('')}</tbody></table>` : '';
  const lt = $('#liveTable'); if (lt) lt.innerHTML = LDAY.length ? `<h4 class="tbl-cap">Các ngày livestream (toàn bộ)</h4><table><thead><tr><th>Ngày</th><th class="r">Phiên</th><th class="r">Thời lượng</th><th class="r">Người xem</th><th class="r">PCU</th><th class="r">Click SP</th><th class="r">Thêm giỏ</th><th class="r">Đơn đặt / xác nhận</th><th class="r">Doanh thu xác nhận</th><th class="r">Thích</th><th class="r">Follow mới</th></tr></thead><tbody>${LDAY.slice().reverse().map(x => `<tr><td>${dmy(x.day)}</td><td class="r">${x.sess}</td><td class="r">${(x.durMs / 3.6e6).toFixed(1)} giờ</td><td class="r">${full(x.viewers)}</td><td class="r">${x.pcu}</td><td class="r">${x.clk}</td><td class="r">${x.atc}</td><td class="r">${x.ordP} / ${x.ord}</td><td class="r">${full(x.gmv)} ₫</td><td class="r">${full(x.like)}</td><td class="r">+${x.fol}</td></tr>`).join('')}</tbody></table>` : '';
}
// ===== Live & Video theo tháng: người xem, từng video, từng phiên, sản phẩm =====
const AGE_L = { '-1': 'Không rõ', 0: '18–24', 1: '25–34', 2: '35–44', 3: '45–54', 4: '55+' };
function vlInRange() { const ks = Object.keys(VLM).sort(), a = keyToISO(C.a).slice(0, 7), b = keyToISO(C.b).slice(0, 7); return ks.filter(k => k >= a && k <= b).map(k => [k, VLM[k]]); }
function demoMerge(list) { const o = { gender: {}, age: {}, identity: {}, activity: {}, location: {} }; list.forEach(d => { if (!d) return; for (const g of Object.keys(o)) for (const [k, v] of Object.entries(d[g] || {})) o[g][k] = (o[g][k] || 0) + (+v || 0); }); return o; }
function demoHtml(o) {
  const bar = (rows) => { const t = rows.reduce((s, r) => s + r[1], 0); if (!t) return '<p class="empty-note">Không có dữ liệu</p>'; return rows.map(([l, v]) => `<div class="dm-r"><span>${esc(l)}</span><i><b style="width:${(v / t * 100).toFixed(1)}%"></b></i><em>${full(v)} · ${pct(v / t, 0)}</em></div>`).join(''); };
  const G = { male: 'Nam', female: 'Nữ', unknown: 'Không rõ' }, I = { follow: 'Đã theo dõi shop', unfollow: 'Chưa theo dõi' };
  const hours = Array.from({ length: 24 }, (_, h) => o.activity[h] || 0), mh = Math.max(1, ...hours);
  const loc = Object.entries(o.location).sort((a, b) => b[1] - a[1]).slice(0, 8);
  return `<div class="dm-grid"><div><h4>Giới tính</h4>${bar(Object.entries(o.gender).map(([k, v]) => [G[k] || k, v]))}</div><div><h4>Theo dõi shop</h4>${bar(Object.entries(o.identity).map(([k, v]) => [I[k] || k, v]))}</div>
    <div><h4>Độ tuổi</h4>${bar(Object.keys(o.age).sort((a, b) => a - b).map(k => [AGE_L[k] || k, o.age[k]]))}</div><div><h4>Địa điểm</h4>${bar(loc)}</div>
    <div class="dm-wide"><h4>Hoạt động theo giờ</h4>${hours.some(x => x) ? `<div class="dm-hours">${hours.map((v, h) => `<i title="${h}h: ${v}"><b style="height:${(v / mh * 100).toFixed(0)}%"></b><s>${h % 3 ? '' : h + 'h'}</s></i>`).join('')}</div>` : '<p class="empty-note">Không có dữ liệu</p>'}</div></div>`;
}
function renderVL() {
  const el = $('#vDemo'); if (!el) return; const M = vlInRange();
  const vD = M.map(([, r]) => r.vDemo).filter(Boolean), lD = M.map(([, r]) => r.lDemo).filter(Boolean);
  $('#vDemoSub').textContent = vD.length ? `Cộng dồn ${vD.length} tháng có video trong khoảng chọn` : 'Không có video trong khoảng này'; el.innerHTML = demoHtml(demoMerge(vD));
  $('#lDemoSub').textContent = lD.length ? `Cộng dồn ${lD.length} tháng có livestream trong khoảng chọn` : 'Không có livestream trong khoảng này'; $('#lDemo').innerHTML = demoHtml(demoMerge(lD));
  // từng video: cộng dồn theo postId
  const vm = new Map(); M.forEach(([, r]) => (r.vList || []).forEach(x => { const k = x.postId || x.title; const o = vm.get(k) || { title: x.title, ptime: x.ptime, duration: x.duration, views: 0, likes: 0, comments: 0, shares: 0, po: 0, co: 0, ps: 0, cs: 0, items: 0, cr: [] };
    o.views += x.views || 0; o.likes += x.likes || 0; o.comments += x.comments || 0; o.shares += x.shares || 0; o.po += x.placedOrders || 0; o.co += x.confirmedOrders || 0; o.ps += x.placedSales || 0; o.cs += x.confirmedSales || 0; o.items += x.confirmedItemSold || 0; if (x.completionRate != null) o.cr.push(x.completionRate); vm.set(k, o); }));
  const vr = [...vm.values()].sort((a, b) => b.views - a.views);
  $('#vPerf').innerHTML = vr.length ? `<table><thead><tr><th>Video</th><th>Ngày đăng</th><th class="r">Thời lượng</th><th class="r">Lượt xem</th><th class="r">Xem hết TB</th><th class="r">Thích</th><th class="r">Bình luận</th><th class="r">Chia sẻ</th><th class="r">Đơn đặt / xác nhận</th><th class="r">Doanh thu xác nhận</th></tr></thead><tbody>${vr.map(o => `<tr><td>${esc(o.title || '')}</td><td>${o.ptime ? dmy(dayKey(o.ptime / 1000)) : '–'}</td><td class="r">${o.duration ? Math.round(o.duration / 1000) + 's' : '–'}</td><td class="r">${full(o.views)}</td><td class="r">${o.cr.length ? pct(o.cr.reduce((a, b) => a + b, 0) / o.cr.length, 1) : '–'}</td><td class="r">${o.likes}</td><td class="r">${o.comments}</td><td class="r">${o.shares}</td><td class="r">${o.po} / ${o.co}</td><td class="r">${full(o.cs)} ₫</td></tr>`).join('')}</tbody></table>` : '<p class="empty-note">Không có video trong khoảng này.</p>';
  const ls = []; M.forEach(([, r]) => (r.lList || []).forEach(x => ls.push(x))); const seen = new Set(), lr = ls.filter(x => { const k = x.sessionId || x.startTime; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => (b.startTime || 0) - (a.startTime || 0));
  $('#lPerf').innerHTML = lr.length ? `<table><thead><tr><th>Phiên live</th><th>Bắt đầu</th><th class="r">Thời lượng</th><th class="r">Người xem</th><th class="r">Xem TB</th><th class="r">Tương tác</th><th class="r">Bình luận</th><th class="r">Thêm giỏ</th><th class="r">Đơn đặt / xác nhận</th><th class="r">Doanh thu xác nhận</th></tr></thead><tbody>${lr.map(x => `<tr><td>${esc(x.title || '')}</td><td>${x.startTime ? dmy(dayKey(x.startTime / 1000)) + ' ' + new Date(x.startTime + 7 * 3600e3).toISOString().slice(11, 16) : '–'}</td><td class="r">${x.duration ? (x.duration / 3.6e6).toFixed(1) + ' giờ' : '–'}</td><td class="r">${full(x.viewers || 0)}</td><td class="r">${x.avgViewsDuration ? Math.round(x.avgViewsDuration / 1000) + 's' : '–'}</td><td class="r">${full(x.engagedUv || 0)}</td><td class="r">${x.comments || 0}</td><td class="r">${x.atc || 0}</td><td class="r">${x.placedOrders || 0} / ${x.confirmedOrders || 0}</td><td class="r">${full(x.confirmedSales || 0)} ₫</td></tr>`).join('')}</tbody></table>` : '<p class="empty-note">Không có phiên livestream trong khoảng này.</p>';
  const pm = new Map(); M.forEach(([, r]) => [['Video', r.vProd], ['Live', r.lProd]].forEach(([src, l]) => (l || []).forEach(x => { const k = src + '|' + (x.itemId || x.name || x.title); const o = pm.get(k) || { src, name: x.name || x.title || '', clicks: 0, atc: 0, po: 0, co: 0, cs: 0 };
    o.clicks += x.clicks || x.productClicks || x.clickUv || 0; o.atc += x.atc || 0; o.po += x.placedOrders || 0; o.co += x.confirmedOrders || 0; o.cs += x.confirmedSales || 0; pm.set(k, o); })));
  const prAll = [...pm.values()].sort((a, b) => b.cs - a.cs || b.co - a.co || b.clicks - a.clicks), pr = prAll.filter(o => o.clicks || o.atc || o.po).slice(0, 25);
  $('#vlProd').innerHTML = pr.length ? `<table><thead><tr><th>Nguồn</th><th>Sản phẩm</th><th class="r">Click</th><th class="r">Thêm giỏ</th><th class="r">Đơn đặt / xác nhận</th><th class="r">Doanh thu xác nhận</th></tr></thead><tbody>${pr.map(o => `<tr><td>${o.src}</td><td>${esc(o.name)}</td><td class="r">${o.clicks}</td><td class="r">${o.atc}</td><td class="r">${o.po} / ${o.co}</td><td class="r">${full(o.cs)} ₫</td></tr>`).join('')}</tbody></table><p class="foot-note">Top ${pr.length} sản phẩm có click / thêm giỏ / đơn (trên tổng ${prAll.length} sản phẩm được gắn).</p>` : '<p class="empty-note">Không có sản phẩm gắn video/live trong khoảng này.</p>';
}
function renderPromos() {
  const ok = C.ok, by = k => ok.filter(o => o.src === k), n = C.nmv || 1;
  const grp = k => { const os = by(k), q = sum(os, o => o.q), v = sum(os, o => o.v); return { os, q, v, net: sum(os, o => o.prodNet), n: os.length }; };
  const G = { fs: grp('fs'), disc: grp('disc'), deal: grp('deal'), other: grp('other') };
  const slots = PROMO.fs.filter(f => inRange(f.a, f.b) && (!S.sku || true));
  const slotOrders = f => C.os.filter(o => o.fs === f.id);
  const hit = slots.filter(f => slotOrders(f).some(o => !o.cx)).length;
  const vOrders = ok.filter(o => o.sh > 0);
  const unit = g => g.q ? g.net / g.q : NaN;
  const T = [
    ['NMV từ Flash Sale', money(G.fs.v), `${pct(G.fs.v / n)} NMV · ${G.fs.n} đơn · ${G.fs.q} sp`, 'fs'],
    ['NMV giá KM thường', money(G.disc.v), `${pct(G.disc.v / n)} NMV · ${G.disc.n} đơn · ${G.disc.q} sp`, 'disc'],
    ['Thực thu / sp: Flash Sale', isFinite(unit(G.fs)) ? money(unit(G.fs)) : '–', isFinite(unit(G.disc)) ? `Giá thường: ${short(unit(G.disc))} ₫` : ''],
    ['Khung Flash Sale đã chạy', String(slots.length), slots.length ? `${hit} khung có đơn (${pct(hit / slots.length, 0)})` : 'Không có khung nào'],
    ['Đơn dùng voucher shop', String(vOrders.length), `${pct(vOrders.length / (C.orders || 1), 0)} đơn · ${short(sum(vOrders, o => o.sh))} ₫`],
    ['Combo / mua kèm', String(G.deal.n) + ' đơn', G.deal.n ? `${short(G.deal.v)} ₫ NMV` : 'Chưa có đơn combo']
  ];
  $('#promoTiles').innerHTML = T.map(([l, v, f, k]) => `<div class="tile ${k === 'fs' ? 'fs' : k === 'disc' ? 'free' : ''}"><span class="tile-l">${l}</span><span class="tile-v">${v}</span><span class="tile-f"><em>${f}</em></span></div>`).join('');
  // daily stacked chart
  const labels = [], ser = { fs: [], disc: [], deal: [], other: [] }, hrs = [], dayOs = [];
  for (let k = C.a; k <= C.b; k++) {
    labels.push(dm(k)); const os = ok.filter(o => o.day === k); dayOs.push(C.os.filter(o => o.day === k));
    for (const s2 in ser) ser[s2].push(sum(os.filter(o => o.src === s2), o => o.v));
    const a = k * DAY - TZ, b = a + DAY; hrs.push(sum(PROMO.fs.filter(f => f.b > a && f.a < b), f => (Math.min(f.b, b) - Math.max(f.a, a)) / 3600));
  }
  const series = ['fs', 'disc', 'deal', 'other'].filter(k => ser[k].some(v => v)).map(k => ({ vals: ser[k], color: SRC[k][1] }));
  colChart($('#promoChart'), { onClick: i => focusDays(C.a + i, C.a + i), labels, series: series.length ? series : [{ vals: ser.other, color: SRC.other[1] }], line: { vals: hrs, color: 'var(--c-indigo)' }, y2Fmt: v => num2(v) + 'h', height: 260,
    tipFn: i => { const k = C.a + i, os = dayOs[i].filter(o => !o.cx), sl = PROMO.fs.filter(f => dayKey(f.a) === k);
      return `<b>${dmy(k)}</b>` + tipRows(['fs', 'disc', 'deal', 'other'].filter(s2 => ser[s2][i]).map(s2 => [SRC[s2][0], `${money(ser[s2][i])} · ${os.filter(o => o.src === s2).length} đơn`, SRC[s2][1]]).concat([
        ['Giờ chạy Flash Sale', num2(hrs[i]) + ' giờ', 'var(--c-indigo)'], sl.length ? ['Khung giờ', sl.slice().sort((x, y) => x.a - y.a).map(f => hm(f.a) + '–' + hm(f.b) + ' @' + short(f.price)).join(', ')] : null])); } });
  // flash sale slots table
  $('#fsSub').textContent = slots.length ? `${slots.length} khung trong khoảng đang chọn · đơn được tính khi đặt trong khung và đúng giá Flash Sale` : 'Không có khung Flash Sale trong khoảng đang chọn';
  $('#fsTable').innerHTML = slots.length ? `<table><thead><tr><th>Khung giờ</th><th class="r">Giá Flash Sale</th><th class="r">Kho FS</th><th class="r">Giới hạn/khách</th><th class="r">Lượt click</th><th class="r">Nhắc tôi</th><th class="r">Đơn</th><th class="r">SP</th><th class="r">NMV</th></tr></thead><tbody>` +
    slots.map(f => { const os = slotOrders(f).filter(o => !o.cx), live = Date.now() / 1000 >= f.a && Date.now() / 1000 < f.b, soon = Date.now() / 1000 < f.a;
      return `<tr class="${os.length ? 'hl' : ''}"><td>${slotLabel(f)} ${live ? '<span class="pill free">Đang chạy</span>' : soon ? '<span class="pill">Sắp tới</span>' : ''}</td><td class="r"><b>${full(f.price)}</b></td><td class="r">${f.stock}</td><td class="r">${f.lim || '–'}</td><td class="r">${f.clk || '–'}</td><td class="r">${f.rem || '–'}</td><td class="r">${os.length || '–'}</td><td class="r">${sum(os, o => o.q) || '–'}</td><td class="r">${os.length ? full(sum(os, o => o.v)) : '–'}</td></tr>`; }).join('') + '</tbody></table>' : '<p class="empty-note">Không có khung Flash Sale trong khoảng này.</p>';
  // discounts / combos / add-ons
  const KIND = { discount: 'Chương trình của shop', combo: 'Combo khuyến mãi', addon: 'Mua kèm deal sốc' }, now = Date.now() / 1000;
  const ds = PROMO.disc.filter(x => inRange(x.a, x.b));
  $('#discTable').innerHTML = ds.length ? `<table><thead><tr><th>Chương trình</th><th>Thời gian</th><th class="r">Giá</th><th class="r">Đơn</th></tr></thead><tbody>` +
    ds.map(x => { const os = ok.filter(o => x.kind === 'discount' ? o.src === 'disc' && o.discName === x.name && o.t >= x.a && o.t <= x.b : o.deal === x.kind && o.t >= x.a && o.t <= x.b);
      return `<tr><td><span class="cell2">${esc(x.name.trim() || '—')}<em>${KIND[x.kind] || x.kind}${now >= x.a && now <= x.b ? ' · <span class="up">đang chạy</span>' : ''}</em></span></td><td><span class="cell2">${dm(dayKey(x.a))} ${hm(x.a)}<em>đến ${dm(dayKey(x.b))} ${hm(x.b)}</em></span></td><td class="r">${x.price ? full(x.price) : '–'}</td><td class="r">${os.length || '–'}</td></tr>`; }).join('') + '</tbody></table>' : '<p class="empty-note">Không có chương trình trong khoảng này.</p>';
  // vouchers
  const vs = PROMO.vch.filter(v => inRange(v.a, v.b));
  $('#vchTable').innerHTML = vs.length ? `<table><thead><tr><th>Mã</th><th>Giảm</th><th class="r">Đơn tối thiểu</th><th class="r">Đã dùng</th><th class="r">Đã lưu</th></tr></thead><tbody>` +
    vs.map(v => `<tr><td><span class="cell2">${esc(v.name)}<em>${esc(v.code)}${now >= v.a && now <= v.b ? ' · <span class="up">đang chạy</span>' : ' · đến ' + dm(dayKey(v.b))}</em></span></td><td>${v.pct ? v.pct + '%' + (v.max ? ` <span class="muted">tối đa ${short(v.max)}</span>` : '') : short(v.val) + ' ₫'}</td><td class="r">${short(v.min)}</td><td class="r"><b>${v.used}</b> / ${v.lim}</td><td class="r">${v.claimed}</td></tr>`).join('') + '</tbody></table>' : '<p class="empty-note">Không có mã giảm giá trong khoảng này.</p>';
  // Shopee's own 7-day metrics per tool (latest snapshot)
  const last = {}; PROMO.kpi.forEach(r => { if (!last[r[0]] || r[2] > last[r[0]][2]) last[r[0]] = r; });
  const TN = { shop_flash_sale: 'Flash Sale của shop', discount: 'Chương trình của shop', voucher: 'Mã giảm giá', bundle_deal: 'Combo khuyến mãi', add_on_deal: 'Mua kèm deal sốc' };
  const ks = Object.keys(TN).filter(k => last[k]), any = ks[0] && last[ks[0]];
  $('#promoKpiCard').innerHTML = any ? `<div class="card-h"><div><h3>Hiệu quả theo Shopee</h3><p class="card-sub">Số Shopee tự tính cho 7 ngày ${dmy(dayKey(any[1]))} – ${dmy(dayKey(any[2]) - 1)} (không theo bộ lọc ngày). Một đơn có thể được tính ở nhiều công cụ.</p></div></div>
    <div class="tbl-scroll"><table><thead><tr><th>Công cụ</th><th class="r">Doanh số</th><th class="r">Đơn</th><th class="r">Người mua</th><th class="r">Sản phẩm</th><th class="r">Lượt dùng</th></tr></thead><tbody>` +
    ks.map(k => { const r = last[k]; return `<tr><td>${TN[k]}</td><td class="r"><b>${r[3] ? full(r[3]) + ' ₫' : '–'}</b></td><td class="r">${r[4] || '–'}</td><td class="r">${r[5] || '–'}</td><td class="r">${r[6] || '–'}</td><td class="r">${r[7] || '–'}</td></tr>`; }).join('') + '</tbody></table></div>' : '<div class="card-h"><div><h3>Hiệu quả theo Shopee</h3><p class="card-sub">Chưa có dữ liệu</p></div></div>';
}

/* ---------- region ---------- */
const placeTip = (title, os) => { const ok = os.filter(o => !o.cx), nmv = sum(ok, o => o.v); return `<b>${esc(title)}</b>` + tipRows([['NMV', money(nmv)], ['% NMV kỳ', pct(nmv / (C.nmv || 1))], ['Đơn hợp lệ / hủy', `${ok.length} / ${os.length - ok.length}`], ['Sản phẩm', sum(ok, o => o.q)], ['Thực thu TB/sp', money(sum(ok, o => o.prodNet) / (sum(ok, o => o.q) || 1))]]); };
function renderRegion() {
  const regs = ['Miền Bắc', 'Miền Trung', 'Miền Nam', 'Khác'], parts = regs.map(r => ({ l: r, v: sum(C.ok.filter(o => o.region === r), o => o.v), c: REGION_COLORS[r] })).filter(p => p.v || p.l !== 'Khác');
  donut($('#regionDonut'), parts, short(C.nmv), 'NMV', p => placeTip(p.l, C.os.filter(o => o.region === p.l)));
  $('#regionTable').innerHTML = `<table class="click"><thead><tr><th>Miền</th><th class="r">Đơn</th><th class="r">NMV</th><th class="r">%</th></tr></thead><tbody>` +
    parts.map(p => `<tr data-region="${p.l}" class="${S.region === p.l ? 'sel' : ''}"><td><span class="dot" style="background:${p.c}"></span>${p.l}</td><td class="r">${C.ok.filter(o => o.region === p.l).length}</td><td class="r">${short(p.v)} ₫</td><td class="r">${pct(p.v / (C.nmv || 1))}</td></tr>`).join('') + '</tbody></table>';
  $$('#regionTable tr[data-region]').forEach(tr => tr.addEventListener('click', () => { S.region = S.region === tr.dataset.region ? '' : tr.dataset.region; S.page = 0; render(); }));
}
function renderProv() {
  const rows = [...groupBy(C.os, o => o.prov || 'Không rõ').entries()].map(([k, os]) => { const ok = os.filter(o => !o.cx); return { key: k, l: k, os, v: sum(ok, o => o.v), sub: `${ok.length} đơn · ${sum(ok, o => o.q)} sp`, c: REGION_COLORS[regionOf(k)] }; })
    .filter(r => r.v > 0).sort((a, b) => b.v - a.v).map(r => ({ ...r, label: `${short(r.v)} ₫ <span>${pct(r.v / (C.nmv || 1), 0)}</span>` }));
  barList($('#provChart'), rows, { active: S.prov, tipFn: r => placeTip(r.l, r.os) + '<div class="tr muted"><span>Bấm để xem phường/xã</span></div>', onClick: k => { S.prov = S.prov === k ? '' : k; renderProv(); renderWard(); } });
}
function renderWard() {
  const src = S.prov ? C.os.filter(o => o.prov === S.prov) : C.os;
  const rows = [...groupBy(src, o => (S.prov ? '' : o.prov + ' · ') + o.ward).entries()].map(([k, os]) => { const ok = os.filter(o => !o.cx); return { key: k, l: S.prov ? k : os[0].ward, os, v: sum(ok, o => o.v), sub: S.prov ? `${ok.length} đơn · ${sum(ok, o => o.q)} sp` : `${esc(os[0].prov)} · ${ok.length} đơn`, c: REGION_COLORS[os[0].region] }; })
    .filter(r => r.v > 0).sort((a, b) => b.v - a.v).slice(0, S.prov ? 30 : 15).map(r => ({ ...r, label: `${short(r.v)} ₫ <span>${pct(r.v / (C.nmv || 1), 0)}</span>` }));
  $('#wardTitle').textContent = S.prov ? 'Phường / xã · ' + S.prov : 'Phường / xã';
  $('#wardSub').textContent = S.prov ? `Tất cả phường/xã có đơn ở ${S.prov}` : 'Top 15 phường/xã theo NMV trên toàn quốc · bấm một tỉnh ở trên để xem chi tiết';
  $('#wardBack').hidden = !S.prov;
  barList($('#wardChart'), rows, { tipFn: r => placeTip(r.l + ' · ' + r.os[0].prov, r.os) });
}
function renderHour() {
  const os = filterOrders(S.from, S.to, { ignoreHour: true }), g = Array.from({ length: 24 }, (_, h) => os.filter(o => o.hour === h));
  const v = g.map(x => sum(x.filter(o => !o.cx), o => o.v)), cnt = g.map(x => x.filter(o => !o.cx).length);
  colChart($('#hourChart'), { labels: v.map((_, i) => i + 'h'), series: [{ vals: v, color: 'var(--c-brand)' }], line: { vals: cnt, color: 'var(--c-ads)' }, y2Fmt: full, height: 240, every: 3, active: S.hour, barLabels: false,
    tipFn: i => dayTip(`${i}h00 – ${i}h59`, g[i]) + `<div class="tr muted"><span>${S.hour === i ? 'Bấm để bỏ lọc giờ' : 'Bấm để lọc cả dashboard theo giờ này'}</span></div>`,
    onClick: i => { S.hour = S.hour === i ? null : i; S.page = 0; render(); }, noHint: true });
  const top = v.map((x, i) => [i, x]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  $('#hourNote').textContent = top.length ? 'Khung giờ mạnh nhất: ' + top.map(([h, x]) => `${h}h (${short(x)} ₫)`).join(' · ') : 'Chưa có đơn trong khoảng này.';
  $('#clearHour').hidden = S.hour === null;
}
function renderCarrier() {
  const cols = ['var(--c-brand)', 'var(--c-blue)', 'var(--c-ads)', 'var(--c-teal)', 'var(--c-indigo)'];
  const parts = [...groupBy(C.ok, o => o.car || '—').entries()].map(([k, os]) => ({ k, l: CARRIER_NAMES[k] || k, v: sum(os, o => o.v), os })).sort((a, b) => b.v - a.v).map((p, i) => ({ ...p, c: cols[i % cols.length] }));
  donut($('#carrierDonut'), parts, String(C.orders), 'đơn', p => placeTip(p.l, p.os));
  $('#carrierTable').innerHTML = parts.length ? `<table class="click"><thead><tr><th>Đơn vị</th><th class="r">Đơn</th><th class="r">NMV</th><th class="r">%</th></tr></thead><tbody>` +
    parts.map(p => `<tr data-car="${esc(p.k)}" class="${S.carrier === p.k ? 'sel' : ''}"><td><span class="dot" style="background:${p.c}"></span>${esc(p.l)}</td><td class="r">${p.os.length}</td><td class="r">${short(p.v)} ₫</td><td class="r">${pct(p.v / (C.nmv || 1))}</td></tr>`).join('') + '</tbody></table>' : '<p class="empty-note">Chưa có đơn.</p>';
  $$('#carrierTable tr[data-car]').forEach(tr => tr.addEventListener('click', () => { S.carrier = S.carrier === tr.dataset.car ? '' : tr.dataset.car; S.page = 0; render(); }));
}

/* ---------- express delivery & shipping channels ---------- */
function renderExpress() {
  const ok = C.ok, known = ok.filter(o => o.exp !== null), ex = known.filter(o => o.exp), n = C.nmv || 1;
  const hrs = os => { const t = os.filter(o => o.td && o.t && o.td > o.t); return t.length ? sum(t, o => (o.td - o.t) / 3600) / t.length : NaN; };
  const shipAvg = os => os.length ? sum(os, o => o.sf) / os.length : NaN, dur = h => !isFinite(h) ? '–' : h < 48 ? num2(h) + ' giờ' : num2(h / 24) + ' ngày';
  $('#expSub').textContent = !known.length ? 'Dữ liệu kênh vận chuyển sẽ có từ lần cập nhật tự động tiếp theo' : known.length < ok.length ? `Kênh vận chuyển có cho ${known.length}/${ok.length} đơn (đơn cũ hơn chưa có thông tin này) · thời gian giao tính từ lúc đặt đến lúc đơn hoàn tất trên Shopee` : 'Theo kênh vận chuyển khách chọn khi đặt · thời gian giao tính từ lúc đặt đến lúc đơn hoàn tất trên Shopee';
  const T = [['Đơn giao hỏa tốc', known.length ? `${ex.length} đơn` : '–', known.length ? `${pct(ex.length / known.length)} số đơn` : 'Chưa có dữ liệu', 'fs'],
    ['NMV hỏa tốc', known.length ? money(sum(ex, o => o.v)) : '–', known.length ? pct(sum(ex, o => o.v) / n) + ' NMV' : ''],
    ['Thời gian giao TB: hỏa tốc', dur(hrs(ex)), ''], ['Thời gian giao TB: thường', dur(hrs(known.filter(o => !o.exp))), ''],
    ['Phí ship TB/đơn: hỏa tốc', ex.length ? money(shipAvg(ex)) : '–', 'Trước trợ giá Shopee'], ['Phí ship TB/đơn: thường', known.length - ex.length ? money(shipAvg(known.filter(o => !o.exp))) : '–', 'Trước trợ giá Shopee']];
  $('#expTiles').innerHTML = T.map(([l, v, f, k]) => `<div class="tile ${k || ''}"><span class="tile-l">${l}</span><span class="tile-v">${v}</span><span class="tile-f"><em>${f}</em></span></div>`).join('');
  const rows = [...groupBy(known, o => o.chan || 'Không rõ').entries()].map(([k, os]) => ({ k, os, v: sum(os, o => o.v), exp: os.some(o => o.exp) })).sort((a, b) => b.v - a.v);
  $('#chanTable').innerHTML = rows.length ? `<table><thead><tr><th>Kênh vận chuyển</th><th class="r">Đơn</th><th class="r">% đơn</th><th class="r">NMV</th><th class="r">Phí ship TB</th><th class="r">Khách trả TB</th><th class="r">Giao TB</th></tr></thead><tbody>` +
    rows.map(r => `<tr><td>${esc(r.k)} ${r.exp ? '<span class="pill spend">Hỏa tốc</span>' : ''}</td><td class="r">${r.os.length}</td><td class="r">${pct(r.os.length / known.length)}</td><td class="r">${full(r.v)}</td><td class="r">${full(shipAvg(r.os))}</td><td class="r">${full(sum(r.os, o => o.sb) / r.os.length)}</td><td class="r">${dur(hrs(r.os))}</td></tr>`).join('') + '</tbody></table>'
    : '<p class="empty-note">Chưa có dữ liệu kênh vận chuyển, sẽ có sau lần cập nhật tự động tiếp theo.</p>';
}

/* ---------- reviews ---------- */
function renderReviews() {
  const rv = REVIEWS.filter(r => r.day >= S.from && r.day <= S.to), all = REVIEWS, avg = rv.length ? sum(rv, r => r.star) / rv.length : NaN, avgAll = all.length ? sum(all, r => r.star) / all.length : NaN;
  const stars = v => '★★★★★'.slice(0, Math.round(v)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(v));
  $('#ratingCard').innerHTML = `<div class="card-h"><div><h3>Điểm đánh giá</h3><p class="card-sub">Trong khoảng đang chọn</p></div></div>
    <div class="rating-big"><div><b>${isFinite(avg) ? star1(avg) : '—'}</b><span class="stars">${isFinite(avg) ? stars(avg) : ''}</span><em>${rv.length} đánh giá · toàn thời gian ${isFinite(avgAll) ? star1(avgAll) : '—'}★ / ${all.length}</em></div>
    <div class="stars-row lg">${[5, 4, 3, 2, 1].map(s => { const c = rv.filter(r => r.star === s).length; return `<div><span>${s}★</span><i><b style="width:${rv.length ? c / rv.length * 100 : 0}%"></b></i><em>${c}</em></div>`; }).join('')}</div></div>`;
  const delivered = C.doneN, withText = rv.filter(r => r.text.trim()).length, media = rv.filter(r => r.media).length, rep = rv.filter(r => r.replied), low = rv.filter(r => r.star <= 2).length;
  const repHours = rep.length ? sum(rep.filter(r => r.rt), r => (r.rt - r.t) / 3600) / (rep.filter(r => r.rt).length || 1) : NaN;
  $('#ratingStats').innerHTML = `<div class="card-h"><div><h3>Chất lượng phản hồi</h3><p class="card-sub">Shopee chỉ cho đánh giá sau khi đơn giao thành công</p></div></div>
    <div class="stat-grid"><div><b>${delivered ? pct(Math.min(1, rv.length / delivered), 0) : '–'}</b><span>Tỷ lệ đánh giá / đơn đã giao (${rv.length}/${delivered})</span></div>
    <div><b>${rv.length ? pct(withText / rv.length, 0) : '–'}</b><span>Đánh giá có viết nhận xét</span></div><div><b>${rv.length ? pct(media / rv.length, 0) : '–'}</b><span>Có ảnh / video</span></div>
    <div><b>${rv.length ? pct(rep.length / rv.length, 0) : '–'}</b><span>Shop đã phản hồi${isFinite(repHours) ? ` · TB sau ${num2(repHours)} giờ` : ''}</span></div><div class="${low ? 'bad' : ''}"><b>${low}</b><span>Đánh giá 1–2★ cần xử lý</span></div><div><b>${all.length}</b><span>Tổng đánh giá toàn thời gian</span></div></div>`;
  $('#reviewSub').textContent = rv.length ? `${rv.length} đánh giá, mới nhất trước` : 'Chưa có đánh giá trong khoảng này';
  $('#reviewList').innerHTML = rv.length ? rv.map(r => { const o = ORDERS.find(x => x.sn === r.sn);
    return `<article class="review"><header><span class="stars">${stars(r.star)}</span><time>${tsLabel(r.t)}</time></header><p class="${r.text.trim() ? '' : 'muted'}">${r.text.trim() ? esc(r.text) : 'Khách chỉ chấm sao, không viết nhận xét.'}</p>
      <footer><span>Đơn …${esc(String(r.sn).slice(-6))}${o ? ` · ${esc(o.sku)} ${esc(o.m)} · ${money(o.p)}` : ''}${o ? ` · ${esc(o.prov)}` : ''}</span>${r.media ? `<span class="pill">${r.media} ảnh/video</span>` : ''}${r.replied ? '<span class="pill free">Đã phản hồi</span>' : '<span class="pill spend">Chưa phản hồi</span>'}</footer></article>`; }).join('')
    : '<p class="empty-note">Chưa có đánh giá trong khoảng này.</p>';
}

/* ---------- ads ---------- */
function renderAds() {
  const A = C.A, PA = P ? P.A : null, filtered = S.sku || S.region || S.carrier || S.hour !== null;
  $('#adsSub').textContent = 'Dịch vụ Hiển thị Sản phẩm · đơn tính "gián tiếp" theo Shopee' + (filtered ? ' · Ads không tách được theo bộ lọc SKU/khu vực/giờ' : '');
  const roas = A.cost ? A.gmv / A.cost : NaN, D = (c, p, inv) => PA ? delta(c, p, inv) : null, PTd = (c, p, inv) => PA ? ptDelta(c, p, inv) : null;
  const T = [['Ads LF nạp tiền', money(A.paid), D(A.paid, PA?.paid, 1), 'Tính vào chi phí', 'paid'], ['Ads Shopee tặng', money(A.free), D(A.free, PA?.free), 'Không tốn tiền', 'free'], ['Tổng chi phí Ads chạy', money(A.cost), D(A.cost, PA?.cost, 1), pct(A.cost / (C.nmv || 1)) + ' NMV'],
    ['Doanh số từ Ads', money(A.gmv), D(A.gmv, PA?.gmv), pct(A.gmv / (C.nmv || 1)) + ' NMV'], ['ROAS', num2(roas), PA ? delta(roas, PA.cost ? PA.gmv / PA.cost : NaN) : null, 'Doanh số ÷ chi phí'], ['ACOS', pct(A.cost / A.gmv), PTd(A.cost / A.gmv, PA?.cost / PA?.gmv, 1), 'Chi phí ÷ doanh số'],
    ['Lượt xem', full(A.imp), D(A.imp, PA?.imp)], ['Lượt click', full(A.clk), D(A.clk, PA?.clk)], ['CTR', pct(A.clk / A.imp, 2), PTd(A.clk / A.imp, PA?.clk / PA?.imp), 'Click ÷ xem'],
    ['CPC', A.clk ? money(A.cost / A.clk) : '–', PA ? delta(A.cost / A.clk, PA.cost / PA.clk, 1) : null, 'Chi phí ÷ click'], ['Tỉ lệ chuyển đổi', pct(A.ord / A.clk, 2), PTd(A.ord / A.clk, PA?.ord / PA?.clk), 'Đơn ÷ click'], ['Đơn / SP từ Ads', `${A.ord} / ${A.units || A.ord}`, D(A.ord, PA?.ord)]];
  $('#adsTiles').innerHTML = T.map(([l, v, d, s, k]) => `<div class="tile ${k || ''}"><span class="tile-l">${l}</span><span class="tile-v">${v}</span><span class="tile-f">${badge(d)}${s ? `<em>${s}</em>` : ''}</span></div>`).join('');
  renderWallet();
  const st = [['Lượt xem', A.imp, 'var(--c-teal)'], ['Lượt click', A.clk, 'var(--c-blue)'], ['Thêm vào giỏ', A.atc, 'var(--c-indigo)'], ['Đơn hàng', A.ord, 'var(--c-ads)'], ['Sản phẩm bán', A.units || A.ord, 'var(--c-brand)']], mx = Math.max(A.imp, 1);
  $('#funnel').innerHTML = !A.imp && !A.cost ? '<p class="empty-note">Không chạy Ads trong khoảng này.</p>' : '<div class="funnel">' + st.map(([l, v, c], i) => `<div class="fn" data-tip="${i}"><span class="fn-l">${l}</span><div class="fn-track"><div class="fn-bar" style="--c:${c};--w:${Math.max(2, Math.sqrt(v / mx) * 100).toFixed(1)}%"></div></div><span class="fn-v">${full(v)}</span>${i ? `<span class="fn-r">${pct(v / Math.max(st[i - 1][1], 1), 2)} từ ${st[i - 1][0].toLowerCase()}</span>` : ''}</div>`).join('') + '</div><p class="foot-note">Độ dài thanh vẽ theo căn bậc hai để bước nhỏ vẫn nhìn thấy.</p>';
  bindTips($('#funnel'), i => `<b>${st[+i][0]}</b>` + tipRows([['Số lượng', full(st[+i][1])], +i ? ['Từ bước trước', pct(st[+i][1] / Math.max(st[+i - 1][1], 1), 2)] : null, ['So với lượt xem', pct(st[+i][1] / mx, 3)]]), '.fn');
  const labels = [], free = [], paid = [], gmv = [], rowsD = [];
  for (let k = C.a; k <= C.b; k++) { const r = ADS.find(x => x.day === k); labels.push(dm(k)); free.push(r ? r.free : 0); paid.push(r ? r.paid : 0); gmv.push(r ? r.gmv : 0); rowsD.push(r); }
  colChart($('#adsChart'), { onClick: i => focusDays(C.a + i, C.a + i), labels, series: [{ vals: free, color: 'var(--c-good)' }, { vals: paid, color: 'var(--c-blue)' }], line: { vals: gmv, color: 'var(--c-ads)' }, height: 250,
    tipFn: i => { const r = rowsD[i]; return `<b>${dmy(C.a + i)}</b>` + (r ? tipRows([['Chi phí (Shopee tặng)', money(r.free), 'var(--c-good)'], ['Chi phí (LF nạp)', money(r.paid), 'var(--c-blue)'], ['Doanh số Ads', money(r.gmv), 'var(--c-ads)'], ['ROAS', num2(r.cost ? r.gmv / r.cost : NaN)], ['Xem / click', `${full(r.imp)} / ${full(r.clk)}`], ['CTR', pct(r.clk / r.imp, 2)], ['Thêm giỏ / đơn', `${r.atc} / ${r.ord}`]]) : '<div class="tr muted"><span>Không chạy Ads</span></div>'); } });
  const rows = C.ads.filter(r => r.imp || r.cost).slice().reverse();
  $('#adsTable').innerHTML = rows.length ? `<table><thead><tr><th>Ngày</th><th class="r">Chi phí</th><th class="r">Nguồn</th><th class="r">Xem</th><th class="r">Click</th><th class="r">CTR</th><th class="r">Đơn</th><th class="r">Doanh số</th><th class="r">ROAS</th></tr></thead><tbody>` +
    rows.map(r => `<tr><td>${dmy(r.day)}</td><td class="r">${full(r.cost)}</td><td class="r">${r.cost ? (r.paid < 1 ? '<span class="pill free">Tặng</span>' : r.free < 1 ? '<span class="pill paid">LF nạp</span>' : '<span class="pill">Cả hai</span>') : '–'}</td><td class="r">${full(r.imp)}</td><td class="r">${full(r.clk)}</td><td class="r">${pct(r.clk / r.imp, 2)}</td><td class="r">${r.ord}</td><td class="r">${full(r.gmv)}</td><td class="r">${r.cost ? num2(r.gmv / r.cost) : '–'}</td></tr>`).join('') + '</tbody></table>' : '<p class="empty-note">Không có ngày nào chạy Ads trong khoảng này.</p>';
}
function renderWallet() {
  const A = C.A, tot = (A.free + A.paid) || 1, kindLbl = { free: 'Shopee tặng', paid: 'LF nạp tiền', spend: 'Trừ khi chạy Ads' }, fromLbl = { seller_mission_free_credit: 'Nhiệm vụ người bán' };
  $('#walletCard').innerHTML = `<div class="card-h"><div><h3>Nguồn tiền chạy Ads</h3><p class="card-sub">Theo sổ giao dịch tài khoản Dịch vụ Hiển thị</p></div></div>
    <div class="split-hero"><div class="sh paid"><span>Ads LF nạp tiền</span><b>${money(A.paid)}</b><em>${pct(A.paid / tot, 0)} · tính vào chi phí</em></div><div class="sh free"><span>Ads Shopee tặng</span><b>${money(A.free)}</b><em>${pct(A.free / tot, 0)} · không tốn tiền</em></div></div>
    <div class="stack big"><i style="width:${(A.paid / tot * 100).toFixed(1)}%;background:var(--c-blue)"></i><i style="width:${(A.free / tot * 100).toFixed(1)}%;background:var(--c-good)"></i></div>
    <div class="mrows">
      <div class="mr"><span class="mr-k">Tổng LF đã nạp (toàn thời gian)</span><span class="mr-v">${money(WALLET.paidIn)}</span><span></span><span></span></div>
      <div class="mr"><span class="mr-k">Tổng Shopee đã tặng</span><span class="mr-v">${money(WALLET.freeIn)}</span><span></span><span></span></div>
      <div class="mr"><span class="mr-k">Đã dùng: tiền nạp · tiền tặng</span><span class="mr-v">${full(WALLET.paidUsed)} · ${full(WALLET.freeUsed)} ₫</span><span></span><span></span></div>
      <div class="mr"><span class="mr-k">Số dư còn lại: nạp · tặng</span><span class="mr-v">${full(Math.max(0, WALLET.paidBal))} · ${full(Math.max(0, WALLET.freeBal))} ₫</span><span></span><span></span></div>
    </div>${WALLET.hasLedger ? '' : '<p class="note">Chưa có sổ giao dịch Ads nên toàn bộ chi phí Ads đang được tính là tiền LF nạp.</p>'}`;
  const rows = LEDGER.filter(e => e.day >= S.from && e.day <= S.to).slice().reverse();
  $('#ledgerTable').innerHTML = rows.length ? `<table><thead><tr><th>Ngày</th><th>Loại</th><th>Nguồn</th><th class="r">Số tiền</th></tr></thead><tbody>` +
    rows.map(e => `<tr><td>${dmy(e.day)}</td><td><span class="pill ${e.kind}">${kindLbl[e.kind] || esc(e.kind)}</span></td><td class="muted">${esc(e.kind === 'spend' ? 'Dịch vụ Hiển thị Sản phẩm' : (fromLbl[e.from] || e.from || '—'))}</td><td class="r ${e.kind === 'spend' ? '' : 'up'}">${e.kind === 'spend' ? '−' : '+'}${full(e.amt)} ₫</td></tr>`).join('') + '</tbody></table>'
    : '<p class="empty-note">Không có giao dịch Ads trong khoảng này.</p>';
}

/* ---------- orders ---------- */
const PAGE = 20;
const fmtTs = t => { const d = new Date((t + TZ) * 1000); return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; };
// thời điểm đơn vị vận chuyển lấy hàng thành công; chưa lấy thì hiện khung giờ hẹn lấy
const pickupTxt = o => o.tp ? fmtTs(o.tp) : (o.slot && o.slot[0] && !o.cx ? 'Hẹn ' + fmtTs(o.slot[0]).slice(0, 5) + (o.slot[1] ? ' ' + String(o.slot[1]).replace(/(\d{1,2}):(\d{2})\s*AM/gi, (m, h, mm) => p2(+h % 12) + ':' + mm).replace(/(\d{1,2}):(\d{2})\s*PM/gi, (m, h, mm) => p2(+h % 12 + 12) + ':' + mm).replace(/\s*-\s*/, '–') : '') : '');
const carTxt = o => [CARRIER_NAMES[o.car] || o.car, o.chan && !(CARRIER_NAMES[o.car] || o.car || '').includes(o.chan) ? o.chan.replace(/^SPX\s*-\s*/, '') : ''].filter(Boolean);
function orderRows() {
  const q = S.q.trim().toLowerCase();
  const rows = C.os.filter(o => (!S.status || o.cls === S.status) && (!q || (o.sn + ' ' + o.prov + ' ' + o.ward + ' ' + o.sku + ' ' + o.m + ' ' + o.s + ' ' + o.car + ' ' + o.chan + ' ' + (CARRIER_NAMES[o.car] || '')).toLowerCase().includes(q)));
  const key = { t: o => o.t, v: o => o.v, q: o => o.q, fee: o => o.fee, inc: o => o.income, net: o => o.prodNet, prov: o => o.prov, tp: o => o.tp || (o.slot && o.slot[0]) || 0, car: o => o.car + ' ' + o.chan }[S.sort] || (o => o.t);
  return rows.sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * S.dir; });
}
function renderOrders() {
  const rows = orderRows(), pages = Math.max(1, Math.ceil(rows.length / PAGE)); S.page = Math.min(S.page, pages - 1);
  $('#ordersSub').textContent = `${C.totalN} đơn trong khoảng · ${C.orders} hợp lệ · ${C.cxN} hủy · rê vào dòng để xem chi tiết phí`;
  const th = (k, l, r) => `<th class="sortable ${r ? 'r' : ''}" data-sort="${k}">${l}${S.sort === k ? (S.dir < 0 ? ' ↓' : ' ↑') : ''}</th>`;
  const fmtT = t => { const d = new Date((t + TZ) * 1000); return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; };
  const page = rows.slice(S.page * PAGE, S.page * PAGE + PAGE);
  $('#ordersTable').innerHTML = rows.length ? `<table class="otable"><thead><tr><th>Mã đơn</th>${th('t', 'Ngày đặt')}<th>Trạng thái</th>${th('car', 'Vận chuyển')}${th('tp', 'Shipper lấy hàng')}${th('prov', 'Khu vực')}<th>Phân loại</th>${th('q', 'SL', 1)}${th('v', 'NMV', 1)}${th('fee', 'Phí sàn', 1)}<th class="r">Voucher shop</th>${th('net', 'Thực thu SP', 1)}${th('inc', ORDERS.some(o => o.pf === 'tiktok') ? 'Sàn chuyển' : 'Shopee chuyển', 1)}</tr></thead><tbody>` +
    page.map((o, i) => `<tr data-tip="${i}"><td class="sn">${esc(o.sn)}${o.pf === 'tiktok' ? '<span class="pf-tag">TikTok</span>' : ''}</td><td>${fmtT(o.t)}</td><td><span class="status ${o.cls}">${esc(o.s || '—')}</span>${o.boom ? ' <span class="status cx">Boom</span>' : o.cxShip ? ' <span class="status cx">Hủy khi đang giao</span>' : o.fr ? ' <span class="status cx">Trả hàng</span>' : o.rf ? ' <span class="status wait">Hoàn 1 phần</span>' : ''}</td><td>${(() => { const c = carTxt(o); return c.length ? `<span class="cell2">${esc(c[0])}${c[1] ? `<em>${esc(c[1])}</em>` : ''}</span>` : '–'; })()}</td><td>${o.tp ? `<b>${fmtTs(o.tp)}</b>` : pickupTxt(o) ? `<span class="muted">${esc(pickupTxt(o))}</span>` : '–'}</td><td><span class="cell2">${esc(o.ward)}<em>${esc(o.prov)}</em></span></td><td>${esc(o.sku)} <span class="muted">${esc(o.m)}</span></td><td class="r">${o.q}</td><td class="r">${o.cx ? '<s class="muted">' + full(o.v) + '</s>' : full(o.v)}</td><td class="r">${o.cx ? '–' : full(o.fee)}</td><td class="r">${o.cx || !o.sh ? '–' : full(o.sh)}</td><td class="r"><b>${o.cx ? '–' : full(o.prodNet)}</b></td><td class="r">${o.cx ? '–' : full(o.income)}${o.cx ? '' : o.fin ? '<em class="tag ok">đã chốt</em>' : '<em class="tag">ước tính</em>'}</td></tr>`).join('') + '</tbody></table>'
    : '<p class="empty-note">Không có đơn khớp bộ lọc.</p>';
  bindTips($('#ordersTable'), i => { const o = page[+i]; if (o.cx) return `<b>${esc(o.sn)}</b><div class="tr"><span>${o.boom ? 'Boom hàng: giao thất bại, Shopee tự hủy' : o.cxShip ? 'Khách hủy khi hàng đang giao' : 'Đơn đã hủy'}, không tính NMV</span></div>`;
    return `<b>${esc(o.sn)} · ${o.q} × ${money(o.p)}</b>` + tipRows([o.chan ? ['Vận chuyển', esc(o.chan) + (o.exp ? ' · hỏa tốc' : '')] : null, ['Nguồn giá', (SRC[o.src] || ['TikTok Shop'])[0] + (o.discName ? ' · ' + esc(o.discName) : '')], ['NMV', money(o.v)], [FL(o.pf).fx, '−' + full(o.fx) + ' · ' + pct(o.fx / o.v)], [FL(o.pf).sv, '−' + full(o.sv) + ' · ' + pct(o.sv / o.v)], [FL(o.pf).tx, '−' + full(o.tx) + ' · ' + pct(o.tx / o.v)], [FL(o.pf).pi, '−' + full(o.pi)], o.af ? [FL(o.pf).af, '−' + full(o.af) + ' · ' + pct(o.af / o.v)] : null, o.oth ? [FL(o.pf).oth, '−' + full(o.oth)] : null, ['Voucher shop', '−' + full(o.sh)],
      ['= Thực thu sản phẩm', money(o.prodNet) + ' · ' + pct(o.prodNet / o.v)], o.shipNet ? ['Ship đi qua (khách trả/trợ giá)', (o.shipNet > 0 ? '+' : '') + full(o.shipNet)] : null, [o.pf === 'tiktok' ? 'TikTok chuyển' : 'Shopee chuyển', money(o.income) + (o.fin ? ' (đã chốt)' : ' (ước tính)')], o.recon != null ? ['Đối soát với Shopee', o.recon === 0 ? '✓ khớp' : 'lệch ' + full(o.recon)] : null]); }, 'tbody tr');
  $$('#ordersTable th[data-sort]').forEach(h => h.addEventListener('click', () => { const k = h.dataset.sort; S.dir = S.sort === k ? -S.dir : -1; S.sort = k; renderOrders(); }));
  $('#pager').innerHTML = rows.length > PAGE ? `<span>${S.page * PAGE + 1}–${Math.min(rows.length, (S.page + 1) * PAGE)} / ${rows.length} đơn</span><div><button class="btn-ghost sm" data-pg="-1" ${S.page ? '' : 'disabled'}>Trước</button><button class="btn-ghost sm" data-pg="1" ${S.page < pages - 1 ? '' : 'disabled'}>Sau</button></div>` : `<span>${rows.length} đơn</span>`;
  $$('#pager [data-pg]').forEach(b => b.addEventListener('click', () => { S.page += +b.dataset.pg; renderOrders(); }));
}

/* ================= controls ================= */
function setPf(pf) { S.pf = pf || ''; S.page = 0; store.set('lf-pf-' + SHOP, S.pf); render(); }
function syncPf() {
  const has = ORDERS.some(o => o.pf === 'tiktok'); $$('.pf-only').forEach(e => e.hidden = !has); if (!has && S.pf) S.pf = '';
  $$('#pfSeg button').forEach(b => b.classList.toggle('on', b.dataset.pf === S.pf));
}
function syncControls() {
  syncPf();
  $('#dFrom').value = keyToISO(S.from); $('#dTo').value = keyToISO(S.to);
  $$('#presets button').forEach(b => b.classList.toggle('on', b.dataset.p === S.preset));
  $('#monthSel').value = S.preset.startsWith('m') && S.preset.length > 2 ? S.preset.slice(1) : '';
  $('#cmpSel').value = S.cmp; $('#skuSel').value = S.sku; $('#regionSel').value = S.region; $('#carrierSel').value = S.carrier;
}
/* bấm vào 1 ngày / 1 cột thời gian trên bất kỳ biểu đồ nào -> cả dashboard lọc theo khoảng đó */
function focusDays(a, b) { if (a == null || (a === S.from && b === S.to)) return false; if (!S.back) S.back = { a: S.from, b: S.to, p: S.preset }; setRange(a, b, 'custom', true); return true; }
function focusBucket(kf, k) { let a = null, b = null; for (let d = C.a; d <= C.b; d++) if (kf(d) === k) { if (a == null) a = d; b = d; } focusDays(a, b); }
function backRange() { const r = S.back; if (!r) return; S.back = null; if (r.p && r.p !== 'custom' && !String(r.p).startsWith('m')) { const [a, b] = presetRange(r.p); setRange(a, b, r.p); } else setRange(r.a, r.b, r.p); }
function setRange(a, b, preset, keepBack) { if (!keepBack) S.back = null; if (a > b) [a, b] = [b, a]; S.from = a; S.to = b; S.preset = preset || 'custom'; S.page = 0; S.prov = ''; store.set('lf-range', JSON.stringify({ a, b, p: S.preset })); render(); }
let SKU_OPTS = [];
const fold = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
function fillSkuSel(q) {
  const f = fold(q).trim(), list = f ? SKU_OPTS.filter(o => f.split(/\s+/).every(w => o.t.includes(w))) : SKU_OPTS, sel = $('#skuSel');
  sel.innerHTML = `<option value="">${f ? `${list.length} kết quả — chọn một SKU` : 'Tất cả phân loại'}</option>` + list.slice(0, 300).map(o => `<option value="${esc(o.s)}">${esc(o.l)}</option>`).join('');
  if (S.sku && !list.some(o => o.s === S.sku)) sel.insertAdjacentHTML('beforeend', `<option value="${esc(S.sku)}">${esc(S.sku)}</option>`);
  sel.value = S.sku;
}
function buildSelectors() {
  const [a] = dataBounds(), m0 = monthKey(a), m1 = monthKey(todayKey());
  let h = '<option value="">Chọn tháng…</option>'; for (let k = m1; k >= m0; k--) h += `<option value="${k}">${monthLabel(k)}</option>`; $('#monthSel').innerHTML = h;
  const skus = [...new Set(PRODUCTS.map(p => p[4]).concat(ORDERS.map(o => o.sku)).filter(Boolean))];
  SKU_OPTS = skus.map(s => { const M = MASTER[s] || {}, L = LIST[s] || {}; return { s, l: s + ' · ' + (M.name || L.model || L.name || ''), t: fold([s, M.name, M.line, M.group, M.group && TYPE4(M.group), M.cat, L.model, L.name].join(' ')) }; }).sort((a, b) => a.s.localeCompare(b.s)); fillSkuSel('');
  const cars = [...new Set(ORDERS.map(o => o.car).filter(Boolean))];
  $('#carrierSel').innerHTML = '<option value="">Tất cả</option>' + cars.map(c => `<option value="${esc(c)}">${esc(CARRIER_NAMES[c] || c)}</option>`).join('');
}
function bind() {
  $('#presets').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const [a, c] = presetRange(b.dataset.p); setRange(a, c, b.dataset.p); closeSheet(); });
  const onDate = () => { const a = isoToKey($('#dFrom').value), b = isoToKey($('#dTo').value); if (isFinite(a) && isFinite(b)) setRange(a, b, 'custom'); };
  $('#dFrom').addEventListener('change', onDate); $('#dTo').addEventListener('change', onDate);
  $('#monthSel').addEventListener('change', e => { if (!e.target.value) return; const k = +e.target.value; setRange(monthStart(k), monthEnd(k), 'm' + k); });
  $('#cmpSel').addEventListener('change', e => { S.cmp = e.target.value; store.set('lf-cmp', S.cmp); render(); });
  $('#skuSel').addEventListener('change', e => { S.sku = e.target.value; S.page = 0; render(); });
  $('#skuFind').addEventListener('input', e => { fillSkuSel(e.target.value); const sel = $('#skuSel'); if (e.target.value.trim() && sel.options.length === 2) { S.sku = sel.options[1].value; sel.value = S.sku; S.page = 0; render(); } });
  $('#skuFind').addEventListener('keydown', e => { if (e.key === 'Enter') { const sel = $('#skuSel'); if (sel.options.length > 1) { S.sku = sel.options[1].value; sel.value = S.sku; S.page = 0; render(); } } });
  $('#regionSel').addEventListener('change', e => { S.region = e.target.value; S.page = 0; render(); });
  $('#carrierSel').addEventListener('change', e => { S.carrier = e.target.value; S.page = 0; render(); });
  rngBind('deliv'); rngBind('hand');
  $('#delivCsv')?.addEventListener('click', exportDelivCSV);
  $('#handCsv')?.addEventListener('click', exportHandCSV);
  $('#pfSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setPf(b.dataset.pf); });
  $('#backRange').addEventListener('click', backRange);
  $('#resetFilters').addEventListener('click', () => { Object.assign(S, { sku: '', region: '', carrier: '', pf: '', hour: null, prov: '', q: '', status: '', page: 0 }); store.set('lf-pf-' + SHOP, ''); $('#orderSearch').value = ''; $('#skuFind').value = ''; fillSkuSel(''); $$('#statusSeg button').forEach(b => b.classList.toggle('on', !b.dataset.s)); render(); });
  $('#clearHour').addEventListener('click', () => { S.hour = null; render(); });
  $('#wardBack').addEventListener('click', () => { S.prov = ''; renderProv(); renderWard(); });
  const seg = (id, key, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S[key] = b.dataset.m ?? b.dataset.s; $$(id + ' button').forEach(x => x.classList.toggle('on', x === b)); if (key === 'status') S.page = 0; fn(); });
  seg('#dailyMetric', 'grain', renderDaily); seg('#colorGrain', 'colorGrain', renderColors); seg('#monthlyMetric', 'monthlyMetric', renderMonthly); seg('#statusSeg', 'status', renderOrders);
  let qt; $('#orderSearch').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { S.q = e.target.value; S.page = 0; renderOrders(); }, 150); });
  $('#exportBtn').addEventListener('click', exportCSV);
  $('#themeBtn').addEventListener('click', () => { const r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; r.dataset.theme = dark ? 'light' : 'dark'; store.set('lf-theme', r.dataset.theme); });
  $('#logoutBtn').addEventListener('click', () => { store.del('lf-key'); store.del('lf-keys'); location.reload(); });
  $('#shopSel').addEventListener('change', e => loadShop(e.target.value));
  let sq; $('#skuSearch').addEventListener('input', e => { clearTimeout(sq); sq = setTimeout(() => { SKU_Q = e.target.value; renderSkus(); }, 150); });
  $('#openFilters').addEventListener('click', openSheet); $('#tabFilters').addEventListener('click', openSheet); $('#closeFilters').addEventListener('click', closeSheet); $('#scrim').addEventListener('click', closeSheet);
  const secs = ['overview', 'sales', 'products', 'promos', 'customers', 'reviews', 'ads', 'orders'], names = { overview: 'Tổng quan', sales: 'Doanh số', products: 'Sản phẩm & giá', promos: 'Khuyến mãi & Flash Sale', customers: 'Khách hàng & khu vực', reviews: 'Đánh giá', ads: 'Shopee Ads', orders: 'Đơn hàng' };
  const onScroll = () => { $('#toolbar').classList.toggle('scrolled', scrollY > 60); if (document.body.dataset.role) return; let cur = 'overview'; secs.forEach(id => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 140) cur = id; });
    $('#tbTitle').textContent = names[cur]; $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === cur || ((cur === 'products' || cur === 'promos') && a.dataset.nav === 'sales' && a.closest('.tabbar')) || (cur === 'reviews' && a.dataset.nav === 'customers' && a.closest('.tabbar')) || (cur === 'orders' && a.dataset.nav === 'ads' && a.closest('.tabbar')))); };
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
  // màn theo bộ phận: #kho (kho hàng) và #ketoan (kế toán) chỉ hiện đúng 1 thẻ; link khác quay về dashboard đầy đủ
  const ROLES = { kho: { t: 'Kho · Bàn giao ĐVVC', fn: renderHand }, ketoan: { t: 'Kế toán · Giao thành công', fn: renderDeliv }, plan: { t: 'Projection plan · Kệ 3 tầng', fn: renderProj } };
  const route = () => { const h = location.hash.slice(1), role = ROLES[h] ? h : '', was = document.body.dataset.role || '';
    if (role) document.body.dataset.role = role; else delete document.body.dataset.role;
    Object.keys(ROLES).forEach(k => { const el = document.getElementById(k); if (el) el.hidden = k !== role; });
    if (role) { $('#tbTitle').textContent = ROLES[role].t; $('#tbRange').textContent = ''; $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === role)); scrollTo(0, 0); ROLES[role].fn(); }
    else { if (was) { render(); const el = h && document.getElementById(h); if (el) el.scrollIntoView(); else scrollTo(0, 0); } onScroll(); } };
  addEventListener('hashchange', route); route();
  let rw = innerWidth, rt; addEventListener('resize', () => { if (Math.abs(innerWidth - rw) < 20) return; rw = innerWidth; clearTimeout(rt); rt = setTimeout(render, 160); });
  $$('.side-nav a').forEach(a => a.addEventListener('click', closeSheet));
}
function openSheet() { $('#sidebar').classList.add('open'); $('#scrim').hidden = false; }
function closeSheet() { $('#sidebar').classList.remove('open'); $('#scrim').hidden = true; }
/* ---------- đơn giao thành công theo ngày (cho kế toán xuất hoá đơn) ---------- */
/* ---------- khoảng ngày dùng chung cho 2 thẻ "bàn giao ĐVVC" và "giao thành công" ---------- */
const RNG = { hand: null, deliv: null };
const isoKey = v => Math.floor(Date.parse(v + 'T00:00:00Z') / 1000 / DAY);
function rngGet(k) { if (!RNG[k]) { const y = todayKey() - 1; RNG[k] = { a: y, b: y, p: '-1' }; } return RNG[k]; }
function rngSet(k, a, b, p = '') { if (a > b) [a, b] = [b, a]; RNG[k] = { a, b, p }; k === 'hand' ? renderHand() : renderDeliv(); }
function rngPreset(k, v) { const t = todayKey(); v = +v; if (v <= 0) rngSet(k, t + v, t + v, String(v)); else rngSet(k, t - v + 1, t, String(v)); }
function rngUI(k) {
  const r = rngGet(k); $('#' + k + 'From').value = keyToISO(r.a); $('#' + k + 'To').value = keyToISO(r.b);
  $$('#' + k + 'Tools [data-rp]').forEach(b => b.classList.toggle('on', b.dataset.rp === r.p));
  return r;
}
function rngBind(k) {
  if (!$('#' + k + 'From')) return; // trang cũ còn trong bộ nhớ đệm: bỏ qua, không chặn đăng nhập
  $$('#' + k + 'Tools [data-rp]').forEach(b => b.addEventListener('click', () => rngPreset(k, b.dataset.rp)));
  $('#' + k + 'From').addEventListener('change', e => { if (!e.target.value) return; const r = rngGet(k), a = isoKey(e.target.value); rngSet(k, a, Math.max(a, r.b)); });
  $('#' + k + 'To').addEventListener('change', e => { if (!e.target.value) return; const r = rngGet(k), b = isoKey(e.target.value); rngSet(k, Math.min(r.a, b), b); });
}
const rngLabel = r => r.a === r.b ? 'ngày ' + dmy(r.a) : dmy(r.a) + ' – ' + dmy(r.b);
const rngFile = r => r.a === r.b ? keyToISO(r.a) : keyToISO(r.a) + '_' + keyToISO(r.b);
// cột biểu đồ: cả khoảng đã chọn; nếu chỉ 1 ngày thì hiện 14 ngày tới ngày đó để so (bấm cột = chọn ngày)
const rngDays = r => { const a = r.a === r.b ? r.b - 13 : r.a, out = []; for (let d = a; d <= r.b; d++) out.push(d); return out; };
const staleNote = r => { const endOfDay = (r.b + 1) * DAY - TZ, at = META.at ? new Date((META.at + TZ) * 1000) : null;
  return META.at && META.at < endOfDay ? `<b>Lưu ý:</b> dữ liệu cập nhật lúc ${p2(at.getUTCHours())}:${p2(at.getUTCMinutes())} ${p2(at.getUTCDate())}/${p2(at.getUTCMonth() + 1)} — phát sinh sau giờ này chưa có, bấm ⚡ Cập nhật dữ liệu rồi xem lại.` : ''; };

/* ---------- bàn giao ĐVVC theo ngày (giờ shipper quét lấy hàng thật) ---------- */
const HAND_CAR = ['SPX', 'GHN', 'VNP', 'GHTK', 'J&T'], HAND_COL = { SPX: 'var(--c-ads)', GHN: 'var(--c-blue)', VNP: 'var(--c-teal)', GHTK: 'var(--c-good)', 'J&T': 'var(--c-indigo)' };
const handCar = o => o.car || 'Khác', handU = o => o.gq ?? o.q;
// gồm cả đơn đã bị hủy / boom sau khi shipper lấy: kiện đó vẫn đã rời kho
const handOrders = (a, b = a) => ORDERS.filter(o => o.tp && dayKey(o.tp) >= a && dayKey(o.tp) <= b && (!S.pf || o.pf === S.pf)).sort((x, y) => x.tp - y.tp);
const handStatus = o => o.boom ? 'Boom (giao thất bại)' : o.cxShip ? 'Khách hủy khi đang giao' : o.cx ? 'Đã hủy sau khi lấy hàng' : o.fr ? 'Trả hàng hoàn tiền' : o.s;
function renderHand() {
  if (!$('#handCard') || !$('#handFrom')) return;
  const r = rngUI('hand'), one = r.a === r.b, os = handOrders(r.a, r.b), all = ORDERS.filter(o => o.tp);
  const cars = [...new Set([...HAND_CAR.filter(c => all.some(o => handCar(o) === c)), ...all.map(handCar)])];
  const by = (list, c) => list.filter(o => handCar(o) === c), U = list => sum(list, handU);
  $('#handKpi').innerHTML = [[os.length, 'kiện / đơn bàn giao'], [U(os), 'sản phẩm (kệ)'], ...cars.filter(c => by(os, c).length).map(c => [by(os, c).length + ' đơn · ' + U(by(os, c)) + ' sp', CARRIER_NAMES[c] || c])]
    .map(([v, l]) => `<div><b>${v}</b><span>${esc(l)}</span></div>`).join('');
  const days = rngDays(r), per = days.map(d => handOrders(d));
  colChart($('#handChart'), { labels: days.map(dm), series: cars.map(c => ({ vals: per.map(l => U(by(l, c))), color: HAND_COL[c] || 'var(--label-3)' })), yFmt: full, barLabel: v => v ? full(v) : '', height: 190, aria: 'Sản phẩm bàn giao ĐVVC theo ngày',
    tipFn: i => `<b>${dmy(days[i])}</b>` + tipRows([...cars.filter(c => by(per[i], c).length).map(c => [CARRIER_NAMES[c] || c, by(per[i], c).length + ' đơn · ' + U(by(per[i], c)) + ' sp', HAND_COL[c]]), ['Tổng', per[i].length + ' đơn · ' + U(per[i]) + ' sp'], ['Bấm để xem riêng ngày này', '']]),
    onClick: i => rngSet('hand', days[i], days[i]) });
  $('#handLegend').innerHTML = cars.map(c => `<span><i class="lg-bar" style="--c:${HAND_COL[c] || 'var(--label-3)'}"></i>${esc(CARRIER_NAMES[c] || c)}</span>`).join('') + '<span>Cột: số sản phẩm bàn giao</span>';
  // bảng tổng theo ngày chỉ hiện khi chọn nhiều ngày
  const cell = l => l.length ? `${l.length} đơn<em>${U(l)} sp</em>` : '–';
  if (one) $('#handSum').innerHTML = '';
  else {
    const dd = []; for (let d = r.b; d >= r.a; d--) dd.push(d);
    $('#handSum').innerHTML = `<table class="click"><thead><tr><th>Ngày</th>${cars.map(c => `<th class="r">${esc(c)}</th>`).join('')}<th class="r">Tổng</th></tr></thead><tbody>` +
      dd.map(d => { const l = handOrders(d); return `<tr data-day="${d}"><td>${dmy(d)}</td>${cars.map(c => `<td class="r"><span class="cell2">${cell(by(l, c))}</span></td>`).join('')}<td class="r"><b><span class="cell2">${cell(l)}</span></b></td></tr>`; }).join('') +
      `<tr class="total"><td><b>Cả khoảng</b></td>${cars.map(c => `<td class="r"><b><span class="cell2">${cell(by(os, c))}</span></b></td>`).join('')}<td class="r"><b><span class="cell2">${cell(os)}</span></b></td></tr></tbody></table>`;
    $$('#handSum tr[data-day]').forEach(tr => tr.addEventListener('click', () => rngSet('hand', +tr.dataset.day, +tr.dataset.day)));
  }
  const left = os.filter(o => o.cx).length;
  $('#handNote').innerHTML = [`${rngLabel(r)[0].toUpperCase() + rngLabel(r).slice(1)}: ${os.length} đơn, ${U(os)} sản phẩm đã được shipper lấy.`, left ? `${left} đơn trong số này sau đó bị hủy / boom (kiện vẫn đã rời kho).` : '', staleNote(r),
    one ? '' : 'Bấm một dòng để xem riêng ngày đó.', 'Đơn "Chờ lấy hàng" chưa được quét nên chưa tính.'].filter(Boolean).join(' ');
  $('#handTable').innerHTML = os.length ? `<p class="range-cap">Danh sách đơn · ${rngLabel(r)}</p><table class="orders-table"><thead><tr><th>Mã đơn</th><th>Shipper lấy lúc</th><th>ĐVVC</th><th>Ngày đặt</th><th>Sản phẩm</th><th class="r">SL</th><th>Trạng thái hiện tại</th></tr></thead><tbody>` +
    os.map(o => `<tr><td class="sn">${esc(o.sn)}</td><td><b>${fmtTs(o.tp)}</b></td><td>${esc(CARRIER_NAMES[o.car] || o.car || '–')}</td><td>${fmtTs(o.t)}</td><td><span class="cell2">${esc(o.sku)}<em>${esc(o.m)}</em></span></td><td class="r">${handU(o)}</td><td>${o.cx || o.fr ? `<span class="bad">${esc(handStatus(o))}</span>` : esc(handStatus(o))}</td></tr>`).join('') + '</tbody></table>'
    : `<p class="empty-note">Không có kiện nào được shipper lấy trong ${rngLabel(r)}.</p>`;
}
function exportHandCSV() {
  const r = rngGet('hand'), os = handOrders(r.a, r.b), q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const head = ['Mã đơn', 'Ngày bàn giao', 'Shipper lấy hàng lúc', 'ĐVVC', 'Kênh vận chuyển', 'Ngày đặt', 'SKU', 'Phân loại', 'SL', 'Trạng thái hiện tại', 'Tỉnh/thành'];
  const lines = os.map(o => [o.sn, dmy(dayKey(o.tp)), tsLabel(o.tp), CARRIER_NAMES[o.car] || o.car || '', o.chan, tsLabel(o.t), o.sku, o.m, handU(o), handStatus(o), o.prov].map(q).join(','));
  lines.push('');
  [...new Set(os.map(handCar))].forEach(c => { const l = os.filter(o => handCar(o) === c); lines.push([q('TỔNG ' + (CARRIER_NAMES[c] || c)), q(l.length + ' đơn'), '', '', '', '', '', '', q(sum(l, handU)), '', ''].join(',')); });
  lines.push([q('TỔNG'), q(os.length + ' đơn'), '', '', '', '', '', '', q(sum(os, handU)), '', ''].join(','));
  lines.push(''); lines.push(q(`Bàn giao ĐVVC ${rngLabel(r)} (GMT+7), theo giờ shipper quét lấy hàng. Dữ liệu Shopee cập nhật lúc ${META.at ? tsLabel(META.at) : ''}.`));
  const blob = new Blob(['\ufeff' + [head.map(q).join(',')].concat(lines).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${SHOPS[SHOP].slug}-ban-giao-dvvc_${rngFile(r)}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- đơn giao thành công (theo giờ ĐVVC báo giao) ---------- */
const delivOrders = (a, b = a) => ORDERS.filter(o => !o.cx && o.td && dayKey(o.td) >= a && dayKey(o.td) <= b && (!S.pf || o.pf === S.pf)).sort((x, y) => x.td - y.td);
function renderDeliv() {
  if (!$('#delivCard') || !$('#delivFrom')) return;
  const r = rngUI('deliv'), one = r.a === r.b, os = delivOrders(r.a, r.b), units = sum(os, o => o.q), nmv = sum(os, o => o.v), paid = sum(os, o => o.paid), ret = os.filter(o => o.ret).length;
  $('#delivKpi').innerHTML = [[os.length, 'đơn giao thành công'], [units, 'sản phẩm'], [money(nmv), 'NMV (giá bán)'], [money(nmv - sum(os, o => o.sh)), 'doanh thu hàng (sau voucher shop)'], [money(paid), 'khách thanh toán (gồm ship khách trả)'], [ret, 'đơn có yêu cầu trả hàng']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  const days = rngDays(r), cnt = days.map(d => delivOrders(d).length);
  colChart($('#delivChart'), { labels: days.map(dm), series: [{ vals: cnt, color: 'var(--c-teal)' }], yFmt: full, barLabel: v => v ? full(v) : '', height: 130, aria: 'Đơn giao thành công theo ngày',
    tipFn: i => `<b>${dmy(days[i])}</b>` + tipRows([['Giao thành công', cnt[i] + ' đơn'], ['Bấm để xem riêng ngày này', '']]), onClick: i => rngSet('deliv', days[i], days[i]) });
  $('#delivNote').innerHTML = [`${rngLabel(r)[0].toUpperCase() + rngLabel(r).slice(1)}: ${os.length} đơn${S.pf ? ' · đang lọc ' + (S.pf === 'tiktok' ? 'TikTok Shop' : 'Shopee') : ''}.`, staleNote(r),
    one ? '' : 'Bấm một cột để xem riêng ngày đó.', ORDERS.some(o => o.pf === 'tiktok') ? 'Đơn TikTok chưa có giờ giao thành công nên chưa tính ở đây.' : ''].filter(Boolean).join(' ');
  $('#delivTable').innerHTML = os.length ? `<p class="range-cap">Danh sách đơn · ${rngLabel(r)}</p><table class="orders-table"><thead><tr><th>Mã đơn</th><th>Giao thành công</th><th>Ngày đặt</th><th>Sản phẩm</th><th class="r">SL</th><th class="r">NMV</th><th class="r">Khách trả</th><th>Vận chuyển</th><th>Trạng thái</th></tr></thead><tbody>` +
    os.map(o => `<tr><td class="sn">${esc(o.sn)}${o.pf === 'tiktok' ? '<span class="pf-tag">TikTok</span>' : ''}</td><td><b>${fmtTs(o.td)}</b></td><td>${fmtTs(o.t)}</td><td><span class="cell2">${esc(o.sku)}<em>${esc(o.m)}</em></span></td><td class="r">${o.q}</td><td class="r"><b>${full(o.v)}</b></td><td class="r">${full(o.paid)}</td><td>${esc(CARRIER_NAMES[o.car] || o.car || '–')}</td><td>${esc(o.s)}${o.ret ? ' · <span class="bad">trả hàng</span>' : ''}</td></tr>`).join('') + '</tbody></table>'
    : `<p class="empty-note">Không có đơn giao thành công trong ${rngLabel(r)}.</p>`;
}
function exportDelivCSV() {
  const r = rngGet('deliv'), os = delivOrders(r.a, r.b), q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  // Khách thanh toán = Giá bán − Voucher shop − Voucher/trợ giá sàn + Phí ship khách trả (đúng số Shopee ghi ở đơn)
  const head = ['Mã đơn', 'Nền tảng', 'Giờ giao thành công', 'Ngày đặt', 'Trạng thái', 'Trả hàng', 'SKU', 'Phân loại', 'SL', 'Đơn giá', 'Giá bán (NMV)', 'Voucher shop', 'Doanh thu hàng = Giá bán − Voucher shop', 'Voucher/trợ giá sàn (sàn trả)', 'Phí ship khách trả', 'Khách thanh toán', 'Số tiền sàn chuyển cho shop', 'Trạng thái chốt doanh thu', 'Tỉnh/thành', 'ĐVVC'];
  const lines = os.map(o => [o.sn, o.pf === 'tiktok' ? 'TikTok Shop' : 'Shopee', tsLabel(o.td), tsLabel(o.t), o.s, o.ret ? 'có' : '', o.sku, o.m, o.q, o.p, o.v, o.sh, o.v - o.sh, o.pv, o.sb || 0, o.paid, o.income, o.fin ? 'đã chốt' : 'ước tính (sàn chưa chốt)', o.prov, CARRIER_NAMES[o.car] || o.car].map(q).join(','));
  const T = f => sum(os, f);
  lines.push(['TỔNG ' + os.length + ' đơn', '', '', '', '', '', '', '', T(o => o.q), '', T(o => o.v), T(o => o.sh), T(o => o.v - o.sh), T(o => o.pv), T(o => o.sb || 0), T(o => o.paid), T(o => o.income), os.filter(o => !o.fin).length + ' đơn ước tính', '', ''].map(q).join(','));
  lines.push('');
  lines.push(q(`Giao thành công ${rngLabel(r)} (GMT+7), theo giờ đơn vị vận chuyển báo giao hàng thành công. Dữ liệu Shopee cập nhật lúc ${META.at ? tsLabel(META.at) : ''}. "Số tiền sàn chuyển cho shop" của đơn ước tính có thể đổi khi Shopee chốt doanh thu.`));
  const blob = new Blob(['\ufeff' + [head.map(q).join(',')].concat(lines).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${SHOPS[SHOP].slug}-giao-thanh-cong_${rngFile(r)}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function exportCSV() {
  const rows = orderRows(), head = ['Mã đơn', 'Ngày đặt', 'Trạng thái', 'Phường/xã', 'Tỉnh/thành', 'Miền', 'SKU', 'Phân loại', 'SL', 'Giá bán', 'NMV', 'Khách trả', 'Phí cố định', 'Phí dịch vụ', 'Phí xử lý GD', 'PiShip', 'Hoa hồng Affiliate', 'Tổng phí sàn', 'Voucher shop', 'Voucher Shopee', 'Thực thu sản phẩm', 'Ship đi qua', 'Shopee chuyển', 'Đã chốt', 'Đối soát', 'ĐVVC', 'Kênh vận chuyển', 'Shipper lấy hàng lúc', 'Hẹn lấy hàng', 'Giao thành công lúc', 'Hoàn tiền', 'Ghi chú hủy / trả'];
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lines = rows.map(o => [o.sn, tsLabel(o.t), o.s, o.ward, o.prov, o.region, o.sku, o.m, o.q, o.p, o.cx ? 0 : o.v, o.paid, o.fx, o.sv, o.tx, o.pi, o.af, o.fee, o.sh, o.pv, o.cx ? 0 : o.prodNet, o.shipNet, o.cx ? 0 : o.income, o.fin ? 'có' : 'ước tính', o.recon == null ? '' : o.recon === 0 ? 'khớp' : 'lệch ' + o.recon, CARRIER_NAMES[o.car] || o.car, o.chan, o.tp ? tsLabel(o.tp) : '', !o.tp && o.slot ? pickupTxt(o).replace(/^Hẹn /, '') : '', o.td ? tsLabel(o.td) : '', o.rf || '', o.boom ? 'Boom (giao thất bại)' : o.cxShip ? 'Khách hủy khi đang giao' : o.fr ? 'Trả hàng hoàn tiền' : o.rf ? 'Hoàn tiền một phần' : ''].map(q).join(','));
  const blob = new Blob(['﻿' + [head.map(q).join(',')].concat(lines).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${SHOPS[SHOP].slug}-shopee_${keyToISO(S.from)}_${keyToISO(S.to)}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ================= boot ================= */
/* ---------- Projection plan kệ 3 tầng (bản nháp, dữ liệu trong data.projection) ---------- */
function projCalc(sc) {
  const P = PROJ, R = P.rates, n = P.months.length, old = sc === 'old';
  const g = old ? P.old.qty.slice() : P.green.qty.slice(), w = old ? Array(n).fill(0) : (P.white.scen[sc] || Array(n).fill(0)).slice();
  const aff = old ? P.old.aff : R.aff, comm = old ? P.old.comm : R.comm, cogsU = old ? P.old.cogsTotal / P.old.qty.reduce((a, b) => a + b, 0) : null;
  const rows = P.months.map((m, i) => {
    const q = g[i] + w[i], nmv = g[i] * P.green.price + w[i] * (old ? P.old.price : P.white.price);
    const fx = nmv * R.fixed, tx = nmv * R.tx, vx = nmv * R.vx, af = nmv * aff, inf = q * R.infra;
    const fee = fx + tx + vx + af + inf, ads = nmv * R.ads, rent = P.rent[i] || 0, netRev = nmv - fee - ads, com = netRev * comm;
    const profit = netRev - com - rent, cogs = old ? q * cogsU : g[i] * P.green.cogs + w[i] * P.white.cogs;
    return { m, g: g[i], w: w[i], q, gmv: q * P.list, nmv, fx, tx, vx, af, inf, fee, ads, feeAds: fee + ads, rent, netRev, com, profit, cogs, pc: profit - cogs };
  });
  const T = {}; ['g', 'w', 'q', 'gmv', 'nmv', 'fx', 'tx', 'vx', 'af', 'inf', 'fee', 'ads', 'feeAds', 'rent', 'netRev', 'com', 'profit', 'cogs', 'pc'].forEach(k => T[k] = sum(rows, r => r[k]));
  let sg = P.green.stock, sw = P.white.stock; rows.forEach(r => { sg -= r.g; sw -= r.w; r.endG = sg; r.endW = old ? null : sw; r.end = old ? P.green.stock + P.white.stock - sum(rows.slice(0, rows.indexOf(r) + 1), x => x.q) : sg + sw; });
  return { rows, T, aff, comm };
}
function projActual() { // thực tế theo tháng đặt hàng, tách màu
  const out = PROJ.months.map(() => ({ g: 0, w: 0, o: 0, q: 0, nmv: 0, inc: 0 })), t = todayKey();
  ORDERS.forEach(o => { if (o.cx || o.pf === 'tiktok') return; const i = PROJ.months.indexOf(keyToISO(o.day).slice(0, 7)); if (i < 0) return;
    const r = out[i]; r.q += o.q; r.nmv += o.v; r.inc += o.income || 0;
    colorLines([o]).forEach(l => { if (/trắng/i.test(l.color)) r.w += l.units; else if (/xanh/i.test(l.color)) r.g += l.units; else r.o += l.units; }); });
  PROJ.months.forEach((m, i) => { const a = isoToKey(m + '-01'); out[i].started = t >= a; out[i].live = t >= a && t <= monthEnd(monthKey(a)); out[i].span = monthEnd(monthKey(a)) - a + 1; out[i].el = Math.min(t, monthEnd(monthKey(a))) - a + 1; });
  return out;
}
function renderProj() {
  const el = $('#projCard'); if (!el) return;
  if (SHOP !== 'lf') { el.innerHTML = '<p class="empty-note">Projection plan hiện chỉ có cho Living Furniture (kệ 3 tầng).</p>'; return; }
  if (!PROJ) { el.innerHTML = '<p class="empty-note">Chưa có dữ liệu kế hoạch.</p>'; return; }
  const scs = Object.keys(PROJ.white.scen); if (!PROJ_SC || (PROJ_SC !== 'old' && !scs.includes(PROJ_SC))) PROJ_SC = scs[0];
  const sc = PROJ_SC, K = projCalc(sc), A = projActual(), R = PROJ.rates, M = PROJ.months, ml = m => 'T' + +m.slice(5) + '/' + m.slice(2, 4);
  const cmp = [...scs, 'old'].map(s => ({ s, name: s === 'old' ? 'Forecast cũ (chưa tách màu)' : s, ...projCalc(s) }));
  const aT = { g: sum(A, r => r.g), w: sum(A, r => r.w), q: sum(A, r => r.q), nmv: sum(A, r => r.nmv) };
  const curI = A.findIndex(r => r.live), doneP = sum(K.rows.filter((_, i) => A[i].started && !A[i].live), r => r.q) + (curI >= 0 ? K.rows[curI].q * A[curI].el / A[curI].span : 0);
  const netU = (price, comm) => (price * (1 - R.fixed - R.tx - R.vx - R.aff - R.ads) - R.infra) * (1 - comm), be = cogs => (cogs / (1 - R.comm) + R.infra) / (1 - R.fixed - R.tx - R.vx - R.aff - R.ads);
  const draft = PROJ.status !== 'approved';
  const head = `<div class="card-h"><div><h3>Kế hoạch tách màu Xanh & Trắng <span class="tag ${draft ? '' : 'ok'}" style="font-size:11px">${draft ? 'Bản nháp · chờ duyệt' : 'Đã duyệt'}</span></h3>
    <p class="card-sub">Nguồn: <a href="${esc(PROJ.source.url)}" target="_blank" rel="noopener">${esc(PROJ.source.title)}</a> · cập nhật ${esc(PROJ.updated.split('-').reverse().join('/'))}. ${draft ? 'Chưa thay KPI ở trang Tổng quan; khi kế hoạch được duyệt sẽ cập nhật lại KPI.' : ''}</p></div>
    <div class="seg" id="projSeg">${[...scs, 'old'].map(s => `<button data-sc="${esc(s)}" class="${s === sc ? 'on' : ''}">${s === 'old' ? 'Forecast cũ' : esc(s)}</button>`).join('')}</div></div>`;
  const tiles = `<div class="kpi-mini proj-mini">
    <div><b>${full(K.T.q)} kệ</b><span>Kế hoạch bán · xanh ${full(K.T.g)}${sc === 'old' ? '' : ' · trắng ' + full(K.T.w)}</span></div>
    <div><b>${short(K.T.nmv)} ₫</b><span>Net GMV kế hoạch (giá bán thực)</span></div>
    <div><b>${short(K.T.profit)} ₫</b><span>Profit chưa gồm COGS · sau thuê kho</span></div>
    <div><b class="${K.T.pc >= 0 ? 'good' : 'bad'}">${short(K.T.pc)} ₫</b><span>Lợi nhuận sau COGS · ${pct(K.T.pc / (K.T.nmv || 1), 2)} Net GMV</span></div>
    <div><b>${full(aT.q)} / ${full(Math.round(doneP))}</b><span>Thực tế / kế hoạch tới hôm nay (kệ) · ${doneP ? pct(aT.q / doneP, 0) : '–'}</span></div>
    <div><b>${full(PROJ.green.stock - aT.g)} · ${full(PROJ.white.stock - aT.w)}</b><span>Tồn ước tính hiện tại: xanh · trắng (tồn đầu ${full(PROJ.green.stock)} · ${full(PROJ.white.stock)} trừ đã bán)</span></div></div>`;
  const chart = `<div class="cards-2 kpi-charts"><div><h4>Kệ bán theo tháng · kế hoạch tách màu</h4><div class="chart" id="projChart"></div>
      <div class="legend"><span><i class="lg-bar" style="--c:var(--c-teal)"></i>Xanh KH</span><span><i class="lg-bar" style="--c:#cdbfae"></i>Trắng KH</span><span><i class="lg-line" style="--c:var(--c-blue)"></i>Thực tế (tổng kệ)</span></div></div>
    <div><h4>Tồn kho cuối kỳ · kế hoạch</h4><div class="chart" id="projStock"></div>
      <div class="legend"><span><i class="lg-bar" style="--c:var(--c-teal)"></i>Xanh</span><span><i class="lg-bar" style="--c:#cdbfae"></i>Trắng</span><span><i class="lg-line" style="--c:var(--c-blue)"></i>Tồn thực tế ước tính</span></div></div></div>`;
  const pa = `<h4 class="proj-h">Kế hoạch so với thực tế</h4><div class="tbl-scroll"><table class="kpitable proj-t"><thead><tr><th>Tháng</th><th class="r">Xanh KH</th><th class="r">Xanh TT</th><th class="r">Trắng KH</th><th class="r">Trắng TT</th><th class="r">Tổng KH</th><th class="r">Tổng TT</th><th class="r">% đạt</th><th class="r">Net GMV KH</th><th class="r">NMV TT</th></tr></thead><tbody>${K.rows.map((r, i) => { const a = A[i], f = a.live ? a.span / a.el : 1, rr = a.started && r.q ? a.q * f / r.q : null;
      return `<tr><td>${ml(r.m)}${a.live ? ' <span class="muted">(đến nay)</span>' : ''}</td><td class="r">${full(r.g)}</td><td class="r">${a.started ? full(a.g) : '–'}</td><td class="r">${sc === 'old' ? '–' : full(r.w)}</td><td class="r">${a.started ? full(a.w) : '–'}</td><td class="r">${full(r.q)}</td><td class="r">${a.started ? full(a.q) : '–'}</td><td class="r">${rr == null ? '–' : `<span class="${rr >= 1 ? 'good' : 'bad'}">${pct(rr, 0)}</span>${a.live ? '<em class="muted"> dự phóng</em>' : ''}`}</td><td class="r">${full(r.nmv)}</td><td class="r">${a.started ? full(a.nmv) : '–'}</td></tr>`; }).join('')}
      <tr class="hl"><td>Tổng</td><td class="r">${full(K.T.g)}</td><td class="r">${full(aT.g)}</td><td class="r">${sc === 'old' ? '–' : full(K.T.w)}</td><td class="r">${full(aT.w)}</td><td class="r">${full(K.T.q)}</td><td class="r">${full(aT.q)}</td><td class="r">–</td><td class="r">${full(K.T.nmv)}</td><td class="r">${full(aT.nmv)}</td></tr></tbody></table></div>
    <p class="card-sub">Thực tế: đơn Shopee không hủy, theo ngày đặt; màu lấy theo phân loại sản phẩm. NMV thực tế là giá shop bán (trước voucher), Net GMV kế hoạch là giá bán thực ${short(PROJ.green.price)} ₫ (xanh) / ${short(PROJ.white.price)} ₫ (trắng). Tháng đang chạy: % đạt dự phóng theo số ngày đã qua.</p>`;
  const PL = [['Sản lượng bán (kệ)', 'q', 'b'], ['· Kệ xanh', 'g', 's'], ['· Kệ trắng', 'w', 's'], ['Tổng GMV niêm yết (' + short(PROJ.list) + ')', 'gmv', ''], ['Doanh thu thực tế (Net GMV)', 'nmv', 'b'],
    ['Phí cố định sàn (' + pct(R.fixed, 2) + ')', 'fx', 's'], ['Phí xử lý giao dịch (' + pct(R.tx) + ')', 'tx', 's'], ['Phí gói Voucher Xtra (' + pct(R.vx) + ')', 'vx', 's'], ['Affiliate (' + pct(K.aff) + ')', 'af', 's'], ['Hạ tầng & PiShip/SFR (' + full(R.infra) + ' ₫/đơn)', 'inf', 's'],
    ['Tổng chi phí sàn', 'fee', 'b'], ['Chi phí quảng cáo (' + pct(R.ads) + ')', 'ads', 's'], ['Tổng chi phí sàn & Ads', 'feeAds', 'b'], ['Doanh thu thuần thực về (Net Revenue)', 'netRev', 'hl'],
    ['Commission (' + pct(K.comm, 1) + ' Net Revenue)', 'com', 's'], ['Thuê kho Suối Nghệ', 'rent', 's'], ['Profit (chưa gồm COGS)', 'profit', 'hl'], ['Giá vốn (COGS)', 'cogs', 's'], ['Lợi nhuận sau COGS', 'pc', 'hl2']];
  const pl = `<h4 class="proj-h">Dự phóng lãi lỗ theo tháng · ${sc === 'old' ? 'Forecast cũ' : esc(sc)}</h4><div class="tbl-scroll"><table class="kpitable proj-t"><thead><tr><th>Hạng mục</th><th class="r">Tổng</th>${M.map(m => `<th class="r">${ml(m)}</th>`).join('')}</tr></thead><tbody>
    ${PL.map(([l, k, c]) => `<tr class="${c}"><td>${l}</td><td class="r">${k === 'w' && sc === 'old' ? '–' : full(K.T[k])}</td>${K.rows.map(r => `<td class="r${r[k] < 0 ? ' bad' : ''}">${k === 'w' && sc === 'old' ? '–' : full(r[k])}</td>`).join('')}</tr>`).join('')}
    <tr><td>Biên lợi nhuận sau COGS / Net GMV</td><td class="r">${pct(K.T.pc / (K.T.nmv || 1), 2)}</td>${K.rows.map(r => `<td class="r${r.pc < 0 ? ' bad' : ''}">${r.nmv ? pct(r.pc / r.nmv, 1) : '–'}</td>`).join('')}</tr>
    <tr><td>Tồn kho cuối kỳ (kệ)</td><td class="r">${full(K.rows[K.rows.length - 1].end)}</td>${K.rows.map(r => `<td class="r">${full(r.end)}</td>`).join('')}</tr></tbody></table></div>`;
  const CM = [['Xanh bán được (kệ)', x => x.s === 'old' ? 'Chưa tách' : full(x.T.g)], ['Trắng bán được (kệ)', x => x.s === 'old' ? 'Chưa tách' : full(x.T.w)], ['Tổng bán (kệ)', x => full(x.T.q)],
    ['Trắng còn tồn cuối T5/2027', x => x.s === 'old' ? 'Chưa tách' : full(PROJ.white.stock - x.T.w)], ['Net GMV', x => full(x.T.nmv)], ['Profit (chưa gồm COGS)', x => full(x.T.profit)], ['Giá vốn (COGS)', x => full(x.T.cogs)],
    ['Lợi nhuận sau COGS', x => `<b class="${x.T.pc >= 0 ? 'good' : 'bad'}">${full(x.T.pc)}</b>`], ['Biên lợi nhuận sau COGS', x => pct(x.T.pc / (x.T.nmv || 1), 2)]];
  const cmpT = `<h4 class="proj-h">So sánh phương án</h4><div class="tbl-scroll"><table class="kpitable proj-t"><thead><tr><th>Hạng mục</th>${cmp.map(x => `<th class="r${x.s === sc ? ' proj-on' : ''}">${esc(x.name)}</th>`).join('')}</tr></thead><tbody>${CM.map(([l, f]) => `<tr><td>${l}</td>${cmp.map(x => `<td class="r${x.s === sc ? ' proj-on' : ''}">${f(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const gN = netU(PROJ.green.price, R.comm), wN = netU(PROJ.white.price, R.comm);
  const ue = `<div class="cards-2 proj-2"><div><h4 class="proj-h">Giá & đơn vị kinh tế / kệ</h4><div class="tbl-scroll"><table class="kpitable"><thead><tr><th></th><th class="r">Xanh</th><th class="r">Trắng</th></tr></thead><tbody>
      <tr><td>Giá bán thực</td><td class="r">${full(PROJ.green.price)}</td><td class="r">${full(PROJ.white.price)}</td></tr><tr><td>Giá niêm yết</td><td class="r">${full(PROJ.list)}</td><td class="r">${full(PROJ.list)}</td></tr>
      <tr><td>Tồn kho đầu kỳ 1/11/2026</td><td class="r">${full(PROJ.green.stock)}</td><td class="r">${full(PROJ.white.stock)}</td></tr><tr><td>Giá vốn COGS</td><td class="r">${full(PROJ.green.cogs)}</td><td class="r">${full(PROJ.white.cogs)}</td></tr>
      <tr><td>Thực thu sau phí & commission</td><td class="r">${full(Math.round(gN))}</td><td class="r">${full(Math.round(wN))}</td></tr>
      <tr class="hl"><td>Lợi nhuận / kệ sau COGS</td><td class="r">${full(Math.round(gN - PROJ.green.cogs))}</td><td class="r">${full(Math.round(wN - PROJ.white.cogs))}</td></tr>
      <tr><td>Giá bán hoà vốn</td><td class="r">${full(Math.round(be(PROJ.green.cogs)))}</td><td class="r">${full(Math.round(be(PROJ.white.cogs)))}</td></tr></tbody></table></div><p class="card-sub">Chưa trừ thuê kho.</p></div>
    <div><h4 class="proj-h">Tỷ lệ phí dùng trong kế hoạch</h4><div class="tbl-scroll"><table class="kpitable"><tbody>
      <tr><td>Phí cố định sàn</td><td class="r">${pct(R.fixed, 2)}</td></tr><tr><td>Phí xử lý giao dịch</td><td class="r">${pct(R.tx)}</td></tr><tr><td>Voucher Xtra</td><td class="r">${pct(R.vx)}</td></tr>
      <tr><td>Affiliate</td><td class="r">${pct(R.aff)}${sc === 'old' ? ' (Forecast cũ ' + pct(PROJ.old.aff) + ')' : ''}</td></tr><tr><td>Quảng cáo</td><td class="r">${pct(R.ads)}</td></tr><tr><td>Hạ tầng & PiShip/SFR</td><td class="r">${full(R.infra)} ₫/đơn</td></tr>
      <tr><td>Commission (trên doanh thu thuần)</td><td class="r">${pct(R.comm)}${sc === 'old' ? ' (Forecast cũ ' + pct(PROJ.old.comm) + ')' : ''}</td></tr><tr><td>Thuê kho Suối Nghệ</td><td class="r">${M.map((m, i) => PROJ.rent[i] ? ml(m) : '').filter(Boolean).join(', ')}: ${short(PROJ.rent.find(Boolean) || 0)} ₫/tháng</td></tr></tbody></table></div>
      <ul class="proj-notes">${(PROJ.notes || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></div>`;
  el.innerHTML = head + tiles + chart + pa + pl + cmpT + ue;
  $$('#projSeg button').forEach(b => b.addEventListener('click', () => { PROJ_SC = b.dataset.sc; renderProj(); }));
  const labels = M.map(ml), act = A.map(a => a.started ? a.q : null);
  colChart($('#projChart'), { labels, series: [{ vals: K.rows.map(r => r.g), color: 'var(--c-teal)' }, { vals: K.rows.map(r => r.w), color: '#cdbfae' }], lines: [{ vals: act, color: 'var(--c-blue)' }], yFmt: full, y2Fmt: full, barLabel: full, height: 240, every: 1, sharedAxis: true, aria: 'Kệ kế hoạch theo màu và thực tế theo tháng',
    tipFn: i => `<b>${labels[i]}</b>` + tipRows([['Xanh KH / TT', `${full(K.rows[i].g)} / ${A[i].started ? full(A[i].g) : '–'}`, 'var(--c-teal)'], ['Trắng KH / TT', `${full(K.rows[i].w)} / ${A[i].started ? full(A[i].w) : '–'}`, '#cdbfae'], ['Tổng KH / TT', `${full(K.rows[i].q)} / ${A[i].started ? full(A[i].q) : '–'}`, 'var(--c-blue)'], ['Net GMV KH', short(K.rows[i].nmv)], ['Lợi nhuận sau COGS KH', short(K.rows[i].pc)]]) });
  let cg = PROJ.green.stock, cw = PROJ.white.stock; const actEnd = A.map(a => a.started ? (cg -= a.g, cw -= a.w, cg + cw) : null);
  colChart($('#projStock'), { labels, series: [{ vals: K.rows.map(r => sc === 'old' ? r.end : r.endG), color: 'var(--c-teal)' }, { vals: K.rows.map(r => sc === 'old' ? 0 : r.endW), color: '#cdbfae' }], lines: [{ vals: actEnd, color: 'var(--c-blue)' }], yFmt: full, y2Fmt: full, barLabel: full, height: 240, every: 1, sharedAxis: true, aria: 'Tồn kho cuối kỳ kế hoạch',
    tipFn: i => `<b>Cuối ${labels[i]}</b>` + tipRows([['Xanh KH', full(K.rows[i].endG), 'var(--c-teal)'], sc === 'old' ? null : ['Trắng KH', full(K.rows[i].endW), '#cdbfae'], ['Tổng KH', full(K.rows[i].end)], ['Tồn thực tế ước tính', actEnd[i] == null ? '–' : full(actEnd[i]), 'var(--c-blue)']]) });
}
/* ===== Livestream deep-dive (Shopee Live + TikTok LIVE) =====
   Dữ liệu thô: data.liveRaw = { shopee: {sessionId: {...}}, tiktok: {roomId: {...}} } (đọc từ Kênh Người Bán / TikTok Seller Center, chỉ đọc).
   File này dùng các hàm chung trong app.js: $, $$, esc, full, short, money, pct, colChart, barList, bindTips, tipRows, tip, untip. */
let LIVE_S = [], LD = { pf: '', sel: null };
const LV_SRC_SHOPEE = { 1: 'Trang shop', 2: 'Tìm kiếm', 3: 'Giỏ hàng', 4: 'Gợi ý (Recommendation)', 5: 'Đơn mua của tôi', 6: 'Tab Live', 7: 'Live ở Trang chủ', 8: 'Chat', 9: 'Video', 99: 'Khác' };
const LV_SRC_TT = { foru: 'Dành cho bạn (For You)', square: 'Quảng trường LIVE', others: 'Khác', message: 'Tin nhắn / thông báo', search: 'Tìm kiếm', follow: 'Đang theo dõi', mall: 'Shop Mall', profile: 'Trang cá nhân', video: 'Video ngắn', ads: 'Quảng cáo', live_cell_click: 'Bấm vào ô LIVE', live_cell_draw: 'Lướt vào LIVE', video_head_draw: 'Lướt từ video', video_head_click: 'Bấm avatar trên video', live_top: 'Thanh LIVE đầu trang', live_cell: 'Ô LIVE' };
const LV_PF = { shopee: { name: 'Shopee Live', c: 'var(--c-ads)' }, tiktok: { name: 'TikTok LIVE', c: 'var(--c-indigo)' } };
const num = v => v == null || v === '' ? null : typeof v === 'object' ? +(v.amount ?? 0) : +v;
const fmtDur = s => { s = Math.round(s || 0); const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h}h${p2(m)}` : `${m} phút`; };
const fmtSec = s => s == null ? '–' : s >= 60 ? `${Math.floor(s / 60)}p${p2(Math.round(s % 60))}s` : `${Math.round(s)}s`;
const vnTime = t => { const d = new Date((t + 7 * 3600) * 1000); return { d, day: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getUTCDay()], txt: `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`, h: d.getUTCHours() }; };

function normLive(raw) {
  const out = [];
  Object.entries((raw && raw.shopee) || {}).forEach(([id, s]) => {
    const p = (s.det && s.det.performance) || {}, o = s.ov || {}, r = s.row || {}, c = s.coord || [], eng = o.engagementData || {};
    const start = Math.round((s.det && s.det.liveInfo ? s.det.liveInfo.startTime : r.startTime) / 1000), dur = Math.round((r.duration || (s.det && s.det.liveInfo && s.det.liveInfo.duration) || 0) / 1000);
    const prods = ((s.prods && s.prods.list) || []).map(x => ({ name: x.title || '', expo: null, clicks: x.clicks || 0, atc: x.atc || 0, orders: x.placedOrders || 0, units: x.placedItemSold || 0, gmv: x.placedSales || 0, conf: x.confirmedSales || 0, stock: null, price: x.minPrice || null, pinned: null }));
    const ccu = c.map(x => x[1] || 0).filter(v => v > 0);
    out.push({ pf: 'shopee', id, title: r.title || (s.det && s.det.liveInfo && s.det.liveInfo.title) || '', start, dur,
      uv: p.viewers ?? r.viewers ?? 0, pv: p.views ?? o.views ?? 0, pcu: o.pcu ?? (ccu.length ? Math.max(...ccu) : null), acu: ccu.length ? ccu.reduce((a, b) => a + b, 0) / ccu.length : null,
      avgWatch: o.avgViewTime != null ? o.avgViewTime / 1000 : (r.avgViewsDuration || 0) / 1000, watch1m: null, impressions: null, enter: null,
      likes: p.likes ?? eng.likes ?? 0, comments: p.comments ?? 0, shares: p.shares ?? eng.shares ?? 0, follows: eng.newFollowers ?? null,
      pViews: null, pClicks: prods.reduce((a, x) => a + x.clicks, 0), atc: o.atc ?? r.atc ?? 0, orders: p.placedOrders || 0, gmv: p.placedSales || 0, confOrders: p.confirmedOrders || 0, confGmv: p.confirmedSales || 0, buyers: p.placedBuyers || 0,
      livePrice: !!(s.det && s.det.promotion && (s.det.promotion.streamingPriceSets || []).length), coins: !!(s.det && s.det.promotion && s.det.promotion.coinsRound), nProducts: (s.prods && s.prods.total) || prods.length,
      sources: (s.traffic || []).filter(x => x.view).map(x => ({ name: LV_SRC_SHOPEE[x.sourceId] || 'Nguồn ' + x.sourceId, views: x.view, enter: null, show: null })).sort((a, b) => b.views - a.views),
      products: prods, trendStep: 60,
      trend: c.map(x => ({ t: x[0], ccu: x[1] || 0, pv: x[3] || 0, cmt: x[6] || 0, atc: x[7] || 0, ord: x[8] || 0, show: null })), cmts: [], bench: [] });
  });
  Object.entries((raw && raw.tiktok) || {}).forEach(([id, s]) => {
    const c = s.core || {}, r = s.row || {}, tr = s.trend || {};
    const segs = (s.prods && s.prods.segments) || [], plist = (segs[0] && segs[0].stats) || [];
    const prods = plist.map(x => ({ name: x.name || '', expo: x.exposure_cnt || 0, clicks: Math.round((x.exposure_cnt || 0) * (+x.click_through_rate || 0)), atc: x.add_shop_cart_cnt || 0, orders: x.sales ? null : 0, units: x.sales || 0, gmv: num(x.gmv_local) || 0, conf: null, stock: x.inventory_left_cnt ?? null, price: null, pinned: !!x.is_pinned }));
    const srcs = (((s.source || {}).stats || {}).all_traffic_distribution || []).map(m => { const ms = m.main_source || {}; return { name: LV_SRC_TT[ms.source_name] || ms.source_name, views: ms.watch_pv || 0, show: ms.show_pv || 0, enter: +ms.enter_room_rate || 0, detail: (m.detail_source || []).map(d => ({ name: LV_SRC_TT[d.source_name] || d.source_name, views: d.watch_pv || 0, show: d.show_pv || 0 })) }; }).sort((a, b) => b.views - a.views);
    const keys = (tr['20'] || tr['92'] || tr['22'] || []).map(x => x[0]), at = (k, i) => (tr[k] && tr[k][i] ? tr[k][i][1] : 0);
    const pViews = c.product_view_cnt || 0;
    out.push({ pf: 'tiktok', id, title: r.live_name || (r.room_info && r.room_info.room_title) || '', start: r.start_timestamp, dur: r.duration || (r.end_timestamp - r.start_timestamp),
      uv: c.watch_uv || 0, pv: c.watch_pv || 0, pcu: c.peak_concurrent_user_cnt ?? null, acu: c.avg_concurrent_user_cnt ?? null, avgWatch: c.avg_view_duration != null ? +c.avg_view_duration : null, watch1m: c.watch_pv_one_min_plus ?? null,
      impressions: c.client_show_cnt || 0, enter: c.valid_enter_room_rate != null ? +c.valid_enter_room_rate : (c.enter_room_rate != null ? +c.enter_room_rate : null),
      likes: c.likes || 0, comments: c.accumulated_comment_cnt || 0, shares: c.accumulated_sharing_cnt || 0, follows: c.accumulated_new_follower_cnt ?? null,
      pViews, pClicks: Math.round(pViews * (+c.product_click_rate || 0)), atc: prods.reduce((a, x) => a + x.atc, 0), orders: c.created_order_cnt || 0, gmv: num(c.gmv_local) || 0, confOrders: c.paid_order_cnt || 0, confGmv: num(c.gmv_local) || 0, buyers: c.buyer_cnt || 0,
      buyNow: c.click_to_buy_now_rate != null ? +c.click_to_buy_now_rate : null, livePrice: false, coins: false, nProducts: c.product_cnt || prods.length,
      sources: srcs, products: prods, trendStep: 300,
      trend: keys.map((t, i) => ({ t, ccu: at('22', i), pv: at('20', i), cmt: at('60', i), atc: 0, ord: at('6', i), show: at('92', i) })).filter((x, i, a) => i >= a.findIndex(y => y.pv || y.show) || false),
      cmts: (s.comments || []).map(x => x[1]).filter(Boolean), bench: (s.benchmark || []).filter(b => b[1] != null).map(b => [b[0], +b[1]]) });
  });
  return out.sort((a, b) => b.start - a.start);
}

/* phân loại bình luận theo chủ đề (không lưu tên người bình luận) */
const CMT_RULES = [
  ['Minigame & quà tặng', /quà|tặng|minigame|giveaway|cú pháp|trúng|quay số|bốc thăm|\bfl\b|đã fl|follow|nhắn tin|\bib\b|inbox|đã gửi/i],
  ['Giá & ưu đãi', /giá|bao nhiêu|\bbn\b|bnh|ưu đãi|voucher|mã giảm|sale|giảm|khuyến mãi|deal|rẻ|trả góp|freeship/i],
  ['Tư vấn kỹ thuật & tương thích', /lens|ống kính|ngàm|ftz|tương thích|lắp|ổn (ko|không)|\bf\/?\d|\d+\s?mm|\bafs?\b|cảm biến|iso|quay|chụp|vlog|so sánh|nên mua|hay là|khác gì/i],
  ['Hỏi còn hàng / mẫu máy', /còn (bán|hàng|ko|không|k\b)|có .{0,25}(ko|không|khum|hem|k)\b|shop có|bán .{0,20}(ko|không|k)\b|ship|giao hàng|bảo hành/i],
  ['Chào hỏi & cảm xúc', /chào|hello|\bhi\b|quào|wow|haha|hihi|hiu|iu|đẹp|xinh|dễ thương|❤|👏|😍|🥰|=\)|:\)|:v|\[/i]
];
const MODEL_RE = /\b(z\s?f\s?c|zfc|zf|z\s?\d{1,2}\s?(?:ii{1,2}|mark\s?ii{1,2}|m2|m3)?|d\s?\d{2,4}|p\s?\d{3,4}|coolpix|\d{2,3}\s?-\s?\d{2,3}(?:\s?mm)?|ftz)\b/gi;
function cmtInsight(list) {
  const cats = Object.fromEntries(CMT_RULES.map(r => [r[0], 0]).concat([['Khác', 0]])), models = {}, qs = [];
  list.forEach(t => { const r = CMT_RULES.find(r => r[1].test(t)), bare = t.replace(/@\S+/g, '').trim(); cats[r ? r[0] : (bare.length <= 6 || !/[a-zà-ỹ]{2}/i.test(bare) ? 'Chào hỏi & cảm xúc' : 'Khác')]++;
    (t.match(MODEL_RE) || []).forEach(m => { const k = m.toUpperCase().replace(/\s+/g, '').replace('MARKII', 'II').replace(/^ZFC$/, 'Zfc').replace(/^ZF$/, 'Zf'); if (/^\d{2,3}-\d{2,3}/.test(k) || /^(Z(5|6|7|8|9|30|50|R)(II|III)?|Zfc|Zf|D\d{2,4}|P\d{3,4}|FTZ|COOLPIX)$/i.test(k)) models[k] = (models[k] || 0) + 1; });
    if (/\?|ko ạ|không ạ|k ạ|ko shop|không shop|khum|hem|sao ạ|nào|gì|bao nhiêu|được ko|đc ko|đc kh/i.test(t) && t.length > 8) qs.push(t); });
  return { cats, models: Object.entries(models).sort((a, b) => b[1] - a[1]).slice(0, 10), qs };
}
const TT_BENCH = { 10: 'Tỷ lệ click', 18: 'Người xem', 20: 'Lượt xem', 23: 'Lượt hiển thị', 60: 'Bình luận', 61: 'Chia sẻ', 62: 'Follow mới', 70: 'Lượt hiển thị sản phẩm', 71: 'Lượt click sản phẩm', 310: 'Tỷ lệ bình luận', 312: 'Tỷ lệ thích', 313: 'Tỷ lệ chia sẻ', 314: 'Tỷ lệ hiển thị sản phẩm', 315: 'Tỷ lệ follow', 316: 'Tỷ lệ hiển thị thẻ sản phẩm', 330: 'Tỷ lệ vào phòng', 331: 'Tỷ lệ vào phòng (xem trước)', 332: 'Tỷ lệ xem trên 1 phút', 349: 'Thời gian xem TB' };

function liveAgg(ss) {
  const s = k => ss.reduce((a, x) => a + (x[k] || 0), 0);
  const uv = s('uv'), dur = s('dur');
  return { n: ss.length, dur, uv, pv: s('pv'), pcu: Math.max(0, ...ss.map(x => x.pcu || 0)), comments: s('comments'), likes: s('likes'), shares: s('shares'), follows: s('follows'), pClicks: s('pClicks'), atc: s('atc'), orders: s('orders'), gmv: s('gmv'), confOrders: s('confOrders'), confGmv: s('confGmv'),
    avgWatch: uv ? ss.reduce((a, x) => a + (x.avgWatch || 0) * (x.uv || 0), 0) / uv : null, impressions: s('impressions') };
}

/* Nhận định tự động — câu chữ trung tính, mang tính xây dựng */
function liveInsights(ss) {
  const good = [], opp = [], next = [], A = liveAgg(ss), T = ss.filter(x => x.pf === 'tiktok'), S = ss.filter(x => x.pf === 'shopee');
  const aT = liveAgg(T), aS = liveAgg(S);
  // ghép phiên phát song song (cùng lúc trên 2 sàn, lệch ≤ 15 phút)
  const pairs = T.map(t => [t, S.find(s => Math.abs(s.start - t.start) <= 900)]).filter(p => p[1]);
  if (A.n) good.push(`Đã thực hiện <b>${A.n} phiên</b> livestream (${fmtDur(A.dur)}), tiếp cận <b>${full(A.uv)}</b> người xem${A.impressions ? ` và <b>${full(A.impressions)}</b> lượt hiển thị phòng live trên TikTok` : ''}. Đây là nền tảng dữ liệu tốt để tối ưu dần qua từng buổi.`);
  if (aT.n && aT.uv) {
    const cr = aT.comments / aT.uv; if (cr >= 0.1) good.push(`Mức tương tác trên TikTok rất tích cực: <b>${full(aT.comments)}</b> bình luận, tương đương <b>${full(Math.round(cr * 100))}</b> bình luận trên mỗi 100 người xem, cùng <b>${full(aT.likes)}</b> lượt thích. Người xem quan tâm và sẵn sàng trao đổi với host.`);
    const bestW = T.slice().sort((a, b) => (b.avgWatch || 0) - (a.avgWatch || 0))[0]; if (bestW && T.length > 1) good.push(`Phiên <b>${esc(bestW.title)}</b> giữ chân người xem tốt nhất (${fmtSec(bestW.avgWatch)} mỗi lượt xem) — có thể tham khảo cách mở đầu và nhịp nội dung của phiên này.`);
  }
  T.forEach(t => { const pos = [...new Map(t.bench.map(b => [b[0], b])).values()].filter(b => b[1] >= 0.2 && TT_BENCH[b[0]]); if (pos.length) good.push(`Phiên <b>${esc(t.title)}</b> vượt các phiên LIVE tương tự ở: ${pos.map(b => `${TT_BENCH[b[0]].toLowerCase()} (+${pct(b[1], 0)})`).join(', ')} — host giới thiệu sản phẩm thường xuyên và người xem có nhu cầu tìm hiểu.`); });
  const lp0 = S.filter(x => x.livePrice); if (lp0.length) good.push(`Đã bắt đầu dùng <b>giá chỉ có trên Live</b> ở Shopee (phiên ${lp0.map(x => vnTime(x.start).txt).join(', ')}) — nên duy trì và đo lại tác động khi lưu lượng phòng live lớn hơn.`);
  const bestS = S.slice().sort((a, b) => b.gmv - a.gmv)[0];
  if (bestS && bestS.gmv > 0) good.push(`Phiên Shopee <b>${vnTime(bestS.start).txt}</b> ghi nhận <b>${bestS.orders}</b> đơn đặt (${short(bestS.gmv)} ₫), cho thấy livestream có thể chuyển đổi tốt với sản phẩm giá trị cao khi có lưu lượng phù hợp${/^0?7\/07/.test(vnTime(bestS.start).txt) ? ' (phiên này trùng ngày hội 7.7 của Shopee)' : ''}.`);
  // lưu lượng
  T.forEach(t => { if (t.enter != null && t.impressions) { const b = (t.bench.find(x => x[0] === 330) || [])[1]; if (b != null && b < -0.1) opp.push(`Phiên <b>${esc(t.title)}</b>: ${full(t.impressions)} lượt hiển thị nhưng tỷ lệ vào phòng ${pct(t.enter, 1)}, thấp hơn khoảng ${pct(-b, 0)} so với các phiên LIVE tương tự mà TikTok đối chiếu. Ảnh bìa, tiêu đề và 30 giây đầu là các điểm có thể thử điều chỉnh.`); } });
  if (aT.n) { const fy = {}; T.forEach(t => t.sources.forEach(s => fy[s.name] = (fy[s.name] || 0) + s.views)); const tot = Object.values(fy).reduce((a, b) => a + b, 0), top = Object.entries(fy).sort((a, b) => b[1] - a[1])[0];
    if (top && tot) opp.push(`Khoảng <b>${pct(top[1] / tot, 0)}</b> lượt xem TikTok đến từ <b>${esc(top[0])}</b>; lượng xem từ người theo dõi còn nhỏ. Thông báo lịch live trước 1–2 ngày (video teaser, bài đăng, tin nhắn cho người theo dõi) giúp chủ động hơn về lưu lượng.`);
    const msg = T.flatMap(t => t.sources.filter(s => /Tin nhắn/.test(s.name))); const ms = msg.reduce((a, s) => a + s.show, 0), mv = msg.reduce((a, s) => a + s.views, 0);
    if (ms > 1000 && mv / ms < 0.02) opp.push(`Nguồn <b>Tin nhắn / thông báo</b> có ${full(ms)} lượt hiển thị nhưng chỉ ${pct(mv / ms, 1)} vào phòng — nội dung lời mời có thể thử cụ thể hơn (ưu đãi gì, sản phẩm nào, khung giờ nào).`);
  }
  // giữ chân
  T.forEach(t => { if (t.watch1m != null && t.pv) { const r = t.watch1m / t.pv; if (r < 0.2) opp.push(`Phiên <b>${esc(t.title)}</b>: ${pct(r, 0)} lượt xem ở lại trên 1 phút, thời gian xem trung bình ${fmtSec(t.avgWatch)}. Gợi ý thêm các “móc giữ chân” định kỳ 5–10 phút (minigame, giá chốt theo khung giờ, demo nhanh).`); } });
  // chuyển đổi
  [['TikTok', aT], ['Shopee', aS]].forEach(([n, a]) => { if (!a.n || !a.pClicks) return;
    if (!a.orders) opp.push(`${n}: <b>${full(a.pClicks)}</b> lượt click sản phẩm và <b>${full(a.atc)}</b> lượt thêm giỏ nhưng chưa phát sinh đơn. Đây là điểm có dư địa lớn nhất: người xem đã quan tâm sản phẩm, cần thêm lý do để chốt ngay trong phiên (giá live, quà kèm, trả góp, thời hạn ưu đãi).`);
    else opp.push(`${n}: tỷ lệ từ click sản phẩm đến đơn đặt khoảng ${pct(a.orders / a.pClicks, 1)} (${full(a.orders)} đơn / ${full(a.pClicks)} click).`); });
  if (ss.length && !ss.some(x => x.livePrice && x.start > Date.now() / 1000 - 30 * 86400)) next.push('Thiết lập <b>giá ưu đãi chỉ có trên Live</b> (Shopee) / giảm giá trong LIVE (TikTok) cho 1–2 sản phẩm chủ lực, kèm thời hạn rõ ràng để tạo lý do mua ngay trong phiên.');
  const lowStock = T.flatMap(t => t.products.filter(p => p.pinned && p.stock != null && p.stock <= 3).map(p => p.name.split(' - ')[0].slice(0, 48)));
  if (lowStock.length) next.push(`Kiểm tra tồn kho trên TikTok trước phiên: các sản phẩm được ghim nhưng còn rất ít hàng (${[...new Set(lowStock)].slice(0, 3).map(esc).join('; ')}). Hết hàng giữa phiên dễ làm gián đoạn chốt đơn.`);
  const lp = pairs.filter(([t, s]) => t.uv > 0 && s.uv < t.uv * 0.2);
  if (lp.length) opp.push(`Khi phát song song (${lp.map(([t, s]) => `${vnTime(t.start).txt.slice(0, 5)}: TikTok ${full(t.uv)} / Shopee ${full(s.uv)} người xem`).join('; ')}), Shopee Live nhận ít lưu lượng tự nhiên hơn nhiều. Phòng live Shopee cần được “mồi” riêng: thông báo người theo dõi shop, xu Shopee Live, voucher live, banner trang shop.`);
  if (T.length) next.push('Trên TikTok, cân nhắc thêm <b>giảm giá trong LIVE</b> hoặc voucher cho người xem cho 1–2 sản phẩm được click nhiều nhất, kèm thời hạn ngắn để tạo lý do chốt đơn trong phiên.');
  if (S.length && !S.some(x => x.coins)) next.push('Trên Shopee, thử bật <b>Xu Shopee Live</b> hoặc voucher dành riêng cho người xem live — đây là công cụ Shopee dùng để giữ chân và kéo người xem vào phòng.');
  const ci = cmtInsight(T.flatMap(t => t.cmts)); const tot = Object.values(ci.cats).reduce((a, b) => a + b, 0);
  if (tot) { const g = ci.cats['Minigame & quà tặng'], k = ci.cats['Tư vấn kỹ thuật & tương thích'] + ci.cats['Hỏi còn hàng / mẫu máy'];
    if (g / tot > 0.08) next.push(`Khoảng ${pct(g / tot, 0)} bình luận hỏi về minigame (cách tham gia, đã follow rồi thì sao, còn quà không). Ghim một bình luận/khung chữ nêu rõ thể lệ và thời điểm công bố sẽ giúp host đỡ phải trả lời lặp lại.`);
    if (k / tot > 0.1) next.push(`Khoảng ${pct(k / tot, 0)} bình luận là câu hỏi tư vấn kỹ thuật hoặc hỏi mẫu máy${ci.models.length ? ` (nhắc nhiều: ${ci.models.slice(0, 5).map(m => esc(m[0])).join(', ')})` : ''}. Chuẩn bị sẵn bộ câu trả lời nhanh và đưa các sản phẩm được hỏi nhiều vào giỏ live sẽ tận dụng tốt nhu cầu này.`); }
  if (ss.length >= 2) next.push('Giữ một bảng theo dõi chung sau mỗi phiên (khung giờ, host, kịch bản, ưu đãi, sản phẩm ghim) để hai team cùng đối chiếu với số liệu trên đây và chọn công thức hiệu quả nhất.');
  return { good, opp, next };
}

/* hồ sơ người xem theo phiên: data.liveMeta.shopeeProfiles / ttProfiles */
function liveProfiles(meta) {
  const out = {}, sp = (meta && meta.shopeeProfiles) || {}, tp = (meta && meta.ttProfiles) || {};
  Object.entries(sp).forEach(([id, p]) => { const g = t => ((p.viewer || []).find(x => x.type === t) || { d: [] }).d;
    const G = { Nam: 0, Nữ: 0, 'Không rõ': 0 }; g('gender').forEach(([k, v]) => G[k === 'Male' ? 'Nam' : k === 'Female' ? 'Nữ' : 'Không rõ'] += v);
    const AGE = {}; g('age').forEach(([k, v]) => { const n = k === 'unknown' ? 'Không rõ' : k === '35-44' || k === '45+' ? '35+' : k; AGE[n] = (AGE[n] || 0) + v; });
    const F = {}; g('identity').forEach(([k, v]) => F[k === 'follower' ? 'Người theo dõi' : 'Chưa theo dõi'] = v);
    out['shopee' + id] = { gender: G, age: AGE, fans: F, region: {} }; });
  Object.entries(tp).forEach(([id, p]) => { if (!p) return; const G = { Nam: 0, Nữ: 0, 'Không rõ': 0 }, AGE = {}, R = {};
    (p.all_gender_distribution || []).forEach(x => G[x.type === 21 ? 'Nam' : x.type === 22 ? 'Nữ' : 'Không rõ'] += x.cnt);
    (p.all_age_distribution || []).forEach(x => { const n = { 3: '18-24', 4: '25-34', 5: '35+' }[x.type] || 'Không rõ'; AGE[n] = (AGE[n] || 0) + x.cnt; });
    (p.all_state_distribution || []).forEach(x => R[x.key.replace('Ho Chi Minh', 'TP.HCM').replace('Ha Noi', 'Hà Nội').replace('Binh Duong', 'Bình Dương').replace('Dong Nai', 'Đồng Nai').replace('Da Nang', 'Đà Nẵng')] = +x.value);
    out['tiktok' + id] = { gender: G, age: AGE, fans: {}, region: R }; });
  return out;
}
let LIVE_PROF = {};
const LV_COL = ['var(--c-indigo)', 'var(--c-ads)', 'var(--c-teal)', 'var(--c-blue)', 'var(--c-amber)', '#a9a3b5', 'var(--c-brand)', 'var(--label-3)'];
const sumObj = (list, k) => { const o = {}; list.forEach(p => Object.entries((p && p[k]) || {}).forEach(([a, v]) => o[a] = (o[a] || 0) + v)); return o; };
function ldDonut(id, obj, unit, colors) { const el = document.getElementById(id); if (!el) return; const parts = Object.entries(obj).filter(e => e[1] > 0).map(([l, v], i) => ({ l, v, c: (colors && colors[l]) || LV_COL[i % LV_COL.length] })), tot = parts.reduce((a, p) => a + p.v, 0);
  if (!tot) { el.innerHTML = '<p class="empty-note">Sàn chưa cung cấp</p>'; return; }
  const box = document.createElement('div'); el.innerHTML = ''; el.appendChild(box); const top = parts.slice().sort((a, b) => b.v - a.v)[0];
  donut(box, parts, pct(top.v / tot, 0), top.l.replace(/\s*\(.*\)$/, '').slice(0, 16), p => `<b>${esc(p.l)}</b>` + tipRows([[unit, full(p.v)], ['Tỷ trọng', pct(p.v / tot, 1)]]));
  el.insertAdjacentHTML('beforeend', `<div class="ld-lg">${parts.map(p => `<span><i style="background:${p.c}"></i>${esc(p.l)} <b>${pct(p.v / tot, 0)}</b></span>`).join('')}</div>`); }
function ldBars(id, rows, fmt = full) { const el = document.getElementById(id); if (!el) return; if (!rows.length) { el.innerHTML = '<p class="empty-note">Sàn chưa cung cấp</p>'; return; }
  barList(el, rows.map(r => ({ l: r[0], v: r[1], label: fmt(r[1]), c: r[2] || 'var(--c-indigo)', sub: r[3] || '' }))); }
/* Tải PDF trực tiếp (không qua hộp thoại in, giữ nguyên màu & biểu đồ) */
const ldLoad = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = () => no(new Error('Không tải được thư viện tạo PDF')); document.head.appendChild(t); });
async function ldPdf(btn) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = 'Đang tạo PDF…'; const root = $('#liveDeep'), html = document.documentElement, theme = html.getAttribute('data-theme');
  try {
    await ldLoad('assets/vendor/html2canvas-pro.min.js'); await ldLoad('assets/vendor/jspdf.umd.min.js');
    html.setAttribute('data-theme', 'light'); root.classList.add('pdf-mode'); $$('#liveDeep .ld-print-meta').forEach(m => m.style.display = 'flex'); $$('#liveDeep .ld-print-foot').forEach(m => m.style.display = 'block'); $$('#liveDeep details').forEach(d => d.open = true); untip();
    await new Promise(r => setTimeout(r, 120));
    const { jsPDF } = window.jspdf, pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), W = 297, H = 210, M = 9, CW = W - 2 * M, GAP = 4;
    let y = M, first = true;
    const PH = H - 2 * M, pxH = PH * root.offsetWidth / CW, blocks = [];
    [...root.children].filter(e => !e.hidden && e.offsetHeight).forEach(e => { if (e.classList.contains('ld-sec') && e.offsetHeight > pxH * 1.4) [...e.children].filter(x => x.offsetHeight && x.tagName !== 'DETAILS' || x.tagName === 'DETAILS').forEach((x, i) => blocks.push({ el: x, pb: i === 0 && e.classList.contains('pb'), keep: i === 0 })); else blocks.push({ el: e, pb: e.classList.contains('pb') }); });
    for (let bi = 0; bi < blocks.length; bi++) { const { el: b, pb } = blocks[bi];
      const c = await html2canvas(b, { scale: 2, backgroundColor: '#ffffff', logging: false }), k = c.width / CW, h = c.height / k * (b.offsetWidth / root.offsetWidth), w = CW * (b.offsetWidth / root.offsetWidth);
      const keepNext = blocks[bi].keep && blocks[bi + 1] ? blocks[bi + 1].el.offsetHeight * (CW / root.offsetWidth) : 0; // tiêu đề đi cùng khối kế tiếp
      if (!first && (pb || y + Math.min(h, PH) + Math.min(keepNext, PH / 2) > H - M)) { pdf.addPage(); y = M; }
      if (h <= PH) { pdf.addImage(c.toDataURL('image/jpeg', 0.93), 'JPEG', M + (CW - w) / 2, y, w, h); y += h + GAP; }
      else if (h <= PH * 1.5) { if (y > M) { pdf.addPage(); y = M; } const f = PH / h; pdf.addImage(c.toDataURL('image/jpeg', 0.93), 'JPEG', M + (CW - w * f) / 2, y, w * f, PH); y += PH + GAP; }
      else { let off = 0; while (off < c.height) { const sh = Math.min((H - M - y) * k, c.height - off), cc = document.createElement('canvas'); cc.width = c.width; cc.height = sh; cc.getContext('2d').drawImage(c, 0, off, c.width, sh, 0, 0, c.width, sh);
          pdf.addImage(cc.toDataURL('image/jpeg', 0.93), 'JPEG', M, y, CW, sh / k); off += sh; if (off < c.height) { pdf.addPage(); y = M; } else y += sh / k + GAP; } }
      first = false;
    }
    const n = pdf.getNumberOfPages(); for (let i = 1; i <= n; i++) { pdf.setPage(i); pdf.setFontSize(8); pdf.setTextColor(130); pdf.text('Nikon Viet Nam - Bao cao livestream Shopee & TikTok', M, H - 4); pdf.text(`${i}/${n}`, W - M, H - 4, { align: 'right' }); }
    const d = vnTime(Math.floor(Date.now() / 1000)).d; pdf.save(`Bao-cao-livestream-Nikon-${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}.pdf`);
  } catch (e) { alert('Không tạo được PDF: ' + e.message + '. Có thể dùng Ctrl+P → Lưu dưới dạng PDF.'); }
  finally { root.classList.remove('pdf-mode'); $$('#liveDeep .ld-print-meta, #liveDeep .ld-print-foot').forEach(m => m.style.display = ''); if (theme == null) html.removeAttribute('data-theme'); else html.setAttribute('data-theme', theme); btn.disabled = false; btn.textContent = label; }
}
function renderLiveDeep() {
  const el = $('#liveDeep'); if (!el) return;
  if (!LIVE_S.length) { el.hidden = true; return; } el.hidden = false;
  const inR = x => { const d = dayKey(x.start); return d >= S.from && d <= S.to; }, inRange = LIVE_S.filter(inR), useAll = LD.all || !inRange.length;
  const base = useAll ? LIVE_S : inRange, pfs = [...new Set(base.map(x => x.pf))], ss = base.filter(x => !LD.pf || x.pf === LD.pf);
  if (!ss.length) { LD.pf = ''; return renderLiveDeep(); }
  if (!ss.find(x => x.pf + x.id === LD.sel)) LD.sel = ss[0] ? ss[0].pf + ss[0].id : null;
  const A = liveAgg(ss), cur = ss.find(x => x.pf + x.id === LD.sel), I = liveInsights(ss), aT = liveAgg(LIVE_S.filter(x => x.pf === 'tiktok')), aS = liveAgg(LIVE_S.filter(x => x.pf === 'shopee'));
  const first = Math.min(...ss.map(x => x.start)), last = Math.max(...ss.map(x => x.start)), upd = META.liveAt ? vnTime(META.liveAt).txt : '';
  const tile = (ic, b, s, c) => `<div class="ld-stat" style="--c:${c}"><i>${ic}</i><b>${b}</b><span>${s}</span></div>`;
  const tiles = [tile('▶', full(A.n), 'phiên · ' + fmtDur(A.dur), 'var(--c-indigo)'), tile('👁', full(A.uv), 'người xem', 'var(--c-blue)'), tile('⚡', full(A.pcu), 'đồng thời cao nhất', 'var(--c-amber)'), tile('⏱', fmtSec(A.avgWatch), 'xem TB / lượt', 'var(--c-teal)'),
    tile('💬', full(A.comments), 'bình luận · ' + short(A.likes) + ' thích', 'var(--c-ads)'), tile('➕', A.follows ? full(A.follows) : '–', 'follow mới', 'var(--c-indigo)'), tile('🛒', full(A.pClicks), 'click SP · ' + full(A.atc) + ' giỏ', 'var(--c-blue)'), tile('₫', A.gmv ? short(A.gmv) : '0', full(A.orders) + ' đơn đặt', 'var(--c-teal)')].join('');
  // so sánh 2 sàn
  const cmpRows = [['Người xem', 'uv'], ['Đồng thời cao nhất', 'pcu'], ['Bình luận', 'comments'], ['Lượt thích', 'likes'], ['Follow mới', 'follows'], ['Click sản phẩm', 'pClicks'], ['Thêm giỏ', 'atc'], ['Đơn đặt', 'orders']];
  const cmp = pfs.length > 1 ? `<div class="ld-card"><h4>Shopee Live vs TikTok LIVE</h4><div class="ld-vs"><div class="ld-vs-h"><span style="color:var(--c-ads)">Shopee · ${aS.n} phiên</span><span></span><span style="color:var(--c-indigo)">TikTok · ${aT.n} phiên</span></div>${cmpRows.map(([l, k]) => { const a = aS[k] || 0, b = aT[k] || 0, m = Math.max(a, b, 1);
      return `<div class="ld-vs-r"><span class="ld-vs-b l"><b>${full(a)}</b><i style="width:${(a / m * 100).toFixed(1)}%"></i></span><em>${l}</em><span class="ld-vs-b r"><i style="width:${(b / m * 100).toFixed(1)}%"></i><b>${full(b)}</b></span></div>`; }).join('')}</div></div>` : '';
  const timeline = `<div class="ld-card"><h4>Người xem theo từng phiên</h4><div class="chart" id="ldTimeline"></div><div class="legend">${pfs.map(p => `<span><i class="lg-bar" style="--c:${LV_PF[p].c}"></i>${LV_PF[p].name}</span>`).join('')}<span><i class="lg-line" style="--c:var(--c-teal)"></i>Thời gian xem TB (giây, trục phải)</span></div></div>`;
  // khán giả
  const profs = ss.map(x => LIVE_PROF[x.pf + x.id]).filter(Boolean), ttProfs = ss.filter(x => x.pf === 'tiktok').map(x => LIVE_PROF['tiktok' + x.id]).filter(Boolean), spProfs = ss.filter(x => x.pf === 'shopee').map(x => LIVE_PROF['shopee' + x.id]).filter(Boolean);
  const region = {}; ss.filter(x => x.pf === 'tiktok').forEach(x => { const p = LIVE_PROF['tiktok' + x.id]; if (p) Object.entries(p.region).forEach(([k, v]) => region[k] = (region[k] || 0) + v * x.uv); });
  const audience = `<div class="ld-sec pb keep"><h3 class="ld-sh">Chân dung người xem</h3><div class="ld-grid4">
    ${ttProfs.length ? `<div class="ld-card"><h4>Giới tính · TikTok</h4><div id="ldGenT" class="ld-dn"></div></div>` : ''}${spProfs.length ? `<div class="ld-card"><h4>Giới tính · Shopee</h4><div id="ldGenS" class="ld-dn"></div></div>` : ''}
    <div class="ld-card"><h4>Độ tuổi</h4><div id="ldAge"></div></div><div class="ld-card"><h4>Khu vực (TikTok, ước tính)</h4><div id="ldReg"></div></div>
    ${spProfs.length ? `<div class="ld-card"><h4>Người theo dõi · Shopee</h4><div id="ldFan" class="ld-dn"></div></div>` : ''}</div>
    <p class="card-sub">Theo dữ liệu người xem sàn cung cấp cho các phiên đang lọc. Khu vực TikTok là tỷ trọng ước tính theo người xem từng phiên.</p></div>`;
  // lưu lượng + bình luận
  const srcBy = pf => { const o = {}; ss.filter(x => x.pf === pf).forEach(x => x.sources.forEach(s => o[s.name] = (o[s.name] || 0) + s.views)); return o; };
  const allC = ss.flatMap(x => x.cmts), ci = allC.length ? cmtInsight(allC) : null;
  const traffic = `<div class="ld-sec keep"><h3 class="ld-sh">Lưu lượng & tương tác</h3><div class="ld-grid4">
    ${pfs.includes('tiktok') && (!LD.pf || LD.pf === 'tiktok') ? `<div class="ld-card"><h4>Nguồn lượt xem · TikTok</h4><div id="ldSrcT" class="ld-dn"></div></div>` : ''}${pfs.includes('shopee') && (!LD.pf || LD.pf === 'shopee') ? `<div class="ld-card"><h4>Nguồn lượt xem · Shopee</h4><div id="ldSrcS" class="ld-dn"></div></div>` : ''}
    ${ci ? `<div class="ld-card"><h4>Chủ đề bình luận · ${full(allC.length)} bình luận</h4><div id="ldCmt" class="ld-dn"></div></div><div class="ld-card"><h4>Mẫu máy / ống kính được hỏi</h4><div id="ldModel"></div></div>` : ''}</div></div>`;
  const ins = `<div class="ld-sec pb"><h3 class="ld-sh">Nhận định</h3><div class="ld-ins"><div class="ld-col good"><h4>Điểm tích cực</h4><ul>${I.good.map(t => `<li>${t}</li>`).join('') || '<li>Chưa đủ dữ liệu.</li>'}</ul></div>
    <div class="ld-col opp"><h4>Cơ hội cải thiện</h4><ul>${I.opp.map(t => `<li>${t}</li>`).join('') || '<li>Chưa thấy điểm cần lưu ý.</li>'}</ul></div>
    <div class="ld-col next"><h4>Gợi ý thử nghiệm cho các buổi tới</h4><ul>${I.next.map(t => `<li>${t}</li>`).join('') || '<li>—</li>'}</ul></div></div>
    <p class="card-sub">Nhận định tính tự động từ số liệu sàn sau mỗi lần cập nhật, để hai team cùng nhìn một bộ số liệu và thống nhất hướng thử nghiệm.</p></div>`;
  const rows = ss.map(x => { const v = vnTime(x.start), sel = x.pf + x.id === LD.sel;
    return `<tr class="ld-row${sel ? ' on' : ''}" data-k="${x.pf + x.id}"><td><span class="pf-tag" style="--c:${LV_PF[x.pf].c}">${x.pf === 'tiktok' ? 'TikTok' : 'Shopee'}</span></td><td>${v.day} ${v.txt}</td><td class="ld-t">${esc(x.title)}</td><td class="r">${fmtDur(x.dur)}</td><td class="r">${x.impressions ? full(x.impressions) : '–'}</td><td class="r">${x.enter != null ? pct(x.enter, 1) : '–'}</td><td class="r">${full(x.uv)}</td><td class="r">${x.pcu != null ? full(x.pcu) : '–'}</td><td class="r">${fmtSec(x.avgWatch)}</td><td class="r">${full(x.comments)}</td><td class="r">${x.follows != null ? full(x.follows) : '–'}</td><td class="r">${full(x.pClicks)}</td><td class="r">${full(x.atc)}</td><td class="r">${full(x.orders)}</td><td class="r">${x.gmv ? short(x.gmv) : '0'}</td></tr>`; }).join('');
  const table = `<div class="ld-sec pb"><h3 class="ld-sh">Từng phiên live</h3><div class="tbl-scroll"><table class="ld-table"><thead><tr><th>Sàn</th><th>Bắt đầu</th><th>Phiên</th><th class="r">Thời lượng</th><th class="r">Hiển thị</th><th class="r">Vào phòng</th><th class="r">Người xem</th><th class="r">Đồng thời max</th><th class="r">Xem TB</th><th class="r">Bình luận</th><th class="r">Follow</th><th class="r">Click SP</th><th class="r">Giỏ</th><th class="r">Đơn</th><th class="r">GMV đặt</th></tr></thead><tbody>${rows}</tbody></table></div><p class="card-sub no-print">Bấm vào một phiên để xem chi tiết. “Hiển thị” và “Vào phòng” chỉ TikTok cung cấp.</p></div>`;
  let detail = '';
  if (cur) {
    const v = vnTime(cur.start), steps = cur.pf === 'tiktok' ? [['Hiển thị phòng live', cur.impressions], ['Lượt xem', cur.pv], ['Xem trên 1 phút', cur.watch1m], ['Hiển thị sản phẩm', cur.pViews], ['Click sản phẩm', cur.pClicks], ['Thêm vào giỏ', cur.atc], ['Đơn đặt', cur.orders]] : [['Lượt xem', cur.pv], ['Người xem', cur.uv], ['Click sản phẩm', cur.pClicks], ['Thêm vào giỏ', cur.atc], ['Đơn đặt', cur.orders], ['Đơn xác nhận', cur.confOrders]];
    const grp = cur.pf === 'tiktok' ? [['Thu hút & giữ chân', steps.slice(0, 3)], ['Sản phẩm & chốt đơn', steps.slice(3)]] : [['Từ người xem đến đơn', steps]];
    const funnel = grp.map(([h, g]) => { const st = g.filter(s => s[1] != null), mx = Math.max(1, ...st.map(s => s[1]));
      return `<p class="ld-fh">${h}</p><div class="ld-funnel">${st.map((s, i) => { const r = i && st[i - 1][1] ? s[1] / st[i - 1][1] : null, w = Math.max(8, Math.sqrt(s[1] / mx) * 100); return `<div class="ld-f"><div class="ld-fbar" style="width:${w.toFixed(1)}%;--c:${LV_PF[cur.pf].c}"><span>${s[0]}</span><b>${full(s[1])}</b></div>${r != null && r <= 1 ? `<em>↓ ${pct(r, 1)}</em>` : '<em></em>'}</div>`; }).join('')}</div>`; }).join('');
    const prods = cur.products.filter(p => p.expo || p.clicks || p.atc || p.orders).sort((a, b) => (b.gmv - a.gmv) || (b.clicks - a.clicks)).slice(0, 8);
    const bench = [...new Map(cur.bench.map(b => [b[0], b])).values()].filter(b => TT_BENCH[b[0]]).sort((a, b) => b[1] - a[1]);
    detail = `<div class="ld-sec ld-detail pb"><h3 class="ld-sh">Chi tiết phiên: ${esc(cur.title)}</h3><p class="card-sub">${LV_PF[cur.pf].name} · ${v.day} ${v.txt} · ${fmtDur(cur.dur)} · ${cur.nProducts} sản phẩm trong giỏ live${cur.livePrice ? ' · có giá chỉ có trên Live' : ''}</p>
      <div class="ld-grid2"><div class="ld-card"><h4>Diễn biến trong phiên</h4><div class="chart" id="ldTrend"></div><div class="legend"><span><i class="lg-bar" style="--c:var(--c-teal)"></i>Bình luận</span><span><i class="lg-line" style="--c:${LV_PF[cur.pf].c}"></i>Người xem đồng thời (trục phải)</span></div></div>
      <div class="ld-card"><h4>Phễu chuyển đổi</h4>${funnel}</div></div>
      <div class="ld-grid2"><div class="ld-card"><h4>Nguồn lượt xem</h4><div id="ldSrcCur"></div></div><div class="ld-card"><h4>Sản phẩm được click nhiều nhất</h4><div id="ldProd"></div></div></div>
      ${bench.length ? `<div class="ld-card"><h4>So với các phiên LIVE tương tự (TikTok đối chiếu)</h4><div class="ld-div">${bench.map(b => { const w = Math.min(100, Math.abs(b[1]) * 100); return `<div class="ld-dr"><span>${TT_BENCH[b[0]]}</span><div class="ld-dt"><i class="${b[1] >= 0 ? 'pos' : 'neg'}" style="width:${(w / 2).toFixed(1)}%"></i></div><b class="${b[1] >= 0 ? 'good' : 'bad'}">${b[1] >= 0 ? '+' : ''}${pct(b[1], 0)}</b></div>`; }).join('')}</div><p class="card-sub">Bên phải: tốt hơn mức tham chiếu, bên trái: thấp hơn. TikTok tự chọn nhóm phiên để so sánh.</p></div>` : ''}
      ${cur.cmts.length ? `<details class="ld-q"><summary>Câu hỏi tiêu biểu của người xem</summary><ul>${cmtInsight(cur.cmts).qs.slice(0, 30).map(q => `<li>${esc(q.replace(/@\S+/g, '@…').slice(0, 140))}</li>`).join('')}</ul></details>` : ''}</div>`;
    LD._prods = prods;
  }
  el.innerHTML = `<div class="ld-hero"><div><p class="ld-kicker">Báo cáo livestream · Nikon Việt Nam</p><h3>Shopee Live & TikTok LIVE</h3><p>${vnTime(first).txt.slice(0, 5)} – ${vnTime(last).txt.slice(0, 5)}/${new Date((last + 7 * 3600) * 1000).getUTCFullYear()} · ${A.n} phiên · cập nhật ${upd}${useAll ? (LD.all ? '' : ' · không có phiên trong khoảng ngày đang chọn, đang hiện tất cả') : ' · theo khoảng ngày đang chọn'}</p></div>
    <div class="ld-print-meta"><span>Phạm vi: ${pfs.map(p => LV_PF[p].name).join(' + ')}</span><span>${full(A.n)} phiên · ${fmtDur(A.dur)}</span><span>${full(A.uv)} người xem</span><span>Nguồn: Shopee Creator Center, TikTok Seller Center</span><span>Xuất ngày ${vnTime(Math.floor(Date.now() / 1000)).txt}</span></div></div>
    <div class="ld-hero-r no-print"><div class="seg" id="ldSeg"><button data-pf="" class="${!LD.pf ? 'on' : ''}">Tất cả</button>${pfs.map(p => `<button data-pf="${p}" class="${LD.pf === p ? 'on' : ''}">${LV_PF[p].name}</button>`).join('')}</div><label class="ld-all"><input type="checkbox" id="ldAll"${LD.all ? ' checked' : ''}> Tất cả phiên</label><button class="btn-ghost sm" id="ldPrint">⬇ Tải báo cáo PDF</button></div></div>
    <div class="ld-stats">${tiles}</div><div class="ld-grid2">${timeline}${cmp || `<div class="ld-card"><h4>Phễu tổng</h4><p class="card-sub">Chỉ có một sàn trong bộ lọc.</p></div>`}</div>${audience}${traffic}${ins}${table}${detail}<div class="ld-print-foot">Báo cáo tạo từ dashboard Nikon Việt Nam · số liệu do Shopee và TikTok cung cấp, cập nhật ${upd}. Nhận định được tính tự động nhằm hỗ trợ trao đổi giữa các team; các con số có thể thay đổi khi sàn cập nhật dữ liệu.</div>`;
  $$('#ldSeg button').forEach(b => b.addEventListener('click', () => { LD.pf = b.dataset.pf; renderLiveDeep(); }));
  $('#ldAll').addEventListener('change', e => { LD.all = e.target.checked; renderLiveDeep(); });
  $('#ldPrint').addEventListener('click', e => ldPdf(e.currentTarget));
  $$('#liveDeep .ld-row').forEach(r => r.addEventListener('click', () => { LD.sel = r.dataset.k; const x = LIVE_S.find(y => y.pf + y.id === LD.sel); if (x && !LD.all) { const d = dayKey(x.start); if (d !== S.from || d !== S.to) { focusDays(d, d); return; } } renderLiveDeep(); const d = $('#liveDeep .ld-detail'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  // biểu đồ
  const tl = ss.slice().sort((a, b) => a.start - b.start), tlLab = tl.map(x => vnTime(x.start).txt.slice(0, 5));
  colChart($('#ldTimeline'), { onClick: i => { LD.sel = tl[i].pf + tl[i].id; const d = dayKey(tl[i].start); if (LD.all || !focusDays(d, d)) renderLiveDeep(); }, active: tl.findIndex(x => x.pf + x.id === LD.sel), labels: tlLab, series: pfs.map(p => ({ vals: tl.map(x => x.pf === p ? x.uv : 0), color: LV_PF[p].c })), lines: [{ vals: tl.map(x => Math.round(x.avgWatch || 0)), color: 'var(--c-teal)' }], yFmt: full, y2Fmt: v => full(v) + 's', barLabel: full, height: 240, every: 1, aria: 'Người xem theo từng phiên',
    tipFn: i => `<b>${esc(tl[i].title)}</b>` + tipRows([['Sàn', LV_PF[tl[i].pf].name, LV_PF[tl[i].pf].c], ['Bắt đầu', vnTime(tl[i].start).txt], ['Người xem', full(tl[i].uv)], ['Đồng thời cao nhất', tl[i].pcu != null ? full(tl[i].pcu) : '–'], ['Xem TB', fmtSec(tl[i].avgWatch), 'var(--c-teal)'], ['Bình luận', full(tl[i].comments)], ['Đơn đặt', full(tl[i].orders)]]) });
  const GC = { Nam: 'var(--c-blue)', Nữ: 'var(--c-indigo)', 'Không rõ': 'var(--label-3)' };
  ldDonut('ldGenT', sumObj(ttProfs, 'gender'), 'Người xem', GC); ldDonut('ldGenS', sumObj(spProfs, 'gender'), 'Người xem', GC);
  ldDonut('ldFan', sumObj(spProfs, 'fans'), 'Người xem', { 'Người theo dõi': 'var(--c-teal)', 'Chưa theo dõi': 'var(--label-3)' });
  const age = sumObj(profs, 'age'), ageT = Object.values(age).reduce((a, b) => a + b, 0) || 1; ldBars('ldAge', ['18-24', '25-34', '35+', 'Không rõ'].filter(k => age[k]).map((k, i) => [k, age[k] / ageT, ['var(--c-teal)', 'var(--c-indigo)', 'var(--c-blue)', 'var(--label-3)'][i]]), v => pct(v, 0));
  const regT = ss.filter(x => x.pf === 'tiktok').reduce((a, x) => a + (LIVE_PROF['tiktok' + x.id] ? x.uv : 0), 0) || 1; ldBars('ldReg', Object.entries(region).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => [k, v / regT, 'var(--c-ads)']), v => pct(v, 1));
  ldDonut('ldSrcT', srcBy('tiktok'), 'Lượt xem'); ldDonut('ldSrcS', srcBy('shopee'), 'Lượt xem');
  if (ci) { ldDonut('ldCmt', Object.fromEntries(Object.entries(ci.cats)), 'Bình luận'); ldBars('ldModel', ci.models.slice(0, 8).map(m => [m[0], m[1], 'var(--c-indigo)'])); }
  if (cur) {
    const srcTot = cur.sources.reduce((a, s) => a + s.views, 0) || 1;
    ldBars('ldSrcCur', cur.sources.slice(0, 7).map(s => [s.name, s.views, LV_PF[cur.pf].c, `${pct(s.views / srcTot, 0)}${s.show ? ' · vào phòng ' + pct(s.enter, 1) : ''}`]));
    ldBars('ldProd', (LD._prods || []).map(p => [(p.pinned ? '📌 ' : '') + p.name.replace(/^(Máy ảnh( kỹ thuật số| Mirrorless)?|Ống nhòm 2 mắt cao cấp chuyên dụng)\s+/i, '').slice(0, 46), p.clicks, 'var(--c-blue)', `${full(p.atc)} giỏ · ${full(p.orders || p.units || 0)} đơn${p.stock != null ? ' · tồn ' + p.stock : ''}`]));
    if (cur.trend.length) { const tr = cur.trend, lab = tr.map(x => { const d = new Date((x.t + 7 * 3600) * 1000); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); });
      colChart($('#ldTrend'), { labels: lab, series: [{ vals: tr.map(x => x.cmt), color: 'var(--c-teal)' }], lines: [{ vals: tr.map(x => x.ccu), color: LV_PF[cur.pf].c }], yFmt: full, y2Fmt: full, barLabels: false, height: 220, aria: 'Diễn biến trong phiên',
        tipFn: i => `<b>${lab[i]}${cur.trendStep === 300 ? ' (5 phút)' : ''}</b>` + tipRows([['Người xem đồng thời', full(tr[i].ccu), LV_PF[cur.pf].c], ['Lượt xem mới', full(tr[i].pv)], ['Bình luận', full(tr[i].cmt), 'var(--c-teal)'], tr[i].show ? ['Lượt hiển thị', full(tr[i].show)] : null, tr[i].atc ? ['Thêm giỏ', full(tr[i].atc)] : null, tr[i].ord ? ['Đơn đặt', full(tr[i].ord)] : null]) }); }
  }
}

function applyShop(shop) {
  SHOP = shop; const c = SHOPS[shop]; document.documentElement.dataset.shop = shop; store.set('lf-shop', shop);
  $$('.side-logo').forEach(i => { i.src = c.logo; i.alt = c.name; }); $('.side-sub').textContent = c.sub;
  const avail = Object.keys(SHOPS).filter(k => KEYS[k]);
  $('#shopSel').innerHTML = avail.map(k => `<option value="${k}"${k === shop ? ' selected' : ''}>${esc(SHOPS[k].name)}</option>`).join('');
  $('#shopSel').disabled = avail.length < 2; $('.side-title-text').textContent = c.name;
  document.title = c.name + ' · Shopee Performance';
}
function start(d) {
  prepare(d);
  const at = META.at ? new Date((META.at + TZ) * 1000) : null;
  { const c = $('#chipLive'); if (c) { const ago = META.at ? (Date.now() / 1000 - META.at) / 3600 : 1e9; c.innerHTML = `<i></i>${at ? 'Cập nhật ' + p2(at.getUTCHours()) + ':' + p2(at.getUTCMinutes()) + ' ' + p2(at.getUTCDate()) + '/' + p2(at.getUTCMonth() + 1) : 'Chưa đồng bộ'}`; c.classList.toggle('stale', ago > 30); c.title = ago > 30 ? 'Dữ liệu đã cũ hơn 30 giờ — bấm ⚡ Cập nhật dữ liệu' : ''; } }
  $('#syncInfo').innerHTML = at && META.at ? `Đồng bộ lúc <b>${p2(at.getUTCHours())}:${p2(at.getUTCMinutes())} ${p2(at.getUTCDate())}/${p2(at.getUTCMonth() + 1)}/${at.getUTCFullYear()}</b>` : 'Chưa có dữ liệu đồng bộ';
  S.cmp = store.get('lf-cmp') || 'prev';
  Object.assign(S, { sku: '', region: '', carrier: '', hour: null, prov: '', q: '', status: '', page: 0, pf: store.get('lf-pf-' + SHOP) || '' });
  buildSelectors(); if (!BOUND) { bind(); BOUND = true; }
  let saved = null; try { saved = JSON.parse(store.get('lf-range') || 'null'); } catch (e) {}
  if (saved && saved.p && saved.p !== 'custom' && !saved.p.startsWith('m')) { const [a, b] = presetRange(saved.p); Object.assign(S, { from: a, to: b, preset: saved.p }); }
  else if (saved) Object.assign(S, { from: saved.a, to: saved.b, preset: saved.p });
  else { const [a, b] = presetRange('30'); Object.assign(S, { from: a, to: b, preset: '30' }); }
  $('#login').hidden = true; $('#app').hidden = false; document.body.classList.add('fade-in');
  render();
}
// ===== Đơn vị hành chính mới (từ 1/7/2025): đổi tỉnh/quận/phường cũ sang 34 tỉnh + phường/xã mới =====
let WM = null; const WMC = new Map(); const WMP = fetch('assets/wardmap.json?v=3').then(r => r.json()).catch(() => null);
const wmN = (s, k) => { s = String(s || '').normalize('NFC').trim().toLowerCase().replace(/^…/, '');
  s = k === 'p' ? s.replace(/^(thành phố|tỉnh|tp\.?)\s*/, '') : k === 'd' ? s.replace(/^(thành phố|quận|huyện|thị xã|tp\.?)\s+/, '') : s.replace(/^(phường|xã|thị trấn|đặc khu)\s+/, '');
  return s.replace(/\s*[-–]\s*/g, ' - ').replace(/\s+/g, ' '); };
const DIST_RE = /^(quận|huyện|thị xã|thành phố)\s/i;
function remapPlace(o) {
  if (!WM) return; const op = wmN(o.prov, 'p'), pi = WM.p[op]; if (pi == null) return;
  const np = WM.np[pi], newSet = WM.n[pi] || [], w0 = o.ward || ''; o.provOld = o.prov; o.wardOld = w0; o.prov = np;
  if (w0.includes('|')) { const [w, d] = w0.split('|'), op2 = (WM.pa || {})[op] || op, dd = op2 + '|' + wmN(d, 'd'), dk = ((WM.da || {})[dd] || dd) + '|'; let hit = WM.w[dk + wmN(w, 'w')];
    if (!hit) { // Shopee che đầu tên ("hường 6", "ng Hòa Khánh Bắc"): khớp theo phần đuôi trong cùng quận cũ
      const keys = Object.keys(WM.w).filter(k => k.startsWith(dk)), pre = ['phường ', 'xã ', 'thị trấn ', ''];
      const fold = x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase().trim();
      for (const f of [x => String(x).normalize('NFC').toLowerCase().trim(), fold]) {   // khớp đúng dấu trước, rồi mới bỏ dấu
        const m = f(w); if (m.length < 3) break; const cs = keys.filter(k => pre.some(p => f(p + k.slice(dk.length)).endsWith(m)));
        if (cs.length === 1) { hit = WM.w[cs[0]]; break; } } }
    o.ward = hit ? hit[1] : w + ' (' + d + ', cũ)'; return; }
  const wn = wmN(w0, 'w'); if (newSet.includes(wn)) return;
  if (DIST_RE.test(w0.replace(/^…/, ''))) { o.ward = w0.replace(/^…/, '') + ' (cũ)'; return; }
  const ck = op + '|' + wn; if (!WMC.has(ck)) { const hits = Object.entries(WM.w).filter(([k]) => k.startsWith(op + '|') && k.endsWith('|' + wn)); WMC.set(ck, hits.length === 1 ? hits[0][1][1] : null); }
  if (WMC.get(ck)) o.ward = WMC.get(ck);
}
async function loadShop(shop) {
  WM = WM || await WMP;
  if (!KEYS[shop]) shop = Object.keys(SHOPS).find(k => KEYS[k]);
  const file = await fetchEnc(shop), d = await decryptWith(KEYS[shop], file);
  applyShop(shop); start(d); scrollTo(0, 0);
}
const keysToStore = () => JSON.stringify(Object.fromEntries(Object.entries(KEYS).map(([k, v]) => [k, b64e(v)])));
function keysFromStore() {
  const j = store.get('lf-keys') || store.get('lf-keys', true);
  if (j) { try { return Object.fromEntries(Object.entries(JSON.parse(j)).map(([k, v]) => [k, b64d(v)])); } catch (e) {} }
  const legacy = store.get('lf-key') || store.get('lf-key', true); return legacy ? { lf: b64d(legacy) } : null;
}
async function tryAuto() {
  const k = keysFromStore(); if (!k) return false;
  KEYS = k;
  try { await loadShop(store.get('lf-shop') || 'lf'); return true; } catch (e) { store.del('lf-key'); store.del('lf-keys'); KEYS = {}; return false; }
}
// keyring: each user entry wraps the data keys of the shops that user may open
async function unlock(user, pass) {
  try {
    const kr = await (await fetch('data/keyring.json?ts=' + Date.now(), { cache: 'no-store' })).json();
    const tries = kr.users.map(async u => { const raw = await deriveRaw(user, pass, b64d(u.salt), u.iter); const j = await decryptWith(raw, u); return Object.fromEntries(Object.entries(j.shops).map(([k, v]) => [k, b64d(v)])); });
    return await Promise.any(tries);
  } catch (e) {
    const file = await fetchEnc('lf'), raw = await deriveRaw(user, pass, b64d(file.salt), file.iter || 250000);
    await decryptWith(raw, file); return { lf: raw };
  }
}
function loginUI() {
  $('#pwToggle').addEventListener('click', () => { const i = $('#password'); i.type = i.type === 'password' ? 'text' : 'password'; $('#pwToggle').textContent = i.type === 'password' ? 'Hiện' : 'Ẩn'; });
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#loginErr'), btn = $('#loginBtn'); err.hidden = true;
    const email = $('#email').value, pass = $('#password').value;
    if (!email || !pass) { err.textContent = 'Nhập tài khoản và mật khẩu.'; err.hidden = false; return; }
    btn.disabled = true; btn.textContent = 'Đang mở dữ liệu…';
    try {
      let k; try { k = await unlock(email, pass); } catch (x) { throw new Error('Tài khoản hoặc mật khẩu không đúng.'); }
      KEYS = k; store.del('lf-key'); store.set('lf-keys', keysToStore(), !$('#remember').checked);
      await loadShop(store.get('lf-shop') || 'lf');
    } catch (x) { err.textContent = x.message || 'Không mở được dữ liệu.'; err.hidden = false; btn.disabled = false; btn.textContent = 'Đăng nhập'; }
  });
}
const th0 = store.get('lf-theme'); if (th0) document.documentElement.dataset.theme = th0;
loginUI();
tryAuto();
})();
