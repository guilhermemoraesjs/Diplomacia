// Fidelidade do PROGRAMA OFICIAL do CACD 2026 (data/programa/cacd-2026.json) ao Anexo III do edital.
// Roda com `npm run test:unit`, sem navegador. A fonte é a transcrição literal em data/programa/fonte/.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..', '..');
const programa = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/programa/cacd-2026.json'), 'utf8'));
const fonte = fs.readFileSync(path.join(RAIZ, 'data/programa/fonte/anexo-iii-cacd-2026.txt'), 'utf8');
const G = require('../../scripts/gerar-programa');
const D = id => programa.disciplinas.find(d => d.id === id);
const percorre = (nos, f, nivel = 1, pai = null) => { for (const n of nos) { f(n, nivel, pai); if (n.k) percorre(n.k, f, nivel + 1, n); } };
const todos = d => { const a = []; d.segmentos.forEach(s => percorre(s.eixos, (n, nivel, pai) => a.push({ n, nivel, pai, fases: s.fases }))); return a; };

// Contagens conferidas À MÃO no texto do edital (independentes do analisador).
const ESPERADO = {   // [eixos, itens oficiais numerados]
  lp: [2, 11], li: [4, 4], hb: [11, 62], hm: [8, 67], geo: [7, 30], pi: [19, 42], eco: [5, 109], dir: [35, 35], esp: [2, 2], fra: [2, 2]
};

test('o JSON versionado é exatamente o que a transcrição do Anexo III gera (e o hash da fonte confere)', () => {
  const gerado = JSON.stringify(G.gerar()).replace(/\{"id":/g, '\n{"id":') + '\n';
  assert.equal(fs.readFileSync(path.join(RAIZ, 'data/programa/cacd-2026.json'), 'utf8'), gerado);
  assert.equal(programa.fonte.transcricaoSha256, crypto.createHash('sha256').update(fonte).digest('hex'));
});

test('registra a fonte e a versão do edital utilizada', () => {
  const f = programa.fonte;
  assert.match(f.documento, /Edital nº 1, de 28 de janeiro de 2026/); assert.match(f.anexo, /Anexo III/); assert.match(f.url, /^https:\/\/cdn\.cebraspe\.org\.br\/.+\.pdf$/);
  assert.match(f.pdfSha256, /^[0-9a-f]{64}$/); assert.equal(f.pdfPaginas, 64);
  const r = f.retificacoes; assert.equal(r.length, 1); assert.match(r[0].documento, /Edital nº 2, de 10 de fevereiro de 2026/); assert.match(r[0].pdfSha256, /^[0-9a-f]{64}$/); assert.equal(r[0].pdfPaginas, 7);
  assert.deepEqual(r[0].alteracoes.map(a => a.split(' (')[0]), ['retificação do subitem 6.2', 'inclusão do subitem 6.2.1', 'republicação do Anexo IV']); assert.equal(r[0].afetaAnexoIII, false);
  assert.match(f.observacao, /Edital nº 1 original/); assert.match(f.observacao, /Edital nº 2, de 10\/02\/2026, foi conferido: não alterou o Anexo III/);
  assert.deepEqual(programa.niveis, ['Eixo temático', 'Assunto', 'Subassunto', 'Tópico específico']);
});

test('as nove opções curriculares estão presentes (Espanhol e Francês como alternativas de idioma adicional)', () => {
  assert.deepEqual(programa.disciplinas.map(d => d.nome), ['Língua Portuguesa', 'Língua Inglesa', 'História do Brasil', 'História Mundial', 'Geografia', 'Política Internacional', 'Economia', 'Direito', 'Língua Espanhola', 'Língua Francesa']);
  assert.deepEqual(programa.disciplinas.filter(d => d.adicional).map(d => d.id), ['esp', 'fra']);
  assert.equal(programa.disciplinas.filter(d => !d.adicional).length + 1, 9);   // 8 disciplinas + "Língua Espanhola ou Francesa"
});

test('incidência por fase: História Mundial só na 1ª; idioma adicional só na 2ª; as demais em ambas; Inglês com itens por fase', () => {
  assert.deepEqual(D('hm').fases, [1]); assert.deepEqual(D('esp').fases, [2]); assert.deepEqual(D('fra').fases, [2]);
  for (const id of ['lp', 'li', 'hb', 'geo', 'pi', 'eco', 'dir']) assert.deepEqual(D(id).fases, [1, 2], id);
  assert.deepEqual(D('li').segmentos.map(s => s.fases), [[1], [2]]);
  assert.deepEqual(D('li').segmentos[0].eixos.map(n => n.t.slice(0, 22)), ['Compreensão de textos ', 'Itens gramaticais rele']);
  assert.deepEqual(D('li').segmentos[1].eixos.map(n => n.t.slice(0, 16)), ['Redação em língu', 'Versão de um tex']);
  for (const d of programa.disciplinas) if (d.id !== 'li') assert.deepEqual(d.segmentos.map(s => s.fases), [d.fases], d.id);
  for (const d of programa.disciplinas) assert.equal(d.cabecalho.includes('Primeira e Segunda') ? 2 : 1, d.fases.length, d.id + ': fases ≠ cabeçalho do edital');
  assert.ok(!todos(D('hm')).some(x => x.fases.includes(2)), 'História Mundial não consta na 2ª fase');
});

test('cobertura: quantidade de eixos e de itens oficiais numerados confere com a contagem manual do edital', () => {
  for (const [id, [eixos, oficiais]] of Object.entries(ESPERADO)) {
    const d = D(id), t = todos(d).filter(x => !x.n.d);
    assert.equal(d.segmentos.reduce((a, s) => a + s.eixos.length, 0), eixos, id + ': eixos'); assert.equal(t.length, oficiais, id + ': itens oficiais');
  }
});

test('o texto reconstruído a partir da árvore é IDÊNTICO ao do edital (nenhum item perdido, alterado ou acrescentado)', () => {
  const blocos = fonte.split(/\n\n+/).map(b => b.trim());
  for (const d of programa.disciplinas) {
    const bloco = blocos.find(b => b.startsWith(d.cabecalho + ':')), corpo = bloco.slice(d.cabecalho.length + 1).trim();
    assert.equal(G.remontar(d), corpo, d.id);
  }
});

test('nenhum texto engole um item numerado vizinho (sem "2.3.4 Texto" escondido dentro de outro item)', () => {
  for (const d of programa.disciplinas) for (const { n } of todos(d)) assert.ok(!/(^|\s)\d+(\.\d+)+\.?\s+[A-ZÀ-Ú“"]/.test(n.t), `${n.id}: «${n.t.slice(0, 80)}»`);
});

test('numeração e hierarquia: ids únicos; filhos numerados dentro do pai; irmãos consecutivos desde 1', () => {
  const ids = new Set();
  for (const d of programa.disciplinas) {
    for (const s of d.segmentos) {
      const confere = (nos, prefixo) => nos.filter(n => !n.d).forEach((n, i, a) => {
        assert.ok(!ids.has(n.id), 'id duplicado ' + n.id); ids.add(n.id);
        assert.equal(n.n, prefixo ? prefixo + '.' + (i + 1) : String(i + 1), n.id + ': sequência dos irmãos');
        if (n.k && !n.k[0].d) confere(n.k, n.n);
      });
      confere(s.eixos, '');
    }
    for (const { n, nivel } of todos(d)) assert.ok(nivel <= 4, n.id + ' excede 4 níveis');
  }
  assert.ok(ids.size === 364, 'total de itens oficiais: ' + ids.size);
});

test('o "3.4." do edital (ponto extra na Política Internacional) é preservado como está', () => {
  const n = todos(D('pi')).find(x => x.n.id === 'pi.3.4').n; assert.equal(n.nl, '3.4.'); assert.match(n.t, /^As iniciativas de integração física/);
});

test('desdobramentos pedagógicos: marcados (d:true), só em folhas oficiais, e são trechos LITERAIS do item oficial', () => {
  let total = 0;
  for (const d of programa.disciplinas) for (const { n, pai } of todos(d)) {
    if (!n.d) { if (n.k && n.k[0].d) assert.ok(n.k.every(x => x.d && !x.k), n.id + ': mistura de oficiais e desdobramentos'); continue; }
    total++; assert.ok(pai && !pai.d, n.id + ': desdobramento sem item oficial'); assert.ok(!n.n && !n.nl, n.id + ': desdobramento não tem numeração');
    assert.ok(pai.t.includes(n.t), `${n.id}: «${n.t}» não é trecho literal de «${pai.t}»`);
  }
  assert.equal(total, programa.disciplinas.reduce((a, d) => a + todos(d).filter(x => x.n.d).length, 0)); assert.ok(total > 150);
});

test('desdobramentos: listas por vírgula só nos itens conferidos (hb.5.5 permanece íntegro)', () => {
  assert.deepEqual(G.LISTAS_POR_VIRGULA, ['lp.2.3.1', 'lp.2.3.2', 'hm.6.3', 'pi.1', 'pi.7', 'dir.3', 'dir.4']);
  const hb55 = todos(D('hb')).find(x => x.n.id === 'hb.5.5').n; assert.equal(hb55.k, undefined);
  const lp231 = todos(D('lp')).find(x => x.n.id === 'lp.2.3.1').n; assert.equal(lp231.k.length, 8);
});

test('Direito: os 35 itens do edital, cada frase de um item vira um desdobramento individual', () => {
  const d = D('dir'), eixos = d.segmentos[0].eixos; assert.equal(eixos.length, 35);
  const d9 = eixos[8]; assert.deepEqual(d9.k.map(x => x.t), ['Administração Pública no Brasil', 'Princípios constitucionais da administração pública e dos servidores públicos', 'Estrutura da Administração Pública Federal', 'Atos administrativos', 'Processo e procedimento administrativo']);
  assert.equal(eixos[15].k, undefined, 'item 16 (art. 4º CF/1988) não deve ser cortado em "art."'); assert.match(eixos[15].t, /art\. 4º CF\/1988/);
  assert.match(eixos[12].t, /Lei nº 11\.440\/2006/);
});

test('habilidades do Anexo III (itens 1.1 e 1.2) registradas literalmente', () => {
  assert.equal(programa.habilidades.length, 2); assert.equal(programa.habilidades[1].t, 'Cada questão das provas poderá contemplar mais de um objeto de avaliação.');
});
