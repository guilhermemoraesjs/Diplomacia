# Chancelaria — instruções permanentes do projeto

A Chancelaria é a plataforma pessoal de estudos para o **CACD** (Concurso de Admissão à Carreira de Diplomata).
É um site estático (HTML, CSS e JavaScript puro, sem build), com login Google e sincronização no Firebase (Auth e Firestore).
Visão geral, módulos e comandos: [`README.md`](README.md).

## Idioma
Tudo em **português brasileiro**: conversa, conteúdo, documentação, mensagens de commit e descrição de PR.

## Limites de autonomia (obrigatórios)
Sem **autorização expressa do usuário, dada na própria conversa**, nunca:
1. fazer **merge** de PR;
2. **publicar em produção** (deploy, promoção ou qualquer ação que chegue aos aparelhos do usuário);
3. alterar as **regras do Firebase** (`infra/firestore.rules` ou as regras publicadas no projeto);
4. alterar **dados de produção** (Firestore real, contas, backups do usuário);
5. iniciar uma **unidade didática nova** antes de o usuário aprovar o planejamento pedagógico.

Autorização para uma tarefa não vale para a seguinte. Na dúvida, pare e pergunte.

## Regras gerais de trabalho
- **Edital oficial:** o programa é o Anexo III do Edital nº 1/2026 (ver [`docs/PROGRAMA_CACD.md`](docs/PROGRAMA_CACD.md)).
  `data/programa/cacd-2026.json` é **gerado** a partir da transcrição literal por `scripts/gerar-programa.js`: nunca o edite à mão.
  Nenhum conteúdo pode inventar, renomear ou "completar" item do edital.
- **Escopo:** altere só o que a tarefa pede. Não modifique módulos nem funcionalidades não relacionados, nem "aproveite" para refatorar.
- **Arquitetura:** preserve a existente: sem bundler, sem dependências novas, scripts globais na ordem do `index.html`.
  Antes de mexer num módulo, leia o documento dele:

  | Área | Documento |
  |---|---|
  | Arquitetura, armazenamento, chaves | [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) |
  | Sincronização e Firestore | [`docs/SINCRONIZACAO.md`](docs/SINCRONIZACAO.md) |
  | Visual e componentes (CSS) | [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) |
  | Versão, Service Worker, atualizador | [`docs/ATUALIZACAO.md`](docs/ATUALIZACAO.md) |
  | Programa oficial do CACD | [`docs/PROGRAMA_CACD.md`](docs/PROGRAMA_CACD.md) |
  | Aulas (conteúdo didático) | [`docs/AULAS.md`](docs/AULAS.md) |
  | Testes | [`docs/TESTES.md`](docs/TESTES.md) |
  | Simulados | [`docs/SIMULADOS.md`](docs/SIMULADOS.md) |

- **Testes:** toda alteração vem com testes compatíveis com ela (unitário, de versão e/ou E2E), executados com resultado real informado.
  Nunca afirme que passou sem ter rodado. Detalhes em [`docs/TESTES.md`](docs/TESTES.md).
- **Versão:** mudança funcional no app exige subir a versão (`npm run release:patch` ou `release:minor`). Contam como app os arquivos que
  `scripts/verificar-versao-alterada.js` define (`js/`, `css/`, `data/`, `assets/`, `vendor/`, `index.html`, `manifest.webmanifest`, `vercel.json`).
  Mudanças só em documentação, testes, scripts, `CLAUDE.md` ou `.claude/` **não** sobem a versão.
- **Falhas herdadas da `main`:** confirme sempre contra a `main` atual, registre-as no relatório do PR e trate-as como **pendências a corrigir**,
  nunca como aceitas permanentemente.
- **Git:** uma branch por tarefa e um PR para revisão. Sem push forçado em branch que não seja da própria tarefa.

## Skills do projeto (`.claude/skills/`)
| Skill | Quando acionar |
|---|---|
| `cacd-nova-unidade` | planejar e produzir uma unidade didática nova (ou ampliar uma existente) |
| `cacd-revisao-pedagogica` | revisão pedagógica **final e independente** de uma unidade, antes da integração |
| `cacd-fontes-oficiais` | pesquisar, citar ou conferir legislação, edital, documentos oficiais e bibliografia |
| `chancelaria-integracao` | validar e integrar tecnicamente qualquer PR (testes, regressões, escopo, relatório) |

As Skills apontam para os documentos de `docs/`; não repita o conteúdo deles nas Skills nem aqui.

## Coordenação (sessão principal e agentes)
- A **sessão principal** é a coordenadora: divide a tarefa, aciona as Skills e os agentes, consolida as entregas e é o
  único ponto de contato com o usuário. Não há agente coordenador separado.
- Agente **`cacd-conteudo`** (`.claude/agents/cacd-conteudo.md`): produção didática (`cacd-nova-unidade`, `cacd-fontes-oficiais`). Faz **só a revisão inicial** do próprio
  trabalho e **pode criar os testes unitários específicos da unidade** (`tests/unit/aula-<unidade>.test.js`).
- Agente **`chancelaria-engenharia`** (`.claude/agents/chancelaria-engenharia.md`): parte técnica e integração (`chancelaria-integracao`). **Revisa, executa e valida** os testes unitários
  criados pelo `cacd-conteudo`, cria e mantém os testes E2E (inclusive os da unidade) e executa a suíte completa antes da integração.
- A **revisão pedagógica final** (`cacd-revisao-pedagogica`) é uma etapa independente, nunca feita por quem redigiu a unidade.
- Se um agente não puder ser acionado, a sessão principal executa o papel dele, mantendo as mesmas etapas e a mesma separação entre redação e revisão.

### Responsáveis por diretório
| Caminho | Responsável |
|---|---|
| `data/programa/aulas/<unidade>/`, `scripts/aulas/` específicos da unidade, `tests/unit/aula-<unidade>.test.js` | conteúdo |
| `js/`, `css/`, `index.html`, `sw.js`, `manifest.webmanifest`, `tests/e2e/` (inclusive `aula-<unidade>.js`), demais `tests/` e `scripts/`, integração, documentação técnica (inclusive `docs/AULAS.md`, salvo autorização específica em outra tarefa) | engenharia |
| **Compartilhados:** `version.json`, `js/version.js`, `CHANGELOG.md`, `data/programa/aulas/index.json`, `tests/e2e/run-suites.js` | engenharia (uma alteração por PR) |
| **Sensíveis:** `data/programa/cacd-2026.json`, `data/programa/fonte/`, `infra/`, `vercel.json`, `.github/`, `CLAUDE.md`, `.claude/` | coordenação, só com autorização do usuário |

- Tarefas em paralelo só quando **não** tocam os mesmos arquivos; havendo dois escritores simultâneos, cada um usa sua branch (ou worktree)
  e a coordenação integra depois.
- Cada etapa termina com prestação de contas: o que foi feito, arquivos alterados, testes executados (com resultado), falhas e pendências.
