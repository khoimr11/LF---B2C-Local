// LƯU Ý: bản thực sự chạy là bản rút gọn trong SYNC_TASK.md (bookmark ⚡ và tác vụ hằng ngày đều tải từ đó).
// Bản đó đã có thêm (12/2026): lấy danh sách đơn 100 đơn/lần; bỏ qua đơn đã chốt hẳn (LG.skip({ids, sns}) — LF Sync gửi sang);
// gọi song song 10 luồng cho chi tiết đơn và phí; chạy danh mục/Ads/sổ Ads/đánh giá/khuyến mãi/Live-Video song song với phần đơn;
// ghi thêm order_id ở cột 42 để lần sau bỏ qua nhanh hơn. Sửa logic thì sửa ở SYNC_TASK.md.
// Living Furniture · Shopee collector
// Run inside a signed-in https://banhang.shopee.vn tab (Claude in Chrome javascript_tool).
//   LG.start(ORDER_DAYS, FEE_DAYS)  -> starts in background, returns 'started'
//   LG.status()                     -> {phase, orders, ads, fees, err}
//   LG.chunk(i)                     -> 5 order rows per call (JSON arrays, one per line)
//   LG.reviews()                    -> customer reviews: [time, stars, comment, mediaCount, orderSn, replied, replyTime, hidden]
//   LG.ads()                        -> ads daily rows
//   LG.products()                   -> product/model rows with list price + stock
//   LG.ledger()                     -> ads wallet ledger: [date, 'free'|'paid'|'spend', amountVND, type, receivedFrom]
//   LG.promo()                      -> {fs: flash sales, disc: discounts/combos/add-ons, vch: vouchers, kpi: Shopee 7-day metrics per tool}
// To save tokens, chunk/ads/ledger/reviews only return the recent window (fee window + 9 days, plus unfinished orders);
// data-tool merge keeps everything older.
// Order row: [sn,t,st,status,qty,value,paid,model,price,province,carrier,fx,sv,pi,tx,sh,pv,inc,sku,ret,itemId,ward,shipBuyer,shipFee,shipSubsidy,final,surcharge,deal,shipChannel,express,pickupTime,deliveredTime,items,slot,affiliate,(platform),(estIncome),refund,fullReturn,cancelReason,pickedUp,buyerCancel]
//   refund = 'Số tiền hoàn lại' (trừ vào NMV), fullReturn = 1 khi hoàn toàn bộ tiền sản phẩm; cancelReason 202 = giao hàng thất bại (boom)
//   fee fields (fx..inc) are null when not refreshed in this run -> keep previous values when merging
// Ads row:   [dayStart,impr,clicks,cost,broadOrders,broadGMV,directOrders,directGMV,atc,broadUnits]
// Product:   [itemId,modelId,itemName,modelName,sku,normalPrice,promoPrice,stock]
window.LG = (() => {
  const cds = (document.cookie.match(/SPC_CDS=([^;]+)/) || [])[1];
  const Q = 'SPC_CDS=' + cds + '&SPC_CDS_VER=2';
  const S = { phase: 'idle', rows: [], ads: [], prods: [], ledger: [], reviews: [], promo: { fs: [], disc: [], vch: [], kpi: [] }, feeDone: 0, feeTotal: 0, feeCut: 0, err: null };
  const j = async (u, b) => (await fetch(u + (u.includes('?') ? '&' : '?') + Q, b ? { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(b) } : { credentials: 'include' })).json();
  const pick = (t, l) => { const m = t.match(new RegExp(l + '\\s*\\n\\s*(-?₫[\\d.]+)')); return m ? Number(m[1].replace(/[₫.]/g, '')) : null; };
  // Đọc toàn bộ "chi tiết doanh thu" của một đơn (mở iframe, cuộn để trang tải đủ, bấm "Xem chi tiết doanh thu" nếu đang ẩn)
  const parsePairs = t => { const L = t.split('\n').map(x => x.trim()).filter(Boolean), o = {};
    for (let i = 0; i < L.length - 1; i++) if (/^-?₫[\d.]+$/.test(L[i + 1]) && !/^-?₫/.test(L[i]) && !(L[i] in o)) o[L[i]] = Number(L[i + 1].replace(/[₫.]/g, ''));
    return o; };
  const g = (o, ...ks) => { for (const k of ks) if (k in o) return o[k]; return null; };
  // Phí từng đơn: gọi thẳng API "chi tiết doanh thu" (nhanh ~0,3 s/đơn); nếu API lỗi thì quay về cách đọc trang đơn trong iframe
  const feeApi = async id => {
    const r = await j('/api/v4/accounting/pc/seller_income/income_detail/get_order_income_components', { order_id: +id, components: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
    const bd = r && r.data && r.data.seller_income_breakdown && r.data.seller_income_breakdown.breakdown; if (!bd) return null;
    const o = {}; const fl = a => a.forEach(x => { if (x.display_name && !(x.display_name in o)) o[x.display_name] = Math.round((x.amount || 0) / 1e5); if (x.sub_breakdown) fl(x.sub_breakdown); }); fl(bd);
    return o;
  };
  const feeFrame = id => new Promise(res => {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:-9999px;top:0;width:1300px;height:2400px';
    f.src = '/portal/sale/order/' + id; document.body.appendChild(f); let n = 0, clicks = 0;
    const iv = setInterval(() => { n++; let t = '', d = null; try { d = f.contentDocument; f.contentWindow.scrollTo(0, (n % 4) * 800); t = d.body.innerText; } catch (e) {}
      if (d && t.includes('Thông tin thanh toán') && !/Doanh thu đơn hàng/i.test(t) && clicks < 4) { const el = [...d.querySelectorAll('div,span,a,button')].find(e => /^\s*Xem chi tiết doanh thu\s*$/.test(e.textContent)); if (el) { el.click(); clicks++; } }
      if (/Doanh thu đơn hàng[^\n]*\n\s*₫/i.test(t) || n > 90) { clearInterval(iv); f.remove();
        const a = t.indexOf('Tổng tiền sản phẩm'), b = t.indexOf('Điều chỉnh đặt hàng'); res(a >= 0 ? parsePairs(t.slice(a, b > a ? b : a + 2500)) : {}); } }, 350); });
  const fee = async id => {
    let o = null; try { o = await feeApi(id); } catch (e) {}
    if (!o || !('Phụ phí' in o)) o = await feeFrame(id);
    if (!('Phụ phí' in o)) return {};
    const neg = v => v == null ? 0 : -v;
    return { fx: neg(g(o, 'Phí cố định')), sv: neg(g(o, 'Phí Dịch Vụ')), pi: neg(g(o, 'Phí dịch vụ PiShip')), tx: neg(g(o, 'Phí xử lý giao dịch')), af: neg(g(o, 'Phí hoa hồng Tiếp thị liên kết', 'Phí hoa hồng Tiếp thị Liên kết', 'Phí hoa hồng tiếp thị liên kết')),
      sh: neg(g(o, 'Trợ giá')), surcharge: neg(g(o, 'Phụ phí')), inc: g(o, 'Doanh Thu Đơn Hàng', 'Doanh thu đơn hàng', 'Doanh thu đơn hàng ước tính'), fin: ('Doanh Thu Đơn Hàng' in o || 'Doanh thu đơn hàng' in o) ? 1 : 0,
      sb: g(o, 'Phí vận chuyển Người mua trả') || 0, sf: neg(g(o, 'Phí vận chuyển thực tế', 'Phí vận chuyển ước tính')), ss: g(o, 'Phí vận chuyển được trợ giá từ Shopee', 'Phí vận chuyển được trợ giá từ Shopee ước tính') || 0,
      rf: neg(g(o, 'Số tiền hoàn lại')), fr: g(o, 'Tổng tiền sản phẩm') === 0 && g(o, 'Số tiền hoàn lại') ? 1 : 0 };
  };
  const P = (u, b) => j(u, b);
  // Live & Video theo THÁNG (timeDim=1m nhận endDate = ngày cuối tháng): người xem (giới tính, tuổi, follow, khung giờ, địa điểm), danh sách video/phiên live, sản phẩm
  async function vlMonths(fromYm) {
    S.vlMonths = {}; const pad = n => String(n).padStart(2, '0'), now = new Date(Date.now() + 7 * 3600e3);
    const g = async u => { for (let i = 0; i < 3; i++) { try { const j = await (await fetch(u, { credentials: 'include' })).json(); return j && j.code === 0 ? j.data : null; } catch (e) { await new Promise(r => setTimeout(r, 1500)); } } return null; };
    const flat = o => { const r = {}; for (const [k, v] of Object.entries(o || {})) { if (/url|cover|img|image|mmsVid|userId|streamerId/i.test(k)) continue; const x = v && typeof v === 'object' ? (v.value ?? v.current ?? v.val ?? null) : v; if (x === null || x === undefined || typeof x === 'object') continue; r[k] = typeof x === 'string' ? x.slice(0, 90) : x; } return r; };
    const all = async u => { const out = []; for (let pg = 1; pg < 20; pg++) { const d = await g(u + '&page=' + pg + '&pageSize=50'); const l = (d && d.list) || []; out.push(...l.map(flat)); if (l.length < 50) break; } return out; };
    let [y, m] = fromYm.split('-').map(Number);
    while (y < now.getUTCFullYear() || (y === now.getUTCFullYear() && m <= now.getUTCMonth() + 1)) {
      const last = new Date(Date.UTC(y, m, 0)), end = last > now ? new Date(now - 86400e3) : last, e = end.getUTCFullYear() + '-' + pad(end.getUTCMonth() + 1) + '-' + pad(end.getUTCDate()), q = '?endDate=' + e + '&timeDim=1m', ym = y + '-' + pad(m);
      let [vo, lo] = await Promise.all([g('/api/supply/sellercenter/video/v3/overview' + q), g('/api/supply/lm/sellercenter/overview/v3' + q)]);
      const cur = last > now; // tháng hiện tại: nếu 1m chưa có số thì dùng 30 ngày gần nhất
      if (cur && !(vo && vo.performance)) vo = await g('/api/supply/sellercenter/video/v3/overview?endDate=' + e + '&timeDim=30d');
      if (cur && !(lo && lo.performance)) lo = await g('/api/supply/lm/sellercenter/overview/v3?endDate=' + e + '&timeDim=30d');
      const vAct = vo && vo.performance && (vo.performance.totalViews || (vo.myShopTransaction || {}).placedOrder), lAct = lo && lo.performance && (lo.performance.totalSessionCnt || lo.performance.totalViews);
      const vl = await all('/api/supply/sellercenter/video/v2/videolist' + q), ll = await all('/api/supply/lm/sellercenter/liveList/v2' + q);  // danh sách luôn lấy (video đăng trong tháng có thể chưa có lượt xem)
      if (vAct || lAct || vl.length || ll.length) {
        const rec = {}; if (vl.length) rec.vList = vl; if (ll.length) rec.lList = ll;
        if (vAct) { rec.vDemo = await g('/api/supply/sellercenter/video/v2/demographics' + q); rec.vProd = await all('/api/supply/sellercenter/video/v2/productlist' + q); }
        if (lAct) { rec.lDemo = await g('/api/supply/lm/sellercenter/userDemographics' + q); rec.lProd = await all('/api/supply/lm/sellercenter/productsList/v2' + q); }
        S.vlMonths[ym] = rec;
      }
      if (++m > 12) { m = 1; y++; }
    }
  }
  async function videoLive(days) {
    S.videoDaily = []; S.liveDaily = []; const pad = n => String(n).padStart(2, '0');
    const g = async u => { for (let i = 0; i < 3; i++) { try { return await (await fetch(u, { credentials: 'include' })).json(); } catch (e) { await new Promise(r => setTimeout(r, 1500)); } } return null; };
    for (let k = days; k >= 1; k--) {
      const d = new Date(Date.now() + 7 * 3600e3 - k * 86400e3), day = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()), ts = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 1000 - 25200;
      const [a, b] = await Promise.all([g('/api/supply/sellercenter/video/v3/overview?endDate=' + day + '&timeDim=1d'), g('/api/supply/lm/sellercenter/overview/v3?endDate=' + day + '&timeDim=1d')]);
      const pick = x => x && x.data && x.data.performance ? x.data : null, va = pick(a), lb = pick(b);
      if (va) { const t = va.myShopTransaction || {}, p = va.performance || {}, c = va.conversionPerformance || {}, f = va.conversionFunnel || {}, e = va.engagement || {};
        const r = [ts, p.totalViews || 0, p.totalViewer || 0, p.effectiveViews || 0, Math.round(p.avgViewDuration || 0), Math.round(t.placedGmv || 0), Math.round(t.confirmedGmv || 0), t.placedOrder || 0, t.confirmedOrder || 0, t.confirmedItemSold || 0, c.confirmedBuyerCnt || 0, c.atc || 0, f.productImpressionUv || 0, f.productClickUv || 0, e.like || 0, e.comment || 0, e.share || 0, e.newFollower || 0, e.completionRate || 0];
        if (r.slice(1).some(x => x)) S.videoDaily.push(r); }
      if (lb) { const t = lb.myShopTransaction || {}, p = lb.performance || {}, c = lb.conversionPerformance || {}, f = lb.conversionFunnel || {}, e = lb.engagement || {};
        const r = [ts, p.totalSessionCnt || 0, Math.round(p.totalSessionDuration || 0), p.totalViewer || 0, p.totalViews || 0, p.pcu || 0, Math.round(p.avgViewDuration || 0), p.engagedViewer || 0, Math.round(t.placedGmv || 0), Math.round(t.confirmedGmv || 0), t.placedOrder || 0, t.confirmedOrder || 0, t.confirmedItemSold || 0, c.confirmedBuyerCnt || 0, c.atc || 0, f.productClickUv || 0, e.like || 0, e.comment || 0, e.share || 0, e.newFollower || 0];
        if (r.slice(1).some(x => x)) S.liveDaily.push(r); }
    }
  }
  // kênh vận chuyển + giao hỏa tốc + mốc thời gian giao (quét key trong đơn vì Shopee đặt tên không cố định)
  const shipInfo = d => {
    const names = [], times = {};
    const walk = (o, k0, dep) => { if (!o || typeof o !== 'object' || dep > 4) return; for (const k in o) { const v = o[k], kk = (k0 + '.' + k).toLowerCase();
      if (typeof v === 'string' && v && v.length < 80 && /(carrier|channel|shipping_method|logistic)[a-z_]*name|carrier_name|channel_name/.test(kk)) names[/checkout|channel/.test(kk) ? 'unshift' : 'push'](v);
      else if (typeof v === 'number' && v > 1.6e9 && v < 2.2e9 && /(pickup|ship|deliver|complete|receive)[a-z_]*time/.test(kk) && !/by|deadline|expire|estimat|edt|days/.test(kk)) times[k] = v;
      else if (typeof v === 'object') walk(v, k, dep + 1); } };
    walk(d, '', 0);
    const chan = names[0] || '';
    const all = names.join(' | ');
    const pick = re => { const k = Object.keys(times).find(x => re.test(x)); return k ? times[k] : null; };
    return { chan, exp: /h[oỏ]a\s*t[oố]c|instant|siêu tốc|sieu toc|express 2h|trong 2h|ahamove|grab|bedelivery|\bbe\b/i.test(all) ? 1 : 0,
      tp: pick(/pickup|ship_time|shipping_confirm/), td: pick(/deliver|complete|receive/) };
  };
  async function promo(since) {
    let fs = [];
    for (let o = 0; o < 500; o += 50) { const r = await j('/api/marketing/v4/shop_flash_sale/get_shop_flash_sale_list/?offset=' + o + '&limit=50&type=0'); const l = (r.data && r.data.flash_sale_list) || []; fs = fs.concat(l); if (l.length < 50) break; }
    fs = fs.filter(f => f.end_time >= since);
    const rep = {}; for (let i = 0; i < fs.length; i += 50) { const r = await j('/api/marketing/v4/shop_flash_sale/report_shop_flash_sale/?promotion_id_list=' + encodeURIComponent(JSON.stringify(fs.slice(i, i + 50).map(f => f.flash_sale_id)))); ((r.data) || []).forEach(x => rep[x.promotionid] = x); }
    for (const f of fs) {
      const it = (((await j('/api/marketing/v4/shop_flash_sale/get_shop_flash_sale_item/?flash_sale_id=' + f.flash_sale_id + '&offset=0&limit=100')).data || {}).items || []).filter(x => x.status === 1);
      const x = rep[f.flash_sale_id] || {};
      // [id (last 6 digits), start, durationSec, price (lowest enabled model), stock, purchaseLimit, clicks, reminders]; slots with no enabled product are skipped
      if (it.length) S.promo.fs.push([String(f.flash_sale_id).slice(-6), f.start_time, f.end_time - f.start_time, Math.min(...it.map(i => i.promotion_price)), it.reduce((s, i) => s + (i.stock || 0), 0), (it[0] || {}).purchase_limit || 0, x.click_cnt || 0, x.remindme_cnt || 0]);
    }
    for (let o = 0; o < 300; o += 10) {
      const r = await P('/api/marketing/v3/public/discount/list/', { discount_type: 0, time_status: 0, offset: o, limit: 10 }); const l = (r.data && r.data.discounts) || [];
      for (const x of l) { const d = x.seller_discount || x.bundle_deal || x.add_on_deal || {}; if (d.end_time < since) continue;
        let price = null; if (x.seller_discount) { const a = await P('/api/marketing/v4/discount/get_discount_items_aggregated/', { promotion_id: d.discount_id, offset: 0, limit: 10 }); const li = ((a.data || {}).discount_item_list || []).filter(i => i.status === 1); if (li.length) price = Math.min(...li.map(i => i.promotion_price)) / 1e5; }
        // [id, kind ('discount'|'combo'|'addon'), name, start, end, price]
        S.promo.disc.push([String(d.discount_id).slice(-6), x.seller_discount ? 'discount' : x.bundle_deal ? 'combo' : 'addon', d.name || '', d.start_time, d.end_time, price]); }
      if (l.length < 10) break;
    }
    for (let o = 0; o < 300; o += 10) {
      const r = await j('/api/marketing/v3/voucher/list/?offset=' + o + '&limit=10&promotion_type=0'); const l = (r.data && r.data.voucher_list) || [];
      // [id, name, code, start, end, percent, fixedValue, maxValue, minSpend, usageLimit, used, claimed, sellerPays]
      l.filter(v => v.end_time >= since).forEach(v => S.promo.vch.push([String(v.voucher_id).slice(-6), v.name, v.voucher_code, v.start_time, v.end_time, v.discount || 0, Number(v.value) || 0, Number(v.max_value) || 0, Number(v.min_price) || 0, v.usage_limit || 0, v.current_usage || 0, v.distributed_count || 0, (v.rule || {}).is_seller_absorbed === false ? 0 : 1]));
      if (l.length < 10) break;
    }
    for (const t of ['shop_flash_sale', 'discount', 'bundle_deal', 'add_on_deal', 'voucher']) {
      const r = await j('/api/marketing/v4/public/get_promotion_tool_metrics/?tool_name=marketing_' + t); const d = (r.data && r.data.data) || {}, dr = (r.data && r.data.date_range) || {};
      // [tool, from, to, sales, orders, buyers, units, used, impressions, clicks]  (Shopee: 7 ngày gần nhất)
      S.promo.kpi.push([t, dr.start_time || 0, dr.end_time || 0, d.sales || 0, d.orders || 0, d.buyers || 0, d.units || 0, d.used || 0, d.product_impression || 0, d.product_clicks || 0]);
    }
  }
  async function start(orderDays = 45, feeDays = 21) {
    try {
      Object.assign(S, { phase: 'orders', rows: [], ads: [], prods: [], ledger: [], reviews: [], promo: { fs: [], disc: [], vch: [], kpi: [] }, feeDone: 0, feeTotal: 0, err: null });
      const now = Math.floor(Date.now() / 1000), cut = now - orderDays * 86400, feeCut = now - feeDays * 86400; S.feeCut = feeCut;
      const ids = []; let page = 1;
      while (page < 400) {
        const r = await j('/api/v3/order/search_order_list_index', { order_list_tab: 100, entity_type: 1, pagination: { from_page_number: 1, page_number: page, page_size: 40 }, filter: { fulfillment_type: 0, is_drop_off: 0, fulfillment_source: 0, action_filter: 0 }, sort: { sort_type: 3, ascending: false } });
        const l = (r.data && r.data.index_list) || []; if (!l.length) break; ids.push(...l.map(x => x.order_id));
        const last = (await j('/api/v3/order/get_one_order?order_id=' + l[l.length - 1].order_id)).data;
        if (l.length < 40 || (last && last.create_time < cut)) break; page++;
      }
      const items = new Set();
      for (const id of ids) {
        const d = (await j('/api/v3/order/get_one_order?order_id=' + id)).data;
        if (!d || d.create_time < cut) continue;
        // Combo (bundle deal): 1 dòng order_items = cả combo (amount = số combo, order_price = giá cả combo);
        // số lượng thật nằm trong item_list[].amount, SKU nằm trong bundle_deal_model. Tách ra từng sản phẩm, chia giá theo số lượng.
        const it = [];
        (d.order_items || []).forEach(i => {
          const sub = (i.item_list || []).filter(x => x && x.amount);
          if (!sub.length) { it.push(i); return; }
          const n = sub.reduce((s, x) => s + x.amount, 0) || 1, tot = Number(i.order_price) * (i.amount || 1), models = i.bundle_deal_model || [];
          sub.forEach(x => { const m = models.find(mm => String(mm.model_id) === String(x.model_id)) || {};
            it.push({ ...i, item_id: x.item_id || i.item_id, model_id: x.model_id || i.model_id, amount: x.amount * (i.amount || 1), order_price: tot / (n * (i.amount || 1)), item_model: { ...(i.item_model || {}), sku: m.sku || (i.item_model || {}).sku, name: m.name || (i.item_model || {}).name }, is_virtual_sku: x.is_virtual_sku || i.is_virtual_sku }); });
        });
        const a = (d.shipping_address || '').split(',').map(s => s.trim());
        it.forEach(i => items.add(i.item_id));
        S.rows.push({ id, sn: d.order_sn, t: d.create_time, st: d.status, s: (d.status_info_v2 || {}).status || '',
          q: it.reduce((s, i) => s + i.amount, 0), v: it.reduce((s, i) => s + i.amount * Number(i.order_price), 0), paid: Number(d.total_price),
          m: it.map(i => (i.item_model || {}).name).join('/'), p: Number((it[0] || {}).order_price || 0),
          prov: (a[a.length - 1] || '').replace(/^\*+/, '').replace('Thành phố ', '').replace('Tỉnh ', ''), ward: (/^(Quận|Huyện|Thị xã|Thành phố|Thành Phố|Thị Xã)\s/.test((a[a.length - 2] || '').replace(/^\*+/, '')) ? (a[a.length - 3] || '').replace(/^\*+/, '') + '|' : '') + (a[a.length - 2] || '').replace(/^\*+/, ''), car: (d.fulfillment_carrier_name || '').split(' ')[0] || null,  // ward: địa chỉ cũ ghi 'Phường X|Quận Y' để map sang phường/xã mới
          sku: it.map(i => (i.item_model || {}).sku || (i.product || {}).sku).join('/'), ret: d.return_id ? 1 : 0, cr: d.cancel_reason_ext || 0, pk: d.pickup_time ? 1 : 0, cb: d.cancel_userid > 0 ? 1 : 0, iid: (it[0] || {}).item_id || null,
          deal: it.some(i => i.bundle_deal_id) ? 'combo' : it.some(i => i.add_on_deal_id) ? 'addon' : '', ...shipInfo(d),
          // từng dòng sản phẩm: [sku, sl, giá, item_id, model_id, cờ] — cờ: b = combo, a = hàng mua kèm, v = SKU ảo (bộ nhiều sản phẩm)
          items: it.map(i => [(i.item_model || {}).sku || (i.product || {}).sku || '', i.amount, Number(i.order_price), i.item_id, i.model_id, (i.bundle_deal_id ? 'b' : '') + (i.is_add_on_sub_item || i.add_on_deal_id ? 'a' : '') + (i.is_virtual_sku ? 'v' : '')]) });
        // vận chuyển: thời điểm ĐVVC lấy hàng thành công (actual_pickup_time), giao thành công, và khung giờ hẹn lấy
        try { const L = (((await j('/api/v3/order/get_forder_logistics?order_id=' + id)).data || {}).list || [])[0]; const r = S.rows[S.rows.length - 1];
          if (L) { r.tp = L.actual_pickup_time || 0; if (L.actual_deliver_time) r.td = L.actual_deliver_time; r.slot = [L.pickup_time || 0, L.pickup_timeslot || '']; } } catch (e) {}
      }
      try { const si = await (await fetch('/api/selleraccount/shop_info/', { credentials: 'include' })).json(); S.shopName = (si.data && (si.data.name || si.data.shop_name)) || ''; } catch (e) {}
      S.phase = 'products';
      for (const iid of items) {
        const p = ((await j('/api/v3/product/get_product_info?product_id=' + iid + '&is_draft=false')).data || {}).product_info;
        if (p) (p.model_list || []).forEach(m => S.prods.push([iid, m.id, p.name, m.name, m.sku, Number(m.price_info.normal_price), Number(m.price_info.promotion_price), (m.stock_detail || {}).total_available_stock ?? null]));
      }
      S.phase = 'catalog';  // toàn bộ listing + phân loại (để chuẩn hóa SKU theo item_id/model_id)
      try { const tree = ((await j('/api/v3/category/get_category_tree')).data || {}).list || [], cn = {}; const w = l => l.forEach(x => { cn[x.id] = x.display_name || x.name; if (x.children) w(x.children); }); w(tree);
        S.catalog = [];
        for (let pg = 1; pg < 40; pg++) { const r = await j('/api/v3/opt/mpsku/list/v2/get_product_list?page_number=' + pg + '&page_size=48&list_type=all&need_ads=false'); const l = (r.data && r.data.products) || [];
          // [item_id, tên listing, SKU cha, trạng thái, đã bán, ngành hàng, [[model_id, tên phân loại, SKU, giá gốc, giá KM, tồn, đã bán]]]
          l.forEach(p => S.catalog.push([p.id, p.name, p.parent_sku || '', p.status, (p.statistics || {}).sold_count || 0, (p.category_path || []).map(i => cn[i] || i).join(' > '), (p.model_list || []).map(m => [m.id, m.name || '', m.sku || '', +m.price_detail.origin_price, +m.price_detail.promotion_price, m.stock_detail.total_available_stock, (m.statistics || {}).sold_count || 0])]));
          if (l.length < 48) break; } } catch (e) { S.catalogErr = String(e); }
      S.phase = 'ads';
      const day0 = Math.floor((now + 25200) / 86400) * 86400 - 25200;
      const g = await j('/api/pas/v1/report/get_time_graph/', { agg_interval: 96, campaign_type: 'product_homepage_v2', start_time: day0 - 89 * 86400, end_time: day0 + 86399, need_roi_target_setting: false, filter_params: { campaign_type: 'new_cpc_homepage' } });
      S.ads = ((g.data && g.data.report_by_time) || []).map(x => { const m = x.metrics;
        return [Number(x.key), m.impression, m.click, Math.round(m.cost / 1e3) / 100, m.broad_order, Math.round(m.broad_gmv / 1e5), m.direct_order, Math.round(m.direct_gmv / 1e5), m.atc || 0, m.broad_order_amount || 0]; })
        .filter(r => r[1] || r[3]);
      S.phase = 'ledger';  // sổ giao dịch tài khoản Ads: tiền nạp, tiền Shopee tặng, khấu trừ
      for (let w = 0; w < 3; w++) {
        const a = day0 - (w * 30 + 29) * 86400, b = day0 - w * 30 * 86400 + 86399;
        for (let off = 0; off < 2000; off += 100) {
          const t = await j('/api/pas/v1/transaction_history/get/', { start_time: a, end_time: b, offset: off, limit: 100 });
          const l = (t.data && t.data.translog_list) || [];
          l.forEach(e => S.ledger.push([e.date, e.transaction_group === 'topup' ? (e.transaction_type === 'free_ads_credit' ? 'free' : 'paid') : e.transaction_group === 'deduction' ? 'spend' : e.transaction_group, Math.round(e.amount / 1e3) / 100, e.transaction_type, e.received_from || '']));
          if (l.length < 100) break;
        }
      }
      S.ledger.sort((x, y) => x[0] - y[0]);
      S.phase = 'reviews';  // đánh giá của khách (Quản lý Đánh Giá)
      // phân trang bằng cursor (comment_id cuối trang trước); page_number một mình không lật trang
      { const seen = new Set(); let cur = 0, from = 1;
        for (let pg = 1; pg < 100; pg++) {
          const r = await j('/api/v3/settings/search_shop_rating_comments_new/?rating_star=5,4,3,2,1&page_number=' + pg + '&page_size=50&cursor=' + cur + '&from_page_number=' + from + '&language=vi');
          const l = ((r.data && r.data.list) || []).filter(c => !seen.has(c.comment_id)); if (!l.length) break;
          l.forEach(c => { seen.add(c.comment_id); S.reviews.push([c.ctime, c.rating_star, c.comment || '', (c.images || []).length + (c.videos || []).length, c.order_sn, c.reply && c.reply.comment ? 1 : 0, (c.reply && c.reply.ctime) || 0, c.is_hidden ? 1 : 0]); });
          cur = l[l.length - 1].comment_id; from = pg;
        } }
      S.phase = 'promo';  // Flash Sale, chương trình giảm giá / combo / mua kèm, voucher, hiệu quả 7 ngày của từng công cụ
      try { await promo(now - orderDays * 86400); } catch (e) { S.promoErr = String(e); }
      S.phase = 'video';  // Shopee Video & Live (Creator Center) theo ngày; API chỉ nhận đúng 1 ngày (timeDim=1d) cho mỗi lần gọi
      try { await videoLive(S.all ? Math.ceil((Date.now() / 1000 - Date.UTC(2023, 6, 1) / 1000) / 86400) : 14); } catch (e) { S.videoErr = String(e); }
      try { const d0 = new Date(Date.now() + 7 * 3600e3 - 40 * 86400e3); await vlMonths(S.all ? '2023-07' : d0.getUTCFullYear() + '-' + String(d0.getUTCMonth() + 1).padStart(2, '0')); } catch (e) { S.videoErr = String(e); }
      S.phase = 'fees';
      const need = S.rows.filter(r => !/hủy/i.test(r.s) && r.t >= feeCut); S.feeTotal = need.length;
      for (const r of need) { const x = await fee(r.id); if (x.inc == null) x.retry = 1; Object.assign(r, x); S.feeDone++; }
      for (const r of need.filter(r => r.retry)) { const x = await fee(r.id); Object.assign(r, x); delete r.retry; } // thử lại một lần đơn chưa đọc được
      S.rows.forEach(r => { if (r.inc != null && r.sh != null) r.pv = Math.max(0, r.v - r.sh + (r.sb || 0) - r.paid); }); // voucher Shopee = phần khách được giảm do Shopee trả
      S.phase = 'done';
    } catch (e) { S.err = String(e); S.phase = 'error'; }
  }
  const N = v => v === undefined ? null : v;
  return {
    start(o, f) { start(o, f); return 'started'; },
    all(v = true) { S.all = !!v; return S.all; },
    // đọc lại phí cho các đơn (không hủy) trong n ngày gần nhất, chạy riêng sau start()
    feesOnly(days = 21) { (async () => { try { S.phase = 'fees'; const cut = Date.now() / 1000 - days * 86400; const need = S.rows.filter(r => !/hủy/i.test(r.s) && r.t >= cut && r.inc == null); S.feeTotal = need.length; S.feeDone = 0;
      for (const r of need) { Object.assign(r, await fee(r.id)); S.feeDone++; }
      S.rows.forEach(r => { if (r.inc != null && r.sh != null) r.pv = Math.max(0, r.v - r.sh + (r.sb || 0) - r.paid); }); S.phase = 'done'; } catch (e) { S.err = String(e); S.phase = 'error'; } })(); return 'fees started'; },
    status() { return JSON.stringify({ phase: S.phase, orders: S.rows.length, ads: S.ads.length, fees: S.feeDone + '/' + S.feeTotal, err: S.err, promoErr: S.promoErr || null }); },
    // [sn,t,st,status,qty,value,paid,model,price,province,carrier,fx,sv,pi,tx,voucherShop,voucherShopee,income,sku,return,itemId,ward,shipBuyer,shipFee,shipSubsidy,final,surcharge,deal,shipChannel,express,pickupTime,deliveredTime]
    // chỉ trả về đơn trong cửa sổ đọc phí hoặc chưa ở trạng thái cuối, đơn cũ đã chốt được giữ nguyên khi merge
    chunk(i) { return S.rows.filter(r => S.all || r.t >= S.feeCut || !/^(Đã giao|Đã hủy|Hoàn thành)$/.test(r.s)).slice(i * 5, i * 5 + 5).map(r => JSON.stringify([r.sn, r.t, r.st, r.s, r.q, r.v, r.paid, r.m, r.p, r.prov, r.car, N(r.fx), N(r.sv), N(r.pi), N(r.tx), N(r.sh), N(r.pv), N(r.inc), r.sku, r.ret, r.iid, r.ward, N(r.sb), N(r.sf), N(r.ss), N(r.fin), N(r.surcharge), r.deal || '', r.chan || '', r.exp ? 1 : 0, N(r.tp), N(r.td), r.items || [], r.slot || null, N(r.af), null, null, N(r.rf), N(r.fr), r.cr ?? null, r.pk ?? null, r.cb ?? null])).join('\n'); },
    promo(all) { const c = all ? 0 : S.feeCut - 9 * 86400, P = S.promo; return JSON.stringify({ fs: P.fs.filter(f => f[1] + f[2] >= c), disc: P.disc.filter(d => d[4] >= c), vch: P.vch.filter(v => v[4] >= c), kpi: P.kpi }); },
    // một gói JSON duy nhất cho merge, cắt thành từng phần 900 ký tự để đọc qua javascript_tool (ghép lại theo thứ tự là ra collected.json)
    vlOnly(from = '2023-07') { S.phase = 'vl'; (async () => { try { await vlMonths(from); await videoLive(Math.ceil((Date.now() / 1000 - Date.UTC(2023, 6, 1) / 1000) / 86400)); S.phase = 'vl-done'; } catch (e) { S.err = String(e); S.phase = 'error'; } })(); return 'started'; },
    sendVL() { if (!window.opener) return 'no opener'; const json = JSON.stringify({ vlMonths: S.vlMonths || {}, videoDaily: S.videoDaily || [], liveDaily: S.liveDaily || [] }); window.opener.postMessage({ type: 'lfsync-pack', json }, 'https://khoimr11.github.io'); return 'sent ' + json.length; },
    pack() { const rows = []; for (let i = 0; ; i++) { const c = this.chunk(i); if (!c) break; c.split('\n').forEach(l => rows.push(JSON.parse(l))); }
      S.pack = JSON.stringify({ orders: rows, ads: JSON.parse(this.ads()), products: JSON.parse(this.products()), ledger: JSON.parse(this.ledger()), reviews: JSON.parse(this.reviews()), promo: JSON.parse(this.promo()), catalog: S.catalog || [], shopName: S.shopName || '', videoDaily: S.videoDaily || [], liveDaily: S.liveDaily || [], vlMonths: S.vlMonths || {} });
      return JSON.stringify({ parts: Math.ceil(S.pack.length / 800), chars: S.pack.length, orders: rows.length, audit: this.audit() }); },
    // mỗi phần trả về dưới dạng chuỗi JSON (có dấu nháy) để dán nguyên văn vào LFSYNC.add(...) trên trang sync.html
    // gửi gói dữ liệu sang trang sync.html đã mở tab Shopee này (không đi qua Claude, không tốn token)
    send() { if (!window.opener) return 'no opener'; if (!S.pack) this.pack(); window.opener.postMessage({ type: 'lfsync-pack', json: S.pack }, 'https://khoimr11.github.io'); return 'sent ' + S.pack.length; },
    part(i) { return JSON.stringify((S.pack || '').slice(i * 800, i * 800 + 800)); },
    // đối soát: doanh thu Shopee = giá − voucher shop − 4 loại phí + ship khách trả − phí ship + trợ giá ship; phụ phí = tổng 4 loại phí
    audit() { return S.rows.filter(r => { if (/hủy/i.test(r.s) || r.inc == null) return false; const fee = r.fx + r.sv + r.pi + r.tx + (r.af || 0); return Math.round(r.inc - (r.v - (r.rf || 0) - r.sh - fee + (r.sb || 0) - (r.sf || 0) + (r.ss || 0))) || (r.surcharge != null && Math.round(r.surcharge - fee)); }).map(r => r.sn); },
    async promoOnly(days = 60) { S.promo = { fs: [], disc: [], vch: [], kpi: [] }; await promo(Math.floor(Date.now() / 1000) - days * 86400); return JSON.stringify({ fs: S.promo.fs.length, disc: S.promo.disc.length, vch: S.promo.vch.length, kpi: S.promo.kpi.length }); },
    // gọn token: chỉ trả về phần mới (đánh giá, Ads, sổ Ads trong 30 ngày) — phần cũ đã có trong file mã hóa
    reviews() { return JSON.stringify(S.reviews.filter(r => r[0] >= S.feeCut - 9 * 86400)); },
    ads() { return JSON.stringify(S.ads.filter(r => r[0] >= S.feeCut - 9 * 86400)); },
    products() { return JSON.stringify(S.prods); },
    ledger() { return JSON.stringify(S.ledger.filter(r => r[0] >= S.feeCut - 9 * 86400)); }
  };
})();
'LG ready';
