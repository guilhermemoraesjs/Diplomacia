# Changelog

## v1.7.2 — Acentuação gráfica: correções de conteúdo e rótulo "autoral"
**Conteúdo:** revisão pedagógica das aulas e dos exercícios da unidade: comentários dos gabaritos com remissão "(Aula N, seção M)" para o aluno rever a explicação; alternativas e itens reformulados para não haver pistas de tamanho; novo exercício intermediário (i17); afirmações sobre a banca retiradas; a Base XII (acento grave, crase) fica fora do recorte e será tratada na futura unidade de Morfossintaxe (lp.1.2); fontes, pendências e limitações revistas.
**Rótulo:** os blocos do nível CACD passam a exibir apenas "autoral" (sem "estilo CACD"), para não sugerir equivalência com a banca.
**Testes:** unitário `aula-acentuacao` (19): remissões válidas em todo gabarito, limites de pista de comprimento, varredura de afirmações sobre a banca, `consultadoEm` como data ISO, Base XII/Morfossintaxe e plural em -m. E2E da unidade: b08 e c01 passam a ler o gabarito dos dados (sem posição fixa).
**Integridade:** `cacd-2026.json` (hash fixado), progresso `aula:<unidade>:<aula>` e Firebase intactos.

## v1.7.0 — Aulas no Programa do CACD: unidade-piloto "Acentuação gráfica" (Língua Portuguesa, item 1.1)
**Aulas:** curso de 14 partes, do iniciante ao nível CACD: introdução (acento tônico × gráfico), pré-requisitos (sílabas, encontros vocálicos, tônica e classificação), regras (proparoxítonas e aparentes, paroxítonas, oxítonas e monossílabos, ditongos abertos, hiatos, diferenciais e formas verbais), o Acordo Ortográfico, exceções e erros frequentes, resumo em quadros, **exercícios em 4 níveis** (46 questões avulsas e 8 blocos CACD de certo/errado, todos com gabarito comentado e rotulados como autorais) e revisão ativa (22 cartões, 6 atividades, calendário espaçado, caderno de erros).
**Integração:** atalho "Aula" no item 1.1 do Programa, banner em Língua Portuguesa, leitor com sumário e navegação entre aulas. A conclusão de cada aula usa a **mesma lista de progresso do Programa** (sem chave nova); o progresso dos itens do edital não é alterado.
**Fidelidade:** o texto do item 1.1 e o arquivo `cacd-2026.json` permanecem intactos (hash fixado em teste). Regras baseadas no texto do Acordo Ortográfico (Bases VII–XIV), no Decreto nº 6.583/2008 e no VOLP; cada palavra de exemplo foi conferida por um motor de regras e no VOLP (611 grafias). Divergências e limitações estão na página da unidade.
**Testes:** unitário `aula-acentuacao` (13) e suíte E2E `aula-acentuacao` (60: acesso, leitura, progresso, sincronização, exercícios, desktop e iPhone).

## v1.6.0 — Programa oficial do CACD (Edital nº 1/2026, Anexo III)
**Programa CACD** (Diplomacia → *Programa CACD*, também no menu "Programa do CACD"): estrutura curricular completa do conteúdo programático, com as 8 disciplinas e o idioma adicional (Língua Espanhola **ou** Francesa, 2ª fase), na ordem e com a numeração do edital. Entre em uma disciplina, expanda e recolha eixos, assuntos, subassuntos e tópicos, abra cada item (texto literal, caminho, incidência por fase) e marque *não iniciado · estudando · estudado · revisado*. Progresso por disciplina e geral, filtro "ainda não estudados", filtro por fase e busca por texto ou número.
**Fidelidade:** os dados saem da **transcrição literal** do Anexo III (`data/programa/fonte/`) por `scripts/gerar-programa.js`; itens numerados = texto oficial; os "desdobramentos" (↳) são organização pedagógica marcada como tal (trechos literais, nunca texto novo). Conferido contra o PDF por `scripts/conferir-edital.js` (SHA-256 do PDF registrado). Incidência por fase = a do cabeçalho de cada disciplina no edital (História Mundial só na 1ª fase; Espanhol/Francês só na 2ª; Inglês com itens próprios em cada fase).
**Retificação:** o Edital nº 2, de 10/02/2026 (altera o item 6.2, inclui o 6.2.1 e republica o Anexo IV; demais itens inalterados) foi conferido e **não altera o Anexo III**; a fonte fica registrada no JSON, na tela e em `docs/PROGRAMA_CACD.md`. Nenhum item do programa mudou.
**Persistência:** chave nova `programa_progresso` (lista mesclada por item entre aparelhos), incluída na nuvem e no backup. "Matérias e edital" (edição livre) continua como estava.
**Testes:** `tests/unit/programa-dados.test.js` (13: cobertura e fidelidade ao edital) e suíte E2E `programa` (57: navegação, hierarquia, progresso, persistência, sincronização, fases, desktop e iPhone). Nada de aulas, resumos ou questões nesta etapa.

## v1.5.0 — navegação do celular, feedback dos Simulados e atualização no estilo Minha-Leitura
**Navegação:** a barra inferior do celular agora é Central · Cronograma · **Simulados** · **Flashcards** · Revisão · Mais. Questões passa para a folha "Mais".
**Simulados (modo Estudo):** o resultado ficou impossível de confundir. Painel grande "Você acertou!" (verde, ✓) ou "Você errou" (vermelho, ✕) com a sua resposta e o gabarito oficial; as alternativas dizem "Sua resposta" e "Gabarito" (com ícones, sem depender só da cor); placar de acertos/erros da sessão; grade de itens verde/vermelha com legenda. Depois do feedback a resposta fica travada (evita trocar por clique acidental) e há "Refazer este item". No modo "Simulado (só no final)" nada muda: sem feedback e com troca de resposta.
**Atualização (como no Minha-Leitura):** aviso no **topo** "Nova versão disponível (vX) · Atualizar agora", que fica até atualizar (o "Depois" de 2 h foi removido, pois escondia a atualização de quem voltava ao site); linha "Versão do app vX · Verificar atualização" abaixo do título da Central, que vira "Atualizar para vY" quando há versão nova. **Toda mudança no app exige versão nova:** `scripts/verificar-versao-alterada.js` roda em `npm test` e no CI de cada Pull Request.
**Testes:** suíte `simulados` com o bloco de feedback (57 verificações), `atualizacao` com aviso no topo/sem "Depois"/linha de versão, `tests/version/guarda.test.js` e navegação do celular com os 6 botões.

## v1.4.0 — Simulados com texto de apoio e comando; provas de 2025 completas
**Simulados:** cada item mostra o **texto de apoio** (com título e fonte) e o **comando** do seu bloco, como no caderno da banca. No computador o texto fica numa coluna ao lado, com rolagem própria; no celular vem antes do item e pode ser recolhido. A matéria impressa no caderno aparece no cabeçalho do item ("Língua Portuguesa · Item 14"). Itens anulados mostram a justificativa oficial e itens com gabarito alterado mostram "de X (preliminar) para Y (definitivo)". A grade de navegação de provas longas ganhou área rolável compacta, comporta números de 3 dígitos e acompanha o item atual; ao avançar no celular a tela volta ao início do item.
**Dados:** 1ª fase do CACD 2025 refeita a partir do caderno oficial e do Gabarito Oficial Definitivo: **manhã** (120 itens; 20 divergiam do caderno, entre eles o 117, que era o comando do grupo seguinte) e **tarde** (120 itens, nova). As 8 matérias do caderno substituem o "A classificar", e os filtros "Por disciplina" passam a funcionar para 2025. Formato v2 com grupos (`docs/SIMULADOS.md`); provas antigas (v1) seguem iguais.
**Correções:** o flashcard criado a partir de um erro nos Simulados saía com a frente vazia e "Resposta correta: undefined" (lia o índice leve em vez da questão); o marcador "A classificar" aparecia como tema nos rankings, na busca global e nas questões relacionadas da Biblioteca; o Service Worker servia a cópia antiga dos dados das provas por uma sessão depois de uma correção (agora rede primeiro, com cache como plano B).
**Testes:** `tests/unit/simulados-dados.test.js` (gabarito oficial, anulados, matérias por faixa, grupos, justificativas e regressões de extração); suíte E2E `simulados` (44 verificações) e bloco de cache de dados na suíte `atualizacao`.

## v1.3.0 — Redesign 2026
**Design system:** tokens únicos em `modern.css` (paleta navy/grafite/dourado refinada, tipografia Inter + Source Serif 4, espaçamento, raios, sombras, movimento), contraste WCAG AA verificado nos dois temas, componentes padronizados (botões, campos, abas sublinhadas, chips, badges, faixas de indicadores, estados vazios, alertas, seção recolhível, modais com ações fixas). `style.css` não declara mais tokens; cores fixas trocadas por tokens; ~20 KB de CSS morto removidos (só seletores sem uso comprovado). Ver `docs/DESIGN_SYSTEM.md`.
**Central de Estudos:** cabeçalho com contexto do dia, resumo com anel da meta + tarefas/questões/revisões + matérias previstas, Despacho do Dia agrupado (prioritárias, hoje, revisões, questões, concluídas), Desempenho com KPIs e gráfico de 14 dias com linha de meta, desempenho por matéria e acesso rápido.
**Navegação:** barra superior com grupo/página, menu lateral compacto (todos os itens visíveis em 1366×900), item ativo mais claro, barra inferior com pílula no item ativo, folha "Mais" em grade de 4.
**Módulos:** cabeçalhos uniformes (Países, Flashcards, Simulados, Biblioteca), Flashcards com chamada principal, Simulados/Flashcards com grade de indicadores sem órfãos, Biblioteca em duas colunas, Países com cartões neutros, Matérias sem verde/emoji, Cronograma com revisões manuais recolhíveis, nomes de matéria exibidos sem emoji (dados intactos).
**Celular:** filtros e abas em linha rolável, dias vazios compactos, indicadores em 3 colunas, filtros de questões em 2 colunas, revisão com botões largos, margem de 12 px em telas ≤360 px.
**Correções:** Países ficava em branco depois de usar subabas de outro módulo (`goSub` desativava subabas de todas as telas); filtros avançados e favoritos de Países chamavam funções inexistentes; lista da Biblioteca não atualizava ao abrir a aba; regra fora de ordem anulava as duas colunas da Biblioteca; nomes de matéria/estante sem escape de HTML.

## v1.2.1 — correções do atualizador (achadas pelo CI do GitHub)
O aviso "a atualização ainda não foi carregada" (com **Forçar atualização**) era apagado/sobrescrito pela verificação periódica; clique duplo em Forçar contava duas tentativas. O CI do GitHub reprovou `atualizacao` por uma corrida no teste; ela revelou os dois bugs. Teste agora aguarda a navegação e cobre o clique duplo.

## v1.2.0 — migração do Firestore
Migração gradual e reversível do documento único para um documento por chave (botão em Backup e segurança): teste de permissão, snapshot obrigatório, cópia de segurança na nuvem, validação transacional, retomada, reversão, coexistência com clientes 1.1.0. Suíte `migracao-emulador` (47 verificações).

## v1.1.0 — segunda rodada (confiabilidade e proteção de dados)
**Sincronização:** fila serializada, carimbos por edição, transação com `__meta`, conflito entre aparelhos (mesclagem por id), retentativas,
indicador de estado (local/pendente/enviando/offline/falha/sincronizado). **Backup e segurança:** formato v2 com hash, validação,
backup de segurança obrigatório, confirmação, rollback e verificação, rascunho incluído, histórico de 10 pontos, verificação de integridade.
**Revisão:** método global adaptativo/fixo (intervalos configuráveis) usado por flashcards, Biblioteca e hub; lapsos, dificuldade e método no histórico.
**Atualizador:** instalação atômica, falhas tratadas, sem ciclos, diagnóstico código × Service Worker. **Testes:** suíte E2E real com Firebase Emulator,
falhas simuladas, persistência em ciclo, 4 tamanhos de tela. **Correções:** ver `docs/RELATORIO_SEGUNDA_AUDITORIA.md`.

## v1.0.0 — 2026-11-08 (primeira versão modernizada)
**Visual:** nova identidade (azul-marinho/grafite/dourado), menu lateral no desktop, barra inferior + folha “Mais” no celular,
tema claro/escuro, ícones SVG, estados vazios, toasts e confirmações próprias.
**Novo:** Central de Estudos + Despacho do Dia; banco de questões completo; motor de revisão espaçada adaptativo e hub de Revisão;
cronograma com semana/mês/histórico, tempo planejado × estudado e reagendamento; cronômetro de estudo; laboratório de discursivas;
Atualidades e Base de conhecimento ligadas aos países; destaques, fichamento e vínculo com o edital na Biblioteca; busca global ampliada;
backup/snapshots; atalhos de teclado (`g`+letra, `?`).
**Atualização:** `version.json` como fonte única, Service Worker versionado, aviso e atualização segura (ver `docs/ATUALIZACAO.md`).
**Correções:** datas em UTC, sync que sobrescrevia edições pendentes, XSS armazenado, erros de JS no carregamento, filtros do
cronograma, variáveis CSS indefinidas, zoom bloqueado no iOS (ver `docs/ARQUITETURA.md`).
