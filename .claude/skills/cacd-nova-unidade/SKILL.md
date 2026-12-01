---
name: cacd-nova-unidade
description: Roteiro para planejar e produzir uma unidade didática nova da Chancelaria (aulas, exemplos, exercícios em níveis até o CACD, gabaritos comentados, testes unitários da unidade e registro de fontes), no padrão aprovado na unidade-piloto "Acentuação gráfica". Use ao iniciar ou ampliar qualquer unidade do Programa do CACD.
---

# Nova unidade didática do CACD

Referência de qualidade: a unidade-piloto `data/programa/aulas/lp-acentuacao/` (aprovada pelo usuário).
Esquema de arquivos, blocos de conteúdo, progresso e portões de qualidade: **[`docs/AULAS.md`](../../../docs/AULAS.md)** (leia antes; não repita aqui).
Papel: produção didática (futuro agente `cacd-conteudo`; até lá, a sessão principal).

## Fase A — Planejamento (nada é escrito em `data/` antes da aprovação)
1. **Item do edital.** Localize em `data/programa/cacd-2026.json` o item oficial e os desdobramentos que a unidade cobre
   (ver [`docs/PROGRAMA_CACD.md`](../../../docs/PROGRAMA_CACD.md)). Copie o texto **literal**; declare o **recorte** quando a unidade
   cobrir só parte do item. Nunca crie, renomeie ou complete item do edital.
2. **Fontes.** Faça a pesquisa com a Skill `cacd-fontes-oficiais`. Liste o que foi consultado, o que não foi e o que ficou pendente.
3. **Estrutura pedagógica.** Proponha ao usuário:
   - aulas na ordem, cada uma com objetivo e pré-requisitos (fundamentos primeiro; nada é cobrado antes de ser ensinado);
   - para cada aula, os conceitos, os exemplos comentados previstos e as "pegadinhas" do tema;
   - exercícios por nível (básico, intermediário, avançado, **CACD**), formatos (múltipla escolha, certo/errado, blocos contextualizados) e quantidade;
   - revisão ativa (resumo, cartões, atividades, calendário espaçado);
   - fontes previstas, limitações conhecidas e o que fica fora do recorte.
4. **Pare e aguarde a aprovação do usuário.** Sem aprovação explícita do planejamento, não comece a redação.

## Fase B — Redação
- **Gradual:** do conceito introdutório ao nível CACD. Defina cada termo técnico antes (ou no momento) do primeiro uso.
- **Aprofundado:** explique o *porquê* das regras, as exceções e os casos-limite; não reduza a listas de regras.
- **Exemplos comentados passo a passo** (bloco `resolvido`): enunciado → raciocínio em passos → resposta.
  Use também `pense` (pergunta com resposta escondida), `pegadinha`, `alerta` e `erros` (errado × certo × regra).
- **Afirmações normativas** (lei, acordo, edital, gramática) só com fonte registrada; divergências entre fontes viram bloco `divergencia`.
- **Conteúdo original e autoral.** Não reproduza textos protegidos nem apresente questão autoral como oficial.

## Fase C — Exercícios e gabaritos
- Quatro níveis, dificuldade crescente, cobrindo **todas** as aulas. No nível CACD, itens de certo/errado em blocos contextualizados e
  múltipla escolha no estilo da banca, rotulados como **autorais**.
- **Uma única resposta defensável** por item. Gabarito comentado em todos: por que a certa está certa **e** por que cada errada está errada,
  sempre remetendo à regra ensinada (aula/seção).
- **Equilíbrio:** distribua as letras corretas e a proporção certo/errado (sem padrão previsível); embaralhe as alternativas.
- Respostas dos exercícios não geram progresso; só a conclusão das aulas grava (ver `docs/AULAS.md`).

## Fase D — Testes unitários da unidade (criados aqui; revisados e validados pela integração)
- `tests/unit/aula-<unidade>.test.js`: vínculo literal com o edital (e hash de `cacd-2026.json`), estrutura das aulas, blocos válidos,
  exercícios (gabarito comentado, origem autoral, equilíbrio), fontes com URL/identificação, pendências registradas.
- Verificadores específicos do tema (como o motor de regras e o VOLP da acentuação) vão em `scripts/aulas/`, com evidência gravada na unidade.
- **Testes E2E não são criados aqui:** a criação e a manutenção de `tests/e2e/` (inclusive `aula-<unidade>.js`) são da Skill
  `chancelaria-integracao` (futuro agente `chancelaria-engenharia`), que também revisa os testes unitários, executa a suíte completa e valida a integração.
  No relatório, indique o que o E2E da unidade precisa cobrir (acesso, leitura das aulas, progresso, exercícios, desktop e iPhone).

## Fase E — Registro e revisão inicial
- Em `unidade.json`: fontes consultadas, indicadas e não consultadas, divergências, **limitações** e **pendências** (o que não pôde ser confirmado).
- **Revisão inicial do autor:** releia contra o checklist de `cacd-revisao-pedagogica` e corrija o que achar. Ela **não substitui** a revisão
  pedagógica final, que é independente.
- Entregue um relatório: arquivos criados, decisões de recorte, fontes, pendências, testes unitários criados e o que precisa de validação técnica.

## Limites
Sem autorização expressa: não altere `cacd-2026.json`, `js/`, `css/` ou outros módulos, não faça merge e não publique (ver `CLAUDE.md`).
Arquivos compartilhados (`data/programa/aulas/index.json`, `version.json`, `CHANGELOG.md`, `run-suites.js`), `tests/e2e/` e `docs/AULAS.md` ficam com a integração.
