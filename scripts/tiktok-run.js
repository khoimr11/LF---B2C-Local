// Lấy đơn TikTok Shop (Trung tâm nhà bán hàng seller-vn.tiktok.com) cho dashboard. Chỉ ĐỌC.
// Không lưu tên, SĐT, địa chỉ người mua. Dùng: await TT.run() -> { shopName, platform:'tiktok', ttOrders:[...] }
window.TT = (() => {
  const Q = 'locale=vi-VN&language=vi-VN&aid=4068&app_name=i18n_ecom_shop';
  const post = async (path, body, sid) => {
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(path + '?' + Q + (sid ? '&oec_seller_id=' + sid + '&seller_id=' + sid : ''), { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json(); if (j && j.code === 0) return j.data; if (i === 2) throw new Error(path + ': ' + (j && j.message));
      } catch (e) { if (i === 2) throw e; }
      await new Promise(r => setTimeout(r, 1200 * (i + 1)));
    }
  };
  const num = v => v == null ? 0 : Number(String(v.price_val ?? v.amount ?? v).replace(/[^\d.-]/g, '')) || 0;
  const SUB = { 1: 'Đang chờ vận chuyển', 2: 'Đang chờ lấy hàng', 305: 'Đang trung chuyển', 310: 'Đã giao hàng' };
  const MAIN = { 100: 'Chờ thanh toán', 102: 'Đã hoàn tất', 103: 'Đã hoàn tất', 104: 'Đã hủy', 105: 'Giao không thành công' };
  const statusOf = o => { const s = (o.order_status_module || [])[0] || {}; if (s.main_order_status === 104) return 'Đã hủy'; return SUB[s.main_sub_order_status] || MAIN[s.main_order_status] || ('Trạng thái ' + s.main_order_status); };
  const CAR = { 'J&T Express': 'J&T', 'Giao Hàng Nhanh': 'GHN', 'SPX Express': 'SPX', 'Ninja Van': 'NJV', 'Viettel Post': 'VTP', 'BEST Express': 'BEST', 'Giao Hàng Tiết Kiệm': 'GHTK' };
  // cây phân tích quyết toán của 1 đơn -> { id: số tiền } (theo item_id của TikTok)
  async function breakdown(id, sid, settled) {
    for (const st of settled ? [2, 1] : [1, 2]) {
      try { const d = await post('/api/oec/pay/merchant/statement/view/order_breakdown', { breakdown_detail_type: 1, settle_status: st, trade_order_id: id }, sid);
        if (!d || !d.breakdown_info) continue; const m = {}; const w = a => (a || []).forEach(n => { if (n.item_id) m[n.item_id] = num(n.amount); w(n.sub_item_list); }); w(d.breakdown_info);
        m.net = num(d.total_net_amount); m.status = d.transaction_status; return m; } catch (e) {}
    }
    return null;
  }
  async function run(onProgress = () => {}) {
    const sel = await post('/api/v1/seller/workbench/get_all_sellers', {});
    const g = Object.values((sel && sel.sellers_data) || {})[0] || {}, sm = ((g.global_seller || {}).seller_map || []).find(s => s.region === 'VN') || {};
    const sid = sm.seller_id, shopName = sm.shop_name || '';
    if (!sid) throw new Error('Không đọc được shop TikTok — kiểm tra đã đăng nhập Trung tâm nhà bán hàng chưa');
    const all = [];
    for (let off = 0; off < 5000; off += 50) {
      const d = await post('/api/fulfillment/order/list', { search_condition: { condition_list: {} }, offset: off, count: 50, sort_info: '6', search_cursor: '', pagination_type: 0 }, sid);
      const L = (d && d.main_orders) || []; all.push(...L); onProgress('Đơn TikTok: ' + all.length + ' / ' + (d && d.total_count || '?'));
      if (L.length < 50 || !(d && d.has_more !== false)) break;
    }
    const rows = [];
    for (let i = 0; i < all.length; i++) {
      const o = all[i], T = o.trade_order_module || {}, P = o.price_module || {}, D = (o.delivery_module || [])[0] || {}, sku = o.sku_module || [];
      const st = statusOf(o), cx = /hủy/i.test(st);
      let fund = null; if (!cx) { try { fund = await post('/api/oec/pay/merchant/statement/view/trade_order_fund_orders', { trade_order_id: o.main_order_id }, sid); } catch (e) {} }
      const settled = fund && fund.settled_amount ? num(fund.settled_amount) : 0, toSettle = fund && fund.to_settle_amount ? num(fund.to_settle_amount) : 0;
      const fin = settled > 0 && toSettle === 0 ? 1 : 0;
      const B = cx ? null : await breakdown(o.main_order_id, sid, fin);
      const neg = k => B && B[k] != null ? -B[k] : null; // phí là số âm trong TikTok
      const items = sku.map(s => [s.seller_sku_name || '', s.quantity || 0, num(s.sku_unit_price), s.product_id || null, s.sku_id || null, '']);
      // NMV = giá shop bán sau giảm giá của shop (sub_total); sku_total_price đã trừ cả voucher TikTok nên quy đổi theo tỷ lệ
      // NMV = Tổng phụ sau giảm giá của người bán (#310) — giá shop bán, chưa trừ giảm giá do TikTok tài trợ
      const raw = sku.reduce((a, s) => a + num(s.sku_total_price), 0), subT = (B && B['310']) || num(P.sub_total) || raw, k = raw ? subT / raw : 1;
      const v = Math.round(subT), q = sku.reduce((a, s) => a + (s.quantity || 0), 0), pv = Math.max(0, Math.round(subT - num(P.grand_total)));
      items.forEach(it => { it[2] = Math.round(it[2] * k); });
      const car = (D.shipment_provider_info || {}).name || '';
      // cùng định dạng hàng như đơn Shopee (xem app.js prepare); [35] = nền tảng, [36] = thu nhập ước tính TikTok
      rows.push([String(o.main_order_id), +T.create_time, (o.order_status_module || [])[0] ? o.order_status_module[0].main_order_status : null, st, q, v, num(P.grand_total),
        sku.map(s => s.sku_name || '').join('/'), items[0] ? items[0][2] : 0, '', CAR[car] || car || null,
        neg('5065'), neg('265'), neg('279'), neg('6183'), 0, pv, fin ? settled : null, sku.map(s => s.seller_sku_name || '').join('/'), 0, sku[0] ? sku[0].product_id : null, '',
        0, 0, 0, fin, B && B['51'] != null ? -B['51'] : (fin ? Math.max(0, v - settled) : null), '', (D.logistics_service_info || {}).logistics_service_name || '', 0, null, null, items, null, neg('113'), 'tiktok', (B && B.net) || toSettle || settled || null]);
      onProgress('Đơn TikTok: đã đọc ' + (i + 1) + ' / ' + all.length);
    }
    return { shopName, platform: 'tiktok', ttOrders: rows };
  }
  return { run };
})();
// ---- Chạy: dán toàn bộ đoạn này vào Console của tab TikTok Shop do trang LF Sync mở (nút "Mở TikTok Shop (Nikon)") ----
(async () => {
  const ORIGIN = 'https://khoimr11.github.io';
  if (!/(^|\.)seller-vn\.tiktok\.com$/.test(location.hostname)) { alert('Hãy chạy đoạn mã này trong tab TikTok Shop (seller-vn.tiktok.com).'); return; }
  let box = document.getElementById('lfa-box');
  if (!box) { box = document.createElement('div'); box.id = 'lfa-box'; box.style.cssText = 'position:fixed;z-index:2147483647;top:16px;right:16px;width:320px;padding:14px 16px;border-radius:14px;background:#2b2233;color:#f6eefb;font:13px/1.5 system-ui,Segoe UI,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)';
    box.innerHTML = '<b style="font-size:14px">⚡ Cập nhật dashboard · TikTok Shop</b><div id="lfa-msg" style="margin-top:6px;white-space:pre-wrap"></div>'; document.body.appendChild(box); }
  const say = (m, bad) => { const el = box.querySelector('#lfa-msg'); el.textContent = m; el.style.color = bad ? '#ffb4b4' : ''; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let pong = false, doneR = null;
  addEventListener('message', e => { if (e.origin !== ORIGIN || !e.data) return; if (e.data.type === 'lfsync-pong') pong = true; if (e.data.type === 'lfsync-result') doneR = e.data; });
  const target = window.opener && !window.opener.closed ? window.opener : null;
  if (target) { target.postMessage({ type: 'lfsync-ping' }, ORIGIN); for (let i = 0; i < 10 && !pong; i++) await sleep(100); }
  if (!pong) { say('Tab này không được mở từ trang LF Sync. Mở khoimr11.github.io/LF---B2C-Local/sync.html, bấm "Mở TikTok Shop (Nikon)" rồi chạy lại trong tab mới.', true); return; }
  try {
    const pack = await window.TT.run(m => say(m + '\nĐừng đóng tab này và tab "LF Sync".'));
    if (!/nikon/i.test(pack.shopName)) { say('Shop TikTok "' + pack.shopName + '" không thuộc dashboard này.', true); return; }
    say('Shop: ' + pack.shopName + '\nĐã lấy ' + pack.ttOrders.length + ' đơn. Đang mã hoá và đẩy lên dashboard…');
    target.postMessage({ type: 'lfsync-pack', auto: true, json: JSON.stringify(pack) }, ORIGIN);
    for (let i = 0; i < 90 && !doneR; i++) await sleep(1000);
    if (!doneR) { say('Đã gửi dữ liệu nhưng chưa thấy LF Sync trả lời. Xem tab "LF Sync".', true); return; }
    if (!doneR.ok) { say('Không đẩy được: ' + doneR.msg, true); return; }
    const o = doneR.out; say('✅ Xong (Nikon · TikTok Shop)\n' + o.added + ' đơn mới · ' + o.updated + ' đơn cập nhật · tổng ' + o.orders + ' đơn TikTok\ncommit ' + o.commit + '\nMở dashboard và tải lại trang để xem.');
  } catch (e) { say('Lỗi: ' + (e.message || e), true); }
})();
