/* Porta do app (07/12/2026): sem cache. Só responde à abertura da página para o navegador tratar como aplicativo. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui;text-align:center"><div><h2>Sem internet</h2><p>Confira a conexão e abra de novo.</p></div></body>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
