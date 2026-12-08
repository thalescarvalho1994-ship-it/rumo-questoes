/* RUMO Questões: guarda o app e as questões para abrir sem internet.
   Login e respostas (Supabase) e a lista do GitHub não passam por aqui. */
const V = 'rq-v5';
const BASE = ['./', 'index.html', 'app.js', 'app.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-167.png', 'icons/icon-152.png', 'icons/icon-192.png', 'icons/icon-512.png', 'questoes/lista.json', 'flashcards/lista.json'];
const FONTE = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('rq-') && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// rede primeiro (pega atualizações); se a internet falhar ou demorar, usa a cópia guardada
function redePrimeiro(req, ms) {
  return caches.open(V).then(cache => new Promise(resolve => {
    let pronto = false;
    const usaCopia = () => cache.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? cache.match('index.html') : null));
    const t = setTimeout(() => usaCopia().then(r => { if (r && !pronto) { pronto = true; resolve(r); } }), ms);
    fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok || r.type === 'opaque') cache.put(req, r.clone());
      clearTimeout(t); if (!pronto) { pronto = true; resolve(r); }
    }).catch(() => { clearTimeout(t); usaCopia().then(r => { if (!pronto) { pronto = true; resolve(r || Response.error()); } }); });
  }));
}
// fontes: cópia guardada primeiro (não mudam)
function copiaPrimeiro(req) {
  return caches.open(V).then(cache => cache.match(req).then(r => r || fetch(req).then(x => { if (x.ok || x.type === 'opaque') cache.put(req, x.clone()); return x; })));
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname.endsWith('supabase.co') || u.hostname === 'api.github.com') return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') { e.respondWith(copiaPrimeiro(e.request)); return; }
  e.respondWith(redePrimeiro(e.request, 4000));
});
