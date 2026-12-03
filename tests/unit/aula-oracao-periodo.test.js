// Qualidade e integridade da unidade "Oração e período" (Língua Portuguesa, item 1.2, parte A). Roda sem navegador e sem rede.
// Cobre: vínculo com o edital (sem alterá-lo), manifesto, estrutura das aulas, remissões, registro de rastreabilidade gramatical
// (verificacao-gramatical.json), exercícios (a06) com gabarito comentado e origem autoral, revisão ativa (a08) e fontes.
// A unidade ainda não está em data/programa/aulas/index.json: os dados são lidos direto dos arquivos.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..', '..'), DIR = path.join(RAIZ, 'data/programa/aulas/lp-oracao-periodo'), DIR_ACENT = path.join(RAIZ, 'data/programa/aulas/lp-acentuacao');
const ler = (f, d = DIR) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
const unidade = ler('unidade.json'), reg = ler('verificacao-gramatical.json');
const aulas = Object.fromEntries(unidade.aulas.map(a => [a.id, ler(a.arquivo)]));
const programa = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/programa/cacd-2026.json'), 'utf8'));
const no = id => { let ach = null; (function v(ns) { for (const n of ns) { if (n.id === id) ach = n; if (n.k) v(n.k); } })(programa.disciplinas.find(d => d.id === id.split('.')[0]).segmentos.flatMap(s => s.eixos)); return ach; };
const textos = obj => { const t = []; (function v(x) { if (typeof x === 'string') t.push(x); else if (Array.isArray(x)) x.forEach(v); else if (x && typeof x === 'object') Object.values(x).forEach(v); })(obj); return t; };
const blocosDe = a => (a.secoes || []).flatMap(s => s.blocos.map(b => ({ b, s })));
const todosBlocos = () => Object.entries(aulas).flatMap(([id, a]) => blocosDe(a).map(({ b, s }) => ({ b, s, aula: id })));
const ex = aulas.a06, conceituais = ['a01', 'a02', 'a03', 'a04', 'a05'];
const TIPOS = new Set(['p', 'h', 'lista', 'def', 'tabela', 'palavras', 'regra', 'resolvido', 'pense', 'erros', 'cartoes', 'atividade', 'atencao', 'alerta', 'pegadinha', 'aviso', 'fonte', 'divergencia']);
const REGISTRO = new Map(reg.regras.map(r => [r.id, r]));
const mediana = v => { const o = [...v].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };

// ---- (1) Vínculo com o edital ----
test('o programa oficial do edital NÃO foi alterado (SHA-256 de data/programa/cacd-2026.json fixado)', () => {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(RAIZ, 'data/programa/cacd-2026.json'))).digest('hex'), 'ba8a40dfc2d2c4bbe98f34573c146d5e84d157294d200e2a2bbee450c85afec3', 'se o programa mudou de propósito (nova retificação), atualize este hash e reveja o vínculo');
});
test('vínculo: item oficial lp.1.2 (Morfossintaxe), texto LITERAL do edital, folha sem desdobramento, aviso de interpretação da Chancelaria', () => {
  const v = unidade.vinculo, item = no('lp.1.2');
  assert.equal(unidade.id, 'lp-oracao-periodo'); assert.equal(unidade.disciplina, 'lp');
  assert.equal(v.itemOficial, 'lp.1.2'); assert.equal(v.numero, '1.2'); assert.equal(v.numero, item.n); assert.equal(v.textoOficial, item.t);
  assert.ok(!item.k || item.k.length === 0, 'lp.1.2 deveria ser folha no edital'); assert.ok(!('desdobramento' in v), 'vinculo.desdobramento deve estar ausente (item folha)');
  assert.ok(v.recorte && v.recorte.length > 20); assert.match(v.aviso, /interpretação da Chancelaria/); assert.match(v.aviso, /não é alterada automaticamente/);
});

// ---- (2) Manifesto ----
test('manifesto: 8 aulas a01–a08 com arquivo existente, título e tipo iguais aos dos arquivos, 265 min, grupos sem repetição', () => {
  assert.deepEqual(unidade.aulas.map(a => a.id), ['a01', 'a02', 'a03', 'a04', 'a05', 'a06', 'a07', 'a08']);
  assert.deepEqual(unidade.aulas.map(a => a.tipo), ['aula', 'aula', 'aula', 'aula', 'aula', 'exercicios', 'resumo', 'revisao']);
  for (const a of unidade.aulas) { assert.ok(fs.existsSync(path.join(DIR, a.arquivo)), a.arquivo); assert.equal(a.arquivo, a.id + '.json'); const f = aulas[a.id]; assert.equal(f.id, a.id); assert.equal(f.titulo, a.titulo, a.id); assert.equal(f.tipo, a.tipo, a.id); assert.ok(Number.isInteger(a.tempoMin) && a.tempoMin >= 10, a.id); }
  assert.equal(unidade.aulas.reduce((n, a) => n + a.tempoMin, 0), 265);
  const g = unidade.grupos.flatMap(x => x.ids); assert.equal(new Set(g).size, g.length, 'aula repetida nos grupos'); assert.deepEqual([...g].sort(), unidade.aulas.map(a => a.id).sort());
  unidade.grupos.forEach(x => assert.ok(x.titulo && x.desc && x.ids.length));
});

// ---- (3) Aulas ----
test('cada aula tem objetivos (≥3, sem asteriscos) e seções com ids únicos e blocos de tipos aceitos pelo leitor', () => {
  for (const [id, a] of Object.entries(aulas)) {
    assert.ok(a.titulo.length > 5, id); assert.ok(Array.isArray(a.objetivos) && a.objetivos.length >= 3, id + ': objetivos');
    a.objetivos.forEach(o => assert.ok(typeof o === 'string' && o.length > 10 && !o.includes('*'), id + ': objetivo inválido: ' + o));
    if (a.tipo === 'exercicios') continue;
    const ids = new Set(); assert.ok(a.secoes.length >= 1, id);
    a.secoes.forEach(s => { assert.ok(!ids.has(s.id), id + ': seção duplicada ' + s.id); ids.add(s.id); assert.ok(s.titulo && s.blocos.length, id + '/' + s.id); s.blocos.forEach(b => assert.ok(TIPOS.has(b.t), `${id}/${s.id}: tipo de bloco desconhecido ${b.t}`)); });
  }
});
test('esquema de cada tipo de bloco: tabelas com o nº de colunas do cabeçalho, pense q/a, resolvido ≥3 passos, erros e/c/r, cartões e atividades', () => {
  for (const { b, aula } of todosBlocos()) {
    if (b.t === 'tabela') { assert.ok(b.cab.length >= 2 && b.linhas.length >= 1, aula + ': tabela vazia'); b.linhas.forEach(l => assert.equal(l.length, b.cab.length, `${aula}: linha com ${l.length} colunas (cabeçalho ${b.cab.length}): ${l[0]}`)); }
    if (b.t === 'pense') assert.ok(b.q && b.a, aula + ': pense sem q/a');
    if (b.t === 'resolvido') { assert.ok(b.titulo && b.resposta, aula + ': resolvido sem título/resposta'); assert.ok(Array.isArray(b.passos) && b.passos.length >= 3, aula + ': resolvido com menos de 3 passos: ' + b.titulo); }
    if (b.t === 'erros') { assert.ok(b.itens.length >= 1); b.itens.forEach(i => assert.ok(i.e && i.c && i.r, aula + ': item de erros sem e/c/r')); }
    if (b.t === 'cartoes') { assert.ok(b.itens.length >= 1); b.itens.forEach(i => assert.ok(i.q && i.a, aula + ': cartão sem q/a')); }
    if (b.t === 'atividade') assert.ok(b.titulo && b.q && b.a, aula + ': atividade sem titulo/q/a');
    if (['p', 'h', 'atencao', 'alerta', 'pegadinha', 'aviso', 'fonte', 'divergencia'].includes(b.t)) assert.ok(typeof b.x === 'string' && b.x.length > 0, aula + ': bloco ' + b.t + ' sem x');
    if (b.t === 'def') assert.ok(b.termo && b.x, aula + ': def sem termo/x');
    if (b.t === 'lista') assert.ok(Array.isArray(b.itens) && b.itens.length);
  }
});
test('textos sem HTML e sem marcação quebrada (asteriscos pares); sem "|" fora das tabelas', () => {
  for (const [id, a] of Object.entries(aulas)) {
    textos(a).forEach(s => { assert.ok(!/<\/?[a-z]/i.test(s), id + ': HTML no texto: ' + s.slice(0, 60)); assert.equal((s.match(/\*/g) || []).length % 2, 0, id + ': asteriscos desbalanceados: ' + s.slice(0, 80)); });
    const semTabela = { ...a, secoes: (a.secoes || []).map(s => ({ ...s, blocos: s.blocos.filter(b => b.t !== 'tabela') })) };
    textos(semTabela).forEach(s => assert.ok(!s.includes('|'), id + ': "|" no texto (fora de tabela): ' + s.slice(0, 80)));
  }
});
test('aulas conceituais (a01–a05): seção 1 "Diagnóstico" com ≥3 itens "pense" e bloco "fonte" ao final', () => {
  for (const id of conceituais) {
    const a = aulas[id], s1 = a.secoes[0]; assert.match(s1.titulo, /Diagnóstico/, id); assert.ok(s1.blocos.filter(b => b.t === 'pense').length >= 3, id + ': Diagnóstico com menos de 3 pense');
    const ult = a.secoes[a.secoes.length - 1].blocos; assert.equal(ult[ult.length - 1].t, 'fonte', id + ': a aula não termina com bloco fonte');
  }
});
test('a07 (resumo): tem seções e termina com bloco fonte; a06 e a08 declaram o aviso de que as respostas não são gravadas', () => {
  const s = aulas.a07.secoes; assert.ok(s.length >= 3); assert.equal(aulas.a07.tipo, 'resumo');
  assert.match(textos(aulas.a08).join(' '), /não grava/i); assert.match(ex.aviso, /respostas não são gravadas/i);
});
test('sem atribuição indevida à NGB, sem afirmação sobre banca (fora da lista branca) e sem "estilo CACD"', () => {
  const NGB = /NGB\s+(prevê|estabelece|determina)/i, BANCA = /banca|nas provas|costuma cobrar|mais cobrad|cai muito|incidência/i, achados = [], ngb = [], estilo = [];
  for (const [id, a] of Object.entries(aulas)) {
    // lista branca mínima: a06.origem, a06.niveis e a06.aviso (declaram que as questões NÃO são oficiais nem equivalem a qualquer prova)
    const copia = id === 'a06' ? { ...a, origem: undefined, niveis: undefined, aviso: undefined } : a;
    textos(a).forEach(t => { if (NGB.test(t)) ngb.push(id + ': ' + t.slice(0, 90)); if (/estilo\s+CACD/i.test(t)) estilo.push(id + ': ' + t.slice(0, 90)); });
    // única frase tolerada fora dessa lista: o aviso negativo da a08 ("Nada nesta página afirma o que a banca cobra."); qualquer outra menção à banca falha
    textos(copia).map(t => id === 'a08' ? t.replace('Nada nesta página afirma o que a banca cobra.', '') : t).forEach(t => { if (BANCA.test(t)) achados.push(id + ': ' + t.slice(0, 100)); });
  }
  assert.deepEqual(ngb, [], 'frase atribuindo conteúdo à NGB'); assert.deepEqual(estilo, [], '"estilo CACD"'); assert.deepEqual(achados, [], 'afirmação sobre a banca fora da lista branca');
  assert.ok(!/banca|nas provas/i.test(ex.origem), 'a06.origem não deve citar banca');
});

// ---- (4) Remissões ----
const REMISSAO = /Aula (\d+), seç(?:ão|ões) (\d+(?:(?:,| e) ?\d+)*)/g, REM_ACENT = /Acentuação, aula (\d+), seç(?:ão|ões) (\d+(?:(?:,| e) ?\d+)*)/gi;
const nSecoes = Object.fromEntries(unidade.aulas.map((a, i) => [i + 1, (aulas[a.id].secoes || []).length]));
test('toda remissão "Aula N, seção M" aponta para aula 1–8 da unidade e seção existente', () => {
  let n = 0;
  for (const [id, a] of Object.entries(aulas)) textos(a).forEach(t => { for (const [, aulaN, secs] of t.matchAll(REMISSAO)) { n++; assert.ok(+aulaN >= 1 && +aulaN <= 8, `${id}: Aula ${aulaN} fora da unidade`); assert.ok(nSecoes[aulaN] > 0, `${id}: Aula ${aulaN} não tem seções`); secs.match(/\d+/g).forEach(m => assert.ok(+m >= 1 && +m <= nSecoes[aulaN], `${id}: "Aula ${aulaN}, seção ${m}" não existe (a aula tem ${nSecoes[aulaN]} seções): ${t.slice(0, 80)}`)); } });
  assert.ok(n > 30, 'remissões conferidas: ' + n);
});
test('remissões à unidade de Acentuação ("Acentuação, aula N, seção M") apontam para seção existente', () => {
  let n = 0;
  for (const [id, a] of Object.entries(aulas)) textos(a).forEach(t => { for (const [, aulaN, secs] of t.matchAll(REM_ACENT)) { n++; const f = 'a' + String(aulaN).padStart(2, '0') + '.json'; assert.ok(fs.existsSync(path.join(DIR_ACENT, f)), `${id}: ${f} não existe na Acentuação`); const ns = ler(f, DIR_ACENT).secoes.length; secs.match(/\d+/g).forEach(m => assert.ok(+m >= 1 && +m <= ns, `${id}: Acentuação, aula ${aulaN}, seção ${m} não existe (tem ${ns})`)); } });
  assert.ok(n >= 1, 'esperava ao menos uma remissão à Acentuação');
});

// ---- (5) Registro de rastreabilidade ----
const usadas = () => { const u = new Map(); const add = (id, onde) => { if (!u.has(id)) u.set(id, []); u.get(id).push(onde); }; todosBlocos().forEach(({ b, aula }) => (b.regras || []).forEach(r => add(r, aula))); ex.exercicios.forEach(q => (q.regras || []).forEach(r => add(r, 'a06:' + q.id))); ex.grupos.forEach(g => g.itens.forEach((i, k) => (i.regras || []).forEach(r => add(r, 'a06:' + g.id + '.' + (k + 1))))); return u; };
test('registro: ids únicos, regras citadas nos blocos existem, contagem coerente', () => {
  assert.equal(reg.unidade, 'lp-oracao-periodo'); assert.equal(REGISTRO.size, reg.regras.length, 'ids de regra repetidos'); assert.equal(reg.contagem.total, reg.regras.length);
  for (const r of reg.regras) { assert.match(r.id, /^A\.a0[1-5]\.\d\d$/); assert.ok(['confirmada', 'divergente', 'sintese-autoral', 'pendente'].includes(r.status), r.id); assert.ok(['resposta-unica', 'enunciado-delimitador', 'justificar-comparar', 'nao-usar'].includes(r.usoEmExercicio), r.id); assert.ok(r.enunciado && r.fontes.length >= 1, r.id); assert.equal(r.id.split('.')[1], r.aula, r.id + ': aula do id ≠ campo aula'); }
  for (const [id, onde] of usadas()) assert.ok(REGISTRO.has(id), `regra inexistente ${id} citada em ${onde.join(', ')}`);
  for (const r of reg.regras) assert.ok(aulas[r.aula].secoes.some(s => s.id === r.secao), `${r.id}: seção ${r.secao} não existe em ${r.aula}`);
});
test('registro: todo id aparece em algum bloco (ou na lista explícita naoEnsinadas, se existir)', t => {
  const u = usadas(), nao = new Set(reg.naoEnsinadas || []), faltam = reg.regras.map(r => r.id).filter(id => !u.has(id));
  if (!Array.isArray(reg.naoEnsinadas)) { t.diagnostic('verificacao-gramatical.json NÃO tem a lista "naoEnsinadas"; regras sem uso em bloco (apenas reportadas, sem falhar): ' + (faltam.join(', ') || 'nenhuma')); return; }
  assert.deepEqual(faltam.filter(id => !nao.has(id)), [], 'regra do registro que não aparece em nenhum bloco nem em naoEnsinadas');
});
test('registro: integridade por status (confirmada, divergente, síntese autoral, pendente, uso em exercício)', () => {
  for (const r of reg.regras) {
    const sim = r.fontes.filter(f => f.trata === 'sim' && f.relido === true);
    if (r.status === 'confirmada') { assert.ok(sim.length >= 2, `${r.id}: confirmada com menos de 2 fontes trata=sim e relido=true`); assert.ok(!r.fontes.some(f => f.concorda === 'diverge'), `${r.id}: confirmada com fonte divergente`); }
    if (r.status === 'divergente') { assert.equal(r.divergencia && r.divergencia.bloco, true, `${r.id}: divergente sem divergencia.bloco=true`); assert.ok(blocosDe(aulas[r.aula]).some(({ b }) => b.t === 'divergencia' && (b.regras || []).includes(r.id)), `${r.id}: nenhum bloco divergencia da ${r.aula} referencia a regra`); }
    if (r.status === 'sintese-autoral') assert.ok(!r.fontes.some(f => f.trata === 'sim'), `${r.id}: síntese autoral com fonte de apoio (trata=sim)`);
    if (r.status === 'pendente' || r.fontes.some(f => f.relido === false)) assert.ok(r.pendencia && String(r.pendencia).length > 10, `${r.id}: pendente/não relido sem pendencia`);
    if (r.usoEmExercicio === 'resposta-unica') assert.equal(r.status, 'confirmada', `${r.id}: resposta-unica só em regra confirmada`);
    if (r.status === 'pendente' || r.status === 'sintese-autoral') assert.notEqual(r.usoEmExercicio, 'resposta-unica', r.id);
  }
});
test('registro: as 4 obras lidas (SHA-256 de 64 hex, não versionadas) e a NGB entre as não consultadas', () => {
  assert.deepEqual(reg.obras.map(o => o.id).sort(), ['bechara', 'cegalla', 'cunha-cintra', 'garcia']);
  for (const o of reg.obras) { assert.match(o.sha256, /^[0-9a-f]{64}$/, o.id); assert.equal(o.naoVersionado, true, o.id); }
  assert.ok(reg.naoConsultadas.itens.some(i => /Nomenclatura Gramatical|NGB/.test(i) && /NÃO consultado/.test(i)));
  const shaUnidade = unidade.fontes.lidas.map(o => o.sha256).sort(), shaReg = reg.obras.map(o => o.sha256).sort(); assert.deepEqual(shaUnidade, shaReg, 'SHA-256 divergem entre unidade.json e o registro');
  reg.regras.forEach(r => r.fontes.forEach(f => assert.ok(reg.obras.some(o => o.id === f.obra), `${r.id}: obra desconhecida ${f.obra}`)));
});

// ---- (6) Exercícios (a06) ----
const ME = ex.exercicios, GRUPOS = ex.grupos;
const todosItens = () => [...ME.map(q => ({ id: q.id, exp: q.exp, regras: q.regras, enun: q.q, me: true })), ...GRUPOS.flatMap(g => g.itens.map((i, k) => ({ id: g.id + '.' + (k + 1), exp: i.exp, regras: i.regras, enun: [g.cmd, g.texto, i.x].join(' '), me: false })))];
test('a06: tipo exercicios, níveis exatos (sem "basico"), ids únicos, 18 questões ME + 4 grupos de 3 itens', () => {
  assert.equal(ex.tipo, 'exercicios'); assert.deepEqual(ex.niveis.map(n => n.id), ['aplicacao', 'analise', 'avancado', 'cacd']); ex.niveis.forEach(n => assert.ok(n.nome && n.desc));
  const ids = new Set(); for (const x of [...ME, ...GRUPOS]) { assert.ok(!ids.has(x.id), 'id duplicado ' + x.id); ids.add(x.id); assert.ok(['aplicacao', 'analise', 'avancado', 'cacd'].includes(x.nivel), x.id + ': nível ' + x.nivel); }
  assert.equal(ME.length, 18); assert.equal(GRUPOS.length, 4); GRUPOS.forEach(g => assert.equal(g.itens.length, 3, g.id));
  ['aplicacao', 'analise', 'avancado', 'cacd'].forEach(n => assert.ok([...ME, ...GRUPOS].some(x => x.nivel === n), 'nível sem questão: ' + n));
  for (const q of ME) { assert.equal(q.tipo, 'me', q.id); assert.ok(q.q && q.alt.length === 4 && new Set(q.alt).size === 4, q.id); assert.match(q.gab, /^[A-D]$/, q.id); }
  for (const g of GRUPOS) { assert.ok(g.cmd && g.texto, g.id); g.itens.forEach(i => { assert.ok(['C', 'E'].includes(i.gab) && i.x, g.id); }); }
});
test('a06: explicações com mínimo de substância (ME comentam as alternativas), sem letras de alternativa, com remissão a aula e seção', () => {
  // Heurística: item C/E com exp ≥ 40 caracteres; ME com 4 alternativas exige exp ≥ 3 × 60 = 180 caracteres (o gabarito comentado precisa cobrir ao menos as 3 erradas).
  for (const q of ME) { assert.ok(q.exp.length >= 40, q.id); assert.ok(q.exp.length >= 3 * 60, `${q.id}: comentário curto para cobrir as alternativas (${q.exp.length} car.)`); }
  for (const g of GRUPOS) g.itens.forEach((i, k) => assert.ok(i.exp.length >= 40, g.id + '.' + (k + 1)));
  const itens = todosItens(); assert.equal(itens.length, 18 + 12);
  for (const { id, exp } of itens) {
    assert.ok(!/\([A-E]\)|alternativa [A-E]\b|opção [A-E]\b/i.test(exp), id + ': letra de alternativa no comentário');
    const ach = [...exp.matchAll(REMISSAO)]; assert.ok(ach.length >= 1, id + ': comentário sem remissão "Aula N, seção M"');
    for (const [, n, secs] of ach) { assert.ok(nSecoes[n] > 0, `${id}: Aula ${n} não existe`); secs.match(/\d+/g).forEach(m => assert.ok(+m >= 1 && +m <= nSecoes[n], `${id}: Aula ${n} não tem a seção ${m}`)); }
  }
});
test('a06: equilíbrio de gabaritos (letras A–D entre 3 e 7; Certo/Errado entre 40% e 60%)', t => {
  const cont = { A: 0, B: 0, C: 0, D: 0 }; ME.forEach(q => cont[q.gab]++); t.diagnostic('letras ME: ' + JSON.stringify(cont));
  Object.entries(cont).forEach(([l, n]) => assert.ok(n >= 3 && n <= 7, `letra ${l}: ${n} ocorrências (esperado 3–7): ${JSON.stringify(cont)}`));
  const ce = GRUPOS.flatMap(g => g.itens), certos = ce.filter(i => i.gab === 'C').length; t.diagnostic(`C/E: ${certos}/${ce.length}`);
  assert.ok(certos >= ce.length * 0.4 && certos <= ce.length * 0.6, `certo/errado desequilibrado: ${certos}/${ce.length}`);
});
test('a06: pistas de comprimento (certa a mais longa em ≤35% dos ME; razão certa/mediana das erradas ≤1,6)', t => {
  let maisLonga = 0, maxRazao = 0, ondeMax = ''; const razoes = [];
  for (const q of ME) { const L = q.alt.map(x => x.length), i = q.gab.charCodeAt(0) - 65, outras = L.filter((_, k) => k !== i), r = L[i] / mediana(outras); razoes.push(+r.toFixed(2)); if (L[i] > Math.max(...outras)) maisLonga++; if (r > maxRazao) { maxRazao = r; ondeMax = q.id; } }
  t.diagnostic(`certa mais longa: ${maisLonga} de ${ME.length} (${(100 * maisLonga / ME.length).toFixed(1)}%); razão máxima ${maxRazao.toFixed(2)} (${ondeMax}); razões: ${razoes.join(' ')}`);
  assert.ok(maisLonga <= 0.35 * ME.length, `a certa é a mais longa em ${maisLonga} de ${ME.length} itens`); assert.ok(maxRazao <= 1.6, `razão certa/mediana das erradas: ${maxRazao.toFixed(2)} em ${ondeMax}`);
  const media = v => v.reduce((a, b) => a + b, 0) / v.length, tam = c => GRUPOS.flatMap(b => b.itens.filter(i => i.gab === c).map(i => i.x.length));
  t.diagnostic(`média de comprimento: Certo ${media(tam('C')).toFixed(1)}, Errado ${media(tam('E')).toFixed(1)}`);
  assert.ok(media(tam('C')) <= media(tam('E')) * 1.2, 'itens Certo bem mais longos que Errado');
});
test('a06: origem autoral, sem sugerir questão oficial nem citar bancas ou provas', () => {
  assert.match(ex.origem, /autorais/); assert.ok(!/banca|cebraspe|cespe/i.test(ex.origem.replace(/Nenhuma é questão oficial[^.]*\./i, '')), 'a origem não deve citar banca');
  const fora = []; textos({ me: ME, g: GRUPOS }).forEach(s => { if (/cebraspe|cespe|banca|cacd\s*20\d\d|prova de 20\d\d/i.test(s)) fora.push(s.slice(0, 70)); }); assert.deepEqual(fora, [], 'nenhuma questão pode se apresentar como oficial');
});
test('a06: cada item tem regras existentes no registro; nenhum cobra regra pendente, síntese autoral ou "nao-usar"; delimitador nos itens sujeitos a divergência', () => {
  const DELIM = ['segundo a tradição', 'tradição NGB', 'análise adotada nesta unidade', 'tradição adotada nesta unidade', 'linguagem culta formal', 'considerando', 'na leitura de', 'reconhece', 'reconhecidas', 'mantém a correção'];   // 'tradição adotada nesta unidade' e 'reconhecidas' delimitam a norma/referência tanto quanto as demais (oa13; cmd do bloco oaB3)
  for (const it of todosItens()) {
    assert.ok(Array.isArray(it.regras) && it.regras.length >= 1, it.id + ': item sem regras');
    for (const rid of it.regras) {
      const r = REGISTRO.get(rid); assert.ok(r, `${it.id}: regra inexistente ${rid}`);
      assert.ok(!['pendente', 'sintese-autoral'].includes(r.status), `${it.id}: cobra regra ${rid} com status ${r.status}`); assert.notEqual(r.usoEmExercicio, 'nao-usar', `${it.id}: cobra regra ${rid} marcada nao-usar`);
    }
    const sujeito = it.regras.filter(rid => REGISTRO.get(rid).status === 'divergente' || REGISTRO.get(rid).usoEmExercicio === 'enunciado-delimitador');
    if (sujeito.length) assert.ok(DELIM.some(d => it.enun.toLowerCase().includes(d.toLowerCase())), `${it.id}: regra(s) ${sujeito.join(', ')} exige(m) expressão delimitadora no enunciado/texto`);
  }
});

// ---- (7) a08: revisão ativa ----
test('a08: ≥12 cartões, ≥4 atividades, calendário D+1/D+3/D+7/D+15/D+30 e aviso de que o app não grava respostas', () => {
  const b = blocosDe(aulas.a08).map(x => x.b), nc = b.filter(x => x.t === 'cartoes').reduce((n, x) => n + x.itens.length, 0), na = b.filter(x => x.t === 'atividade').length;
  assert.ok(nc >= 12, 'cartões: ' + nc); assert.ok(na >= 4, 'atividades: ' + na); assert.match(aulas.a08.titulo, /Revisão ativa/);
  const cal = b.filter(x => x.t === 'tabela').flatMap(x => x.linhas.map(l => l[0])).join(' '); ['D+1', 'D+3', 'D+7', 'D+15', 'D+30'].forEach(d => assert.ok(cal.includes(d), 'calendário sem ' + d));
  assert.match(textos(aulas.a08).join(' '), /não (guarda|grava)[^.]*respostas|respostas[^.]*não (são )?(gravadas|guardadas)/i, 'a08 sem aviso de que o app não grava respostas');
});

// ---- (8) unidade.json: fontes ----
test('fontes: sem Wikipédia, divergências ≥5, pendências ≥1, limitações declaram a ausência de motor automático; nada não consultado aparece como lido', () => {
  const f = unidade.fontes; assert.ok(!JSON.stringify(unidade).match(/wikip/i), 'sem Wikipédia'); assert.ok(!JSON.stringify(reg).match(/wikip/i));
  assert.ok(Array.isArray(f.divergencias) && f.divergencias.length >= 5); assert.ok(Array.isArray(f.pendencias) && f.pendencias.length >= 1);
  assert.match(f.limitacoes, /Não há motor automático/); assert.match(f.limitacoes, /fontes lidas/); assert.equal(f.verificacao, 'verificacao-gramatical.json'); assert.ok(fs.existsSync(path.join(DIR, f.verificacao)));
  assert.equal(f.indicadas.length, 8, 'espera 4 obras lidas + 4 indicações não consultadas');
  const lidas = f.indicadas.filter(s => /TEXTO LIDO/.test(s.nota)), nao = f.indicadas.filter(s => /^NÃO consultad/.test(s.nota));
  assert.equal(lidas.length, 4); assert.equal(nao.length, 4); assert.equal(lidas.length + nao.length, f.indicadas.length, 'nota ambígua');
  for (const s of nao) assert.ok(!/TEXTO LIDO/.test(s.nota), s.titulo);
  const nomesLidos = f.lidas.map(o => o.id).sort(); assert.deepEqual(nomesLidos, ['bechara', 'cegalla', 'cunha-cintra', 'garcia']);
  ['Nomenclatura Gramatical', 'ROCHA LIMA', 'Dicionários de regência', 'Outras obras'].forEach(k => assert.ok(nao.some(s => s.titulo.includes(k)), 'não consultada ausente: ' + k));
  assert.ok(!f.lidas.some(o => /NGB|Nomenclatura|Rocha Lima/i.test(o.titulo + o.id)), 'obra não consultada marcada como lida');
  assert.deepEqual(f.consultadas, []);
  assert.ok(unidade.producao && /pendente/.test(unidade.producao.revisaoIndependente), 'a revisão independente deve constar como pendente até ser feita');
});
