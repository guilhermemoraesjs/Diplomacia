/* ==========================================================================
   programa.js — "Programa do CACD": estrutura curricular OFICIAL (Edital nº 1/2026, Anexo III) com progresso.

   • Conteúdo: data/programa/cacd-2026.json (somente leitura; gerado da transcrição literal do edital por
     scripts/gerar-programa.js). Nós OFICIAIS têm numeração do edital (n/nl) e texto literal (t); os nós com d:true são
     DESDOBRAMENTOS pedagógicos (trechos literais de um item, só para estudar assunto por assunto — não são texto oficial).
   • Progresso: chave 'programa_progresso' = lista [{ id, st, atualizadoEm }] (st: 0 não iniciado · 1 estudando ·
     2 estudado · 3 revisado). O registro { id:'_idioma', v:'esp'|'fra' } guarda a opção de idioma adicional.
     Lista de objetos com "id" = mesclada por id entre aparelhos (sync.js) e entra em backup/nuvem como as demais chaves.
   • Matérias/edital livres (js/materias.js, 'diplo_materias') continuam existindo e NÃO são alteradas por este módulo.
   Convenções: funções públicas (onclick) começam com "programa"; internas com "pg".
   ========================================================================== */
const PROGRAMA_KEY = 'programa_progresso', PROGRAMA_URL = 'data/programa/cacd-2026.json';
const PG_ST = [
  { k: 0, nome: 'Não iniciado', cls: 'st0' }, { k: 1, nome: 'Estudando', cls: 'st1' },
  { k: 2, nome: 'Estudado', cls: 'st2' }, { k: 3, nome: 'Revisado', cls: 'st3' }
];
let pgDados = null, pgProm = null, pgErro = null; const pgIdx = new Map();
let pgProg = pgNormProg(load(PROGRAMA_KEY, []));
const pgUI = { aula: null, disc: null, fase: 0, status: 'todos', busca: '', abertos: new Set(), flash: null };
let pgUltimoFoco = null;

/* ---------- persistência ---------- */
function pgNormProg(l) {
  if (!Array.isArray(l)) return [];
  const vistos = new Set(); return l.filter(x => x && typeof x.id === 'string' && !vistos.has(x.id) && vistos.add(x.id) && (x.id === '_idioma' ? ['esp', 'fra'].includes(x.v) : [0, 1, 2, 3].includes(x.st)));
}
const pgItem = id => pgProg.find(x => x.id === id);
const pgStatus = id => { const x = pgItem(id); return x ? x.st : 0; };
const pgIdioma = () => { const x = pgItem('_idioma'); return x ? x.v : null; };
function pgSalvar() { save(PROGRAMA_KEY, pgProg); }
function pgDefinir(ids, st) {
  const t = Date.now();
  ids.forEach(id => { const x = pgItem(id); if (x) { x.st = st; x.atualizadoEm = t; } else if (st) pgProg.push({ id, st, atualizadoEm: t }); });
  pgProg = pgProg.filter(x => x.id === '_idioma' || x.st > 0 || (+x.atualizadoEm > Date.now() - 30 * 864e5));   // zerados ficam 30 dias (propagam o "desfazer" entre aparelhos)
  pgSalvar();
}
function programaRecarregar() { pgProg = pgNormProg(load(PROGRAMA_KEY, [])); if (document.getElementById('programaRoot')) renderPrograma(); }

/* ---------- dados ---------- */
function pgCarregar() {
  if (pgDados) return Promise.resolve(pgDados);
  if (!pgProm) pgProm = fetch(PROGRAMA_URL).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(d => { pgIndexar(d); pgDados = d; pgErro = null; return d; })
    .catch(e => { pgErro = e; pgProm = null; throw e; });
  return pgProm;
}
function pgIndexar(d) {
  pgIdx.clear();
  d.disciplinas.forEach(disc => disc.segmentos.forEach(seg => {
    const visita = (nos, pai, nivel) => nos.forEach(n => { n._d = disc; n._pai = pai; n._nivel = nivel; n._fases = seg.fases; pgIdx.set(n.id, n); if (n.k) visita(n.k, n, nivel + 1); });
    visita(seg.eixos, null, 1);
    const folhas = n => (n._folhas = n.k ? n.k.flatMap(folhas) : [n]); seg.eixos.forEach(folhas);
  }));
}
const pgNorm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const pgTitulo = n => String(n.t).replace(/\.$/, '');
const pgNomeNivel = n => (pgDados.niveis[Math.min(n._nivel, 4) - 1] || 'Tópico específico');
const pgFaseTxt = f => f.length === 2 ? '1ª e 2ª fases' : f[0] + 'ª fase';
const pgFolhasDisc = (disc, fase) => disc.segmentos.flatMap(s => s.eixos.flatMap(e => e._folhas)).filter(n => !fase || n._fases.includes(fase));
function pgContar(folhas) {
  const c = [0, 0, 0, 0]; folhas.forEach(n => c[pgStatus(n.id)]++);
  const t = folhas.length; return { t, c, pct: t ? Math.round(100 * (c[2] + c[3]) / t) : 0 };
}
function pgBarra(r, fino) {
  if (!r.t) return `<div class="pg-bar${fino ? ' fino' : ''}" aria-hidden="true"></div>`;
  const w = i => (100 * r.c[i] / r.t).toFixed(2);
  return `<div class="pg-bar${fino ? ' fino' : ''}" aria-hidden="true"><i class="st3" style="width:${w(3)}%"></i><i class="st2" style="width:${w(2)}%"></i><i class="st1" style="width:${w(1)}%"></i></div>`;
}
const pgOpcoes = () => pgDados.disciplinas.filter(d => !d.adicional || d.id === pgIdioma());   // disciplinas que entram no progresso geral

/* ---------- visibilidade (filtros) ---------- */
function pgCasaBusca(n, b) { for (let x = n; x; x = x._pai) if (pgNorm(x.t).includes(b) || (x.n && b === x.n) || (x.n && /^[\d.]+$/.test(b) && x.n.startsWith(b))) return true; return false; }
function pgFolhaVisivel(n) {
  if (pgUI.fase && !n._fases.includes(pgUI.fase)) return false;
  const s = pgStatus(n.id); if (pgUI.status === 'pendente' && s !== 0) return false; if (['1', '2', '3'].includes(pgUI.status) && s !== +pgUI.status) return false;
  return !pgUI.busca || pgCasaBusca(n, pgNorm(pgUI.busca));
}
const pgVisivel = n => n._folhas.some(pgFolhaVisivel);
const pgFiltrando = () => pgUI.status !== 'todos' || !!pgUI.busca.trim();

/* ---------- renderização ---------- */
function renderPrograma() {
  const el = document.getElementById('programaRoot'); if (!el) return;
  if (!pgDados) {
    el.innerHTML = pgErro ? `<div class="card"><h4>Não foi possível carregar o programa</h4><p class="muted">O arquivo do edital não pôde ser lido (${escHtml(pgErro.message)}). Verifique a conexão; depois de aberto uma vez, ele fica disponível offline.</p><button class="btn secondary small" onclick="programaTentarNovamente()">Tentar de novo</button></div>`
      : '<div class="loading" role="status">Carregando o programa oficial…</div>';
    if (!pgErro) pgCarregar().then(renderPrograma).catch(renderPrograma); return;
  }
  el.innerHTML = pgUI.aula && typeof aulasHtml === 'function' ? aulasHtml() : pgUI.disc ? pgHtmlDisciplina(pgDados.disciplinas.find(d => d.id === pgUI.disc)) : pgHtmlInicio();
  if (pgUI.flash) { const a = document.getElementById('pg_' + pgUI.flash); pgUI.flash = null; if (a) { a.scrollIntoView({ block: 'center' }); a.classList.add('pg-flash'); } }
}
function programaTentarNovamente() { pgErro = null; renderPrograma(); }

function pgFonteHtml() {
  const f = pgDados.fonte;
  return `<details class="pg-fonte"><summary>Fonte e versão do edital</summary><div class="pg-fonte-corpo">
    <p><b>${escHtml(f.documento)}</b><br>${escHtml(f.anexo)} · ${escHtml(f.orgao)}</p>
    <p>Texto dos itens: <b>transcrição literal</b> do Anexo III do edital original (arquivo de ${f.pdfPaginas} páginas, obtido em ${escHtml(f.pdfObtidoEm.split('-').reverse().join('/'))}). A numeração e a redação dos itens oficiais não foram alteradas.</p>
    <p><span class="pg-tag of">Oficial</span> item numerado do edital &nbsp; <span class="pg-tag de">Desdobramento</span> organização pedagógica: trecho do item oficial separado só para você estudar assunto por assunto (não é texto do edital).</p>
    ${(f.retificacoes || []).map(r => `<p class="pg-retif"><b>Retificação conferida:</b> ${escHtml(r.documento)} (conferido em ${escHtml(r.conferidoEm.split('-').reverse().join('/'))}) — ${escHtml(r.alteracoes.join('; '))}. <b>${r.afetaAnexoIII ? 'Altera' : 'Não altera'} o Anexo III</b>: ${escHtml(r.declaracao)}. <a href="${escHtml(r.url)}" target="_blank" rel="noopener noreferrer">abrir</a></p>`).join('')}
    <p class="muted">${escHtml(f.observacao)}</p>
    <p class="muted">SHA-256 do PDF: <code>${escHtml(f.pdfSha256.slice(0, 16))}…</code> · <a href="${escHtml(f.url)}" target="_blank" rel="noopener noreferrer">abrir o edital</a></p></div></details>`;
}

function pgHtmlInicio() {
  const busca = pgUI.busca.trim(), fase = pgUI.fase, discs = pgDados.disciplinas.filter(d => !fase || d.fases.includes(fase));
  const geral = pgContar(pgOpcoes().flatMap(d => pgFolhasDisc(d, fase)));
  const chipF = (v, t) => `<button class="chip${fase === v ? ' on' : ''}" aria-pressed="${fase === v}" onclick="programaFiltroFase(${v})">${t}</button>`;
  const resumo = `<section class="card pg-resumo" aria-label="Progresso geral">
    <div class="pg-resumo-topo"><div><div class="pg-pct" id="pgPctGeral">${geral.pct}<small>%</small></div><div class="pg-sub">${fase ? 'da ' + fase + 'ª fase' : 'do programa'} estudado ou revisado</div></div>
    <div class="pg-resumo-det"><div class="pg-leg">${PG_ST.slice().reverse().map(s => `<span class="pg-leg-i"><i class="pg-dot ${s.cls}"></i><b>${geral.c[s.k]}</b> ${s.nome.toLowerCase()}${s.k === 0 ? 's' : ''}</span>`).join('')}</div>
    <div class="pg-sub">${geral.t} unidades de estudo nas disciplinas consideradas${pgIdioma() ? '' : ' (escolha seu idioma adicional para incluí-lo)'}</div></div></div>${pgBarra(geral)}</section>`;
  const filtros = `<div class="pg-filtros"><div class="pg-chips" role="group" aria-label="Filtrar por fase">${chipF(0, 'Qualquer fase')}${chipF(1, '1ª fase')}${chipF(2, '2ª fase')}</div>
    <div class="pg-busca"><input type="search" id="pgBusca" value="${escHtml(pgUI.busca)}" placeholder="Buscar assunto ou número" aria-label="Buscar no programa" oninput="programaBuscar(this.value)" autocomplete="off"></div></div>`;
  let corpo;
  if (busca) corpo = pgHtmlResultados(busca);
  else if (!discs.length) corpo = '<div class="empty">Nenhuma disciplina nesta fase.</div>';
  else {
    const normais = discs.filter(d => !d.adicional), adic = discs.filter(d => d.adicional);
    corpo = `<div class="pg-grade">${normais.map(pgCartao).join('')}${adic.length ? pgCartaoIdioma(adic) : ''}</div>`;
    if (fase === 2) corpo += '<p class="pg-nota">História Mundial não consta na 2ª fase (edital, item 1.3 e Anexo III).</p>';
    if (fase === 1) corpo += '<p class="pg-nota">Língua Espanhola e Língua Francesa são avaliadas somente na 2ª fase.</p>';
  }
  return `<div class="page-head"><div><h2>Programa oficial do CACD</h2><p>Conteúdo programático do ${escHtml(pgDados.fonte.documento.split(' — ')[0])}, Anexo III, na ordem e com a numeração do edital. Entre em uma disciplina e marque o que você já estudou.</p></div></div>
    ${pgFonteHtml()}${resumo}${filtros}${corpo}`;
}
function pgCartao(d) {
  const folhas = pgFolhasDisc(d, pgUI.fase), r = pgContar(folhas), eixos = d.segmentos.reduce((a, s) => a + s.eixos.length, 0);
  const sub = d.id === 'li' ? '1ª fase: leitura e gramática · 2ª fase: redação e versão' : d.fases.length === 1 ? 'Somente na ' + pgFaseTxt(d.fases) : '1ª e 2ª fases';
  return `<article class="pg-disc" style="--dc:${d.cor}"><button class="pg-disc-main" onclick="programaAbrir('${d.id}')" aria-label="Abrir ${escHtml(d.nome)}: ${r.pct}% concluído">
    <span class="pg-disc-nome"><i class="pg-cdot"></i>${escHtml(d.nome)}</span><span class="pg-disc-fases">${escHtml(sub)}</span>${pgBarra(r)}
    <span class="pg-disc-num"><b>${r.pct}%</b> <span>${r.c[2] + r.c[3]} de ${r.t} itens</span></span><span class="pg-disc-eixos">${eixos} eixos temáticos</span></button>
    ${r.c[0] ? `<button class="pg-disc-pend" onclick="programaAbrir('${d.id}','pendente')">${r.c[0]} ainda não estudados →</button>` : '<span class="pg-disc-pend ok">Tudo estudado ✓</span>'}</article>`;
}
function pgCartaoIdioma(adic) {
  const op = pgIdioma();
  return `<article class="pg-disc pg-idioma" style="--dc:#E6B34F"><div class="pg-disc-main static"><span class="pg-disc-nome"><i class="pg-cdot"></i>Língua Espanhola ou Francesa</span>
    <span class="pg-disc-fases">Somente na 2ª fase — conforme a sua opção de idioma</span>
    <div class="pg-idioma-lista" role="radiogroup" aria-label="Idioma adicional">${adic.map(d => { const r = pgContar(pgFolhasDisc(d, pgUI.fase)), sel = op === d.id;
      return `<div class="pg-idioma-op${sel ? ' sel' : ''}"><button class="pg-radio" role="radio" aria-checked="${sel}" onclick="programaIdioma('${d.id}')"><i></i><span>${d.id === 'fra' ? 'Francês' : 'Espanhol'}${sel ? ' · minha opção' : ''}</span></button>
        <button class="pg-idioma-abrir" onclick="programaAbrir('${d.id}')" aria-label="Abrir ${escHtml(d.nome)}"><b>${r.pct}%</b> ${r.c[2] + r.c[3]}/${r.t} →</button></div>`; }).join('')}</div></div></article>`;
}
function pgHtmlResultados(busca) {
  const b = pgNorm(busca), achados = []; pgIdx.forEach(n => { if ((!pgUI.fase || n._fases.includes(pgUI.fase)) && (pgNorm(n.t).includes(b) || (n.n && /^[\d.]+$/.test(b) && n.n.startsWith(b)))) achados.push(n); });
  if (!achados.length) return `<div class="empty">Nada encontrado para “${escHtml(busca)}”.</div>`;
  return `<div class="pg-result" aria-live="polite"><div class="pg-sub">${achados.length} resultado${achados.length > 1 ? 's' : ''}${achados.length > 60 ? ' (mostrando 60)' : ''}</div>${achados.slice(0, 60).map(n => `
    <button class="pg-res" onclick="programaIrPara('${n.id}')"><span class="pg-res-cam">${escHtml(n._d.nome)}${n.n ? ' · ' + escHtml(n.nl || n.n) : ' · desdobramento'}</span><span class="pg-res-t">${escHtml(pgTitulo(n))}</span></button>`).join('')}</div>`;
}

function pgHtmlDisciplina(d) {
  const folhas = pgFolhasDisc(d, pgUI.fase), r = pgContar(folhas), seg = d.segmentos.filter(s => !pgUI.fase || s.fases.includes(pgUI.fase));
  const chipS = (v, t) => `<button class="chip${pgUI.status === v ? ' on' : ''}" aria-pressed="${pgUI.status === v}" onclick="programaFiltroStatus('${v}')">${t}</button>`;
  const chipF = (v, t) => `<button class="chip${pgUI.fase === v ? ' on' : ''}" aria-pressed="${pgUI.fase === v}" onclick="programaFiltroFase(${v})">${t}</button>`;
  const corpo = seg.map(s => {
    const vis = s.eixos.filter(pgVisivel); if (!vis.length) return '';
    return (s.rotulo ? `<h4 class="pg-seg">${s.fases[0]}ª fase <span class="pg-sub">— itens próprios desta fase no edital</span></h4>` : '') + `<div class="pg-arvore" role="tree">${vis.map(n => pgLinha(n)).join('')}</div>`;
  }).join('');
  const vazio = !corpo.trim() ? `<div class="empty">${pgUI.fase && !d.fases.includes(pgUI.fase) ? escHtml(d.nome) + ' não consta na ' + pgUI.fase + 'ª fase.' : pgFiltrando() ? 'Nenhum item corresponde aos filtros.' : 'Sem itens.'}</div>` : '';
  return `<div class="pg-voltar"><button class="btn ghost small" onclick="programaVoltar()">${icon('chevron-left', 14)} Programa</button><span class="pg-sub">Programa › ${escHtml(d.nome)}</span></div>
    <header class="pg-disc-topo" style="--dc:${d.cor}"><div><h2><i class="pg-cdot"></i>${escHtml(d.nome)}</h2><p class="pg-sub">${escHtml(d.cabecalho)} · ${d.segmentos.reduce((a, s) => a + s.eixos.length, 0)} eixos · ${d.id === 'li' ? '' : ''}Anexo III</p></div>
      <div class="pg-disc-prog"><div class="pg-pct sm">${r.pct}<small>%</small></div>${pgBarra(r)}<div class="pg-leg sm">${PG_ST.slice().reverse().map(s => `<span class="pg-leg-i"><i class="pg-dot ${s.cls}"></i>${r.c[s.k]}</span>`).join('')}<span class="pg-sub">de ${r.t} itens</span></div></div></header>
    ${typeof aulasBanner === 'function' ? aulasBanner(d.id) : ''}
    <div class="pg-filtros"><div class="pg-chips" role="group" aria-label="Filtrar por situação">${chipS('todos', 'Tudo')}${chipS('pendente', 'Ainda não estudados')}${chipS('1', 'Estudando')}${chipS('2', 'Estudados')}${chipS('3', 'Revisados')}</div>
      <div class="pg-chips" role="group" aria-label="Filtrar por fase">${chipF(0, 'Qualquer fase')}${chipF(1, '1ª fase')}${chipF(2, '2ª fase')}</div></div>
    <div class="pg-filtros"><div class="pg-busca"><input type="search" id="pgBusca" value="${escHtml(pgUI.busca)}" placeholder="Buscar nesta disciplina" aria-label="Buscar nesta disciplina" oninput="programaBuscar(this.value)" autocomplete="off"></div>
      <div class="pg-acoes"><button class="btn ghost small" onclick="programaExpandirTudo()">Expandir tudo</button><button class="btn ghost small" onclick="programaRecolherTudo()">Recolher tudo</button></div></div>
    ${corpo}${vazio}`;
}

function pgLinha(n) {
  const filhos = n.k ? n.k.filter(pgVisivel) : [], temFilhos = !!n.k, aberto = temFilhos && (pgFiltrando() || pgUI.abertos.has(n.id));
  const folha = !temFilhos, st = pgStatus(n.id), ehD = !!n.d, r = temFilhos ? pgContar(n._folhas.filter(f => !pgUI.fase || f._fases.includes(pgUI.fase))) : null;
  const num = ehD ? '<span class="pg-num d" title="Desdobramento pedagógico">↳</span>' : `<span class="pg-num">${escHtml(n.nl || n.n)}</span>`;
  const ctl = folha ? `<button class="pg-st ${PG_ST[st].cls}" onclick="programaMenu(event,'${n.id}')" aria-haspopup="menu" aria-label="Situação: ${PG_ST[st].nome}. Alterar"><i class="pg-dot ${PG_ST[st].cls}"></i><span>${PG_ST[st].nome}</span></button>`
    : `<button class="pg-agr" onclick="programaMenu(event,'${n.id}')" aria-haspopup="menu" aria-label="${r.c[2] + r.c[3]} de ${r.t} itens estudados. Marcar todos"><span class="pg-agr-n">${r.c[2] + r.c[3]}/${r.t}</span>${pgBarra(r, true)}</button>`;
  return `<div class="pg-no n${Math.min(n._nivel, 4)}${ehD ? ' d' : ''}" id="pg_${n.id}" role="treeitem"${temFilhos ? ` aria-expanded="${aberto}"` : ''}>
    <div class="pg-linha">${temFilhos ? `<button class="pg-tog${aberto ? ' open' : ''}" onclick="programaAlternar('${n.id}')" aria-label="${aberto ? 'Recolher' : 'Expandir'} ${escHtml(n.nl || n.n || pgTitulo(n))}">${icon('chevron-right', 16)}</button>` : '<span class="pg-tog vazio"></span>'}
      <button class="pg-txt" onclick="programaDetalhe('${n.id}')">${num}<span class="pg-titulo">${escHtml(pgTitulo(n))}</span></button>${typeof aulasChip === 'function' ? aulasChip(n.id) : ''}${ctl}</div>
    ${aberto && filhos.length ? `<div class="pg-filhos" role="group">${filhos.map(pgLinha).join('')}</div>` : ''}</div>`;
}

/* ---------- ações ---------- */
function programaAbrir(id, status) { pgUI.aula = null; pgUI.disc = id; pgUI.status = status || 'todos'; pgUI.busca = ''; pgUI.abertos = new Set(); renderPrograma(); window.scrollTo({ top: 0 }); }
function programaVoltar() { pgUI.aula = null; pgUI.disc = null; pgUI.status = 'todos'; pgUI.busca = ''; renderPrograma(); window.scrollTo({ top: 0 }); }
function programaFiltroFase(v) { pgUI.fase = v; renderPrograma(); }
function programaFiltroStatus(v) { pgUI.status = v; renderPrograma(); }
function programaBuscar(v) { pgUI.busca = v; const pos = v.length; renderPrograma(); const i = document.getElementById('pgBusca'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } }
function programaAlternar(id) { pgUI.abertos.has(id) ? pgUI.abertos.delete(id) : pgUI.abertos.add(id); renderPrograma(); const b = document.querySelector(`#pg_${CSS.escape(id)} > .pg-linha .pg-tog`); if (b) b.focus(); }
function programaExpandirTudo() { const d = pgDados.disciplinas.find(x => x.id === pgUI.disc); d.segmentos.forEach(s => { const v = ns => ns.forEach(n => { if (n.k) { pgUI.abertos.add(n.id); v(n.k); } }); v(s.eixos); }); renderPrograma(); }
function programaRecolherTudo() { pgUI.abertos = new Set(); renderPrograma(); }
function programaIdioma(id) { const x = pgItem('_idioma'), t = Date.now(); if (x) { x.v = id; x.atualizadoEm = t; } else pgProg.push({ id: '_idioma', v: id, atualizadoEm: t }); pgSalvar(); renderPrograma(); }
function programaIrPara(id) { const n = pgIdx.get(id); if (!n) return; pgUI.aula = null; pgUI.disc = n._d.id; pgUI.busca = ''; pgUI.status = 'todos'; pgUI.abertos = new Set(); for (let p = n._pai; p; p = p._pai) pgUI.abertos.add(p.id); pgUI.flash = id; renderPrograma(); }
function programaDefinir(id, st) {
  const n = pgIdx.get(id); if (!n) return; const dlg = document.getElementById('pgDlg'), reabrir = !!(dlg && dlg.classList.contains('show'));
  pgDefinir(n._folhas.map(f => f.id), st);
  const m = document.getElementById('pgMenu'); if (m) m.classList.remove('show');
  renderPrograma(); if (reabrir) programaDetalhe(id, true); else pgUltimoFoco = null;
}

/* menu de situação (popover no desktop, folha inferior no celular) */
function pgGarantirCamada(id, cls) {
  let el = document.getElementById(id); if (el) return el;
  el = document.createElement('div'); el.id = id; el.className = cls; document.body.appendChild(el);
  el.addEventListener('click', e => { if (e.target === el) pgFechar(); }); return el;
}
function pgFechar() { ['pgMenu', 'pgDlg'].forEach(i => { const e = document.getElementById(i); if (e) e.classList.remove('show'); }); if (pgUltimoFoco && document.contains(pgUltimoFoco)) { try { pgUltimoFoco.focus(); } catch (e) {} } pgUltimoFoco = null; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const a = document.getElementById('pgMenu'), b = document.getElementById('pgDlg'); if ((a && a.classList.contains('show')) || (b && b.classList.contains('show'))) { e.preventDefault(); pgFechar(); } } });
function programaMenu(ev, id) {
  ev.stopPropagation(); const n = pgIdx.get(id); if (!n) return; pgUltimoFoco = ev.currentTarget; const folha = !n.k;
  const el = pgGarantirCamada('pgMenu', 'pg-camada'), atual = folha ? pgStatus(id) : -1;
  el.innerHTML = `<div class="pg-pop" role="menu" aria-label="Situação do item"><div class="pg-pop-grip"></div><div class="pg-pop-tit">${folha ? 'Situação do item' : 'Marcar todos os ' + n._folhas.length + ' itens'}<span>${escHtml(n.n ? (n.nl || n.n) + ' ' : '')}${escHtml(pgTitulo(n)).slice(0, 70)}</span></div>
    ${PG_ST.map(s => `<button role="menuitemradio" aria-checked="${atual === s.k}" class="${atual === s.k ? 'sel' : ''}" onclick="programaDefinir('${id}',${s.k})"><i class="pg-dot ${s.cls}"></i>${s.nome}${atual === s.k ? '<em>atual</em>' : ''}</button>`).join('')}</div>`;
  el.classList.add('show');
  const pop = el.firstElementChild, a = ev.currentTarget.getBoundingClientRect();
  if (window.innerWidth >= 700) { pop.style.left = Math.max(8, Math.min(window.innerWidth - 268, a.right - 260)) + 'px'; const baixo = a.bottom + 6 + 250 < window.innerHeight; pop.style.top = (baixo ? a.bottom + 6 : Math.max(8, a.top - 6 - 236)) + 'px'; pop.style.bottom = 'auto'; } else { pop.style.left = pop.style.top = pop.style.bottom = ''; }
  const alvo = pop.querySelector('button.sel') || pop.querySelector('button'); if (alvo) alvo.focus();
}

/* detalhe de um item */
function programaDetalhe(id, manter) {
  const n = pgIdx.get(id); if (!n) return; if (!manter) pgUltimoFoco = document.activeElement;
  const el = pgGarantirCamada('pgDlg', 'pg-camada dlg'), folha = !n.k, st = pgStatus(id), r = pgContar(n._folhas), ehD = !!n.d, pai = n._pai;
  const cam = []; for (let x = n; x; x = x._pai) cam.unshift(x);
  const ref = ehD ? `Trecho do item ${escHtml(pai.nl || pai.n)} do edital` : `Item ${escHtml(n.nl || n.n)} do Anexo III`;
  const incid = n._d.segmentos.length > 1 ? [1, 2].map(f => [f, n._fases.includes(f)]) : [1, 2].map(f => [f, n._d.fases.includes(f)]);
  const tPai = ehD ? escHtml(pai.t).replace(escHtml(n.t), `<mark>${escHtml(n.t)}</mark>`) : '';
  el.innerHTML = `<div class="pg-dlg" role="dialog" aria-modal="true" aria-labelledby="pgDlgT"><div class="pg-pop-grip"></div>
    <div class="pg-dlg-topo"><div class="pg-cam">${escHtml(n._d.nome)}${cam.filter(x => !x.d).map(x => ' › ' + escHtml(x.nl || x.n)).join('')}${ehD ? ' › desdobramento' : ''}</div><button class="icon-btn" onclick="pgFechar()" aria-label="Fechar">${icon('x', 18)}</button></div>
    <div class="pg-dlg-tags"><span class="pg-tag ${ehD ? 'de' : 'of'}">${ehD ? 'Desdobramento pedagógico' : 'Item oficial do edital'}</span><span class="pg-tag nv">${escHtml(pgNomeNivel(n))}</span></div>
    <h3 id="pgDlgT">${escHtml(pgTitulo(n))}</h3>
    ${ehD ? `<p class="pg-aviso">Organização pedagógica: este trecho foi separado do item oficial acima apenas para estudo; <b>não é texto do edital</b>.</p><div class="pg-citacao"><div class="pg-citacao-rot">Texto oficial (${ref})</div><p>${tPai}</p></div>` : `<div class="pg-citacao"><div class="pg-citacao-rot">Texto do edital · ${ref}</div><p>${escHtml(n.t)}</p></div>`}
    <div class="pg-incid" aria-label="Incidência por fase">${incid.map(([f, v]) => `<span class="pg-fase ${v ? 'sim' : 'nao'}"><b>${f}ª fase</b> ${v ? 'cobrado' : 'não consta'}</span>`).join('')}</div>
    <div class="pg-sub">Incidência conforme o cabeçalho da disciplina no edital${n._d.segmentos.length > 1 ? ' (Língua Inglesa: itens próprios para cada fase)' : ''}; o edital não distingue fase por assunto.</div>
    <div class="pg-dlg-st"><div class="pg-dlg-st-t">${folha ? 'Situação' : 'Marcar todos os ' + r.t + ' itens deste ' + (ehD ? 'trecho' : pgNomeNivel(n).toLowerCase()) + ' como'}</div>
      <div class="pg-seg-st" role="group">${PG_ST.map(s => `<button class="${folha && st === s.k ? 'sel ' : ''}${s.cls}" aria-pressed="${folha && st === s.k}" onclick="programaDefinir('${id}',${s.k})"><i class="pg-dot ${s.cls}"></i>${s.nome}</button>`).join('')}</div>
      ${folha ? '' : `<div class="pg-sub" style="margin-top:8px">Progresso atual: <b>${r.pct}%</b> (${r.c[2] + r.c[3]} de ${r.t}) · ${r.c[0]} não iniciados</div>`}</div>
    ${n.k ? `<div class="pg-dlg-filhos"><div class="pg-dlg-st-t">Dentro deste item (${n.k.length})</div>${n.k.map(f => `<button onclick="pgFechar(); programaIrPara('${f.id}')"><span class="pg-num${f.d ? ' d' : ''}">${f.d ? '↳' : escHtml(f.nl || f.n)}</span><span>${escHtml(pgTitulo(f)).slice(0, 110)}</span>${f.k ? `<span class="pg-sub">${pgContar(f._folhas).c[2] + pgContar(f._folhas).c[3]}/${f._folhas.length}</span>` : `<i class="pg-dot ${PG_ST[pgStatus(f.id)].cls}" title="${PG_ST[pgStatus(f.id)].nome}"></i>`}</button>`).join('')}</div>` : ''}
    ${typeof aulasDetalheBloco === 'function' ? aulasDetalheBloco(id) : ''}
    <div class="pg-dlg-rodape"><button class="btn secondary small" onclick="pgFechar(); programaIrPara('${id}')">Mostrar na árvore</button></div></div>`;
  el.classList.add('show'); const b = el.querySelector('.icon-btn'); if (b && !manter) b.focus();
}
