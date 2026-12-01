/* ==========================================================================
   aulas.js — leitor das AULAS vinculadas ao Programa do CACD (js/programa.js).

   • Conteúdo (somente leitura): data/programa/aulas/index.json → <unidade>/unidade.json → <unidade>/aNN.json.
     Cada unidade se vincula a um item OFICIAL do edital (campo vinculo.itemOficial) sem alterar data/programa/cacd-2026.json.
   • Progresso: NÃO há chave nova. Cada aula concluída é um registro { id:'aula:<unidade>:<aula>', st:2, atualizadoEm } na MESMA
     lista 'programa_progresso' do Programa (sincronizada, em backup e mesclada por id). O progresso dos itens do edital não é tocado:
     a unidade cobre só uma parte do item 1.1, então a situação do item oficial continua sendo decidida por você.
   • Estado só da tela (não salvo): nível de exercícios aberto e respostas dadas nesta sessão. A última aula aberta fica em
     localStorage ('chancelaria_aula_ultima', local ao aparelho).
   Convenções: funções públicas (onclick) começam com "aulas"; internas com "au".
   ========================================================================== */
const AULAS_BASE = 'data/programa/aulas/', AULAS_ULTIMA = 'chancelaria_aula_ultima';
const auCache = { indice: null, unidades: {}, aulas: {} }, auPend = {};
let auResp = {}, auNivel = 'basico';

/* ---------- carga ---------- */
function auBuscar(chave, url) {
  if (auPend[chave]) return auPend[chave];
  auPend[chave] = fetch(AULAS_BASE + url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(e => { delete auPend[chave]; throw e; });
  return auPend[chave];
}
function aulasCarregarIndice() { return auCache.indice ? Promise.resolve(auCache.indice) : auBuscar('indice', 'index.json').then(d => (auCache.indice = d)); }
function auUnidade(id) { return auCache.unidades[id] || null; }
function auCarregarUnidade(id) {
  if (auCache.unidades[id]) return Promise.resolve(auCache.unidades[id]);
  return aulasCarregarIndice().then(ix => { const u = ix.unidades.find(x => x.id === id); if (!u) throw new Error('unidade desconhecida'); return auBuscar('u:' + id, u.arquivo); }).then(d => (auCache.unidades[id] = d));
}
function auCarregarAula(uid, aid) {
  const k = uid + '/' + aid; if (auCache.aulas[k]) return Promise.resolve(auCache.aulas[k]);
  return auCarregarUnidade(uid).then(u => { const a = u.aulas.find(x => x.id === aid); if (!a) throw new Error('aula desconhecida'); return auBuscar('a:' + k, uid + '/' + a.arquivo); }).then(d => (auCache.aulas[k] = d));
}
const auUnidadesDe = disc => ((auCache.indice && auCache.indice.unidades) || []).filter(u => u.disciplina === disc);
const auUnidadesDoItem = id => ((auCache.indice && auCache.indice.unidades) || []).filter(u => u.itemOficial === id || u.desdobramento === id);

/* ---------- progresso (reaproveita a lista do Programa) ---------- */
const auChave = (u, a) => 'aula:' + u + ':' + a;
const auConcluida = (u, a) => pgStatus(auChave(u, a)) === 2;
function auContarConcluidas(u) { return u.aulas.filter(a => auConcluida(u.id, a.id)).length; }
function aulasAlternarConclusao(u, a) { pgDefinir([auChave(u, a)], auConcluida(u, a) ? 0 : 2); renderPrograma(); }
function auLembrar(u, a) { try { localStorage.setItem(AULAS_ULTIMA, JSON.stringify({ u, a })); } catch (e) {} }
function auUltima(uid) { try { const x = JSON.parse(localStorage.getItem(AULAS_ULTIMA)); return x && x.u === uid ? x.a : null; } catch (e) { return null; } }

/* ---------- formatação segura ---------- */
function auFmt(s) {
  return escHtml(s).replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
}
function auPalavra(item) {
  const [pal, sil] = String(item).split('|'), ps = (sil || '').split('-').map(x => /[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(x) ? `<b>${escHtml(x.toLowerCase())}</b>` : escHtml(x)).join('<i>·</i>');
  return `<span class="au-pal"><span class="au-pal-w">${escHtml(pal)}</span>${sil ? `<span class="au-pal-s">${ps}</span>` : ''}</span>`;
}
function auChips(lista) {
  const v = lista.slice(0, 12).map(auPalavra).join(''), r = lista.slice(12);
  return `<div class="au-pals">${v}</div>` + (r.length ? `<details class="au-mais"><summary>Mais ${r.length} exemplos</summary><div class="au-pals">${r.map(auPalavra).join('')}</div></details>` : '');
}

/* ---------- blocos ---------- */
const AU_CAIXAS = { atencao: ['Atenção', 'au-atencao'], alerta: ['Cuidado', 'au-alerta'], pegadinha: ['Pegadinha', 'au-pegadinha'], aviso: ['Como usar', 'au-aviso'], fonte: ['Fonte', 'au-fonte'], divergencia: ['Divergência entre fontes', 'au-diverg'] };
function auBloco(b) {
  switch (b.t) {
    case 'p': return `<p>${auFmt(b.x)}</p>`;
    case 'h': return `<h4 class="au-h">${auFmt(b.x)}</h4>`;
    case 'lista': return `<${b.ord ? 'ol' : 'ul'} class="au-lista">${b.itens.map(i => `<li>${auFmt(i)}</li>`).join('')}</${b.ord ? 'ol' : 'ul'}>`;
    case 'def': return `<div class="au-def"><span class="au-def-t">${auFmt(b.termo)}</span><p>${auFmt(b.x)}</p></div>`;
    case 'tabela': return `<div class="au-tab-wrap" role="region" tabindex="0" aria-label="Tabela"><table class="au-tab"><thead><tr>${b.cab.map(c => `<th>${auFmt(c)}</th>`).join('')}</tr></thead><tbody>${b.linhas.map(l => `<tr>${l.map(c => `<td>${auFmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${b.leg ? `<p class="au-leg">${auFmt(b.leg)}</p>` : ''}`;
    case 'palavras': return `<div class="au-bloco-pal"><div class="au-rotulo">${auFmt(b.rotulo || 'Exemplos')}</div>${auChips(b.itens)}</div>`;
    case 'regra': return `<section class="au-regra"><h4>${auFmt(b.titulo)}</h4><p class="au-cond">${auFmt(b.cond)}</p>${(b.ex || []).length ? `<div class="au-sub ok">${b.nao && b.nao.length ? 'Levam acento' : 'Exemplos'} (${b.ex.length})</div>${auChips(b.ex)}` : ''}${(b.nao || []).length ? `<div class="au-sub no">Não levam acento (${b.nao.length})</div>${auChips(b.nao)}` : ''}${b.obs ? `<p class="au-obs">${auFmt(b.obs)}</p>` : ''}</section>`;
    case 'resolvido': return `<section class="au-resolvido"><div class="au-res-t"><span>Exercício resolvido</span>${auFmt(b.titulo)}</div>${b.enunciado ? `<p class="au-enun">${auFmt(b.enunciado)}</p>` : ''}<ol class="au-passos">${b.passos.map(p => `<li>${auFmt(p)}</li>`).join('')}</ol><p class="au-resp"><b>Resposta:</b> ${auFmt(b.resposta)}</p></section>`;
    case 'pense': return `<details class="au-pense"><summary><span>Pense antes de ver</span>${auFmt(b.q)}</summary><div class="au-pense-r">${auFmt(b.a)}</div></details>`;
    case 'erros': return `<div class="au-tab-wrap" role="region" tabindex="0" aria-label="Erros e correções"><table class="au-tab au-erros"><thead><tr><th>Errado</th><th>Certo</th><th>Regra</th></tr></thead><tbody>${b.itens.map(i => `<tr><td><s>${escHtml(i.e)}</s></td><td><b>${escHtml(i.c)}</b></td><td>${auFmt(i.r)}</td></tr>`).join('')}</tbody></table></div>`;
    case 'cartoes': return `<div class="au-cartoes">${b.itens.map((c, i) => `<details class="au-cartao"><summary><span class="au-n">${i + 1}</span>${auFmt(c.q)}</summary><div class="au-cartao-r">${auFmt(c.a)}</div></details>`).join('')}</div>`;
    case 'atividade': return `<details class="au-ativ"><summary>${auFmt(b.titulo)}</summary><p>${auFmt(b.q)}</p><details class="au-ativ-r"><summary>Ver resposta</summary><div>${auFmt(b.a)}</div></details></details>`;
    default: { const c = AU_CAIXAS[b.t]; return c ? `<aside class="au-caixa ${c[1]}"><span class="au-caixa-t">${c[0]}</span><p>${auFmt(b.x)}</p></aside>` : ''; }
  }
}

/* ---------- navegação ---------- */
function aulasAbrirUnidade(uid) { pgUI.disc = null; pgUI.aula = { u: uid, a: null }; renderPrograma(); window.scrollTo({ top: 0 }); }
function aulasAbrir(uid, aid) { pgUI.aula = { u: uid, a: aid }; auLembrar(uid, aid); renderPrograma(); window.scrollTo({ top: 0 }); const h = document.getElementById('auTitulo'); if (h) h.focus({ preventScroll: true }); }
function aulasVoltar() { const uid = pgUI.aula && pgUI.aula.u; const u = auUnidade(uid); pgUI.aula = null; if (u) pgUI.disc = u.disciplina; renderPrograma(); window.scrollTo({ top: 0 }); }
function aulasVoltarUnidade() { pgUI.aula.a = null; renderPrograma(); window.scrollTo({ top: 0 }); }
function aulasIrPara(sec) { const e = document.getElementById('au_' + sec); if (e) { e.scrollIntoView({ block: 'start' }); const t = e.querySelector('h3'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } } }
function aulasAbrirItem(uid) { const u = auUnidade(uid); if (u && typeof programaIrPara === 'function') { pgUI.aula = null; programaIrPara(u.vinculo.itemOficial); } }

/* ---------- visões ---------- */
function aulasHtml() {
  const { u: uid, a: aid } = pgUI.aula, un = auUnidade(uid);
  if (!un) { auCarregarUnidade(uid).then(() => renderPrograma()).catch(e => { auErro = e; renderPrograma(); }); return auErro ? auHtmlErro() : '<div class="loading" role="status">Carregando a unidade…</div>'; }
  if (!aid) return auHtmlUnidade(un);
  const ar = auCache.aulas[uid + '/' + aid];
  if (!ar) { auCarregarAula(uid, aid).then(() => renderPrograma()).catch(e => { auErro = e; renderPrograma(); }); return auErro ? auHtmlErro() : '<div class="loading" role="status">Carregando a aula…</div>'; }
  return auHtmlAula(un, ar);
}
let auErro = null;
function auHtmlErro() { return `<div class="card"><h4>Não foi possível carregar a aula</h4><p class="muted">O arquivo não pôde ser lido (${escHtml(auErro.message)}). Verifique a conexão; depois de aberta uma vez, a aula fica disponível offline.</p><button class="btn secondary small" onclick="auErro=null;renderPrograma()">Tentar de novo</button> <button class="btn ghost small" onclick="aulasVoltar()">Voltar</button></div>`; }
const auTipoNome = { aula: 'Aula', resumo: 'Resumo', exercicios: 'Exercícios', revisao: 'Revisão ativa' };

function auHtmlUnidade(u) {
  const feitas = auContarConcluidas(u), total = u.aulas.length, pct = Math.round(100 * feitas / total), v = u.vinculo, ult = auUltima(u.id);
  const iUlt = ult ? u.aulas.findIndex(a => a.id === ult) : -1, aPartir = iUlt >= 0 ? u.aulas.slice(iUlt).find(a => !auConcluida(u.id, a.id)) : null;
  const alvo = aPartir || u.aulas.find(a => !auConcluida(u.id, a.id)) || u.aulas[0], num = id => u.aulas.findIndex(a => a.id === id) + 1;
  const linha = a => `<li><button class="au-item${auConcluida(u.id, a.id) ? ' feita' : ''}" onclick="aulasAbrir('${u.id}','${a.id}')"><span class="au-item-n">${num(a.id)}</span><span class="au-item-t"><b>${escHtml(a.titulo)}</b><small>${auTipoNome[a.tipo]} · ${a.tempoMin} min</small></span><span class="au-item-ok" aria-label="${auConcluida(u.id, a.id) ? 'concluída' : 'não concluída'}">${auConcluida(u.id, a.id) ? icon('check', 16) : ''}</span></button></li>`;
  const f = u.fontes;
  return `<div class="pg-voltar"><button class="btn ghost small" onclick="aulasVoltar()">${icon('chevron-left', 14)} Língua Portuguesa</button><span class="pg-sub">Programa › Língua Portuguesa › ${escHtml(u.titulo)}</span></div>
    <header class="au-topo"><div><h2 id="auTitulo" tabindex="-1">${escHtml(u.titulo)}</h2><p class="au-sub-t">${escHtml(u.subtitulo)} · ${escHtml(u.nivel)}</p></div>
      <div class="au-prog"><div class="pg-pct sm">${pct}<small>%</small></div><div class="pg-bar" aria-hidden="true"><i class="st2" style="width:${pct}%"></i></div><div class="pg-sub">${feitas} de ${total} aulas concluídas · cerca de ${Math.round(u.aulas.reduce((s, a) => s + a.tempoMin, 0) / 60 * 10) / 10} h no total</div></div></header>
    <p class="au-resumo">${escHtml(u.resumo)}</p>
    <aside class="au-vinculo"><span class="au-vinculo-t">Vinculada ao item oficial do edital</span><p><b>${escHtml(v.numero)}</b> ${escHtml(v.textoOficial)}</p><p class="pg-sub">Recorte desta unidade: <b>${escHtml(v.recorte)}</b>. ${escHtml(v.aviso)}</p><button class="btn secondary small" onclick="aulasAbrirItem('${u.id}')">Ver o item no Programa</button></aside>
    <div class="au-continuar"><button class="btn" onclick="aulasAbrir('${u.id}','${alvo.id}')">${feitas ? 'Continuar' : 'Começar'}: aula ${num(alvo.id)}</button><span class="pg-sub">${escHtml(alvo.titulo)}</span></div>
    ${u.grupos.map(g => `<section class="au-grupo"><h3>${escHtml(g.titulo)} <small>${escHtml(g.desc)}</small></h3><ul class="au-lista-aulas">${g.ids.map(id => linha(u.aulas.find(a => a.id === id))).join('')}</ul></section>`).join('')}
    <details class="au-fontes"><summary>Fontes, divergências e limitações</summary><div class="au-fontes-c">
      <h4>Fontes consultadas</h4><ul>${f.consultadas.map(s => `<li><b>${escHtml(s.titulo)}</b> (${escHtml(s.onde)}). ${escHtml(s.uso)} <a href="${escHtml(s.url)}" target="_blank" rel="noopener noreferrer">abrir</a></li>`).join('')}</ul>
      <h4>Divergências e particularidades registradas</h4><ul>${f.divergencias.map(d => `<li>${escHtml(d)}</li>`).join('')}</ul>
      <h4>Referências indicadas para aprofundamento</h4><ul>${f.indicadas.map(s => `<li>${escHtml(s.titulo)} <span class="pg-sub">${escHtml(s.nota)}</span></li>`).join('')}</ul>
      ${(f.pendencias || []).length ? `<h4>Pendências de conferência</h4><ul>${f.pendencias.map(x => `<li>${escHtml(x)}</li>`).join('')}</ul>` : ''}
      <p class="pg-sub">${escHtml(f.limitacoes)}</p><p class="pg-sub">${escHtml(u.producao.validacao)}</p></div></details>`;
}

function auHtmlAula(u, a) {
  const i = u.aulas.findIndex(x => x.id === a.id), ant = u.aulas[i - 1], prox = u.aulas[i + 1], feita = auConcluida(u.id, a.id);
  const corpo = a.tipo === 'exercicios' ? auHtmlExercicios(a) : (a.secoes || []).map((s, k) => `<section class="au-sec" id="au_${s.id}"><h3><span>${k + 1}</span>${escHtml(s.titulo)}</h3>${s.blocos.map(auBloco).join('')}</section>`).join('');
  const toc = a.tipo === 'exercicios' ? '' : `<nav class="au-toc" aria-label="Nesta aula"><details open><summary>Nesta aula</summary><ol>${(a.secoes || []).map(s => `<li><button onclick="aulasIrPara('${s.id}')">${escHtml(s.titulo)}</button></li>`).join('')}</ol></details></nav>`;
  const nav = `<div class="au-nav">${ant ? `<button class="btn ghost" onclick="aulasAbrir('${u.id}','${ant.id}')">${icon('chevron-left', 14)} <span>Aula ${i}<small>${escHtml(ant.titulo)}</small></span></button>` : '<span></span>'}${prox ? `<button class="btn" onclick="aulasAbrir('${u.id}','${prox.id}')"><span>Aula ${i + 2}<small>${escHtml(prox.titulo)}</small></span> ${icon('chevron-right', 14)}</button>` : '<span></span>'}</div>`;
  return `<div class="pg-voltar"><button class="btn ghost small" onclick="aulasVoltarUnidade()">${icon('chevron-left', 14)} ${escHtml(u.titulo)}</button><span class="pg-sub">Programa › Língua Portuguesa › ${escHtml(u.titulo)} › Aula ${i + 1}</span></div>
    <header class="au-aula-topo"><div class="au-meta">${auTipoNome[a.tipo]} ${i + 1} de ${u.aulas.length} · ${u.aulas[i].tempoMin} min${feita ? ' · <span class="au-feita">concluída</span>' : ''}</div><h2 id="auTitulo" tabindex="-1">${escHtml(a.titulo)}</h2>
      ${(a.objetivos || []).length ? `<div class="au-obj"><b>Ao final você será capaz de:</b><ul>${a.objetivos.map(o => `<li>${escHtml(o)}</li>`).join('')}</ul></div>` : ''}</header>
    <div class="au-wrap">${toc}<article class="au-corpo">${corpo}
      <div class="au-fim"><button class="btn ${feita ? 'secondary' : ''}" aria-pressed="${feita}" onclick="aulasAlternarConclusao('${u.id}','${a.id}')">${feita ? icon('check', 16) + ' Concluída (desfazer)' : 'Marcar aula como concluída'}</button></div>${nav}</article></div>`;
}

/* ---------- exercícios (respostas só na sessão) ---------- */
function auQuestoesDoNivel(a, nivel) {
  const out = []; (a.exercicios || []).filter(q => q.nivel === nivel).forEach(q => out.push(q));
  (a.grupos || []).filter(g => g.nivel === nivel).forEach(g => out.push(g)); return out;
}
function auPlacar(a, nivel) {
  let total = 0, resp = 0, ok = 0; const conta = (id, gab) => { total++; if (auResp[id] != null) { resp++; if (auResp[id] === gab) ok++; } };
  auQuestoesDoNivel(a, nivel).forEach(q => q.itens ? q.itens.forEach((it, k) => conta(q.id + '.' + k, it.gab)) : conta(q.id, q.gab)); return { total, resp, ok };
}
function aulasNivel(n) { auNivel = n; renderPrograma(); }
function aulasResponder(id, letra) { if (auResp[id] != null) return; auResp[id] = letra; const y = window.scrollY; renderPrograma(); window.scrollTo({ top: y }); }
function aulasRefazer(nivel) { const a = auCache.aulas[pgUI.aula.u + '/' + pgUI.aula.a]; auQuestoesDoNivel(a, nivel).forEach(q => { delete auResp[q.id]; (q.itens || []).forEach((_, k) => delete auResp[q.id + '.' + k]); }); renderPrograma(); window.scrollTo({ top: 0 }); }
function auOpcoes(id, gab, opcoes, tipoCE) {
  const r = auResp[id], feita = r != null;
  return `<div class="au-ops" role="group" aria-label="Alternativas">${opcoes.map(([l, t]) => { const cls = !feita ? '' : l === gab ? ' certa' : l === r ? ' errada' : ''; return `<button class="au-op${cls}${tipoCE ? ' ce' : ''}" ${feita ? 'disabled' : ''} aria-pressed="${r === l}" onclick="aulasResponder('${id}','${l}')"><span class="au-op-l">${tipoCE ? (l === 'C' ? '✓' : '✕') : l}</span><span class="au-op-t">${auFmt(t)}</span>${feita && l === gab ? '<em>correta</em>' : feita && l === r ? '<em>sua resposta</em>' : ''}</button>`; }).join('')}</div>`;
}
function auFeedback(id, gab, exp) {
  const r = auResp[id]; if (r == null) return '';
  return `<div class="au-fb ${r === gab ? 'ok' : 'no'}" role="status"><b>${r === gab ? 'Você acertou.' : 'Você errou.'}</b> Gabarito: <b>${escHtml(gab === 'C' ? 'Certo' : gab === 'E' ? 'Errado' : gab)}</b>.<p>${auFmt(exp)}</p></div>`;
}
function auQuestao(q, n) {
  const ce = q.tipo === 'ce', ops = ce ? [['C', 'Certo'], ['E', 'Errado']] : q.alt.map((t, i) => [String.fromCharCode(65 + i), t]);
  return `<article class="au-q" id="auq_${q.id}"><div class="au-q-n">Questão ${n} <span class="au-autoral">autoral</span></div><p class="au-q-e">${auFmt(q.q)}</p>${auOpcoes(q.id, q.gab, ops, ce)}${auFeedback(q.id, q.gab, q.exp)}</article>`;
}
function auGrupo(g, n) {
  return `<article class="au-q au-grupo-q" id="auq_${g.id}"><div class="au-q-n">Bloco ${n} <span class="au-autoral">autoral · estilo CACD</span></div><p class="au-q-e"><b>${auFmt(g.cmd)}</b></p><blockquote class="au-texto">${auFmt(g.texto)}</blockquote>${g.itens.map((it, k) => `<div class="au-item-ce"><div class="au-q-sub">Item ${k + 1}</div><p class="au-q-e">${auFmt(it.x)}</p>${auOpcoes(g.id + '.' + k, it.gab, [['C', 'Certo'], ['E', 'Errado']], true)}${auFeedback(g.id + '.' + k, it.gab, it.exp)}</div>`).join('')}</article>`;
}
function auHtmlExercicios(a) {
  const abas = a.niveis.map(n => { const p = auPlacar(a, n.id); return `<button role="tab" aria-selected="${auNivel === n.id}" class="au-aba${auNivel === n.id ? ' on' : ''}" onclick="aulasNivel('${n.id}')"><b>${escHtml(n.nome)}</b><small>${p.resp}/${p.total}${p.resp ? ` · ${p.ok} certas` : ''}</small></button>`; }).join('');
  const nv = a.niveis.find(n => n.id === auNivel) || a.niveis[0], p = auPlacar(a, nv.id), qs = auQuestoesDoNivel(a, nv.id);
  return `<aside class="au-caixa au-fonte"><span class="au-caixa-t">Origem das questões</span><p>${auFmt(a.origem)}</p></aside>${a.aviso ? `<aside class="au-caixa au-alerta"><span class="au-caixa-t">Atenção</span><p>${auFmt(a.aviso)}</p></aside>` : ''}
    <div class="au-abas" role="tablist" aria-label="Nível dos exercícios">${abas}</div>
    <div class="au-nivel-t"><div><h3>${escHtml(nv.nome)}</h3><p class="pg-sub">${escHtml(nv.desc)}</p></div><div class="au-placar" aria-live="polite"><span><b>${p.resp}</b> de ${p.total} respondidas${p.resp ? ` · <b>${p.ok}</b> certas` : ''}</span>${p.resp ? `<button class="btn ghost small" onclick="aulasRefazer('${nv.id}')">Refazer este nível</button>` : ''}</div></div>
    ${qs.map((q, i) => q.itens ? auGrupo(q, i + 1) : auQuestao(q, i + 1)).join('')}`;
}

/* ---------- ganchos para o Programa ---------- */
function aulasBanner(disc) {
  const us = auUnidadesDe(disc); if (!us.length) return '';
  us.forEach(x => { if (!auUnidade(x.id) && !auPend['u:' + x.id]) auCarregarUnidade(x.id).then(() => renderPrograma()).catch(() => {}); });
  return `<section class="au-banner" aria-label="Aulas desta disciplina"><div class="au-banner-t"><b>Aulas</b><span class="pg-sub">Conteúdo didático ligado aos itens do edital</span></div>${us.map(x => { const u = auUnidade(x.id); const feitas = u ? auContarConcluidas(u) : null; return `<button class="au-banner-i" onclick="aulasAbrirUnidade('${x.id}')"><span class="au-banner-n">${icon('book-open', 18)}</span><span><b>${escHtml(x.titulo)}</b><small>Item ${escHtml(x.itemOficial.replace(/^[a-z]+\./, ''))} do edital${feitas != null ? ` · ${feitas} de ${u.aulas.length} aulas concluídas` : ''}</small></span>${icon('chevron-right', 16)}</button>`; }).join('')}</section>`;
}
function aulasChip(id) {
  const us = auUnidadesDoItem(id); if (!us.length) return '';
  return us.map(x => `<button class="pg-aula-chip" onclick="event.stopPropagation(); aulasAbrirUnidade('${x.id}')" aria-label="Abrir as aulas: ${escHtml(x.titulo)}">${icon('book-open', 13)} Aula</button>`).join('');
}
function aulasDetalheBloco(id) {
  const us = auUnidadesDoItem(id); if (!us.length) return '';
  return `<div class="pg-dlg-aulas"><div class="pg-dlg-st-t">Aulas deste item</div>${us.map(x => `<button onclick="pgFechar(); aulasAbrirUnidade('${x.id}')">${icon('book-open', 16)}<span><b>${escHtml(x.titulo)}</b><small>Cobre a acentuação gráfica; ortografia e pontuação virão em outras unidades.</small></span>${icon('chevron-right', 14)}</button>`).join('')}</div>`;
}
aulasCarregarIndice().then(() => { if (typeof renderPrograma === 'function' && document.getElementById('programaRoot') && document.getElementById('sub-programa') && document.getElementById('sub-programa').classList.contains('active')) renderPrograma(); }).catch(() => {});
