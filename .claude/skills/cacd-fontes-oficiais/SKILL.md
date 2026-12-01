---
name: cacd-fontes-oficiais
description: Regras para pesquisar, conferir e citar fontes no conteúdo da Chancelaria (legislação, edital do CACD, atos oficiais, documentos institucionais e bibliografia), com hierarquia de fontes, registro de URL/data/identificação, separação entre confirmado, interpretação e pendência, e tratamento de divergências. Use sempre que uma aula ou resposta citar norma, documento oficial ou referência bibliográfica.
---

# Fontes oficiais e verificáveis

Onde as fontes ficam registradas na unidade (`unidade.json` → `fontes`): ver [`docs/AULAS.md`](../../../docs/AULAS.md).
Fontes do edital e conferência do Anexo III: ver [`docs/PROGRAMA_CACD.md`](../../../docs/PROGRAMA_CACD.md).

## Hierarquia (use a mais alta disponível)
1. **Texto normativo oficial:** lei, decreto, tratado promulgado, edital e retificações, no texto **original** (DOU, Planalto, Câmara/Senado
   Legislação, sítio do órgão emissor). Para norma alterada, confira também o texto **atualizado**.
2. **Documento institucional da autoridade competente:** ABL/VOLP (ortografia), Itamaraty/IRBr, Cebraspe, IBGE, BCB, ONU etc.
3. **Bibliografia indicada no edital ou obra acadêmica identificável** (autor, título, edição, editora, ano, página).
4. Enciclopédias abertas, blogs, resumos e sites de cursinho **não são fonte**: no máximo servem de pista para achar a fonte primária.

## Como conferir e registrar
- Leia o **trecho original** que sustenta a afirmação; não cite de segunda mão o que pode ser conferido na fonte.
- Registre para cada fonte consultada: **título/identificação** (número do ato, data, órgão; ou autor/obra/edição), **URL**, **data de acesso**,
  onde no documento está o trecho e, para PDFs baixados, o **SHA-256**.
- Separe sempre:
  - **confirmado** (está escrito na fonte consultada);
  - **interpretação** (dedução didática, marcada como tal no texto);
  - **pendência** (não foi possível confirmar; registrada em `fontes.pendencias`, nunca resolvida por suposição).
- **Limitações de acesso** (site fora do ar, bloqueado no ambiente, documento pago) vão para as pendências/limitações, com o que foi tentado.
  Observação de dez/2026 neste ambiente: a Legislação Informatizada da Câmara respondia; Planalto e in.gov.br não. Confira de novo a cada uso.
- **Divergência entre fontes:** registre as duas posições (bloco `divergencia` na aula e `fontes.divergencias` na unidade), diga qual a aula adota e por quê.

## Proibições
- Não apresentar como oficial, vigente ou obrigatório o que a fonte não diz. Em matéria jurídica, afirme só o alcance que o texto permite.
- Não inventar referência, número de ato, data, página ou citação. Referência indicada mas não lida é marcada como **não consultada**.
- Não atribuir questão autoral a banca ou prova real.

## Entrega
Lista de fontes (consultadas, não consultadas), trechos que sustentam cada afirmação sensível, divergências e pendências, pronta para ir a `unidade.json`.
