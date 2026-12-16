#!/usr/bin/env node
// Shopee Open Platform → dashboard data (runs in GitHub Actions, no browser needed).
//
//   node scripts/shopee-open.mjs exchange <shop>          turn the one-time auth code (data/shopee-auth-<shop>.enc.json) into tokens
//   node scripts/shopee-open.mjs refresh <shop>           refresh the access token (refresh_token is single-use → commit the token file right after)
//   node scripts/shopee-open.mjs sync <shop> [compare]    read orders from the Open API; "compare" only reports differences with the current data
//
// Env (GitHub secrets): SHOPEE_PARTNER_ID, SHOPEE_PARTNER_KEY, LF_DATA_KEY / NIKON_DATA_KEY (base64 AES key, same key the dashboard uses)
// Optional: SHOPEE_HOST (default https://partner.shopeemobile.com; sandbox: https://openplatform.sandbox.test-stable.shopee.sg)
//
// Everything written to the repo stays AES-GCM encrypted with the shop's data key. Nothing personal (buyer name, phone, street) is stored.
import { readFileSync, writeFileSync, existsSync, rmSync, appendFileSync } from 'node:fs';
import { createHmac, webcrypto as C } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOPS = { lf: { file: 'data/data.enc.json', key: 'LF_DATA_KEY' }, nikon: { file: 'data/nikon.enc.json', key: 'NIKON_DATA_KEY' } };
const HOST = (process.env.SHOPEE_HOST || 'https://partner.shopeemobile.com').replace(/\/$/, '');
const PID = Number(process.env.SHOPEE_PARTNER_ID), PKEY = process.env.SHOPEE_PARTNER_KEY || '';
const now = () => Math.floor(Date.now() / 1000);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const P = f => path.join(ROOT, f);
const summary = s => { console.log(s); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, s + '\n'); };

// ---------- encryption (same format as sync.html / data-tool.mjs) ----------
const b64 = u8 => Buffer.from(u8).toString('base64'), unb64 = s => new Uint8Array(Buffer.from(s, 'base64'));
const aes = raw => C.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function encrypt(obj, raw, base = {}) {
  const iv = C.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(raw), new TextEncoder().encode(JSON.stringify(obj))));
  return { v: 1, kdf: base.kdf, iter: base.iter, salt: base.salt, iv: b64(iv), ct: b64(ct), updated: new Date().toISOString() };
}
async function decrypt(file, raw) { try { return await decrypt0(file, raw); } catch (e) { throw new Error('Không giải mã được — secret khóa dữ liệu (LF_DATA_KEY/NIKON_DATA_KEY) không đúng'); } }
async function decrypt0(file, raw) { return JSON.parse(new TextDecoder().decode(await C.subtle.decrypt({ name: 'AES-GCM', iv: unb64(file.iv) }, await aes(raw), unb64(file.ct)))); }
const keyOf = shop => { const k = process.env[SHOPS[shop].key]; if (!k) throw new Error('Thiếu secret ' + SHOPS[shop].key); const raw = unb64(k.trim()); if (raw.length !== 32) throw new Error(SHOPS[shop].key + ' không phải khóa 32 byte (base64)'); return raw; };
const TOK = shop => P(`data/shopee-token-${shop}.enc.json`), CODE = shop => P(`data/shopee-auth-${shop}.enc.json`);
const readJ = f => JSON.parse(readFileSync(f, 'utf8'));

// ---------- signed calls ----------
const sign = base => createHmac('sha256', PKEY).update(base).digest('hex');
async function call(apiPath, { method = 'GET', query = {}, body, tok } = {}) {
  if (!PID || !PKEY) throw new Error('Thiếu secret SHOPEE_PARTNER_ID / SHOPEE_PARTNER_KEY');
  for (let attempt = 0; ; attempt++) {
    const ts = now();
    const base = PID + apiPath + ts + (tok ? tok.access_token + tok.shop_id : '');
    const q = new URLSearchParams({ partner_id: PID, timestamp: ts, sign: sign(base), ...(tok ? { access_token: tok.access_token, shop_id: tok.shop_id } : {}) });
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null) q.set(k, Array.isArray(v) ? v.join(',') : v);
    let j;
    try {
      const r = await fetch(HOST + apiPath + '?' + q, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      j = await r.json();
    } catch (e) { j = { error: 'network', message: String(e) }; }
    const busy = /network|server|too_many|rate|busy|inner|system/i.test((j.error || '') + ' ' + (j.message || ''));
    if (!j.error || j.error === '-') return j.response && typeof j.response === 'object' ? { ...j, ...j.response } : j;
    if (busy && attempt < 4) { await sleep(1500 * (attempt + 1)); continue; }
    const e = new Error(`${apiPath}: ${j.error} ${j.message || ''}`.trim()); e.code = j.error; throw e;
  }
}

// ---------- tokens ----------
async function saveTok(shop, tok) { writeFileSync(TOK(shop), JSON.stringify(await encrypt(tok, keyOf(shop)))); }
async function loadTok(shop) { if (!existsSync(TOK(shop))) return null; return decrypt(readJ(TOK(shop)), keyOf(shop)); }

async function exchange(shop) {
  if (!existsSync(CODE(shop))) { summary('Không có mã ủy quyền mới cho ' + shop); return; }
  const c = await decrypt(readJ(CODE(shop)), keyOf(shop));
  rmSync(CODE(shop)); // single-use either way
  if (now() - (c.at || 0) > 600) throw new Error('Mã ủy quyền đã quá 10 phút — bấm "Ủy quyền" lại trên trang đồng bộ');
  const r = await call('/api/v2/auth/token/get', { method: 'POST', body: { code: c.code, shop_id: Number(c.shop_id), partner_id: PID } });
  const tok = { shop_id: Number(c.shop_id), access_token: r.access_token, refresh_token: r.refresh_token, access_exp: now() + (r.expire_in || 14400), refresh_exp: now() + 30 * 86400, authorized_at: now() };
  try { const si = await call('/api/v2/shop/get_shop_info', { tok }); tok.shop_name = si.shop_name || ''; tok.auth_exp = si.expire_time || null; } catch (e) { console.log('get_shop_info: ' + e.message); }
  await saveTok(shop, tok);
  summary(`Đã kết nối shop ${tok.shop_name || tok.shop_id} (${shop}). Ủy quyền hết hạn: ${tok.auth_exp ? new Date(tok.auth_exp * 1000).toISOString().slice(0, 10) : 'không rõ'}`);
}

async function refresh(shop) {
  const tok = await loadTok(shop);
  if (!tok) throw new Error('Chưa kết nối shop ' + shop + ' — vào trang đồng bộ, mục "Kết nối Shopee API", bấm Ủy quyền');
  let r;
  try { r = await call('/api/v2/auth/access_token/get', { method: 'POST', body: { refresh_token: tok.refresh_token, shop_id: tok.shop_id, partner_id: PID } }); }
  catch (e) { throw new Error('Không làm mới được mã truy cập (' + e.message + '). Ủy quyền có thể đã hết hạn hoặc bị hủy — bấm Ủy quyền lại trên trang đồng bộ.'); }
  Object.assign(tok, { access_token: r.access_token, refresh_token: r.refresh_token, access_exp: now() + (r.expire_in || 14400), refresh_exp: now() + 30 * 86400 });
  await saveTok(shop, tok);
  try { const si = await call('/api/v2/shop/get_shop_info', { tok }); tok.shop_name = si.shop_name || tok.shop_name; tok.auth_exp = si.expire_time || tok.auth_exp; await saveTok(shop, tok); } catch (e) {}
  const left = tok.auth_exp ? Math.floor((tok.auth_exp - now()) / 86400) : null;
  summary(`Đã làm mới mã truy cập ${shop}.` + (left != null ? ` Ủy quyền còn ${left} ngày.` : ''));
  if (left != null && left < 14) summary(`⚠️ Ủy quyền Shopee của ${shop} sắp hết hạn (${left} ngày) — bấm Ủy quyền lại trên trang đồng bộ.`);
}

// ---------- mapping Open API → dashboard row ----------
// Row: [sn,t,st,status,qty,value,paid,model,price,province,carrier,fx,sv,pi,tx,sh,pv,inc,sku,ret,itemId,ward,shipBuyer,shipFee,shipSubsidy,final,surcharge,deal,shipChannel,express,pickupTime,deliveredTime,items,slot,af]
const STATUS = { UNPAID: ['Chờ thanh toán', 1], READY_TO_SHIP: ['Chờ lấy hàng', 1], PROCESSED: ['Chờ lấy hàng', 1], RETRY_SHIP: ['Chờ lấy hàng', 1], SHIPPED: ['Đã giao cho ĐVVC', 2], TO_CONFIRM_RECEIVE: ['Đã giao', 2], COMPLETED: ['Đã nhận được hàng', 4], IN_CANCEL: ['Đang hủy', 2], CANCELLED: ['Đã hủy', 5], TO_RETURN: ['Trả hàng/Hoàn tiền', 4], INVOICE_PENDING: ['Chờ lấy hàng', 1] };
const cleanProv = s => (s || '').replace(/^\*+/, '').replace(/^(Thành phố|Thành Phố|TP\.?|Tỉnh)\s+/i, '').trim();
const carrierOf = (name, trk) => { const s = ((name || '') + ' ' + (trk || '')).toUpperCase();
  if (/SPX|SHOPEE XPRESS|^SPXVN/.test(s)) return 'SPX'; if (/GHN|GIAO HÀNG NHANH|GIAO HANG NHANH/.test(s)) return 'GHN'; if (/GHTK|TIẾT KIỆM/.test(s)) return 'GHTK';
  if (/VNPOST|VIETNAM POST|VNP|BƯU ĐIỆN/.test(s)) return 'VNP'; if (/J&T|JT EXPRESS/.test(s)) return 'J&T'; if (/NINJA/.test(s)) return 'NJV'; if (/BEST/.test(s)) return 'BEST'; if (/VIETTEL/.test(s)) return 'VTP'; if (/AHAMOVE/.test(s)) return 'AHA'; if (/GRAB/.test(s)) return 'GRAB'; return null; };
const DELIVERED = /delivered|giao hàng thành công|đã giao hàng|giao thành công/i, NOT_DELIVERED = /fail|không thành công|thất bại|return|hoàn/i;
const PICKED = /pick(ed)?[ _]?up[ _]?(done|success)|lấy hàng thành công|đã lấy hàng/i;

function buildRow(d, esc, trk, old) {
  const [s, st] = STATUS[d.order_status] || [d.order_status || '', 1];
  const items = (d.item_list || []), ei = (esc && esc.items) || [];
  const lineTotal = (it, k) => { const e = ei.find(x => String(x.model_id) === String(it.model_id) && String(x.item_id) === String(it.item_id)) || ei[k] || {};
    const unit = Number(it.model_discounted_price) || (e.discounted_price && it.model_quantity_purchased ? e.discounted_price / it.model_quantity_purchased : 0) || Number(it.model_original_price) || 0; return unit; };
  const lines = items.map((it, k) => [it.model_sku || it.item_sku || '', it.model_quantity_purchased || 0, lineTotal(it, k), it.item_id, it.model_id, (/bundle/.test(it.promotion_type || '') ? 'b' : '') + (it.add_on_deal && !it.main_item ? 'a' : '')]);
  const q = lines.reduce((a, l) => a + l[1], 0), v = Math.round(lines.reduce((a, l) => a + l[1] * l[2], 0));
  const a = d.recipient_address || {}, pkg = (d.package_list || [])[0] || {};
  const oi = (esc && esc.order_income) || null, N = x => x == null ? null : Math.round(Number(x) || 0);
  const fx = oi ? N(oi.commission_fee) : null, sv = oi ? N(oi.service_fee) : null, tx = oi ? N(oi.seller_transaction_fee) : null, af = oi ? N(oi.order_ams_commission_fee) || 0 : null, pi = oi ? N(oi.seller_order_processing_fee) || 0 : null;
  const sh = oi ? N(oi.voucher_from_seller) || 0 : null, sb = oi ? N(oi.buyer_paid_shipping_fee) || 0 : null, sf = oi ? N(Math.abs(Number(oi.actual_shipping_fee || oi.final_shipping_fee || oi.estimated_shipping_fee) || 0)) : null, ss = oi ? N(oi.shopee_shipping_rebate) || 0 : null;
  const inc = oi ? N(oi.escrow_amount) : null, paid = Math.round(Number(d.total_amount) || (oi ? Number(oi.buyer_total_amount) : 0) || 0);
  const ward = [a.town, a.district].map(x => (x || '').replace(/^\*+/, '').trim()).filter(Boolean).join('|');
  const row = [d.order_sn, d.create_time, st, s, q, v, paid, items.map(i => i.model_name || '').join('/'), lines[0] ? lines[0][2] : 0, cleanProv(a.state || a.city), carrierOf(pkg.shipping_carrier || d.shipping_carrier, trk && trk.tracking_number),
    fx, sv, pi, tx, sh, null, inc, lines.map(l => l[0]).join('/'), (esc && (esc.return_order_sn_list || []).length) || items.some(i => i.return_requested_qty || i.returned_qty) ? 1 : 0, items[0] ? items[0].item_id : null, ward,
    sb, sf, ss, null, oi ? fx + sv + tx + (af || 0) + (pi || 0) : null, items.some(i => /bundle/.test(i.promotion_type || '')) ? 'combo' : items.some(i => i.add_on_deal) ? 'addon' : '', pkg.shipping_carrier || d.shipping_carrier || '', 0,
    d.pickup_done_time || (trk && trk.tp) || null, (trk && trk.td) || null, lines, null, af];
  if (inc != null && sh != null) row[16] = Math.max(0, v - sh + (sb || 0) - paid);
  if (old) { // existing order: keep the descriptive fields the browser collector already filled (they are known-good), refresh status/money/times
    for (const i of [4, 5, 6, 7, 8, 9, 18, 20, 21, 27, 28, 29, 32, 33]) if (old[i] != null && old[i] !== '') row[i] = old[i];
    if (!row[10]) row[10] = old[10];
  } else row[33] = [0, ''];
  return row;
}

// ---------- fetch ----------
async function chunks(arr, n, f) { const out = []; for (let i = 0; i < arr.length; i += n) out.push(...await f(arr.slice(i, i + n))); return out; }
async function listUpdated(tok, from, to) {
  const sns = new Set();
  for (let a = from; a < to; a += 15 * 86400 - 60) {
    let cursor = '';
    for (let page = 0; page < 200; page++) {
      const r = await call('/api/v2/order/get_order_list', { tok, query: { time_range_field: 'update_time', time_from: a, time_to: Math.min(to, a + 15 * 86400 - 60), page_size: 100, cursor } });
      (r.order_list || []).forEach(o => sns.add(o.order_sn));
      if (!r.more) break; cursor = r.next_cursor;
    }
  }
  return [...sns];
}
async function releasedSet(tok, from, to) {
  const s = new Set();
  for (let a = from; a < to; a += 14 * 86400) {
    for (let page = 1; page < 100; page++) {
      const r = await call('/api/v2/payment/get_escrow_list', { tok, query: { release_time_from: a, release_time_to: Math.min(to, a + 14 * 86400), page_size: 100, page_no: page } });
      (r.escrow_list || []).forEach(e => s.add(e.order_sn));
      if (!r.more) break;
    }
  }
  return s;
}
async function tracking(tok, sn) {
  const out = {};
  try { const t = await call('/api/v2/logistics/get_tracking_number', { tok, query: { order_sn: sn } }); out.tracking_number = t.tracking_number || ''; } catch (e) {}
  try {
    const r = await call('/api/v2/logistics/get_tracking_info', { tok, query: { order_sn: sn } });
    const ev = (r.tracking_info || []).slice().sort((a, b) => a.update_time - b.update_time);
    const d = ev.filter(e => (DELIVERED.test(e.description || '') || /^(DELIVERED|ORDER_DELIVERED|LOGISTICS_DELIVERY_DONE)$/i.test(e.logistics_status || '')) && !NOT_DELIVERED.test(e.description || '')).pop();
    const p = ev.find(e => PICKED.test(e.description || '') || /^(PICKED_UP|LOGISTICS_PICKUP_DONE)$/i.test(e.logistics_status || ''));
    if (d) out.td = d.update_time; if (p) out.tp = p.update_time;
  } catch (e) { out.err = e.message; }
  return out;
}

async function sync(shop, mode) {
  const tok = await loadTok(shop); if (!tok) throw new Error('Chưa kết nối shop ' + shop);
  if (tok.access_exp && tok.access_exp < now() + 300) throw new Error('Mã truy cập đã hết hạn — chạy bước refresh trước');
  const raw = keyOf(shop), file = readJ(P(SHOPS[shop].file)), data = await decrypt(file, raw);
  const bySn = new Map((data.orders || []).map(r => [r[0], r]));
  const end = now(), DAY = 86400;
  // 1) orders changed in the last 15 days (new orders, status changes) + 2) orders in the last 60 days whose income is not final yet
  const changed = await listUpdated(tok, end - 15 * DAY, end);
  const open = (data.orders || []).filter(r => r[1] > end - 60 * DAY && !/hủy/i.test(r[3]) && !(r[25] && r[31])).map(r => r[0]);
  let want = [...new Set([...changed, ...open])];
  if (mode === 'compare') want = [...new Set([...want, ...(data.orders || []).filter(r => r[1] > end - 45 * DAY).map(r => r[0])])];
  const released = await releasedSet(tok, end - 75 * DAY, end);
  const OPT = 'item_list,pay_time,package_list,shipping_carrier,total_amount,recipient_address,pickup_done_time,cancel_by,cancel_reason,buyer_cancel_reason';
  const details = await chunks(want, 50, async g => (await call('/api/v2/order/get_order_detail', { tok, query: { order_sn_list: g.join(','), response_optional_fields: OPT } })).order_list || []);
  const rows = [], errs = [];
  for (const d of details) {
    const old = bySn.get(d.order_sn);
    let esc = null, trk = null;
    if (d.order_status !== 'CANCELLED' && d.order_status !== 'UNPAID') { try { esc = await call('/api/v2/payment/get_escrow_detail', { tok, query: { order_sn: d.order_sn } }); } catch (e) { errs.push(d.order_sn + ' escrow: ' + e.message); } }
    if (/SHIPPED|TO_CONFIRM_RECEIVE|COMPLETED|TO_RETURN/.test(d.order_status) && (mode === 'compare' || !old || !old[31] || !old[30] || !old[10])) trk = await tracking(tok, d.order_sn);
    const r = buildRow(d, esc, trk, mode === 'compare' ? null : old);
    r[25] = released.has(d.order_sn) ? 1 : (esc ? 0 : null);
    if (old && old[25] === 1) r[25] = 1;
    rows.push(r);
  }
  if (mode === 'compare') return compare(data, rows, errs);
  // merge: null keeps the old value (same rule as sync.html)
  let added = 0, updated = 0;
  for (const r of rows) {
    const old = bySn.get(r[0]); if (!old) { bySn.set(r[0], r); added++; continue; }
    const m = r.slice(); for (let i = 0; i < Math.max(m.length, old.length); i++) if (m[i] === null || m[i] === undefined) m[i] = old[i] ?? null;
    bySn.set(r[0], m); updated++;
  }
  data.orders = [...bySn.values()].sort((a, b) => b[1] - a[1]);
  data.meta = { ...(data.meta || {}), at: end, source: 'Shopee Open API', authExp: tok.auth_exp || null };
  writeFileSync(P(SHOPS[shop].file), JSON.stringify(await encrypt(data, raw, file)));
  const y = Math.floor((end + 7 * 3600) / DAY) - 1, today = y + 1;
  const deliv = data.orders.filter(o => o[31] && Math.floor((o[31] + 7 * 3600) / DAY) === today && !/hủy/i.test(o[3])).length;
  summary(`Đồng bộ ${shop}: ${rows.length} đơn đọc từ Shopee (${added} mới, ${updated} cập nhật), tổng ${data.orders.length} đơn. Giao thành công hôm nay: ${deliv} đơn.` + (errs.length ? `\nLỗi: ${errs.length} (${errs.slice(0, 5).join('; ')})` : ''));
}

function compare(data, rows, errs) {
  const NAMES = ['sn', 't', 'st', 'status', 'qty', 'value', 'paid', 'model', 'price', 'province', 'carrier', 'fx', 'sv', 'pi', 'tx', 'sh', 'pv', 'inc', 'sku', 'ret', 'itemId', 'ward', 'sb', 'sf', 'ss', 'fin', 'surcharge', 'deal', 'chan', 'exp', 'tp', 'td', 'items', 'slot', 'af'];
  const old = new Map(data.orders.map(r => [r[0], r])), diff = {}, ex = {}; let n = 0;
  for (const r of rows) { const o = old.get(r[0]); if (!o) continue; n++;
    for (const i of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31, 34]) {
      const a = o[i] ?? null, b = r[i] ?? null; if (a === null && b === null) continue;
      const tol = i === 30 || i === 31 ? 120 : [5, 6, 8, 11, 12, 13, 14, 15, 16, 17, 22, 23, 24, 26, 34].includes(i) ? 1 : 0;
      const same = typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= tol : String(a) === String(b);
      if (!same) { diff[NAMES[i]] = (diff[NAMES[i]] || 0) + 1; (ex[NAMES[i]] = ex[NAMES[i]] || []).length < 3 && ex[NAMES[i]].push(`${r[0]}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`); }
    }
  }
  summary(`## So sánh Open API với dữ liệu hiện có\n${n} đơn có ở cả hai. Trường lệch:`);
  if (!Object.keys(diff).length) summary('- không có');
  for (const [k, v] of Object.entries(diff).sort((a, b) => b[1] - a[1])) summary(`- ${k}: ${v} đơn — ví dụ ${ex[k].join(' | ')}`);
  const fresh = rows.filter(r => !old.has(r[0])).length; if (fresh) summary(`${fresh} đơn mới chưa có trong dữ liệu.`);
  if (errs.length) summary(`Lỗi khi đọc: ${errs.length} (${errs.slice(0, 5).join('; ')})`);
}

const [cmd, shop = 'lf', mode] = process.argv.slice(2);
if (!SHOPS[shop]) throw new Error('shop phải là lf hoặc nikon');
try {
  if (cmd === 'exchange') await exchange(shop);
  else if (cmd === 'refresh') await refresh(shop);
  else if (cmd === 'sync') await sync(shop, mode === 'compare' ? 'compare' : 'write');
  else console.log('usage: exchange|refresh|sync <lf|nikon> [compare]');
} catch (e) { summary('❌ ' + e.message); process.exit(1); }
