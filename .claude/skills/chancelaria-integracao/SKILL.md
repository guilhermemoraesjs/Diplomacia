---
name: chancelaria-integracao
description: Roteiro de validação e integração técnica de um PR da Chancelaria (escopo, revisão e execução dos testes, unitários/versão/E2E, comparação de falhas com a main, responsividade, integridade do edital, versão, Firebase e dados, relatório final). Use ao fechar qualquer PR e ao fazer a conferência final antes de pedir autorização de merge.
---

# Integração e validação técnica

Papel: parte técnica e integração (futuro agente `chancelaria-engenharia`; até lá, a sessão principal).
Comandos e suítes: [`docs/TESTES.md`](../../../docs/TESTES.md). Versão e Service Worker: [`docs/ATUALIZACAO.md`](../../../docs/ATUALIZACAO.md).
Dados e Firestore: [`docs/SINCRONIZACAO.md`](../../../docs/SINCRONIZACAO.md) e [`docs/ARQUITETURA.md`](../../../docs/ARQUITETURA.md). Visual: [`docs/DESIGN_SYSTEM.md`](../../../docs/DESIGN_SYSTEM.md).

## 1. Escopo
- `git diff --stat origin/main...HEAD`: cada arquivo alterado tem de pertencer à tarefa (tabela de responsáveis no `CLAUDE.md`).
  Arquivo fora do escopo = remover do PR ou justificar ao usuário.
- Compartilhados (`version.json`, `CHANGELOG.md`, `data/programa/aulas/index.json`, `tests/e2e/run-suites.js`) alterados uma vez, de forma coerente.

## 2. Testes da unidade: revisão dos unitários (criados pelo conteúdo) e E2E (criados aqui)
- Revise `tests/unit/aula-<unidade>.test.js`, criado pelo conteúdo.
- Crie ou mantenha `tests/e2e/aula-<unidade>.js` (responsabilidade desta Skill): acesso pelo Programa, leitura de **todas** as aulas, progresso
  (registro na lista do Programa, sem alterar o item oficial), exercícios, e desktop (1280 px) e iPhone (390 e 320 px); inclua a suíte em `run-suites.js`.
- Em ambos: cada verificação testa algo real, sem asserção que sempre passa
  (política contra falso positivo em `docs/TESTES.md`), sem posição de gabarito fixa, sem esperas frágeis.
- Teste de layout precisa abrir a tela **visível** (elemento oculto mede 0 e passa em falso).
- Exigências devem respeitar a estrutura real da aula (ex.: página de exercícios sem sumário) **sem** reduzir a cobertura.
- Se faltar cobertura, complete; registre no relatório o que foi ajustado.

## 3. Execução
- `npm test` (unitários + versão + guarda de versão).
- `npm run test:e2e` completo (ou as suítes pertinentes durante o trabalho, e o completo antes do relatório final).
  Neste ambiente: `CHROMIUM_PATH=/opt/pw-browsers/chromium` e `npx --no-install firebase …` se `firebase` não estiver no PATH.
- Depois do push, confira o **CI do GitHub** (`gh api repos/<dono>/<repo>/commits/<sha>/check-runs`) e leia o log do job que falhar.

## 4. Falhas: herdadas × novas
- Toda falha é comparada com o CI da **`main` atual** (mesma mensagem e mesmos valores). Só é "herdada" se existir igual na `main`.
- Falha que só aparece no PR é **nova** e bloqueia o merge, mesmo que não se reproduza localmente: instrumente o teste para obter a evidência
  no CI (ex.: listar o elemento que estoura a largura) e corrija a causa no elemento responsável (nunca `overflow-x:hidden` para esconder).
- Falhas herdadas vão para o relatório como **pendências a corrigir** (não são aceitas permanentemente).

## 5. Verificações obrigatórias
- **Responsividade:** desktop (1280 px) e iPhone (390 e 320 px), sem rolagem horizontal; alvos de toque ≥ 44 px.
- **Demais módulos:** nenhuma alteração fora do escopo; suítes dos outros módulos sem falha nova.
- **Edital:** `data/programa/cacd-2026.json` idêntico ao da `main` (hash) e `node scripts/gerar-programa.js --check` sem divergência;
  conteúdo novo não altera a situação de itens oficiais no Programa.
- **Versão:** sobe se e somente se o guarda `scripts/verificar-versao-alterada.js` considerar arquivo do app alterado; não sobe para
  documentação, testes, scripts, `CLAUDE.md` ou `.claude/`.
- **Firebase e dados:** nenhuma mudança em `infra/firestore.rules`, nenhuma chave nova sem documentação em `docs/ARQUITETURA.md`,
  nada gravado em produção. Testes só contra o emulador.

## 6. Commit, push e PR
- Commit na branch da tarefa; push só nela. Descrição do PR com escopo, testes e falhas herdadas.
- **Pare aqui.** Merge e publicação em produção só com autorização expressa do usuário (ver `CLAUDE.md`).

## Relatório final
1. Estado do PR e commit atual. 2. Arquivos alterados (por área). 3. Testes executados e resultados reais (local e CI).
4. Falhas novas (deve ser zero) e falhas herdadas da `main`, separadas. 5. Integridade: edital, Firebase, dados, demais módulos.
6. Riscos e pendências. 7. Recomendação (MERGE / NÃO MERGE), aguardando a autorização do usuário.
