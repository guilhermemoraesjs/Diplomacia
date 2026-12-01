# Programa oficial do CACD (Edital nº 1/2026, Anexo III)

## Fonte e versão
- **Documento:** Edital nº 1, de 28 de janeiro de 2026 — Concurso Público de Admissão à Carreira de Diplomata (Instituto Rio Branco/MRE; execução Cebraspe), **Anexo III — Dos objetos de avaliação**.
- **PDF do Edital nº 1 consultado:** 64 páginas, obtido em 01/12/2026; SHA-256 `99817861f5d954c6187411a079bddd78b99e890cf9d134d17b4da45254c1dc6f` (registrado em `data/programa/cacd-2026.json`).
- **Transcrição extraída do Edital nº 1 original.**
- **Retificação conferida — Edital nº 2, de 10/02/2026** (PDF de 7 páginas; SHA-256 `b93497bd5a38702050bc6e42e297c34d74a852ee82ec0358b1e848c8888aac5c`, registrado no JSON): retifica o subitem 6.2, inclui o subitem 6.2.1 e republica o **Anexo IV** (critérios de avaliação e aplicação das provas da Segunda Fase), "permanecendo inalterados os demais itens e subitens" do Edital nº 1. O documento **não contém o Anexo III** e **não o altera**: o programa cadastrado permanece válido conforme a versão atualizada até essa retificação. Nenhum dos 364 itens oficiais nem dos 209 desdobramentos foi modificado por causa dela.
- **Não verificado:** retificações posteriores ao Edital nº 2 (se houver). Ao surgir uma, repita a conferência (`scripts/conferir-edital.js <edital-1.pdf> <retificação.pdf>` cobre o Edital nº 2) e, se o Anexo III mudar, siga "Atualizar a partir de uma retificação".

## Arquivos
| Arquivo | Papel |
|---|---|
| `data/programa/fonte/anexo-iii-cacd-2026.txt` | **Transcrição literal** do Anexo III (habilidades e uma linha por disciplina) |
| `scripts/gerar-programa.js` | Gera `data/programa/cacd-2026.json` **só** a partir da transcrição (`--check` falha se o JSON divergir) |
| `data/programa/cacd-2026.json` | Árvore curricular (somente leitura no app) |
| `scripts/conferir-edital.js <edital-1.pdf> [<edital-2.pdf>]` | Compara a transcrição com o PDF por uma extração independente (`pdftotext -raw`) e, com o 2º PDF, confere a retificação nº 2 (SHA-256, itens alterados, ausência do Anexo III) |
| `js/programa.js`, `css/modulos.css` | Interface (Diplomacia → Programa CACD; menu "Programa do CACD") |
| `tests/unit/programa-dados.test.js`, `tests/e2e/programa.js` | Fidelidade ao edital e uso (desktop e iPhone) |

## Modelo
- **Disciplina → eixo temático (1) → assunto (2) → subassunto (3) → tópico específico (4)**, com a numeração do edital (`n`; `nl` guarda o número como impresso, p. ex. `3.4.`).
- **Nó oficial:** item numerado; `t` = texto literal. **Desdobramento** (`d:true`, ↳ na tela): organização **pedagógica**, não oficial — um trecho literal de uma folha oficial que enumera assuntos distintos (frases do item, itens separados por `;`, e listas após `:` só em itens conferidos: `LISTAS_POR_VIRGULA`). Nunca acrescenta texto.
- **Unidade de estudo** (conta no progresso) = nó sem filhos (item oficial sem desdobramento ou o próprio desdobramento). Pais mostram o agregado e permitem marcar todos os filhos.
- **Fases:** a do cabeçalho de cada disciplina ("Primeira e Segunda Fases", "Primeira Fase", "Segunda Fase"); o edital **não** distingue fase por assunto, exceto a Língua Inglesa, que traz itens próprios para cada fase (numeração própria: `li.f1.*`, `li.f2.*`).
- **Idioma adicional:** `Língua Espanhola` e `Língua Francesa` são alternativas; a opção escolhida entra no progresso geral.

## Progresso e persistência
Chave `programa_progresso` (nuvem e backup, como as demais): lista `[{id, st, atualizadoEm}]`, `st` = 0 não iniciado · 1 estudando · 2 estudado · 3 revisado; `{id:'_idioma', v:'esp'|'fra'}`. Por ser lista de objetos com `id`, a sincronização mescla por item entre aparelhos (vence a edição mais recente). Itens voltados a "não iniciado" ficam 30 dias na lista para propagar o desfazer.

## Cobertura (contagem oficial, conferida à mão no edital)
| Disciplina | Fases | Eixos | Itens oficiais numerados | Desdobramentos | Unidades de estudo |
|---|---|---|---|---|---|
| Língua Portuguesa | 1ª e 2ª | 2 | 11 | 24 | 28 |
| Língua Inglesa | 1ª e 2ª (itens por fase) | 4 | 4 | 4 | 7 |
| História do Brasil | 1ª e 2ª | 11 | 62 | 35 | 78 |
| História Mundial | 1ª | 8 | 67 | 7 | 64 |
| Geografia | 1ª e 2ª | 7 | 30 | 0 | 23 |
| Política Internacional | 1ª e 2ª | 19 | 42 | 14 | 47 |
| Economia | 1ª e 2ª | 5 | 109 | 0 | 85 |
| Direito | 1ª e 2ª | 35 | 35 | 125 | 137 |
| Língua Espanhola | 2ª | 2 | 2 | 0 | 2 |
| Língua Francesa | 2ª | 2 | 2 | 0 | 2 |
| **Total** | | **95** | **364** | **209** | **473** |

## Atualizar a partir de uma retificação
1. Edite `data/programa/fonte/anexo-iii-cacd-2026.txt` (uma linha por disciplina, texto literal). 2. `node scripts/gerar-programa.js`. 3. Atualize `fonte` no gerador (documento, SHA-256) e as contagens esperadas em `tests/unit/programa-dados.test.js`. 4. `node scripts/conferir-edital.js <novo.pdf>` e `npm test`.

## Aulas (Etapa 2)
O conteúdo didático fica em `data/programa/aulas/` e se vincula ao item oficial **sem alterar o programa** (ver `docs/AULAS.md`). A primeira unidade é *Acentuação gráfica* (item 1.1).

## Fora do escopo
Ligação do progresso do programa com Cronograma/Central (próximas etapas).
