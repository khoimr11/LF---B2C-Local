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
