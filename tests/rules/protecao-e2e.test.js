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
