#!/usr/bin/env node
/* ==========================================================================
   verificar-volp.js — confere, no VOLP online da Academia Brasileira de Letras, a grafia das palavras usadas nas aulas.
     node scripts/aulas/verificar-volp.js <unidade> [--texto acordo=<arquivo>] [--texto nota=<arquivo>]
   Lê as aulas de data/programa/aulas/<unidade>/aNN.json, junta as palavras "estruturadas" (blocos "palavras"/"regra" e o campo
   "verificar" dos exercícios), consulta https://www.academia.org.br/ajax/abl/buscar-palavras e grava o resultado em
   data/programa/aulas/<unidade>/verificacao-volp.json. Esse arquivo é a EVIDÊNCIA da conferência (os testes o leem sem rede).
   Estados:  verbete = a palavra é entrada do VOLP · flexao = aparece na descrição de uma entrada (plural, feminino…) ·
             lema = forma regular (plural/verbo) de uma palavra que é entrada do VOLP (lemas.json) · acordo / nota = consta no texto do
             Acordo ou na Nota explicativa do VOLP · ausente = não encontrada (o teste exige zero).
   ========================================================================== */
const fs = require('fs'), path = require('path');
const unidade = process.argv[2]; if (!unidade) { console.error('uso: node scripts/aulas/verificar-volp.js <unidade> [--acordo arquivo.txt]'); process.exit(2); }
const DIR = path.join(__dirname, '..', '..', 'data', 'programa', 'aulas', unidade);
const TEXTOS = []; process.argv.forEach((a, i) => { if (a === '--texto') { const [rot, arq] = process.argv[i + 1].split('='); TEXTOS.push({ rot, txt: fs.readFileSync(arq, 'utf8').normalize('NFC') }); } });
const LEMAS = fs.existsSync(path.join(DIR, 'lemas.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'lemas.json'), 'utf8')) : {};   // forma → lema (plurais e formas verbais que o VOLP não traz como entrada)
const { coletarItens } = require('./motor-acentuacao');

const errados = new Map();   // grafias INCORRETAS mostradas nas aulas: o VOLP não pode registrá-las
function palavrasDasAulas() {
  const set = new Map();
  for (const f of fs.readdirSync(DIR).filter(f => /^a\d+\.json$/.test(f))) {
    const aula = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')), itens = [];
    (aula.secoes || []).forEach(s => coletarItens(s.blocos, itens, f));
    itens.forEach(({ item }) => { const p = item.split('|')[0]; if (!set.has(p)) set.set(p, f); });
    [...(aula.exercicios || []), ...(aula.grupos || [])].forEach(q => (q.ver || []).forEach(p => { if (!set.has(p)) set.set(p, f); }));
    (aula.secoes || []).forEach(s => (s.blocos || []).forEach(b => {
      (b.verificar || []).forEach(p => { if (!set.has(p)) set.set(p, f); });
      if (b.t === 'erros') (b.itens || []).forEach(i => { if (!set.has(i.c)) set.set(i.c, f); if (i.e) errados.set(i.e, f); });
    }));
  }
  return [...set.keys()];
}
const txt = h => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const { execFile } = require('child_process');
function curl(palavra) {   // usa o curl do sistema (respeita o proxy do ambiente; o fetch do Node, não)
  return new Promise((ok, no) => execFile('curl', ['-sS', '-m', '40', '-G', 'https://www.academia.org.br/ajax/abl/buscar-palavras', '--data-urlencode', 'form=vocabulario', '--data-urlencode', 'palavra=' + palavra], { maxBuffer: 1 << 24 }, (e, out) => e ? no(e) : ok(out)));
}
async function consultar(palavra) {
  for (let t = 0; t < 4; t++) { try { return JSON.parse(await curl(palavra)).rows || []; } catch (e) {} await new Promise(r => setTimeout(r, 500 * (t + 1))); }
  throw new Error('falha ao consultar o VOLP: ' + palavra);
}
function avaliar(palavra, rows) {
  const alvo = palavra.normalize('NFC').toLowerCase();
  for (const r of rows) {
    const m = /<span class="item-palavra">(.*?)<\/span>(?:<span class="descricao">(.*?)<\/span>)?/s.exec(r.palavra || ''); if (!m) continue;
    const cab = txt(m[1]).replace(/\s*\([^)]*\)\s*/g, ' ').trim().normalize('NFC');
    if (cab.toLowerCase() === alvo) return { estado: 'verbete', entrada: txt(m[1]) + ' ' + txt(m[2] || '') };
  }
  for (const r of rows) {
    const m = /<span class="descricao">(.*?)<\/span>/s.exec(r.palavra || ''); if (!m) continue;
    const tokens = txt(m[1]).normalize('NFC').toLowerCase().split(/[\s;,]+/).map(s => s.replace(/^\(|\)$/g, ''));
    if (tokens.includes(alvo)) return { estado: 'flexao', entrada: txt(r.palavra) };
  }
  return null;
}
(async () => {
  const palavras = palavrasDasAulas(), out = {}; let i = 0;
  const trabalho = async () => { while (i < palavras.length) { const p = palavras[i++]; let rows = []; try { rows = await consultar(p); } catch (e) { console.error(e.message); }
    let r = avaliar(p, rows);
    if (!r && LEMAS[p]) { const lrows = await consultar(LEMAS[p]), l = avaliar(p, lrows), lv = avaliar(LEMAS[p], lrows);
      if (l) r = { estado: 'flexao', entrada: l.entrada }; else if (lv) r = { estado: 'lema', entrada: 'forma regular de “' + LEMAS[p] + '”, que é entrada do VOLP: ' + lv.entrada }; }
    if (!r) for (const t of TEXTOS) if (new RegExp('(^|[^\\p{L}])' + p.normalize('NFC').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\p{L}]|$)', 'iu').test(t.txt)) { r = { estado: t.rot, entrada: t.rot === 'acordo' ? 'consta no texto do Acordo Ortográfico (Anexo I)' : 'consta na Nota explicativa do VOLP (5ª ed.)' }; break; }
    out[p] = r || { estado: 'ausente', entrada: rows.length ? 'VOLP devolveu ' + rows.length + ' entradas, nenhuma igual' : 'sem resultados' }; await new Promise(r => setTimeout(r, 80)); } };
  await Promise.all([trabalho(), trabalho(), trabalho()]);
  const incorretas = {}; for (const e of errados.keys()) { const rows = await consultar(e); const r = avaliar(e, rows); incorretas[e] = r ? { estado: 'presente-no-volp', entrada: r.entrada } : { estado: 'nao-registrada' }; }
  const ordenado = Object.fromEntries(Object.keys(out).sort((a, b) => a.localeCompare(b, 'pt')).map(k => [k, out[k]]));
  const cont = {}; Object.values(ordenado).forEach(v => { cont[v.estado] = (cont[v.estado] || 0) + 1; });
  fs.writeFileSync(path.join(DIR, 'verificacao-volp.json'), JSON.stringify({ fonte: 'VOLP online da Academia Brasileira de Letras (https://www.academia.org.br/nossa-lingua/busca-no-vocabulario)', consultadoEm: new Date().toISOString().slice(0, 10), total: palavras.length, contagem: cont, palavras: ordenado, incorretas }, null, 1) + '\n');
  console.log('palavras:', palavras.length, JSON.stringify(cont)); Object.entries(incorretas).filter(([, v]) => v.estado !== 'nao-registrada').forEach(([k, v]) => console.log('  INCORRETA presente no VOLP:', k, '-', v.entrada)); Object.entries(ordenado).filter(([, v]) => v.estado === 'ausente').forEach(([k, v]) => console.log('  ausente:', k, '-', v.entrada));
})();
