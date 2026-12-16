/* Service worker da porta do Nexo (07/12/2026; avisos desde 08/12/2026). Sem cache.
   1. Responde à abertura da página: é o que faz o Chrome tratar o Nexo como aplicativo.
   2. É o "carteiro" dos avisos do Nexo. A inscrição é feita AQUI (escopo /apps-oly-v2/nexo/), e não no
      sw.js do Portal: inscrito lá, o Android entregava o aviso como sendo do app do Portal (nome e
      ícone da CMS) e, com as notificações do Portal bloqueadas, cancelava a inscrição.
   O aviso chega vazio do worker (Web Push) e o texto é buscado em pegarNotif. */
const WORKER_URL = 'https://repasse-worker-cms.marcosrep-cms.workers.dev/';
const NEXO = './';
// Botões embaixo do aviso aberto (o Android aceita até 2): o atalho da tela certa e "Perguntar ao Nexo" (09/12/2026).
const ATALHO = {
  'showroom':       { titulo: 'Ver no Showroom', url: 'https://cms-representacoes.github.io/apps-oly/vitrine/' },
  'alerta-produto': { titulo: 'Ver no Showroom', url: 'https://cms-representacoes.github.io/apps-oly/vitrine/' },
  'meta-produtiva': { titulo: 'Ver no Showroom', url: 'https://cms-representacoes.github.io/apps-oly/vitrine/' },
  'carteira-dia':   { titulo: 'Abrir a Detalhada', url: 'https://cms-representacoes.github.io/apps-oly-v2/detalhada/' },
  'clientes-ebm':   { titulo: 'Ver clientes', url: 'https://cms-representacoes.github.io/apps-oly/clientes/' },
};

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui;text-align:center;background:#C4FA28;color:#132000"><div><h2>Sem internet</h2><p>Confira a conexão e abra de novo.</p></div></body>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});

self.addEventListener('push', e => e.waitUntil((async () => {
  let msgs = [];
  try {
    const sub = await self.registration.pushManager.getSubscription();
    const r = await fetch(WORKER_URL, { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'pegarNotif', endpoint: sub ? sub.endpoint : '' }) });
    msgs = ((await r.json()) || {}).msgs || [];
  } catch (_) {}
  // O navegador exige mostrar alguma coisa a cada aviso: sem texto, vai o genérico.
  if (!msgs.length) msgs = [{ titulo: 'Nexo', texto: 'Você tem novidades no Nexo.', url: NEXO }];
  for (const m of msgs.slice(-3)) {
    const atalho = ATALHO[m.tag];
    await self.registration.showNotification(m.titulo || 'Nexo', {
      body: m.texto || '', icon: new URL('./nexo-192.png', self.registration.scope).href, badge: new URL('./nexo-badge.png', self.registration.scope).href, lang: 'pt-BR',
      tag: m.tag || undefined, renotify: !!m.tag, data: { url: m.url || NEXO, atalho: atalho ? atalho.url : '' },
      actions: [...(atalho ? [{ action: 'atalho', title: atalho.titulo }] : []), { action: 'nexo', title: 'Perguntar ao Nexo' }],
    });
  }
})()));

// Tocar no aviso: com o Nexo aberto, traz para a frente e manda a pergunta para a tela dele (que roda dentro
// da porta); fechado, abre já com a pergunta no endereço.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const atalho = e.notification.data && e.notification.data.atalho;
  if (e.action === 'atalho' && atalho) { e.waitUntil(self.clients.openWindow(atalho)); return; }
  const alvo = new URL((e.notification.data && e.notification.data.url) || NEXO, self.registration.scope).href;
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const porta = abertas.find(c => c.frameType !== 'nested' && c.url.includes('/apps-oly-v2/nexo/'));
    const pergunta = new URL(alvo).searchParams.get('pergunta');
    if (porta) {
      await porta.focus();
      if (pergunta) { const tela = abertas.find(c => c.url.includes('/assistente/')); if (tela) tela.postMessage({ tipo: 'pergunta', texto: pergunta }); }
      return;
    }
    await self.clients.openWindow(alvo);
  })());
});
