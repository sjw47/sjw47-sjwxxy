/* =====================================================================
   sw.js —— 离线通知用 Service Worker（PWA 路径）
   ---------------------------------------------------------------------
   ⚠️ 先说清楚适用范围（很重要，别白折腾）：
   · Service Worker 只在「安全上下文」里能注册：HTTPS 或 http://localhost。
     file://、普通 http://、以及大多数 WebView 直接加载 android_asset 的方式
     都注册不了；部分打包器用 WebViewAssetLoader 映射成
     https://appassets.androidplatform.net/ 才可以。
   · WebView 不是 Chrome：它没有浏览器的 push service，
     所以即使 SW 注册成功，也**收不到 Web Push**。
   · SW 不能在后台「自己定时醒来」。periodicsync 需要已安装的 PWA +
     Chrome + 联网 + 站点活跃度，国产 ROM / WebView 基本不触发，
     只能当「尽力而为」，不能当闹钟用。
   ⇒ 结论：APK 里真正准点弹通知，靠原生 AlarmManager（JSBridge），
     这个文件是给「网站同时以 HTTPS 发布」时用的补充通道。
   ===================================================================== */

const CACHE = 'qq-card-notify-v1';
const TAG   = 'qq-card-msg';
/* ★ 每条通知唯一 tag：同 tag 会被浏览器替换，唯一 tag 才会叠屏不覆盖 */
let _seq = 0;
function uniqTag(){
  _seq++;
  return TAG + '-' + Date.now().toString(36) + '-' + _seq.toString(36) +
    '-' + Math.random().toString(36).slice(2,6);
}

self.addEventListener('install', e => {
  self.skipWaiting();                       // 装完立刻接管，不等旧 SW 退休
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(
      ks.filter(k => k !== CACHE).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

/* 网页 → SW：页面还活着的时候递一条通知过来 */
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type !== 'SHOW_NOTIFY') return;
  const p = d.payload || {};
  e.waitUntil(show(p));
});

/* 可选的 Web Push：只有你接了推送服务器才会触发；纯本地 APK 不会走到这里 */
self.addEventListener('push', e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil(show({
    title: p.title || '✉️ 他',
    body : p.body  || '你有新消息',
    icon : p.icon  || './icon-192.png'
  }));
});

/* 后台周期同步：尽力而为，不承诺准时；没权限/没网络时系统直接不调度 */
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'qq-card-periodic') return;
  e.waitUntil(show({
    title: '✉️ 他',
    body : '想你了，来看看我吧~'
  }));
});
self.addEventListener('sync', e => {
  if (e.tag !== 'qq-card-sync') return;
  e.waitUntil(show({ title: '✉️ 他', body: '有一条新消息' }));
});

function show(p) {
  const opt = {
    body: String(p.body || '').slice(0, 180),
    tag : p.tag || uniqTag(),                  // 每条唯一 → 叠屏，不互相覆盖
    renotify: false,
    silent: false,
    data: { url: p.deepLink || './#chat' }
  };
  // ★ 相对图标按 SW 作用域转成同源绝对 URL，子目录部署也能显示
  let ic = String(p.icon || './icon-192.png');
  try { ic = new URL(ic, self.registration.scope).href; } catch (_) {}
  if (/^https?:\/\//i.test(ic)) opt.icon = ic;
  return self.registration.showNotification(String(p.title || '✉️ 他'), opt)
    .catch(() => {});                          // 无权限 / 不支持时静默
}

/* 点通知 → 回到聊天页 */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './#chat';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(list => {
        for (const c of list) {
          if ('focus' in c) {
            try { c.navigate(url); } catch (_) {}
            return c.focus();
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(url);
      }).catch(() => {})
  );
});
