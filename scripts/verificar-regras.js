#!/usr/bin/env node
/* Conferência OBRIGATÓRIA antes de publicar.
     node scripts/verificar-regras.js <arquivo> [--uid <UID>]      regras de produção
     node scripts/verificar-regras.js <arquivo> --emergencia       regras de contingência (fecham tudo)
   Como funciona: o arquivo é comparado, byte a byte (após normalizar quebras de linha), com o que o gerador produz a
   partir do MODELO (infra/firestore.rules) e do UID. Qualquer diferença — inclusive uma regra permissiva extra em outro
   caminho, um comentário a mais ou uma cláusula alterada — REPROVA. Antes da comparação há verificações específicas que
   explicam o motivo mais provável: marcador pendente, variante E2E, "if true"/"return true", UID ausente/inválido/múltiplo.
   • Sem --uid, o UID esperado é o que está no próprio arquivo (confere o formato e o resto do arquivo).
   • Com --uid (recomendado: copie o UID do Console de novo), confere também que o arquivo usa EXATAMENTE esse UID. */
const fs = require('fs');
const { gerar, EMERGENCIA } = require('./gerar-regras');
const UID_OK = /^[A-Za-z0-9]{20,128}$/;
const norm = t => String(t).replace(/\r\n?/g, '\n').replace(/\s+$/, '') + '\n';
const semComentarios = t => t.replace(/\/\/.*$/gm, '');

function diferenca(obtido, esperado) {
  const a = obtido.split('\n'), b = esperado.split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) return `linha ${i + 1}: esperado «${(b[i] === undefined ? '(fim do arquivo)' : b[i]).trim().slice(0, 90)}», encontrado «${(a[i] === undefined ? '(fim do arquivo)' : a[i]).trim().slice(0, 90)}»`;
  return '';
}

function verificar(texto, opts) {
  opts = opts || {}; const txt = norm(texto), erros = [];
  const sem = semComentarios(txt);
  if (/VARIANTE E2E|NUNCA PUBLICAR/i.test(txt)) erros.push('é a variante de testes E2E (libera qualquer conta)');
  if (/\bif\s+true\b/.test(sem)) erros.push('contém "if true" (regra aberta)');
  if (/return\s+true\b/.test(sem)) erros.push('contém "return true" (autorização aberta)');
  if (opts.emergencia) {
    if (txt !== norm(EMERGENCIA)) erros.push('não é igual às regras de emergência geradas por "gerar-regras.js --emergencia"' + (erros.length ? '' : '; ' + diferenca(txt, norm(EMERGENCIA))));
    return { ok: !erros.length, erros, uid: null };
  }
  if (txt.includes('__UID_PROPRIETARIO__')) erros.push('ainda contém o marcador __UID_PROPRIETARIO__ (rode o gerador com --uid)');
  const lista = /function proprietarios\(\)\s*\{\s*return \[([^\]]*)\];\s*\}/.exec(sem), uids = lista ? lista[1].split(',').map(s => s.trim().replace(/^'|'$/g, '')).filter(Boolean) : [];
  if (uids.length !== 1 || !UID_OK.test(uids[0])) erros.push('a lista de proprietários deve ter exatamente 1 UID válido (20–128 letras/números); encontrados: ' + uids.length);
  if (opts.uid !== undefined && !UID_OK.test(String(opts.uid))) erros.push('o UID informado em --uid é inválido');
  const uid = opts.uid !== undefined ? String(opts.uid) : uids[0];
  if (opts.uid !== undefined && uids.length === 1 && uids[0] !== uid) erros.push('o UID do arquivo é diferente do UID informado em --uid');
  if (!erros.length) {
    let esperado; try { esperado = norm(gerar({ uid })); } catch (e) { erros.push(e.message); }
    if (esperado && txt !== esperado) erros.push('o arquivo NÃO é idêntico ao gerado a partir do modelo (infra/firestore.rules) e do UID — ' + diferenca(txt, esperado));
  }
  return { ok: !erros.length, erros, uid: erros.length ? uids[0] : uid };
}
module.exports = { verificar };

if (require.main === module) {
  const a = process.argv.slice(2), f = a.find(x => !x.startsWith('--') && a[a.indexOf(x) - 1] !== '--uid'), i = a.indexOf('--uid');
  if (!f || (i >= 0 && !a[i + 1])) { console.error('uso: node scripts/verificar-regras.js <arquivo> [--uid <UID>] | <arquivo> --emergencia'); process.exit(2); }
  const emergencia = a.includes('--emergencia'), r = verificar(fs.readFileSync(f, 'utf8'), { emergencia, uid: i >= 0 ? a[i + 1] : undefined });
  if (r.ok) console.log(emergencia ? '✓ regras de emergência conferidas (fecham tudo; idênticas às geradas).' : '✓ regras conferidas: idênticas ao modelo + UID' + (r.uid ? ' terminado em …' + r.uid.slice(-4) : '') + '.');
  else { console.error('✗ NÃO PUBLIQUE:\n  - ' + r.erros.join('\n  - ')); process.exit(1); }
}
