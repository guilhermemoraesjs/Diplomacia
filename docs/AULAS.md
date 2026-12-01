# Aulas do Programa do CACD (Etapa 2)

Conteúdo didático ligado aos itens **oficiais** do edital (ver `docs/PROGRAMA_CACD.md`). A primeira unidade, **piloto**, é
*Acentuação gráfica* (Língua Portuguesa, item 1.1). O edital e a árvore curricular **não são alterados**.

## Como o aluno chega às aulas
- **Programa CACD → Língua Portuguesa:** banner "Aulas" no topo da disciplina.
- **Árvore do edital:** o item 1.1 (e o seu desdobramento "ortografia, acentuação e pontuação") mostra o atalho **Aula**; o detalhe do item também lista a aula.
- **Dentro da unidade:** página com as 14 partes agrupadas (Fundamentos, Regras, Consolidação, Prática), botão *Começar/Continuar*, vínculo com o item oficial e as fontes. Cada aula tem sumário "Nesta aula", navegação anterior/próxima e botão **Marcar aula como concluída**.

## Progresso (sem sistema paralelo)
Cada aula concluída é um registro `{ id: "aula:<unidade>:<aula>", st: 2, atualizadoEm }` na **mesma lista `programa_progresso`** do Programa:
sincronizada com o Firestore, incluída no backup e mesclada por `id` entre aparelhos. Nenhuma chave nova. O progresso dos itens do edital
**não é tocado**: a unidade cobre só uma parte do item 1.1 (ortografia, pontuação e legibilidade virão depois), então a situação do item
continua sendo decisão do aluno. Respostas dos exercícios ficam só na sessão (não são gravadas). A última aula lida fica em
`localStorage` (`chancelaria_aula_ultima`, local ao aparelho).

## Arquivos
| Arquivo | Papel |
|---|---|
| `data/programa/aulas/index.json` | Catálogo de unidades (disciplina, item oficial, arquivo) |
| `data/programa/aulas/<unidade>/unidade.json` | Metadados: vínculo com o edital, lista e agrupamento das aulas, **fontes**, divergências, limitações |
| `data/programa/aulas/<unidade>/aNN.json` | Uma aula (seções e blocos); `a13` = exercícios; `a14` = revisão ativa |
| `data/programa/aulas/<unidade>/verificacao-volp.json` | **Evidência** da conferência de cada palavra no VOLP (gerada por script) |
| `data/programa/aulas/<unidade>/lemas.json` | Formas (plurais, verbos) → lema, para conferir no VOLP o que ele não lista como entrada |
| `js/aulas.js` + bloco `.au-*` de `css/modulos.css` | Leitor (aulas, resumo, exercícios, revisão ativa) |
| `scripts/aulas/motor-acentuacao.js` | Motor de regras independente (sílabas + tônica → acento exigido), só para testes |
| `scripts/aulas/verificar-volp.js` | Consulta o VOLP online e grava `verificacao-volp.json` |
| `tests/unit/aula-acentuacao.test.js`, `tests/e2e/aula-acentuacao.js` | Qualidade do conteúdo; uso (desktop e iPhone) |

## Blocos de conteúdo
`p`, `h`, `lista`, `def`, `tabela`, `palavras`, `regra`, `resolvido`, `pense` (resposta escondida), `erros`, `cartoes`, `atividade`, e as caixas
`atencao`, `alerta`, `pegadinha`, `aviso`, `fonte`, `divergencia`. Texto com `**negrito**` e `*itálico*` (sempre escapado; nunca HTML).
Palavras de exemplo: `"palavra|sí-LA-bas"` (tônica em maiúsculas); terceiro campo `a` (vogal aberta, ditongos éi/éu/ói) ou `dif` (caso do Acordo fora das regras gerais).

## Portões de qualidade (todos automáticos)
1. **Vínculo:** o texto do item oficial na unidade é igual ao de `cacd-2026.json`, e o SHA-256 desse arquivo está fixado no teste.
2. **Regras:** cada palavra de exemplo passa pelo motor (posição da tônica, terminação, hiato, ditongo…); grafia ≠ regra reprova.
3. **VOLP:** cada grafia "certa" é conferida (verbete, flexão, lema ou texto do Acordo/Nota explicativa); as "erradas" não podem constar do VOLP, exceto se forem **outra palavra** (ex.: *publico*, de *publicar*), caso em que o texto avisa (`h`).
4. **Exercícios:** gabarito comentado em todos; origem autoral declarada (etiqueta **"autoral"**, sem sugerir equivalência com a banca); nada se apresenta como questão oficial.
   - **Remissão:** todo comentário (`exp`) de exercício e de item de bloco traz "(Aula N, seção M)" no próprio texto (não há campo próprio); o teste confere que a aula e a seção existem.
   - **Pistas de comprimento:** a alternativa certa não pode ser a mais longa em mais de ~35% dos itens de múltipla escolha, nem passar de 1,6 vez a mediana das erradas; nos blocos, os itens Certo não podem ser em média mais de 20% mais longos que os Errado, e o item mais longo do bloco não pode ser Certo em mais de 5 dos 8 blocos. Não se exige balanceamento matemático de letras: só se protege contra pistas artificiais.
   - **Banca:** nenhuma afirmação sobre banca ou prova nas aulas (varredura com lista branca mínima); questões de cinco alternativas são declaradas "prática complementar", fora do formato de 1ª fase.
   - **Recorte:** a Base XII (acento grave, crase) está fora da unidade e é registrada em `unidade.json` com destino Morfossintaxe (lp.1.2).
5. **Fontes:** URL e SHA-256 dos PDFs; somente fontes oficiais (sem enciclopédias); pendências de conferência registradas; referências não consultadas marcadas como tal; divergências registradas.

## Atualizar ou criar uma unidade
1. Escreva `aNN.json` e `unidade.json` (siga a unidade-piloto). 2. Rode `node scripts/aulas/verificar-volp.js <unidade> --texto acordo=<txt> --texto nota=<txt>`.
3. `npm test` (unitários) e `npm run test:e2e`. 4. Suba a versão (`npm run release:minor`) se mexer em `js/` ou `css/`.
