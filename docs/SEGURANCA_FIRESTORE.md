# Segurança do Firestore (projeto `estudamais-e8a60`)

O projeto é compartilhado: **Diplomacia/Chancelaria** (`chancelaria_users/…`) e **Estuda+** (`users/…`, `vocabNotif/…`).
Antes desta mudança as regras publicadas eram `allow read, write: if true` (qualquer pessoa lia e gravava tudo).

## Modelo de acesso
| Caminho | Quem acessa |
|---|---|
| `chancelaria_users/{uid}` e `/dados/*`, `/backup/*` | só o UID autorizado, só com login Google, só o próprio caminho |
| `users/{uid}` e `/texts/*` (Estuda+) | qualquer conta autenticada, apenas o próprio `uid` |
| `vocabNotif/{uid}` | ninguém pelo navegador (o servidor usa o Admin SDK, que ignora as regras) |
| qualquer outro caminho | negado |

## Arquivos
- `infra/firestore.rules` — MODELO com `__UID_PROPRIETARIO__`. Publicado por engano, nega a Chancelaria (falha fechada).
- `scripts/gerar-regras.js` — gera o arquivo final (`--uid`) ou a variante de testes (`--e2e`).
- `scripts/verificar-regras.js` — conferência obrigatória antes de publicar.
- `infra/emulador/firestore.e2e.rules` — variante **aberta, só para o emulador**. NUNCA publicar.
- `infra/firebase.emulador.json` — config do emulador (usa a variante E2E). `infra/firebase.json` continua apontando para o modelo.

## Publicar (somente com aprovação explícita; passo a passo)
1. **Backup:** Console → Firestore → Rules → copie o texto atual para um arquivo seu.
2. **Inventário:** Console → Firestore → Data: as coleções da raiz devem ser só `chancelaria_users`, `users`, `vocabNotif`. Outra coleção precisa de regra antes.
3. **UID:** Console → Authentication → Users → copie o UID da sua conta Google.
4. **Gerar fora do repositório:** `node scripts/gerar-regras.js --uid SEU_UID --saida ~/regras-final.rules`
5. **Verificar:** `node scripts/verificar-regras.js ~/regras-final.rules` (deve imprimir ✓).
6. **Simular** no Rules Playground (Rules → Playground): leitura sem login em `chancelaria_users/{uid}` = negada; com seu UID e provedor google.com = permitida; `users/{seuUid}` = permitido.
7. **Publicar** (colar o arquivo e clicar em Publicar).
8. **Validar** — ver abaixo.

## Validar depois de publicar
- Chancelaria: recarregar, entrar com o Google, editar algo → chip "Sincronizado"; abrir em outro aparelho e ver a edição.
- Estuda+: entrar, adicionar uma palavra, recarregar e conferir que sincroniza; testar "Palavra do dia" (usa o servidor).
- Sem login (janela anônima): `curl https://firestore.googleapis.com/v1/projects/estudamais-e8a60/databases/(default)/documents/qualquer` deve dar **403** (antes era 200).
- Console → Firestore → Usage/Monitoring: acompanhar leituras/gravações negadas nas primeiras horas.

## Reverter
Console → Rules → histórico de versões → restaurar a anterior (1 clique). Dados não são alterados por regras.

## Testes
- `npm run test:rules` — 22 testes contra o emulador (anônimo, conta autorizada, outra conta, não-Google, Estuda+, Admin SDK).
- `npm run test:rules:guard` — 10 testes sem emulador (variante E2E nunca publicável, verificador, gerador).
- `npm run test:e2e` — as suítes de navegador, com a variante E2E.
