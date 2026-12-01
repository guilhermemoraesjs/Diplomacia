// Unidade-piloto "Acentuação gráfica" (Língua Portuguesa, item 1.1): acesso pelo Programa, leitura, navegação entre aulas,
// exercícios, progresso preservado e sincronizado, desktop e iPhone. A qualidade do conteúdo é validada em
// tests/unit/aula-acentuacao.test.js (regras, VOLP, vínculo com o edital).
const H = require('./helpers'); const { check } = H;
const U = 'lp-acentuacao', sel = id => `[id="pg_${id}"]`;
const prog = p => p.evaluate(() => JSON.parse(localStorage.getItem('programa_progresso')) || []);
const abrirUnidade = async p => { await H.ir(p, 'programa'); await p.waitForSelector('.pg-disc'); await p.click('.pg-disc:has-text("Língua Portuguesa") .pg-disc-main'); await H.sleep(250); };
const idxCerta = (pg, id) => pg.evaluate(i => auCache.aulas['lp-acentuacao/a13'].exercicios.find(q => q.id === i).gab.charCodeAt(0) - 65, id);   // o gabarito é embaralhado: nunca fixe a posição
const gabItem = (pg, bloco, k) => pg.evaluate(([b, i]) => { const g = auCache.aulas['lp-acentuacao/a13'].grupos.find(x => x.id === b); return g.itens[i].gab; }, [bloco, k]);   // C ou E, lido dos dados
const gabCE = (pg, id) => pg.evaluate(i => auCache.aulas['lp-acentuacao/a13'].exercicios.find(q => q.id === i).gab, id);
const pctLP = p => p.evaluate(() => { const d = pgDados.disciplinas.find(x => x.id === 'lp'); return pgContar(pgFolhasDisc(d, 0)).pct + '/' + pgContar(pgFolhasDisc(d, 0)).c.join(','); });

(async () => {
  await H.emuOuSair();
  let d = await H.abrir({ context: { viewport: { width: 1280, height: 900 } } }), p = d.p;

  console.log('\n[Acesso a partir do Programa]');
  await abrirUnidade(p);
  const banner = await p.locator('.au-banner').innerText();
  check(/Acentuação gráfica/.test(banner) && /Item 1\.1 do edital/.test(banner) && /0 de 14 aulas/.test(banner), 'Língua Portuguesa mostra o banner da unidade, com o item 1.1 do edital', banner.replace(/\n/g, ' '));
  await p.click(`${sel('lp.1')} > .pg-linha .pg-tog`); await H.sleep(150);
  check(await p.locator(`${sel('lp.1.1')} > .pg-linha .pg-aula-chip`).count() === 1 && await p.locator(`${sel('lp.1.2')} > .pg-linha .pg-aula-chip`).count() === 0, 'o item 1.1 (e só ele) traz o atalho "Aula" na árvore do edital');
  await p.click(`${sel('lp.1.1')} > .pg-linha .pg-txt`); await H.sleep(200);
  check(await p.locator('#pgDlg .pg-dlg-aulas').innerText().then(t => /Acentuação gráfica/.test(t) && /ortografia e pontuação virão/.test(t)), 'o detalhe do item 1.1 oferece a aula e avisa o recorte (só acentuação)');
  await p.keyboard.press('Escape'); await H.sleep(100);
  const lpAntes = await pctLP(p), textoItem = await p.evaluate(() => pgIdx.get('lp.1.1').t);
  await p.click(`${sel('lp.1.1')} > .pg-linha .pg-aula-chip`); await H.sleep(300);

  console.log('\n[Página da unidade]');
  const uni = await p.evaluate(() => ({ itens: document.querySelectorAll('.au-item').length, vinc: document.querySelector('.au-vinculo').innerText, tit: document.getElementById('auTitulo').textContent, grupos: [...document.querySelectorAll('.au-grupo h3')].map(h => h.firstChild.textContent.trim()), fontes: document.querySelector('.au-fontes-c').textContent }));
  check(uni.itens === 14 && uni.tit === 'Acentuação gráfica' && uni.grupos.join() === 'Fundamentos,Regras,Consolidação,Prática', 'unidade com 14 aulas organizadas em 4 grupos', JSON.stringify([uni.itens, uni.grupos]));
  check(uni.vinc.includes('1.1') && uni.vinc.includes(textoItem) && /somente a acentuação gráfica/i.test(uni.vinc.replace(/\n/g, ' ')), 'vínculo com o item oficial 1.1 (texto literal do edital) e aviso de recorte', uni.vinc.slice(0, 160));
  check(/Decreto nº 6\.583/.test(uni.fontes) && /VOLP/.test(uni.fontes) && /não foram consultadas|Não foi consultada/i.test(uni.fontes) && /Divergências/i.test(uni.fontes), 'fontes, divergências e limitações aparecem na página da unidade');
  check(await p.locator('.au-continuar .btn').innerText().then(t => /Começar: aula 1/.test(t)), 'botão "Começar: aula 1"');

  console.log('\n[Leitura de uma aula]');
  await p.click('.au-continuar .btn'); await H.sleep(300);
  const a1 = await p.evaluate(() => ({ t: document.getElementById('auTitulo').textContent, secoes: document.querySelectorAll('.au-sec').length, toc: document.querySelectorAll('.au-toc li').length, obj: document.querySelectorAll('.au-obj li').length, meta: document.querySelector('.au-meta').textContent }));
  check(a1.t.startsWith('Introdução') && a1.secoes === 5 && a1.toc === 5 && a1.obj === 4 && /1 de 14/.test(a1.meta), 'aula 1: título, 5 seções, sumário "Nesta aula" e objetivos', JSON.stringify(a1));
  await p.click('.au-toc li:nth-child(3) button'); await H.sleep(200);
  check(await p.evaluate(() => { const r = document.getElementById('au_s3').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), 'o sumário leva à seção escolhida');
  await p.click('.au-nav .btn:last-child'); await H.sleep(300);
  check((await p.locator('#auTitulo').textContent()).startsWith('Pré-requisito I'), 'o botão da próxima aula abre a aula 2');
  await p.click('.au-nav .btn:last-child'); await H.sleep(300);
  const a3 = await p.evaluate(() => ({ t: document.getElementById('auTitulo').textContent, chips: document.querySelectorAll('.au-pal').length, tab: document.querySelectorAll('.au-tab').length, def: document.querySelectorAll('.au-def').length, pense: document.querySelectorAll('.au-pense').length, bruto: /\*\*|\|/.test(document.querySelector('.au-corpo').textContent) }));
  check(a3.t.startsWith('Pré-requisito II') && a3.chips > 25 && a3.tab >= 3 && a3.def === 0 && a3.pense >= 1 && !a3.bruto, 'aula 3 renderiza palavras (com sílaba tônica), tabelas e "Pense antes de ver", sem marcação bruta', JSON.stringify(a3));
  const tonica = await p.evaluate(() => { const c = [...document.querySelectorAll('.au-pal')].find(x => x.querySelector('.au-pal-w').textContent === 'café'); return c && c.querySelector('.au-pal-s').innerHTML; });
  check(/ca<i>·<\/i><b>fé<\/b>/.test(tonica || ''), 'a sílaba tônica aparece destacada (ca·fé)', tonica);
  check(await p.locator('.au-pense .au-pense-r').first().isHidden(), 'a resposta do "Pense antes de ver" começa escondida');
  await p.click('.au-pense summary >> nth=0'); await H.sleep(100);
  check(await p.locator('.au-pense[open] .au-pense-r').first().isVisible(), 'abrir o "Pense antes de ver" mostra a resposta');

  console.log('\n[Progresso da aula]');
  const antes = await prog(p);
  await p.click('.au-fim .btn'); await H.sleep(250);
  const dep = await prog(p), item = dep.find(x => x.id === `aula:${U}:a03`);
  check(item && item.st === 2 && dep.length === antes.length + 1, 'concluir a aula grava só um registro { id:"aula:lp-acentuacao:a03", st:2 } na lista do Programa', JSON.stringify(item));
  check(await p.locator('.au-fim .btn').innerText().then(t => /Concluída/.test(t)) && await p.locator('.au-meta .au-feita').count() === 1, 'a aula passa a aparecer como concluída');
  check(await pctLP(p) === lpAntes && await p.evaluate(() => pgStatus('lp.1.1') + pgStatus('lp.1.1.d1') + pgStatus('lp.1.1.d2')) === 0, 'o progresso dos itens do edital NÃO é alterado pela conclusão da aula', await pctLP(p) + ' × ' + lpAntes);
  await p.click('.pg-voltar button'); await H.sleep(250);
  check(await p.locator('.au-item.feita').count() === 1 && /1 de 14 aulas concluídas/.test(await p.locator('.au-prog').innerText()), 'a unidade mostra 1 de 14 aulas concluídas');
  await H.recarregar(p); await abrirUnidade(p); await p.click(`${sel('lp.1')} > .pg-linha .pg-tog`); await p.click(`${sel('lp.1.1')} > .pg-linha .pg-aula-chip`); await H.sleep(300);
  check(await p.locator('.au-item.feita').count() === 1 && (await prog(p)).some(x => x.id === `aula:${U}:a03` && x.st === 2), 'depois de recarregar, a aula continua concluída');
  await p.evaluate(() => flushPendingSync(15000)); await H.sleep(300);
  const nuvem = await H.fsGet(d.uid);
  check(Array.isArray(nuvem && nuvem.programa_progresso) && nuvem.programa_progresso.some(x => x.id === `aula:${U}:a03`), 'o registro da aula chega ao Firestore (emulador) na mesma chave do Programa');
  check(await p.evaluate(() => { const c = coletarDadosUsuario(); return Object.keys(c).includes('programa_progresso') && c.programa_progresso.some(x => x.id.startsWith('aula:')); }), 'o backup inclui a conclusão da aula (mesma chave)');
  await p.click('.au-continuar .btn'); await H.sleep(250);
  check(await p.locator('#auTitulo').textContent().then(t => /^Pré-requisito I:/.test(t) || /^Introdução/.test(t) || /^Proparoxítonas/.test(t)), '"Continuar" abre uma aula ainda não concluída ou a última lida');
  await p.click('.pg-voltar button'); await H.sleep(150);
  await p.evaluate(() => aulasAbrir('lp-acentuacao', 'a03')); await H.sleep(250);
  await p.click('.au-fim .btn'); await H.sleep(200);
  check((await prog(p)).find(x => x.id === `aula:${U}:a03`).st === 0, 'desfazer a conclusão zera o registro (propaga entre aparelhos)');

  console.log('\n[Todas as aulas abrem e leem bem]');
  const todas = await p.evaluate(async () => { const out = []; for (const a of auUnidade('lp-acentuacao').aulas) { aulasAbrir('lp-acentuacao', a.id); for (let i = 0; i < 60 && !document.getElementById('auTitulo'); i++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 60)); const c = document.querySelector('.au-corpo'); out.push([a.id, document.getElementById('auTitulo').textContent.length > 5, document.querySelectorAll('.au-sec').length + document.querySelectorAll('.au-q').length, !/\*\*|\|/.test(c.textContent), document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollWidth <= innerWidth ? '' : document.documentElement.scrollWidth + '>' + innerWidth + ' ' + [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 8).map(e => e.tagName + '.' + e.className + '@' + Math.round(e.getBoundingClientRect().right) + ':' + (e.textContent || '').slice(0, 30)).join(' | ')]); } return out; });
  check(todas.length === 14 && todas.every(x => x[1] && x[2] > 0 && x[3] && x[4]), 'as 14 aulas abrem, têm conteúdo, sem marcação bruta e sem rolagem horizontal', JSON.stringify(todas.filter(x => !(x[1] && x[2] > 0 && x[3] && x[4]))));

  console.log('\n[Exercícios]');
  await p.evaluate(() => aulasAbrir('lp-acentuacao', 'a13')); await p.waitForSelector('.au-aba'); await H.sleep(200);
  const ex = await p.evaluate(() => ({ abas: [...document.querySelectorAll('.au-aba')].map(a => a.querySelector('b').textContent), q: document.querySelectorAll('.au-q').length, origem: document.querySelector('.au-fonte').innerText }));
  check(ex.abas.join() === 'Básico,Intermediário,Avançado,Nível CACD' && ex.q === 14 && /autorais/.test(ex.origem) && /Nenhuma é questão oficial/.test(ex.origem), 'quatro níveis; básico com 14 questões; origem autoral declarada', JSON.stringify([ex.abas, ex.q]));
  check(await p.locator('.au-q .au-autoral').count() === 14, 'cada questão traz a etiqueta "autoral"');
  const certaB01 = await idxCerta(p, 'b01'), erradaB01 = certaB01 === 1 ? 0 : 1;
  await p.click(`#auq_b01 .au-op >> nth=${erradaB01}`); await H.sleep(150);
  const fb1 = await p.evaluate(() => ({ cls: document.querySelector('#auq_b01 .au-fb').className, txt: document.querySelector('#auq_b01 .au-fb').innerText, certa: document.querySelector('#auq_b01 .au-op.certa .au-op-l').textContent, errada: document.querySelectorAll('#auq_b01 .au-op.errada').length, travado: document.querySelectorAll('#auq_b01 .au-op:disabled').length }));
  check(/no/.test(fb1.cls) && /Você errou/.test(fb1.txt) && fb1.certa === String.fromCharCode(65 + certaB01) && fb1.errada === 1 && fb1.travado === 4 && /oxítonas/.test(fb1.txt), 'resposta errada: feedback claro, gabarito marcado, alternativas travadas e explicação', fb1.txt.slice(0, 120));
  await p.click(`#auq_b02 .au-op >> nth=${await idxCerta(p, 'b02')}`); await H.sleep(150);
  check(await p.locator('#auq_b02 .au-fb.ok').innerText().then(t => /Você acertou/.test(t)), 'resposta certa: feedback "Você acertou"');
  const placar = async () => (await p.locator('.au-placar').textContent()).replace(/\s+/g, ' ');
  check(/2 de 14 respondidas/.test(await placar()) && /1 certas/.test(await placar()), 'placar do nível: 2 de 14 respondidas, 1 certa', await placar());
  const gb08 = await gabCE(p, 'b08');   // certo/errado: Certo é a 1ª opção, Errado a 2ª; o gabarito vem dos dados
  await p.click(`#auq_b08 .au-op >> nth=${gb08 === 'C' ? 0 : 1}`); await H.sleep(150);
  check(await p.locator('#auq_b08 .au-fb.ok').count() === 1 && await p.locator('#auq_b08 .au-op.certa .au-op-l').count() === 1, 'questão de certo/errado (b08): marcar o gabarito dos dados acerta', gb08);
  await p.click('.au-aba:has-text("Nível CACD")'); await H.sleep(200);
  const cacd = await p.evaluate(() => ({ blocos: document.querySelectorAll('.au-grupo-q').length, texto: document.querySelectorAll('.au-texto').length, itens: document.querySelectorAll('.au-item-ce').length, me: document.querySelectorAll('.au-q:not(.au-grupo-q)').length, tags: [...document.querySelectorAll('.au-autoral')].every(x => x.textContent.trim() === 'autoral') }));
  check(cacd.blocos === 8 && cacd.texto === 8 && cacd.itens === 32 && cacd.me === 4 && cacd.tags, 'nível CACD: 8 blocos contextualizados (32 itens C/E) e 4 questões de múltipla escolha, todos com a etiqueta "autoral" (sem "estilo CACD")', JSON.stringify(cacd));
  const gc01 = await gabItem(p, 'c01', 1), nomeG = gc01 === 'C' ? 'Certo' : 'Errado';
  await p.click(`#auq_c01 .au-item-ce >> nth=1 >> .au-op >> nth=${gc01 === 'C' ? 1 : 0}`); await H.sleep(150);   // marca a opção OPOSTA ao gabarito (lido dos dados)
  check(await p.locator('#auq_c01 .au-item-ce >> nth=1 >> .au-fb.no').innerText().then(t => /Você errou/.test(t) && t.includes('Gabarito: ' + nomeG) && /Aula \d+, seç/.test(t)), 'item de bloco CACD: feedback com gabarito (lido dos dados), explicação e remissão à aula', nomeG);
  await p.click('.au-aba:has-text("Básico")'); await H.sleep(150);
  check(await p.locator('#auq_b01 .au-fb').count() === 1, 'trocar de nível preserva as respostas da sessão');
  await p.click('text=Refazer este nível'); await H.sleep(200);
  check(await p.locator('.au-fb').count() === 0 && /0 de 14 respondidas/.test(await placar()), '"Refazer este nível" limpa as respostas');
  check((await prog(p)).every(x => !String(x.id).startsWith('ex')), 'respostas de exercícios não criam registros de progresso (só a conclusão das aulas)');
  check(d.erros.length === 0, 'nenhum erro de JavaScript no desktop', d.erros.join(' | '));
  await d.b.close();

  /* ===================== iPHONE ===================== */
  for (const [nome, vp] of [['iPhone 390×844', { width: 390, height: 844 }], ['iPhone SE 320×568', { width: 320, height: 568 }]]) {
    console.log(`\n[${nome}]`);
    const m = await H.abrir({ context: { viewport: vp, hasTouch: true, isMobile: true } }), q = m.p;
    await abrirUnidade(q);
    const w = () => q.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth }));
    check((await q.locator('.au-banner-i').boundingBox()).height >= 44 && await q.locator('.au-banner-i').isVisible(), 'banner da unidade visível e com alvo de toque ≥ 44 px');
    await q.click('.au-banner-i'); await H.sleep(250);
    let r = await w(); const alvos = await q.evaluate(() => [...document.querySelectorAll('.au-item')].map(e => e.getBoundingClientRect().height));
    check(r.sw <= r.w && alvos.length === 14 && alvos.every(h => h >= 44), 'lista de aulas sem rolagem horizontal; itens ≥ 44 px', JSON.stringify([r, Math.min(...alvos)]));
    for (const id of [...Array.from({ length: 14 }, (_, k) => 'a' + String(k + 1).padStart(2, '0')).filter(x => x !== 'a12'), 'a12']) {   // todas as aulas (o botão de navegação com título longo estourou a largura); a12 por último
      await q.evaluate(i => aulasAbrir('lp-acentuacao', i), id); await q.waitForSelector('.au-corpo'); await H.sleep(200);
      r = await w(); const t = await q.evaluate(() => ({ tabs: [...document.querySelectorAll('.au-tab-wrap')].every(e => e.getBoundingClientRect().right <= innerWidth + 1), toc: !!document.querySelector('.au-toc summary') && document.querySelector('.au-toc summary').getBoundingClientRect().height >= 44, fonte: parseFloat(getComputedStyle(document.querySelector('.au-corpo')).fontSize) }));
      check(r.sw <= r.w && t.tabs && (t.toc || id === 'a13') && t.fonte >= 16,   // a13 (exercícios) não tem sumário
         `aula ${id}: sem rolagem horizontal (tabelas rolam dentro do próprio quadro), sumário ≥ 44 px e texto ≥ 16 px`, JSON.stringify([r, t]));
    }
    const nav = await q.evaluate(() => [...document.querySelectorAll('.au-nav .btn, .au-fim .btn')].map(b => b.getBoundingClientRect().height));
    check(nav.length >= 2 && nav.every(h => h >= 44), 'botões de navegação e de concluir ≥ 44 px', JSON.stringify(nav));
    await q.click('.au-fim .btn'); await H.sleep(200);
    check((await prog(q)).some(x => x.id === `aula:${U}:a12` && x.st === 2), 'concluir a aula funciona no celular');
    await q.evaluate(() => aulasAbrir('lp-acentuacao', 'a13')); await q.waitForSelector('.au-aba'); await H.sleep(200);
    r = await w();
    const ops = await q.evaluate(() => [...document.querySelectorAll('#auq_b01 .au-op')].map(e => e.getBoundingClientRect().height));
    check(r.sw <= r.w && ops.every(h => h >= 44), 'exercícios sem rolagem horizontal; alternativas ≥ 44 px', JSON.stringify([r, ops]));
    await q.click(`#auq_b01 .au-op >> nth=${await idxCerta(q, 'b01')}`); await H.sleep(150);
    check(await q.locator('#auq_b01 .au-fb.ok').isVisible() && (await w()).sw <= (await w()).w, 'feedback de acerto visível no celular, sem estourar a largura');
    await q.click('.au-aba:has-text("Nível CACD")'); await H.sleep(200);
    check((await w()).sw <= (await w()).w && await q.locator('.au-texto').first().isVisible(), 'nível CACD (texto + itens C/E) legível no celular');
    check(m.erros.length === 0, 'nenhum erro de JavaScript no celular', m.erros.join(' | '));
    await m.b.close();
  }
  process.exit(H.resumo());
})().catch(e => { console.error('ERRO NO TESTE', e); process.exit(2); });
