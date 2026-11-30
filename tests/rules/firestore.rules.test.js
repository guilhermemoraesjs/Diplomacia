// Testes das REGRAS do Firestore contra o Firebase Emulator (nada toca a produção; projeto "demo-").
// Rodar:  firebase emulators:exec --only firestore --project demo-regras "node --test tests/rules/*.test.js"
// Provam, entre outros: acesso anônimo negado (leitura de existente e de inexistente, listagem, escrita),
// conta autenticada NÃO autorizada negada, conta autorizada funcionando nas operações REAIS dos dois apps,
// e que o Estuda+ continua funcionando para qualquer conta no próprio caminho.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, collectionGroup, query, limit, runTransaction, serverTimestamp, addDoc } = require('firebase/firestore');
const { gerar, BANNER_E2E } = require('../../scripts/gerar-regras');

const DONO = 'DonoUid1234567890abcdefghijkl', OUTRO = 'OutroUid123456789abcdefghijkl', TERCEIRO = 'TerceiroUid12345678abcdefghijk';
const REGRAS = process.env.REGRAS_ALVO ? fs.readFileSync(process.env.REGRAS_ALVO, 'utf8') : gerar({ uid: DONO });
const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':');
let env;

const GOOGLE = { firebase: { sign_in_provider: 'google.com' } };
const anon = () => env.unauthenticatedContext().firestore();
const como = (uid, provedor) => env.authenticatedContext(uid, provedor ? { firebase: { sign_in_provider: provedor } } : GOOGLE).firestore();

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-regras', firestore: { rules: REGRAS, host: HOST, port: +PORT } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {                                // dados "de produção" simulados, gravados como o Admin SDK
    const db = ctx.firestore();
    await setDoc(doc(db, 'chancelaria_users', DONO), { diplo_notas: [{ id: 'n1', texto: 'segredo' }], __meta: { v: 1 } });
    await setDoc(doc(db, 'chancelaria_users', DONO, 'dados', 'diplo_notas'), { valor: [{ id: 'n1' }], t: 1, d: 'x', v: 1 });
    await setDoc(doc(db, 'chancelaria_users', DONO, 'backup', 'legado-20261101'), { diplo_notas: [] });
    await setDoc(doc(db, 'chancelaria_users', OUTRO), { diplo_notas: [] });
    await setDoc(doc(db, 'users', DONO), { words: '[]', xp: 10 });
    await setDoc(doc(db, 'users', OUTRO), { words: '["x"]', xp: 3 });
    await setDoc(doc(db, 'users', OUTRO, 'texts', 't1'), { id: 't1', titulo: 'texto' });
    await setDoc(doc(db, 'vocabNotif', DONO), { enabled: true, tokens: ['fcm-token'] });
  });
});

// ======================================================================================= ANÔNIMO
test('ANÔNIMO: não lê documento EXISTENTE da Chancelaria', async () => { await assertFails(getDoc(doc(anon(), 'chancelaria_users', DONO))); });
test('ANÔNIMO: não lê documento INEXISTENTE (negado, não "não encontrado")', async () => { await assertFails(getDoc(doc(anon(), 'chancelaria_users', 'qualquerUidInexistente123'))); });
test('ANÔNIMO: não lista a coleção chancelaria_users', async () => { await assertFails(getDocs(collection(anon(), 'chancelaria_users'))); });
test('ANÔNIMO: não lista uma coleção qualquer (inexistente)', async () => { await assertFails(getDocs(collection(anon(), 'colecao_inexistente'))); });
test('ANÔNIMO: não lê subcoleções dados/ e backup/', async () => {
  await assertFails(getDoc(doc(anon(), 'chancelaria_users', DONO, 'dados', 'diplo_notas')));
  await assertFails(getDocs(collection(anon(), 'chancelaria_users', DONO, 'backup')));
});
test('ANÔNIMO: não consulta por collection group ("dados")', async () => { await assertFails(getDocs(query(collectionGroup(anon(), 'dados'), limit(5)))); });
test('ANÔNIMO: não cria, altera nem apaga na Chancelaria', async () => {
  await assertFails(setDoc(doc(anon(), 'chancelaria_users', 'novoUidAnonimo'), { x: 1 }));
  await assertFails(updateDoc(doc(anon(), 'chancelaria_users', DONO), { diplo_notas: [] }));
  await assertFails(deleteDoc(doc(anon(), 'chancelaria_users', DONO)));
  await assertFails(setDoc(doc(anon(), 'chancelaria_users', DONO, 'dados', 'x'), { valor: 1 }));
});
test('ANÔNIMO: não escreve nem apaga em coleção inexistente (o teste de escrita "sem efeito")', async () => {
  await assertFails(deleteDoc(doc(anon(), 'colecao_inexistente', 'x')));
  await assertFails(setDoc(doc(anon(), 'colecao_inexistente', 'x'), { a: 1 }));
  await assertFails(addDoc(collection(anon(), 'colecao_inexistente'), { a: 1 }));
});
test('ANÔNIMO: nada do Estuda+ (users, texts, vocabNotif)', async () => {
  await assertFails(getDoc(doc(anon(), 'users', OUTRO))); await assertFails(getDocs(collection(anon(), 'users')));
  await assertFails(getDocs(collection(anon(), 'users', OUTRO, 'texts'))); await assertFails(setDoc(doc(anon(), 'users', OUTRO), { xp: 999 }));
  await assertFails(getDoc(doc(anon(), 'vocabNotif', DONO)));
});

// ======================================================================================= MINHA CONTA (autorizada)
test('MINHA CONTA: lê e grava o próprio documento da Chancelaria', async () => {
  const db = como(DONO); const ref = doc(db, 'chancelaria_users', DONO);
  const s = await assertSucceeds(getDoc(ref)); assert.equal(s.data().diplo_notas[0].texto, 'segredo');
  await assertSucceeds(setDoc(ref, { diplo_notas: [], __meta: { v: 2 } }, { merge: true })); await assertSucceeds(updateDoc(ref, { diplo_cronograma: [] }));
});
test('MINHA CONTA: operações REAIS da sincronização (transação, dados/*, __controle, __teste, backup/legado)', async () => {
  const db = como(DONO); const ref = doc(db, 'chancelaria_users', DONO);
  await assertSucceeds(runTransaction(db, async tx => { const s = await tx.get(ref); tx.set(ref, { diplo_notas: [{ id: 'n2' }], __meta: { v: 3 } }, { merge: true }); return s.exists(); }));
  await assertSucceeds(runTransaction(db, async tx => { const d = doc(db, 'chancelaria_users', DONO, 'dados', 'flash_cards'); await tx.get(d); tx.set(d, { valor: [], t: 5, d: 'aparelho', v: 1 }); }));
  await assertSucceeds(setDoc(doc(db, 'chancelaria_users', DONO, 'dados', '__controle'), { estrutura: 2, migracao: {} }));
  const t = doc(db, 'chancelaria_users', DONO, 'dados', '__teste'); await assertSucceeds(setDoc(t, { t: 1 })); await assertSucceeds(deleteDoc(t));
  await assertSucceeds(setDoc(doc(db, 'chancelaria_users', DONO, 'backup', 'legado-20261130'), { diplo_notas: [] }));
  await assertSucceeds(getDoc(doc(db, 'chancelaria_users', DONO, 'dados', 'diplo_notas'))); await assertSucceeds(getDocs(collection(db, 'chancelaria_users', DONO, 'dados')));
});
test('MINHA CONTA: não acessa o documento de outro uid, nem lista a coleção, nem collection group', async () => {
  const db = como(DONO);
  await assertFails(getDoc(doc(db, 'chancelaria_users', OUTRO))); await assertFails(setDoc(doc(db, 'chancelaria_users', OUTRO), { x: 1 }));
  await assertFails(getDocs(collection(db, 'chancelaria_users'))); await assertFails(getDocs(query(collectionGroup(db, 'dados'), limit(5))));
});
test('MINHA CONTA: coleção desconhecida é negada (mesmo autorizada)', async () => {
  const db = como(DONO); await assertFails(getDoc(doc(db, 'qualquer', 'x'))); await assertFails(setDoc(doc(db, 'qualquer', 'x'), { a: 1 })); await assertFails(getDocs(collection(db, 'qualquer')));
  await assertFails(setDoc(doc(db, 'chancelaria_users', DONO, 'outra_subcolecao', 'x'), { a: 1 }));
});
test('MINHA CONTA: só com login Google (anônimo, e-mail/senha ou token custom NÃO passam)', async () => {
  for (const prov of ['anonymous', 'password', 'custom', 'phone']) {
    await assertFails(getDoc(doc(como(DONO, prov), 'chancelaria_users', DONO)));
    await assertFails(setDoc(doc(como(DONO, prov), 'chancelaria_users', DONO), { a: 1 }));
  }
});

// ======================================================================================= CONTA AUTENTICADA NÃO AUTORIZADA
test('OUTRA CONTA GOOGLE: não acessa NADA da Chancelaria (nem o próprio caminho)', async () => {
  const db = como(OUTRO);
  await assertFails(getDoc(doc(db, 'chancelaria_users', DONO))); await assertFails(getDoc(doc(db, 'chancelaria_users', OUTRO)));
  await assertFails(setDoc(doc(db, 'chancelaria_users', OUTRO), { a: 1 })); await assertFails(setDoc(doc(db, 'chancelaria_users', DONO), { a: 1 }));
  await assertFails(getDocs(collection(db, 'chancelaria_users'))); await assertFails(getDocs(collection(db, 'chancelaria_users', DONO, 'dados')));
  await assertFails(setDoc(doc(db, 'chancelaria_users', OUTRO, 'dados', 'x'), { a: 1 })); await assertFails(getDocs(query(collectionGroup(db, 'backup'), limit(3))));
});
test('OUTRA CONTA GOOGLE: não consegue ler nem apagar os seus dados (nenhuma operação)', async () => {
  const db = como(TERCEIRO);
  await assertFails(updateDoc(doc(db, 'chancelaria_users', DONO), { diplo_notas: [] })); await assertFails(deleteDoc(doc(db, 'chancelaria_users', DONO)));
  await assertFails(deleteDoc(doc(db, 'chancelaria_users', DONO, 'backup', 'legado-20261101')));
});

// ======================================================================================= ESTUDA+ (sem regressão)
test('ESTUDA+: qualquer conta autenticada lê e grava o PRÓPRIO users/{uid} e users/{uid}/texts (como hoje)', async () => {
  for (const uid of [DONO, OUTRO, TERCEIRO]) {
    const db = como(uid);
    await assertSucceeds(setDoc(doc(db, 'users', uid), { words: '[]', xp: 5, studyLog: '[]', lastSync: serverTimestamp() }));   // syncToCloud
    await assertSucceeds(getDoc(doc(db, 'users', uid)));                                                                          // syncFromCloud
    await assertSucceeds(setDoc(doc(db, 'users', uid, 'texts', '123'), { id: 123, titulo: 'a' }));
    await assertSucceeds(getDocs(collection(db, 'users', uid, 'texts')));
  }
});
test('ESTUDA+: login por outros provedores (ex.: e-mail) continua funcionando no próprio caminho', async () => {
  await assertSucceeds(setDoc(doc(como(OUTRO, 'password'), 'users', OUTRO), { xp: 1 })); await assertSucceeds(getDoc(doc(como(OUTRO, 'anonymous'), 'users', OUTRO)));
});
test('ESTUDA+: uma conta não lê nem altera os dados de outra, nem lista users', async () => {
  const db = como(OUTRO);
  await assertFails(getDoc(doc(db, 'users', DONO))); await assertFails(setDoc(doc(db, 'users', DONO), { xp: 999 })); await assertFails(getDocs(collection(db, 'users')));
  await assertFails(getDocs(collection(db, 'users', DONO, 'texts'))); await assertFails(getDocs(query(collectionGroup(db, 'texts'), limit(5))));
});
test('ESTUDA+ (servidor): vocabNotif é negada ao navegador; o Admin SDK (sem regras) continua lendo e gravando', async () => {
  for (const db of [como(DONO), como(OUTRO), anon()]) { await assertFails(getDoc(doc(db, 'vocabNotif', DONO))); await assertFails(setDoc(doc(db, 'vocabNotif', DONO), { enabled: false })); }
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore(); const s = await getDoc(doc(db, 'vocabNotif', DONO)); assert.equal(s.data().enabled, true);
    await setDoc(doc(db, 'vocabNotif', DONO), { enabled: false }, { merge: true }); const u = await getDoc(doc(db, 'users', OUTRO)); assert.equal(u.data().xp, 3);
  });
});

// ======================================================================================= INTEGRIDADE DAS REGRAS
test('variantes: a regra de E2E difere do modelo SOMENTE na cláusula de autorização (sem deriva)', () => {
  const modelo = gerar({ uid: DONO }).replace(DONO, '__UID_PROPRIETARIO__'), e2e = gerar({ e2e: true });
  const sem = t => t.split('\n').filter(l => !/function contaAutorizadaChancelaria|function proprietarios/.test(l)).join('\n');
  assert.ok(e2e.startsWith(BANNER_E2E)); assert.equal(sem(e2e.replace(BANNER_E2E, '')), sem(modelo));
  if (fs.existsSync(__dirname + '/../../infra/emulador/firestore.e2e.rules')) assert.equal(fs.readFileSync(__dirname + '/../../infra/emulador/firestore.e2e.rules', 'utf8'), e2e, 'infra/emulador/firestore.e2e.rules está desatualizado: rode scripts/gerar-regras.js --e2e');
});
test('o modelo versionado NÃO contém um UID real (apenas o marcador)', () => {
  const modelo = fs.readFileSync(__dirname + '/../../infra/firestore.rules', 'utf8'); assert.ok(modelo.includes('__UID_PROPRIETARIO__')); assert.ok(!/\['[A-Za-z0-9]{20,}'\]/.test(modelo));
});

// ======================================================================================= CONTINGÊNCIA (regras de emergência)
const trocarRegras = async txt => { const r = await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/demo-regras:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: txt }] } }) }); assert.ok(r.ok, 'não foi possível trocar as regras do emulador'); };
test('EMERGÊNCIA: as regras de contingência fecham tudo ao navegador (ninguém, nem a minha conta) e o Admin SDK segue funcionando', async () => {
  const { EMERGENCIA } = require('../../scripts/gerar-regras');
  await trocarRegras(EMERGENCIA);
  try {
    for (const db of [anon(), como(DONO), como(OUTRO)]) {
      await assertFails(getDoc(doc(db, 'chancelaria_users', DONO))); await assertFails(setDoc(doc(db, 'chancelaria_users', DONO), { a: 2 }));
      await assertFails(getDoc(doc(db, 'users', DONO))); await assertFails(getDocs(collection(db, 'qualquer')));
    }
    await env.withSecurityRulesDisabled(async ctx => { assert.equal((await getDoc(doc(ctx.firestore(), 'users', DONO))).data().xp, 10); });   // dados intactos
  } finally { await trocarRegras(REGRAS); }
  await assertSucceeds(getDoc(doc(como(DONO), 'chancelaria_users', DONO)));   // e as regras de produção voltam a valer
});
