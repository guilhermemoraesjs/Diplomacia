# Segurança do Firestore (projeto `estudamais-e8a60`)

O projeto é compartilhado: **Diplomacia/Chancelaria** (`chancelaria_users/…`) e **Estuda+** (`users/…`, `vocabNotif/…`).
Antes desta mudança as regras publicadas eram `allow read, write: if true` (qualquer pessoa lia e gravava tudo).

> **Regra de ouro: NUNCA volte para as regras abertas (`if true`).** O botão "restaurar" do histórico do Console traria de volta
> exatamente isso, reabrindo o banco ao público. A recuperação é sempre feita com **regras restritivas preparadas e verificadas antes**.

## Modelo de acesso
| Caminho | Quem acessa |
|---|---|
| `chancelaria_users/{uid}` e `/dados/*`, `/backup/*` | só o UID autorizado, só com login Google, só o próprio caminho |
| `users/{uid}` e `/texts/*` (Estuda+) | qualquer conta autenticada, apenas o próprio `uid` |
| `vocabNotif/{uid}` | ninguém pelo navegador (o servidor usa o Admin SDK, que ignora as regras) |
| qualquer outro caminho | negado |

## Arquivos
- `infra/firestore.rules` — MODELO com `__UID_PROPRIETARIO__`. Publicado por engano, nega a Chancelaria (falha fechada).
- `scripts/gerar-regras.js` — gera o arquivo final (`--uid`), a variante de testes (`--e2e`) e as regras de contingência (`--emergencia`).
- `scripts/verificar-regras.js` — conferência obrigatória: o arquivo precisa ser **idêntico** ao que o gerador produz a partir do modelo + UID. Qualquer diferença (inclusive uma regra permissiva extra em outro caminho) reprova.
- `infra/emulador/firestore.e2e.rules` — variante **aberta, só para o emulador**. NUNCA publicar (o verificador a recusa).
- `infra/firebase.emulador.json` — config do emulador (usa a variante E2E). `infra/firebase.json` continua apontando para o modelo.

## Antes de publicar: preparar os DOIS arquivos (fora do repositório, ex.: `~/regras/`)
O UID real fica só nesses arquivos locais; nunca no repositório.
1. **Inventário:** Console → Firestore → Data: as coleções da raiz devem ser só `chancelaria_users`, `users`, `vocabNotif`. Outra coleção precisa de regra no modelo (via PR com testes) antes de publicar.
2. **UID:** Console → Authentication → Users → copie o UID da sua conta Google.
3. **Regras novas:** `node scripts/gerar-regras.js --uid SEU_UID --saida ~/regras/producao.rules`
4. **Contingência (restritiva):** `node scripts/gerar-regras.js --emergencia --saida ~/regras/emergencia.rules` — fecha tudo, **sem abrir o banco**. Só a use se for preciso estancar um problema (ver "Se algo der errado").
5. **Verificar os dois** (digite o UID de novo, copiando do Console, para conferir que é o mesmo):
   - `node scripts/verificar-regras.js ~/regras/producao.rules --uid SEU_UID` → deve imprimir ✓
   - `node scripts/verificar-regras.js ~/regras/emergencia.rules --emergencia` → deve imprimir ✓
   Se algum imprimir ✗, **não publique**.
6. **Simular** as regras novas no Rules Playground (Rules → Playground): leitura sem login em `chancelaria_users/{uid}` = negada; com seu UID e provedor `google.com` = permitida; `users/{seuUid}` = permitido; `qualquer/x` = negado.
7. **Guardar também** uma cópia das regras abertas antigas **apenas como registro histórico**, nunca para republicar.

## Publicar (somente com aprovação explícita)
Cole `~/regras/producao.rules` em Rules e publique. Em seguida, valide.

## Validar depois de publicar
- Chancelaria: recarregar, entrar com o Google, editar algo → chip "Sincronizado"; abrir em outro aparelho e ver a edição.
- Estuda+: entrar, adicionar uma palavra e um texto, recarregar e conferir que voltam da nuvem; testar a "Palavra do dia" (usa o servidor).
- Sem login (janela anônima): `curl 'https://firestore.googleapis.com/v1/projects/estudamais-e8a60/databases/(default)/documents/qualquer'` deve dar **403** (antes era 404/200).
- Console → Firestore → Usage/Monitoring: acompanhar leituras/gravações negadas nas primeiras horas.
- Conferir nas regras publicadas que não aparece "E2E" nem `return true`.

## Se algo der errado depois de publicar
**Regras não alteram nem apagam dados:** um problema de regras nunca perde dados; o que muda é só quem consegue ler/gravar. Os apps seguem guardando tudo no aparelho (localStorage) e sincronizam quando o acesso volta. **Não há pressa que justifique reabrir o banco.**

1. **Identifique o sintoma** (console do navegador: `permission-denied`; qual app; qual caminho) e confira em Firestore → Rules → Monitoring / Playground qual regra negou.
2. **Corrija com regras restritivas, nesta ordem:**
   - **Chancelaria negada para você** (chip de erro, `permission-denied` em `chancelaria_users`): quase sempre UID errado ou login que não é Google. Gere de novo com o UID correto (`gerar-regras.js --uid …`), **verifique** (`verificar-regras.js … --uid …`) e republique. O banco continua fechado para os demais durante todo o processo.
   - **Um app usa uma coleção que não estava no inventário:** não restaure nada. Adicione ao modelo uma regra restritiva para ela (dono do caminho: `request.auth.uid == uid`), por PR com teste, gere e verifique de novo e publique. Se o app estiver parado e precisar voltar antes disso, publique **temporariamente** o `producao.rules` acrescido, só no Console, de um bloco restrito ao dono (ex.: `match /colecao/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; }`) antes do "negar tudo"; valide no Playground; depois formalize no repositório. Nunca use `if true`.
   - **Problema que você não consegue localizar:** publique `~/regras/emergencia.rules` (fecha tudo). Os apps param de sincronizar, mas os dados ficam salvos nos aparelhos e no Firestore, e **o banco não fica público**. Depois investigue com calma e republique `producao.rules` (ou a versão corrigida, sempre verificada).
3. **Nunca** clique em "restaurar" numa versão do histórico sem **abrir e ler** o conteúdo: se for `allow read, write: if true`, não restaure. Só restaure versões que você consiga verificar como restritivas (por exemplo, uma publicação anterior do próprio `producao.rules`, conferida com `verificar-regras.js`).
4. Depois de qualquer correção, repita a seção "Validar depois de publicar".

## Testes
- `npm run test:rules` — testes contra o emulador (anônimo, conta autorizada, outra conta, não-Google, Estuda+, Admin SDK e as regras de emergência).
- `npm run test:rules:guard` — testes sem emulador (variante E2E nunca publicável; verificador estrito, inclusive regra permissiva em outro caminho; gerador; contingência).
- `npm run test:e2e` — as suítes de navegador, com a variante E2E.
