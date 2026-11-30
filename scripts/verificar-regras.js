#!/usr/bin/env node
/* Conferência OBRIGATÓRIA antes de publicar:  node scripts/verificar-regras.js <arquivo-gerado>
   Sai com código 1 (e não deve ser publicado) se o arquivo:
     • ainda tem o marcador __UID_PROPRIETARIO__ ou o banner/comentário da variante E2E;
     • tem a cláusula de autorização diferente de "request.auth.uid in proprietarios()";
     • não tem exatamente UM UID, no formato do Firebase (20–128 letras/números);
     • não termina com o "negar tudo" (match /{document=**} { allow read, write: if false; });
     • contém qualquer "if true" ou "return true" (regra aberta). */
const fs = require('fs');
function verificar(txt) {
  const erros = [];
  if (txt.includes('__UID_PROPRIETARIO__')) erros.push('ainda contém o marcador __UID_PROPRIETARIO__ (rode o gerador com --uid)');
  if (/VARIANTE E2E|NUNCA PUBLICAR/i.test(txt)) erros.push('é a variante de testes E2E (libera qualquer conta)');
  const sem = txt.replace(/\/\/.*$/gm, '');                                                     // ignora comentários
  if (/\bif\s+true\b/.test(sem)) erros.push('contém "if true" (regra aberta)');
  if (/return\s+true\b/.test(sem)) erros.push('contém "return true" (autorização aberta)');
  const cl = /function contaAutorizadaChancelaria\(\)\s*\{\s*return ([^}]+?);\s*\}/.exec(sem);
  if (!cl || cl[1].trim() !== 'request.auth.uid in proprietarios()') erros.push('cláusula contaAutorizadaChancelaria() diferente do esperado');
  const lista = /function proprietarios\(\)\s*\{\s*return \[([^\]]*)\];\s*\}/.exec(sem), uids = lista ? lista[1].split(',').map(s => s.trim().replace(/^'|'$/g, '')).filter(Boolean) : [];
  if (uids.length !== 1 || !/^[A-Za-z0-9]{20,128}$/.test(uids[0])) erros.push('a lista de proprietários deve ter exatamente 1 UID válido (tem ' + uids.length + ')');
  if (!/match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}\s*\}\s*\}\s*$/.test(sem.trim())) erros.push('o arquivo não termina com a regra "negar tudo"');
  if (!/allow read, write: if acessoChancelaria\(uid\)/.test(sem)) erros.push('regras da Chancelaria ausentes');
  return { ok: !erros.length, erros, uid: uids[0] };
}
module.exports = { verificar };
if (require.main === module) {
  const f = process.argv[2]; if (!f) { console.error('uso: node scripts/verificar-regras.js <arquivo>'); process.exit(2); }
  const r = verificar(fs.readFileSync(f, 'utf8'));
  if (r.ok) console.log('✓ regras conferidas. UID autorizado termina em …' + r.uid.slice(-4)); else { console.error('✗ NÃO PUBLIQUE:\n  - ' + r.erros.join('\n  - ')); process.exit(1); }
}
