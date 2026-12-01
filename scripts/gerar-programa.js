#!/usr/bin/env node
/* ==========================================================================
   gerar-programa.js — transforma a TRANSCRIÇÃO LITERAL do Anexo III do edital do CACD 2026
   (data/programa/fonte/anexo-iii-cacd-2026.txt) na árvore curricular data/programa/cacd-2026.json.

   Nada é escrito à mão no JSON: a árvore sai da numeração do próprio edital.
     node scripts/gerar-programa.js            gera data/programa/cacd-2026.json
     node scripts/gerar-programa.js --check    falha se o JSON versionado não for exatamente o que a fonte gera

   Dois tipos de nó:
     • OFICIAL  — item numerado do edital (n = numeração do edital, t = texto literal, sem alteração).
     • DESDOBRAMENTO (d:true) — organização PEDAGÓGICA, não texto oficial: um trecho literal do item oficial que lista
       assuntos distintos (frases, itens separados por ";" ou por vírgulas depois de ":"). O texto é sempre uma
       subsequência literal do item oficial — nada é acrescentado.
   Níveis: 1 eixo temático · 2 assunto · 3 subassunto · 4 tópico específico (um desdobramento fica um nível abaixo do item).
   ========================================================================== */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
const FONTE = path.join(RAIZ, 'data', 'programa', 'fonte', 'anexo-iii-cacd-2026.txt');
const SAIDA = path.join(RAIZ, 'data', 'programa', 'cacd-2026.json');

const DISCIPLINAS = [   // ordem e identificação; o texto do cabeçalho tem de existir na fonte
  { id: 'lp',  nome: 'Língua Portuguesa',      cab: 'LÍNGUA PORTUGUESA (Primeira e Segunda Fases):', fases: [1, 2], cor: '#D8BD86' },
  { id: 'li',  nome: 'Língua Inglesa',         cab: 'LÍNGUA INGLESA (Primeira e Segunda Fases):',     fases: [1, 2], cor: '#8EA9E6' },
  { id: 'hb',  nome: 'História do Brasil',     cab: 'HISTÓRIA DO BRASIL (Primeira e Segunda Fases):', fases: [1, 2], cor: '#E0A06A' },
  { id: 'hm',  nome: 'História Mundial',       cab: 'HISTÓRIA MUNDIAL (Primeira Fase):',              fases: [1],    cor: '#B58FD6' },
  { id: 'geo', nome: 'Geografia',              cab: 'GEOGRAFIA (Primeira e Segunda Fases):',          fases: [1, 2], cor: '#6FCBA3' },
  { id: 'pi',  nome: 'Política Internacional', cab: 'POLÍTICA INTERNACIONAL (Primeira e Segunda Fases):', fases: [1, 2], cor: '#7FC4D6' },
  { id: 'eco', nome: 'Economia',               cab: 'ECONOMIA (Primeira e Segunda Fases):',           fases: [1, 2], cor: '#D9A84E' },
  { id: 'dir', nome: 'Direito',                cab: 'DIREITO (Primeira e Segunda Fases):',            fases: [1, 2], cor: '#E58A8A' },
  { id: 'esp', nome: 'Língua Espanhola',       cab: 'LÍNGUA ESPANHOLA (Segunda Fase):',               fases: [2],    cor: '#E6B34F', adicional: true },
  { id: 'fra', nome: 'Língua Francesa',        cab: 'LÍNGUA FRANCESA (Segunda Fase):',                fases: [2],    cor: '#7D9BE0', adicional: true }
];

const ABREV = /\b(art|arts|nº|n|inc|Dr|Sr|Sra|p|pp|cf|ex)\.$/i;
const MAIUSC = '[A-ZÀ-ÚÇ“"]';

/* ---- 1. quebra o texto de uma disciplina em itens numerados, validando a sequência ---- */
function tokens(corpo) {
  // candidatos: número (com pontos) seguido de espaço e letra maiúscula/aspas, no início ou depois de espaço
  const re = new RegExp(`(?:^|(?<=\\s))(\\d+(?:\\.\\d+)*\\.?)\\s+(?=${MAIUSC})`, 'g'), cand = []; let m;
  while ((m = re.exec(corpo))) cand.push({ lit: m[1], num: m[1].replace(/\.$/, ''), ini: m.index, fim: m.index + m[0].length });
  return cand;
}
function proximos(atual) {   // números aceitáveis depois de "atual" (filho, irmão, irmão de um ancestral)
  const p = atual ? atual.split('.').map(Number) : [0], out = [];
  if (atual) out.push([...p, 1].join('.'));
  for (let i = p.length; i >= 1; i--) out.push([...p.slice(0, i - 1), p[i - 1] + 1].join('.'));
  return out;
}
function itens(corpo, rotulo) {
  const cand = tokens(corpo), sel = []; let atual = null;
  for (const c of cand) {
    const ok = atual === null ? c.num === '1' : proximos(atual).includes(c.num);
    if (ok) { sel.push(c); atual = c.num; }
  }
  if (!sel.length) throw new Error(rotulo + ': nenhum item numerado');
  if (corpo.slice(0, sel[0].ini).trim()) throw new Error(rotulo + ': texto antes do item 1: «' + corpo.slice(0, sel[0].ini) + '»');
  return sel.map((c, i) => ({ n: c.num, nl: c.lit, t: corpo.slice(c.fim, i + 1 < sel.length ? sel[i + 1].ini : corpo.length).trim() }));
}

/* ---- 2. árvore pela numeração ---- */
function arvore(lista, prefixo) {
  const raiz = [], mapa = {};
  for (const it of lista) {
    const no = { id: prefixo + '.' + it.n, n: it.n, t: it.t }; if (it.nl !== it.n) no.nl = it.nl;
    const pai = it.n.includes('.') ? mapa[it.n.slice(0, it.n.lastIndexOf('.'))] : null;
    if (it.n.includes('.') && !pai) throw new Error(prefixo + ': item ' + it.n + ' sem pai ' + it.n.slice(0, it.n.lastIndexOf('.')));
    (pai ? (pai.k = pai.k || []) : raiz).push(no); mapa[it.n] = no;
  }
  return raiz;
}

/* ---- 3. desdobramento pedagógico: só trechos LITERAIS do próprio item ---- */
function fraseDe(t) {   // separa frases terminadas em ponto (sem cortar abreviações como "art. 4º")
  const out = []; let ini = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '.' && /\s/.test(t[i + 1] || '') && new RegExp('^\\s+' + MAIUSC).test(t.slice(i + 1, i + 3)) && !ABREV.test(t.slice(Math.max(0, i - 6), i + 1))) { out.push(t.slice(ini, i + 1).trim()); ini = i + 1; }
  }
  if (t.slice(ini).trim()) out.push(t.slice(ini).trim());
  return out;
}
function divideTopo(s, sep) {   // divide por sep fora de parênteses/aspas
  const out = []; let nivel = 0, ini = 0, asp = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') nivel++; else if (ch === ')') nivel = Math.max(0, nivel - 1);
    else if (ch === '“') asp = true; else if (ch === '”') asp = false;
    else if (ch === sep && !nivel && !asp) { out.push(s.slice(ini, i)); ini = i + 1; }
  }
  out.push(s.slice(ini)); return out.map(x => x.trim()).filter(Boolean);
}
const limpa = s => s.replace(/[.;,\s]+$/, '').trim();
/* Listas por vírgula depois de ":" só são desdobradas nos itens abaixo (conferidos um a um). Em outros itens a vírgula
   pode ser parte do assunto — por exemplo hb.5.5 "vida acadêmica, científica e literária" — e dividi-los distorceria o edital. */
const LISTAS_POR_VIRGULA = ['lp.2.3.1', 'lp.2.3.2', 'hm.6.3', 'pi.1', 'pi.7', 'dir.3', 'dir.4'];
function desdobrar(t, id) {
  const frases = fraseDe(t);
  if (frases.length > 1) return frases.map(limpa);                                        // vários assuntos em frases separadas
  const f = frases[0], dp = f.indexOf(': ');
  const base = dp >= 0 ? f.slice(dp + 2) : f;
  const ponto = divideTopo(base, ';');
  if (ponto.length > 1) return ponto.map(limpa);                                          // itens separados por ";"
  if (dp >= 0 && LISTAS_POR_VIRGULA.includes(id)) { const vir = divideTopo(base.replace(/\.$/, ''), ','); if (vir.length > 2) return vir.map(limpa); }   // lista depois de ":" (3 itens ou mais)
  return null;
}
function desdobramentos(no) {
  if (no.k) { no.k.forEach(desdobramentos); return; }                                      // só as folhas oficiais
  const partes = desdobrar(no.t, no.id); if (!partes) return;
  no.k = partes.map((t, i) => ({ id: no.id + '.d' + (i + 1), d: true, t }));
}

/* ---- 4. leitura da fonte ---- */
function ler() {
  const bruto = fs.readFileSync(FONTE, 'utf8'), blocos = bruto.split(/\n\n+/).map(b => b.trim()).filter(Boolean);
  const habilidades = blocos[1].split('\n').filter(l => /^1\.\d /.test(l)).map(l => ({ n: l.split(' ')[0], t: l.slice(l.indexOf(' ') + 1) }));
  const disc = DISCIPLINAS.map((d, ordem) => {
    const bloco = blocos.find(b => b.startsWith(d.cab)); if (!bloco) throw new Error('cabeçalho não encontrado: ' + d.cab);
    const corpo = bloco.slice(d.cab.length).trim(), seg = [];
    if (d.id === 'li') {   // Inglês: numeração própria em cada fase
      const i1 = corpo.indexOf('Primeira Fase:'), i2 = corpo.indexOf('Segunda Fase:');
      if (i1 !== 0 || i2 < 0) throw new Error('Língua Inglesa: marcadores de fase não encontrados');
      seg.push({ pre: 'f1', fases: [1], itens: itens(corpo.slice('Primeira Fase:'.length, i2).trim(), 'li/1ª fase') });
      seg.push({ pre: 'f2', fases: [2], itens: itens(corpo.slice(i2 + 'Segunda Fase:'.length).trim(), 'li/2ª fase') });
    } else seg.push({ pre: null, fases: d.fases, itens: itens(corpo, d.id) });
    const segmentos = seg.map(s => { const eixos = arvore(s.itens, d.id + (s.pre ? '.' + s.pre : '')); eixos.forEach(desdobramentos); return Object.assign({ fases: s.fases }, s.pre ? { rotulo: s.fases[0] + 'ª fase' } : {}, { eixos }); });
    const o = { id: d.id, ordem: ordem + 1, nome: d.nome, cabecalho: d.cab.replace(/:$/, ''), fases: d.fases, cor: d.cor, segmentos };
    if (d.adicional) o.adicional = true; return o;
  });
  return { bruto, habilidades, disc };
}

function gerar() {
  const { bruto, habilidades, disc } = ler();
  return {
    versao: 1,
    fonte: {
      documento: 'Edital nº 1, de 28 de janeiro de 2026 — Concurso Público de Admissão à Carreira de Diplomata (CACD)',
      anexo: 'Anexo III — Dos objetos de avaliação',
      orgao: 'Instituto Rio Branco (MRE); execução: Cebraspe',
      url: 'https://cdn.cebraspe.org.br/concursos/irbr_26_diplomacia/arquivos/0F832BA5F314E5ECB89C951F0212CD330DE6CC71ED33D3434909FE4A48653D3F.pdf',
      pdfSha256: '99817861f5d954c6187411a079bddd78b99e890cf9d134d17b4da45254c1dc6f', pdfPaginas: 64, pdfObtidoEm: '2026-12-01',
      transcricao: 'data/programa/fonte/anexo-iii-cacd-2026.txt', transcricaoSha256: crypto.createHash('sha256').update(bruto).digest('hex'),
      observacao: 'Transcrição literal do Anexo III extraída do Edital nº 1 original (28/01/2026). O Edital nº 2, de 10/02/2026, foi conferido: não alterou o Anexo III; o programa cadastrado permanece válido conforme a versão atualizada até essa retificação. Retificações posteriores ao Edital nº 2 não foram verificadas. A incidência por fase é a do cabeçalho de cada disciplina no edital (a Língua Inglesa traz itens próprios para cada fase).',
      retificacoes: [{
        documento: 'Edital nº 2, de 10 de fevereiro de 2026 — retificação do Edital nº 1',
        url: 'https://cdn.cebraspe.org.br/concursos/IRBR_26_DIPLOMACIA/arquivos/E446A80B75446EF806F1811398ACD7DD63343ADEEA56207EC7E253BA3C4A8F04.pdf',
        pdfSha256: 'b93497bd5a38702050bc6e42e297c34d74a852ee82ec0358b1e848c8888aac5c', pdfPaginas: 7, conferidoEm: '2026-12-01',
        alteracoes: ['retificação do subitem 6.2', 'inclusão do subitem 6.2.1', 'republicação do Anexo IV (critérios de avaliação e aplicação das provas da Segunda Fase)'],
        afetaAnexoIII: false,
        declaracao: 'permanecendo inalterados os demais itens e subitens do Edital nº 1'
      }]
    },
    niveis: ['Eixo temático', 'Assunto', 'Subassunto', 'Tópico específico'],
    habilidades,
    disciplinas: disc
  };
}

/* ---- utilitários exportados (usados pelos testes) ---- */
function remontar(disc) {   // devolve o texto "como no edital" a partir da árvore, só com nós OFICIAIS
  return disc.segmentos.map(s => {
    const partes = []; (function visita(nos) { for (const n of nos) { partes.push((n.nl || n.n) + ' ' + n.t); if (n.k && !n.k[0].d) visita(n.k); } })(s.eixos);
    return (s.rotulo ? (s.fases[0] === 1 ? 'Primeira Fase: ' : 'Segunda Fase: ') : '') + partes.join(' ');
  }).join(' ');
}
module.exports = { gerar, ler, remontar, DISCIPLINAS, LISTAS_POR_VIRGULA, FONTE, SAIDA, desdobrar, fraseDe };

if (require.main === module) {
  const json = JSON.stringify(gerar());
  const arquivo = json.replace(/\{"id":/g, '\n{"id":');   // um nó por linha: diffs legíveis
  if (process.argv.includes('--check')) {
    const atual = fs.existsSync(SAIDA) ? fs.readFileSync(SAIDA, 'utf8') : '';
    if (atual !== arquivo + '\n') { console.error('✗ data/programa/cacd-2026.json está diferente do que a transcrição gera. Rode: node scripts/gerar-programa.js'); process.exit(1); }
    console.log('✓ data/programa/cacd-2026.json corresponde exatamente à transcrição do Anexo III'); process.exit(0);
  }
  fs.writeFileSync(SAIDA, arquivo + '\n'); console.log('✓ gravado ' + path.relative(RAIZ, SAIDA) + ' (' + (arquivo.length / 1024).toFixed(1) + ' KB)');
}
