// Qualidade e integridade da unidade-piloto "Acentuação gráfica" (Língua Portuguesa, item 1.1). Roda sem navegador e sem rede.
// Cobre: vínculo com o edital (sem alterá-lo), estrutura pedagógica pedida, coerência das regras (motor independente),
// conferência da grafia no VOLP (evidência em verificacao-volp.json), exercícios com gabarito comentado e origem autoral.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..', '..'), DIR = path.join(RAIZ, 'data/programa/aulas/lp-acentuacao');
const ler = f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const M = require('../../scripts/aulas/motor-acentuacao');
const unidade = ler('unidade.json'), indice = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/programa/aulas/index.json'), 'utf8')), verif = ler('verificacao-volp.json');
const aulas = Object.fromEntries(unidade.aulas.map(a => [a.id, ler(a.arquivo)]));
const programa = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/programa/cacd-2026.json'), 'utf8'));
const no = id => { let ach = null; (function v(ns) { for (const n of ns) { if (n.id === id) ach = n; if (n.k) v(n.k); } })(programa.disciplinas.find(d => d.id === id.split('.')[0]).segmentos.flatMap(s => s.eixos)); return ach; };
const blocos = () => Object.values(aulas).flatMap(a => (a.secoes || []).flatMap(s => s.blocos.map(b => ({ b, aula: a.id }))));
const textos = obj => { const t = []; (function v(x) { if (typeof x === 'string') t.push(x); else if (Array.isArray(x)) x.forEach(v); else if (x && typeof x === 'object') Object.values(x).forEach(v); })(obj); return t; };

test('o programa oficial do edital NÃO foi alterado (SHA-256 de data/programa/cacd-2026.json fixado)', () => {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(RAIZ, 'data/programa/cacd-2026.json'))).digest('hex'), 'ba8a40dfc2d2c4bbe98f34573c146d5e84d157294d200e2a2bbee450c85afec3', 'se o programa mudou de propósito (nova retificação), atualize este hash e reveja o vínculo');
});

test('vínculo: a unidade aponta para o item oficial 1.1 de Língua Portuguesa, com o texto LITERAL do edital', () => {
  const v = unidade.vinculo, item = no(v.itemOficial), d1 = no(v.desdobramento);
  assert.equal(unidade.disciplina, 'lp'); assert.equal(v.itemOficial, 'lp.1.1'); assert.equal(v.numero, item.n); assert.equal(v.textoOficial, item.t);
  assert.equal(d1.d, true); assert.equal(d1.t, v.desdobramentoTexto); assert.match(d1.t, /acentuação/); assert.equal(v.recorte, 'acentuação gráfica'); assert.match(v.aviso, /somente a acentuação gráfica/);
  assert.deepEqual(indice.unidades, [{ id: 'lp-acentuacao', disciplina: 'lp', titulo: 'Acentuação gráfica', itemOficial: 'lp.1.1', desdobramento: 'lp.1.1.d1', arquivo: 'lp-acentuacao/unidade.json' }]);
});

test('estrutura pedida: introdução, pré-requisitos, regras, exceções, erros, resumo, exercícios e revisão ativa, na ordem pedagógica', () => {
  const t = unidade.aulas.map(a => a.titulo);
  assert.equal(unidade.aulas.length, 14); assert.deepEqual(unidade.aulas.map(a => a.tipo), ['aula', 'aula', 'aula', 'aula', 'aula', 'aula', 'aula', 'aula', 'aula', 'aula', 'aula', 'resumo', 'exercicios', 'revisao']);
  const quer = [/^Introdução/, /sílabas e encontros vocálicos/, /sílaba tônica e classificação/, /Proparoxítonas/, /^Paroxítonas/, /Oxítonas e monossílabos tônicos/, /Ditongos abertos/, /^Hiatos/, /Acentos diferenciais/, /Acordo Ortográfico/, /Exceções, casos especiais e erros frequentes/, /Resumo de revisão/, /^Exercícios/, /^Revisão ativa/];
  quer.forEach((re, i) => assert.match(t[i], re, 'aula ' + (i + 1)));
  assert.deepEqual(unidade.grupos.flatMap(g => g.ids), unidade.aulas.map(a => a.id)); assert.ok(unidade.aulas.every(a => a.tempoMin >= 10 && fs.existsSync(path.join(DIR, a.arquivo))));
});

test('cada aula tem título, objetivos e seções com blocos de tipos conhecidos, tabelas coerentes e texto sem HTML nem marcação quebrada', () => {
  const TIPOS = new Set(['p', 'h', 'lista', 'def', 'tabela', 'palavras', 'regra', 'resolvido', 'pense', 'erros', 'cartoes', 'atividade', 'atencao', 'alerta', 'pegadinha', 'aviso', 'fonte', 'divergencia']);
  for (const [id, a] of Object.entries(aulas)) {
    assert.equal(a.id, id); assert.ok(a.titulo.length > 5 && a.objetivos.length >= 3, id);
    if (a.tipo === 'exercicios') continue;
    const ids = new Set(); a.secoes.forEach(s => { assert.ok(!ids.has(s.id), id + ': seção duplicada ' + s.id); ids.add(s.id); assert.ok(s.titulo && s.blocos.length, id + '/' + s.id); });
    a.secoes.forEach(s => s.blocos.forEach(b => {
      assert.ok(TIPOS.has(b.t), `${id}: tipo de bloco desconhecido ${b.t}`);
      if (b.t === 'tabela') b.linhas.forEach(l => assert.equal(l.length, b.cab.length, `${id}: linha de tabela com ${l.length} colunas (cabeçalho ${b.cab.length}): ${l[0]}`));
      if (b.t === 'pense') assert.ok(b.q && b.a); if (b.t === 'resolvido') assert.ok(b.passos.length >= 3 && b.resposta && b.titulo);
      if (b.t === 'regra') assert.ok(b.titulo && b.cond && ((b.ex || []).length || (b.nao || []).length), id + ': regra sem exemplos');
    }));
    textos(a).forEach(s => { assert.ok(!/<\/?[a-z]/i.test(s), id + ': HTML no texto: ' + s.slice(0, 60)); assert.equal((s.match(/\*/g) || []).length % 2, 0, id + ': asteriscos desbalanceados: ' + s.slice(0, 80)); });
  }
});

test('o conteúdo cobre cada item pedido: acento tônico × gráfico, pré-requisitos, todas as regras, Acordo, exceções, erros, resumo', () => {
  const t = textos(aulas).join(' ').toLowerCase();
  ['acento tônico', 'acento gráfico', 'separação', 'sílaba tônica', 'oxítona', 'paroxítona', 'proparoxítona', 'monossílabo', 'ditongo', 'tritongo', 'hiato', 'ditongos abertos', 'acento diferencial', 'acordo ortográfico', 'decreto nº 6.583', 'volp', 'trema', 'pôr', 'pôde', 'têm', 'proparoxítonas aparentes', 'regra de ouro'].forEach(k => assert.ok(t.includes(k), 'faltou: ' + k));
  const ex = aulas.a13; assert.deepEqual(ex.niveis.map(n => n.id), ['basico', 'intermediario', 'avancado', 'cacd']);
  assert.ok(aulas.a14.secoes.some(s => s.blocos.some(b => b.t === 'cartoes' && b.itens.length >= 20)) && aulas.a14.secoes.some(s => s.blocos.some(b => b.t === 'atividade')) && /espaçada/i.test(textos(aulas.a14).join(' ')));
});

test('só citações de Bases do Acordo que tratam de acentuação (VII a XIV)', () => {
  const romanos = new Set(); textos(aulas).join(' ').replace(/Bases?\s+((?:[IVX]+)(?:\s*(?:,|e|a)\s*[IVX]+)*)/g, (_, x) => { x.match(/[IVX]+/g).forEach(r => romanos.add(r)); return ''; });
  const ok = new Set(['VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV']); [...romanos].forEach(r => assert.ok(ok.has(r), 'Base fora do escopo: ' + r));
  assert.ok(romanos.size >= 6);
});

test('todas as palavras de exemplo estão coerentes com as regras (motor independente: sílabas, tônica e acento exigido)', () => {
  let n = 0; for (const [id, a] of Object.entries(aulas)) { const itens = []; (a.secoes || []).forEach(s => M.coletarItens(s.blocos, itens, id)); for (const { item } of itens) { n++; const r = M.julgar(item); assert.ok(r.ok, `${id}: ${item} → o motor ${r.precisa ? 'exige' : 'não exige'} acento (${r.regra}), a grafia ${r.tem ? 'tem' : 'não tem'}`); } }
  assert.ok(n > 600, 'palavras conferidas: ' + n);
});
test('o motor reprova grafias erradas (ele não é um carimbo)', () => {
  ['idéia|i-DÉI-a', 'publico|PÚ-bli-co', 'util|Ú-til', 'raíz|ra-ÍZ', 'caiu|ca-ÍU', 'cafe|ca-FÉ', 'orgão|ÓR-gão|x', 'voo|VÔ-o'].forEach(i => { try { assert.equal(M.julgar(i).ok, false, i); } catch (e) { if (/não foi|marque|sílabas/.test(e.message)) return; throw e; } });
  assert.equal(M.julgar('ideia|i-DEI-a').ok, true); assert.equal(M.julgar('útil|Ú-til').ok, true);
});

test('VOLP: toda grafia estruturada e toda grafia "certa" das aulas foi conferida (nenhuma ausente); as grafias "erradas" não constam do VOLP', () => {
  const palavras = new Set(); for (const [id, a] of Object.entries(aulas)) { const it = []; (a.secoes || []).forEach(s => M.coletarItens(s.blocos, it, id)); it.forEach(({ item }) => palavras.add(item.split('|')[0])); (a.secoes || []).forEach(s => s.blocos.forEach(b => { (b.verificar || []).forEach(p => palavras.add(p)); if (b.t === 'erros') b.itens.forEach(i => palavras.add(i.c)); })); (a.exercicios || []).forEach(q => (q.ver || []).forEach(p => palavras.add(p))); (a.grupos || []).forEach(g => (g.ver || []).forEach(p => palavras.add(p))); }
  const faltam = [...palavras].filter(p => !verif.palavras[p]); assert.deepEqual(faltam, [], 'palavras sem conferência (rode scripts/aulas/verificar-volp.js): ' + faltam.join(', '));
  const ausentes = Object.entries(verif.palavras).filter(([, v]) => v.estado === 'ausente').map(([k]) => k); assert.deepEqual(ausentes, []);
  assert.ok(verif.contagem.verbete > 350); assert.match(verif.consultadoEm, /^\d{4}-\d\d-\d\d$/); assert.ok(verif.consultadoEm >= '2026-12-01', 'consultadoEm anterior à produção da unidade: ' + verif.consultadoEm);
  const homografas = new Set(); blocos().forEach(({ b }) => { if (b.t === 'erros') b.itens.forEach(i => { if (i.h) homografas.add(i.e); }); });
  for (const [e, v] of Object.entries(verif.incorretas)) assert.equal(v.estado === 'presente-no-volp', homografas.has(e), `"${e}": grafia errada ${v.estado}; só pode constar do VOLP se for outra palavra (campo h)`);
  const errados = []; blocos().forEach(({ b }) => { if (b.t === 'erros') b.itens.forEach(i => errados.push(i.e)); }); errados.forEach(e => assert.ok(verif.incorretas[e], 'erro sem conferência: ' + e));
});

test('fontes: consultadas com URL e SHA-256, referências indicadas marcadas como não consultadas, divergências e limitações registradas', () => {
  const f = unidade.fontes; assert.ok(f.consultadas.length >= 5);
  f.consultadas.forEach(s => { assert.match(s.url, /^https:\/\//); assert.ok(s.titulo && s.uso); if (/\.pdf$/.test(s.url)) assert.match(s.sha256, /^[0-9a-f]{64}$/, s.titulo); });
  assert.ok(f.consultadas.some(s => /Decreto nº 6\.583/.test(s.titulo)) && f.consultadas.some(s => /Acordo Ortográfico/.test(s.titulo)) && f.consultadas.some(s => /VOLP/.test(s.titulo)));
  assert.ok(f.consultadas.some(s => /7\.875/.test(s.titulo)) && f.consultadas.some(s => /6\.586/.test(s.titulo)), 'Decretos 7.875/2012 e 6.586/2008 citados');
  assert.ok(!JSON.stringify(unidade).match(/wikip/i), 'sem Wikipédia'); assert.ok(f.consultadas.every(s => /camara\.leg\.br|academia\.org\.br/i.test(s.url)), 'só fontes oficiais');
  assert.ok(Array.isArray(f.pendencias) && f.pendencias.length >= 1, 'pendências registradas');
  f.indicadas.forEach(s => assert.match(s.nota, /Não foi consultada/)); assert.ok(f.divergencias.length >= 5 && /oficial do Cebraspe/.test(f.limitacoes));
  assert.equal(f.verificacao, 'verificacao-volp.json');
});

test('exercícios: 4 níveis, gabarito comentado em todos, origem autoral declarada e gabaritos equilibrados', () => {
  const ex = aulas.a13, ids = new Set(), por = n => ex.exercicios.filter(q => q.nivel === n);
  assert.ok(por('basico').length >= 12 && por('intermediario').length >= 12 && por('avancado').length >= 10 && ex.grupos.filter(g => g.nivel === 'cacd').length >= 6);
  for (const q of ex.exercicios) {
    assert.ok(!ids.has(q.id), 'id duplicado ' + q.id); ids.add(q.id); assert.ok(q.exp && q.exp.length >= 40, q.id + ': explicação curta');
    if (q.tipo === 'me') { assert.ok(q.alt.length >= 4 && q.alt.length <= 5 && new Set(q.alt).size === q.alt.length, q.id); assert.ok(/^[A-E]$/.test(q.gab) && q.gab.charCodeAt(0) - 65 < q.alt.length, q.id); } else { assert.equal(q.tipo, 'ce'); assert.ok(['C', 'E'].includes(q.gab), q.id); }
  }
  for (const g of ex.grupos) { assert.ok(g.cmd && g.texto && g.itens.length >= 3, g.id); g.itens.forEach(i => assert.ok(['C', 'E'].includes(i.gab) && i.exp.length >= 40 && i.x, g.id)); }
  const me = ex.exercicios.filter(q => q.tipo === 'me'), cont = {}; me.forEach(q => { cont[q.gab] = (cont[q.gab] || 0) + 1; });
  assert.ok(Math.max(...Object.values(cont)) <= Math.ceil(me.length * 0.35), 'gabarito concentrado em uma letra: ' + JSON.stringify(cont)); assert.ok(['A', 'B', 'C', 'D'].every(l => cont[l] >= 5), JSON.stringify(cont));
  const ce = ex.grupos.flatMap(g => g.itens), certos = ce.filter(i => i.gab === 'C').length; assert.ok(certos >= ce.length * 0.4 && certos <= ce.length * 0.6, `certo/errado desequilibrado: ${certos}/${ce.length}`);
  assert.match(ex.origem, /autorais/); assert.match(ex.origem, /Nenhuma é questão oficial do Cebraspe/);
  const fora = []; textos({ ex: ex.exercicios, g: ex.grupos }).forEach(s => { if (/cebraspe|cespe|cacd\s*20\d\d|prova de 20\d\d/i.test(s)) fora.push(s.slice(0, 70)); }); assert.deepEqual(fora, [], 'nenhuma questão pode se apresentar como oficial');
});
test('as explicações dos exercícios não dependem de letras de alternativas (que mudam se a ordem mudar)', () => {
  aulas.a13.exercicios.filter(q => q.tipo === 'me').forEach(q => assert.ok(!/\([A-E]\)|alternativa [A-E]\b|opção [A-E]\b/.test(q.exp), q.id));
});
test('a unidade não cria sistema paralelo de progresso (nenhuma chave nova em config/backup)', () => {
  const cfg = fs.readFileSync(path.join(RAIZ, 'js/config.js'), 'utf8'), aulasJs = fs.readFileSync(path.join(RAIZ, 'js/aulas.js'), 'utf8');
  assert.ok(!/aulas_progresso|diplo_aulas/.test(cfg + aulasJs)); assert.match(aulasJs, /'aula:' \+ u \+ ':' \+ a/); assert.ok(!/\bsave\(\s*['"]/.test(aulasJs), 'aulas.js não deve gravar chaves próprias');
  assert.match(cfg, /'chancelaria_aula_ultima'/); assert.ok(!/CLOUD_KEYS[\s\S]{0,900}chancelaria_aula_ultima/.test(cfg.split('const LOCAL_ONLY_KEYS')[0]), 'a última aula é local ao aparelho');
});

// ---- Manutenção da unidade (remissões, pistas, banca, recorte) ----
const REMISSAO = /Aula (\d+), seç(?:ão|ões) (\d+(?:(?:,| e) ?\d+)*)/g;
const todosOsComentarios = () => [...aulas.a13.exercicios.map(q => ({ id: q.id, exp: q.exp, me: q.tipo === 'me' })), ...aulas.a13.grupos.flatMap(g => g.itens.map((i, k) => ({ id: g.id + '.' + (k + 1), exp: i.exp, me: false })))];
test('todo comentário de gabarito traz a remissão "(Aula N, seção M)" e a aula e a seção existem de fato', () => {
  const itens = todosOsComentarios(); assert.equal(itens.length, aulas.a13.exercicios.length + aulas.a13.grupos.reduce((n, g) => n + g.itens.length, 0));
  const nSecoes = Object.fromEntries(unidade.aulas.map((a, i) => [i + 1, (aulas[a.id].secoes || []).length]));
  for (const { id, exp } of itens) {
    const ach = [...exp.matchAll(REMISSAO)]; assert.ok(ach.length >= 1, id + ': comentário sem remissão "Aula N, seção M"');
    for (const [, n, secs] of ach) { assert.ok(nSecoes[n] > 0, `${id}: Aula ${n} não existe ou não tem seções`); secs.match(/\d+/g).forEach(m => assert.ok(+m >= 1 && +m <= nSecoes[n], `${id}: Aula ${n} não tem a seção ${m} (tem ${nSecoes[n]})`)); }
  }
});
test('pistas artificiais de comprimento: a alternativa certa não se destaca pelo tamanho; nos blocos, os itens Certo não são sistematicamente mais longos', () => {
  const me = aulas.a13.exercicios.filter(q => q.tipo === 'me'), mediana = v => { const o = [...v].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };
  let maisLonga = 0, maxRazao = 0; for (const q of me) { const L = q.alt.map(t => t.length), i = q.gab.charCodeAt(0) - 65, outras = L.filter((_, k) => k !== i); if (L[i] > Math.max(...outras)) maisLonga++; maxRazao = Math.max(maxRazao, L[i] / mediana(outras)); }
  assert.ok(maisLonga <= Math.ceil(me.length * 0.35), `a certa é a mais longa em ${maisLonga} de ${me.length} itens`); assert.ok(maxRazao <= 1.6, 'razão certa/mediana das erradas: ' + maxRazao.toFixed(2));
  const g = aulas.a13.grupos, media = v => v.reduce((a, b) => a + b, 0) / v.length, tam = c => g.flatMap(b => b.itens.filter(i => i.gab === c).map(i => i.x.length));
  assert.ok(media(tam('C')) <= media(tam('E')) * 1.2, `itens Certo (média ${media(tam('C')).toFixed(1)}) bem mais longos que Errado (${media(tam('E')).toFixed(1)})`);
  const maisLongoCerto = g.filter(b => { const L = b.itens.map(i => i.x.length); return b.itens[L.indexOf(Math.max(...L))].gab === 'C'; }).length; assert.ok(maisLongoCerto <= 5, `o item mais longo é Certo em ${maisLongoCerto} de ${g.length} blocos`);
});
test('nenhuma afirmação sobre banca ou prova nas aulas (fora da lista branca mínima de a13.origem, a13.niveis e unidade.json)', () => {
  const AVISO_A10 = /concursos, bancas\): esse alcance \*\*não foi verificado\*\*/;   // única exceção: ressalva de que o alcance dos decretos NÃO foi verificado (não afirma nada sobre a banca)
  const RE = /banca|nas provas|costuma cobrar|mais cobrad|muito cobrad|cai muito|o mesmo usado pela/i, achados = [];
  for (const [id, a] of Object.entries(aulas)) { const copia = id === 'a13' ? { ...a, origem: undefined, niveis: undefined } : a; textos(copia).forEach(t => { if (RE.test(t.replace(AVISO_A10, ''))) achados.push(id + ': ' + t.slice(0, 90)); }); }
  assert.deepEqual(achados, [], 'afirmação sobre a banca fora da lista branca');
  assert.ok(RE.test(aulas.a13.origem), 'a lista branca de a13.origem deveria ainda conter a declaração de que não é questão oficial');
});
test('a13.origem declara que as questões de cinco alternativas não correspondem ao formato de 1ª fase', () => {
  assert.match(aulas.a13.origem, /cinco alternativas/); assert.match(aulas.a13.origem, /não correspondem ao formato de 1ª fase/);
  assert.ok(aulas.a13.exercicios.filter(q => q.tipo === 'me' && q.alt.length === 5).length >= 1);
});
test('Base XII (crase) fora do recorte, registrada em unidade.json com o destino Morfossintaxe (lp.1.2)', () => {
  const t = textos(unidade).join(' '); assert.match(t, /Base XII[^.]*(fora do recorte|não é ensinada)/); assert.match(t, /Morfossintaxe[^.]*lp\.1\.2|lp\.1\.2[^.]*Morfossintaxe/);
  assert.ok(!/Base XII/.test(textos(aulas.a01).join(' ')) || /Morfossintaxe/.test(textos(aulas.a01).join(' ')), 'a01 cita a Base XII sem apontar para Morfossintaxe');
});
test('o plural em -m não é generalizado: "oxítonas em -m" só aparece como "-em"', () => {
  const ruins = textos(aulas).filter(s => /oxítonas? (?:terminadas )?em\s*\*?-?m\b/i.test(s) && !/-em/.test(s)); assert.deepEqual(ruins, []);
});
