#!/usr/bin/env node
/* Gera os arquivos de regras do Firestore a partir do MODELO infra/firestore.rules.
     node scripts/gerar-regras.js --uid <SEU_UID>            → regras de PRODUÇÃO (UID inserido), na saída padrão
     node scripts/gerar-regras.js --uid <SEU_UID> --saida f  → grava em f (use um caminho fora do repositório!)
     node scripts/gerar-regras.js --e2e                      → variante dos testes E2E (sem lista de UIDs)
     node scripts/gerar-regras.js --emergencia               → regras de CONTINGÊNCIA: fecham tudo (ninguém acessa); nunca abrem o banco
   O UID NÃO precisa ficar no repositório: ele só é inserido aqui, na hora de publicar. */
const fs = require('fs'), path = require('path');
const MODELO = path.join(__dirname, '..', 'infra', 'firestore.rules');
const MARCADOR = '__UID_PROPRIETARIO__';
const BANNER_E2E = '// ##### VARIANTE E2E — NUNCA PUBLICAR #####\n// Libera a Chancelaria para QUALQUER conta logada. Só existe para o Firebase Emulator (testes). scripts/verificar-regras.js recusa este arquivo.\n';
const SAIDA_E2E = path.join(__dirname, '..', 'infra', 'emulador', 'firestore.e2e.rules');
const EMERGENCIA = `// REGRAS DE EMERGÊNCIA — FECHAM TUDO. O banco NÃO fica público: nenhum cliente (navegador) lê nem grava.
// Os apps ficam sem sincronizar (os dados continuam salvos no aparelho e no Firestore) até publicar as regras corretas.
// Os servidores com Admin SDK (Estuda+: vocabNotif, Palavra do dia) não são afetados.
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} { allow read, write: if false; }
  }
}
`;
const CLAUSULA = /function contaAutorizadaChancelaria\(\) \{ return [^}]+\}/;

function gerar(opts) {
  opts = opts || {}; if (opts.emergencia) return EMERGENCIA; const modelo = fs.readFileSync(opts.modelo || MODELO, 'utf8');
  if (!modelo.includes(MARCADOR)) throw new Error('o modelo não contém o marcador ' + MARCADOR);
  if (!CLAUSULA.test(modelo)) throw new Error('o modelo não contém a cláusula contaAutorizadaChancelaria()');
  if (opts.e2e) return BANNER_E2E + modelo.replace(CLAUSULA, 'function contaAutorizadaChancelaria() { return true; }   // VARIANTE E2E: contas de teste têm UIDs aleatórios');
  const uid = String(opts.uid || '');
  if (!/^[A-Za-z0-9]{20,128}$/.test(uid)) throw new Error('UID inválido: use o UID real (20 a 128 letras/números) do Console → Authentication → Usuários');
  return modelo.split(MARCADOR).join(uid);
}
module.exports = { gerar, EMERGENCIA, MARCADOR, MODELO, BANNER_E2E, SAIDA_E2E };

if (require.main === module) {
  const a = process.argv.slice(2), val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  try {
    const txt = a.includes('--emergencia') ? gerar({ emergencia: true }) : a.includes('--e2e') ? gerar({ e2e: true }) : gerar({ uid: val('--uid') });
    if (a.includes('--e2e') && path.resolve(val('--saida') || SAIDA_E2E) !== SAIDA_E2E) throw new Error('a variante E2E só pode ser gravada em infra/emulador/firestore.e2e.rules');
    if (a.includes('--e2e') && !val('--saida')) { fs.mkdirSync(path.dirname(SAIDA_E2E), { recursive: true }); fs.writeFileSync(SAIDA_E2E, txt); console.error('✓ gravado em ' + SAIDA_E2E); } else if (val('--saida')) { fs.writeFileSync(val('--saida'), txt); console.error('✓ gravado em ' + val('--saida')); } else process.stdout.write(txt);
  } catch (e) { console.error('✗ ' + e.message); process.exit(1); }
}
