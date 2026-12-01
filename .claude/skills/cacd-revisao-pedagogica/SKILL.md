---
name: cacd-revisao-pedagogica
description: Checklist da revisão pedagógica final e independente de uma unidade didática da Chancelaria (correção conceitual, clareza, progressão, termos definidos, exemplos, coerência explicação–exercício–gabarito, ambiguidade, nível CACD, equilíbrio, lacunas). Use antes de integrar uma unidade e ao incorporar as observações do usuário como aluno.
---

# Revisão pedagógica final

Etapa **independente**: quem revisa não é quem redigiu (o autor só faz a revisão inicial, na Skill `cacd-nova-unidade`).
Referências: [`docs/AULAS.md`](../../../docs/AULAS.md) (estrutura e blocos), a unidade-piloto `data/programa/aulas/lp-acentuacao/` (padrão aprovado) e,
para conferir afirmações normativas, a Skill `cacd-fontes-oficiais`.

## Como revisar
1. Leia a unidade **na ordem do aluno** (aula 1 → última, depois exercícios e revisão ativa), de preferência também na tela (Preview ou servidor local).
2. Para cada aula, anote problemas com **arquivo, seção/bloco e trecho**.
3. Resolva cada questão antes de ler o gabarito.

## Checklist
- **Correção conceitual:** regras, definições, exemplos e exceções estão certos e conferem com a fonte registrada? Há afirmação sem fonte?
- **Clareza:** a explicação é compreensível para quem está vendo o tema pela primeira vez? Há trecho resumido demais ou que pressupõe o que não foi ensinado?
- **Progressão:** do fundamento ao nível CACD, sem saltos; cada aula se apoia nas anteriores.
- **Termos:** todo termo técnico é definido antes (ou no momento) do primeiro uso; remissões a outra aula estão certas.
- **Exemplos:** corretos, suficientes e variados; os comentados mostram o raciocínio passo a passo.
- **Coerência:** explicação → exercício → gabarito usam a mesma regra; o comentário do gabarito remete ao que foi ensinado.
- **Ambiguidade:** cada item tem **uma única resposta defensável**; nenhuma alternativa "errada" é defensável por outra leitura; enunciados sem dupla interpretação.
- **Nível CACD:** há itens no estilo e na profundidade da banca (certo/errado contextualizado, pegadinhas típicas), rotulados como autorais.
- **Equilíbrio:** letras corretas distribuídas; proporção certo/errado sem padrão; todos os tópicos cobertos em proporção razoável.
- **Lacunas e repetições:** falta conteúdo do recorte declarado? Há repetição que não serve de revisão?
- **Afirmações temporais e jurídicas:** datas, vigência e obrigatoriedade só como as fontes permitem; o resto está registrado como pendência.
- **Promessas da interface:** o texto não promete o que o app não faz (ex.: guardar respostas, se não guarda).

## Critério de correção
- Corrija **somente** problemas concretos de precisão, clareza ou didática. **Não** reescreva por preferência estilística.
- Cada correção tem justificativa (qual item do checklist, por quê) e indica o trecho antigo e o novo.
- Dúvida que dependa de fonte não confirmada: registre como pendência em `unidade.json`, sem inventar conclusão.

## Entrega
Relatório com: problemas encontrados (por gravidade), correções feitas ou propostas (arquivo e trecho), pendências e o veredito
(aprovada / aprovada com ajustes / reprovada). Alterações de texto sobem a versão (é `data/`) e passam pela Skill `chancelaria-integracao`.
