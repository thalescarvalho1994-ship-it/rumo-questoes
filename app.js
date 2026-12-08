/* RUMO Questões — banco de questões (e, depois, flashcards) do PSCPP 2027.
   Login e liberação vêm do Supabase do RUMO (só leitura); respostas ficam na tabela rq_respostas. */
(() => {
'use strict';

/* ================= configuração ================= */
const SB_URL = 'https://orkfvddqakmuljsxecxd.supabase.co';
const SB_KEY = 'sb_publishable_M0OrutMdeoay8feSePOaNA_FKkf4yvi';
const REPO = 'thalescarvalho1994-ship-it/rumo-questoes';            // pasta questoes/ é lida daqui
const PLANO_URL = 'https://thalescarvalho1994-ship-it.github.io/Rumo/content/plano.json';
const MATERIAS = [
  ['MAN', 'Manobrabilidade'], ['NAR', 'Navegação em Águas Restritas'], ['AN', 'Arte Naval'],
  ['MET', 'Meteorologia e Oceanografia'], ['LEG', 'Legislação e Regulamentação'], ['COM', 'Comunicações'],
  ['CG', 'Conhecimentos Gerais'], ['ING', 'Inglês'],
];
const NOME = Object.fromEntries(MATERIAS);
const ORDEM = MATERIAS.map(m => m[0]);
const LETRA = 'abcde';
const ROMANO = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/* ================= utilidades ================= */
const $app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const tempo = () => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined);
const cor = d => (d ? `--c:var(--${d},#00C2FF);--ct:var(--${d}-t,#7FDBFF)` : '--c:#00C2FF;--ct:#7FDBFF');
const pct = (a, n) => (n ? Math.round((100 * a) / n) : 0);

/* ================= login (Supabase Auth) ================= */
const LS_SESS = 'rq.sessao';
let sess = ler(LS_SESS, null);
const salvaSess = s => { sess = s; s ? gravar(LS_SESS, s) : localStorage.removeItem(LS_SESS); };
async function auth(path, body) {
  const r = await fetch(SB_URL + '/auth/v1/' + path, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: tempo() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.msg || j.error_description || j.message || 'Erro ' + r.status), { status: r.status });
  return j;
}
const guarda = j => salvaSess({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user.id, email: j.user.email } });
let renovando = null;
async function token() {
  if (!sess) throw new Error('sem login');
  if (Date.now() < sess.expires_at - 60000) return sess.access_token;
  if (!renovando) renovando = auth('token?grant_type=refresh_token', { refresh_token: sess.refresh_token }).then(guarda).finally(() => { renovando = null; });
  try { await renovando; }
  catch (e) { if ([400, 401, 403].includes(e.status)) { salvaSess(null); location.reload(); } throw e; }   // sem internet não desconecta
  return sess.access_token;
}
async function rest(method, tabela, query, body, prefer) {
  const h = { apikey: SB_KEY, Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' };
  if (prefer) h.Prefer = prefer;
  const r = await fetch(`${SB_URL}/rest/v1/${tabela}${query}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined, signal: tempo() });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.message || 'Erro ' + r.status), { status: r.status }); }
  return r.status === 204 ? null : r.json().catch(() => null);
}

/* ================= respostas: cópia no aparelho + fila de envio ================= */
const kResp = () => 'rq.resp.' + sess.user.id, kFila = () => 'rq.fila.' + sess.user.id;
let R = {};                 // qid -> {s, b, e, c, n, t}   (e = escolha, c = certa, n = vezes que errou)
let fila = {};              // qid -> linha a enviar (só a mais nova de cada questão)
let pendente = false;       // há algo na fila que não subiu
const linha = (qid, r) => ({ qid, sessao: r.s, bloco: r.b ?? null, escolha: r.e ?? null, certa: r.e == null ? null : !!r.c, erros: r.n || 0, updated_at: r.t });
function registra(qid, r) {
  R[qid] = r; fila[qid] = linha(qid, r);
  gravar(kResp(), R); gravar(kFila(), fila); envia();
}
let enviando = null;
function envia() {
  if (enviando) return enviando.then(() => (Object.keys(fila).length ? envia() : null));
  enviando = (async () => {
    const lote = Object.values(fila);
    if (!lote.length) { pendente = false; return; }
    try {
      await rest('POST', 'rq_respostas', '?on_conflict=owner,qid', lote, 'resolution=merge-duplicates,return=minimal');
      for (const l of lote) if (fila[l.qid] && fila[l.qid].updated_at === l.updated_at) delete fila[l.qid];
      gravar(kFila(), fila); pendente = Object.keys(fila).length > 0;
    } catch (e) { pendente = true; }
  })().finally(() => { enviando = null; marcaSync(); });
  return enviando;
}
async function puxa() {
  const rows = await rest('GET', 'rq_respostas', '?select=qid,sessao,bloco,escolha,certa,erros,updated_at');
  const novo = {};
  for (const x of rows || []) novo[x.qid] = { s: x.sessao, b: x.bloco, e: x.escolha, c: x.certa, n: x.erros, t: x.updated_at };
  for (const [qid, l] of Object.entries(fila)) novo[qid] = { s: l.sessao, b: l.bloco, e: l.escolha, c: l.certa, n: l.erros, t: l.updated_at };  // o que não subiu ainda manda
  R = novo; gravar(kResp(), R);
}
let ultimaSync = 0;
async function sincroniza(forca) {
  if (!forca && Date.now() - ultimaSync < 5000) return;
  ultimaSync = Date.now();
  await envia();
  try { await puxa(); await carregaLiberacao(); } catch (e) {}
  marcaSync(); desenha();
}
const textoSync = () => (pendente ? `${Object.keys(fila).length} a enviar` : navigator.onLine === false ? 'Sem internet' : 'Sincronizado');
function marcaSync() {
  const el = document.querySelector('.sync'); if (!el) return;
  el.classList.toggle('pend', pendente); el.classList.toggle('off', !pendente && navigator.onLine === false);
  el.lastElementChild.textContent = textoSync();
}

/* ================= liberação: lê os checks do RUMO (sem alterar nada) ================= */
let LIB = null;     // {ses:Set, uni:Set}
async function carregaLiberacao() {
  let plano = ler('rq.plano', null);
  try { const r = await fetch(PLANO_URL, { cache: 'no-cache', signal: tempo() }); if (r.ok) { plano = await r.json(); gravar('rq.plano', { cronograma: plano.cronograma.filter(s => s.tipo === 'bloco').map(s => ({ id: s.id, unidade: s.unidade, base: s.base, meia: s.meia })) }); plano = ler('rq.plano'); } } catch (e) {}
  let blocos = ler('rq.blocos.' + sess.user.id, null);
  try {
    const rows = await rest('GET', 'rumo_docs', '?select=data&path=eq.' + encodeURIComponent(`data/users/${sess.user.id}/blocos`));
    blocos = (rows && rows[0] && rows[0].data) || {}; gravar('rq.blocos.' + sess.user.id, blocos);
  } catch (e) {}
  calculaLib(plano, blocos);
}
function calculaLib(plano, blocos) {
  if (!plano || !blocos) return;
  const feito = id => (blocos.status || {})[id]?.s === 'concluido';
  const ses = new Set(), porUni = {};
  for (const s of plano.cronograma.filter(s => s.unidade)) {
    (porUni[s.unidade] = porUni[s.unidade] || []).push(feito(s.id));
    if (feito(s.id) && !(s.meia && String(s.meia).startsWith('1'))) ses.add(s.base || s.id);   // 1ª metade sozinha não libera
  }
  const uni = new Set(Object.entries(porUni).filter(([, xs]) => xs.every(Boolean)).map(([u]) => u));
  LIB = { ses, uni };
}
const liberada = sessao => !!LIB && (LIB.ses.has(sessao) || LIB.uni.has(sessao));

/* ================= bancos de questões (pasta questoes/) ================= */
let BANCOS = [];    // [{materia, sessao, titulo, fonte_geral, questoes}]
async function listaArquivos() {
  let nomes = ler('rq.arquivos', null);
  if (!nomes || Date.now() - (ler('rq.arquivosEm', 0)) > 10 * 60000) {
    try {   // o GitHub informa o que há na pasta: basta pôr um .json novo lá
      const r = await fetch(`https://api.github.com/repos/${REPO}/contents/questoes`, { signal: tempo() });
      if (r.ok) { nomes = (await r.json()).filter(f => /\.json$/i.test(f.name) && f.name !== 'lista.json').map(f => f.name); gravar('rq.arquivos', nomes); gravar('rq.arquivosEm', Date.now()); }
    } catch (e) {}
  }
  if (!nomes) { try { nomes = await (await fetch('questoes/lista.json', { cache: 'no-cache' })).json(); } catch (e) { nomes = []; } }
  return nomes;
}
async function carregaBancos() {
  const nomes = await listaArquivos();
  const bs = await Promise.all(nomes.map(n => fetch('questoes/' + encodeURIComponent(n), { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null)));
  BANCOS = bs.filter(b => b && b.sessao && Array.isArray(b.questoes))
    .sort((a, b) => (ORDEM.indexOf(a.materia) - ORDEM.indexOf(b.materia)) || a.sessao.localeCompare(b.sessao, 'pt', { numeric: true }));
}
const visiveis = () => BANCOS.filter(b => liberada(b.sessao));
const banco = id => BANCOS.find(b => b.sessao === id);
const blocosDe = b => [...new Set(b.questoes.map(q => q.bloco || 1))].sort((x, y) => x - y);
function placar(qs) {
  let resp = 0, ac = 0;
  for (const q of qs) { const r = R[q.id]; if (r && r.e != null) { resp++; if (r.c) ac++; } }
  return { resp, ac, tot: qs.length, p: pct(ac, resp) };
}
const errou = q => R[q.id] && R[q.id].e != null && !R[q.id].c;

/* ================= desenho ================= */
let tela = { v: 'inicio' };       // inicio | materia | sessao | erradas
let confirmar = false;            // caixa "zerar" aberta
let fixas = null;                 // lista de erradas congelada enquanto a pessoa refaz

function radar(p, temResp) {
  const r = 21, C = 2 * Math.PI * r, f = temResp ? (C * p) / 100 : 0;
  return `<svg class="radar" viewBox="0 0 50 50" aria-hidden="true"><line class="cruz" x1="25" y1="2" x2="25" y2="48"/><line class="cruz" x1="2" y1="25" x2="48" y2="25"/>
    <circle class="trilho" cx="25" cy="25" r="${r}"/>${f > 0 ? `<circle class="arco" cx="25" cy="25" r="${r}" stroke-dasharray="${f} ${C}"/>` : ''}
    <text x="25" y="25">${temResp ? p + '%' : '–'}</text></svg>`;
}
const logo = n => `<svg width="${n}" height="${n}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="none" stroke="#00C2FF" stroke-width="2"/><circle cx="16" cy="16" r="8" fill="none" stroke="#1B355A" stroke-width="1.5"/><path d="M16 16 L16 2 A14 14 0 0 1 28.1 9 Z" fill="#00C2FF" opacity=".35"/><circle cx="16" cy="16" r="2.4" fill="#39FF88"/></svg>`;
const seta = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`;
const resumo = pl => (pl.resp ? `${pl.ac} acertos em ${pl.resp} respondidas, de ${pl.tot}` : `${pl.tot} questões`);

function faixa(d, sub, titulo, pl, voltar) {
  return `<header class="faixa" style="${cor(d)}"><div class="in">
    <button class="voltar" data-ir="${voltar}" aria-label="Voltar">${seta}</button>
    <div class="tt"><small>${esc(sub)}</small><b>${esc(titulo)}</b></div>
    <div class="placar" aria-label="${pl.ac} acertos, ${pl.resp} respondidas, aproveitamento ${pl.p}%">
      <div><strong>${pl.ac}</strong><span>acertos</span></div><div><strong>${pl.resp}</strong><span>respond.</span></div><div><strong>${pl.resp ? pl.p + '%' : '–'}</strong><span>aprov.</span></div>
    </div></div></header>`;
}

function telaInicio() {
  const bs = visiveis();
  const mats = ORDEM.filter(d => bs.some(b => b.materia === d));
  const todasErr = bs.flatMap(b => b.questoes).filter(errou).length;
  const bloqueadas = BANCOS.length - bs.length;
  let h = `<header class="top"><div class="marca">${logo(34)}<div>RUMO Questões<small>PSCPP 2027</small></div></div>
    <div class="sync${pendente ? ' pend' : navigator.onLine === false ? ' off' : ''}" role="status"><i></i><span>${textoSync()}</span></div></header><main class="wrap">`;
  if (!LIB) h += `<p class="nada">Carregando suas sessões estudadas…</p>`;
  else if (!mats.length) h += `<p class="nada">Nenhuma sessão liberada ainda.<br>Marque uma sessão como estudada no RUMO e ela aparece aqui.</p>`;
  else {
    h += `<div class="lista">` + mats.map(d => {
      const qs = bs.filter(b => b.materia === d).flatMap(b => b.questoes), pl = placar(qs), n = bs.filter(b => b.materia === d).length;
      return `<button class="linha" style="${cor(d)}" data-ir="materia:${d}"><div class="txt"><b>${esc(NOME[d] || d)}</b><span>${n} ${n > 1 ? 'sessões' : 'sessão'}, ${resumo(pl)}</span></div>${radar(pl.p, pl.resp)}</button>`;
    }).join('') + `</div>`;
    h += `<button class="btn larga" data-ir="erradas" ${todasErr ? '' : 'disabled'}>Só as que errei${todasErr ? ` (${todasErr})` : ''}</button>`;
  }
  if (LIB && bloqueadas > 0) h += `<p class="nada" style="padding:18px 0 0;font-size:14.5px">${bloqueadas} ${bloqueadas > 1 ? 'sessões aguardam' : 'sessão aguarda'} o check no RUMO.</p>`;
  h += `<div class="rodape"><button class="link" data-acao="sair">Sair (${esc(sess.user.email)})</button></div></main>`;
  return h;
}

function telaMateria(d) {
  const bs = visiveis().filter(b => b.materia === d), pl = placar(bs.flatMap(b => b.questoes));
  let h = faixa(d, 'Matéria', NOME[d] || d, pl, 'inicio') + `<main class="wrap"><div class="lista">`;
  h += bs.map(b => {
    const p = placar(b.questoes);
    return `<button class="linha" style="${cor(d)}" data-ir="sessao:${esc(b.sessao)}"><div class="txt"><b>${esc(b.sessao)}</b><span>${esc(b.titulo)}</span><span>${resumo(p)}</span></div>${radar(p.p, p.resp)}</button>`;
  }).join('') || `<p class="nada">Nenhuma sessão liberada nesta matéria.</p>`;
  return h + `</div></main>`;
}

function cartao(q, i) {
  const r = R[q.id], resp = r && r.e != null;
  const afs = (q.afirmativas || []).map((t, k) => `<li>${/^\s*\(/.test(t) ? '' : `<b>${ROMANO[k] || k + 1})</b>`}${esc(t)}</li>`).join('');
  const ops = q.opcoes.map((t, k) => {
    let cls = '';
    if (resp && k === q.correta) cls = 'certa'; else if (resp && k === r.e) cls = 'errada';
    return `<li><button class="op ${cls}" data-q="${esc(q.id)}" data-k="${k}" ${resp ? 'disabled' : ''} aria-label="Opção ${LETRA[k]}: ${esc(t)}"><span class="l">${LETRA[k]}</span><span>${esc(t)}</span></button></li>`;
  }).join('');
  let res = '';
  if (resp) res = `<div class="res ${r.c ? '' : 'x'}" role="status"><h3>${r.c ? 'Certo' : `Errado — a resposta é (${LETRA[q.correta]})`}</h3>
    ${q.comentario ? `<p>${esc(q.comentario)}</p>` : ''}${q.fonte ? `<p class="fonte">${esc(q.fonte)}</p>` : ''}</div>`;
  return `<article class="q" id="q-${esc(q.id)}"><div class="cab"><span class="num">${i + 1}</span>${q.tipo ? `<span class="tag">${esc(q.tipo)}</span>` : ''}<span style="margin-left:auto">Bloco ${q.bloco || 1}</span></div>
    <p class="enun">${esc(q.enunciado)}</p>${afs ? `<ol class="afs">${afs}</ol>` : ''}<ol class="ops">${ops}</ol>${res}</article>`;
}

function caixaZerar(rotulo, n) {
  if (!confirmar) return `<div class="acoes"><button class="btn perigo" data-acao="zerar?" ${n ? '' : 'disabled'}>Zerar ${rotulo}</button></div>`;
  return `<div class="confirma" role="alert"><p>Apagar as ${n} respostas ${rotulo === 'este bloco' ? 'deste bloco' : 'desta sessão'}? As questões voltam a ficar em branco.</p>
    <div class="acoes"><button class="btn perigo cheio" data-acao="zerar">Zerar</button><button class="btn" data-acao="cancelar">Cancelar</button></div></div>`;
}

function telaSessao(id, f) {
  const b = banco(id);
  if (!b || !liberada(id)) return telaInicio();
  const bl = blocosDe(b), filtro = f || String(bl[0]);
  let qs;
  if (filtro === 'todas') qs = b.questoes;
  else if (filtro === 'erradas') qs = fixas || b.questoes.filter(errou);
  else qs = b.questoes.filter(q => String(q.bloco || 1) === filtro);
  const chip = (v, nome, sub) => `<button class="chip" aria-pressed="${filtro === v}" data-ir="sessao:${esc(id)}:${v}">${nome}<small>${sub}</small></button>`;
  const pb = n => placar(b.questoes.filter(q => (q.bloco || 1) === n));
  const nErr = b.questoes.filter(errou).length;
  let h = faixa(b.materia, b.sessao, b.titulo, placar(b.questoes), 'materia:' + b.materia) + `<main class="wrap" style="${cor(b.materia)}">`;
  h += `<nav class="chips" aria-label="Blocos">` + bl.map(n => { const p = pb(n); return chip(String(n), 'Bloco ' + n, p.resp ? `${p.ac}/${p.resp}` : `${p.tot} q`); }).join('')
     + chip('todas', 'Todas', `${b.questoes.length} q`) + chip('erradas', 'Errei', String(nErr)) + `</nav>`;
  h += `<div id="zona">`;
  if (filtro === 'erradas') {
    const nr = qs.filter(errou).length;
    h += nr ? `<div class="acoes"><button class="btn pri larga" data-acao="refazer">Refazer estas (${nr})</button></div>` : qs.length ? '' : `<p class="nada">Nenhuma questão errada nesta sessão.</p>`;
  } else {
    h += caixaZerar(filtro === 'todas' ? 'esta sessão' : 'este bloco', qs.filter(q => R[q.id] && R[q.id].e != null).length);
  }
  h += `</div>`;
  h += qs.map((q, i) => cartao(q, i)).join('');
  return h + `</main>`;
}

function telaErradas() {
  const qs = fixas || visiveis().flatMap(b => b.questoes).filter(errou);
  const pl = placar(qs);
  let h = faixa('', 'Todas as matérias', 'Só as que errei', pl, 'inicio') + `<main class="wrap">`;
  if (!qs.length) return h + `<p class="nada">Nenhuma questão errada. Bom sinal.</p></main>`;
  const nr = qs.filter(errou).length;
  h += `<div id="zona">${nr ? `<div class="acoes"><button class="btn pri larga" data-acao="refazer">Refazer estas (${nr})</button></div>` : ''}</div>`;
  h += qs.map((q, i) => { const b = BANCOS.find(x => x.questoes.includes(q)); return `<div style="${cor(b.materia)}">${cartao(q, i).replace('<span style="margin-left:auto">', `<span style="margin-left:auto">${esc(b.sessao)}, `)}</div>`; }).join('');
  return h + `</main>`;
}

function desenha(rolarTopo) {
  if (!sess) return;
  const y = window.scrollY;
  const t = tela;
  $app.innerHTML = t.v === 'materia' ? telaMateria(t.d) : t.v === 'sessao' ? telaSessao(t.id, t.f) : t.v === 'erradas' ? telaErradas() : telaInicio();
  window.scrollTo(0, rolarTopo ? 0 : y);
}

/* ================= navegação (o gesto de voltar do iPhone funciona) ================= */
function deHash() {
  const [v, a, b] = decodeURIComponent(location.hash.slice(2)).split('/');
  if (v === 'm' && a) return { v: 'materia', d: a };
  if (v === 's' && a) return { v: 'sessao', id: a, f: b };
  if (v === 'erradas') return { v: 'erradas' };
  return { v: 'inicio' };
}
function ir(alvo) {
  const [v, a, b] = alvo.split(':');
  const h = v === 'materia' ? `#/m/${a}` : v === 'sessao' ? `#/s/${encodeURIComponent(a)}${b ? '/' + b : ''}` : v === 'erradas' ? '#/erradas' : '#/';
  const trocaFiltro = v === 'sessao' && tela.v === 'sessao' && tela.id === a;
  if (trocaFiltro) history.replaceState(null, '', h); else { history.pushState(null, '', h); fundo++; }
  confirmar = false; fixas = null; tela = deHash(); desenha(true);
}
let fundo = 0;          // quantas telas dá para voltar com o "voltar" do navegador
window.addEventListener('popstate', () => { fundo = Math.max(0, fundo - 1); confirmar = false; fixas = null; tela = deHash(); desenha(true); });

/* ================= toques ================= */
document.addEventListener('click', e => {
  const alvo = e.target.closest('[data-ir],[data-acao],.op');
  if (!alvo || alvo.disabled) return;
  if (alvo.dataset.ir) {
    if (alvo.classList.contains('voltar') && fundo > 0) { history.back(); return; }
    return ir(alvo.dataset.ir);
  }
  if (alvo.classList.contains('op')) return responde(alvo.dataset.q, +alvo.dataset.k);
  const a = alvo.dataset.acao;
  if (a === 'sair') { salvaSess(null); location.hash = ''; location.reload(); }
  if (a === 'zerar?') { confirmar = true; desenha(); }
  if (a === 'cancelar') { confirmar = false; desenha(); }
  if (a === 'zerar') zerar();
  if (a === 'refazer') refazer();
});

function achaQ(qid) { for (const b of BANCOS) { const q = b.questoes.find(x => x.id === qid); if (q) return [q, b]; } return []; }
function responde(qid, k) {
  const [q, b] = achaQ(qid); if (!q || (R[qid] && R[qid].e != null)) return;
  const certa = k === q.correta, ant = R[qid] || {};
  registra(qid, { s: b.sessao, b: q.bloco || 1, e: k, c: certa, n: (ant.n || 0) + (certa ? 0 : 1), t: new Date().toISOString() });
  const el = document.getElementById('q-' + qid);
  if (el) { const i = +el.querySelector('.num').textContent - 1; const novo = document.createElement('div'); novo.innerHTML = cartao(q, i); const art = novo.firstElementChild;
    if (tela.v === 'erradas') art.querySelector('.cab span[style]').textContent = `${b.sessao}, Bloco ${q.bloco || 1}`;
    el.replaceWith(art); }
  atualizaFaixa();
}
function atualizaFaixa() {      // só o placar muda; a página não pula
  const y = window.scrollY; const h = document.createElement('div');
  h.innerHTML = tela.v === 'materia' ? telaMateria(tela.d) : tela.v === 'sessao' ? telaSessao(tela.id, tela.f) : tela.v === 'erradas' ? telaErradas() : '';
  const nova = h.querySelector('.faixa'), velha = document.querySelector('.faixa'); if (nova && velha) velha.replaceWith(nova);
  const nc = h.querySelector('.chips'), vc = document.querySelector('.chips'); if (nc && vc) { nc.scrollLeft = vc.scrollLeft; vc.replaceWith(nc); }
  const nz = h.querySelector('#zona'), vz = document.getElementById('zona'); if (nz && vz) vz.replaceWith(nz);
  window.scrollTo(0, y);
}
function limpa(qs) { const t = new Date().toISOString(); qs.forEach(q => { const r = R[q.id]; if (r && r.e != null) registra(q.id, { ...r, e: null, c: null, t }); }); }
function zerar() {
  const b = banco(tela.id); if (!b) return;
  const bl = blocosDe(b), f = tela.f || String(bl[0]);
  limpa(f === 'todas' ? b.questoes : b.questoes.filter(q => String(q.bloco || 1) === f));
  confirmar = false; desenha();
}
function refazer() {
  const qs = tela.v === 'erradas' ? (fixas || visiveis().flatMap(b => b.questoes).filter(errou)) : (fixas || banco(tela.id).questoes.filter(errou));
  fixas = qs; limpa(qs.filter(errou)); desenha(true);
}

/* ================= tela de entrada ================= */
function telaLogin() {
  $app.innerHTML = `<main class="login"><form autocomplete="on">
    <div class="marca">${logo(42)}<div>RUMO Questões<small>Entre com a conta do RUMO</small></div></div>
    <label>E-mail<input id="lgE" type="email" autocomplete="username" required></label>
    <label>Senha<input id="lgS" type="password" autocomplete="current-password" required></label>
    <button class="btn pri larga" type="submit">Entrar</button><div class="msg" id="lgM" role="status"></div></form></main>`;
  const msg = t => { document.getElementById('lgM').textContent = t; };
  $app.querySelector('form').onsubmit = async e => {
    e.preventDefault(); msg('Entrando…');
    try { guarda(await auth('token?grant_type=password', { email: lgE.value.trim(), password: lgS.value })); inicia(); }
    catch (x) { msg(/invalid/i.test(x.message) ? 'E-mail ou senha incorretos.' : x.status ? x.message : 'Sem internet. Conecte-se para entrar pela primeira vez.'); }
  };
}

/* ================= início ================= */
async function inicia() {
  if (!sess) return telaLogin();
  R = ler(kResp(), {}); fila = ler(kFila(), {}); pendente = Object.keys(fila).length > 0;
  tela = deHash();
  calculaLib(ler('rq.plano', null), ler('rq.blocos.' + sess.user.id, null));   // cópia guardada: abre na hora
  try { localStorage.removeItem('rq.bancos'); } catch (e) {}
  desenha(true);
  await carregaBancos(); desenha();      // sem internet, as questões vêm da cópia guardada no aparelho
  await carregaLiberacao(); desenha();
  sincroniza(true);
}
setInterval(() => { if (sess && document.visibilityState === 'visible') sincroniza(); }, 30000);
document.addEventListener('visibilitychange', () => { if (sess && document.visibilityState === 'visible') sincroniza(); });
window.addEventListener('online', () => sess && sincroniza(true));
window.addEventListener('offline', marcaSync);
if (navigator.serviceWorker) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

inicia();
})();
