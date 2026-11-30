// Garante que a variante E2E (regra aberta para qualquer conta logada) NUNCA chegue à produção.
// Roda sem emulador:  node --test tests/rules/protecao-e2e.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), cp = require('child_process');
const R = p => path.join(__dirname, '..', '..', p), ler = p => fs.readFileSync(R(p), 'utf8');
const { gerar, BANNER_E2E } = require('../../scripts/gerar-regras'), { verificar } = require('../../scripts/verificar-regras');
const UID = 'DonoUid1234567890abcdefghijkl';

test('firebase.json (o que "firebase deploy" usaria) aponta para o MODELO, nunca para a variante E2E', () => {
  const cfg = JSON.parse(ler('infra/firebase.json')); assert.equal(cfg.firestore.rules, 'firestore.rules');
});
test('só infra/firebase.emulador.json aponta para a variante E2E; nenhum outro arquivo de configuração/CI/script a referencia', () => {
  assert.equal(JSON.parse(ler('infra/firebase.emulador.json')).firestore.rules, 'emulador/firestore.e2e.rules');
  const alvos = ['package.json', 'infra/firebase.json', '.github/workflows/testes.yml'].filter(f => fs.existsSync(R(f)));
  for (const f of alvos) assert.ok(!/firestore\.e2e|emulador\/firestore/.test(ler(f)), f + ' referencia a variante E2E');
});
test('nenhum script publica regras (sem "firebase deploy" em package.json, scripts/ ou workflows)', () => {
  const arquivos = ['package.json', ...fs.readdirSync(R('scripts')).map(f => 'scripts/' + f), ...(fs.existsSync(R('.github/workflows')) ? fs.readdirSync(R('.github/workflows')).map(f => '.github/workflows/' + f) : [])];
  for (const f of arquivos) assert.ok(!/firebase\s+deploy|firestore:rules/.test(ler(f).replace(/\/\/.*$/gm, '')), f + ' publica regras');
});
test('os scripts npm de E2E usam a configuração do emulador (infra/firebase.emulador.json)', () => {
  if (!fs.existsSync(R('package.json'))) return; const sc = JSON.parse(ler('package.json')).scripts || {};
  for (const k of ['test:e2e', 'test:mobile', 'test:update', 'test:sync']) if (sc[k]) assert.match(sc[k], /--config infra\/firebase\.emulador\.json/, k);
});
test('a variante E2E começa com o banner "NUNCA PUBLICAR" e o verificador de publicação a RECUSA', () => {
  const e2e = ler('infra/emulador/firestore.e2e.rules'); assert.ok(e2e.startsWith(BANNER_E2E)); assert.equal(e2e, gerar({ e2e: true }));
  const r = verificar(e2e); assert.equal(r.ok, false); assert.ok(r.erros.some(e => /E2E/.test(e)) && r.erros.some(e => /return true/.test(e)));
});
test('o verificador recusa o MODELO (marcador) e aceita as regras geradas com um UID válido', () => {
  assert.equal(verificar(ler('infra/firestore.rules')).ok, false);
  const ok = verificar(gerar({ uid: UID })); assert.equal(ok.ok, true, ok.erros.join(';')); assert.equal(ok.uid, UID);
});
test('o verificador recusa adulterações: if true, cláusula aberta, 2 UIDs, sem "negar tudo", sem Chancelaria', () => {
  const base = gerar({ uid: UID });
  const casos = {
    'allow if true': base.replace('allow read, write: if false;\n    }\n  }\n}', 'allow read, write: if true;\n    }\n  }\n}'),
    'cláusula aberta': base.replace('request.auth.uid in proprietarios()', 'true'),
    'cláusula alterada': base.replace('request.auth.uid in proprietarios()', 'request.auth != null'),
    'dois UIDs': base.replace(`['${UID}']`, `['${UID}', 'OutroUid123456789abcdefghijkl']`),
    'UID curto': base.split(UID).join('abc'),
    'sem negar tudo': base.replace(/\n    \/\/ ---- Todo o resto[\s\S]*$/, '\n  }\n}\n'),
    'sem regra da Chancelaria': base.split('acessoChancelaria(uid)').join('false')
  };
  for (const [nome, txt] of Object.entries(casos)) { assert.notEqual(txt, base, nome + ': a adulteração não se aplicou'); assert.equal(verificar(txt).ok, false, nome); }
});
test('o gerador só grava a variante E2E em infra/emulador/ e recusa outro destino', () => {
  const r = cp.spawnSync('node', [R('scripts/gerar-regras.js'), '--e2e', '--saida', '/tmp/e2e-fora.rules'], { encoding: 'utf8' });
  assert.equal(r.status, 1); assert.match(r.stderr, /só pode ser gravada em infra\/emulador/); assert.ok(!fs.existsSync('/tmp/e2e-fora.rules'));
});
test('o marcador do UID aparece uma única vez no modelo e o UID real uma única vez no arquivo gerado', () => {
  assert.equal(ler('infra/firestore.rules').split('__UID_PROPRIETARIO__').length - 1, 1); assert.equal(gerar({ uid: UID }).split(UID).length - 1, 1);
});
test('o modelo, mesmo publicado por engano sem trocar o UID, NEGA tudo (falha fechada)', () => {
  assert.ok(ler('infra/firestore.rules').includes("return ['__UID_PROPRIETARIO__']"));    // nenhum UID real tem "__": ninguém é autorizado
  assert.ok(!/^[A-Za-z0-9]{20,128}$/.test('__UID_PROPRIETARIO__'));
});

// ---- verificação ESTRITA: o arquivo final precisa ser idêntico ao gerado pelo modelo + UID ----
const { EMERGENCIA } = require('../../scripts/gerar-regras');
const UID2 = 'OutroUid123456789abcdefghijkl', base = () => gerar({ uid: UID }), marca = '    // ---- Todo o resto';
const inserir = (txt, trecho) => { assert.ok(txt.includes(marca)); return txt.replace(marca, trecho + '\n' + marca); };

test('estrito: o arquivo gerado é aceito, com ou sem --uid, e tolera apenas quebra de linha/linhas finais', () => {
  assert.equal(verificar(base()).ok, true); assert.equal(verificar(base(), { uid: UID }).ok, true);
  assert.equal(verificar(base().replace(/\n/g, '\r\n')).ok, true); assert.equal(verificar(base() + '\n\n\n').ok, true);
});
test('estrito: regra PERMISSIVA adicionada em OUTRO caminho é rejeitada (várias formas)', () => {
  const casos = {
    'leitura pública em outra coleção': inserir(base(), '    match /publica/{d} { allow read: if true; }'),
    'escrita para qualquer autenticado': inserir(base(), '    match /outra/{d} { allow read, write: if request.auth != null; }'),
    'coringa recursivo permissivo': inserir(base(), '    match /{path=**}/qualquer/{d} { allow read: if request.auth != null; }'),
    'allow sem condição': inserir(base(), '    match /livre/{d} { allow get; }'),
    'permissiva dentro do bloco do Estuda+': base().replace('match /texts/{textoId} {', 'match /extra/{x} { allow read: if request.auth != null; }\n      match /texts/{textoId} {'),
    'users liberado para qualquer autenticado': base().replace(/match \/users\/\{uid\} \{\n      allow read, write: if donoDoCaminho\(uid\);/, 'match /users/{uid} {\n      allow read, write: if autenticado();'),
    'vocabNotif liberada': base().replace(/match \/vocabNotif\/\{uid\} \{\n      allow read, write: if false;/, 'match /vocabNotif/{uid} {\n      allow read, write: if autenticado();'),
    'regra permissiva depois do "negar tudo"': base().replace(/\n  \}\n\}\s*$/, '\n    match /pos/{d} { allow read: if request.auth != null; }\n  }\n}\n'),
    'Chancelaria sem exigir Google': base().replace('donoDoCaminho(uid) && contaAutorizadaChancelaria() && viaGoogle()', 'donoDoCaminho(uid) && contaAutorizadaChancelaria()'),
    'função de dono trocada': base().replace('function donoDoCaminho(uid) { return autenticado() && request.auth.uid == uid; }', 'function donoDoCaminho(uid) { return autenticado(); }'),
    'comentário extra (qualquer diferença reprova)': base().replace('rules_version', '// ok\nrules_version')
  };
  for (const [nome, txt] of Object.entries(casos)) {
    assert.notEqual(txt, base(), nome + ': a adulteração não se aplicou');
    const r = verificar(txt); assert.equal(r.ok, false, nome); assert.ok(r.erros.length > 0);
  }
  assert.match(verificar(inserir(base(), '    match /outra/{d} { allow read: if request.auth != null; }')).erros.join(' '), /NÃO é idêntico.*linha \d+/);
});
test('estrito: a permissiva em outro caminho é rejeitada também com --uid e com o UID correto', () => {
  assert.equal(verificar(inserir(base(), '    match /x/{d} { allow read: if request.auth != null; }'), { uid: UID }).ok, false);
});
test('estrito: --uid diferente do UID do arquivo, UID inválido e múltiplos UIDs são rejeitados', () => {
  assert.equal(verificar(base(), { uid: UID2 }).ok, false); assert.equal(verificar(base(), { uid: 'curto' }).ok, false);
  assert.equal(verificar(base().replace(`['${UID}']`, `['${UID}', '${UID2}']`)).ok, false); assert.equal(verificar(base().split(UID).join('abc')).ok, false);
});
test('estrito: marcador pendente, variante E2E e "return true" continuam rejeitados', () => {
  assert.equal(verificar(ler('infra/firestore.rules')).ok, false); assert.equal(verificar(gerar({ e2e: true })).ok, false); assert.equal(verificar(gerar({ e2e: true }), { uid: UID }).ok, false);
});
test('contingência: as regras de emergência FECHAM tudo, são verificáveis e não se confundem com as de produção', () => {
  assert.equal(verificar(EMERGENCIA, { emergencia: true }).ok, true); assert.equal(verificar(EMERGENCIA).ok, false); assert.equal(verificar(base(), { emergencia: true }).ok, false);
  assert.equal(verificar(EMERGENCIA.replace('if false', 'if true'), { emergencia: true }).ok, false);
  assert.equal(verificar(gerar({ e2e: true }), { emergencia: true }).ok, false);
  const sem = EMERGENCIA.replace(/\/\/.*$/gm, ''); assert.equal((sem.match(/allow /g) || []).length, 1); assert.match(sem, /allow read, write: if false;/);
});
test('CLI: verificar-regras.js sai com código 1 em arquivo adulterado e 0 no gerado (UID só em /tmp, fora do repositório)', () => {
  const os = require('os'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'regras-')), ok = path.join(d, 'ok.rules'), mal = path.join(d, 'mal.rules');
  fs.writeFileSync(ok, base()); fs.writeFileSync(mal, inserir(base(), '    match /x/{d} { allow read: if request.auth != null; }'));
  const rodar = (...a) => cp.spawnSync('node', [R('scripts/verificar-regras.js'), ...a], { encoding: 'utf8' });
  assert.equal(rodar(ok, '--uid', UID).status, 0); assert.equal(rodar(mal, '--uid', UID).status, 1); assert.equal(rodar(ok, '--uid', UID2).status, 1); assert.equal(rodar(ok).status, 0);
  assert.ok(!rodar(ok).stdout.includes(UID));   // só os 4 últimos caracteres aparecem
  fs.rmSync(d, { recursive: true });
});
