// Programa oficial do CACD (Diplomacia → Programa CACD): navegação, hierarquia, fases, progresso, persistência,
// sincronização entre aparelhos e responsividade (desktop e iPhone). Cobertura do edital: tests/unit/programa-dados.test.js.
const H = require('./helpers'); const { check } = H;
const sel = id => `[id="pg_${id}"]`;                       // ids têm pontos: usar seletor de atributo
const abrirDisc = async (p, nome) => { await p.click(`.pg-disc:has-text("${nome}") .pg-disc-main`); await H.sleep(150); };
const status = (p, k) => p.evaluate(k => (JSON.parse(localStorage.getItem('programa_progresso')) || []).filter(x => x.id === k).map(x => x.st)[0], k);

(async () => {
  await H.emuOuSair();
  /* ===================== DESKTOP ===================== */
  let d = await H.abrir({ context: { viewport: { width: 1280, height: 900 } } }), p = d.p;
  console.log('\n[Entrada e visão geral]');
  await H.ir(p, 'programa'); await p.waitForSelector('.pg-disc');
  const nav = await p.evaluate(() => ({ tab: document.body.dataset.activeTab, titulo: document.getElementById('topbarTitle').textContent, vis: document.getElementById('sub-programa').classList.contains('active'), atual: document.querySelector('#sidebarNavScroll button[aria-current="page"]')?.dataset.tab }));
  check(nav.tab === 'programa' && nav.titulo === 'Programa do CACD' && nav.vis && nav.atual === 'programa', 'item de menu "Programa do CACD" abre a página e marca o item atual', JSON.stringify(nav));
  const cartoes = await p.evaluate(() => [...document.querySelectorAll('.pg-disc .pg-disc-nome')].map(e => e.textContent.trim()));
  check(JSON.stringify(cartoes) === JSON.stringify(['Língua Portuguesa', 'Língua Inglesa', 'História do Brasil', 'História Mundial', 'Geografia', 'Política Internacional', 'Economia', 'Direito', 'Língua Espanhola ou Francesa']), 'as nove opções curriculares aparecem, com Espanhol/Francês como alternativas', cartoes.join('|'));
  check(await p.locator('.pg-idioma-op').count() === 2 && /Espanhol/.test(await p.locator('.pg-idioma-op').nth(0).innerText()) && /Francês/.test(await p.locator('.pg-idioma-op').nth(1).innerText()), 'cartão de idioma tem as opções Espanhol e Francês');
  const fonteTxt = await p.evaluate(() => document.querySelector('.pg-fonte').textContent);
  check(/Edital nº 2, de 10 de fevereiro de 2026/.test(fonteTxt) && /Não altera o Anexo III/.test(fonteTxt) && /não alterou o Anexo III/.test(fonteTxt), 'a tela registra a retificação (Edital nº 2) e que ela não alterou o Anexo III', fonteTxt.slice(0, 160));
  check(/Edital nº 1, de 28 de janeiro de 2026/.test(await p.locator('.pg-fonte').innerText() + await p.evaluate(() => document.querySelector('.pg-fonte').textContent)) && await p.locator('.pg-fonte a').evaluateAll(as => as.length === 2 && as.every(a => /cebraspe/.test(a.href))), 'a fonte e a versão do edital estão registradas na tela');
  check(await p.locator('.pg-pct').innerText().then(t => t.trim().startsWith('0')), 'progresso geral começa em 0%');
  check(await p.locator('.pg-disc-pend').first().innerText().then(t => /ainda não estudados/.test(t)), 'cada disciplina mostra quantos itens ainda não foram estudados');

  console.log('\n[Disciplina, eixos e árvore recolhida]');
  await abrirDisc(p, 'Direito');
  check(await p.locator('.pg-no.n1').count() === 35 && await p.locator('.pg-filhos').count() === 0, 'Direito: 35 eixos do edital, todos recolhidos');
  check((await p.locator(sel('dir.1')).innerText()).includes('Normas jurídicas') && await p.locator(sel('dir.35')).count() === 1, 'numeração e textos do edital (1 Normas jurídicas … 35)');
  await p.click(`${sel('dir.9')} > .pg-linha .pg-tog`); await H.sleep(100);
  const d9 = await p.evaluate(() => [...document.querySelectorAll('[id="pg_dir.9"] > .pg-filhos > .pg-no')].map(e => e.querySelector('.pg-titulo').textContent));
  check(d9.length === 5 && d9[3] === 'Atos administrativos' && await p.locator(`${sel('dir.9')} .pg-num.d`).count() === 5, 'item 9 expande em 5 desdobramentos individuais, marcados como pedagógicos (↳)', d9.join('|'));
  check(await p.getAttribute(sel('dir.9'), 'aria-expanded') === 'true', 'aria-expanded reflete o estado aberto');
  await p.click(`${sel('dir.9')} > .pg-linha .pg-tog`); await H.sleep(100);
  check(await p.locator(`${sel('dir.9')} .pg-filhos`).count() === 0, 'recolher esconde os filhos');
  await p.click('text=Expandir tudo'); await H.sleep(150);
  check(await p.locator('.pg-no').count() > 150, 'Expandir tudo abre a árvore inteira'); await p.click('text=Recolher tudo'); await H.sleep(100);
  check(await p.locator('.pg-filhos').count() === 0, 'Recolher tudo volta ao estado compacto');

  console.log('\n[Hierarquia numerada: Economia]');
  await p.click('.pg-voltar button'); await abrirDisc(p, 'Economia');
  await p.click(`${sel('eco.2')} > .pg-linha .pg-tog`); await p.click(`${sel('eco.2.3')} > .pg-linha .pg-tog`); await H.sleep(150);
  const ec = await p.evaluate(() => ({ nums: [...document.querySelectorAll('[id="pg_eco.2.3"] > .pg-filhos > .pg-no > .pg-linha .pg-num')].map(e => e.textContent), t: document.querySelector('[id="pg_eco.2.3.4"] .pg-titulo').textContent, niveis: ['n1', 'n2', 'n3'].map(n => document.querySelectorAll(`[id^="pg_eco"].pg-no.${n}`).length) }));
  check(ec.nums.length === 9 && ec.nums[0] === '2.3.1' && ec.nums[8] === '2.3.9' && ec.t === 'Abordagem Ricardiana da Dívida Pública', 'Economia 2 › 2.3 › 2.3.1 … 2.3.9 com os textos do edital', JSON.stringify(ec));
  check(ec.niveis[0] === 5 && ec.niveis[1] >= 8 && ec.niveis[2] === 9, 'níveis eixo/assunto/subassunto renderizados nas posições corretas', JSON.stringify(ec.niveis));

  console.log('\n[Situação por item e progresso]');
  const alvo = sel('eco.2.3.4');
  await p.click(`${alvo} .pg-st`); await H.sleep(120);
  check(await p.locator('#pgMenu.show .pg-pop button').count() === 4, 'menu de situação com 4 opções (não iniciado, estudando, estudado, revisado)');
  await p.click('#pgMenu .pg-pop button:has-text("Estudado")'); await H.sleep(150);
  check(await status(p, 'eco.2.3.4') === 2 && /Estudado/.test(await p.locator(`${alvo} .pg-st`).innerText()), 'marcar "Estudado" persiste em programa_progresso e atualiza o botão');
  await p.click(`${sel('eco.2.3.5')} .pg-st`); await p.click('#pgMenu .pg-pop button:has-text("Estudando")'); await H.sleep(100);
  await p.click(`${sel('eco.2.3.6')} .pg-st`); await p.click('#pgMenu .pg-pop button:has-text("Revisado")'); await H.sleep(100);
  check([await status(p, 'eco.2.3.5'), await status(p, 'eco.2.3.6')].join() === '1,3', 'estados "Estudando" e "Revisado"');
  const agr = await p.locator(`${sel('eco.2.3')} > .pg-linha .pg-agr-n`).innerText();
  check(agr.trim() === '2/9', 'assunto pai mostra o agregado dos filhos (2 de 9 estudados ou revisados)', agr);
  await p.click(`${sel('eco.2.3')} > .pg-linha .pg-agr`); await p.click('#pgMenu .pg-pop button:has-text("Estudado")'); await H.sleep(150);
  check(await p.locator(`${sel('eco.2.3')} > .pg-linha .pg-agr-n`).innerText().then(t => t.trim() === '9/9'), 'menu do assunto marca todos os subitens de uma vez');
  const pct = await p.evaluate(() => document.querySelector('.pg-disc-topo .pg-pct').textContent);
  check(parseInt(pct) === Math.round(100 * 9 / 85), 'percentual da disciplina = itens estudados/revisados ÷ unidades de estudo (9 de 85 = 11%)', pct);
  await p.click('.chip:has-text("Ainda não estudados")'); await H.sleep(150);
  const pend = await p.evaluate(() => ({ visiveis: document.querySelectorAll('.pg-no:not(.d) .pg-st.st0').length, estudados: document.querySelectorAll('.pg-st.st2,.pg-st.st3').length }));
  check(pend.visiveis > 50 && pend.estudados === 0, 'filtro "Ainda não estudados" mostra só o que falta (e abre a árvore)', JSON.stringify(pend));
  await p.click('.chip:text-is("Estudados")'); await H.sleep(150);
  const nEst = await p.locator('.pg-st.st2').count(); const nVis = await p.locator('.pg-st').count();
  check(nEst === 9 && nVis === 9, 'filtro "Estudados" mostra só os 9 itens marcados', nEst + '/' + nVis);
  await p.click('.chip:text-is("Tudo")');

  console.log('\n[Persistência e sincronização]');
  await H.recarregar(p); await H.ir(p, 'programa'); await p.waitForSelector('.pg-disc');
  check(await status(p, 'eco.2.3.4') === 2 && await p.locator('.pg-disc:has-text("Economia") .pg-disc-num b').innerText().then(t => t.trim() === '11%'), 'depois de recarregar, o progresso continua (localStorage) e o cartão mostra 11%');
  await p.evaluate(() => flushPendingSync(15000)); await H.sleep(300);
  const nuvem = await H.fsGet(d.uid);
  check(Array.isArray(nuvem && nuvem.programa_progresso) && nuvem.programa_progresso.filter(x => x.st === 2).length === 9, 'o progresso chega ao Firestore (emulador) como lista de itens {id, st}', JSON.stringify(nuvem && nuvem.programa_progresso).slice(0, 120));
  const d2 = await H.abrir({ sub: d.sub, context: { viewport: { width: 1280, height: 900 } } }); await H.sleep(800); await H.ir(d2.p, 'programa'); await d2.p.waitForSelector('.pg-disc');
  check(await status(d2.p, 'eco.2.3.4') === 2 && await d2.p.locator('.pg-disc:has-text("Economia") .pg-disc-num b').innerText().then(t => t.trim() === '11%'), 'um segundo aparelho na mesma conta recebe o progresso');
  await d2.b.close();

  console.log('\n[Fases e incidência]');
  await p.click('.pg-voltar button').catch(() => {}); await H.sleep(100);
  if (await p.locator('.pg-voltar').count()) { await p.click('.pg-voltar button'); }
  await p.click('.pg-chips .chip:has-text("2ª fase")'); await H.sleep(150);
  const f2 = await p.evaluate(() => [...document.querySelectorAll('.pg-disc .pg-disc-nome')].map(e => e.textContent.trim()));
  check(!f2.includes('História Mundial') && f2.includes('Língua Espanhola ou Francesa') && f2.length === 8, 'filtro 2ª fase: História Mundial some; idioma adicional aparece', f2.join('|'));
  await p.click('.pg-chips .chip:has-text("1ª fase")'); await H.sleep(150);
  const f1 = await p.evaluate(() => [...document.querySelectorAll('.pg-disc .pg-disc-nome')].map(e => e.textContent.trim()));
  check(f1.includes('História Mundial') && !f1.includes('Língua Espanhola ou Francesa') && f1.length === 8, 'filtro 1ª fase: História Mundial aparece; idioma adicional some', f1.join('|'));
  await p.click('.pg-chips .chip:text-is("Qualquer fase")'); await H.sleep(100);
  await abrirDisc(p, 'Língua Inglesa');
  const ing = await p.evaluate(() => ({ segs: [...document.querySelectorAll('.pg-seg')].map(e => e.textContent.trim().slice(0, 7)), n: document.querySelectorAll('.pg-no.n1').length }));
  check(ing.n === 4 && ing.segs.join() === '1ª fase,2ª fase', 'Língua Inglesa mostra os itens da 1ª fase e os da 2ª fase separadamente', JSON.stringify(ing));
  await p.click(`${sel('li.f2.1')} .pg-txt`); await H.sleep(150);
  const inc = await p.locator('.pg-incid').innerText();
  check(/1ª fase\s+não consta/.test(inc) && /2ª fase\s+cobrado/.test(inc), 'detalhe de um item da Língua Inglesa 2ª fase: incidência apenas na 2ª fase', inc.replace(/\n/g, ' '));
  await p.keyboard.press('Escape'); await H.sleep(100);
  check(await p.locator('#pgDlg.show').count() === 0, 'Esc fecha o detalhe');
  await p.click('.pg-voltar button'); await abrirDisc(p, 'História Mundial'); await p.click(`${sel('hm.1')} .pg-txt`); await H.sleep(150);
  const incHM = await p.locator('.pg-incid').innerText();
  check(/1ª fase\s+cobrado/.test(incHM) && /2ª fase\s+não consta/.test(incHM), 'História Mundial: incidência só na 1ª fase', incHM.replace(/\n/g, ' '));
  await p.keyboard.press('Escape'); await p.click('.pg-voltar button'); await H.sleep(100);

  console.log('\n[Detalhe de cada tópico]');
  await abrirDisc(p, 'Política Internacional'); await p.click(`${sel('pi.3')} > .pg-linha .pg-tog`); await p.click(`${sel('pi.3.4')} .pg-txt`); await H.sleep(150);
  const det = await p.evaluate(() => ({ cam: document.querySelector('.pg-cam').textContent, tag: document.querySelector('.pg-tag').textContent, cit: document.querySelector('.pg-citacao').textContent, tit: document.getElementById('pgDlgT').textContent }));
  check(/Política Internacional › 3 › 3\.4/.test(det.cam) && /oficial/i.test(det.tag) && /iniciativas de integração física/.test(det.cit) && /Texto do edital/.test(det.cit), 'detalhe mostra caminho, rótulo "oficial" e o texto literal do edital', JSON.stringify(det).slice(0, 200));
  await p.click('#pgDlg .pg-seg-st button:has-text("Estudando")'); await H.sleep(150);
  check(await status(p, 'pi.3.4') === 1 && await p.locator('#pgDlg.show').count() === 1, 'situação alterada dentro do detalhe (o detalhe continua aberto)');
  await p.keyboard.press('Escape'); await H.sleep(100);
  await p.click('.pg-voltar button'); await abrirDisc(p, 'Direito'); await p.click(`${sel('dir.9')} > .pg-linha .pg-tog`); await p.click(`${sel('dir.9.d4')} .pg-txt`); await H.sleep(150);
  const dd = await p.evaluate(() => ({ tag: document.querySelector('.pg-tag').textContent, aviso: document.querySelector('.pg-aviso')?.textContent, marca: document.querySelector('.pg-citacao mark')?.textContent }));
  check(/Desdobramento/.test(dd.tag) && /não é texto do edital/.test(dd.aviso) && dd.marca === 'Atos administrativos', 'desdobramento: rotulado como organização pedagógica, com o trecho destacado no texto oficial', JSON.stringify(dd));
  await p.keyboard.press('Escape');

  console.log('\n[Busca e idioma adicional]');
  await p.click('.pg-voltar button'); await H.sleep(100);
  await p.fill('#pgBusca', 'mercosul'); await H.sleep(250);
  const res = await p.locator('.pg-res').count();
  const origens = await p.evaluate(() => [...new Set([...document.querySelectorAll('.pg-res-cam')].map(e => e.textContent.split(' · ')[0]))]);
  check(res >= 4 && origens.includes('História do Brasil') && origens.includes('Política Internacional') && origens.includes('Direito'), 'busca global por texto encontra os itens do edital em várias disciplinas (MERCOSUL)', origens.join('|') + ' ' + res);
  await p.click('.pg-res:has(.pg-res-cam:has-text("Política Internacional")) >> nth=0'); await H.sleep(250);
  check(await p.locator('.pg-disc-topo h2').innerText().then(t => /Política Internacional/.test(t)) && await p.locator('.pg-flash').count() === 1, 'clicar no resultado abre a disciplina com o item destacado');
  await p.click('.pg-voltar button'); await p.fill('#pgBusca', '2.3.4'); await H.sleep(200);
  check(await p.locator('.pg-res:has-text("Abordagem Ricardiana")').count() === 1, 'busca por numeração (2.3.4) encontra o item');
  await p.fill('#pgBusca', ''); await H.sleep(200);
  await p.click('.pg-radio:has-text("Francês")'); await H.sleep(150);
  const idi = await p.evaluate(() => (JSON.parse(localStorage.getItem('programa_progresso')) || []).find(x => x.id === '_idioma'));
  check(idi && idi.v === 'fra' && await p.locator('.pg-radio[aria-checked="true"]').innerText().then(t => /minha opção/.test(t)), 'opção de idioma adicional (Francês) é salva');
  await p.click('.pg-idioma-op:has-text("Francês") .pg-idioma-abrir'); await H.sleep(150);
  check(await p.locator('.pg-no.n1').count() === 2 && /Elaboração de resumo, em francês/.test(await p.locator(sel('fra.1')).innerText()), 'Língua Francesa: os 2 itens da 2ª fase do edital');
  check(d.erros.length === 0, 'nenhum erro de JavaScript no desktop', d.erros.join(' | '));
  await d.b.close();

  /* ===================== iPHONE ===================== */
  for (const [nome, vp] of [['iPhone 390×844', { width: 390, height: 844 }], ['iPhone SE 320×568', { width: 320, height: 568 }]]) {
    console.log(`\n[${nome}]`);
    const m = await H.abrir({ context: { viewport: vp, hasTouch: true, isMobile: true } }), q = m.p;
    await H.ir(q, 'programa'); await q.waitForSelector('.pg-disc');
    const lay = await q.evaluate(() => ({ cols: new Set([...document.querySelectorAll('.pg-grade .pg-disc')].map(e => Math.round(e.getBoundingClientRect().left))).size, sw: document.documentElement.scrollWidth, w: innerWidth }));
    check(lay.cols === 1 && lay.sw <= lay.w, 'visão geral em coluna única, sem rolagem horizontal', JSON.stringify(lay));
    await q.click('.pg-disc:has-text("Direito") .pg-disc-main'); await H.sleep(150);
    await q.click(`${sel('dir.9')} > .pg-linha .pg-tog`); await H.sleep(120);
    const ar = await q.evaluate(() => { const b = [...document.querySelectorAll('[id="pg_dir.9"] .pg-st')].map(e => e.getBoundingClientRect()), l = [...document.querySelectorAll('[id="pg_dir.9"] .pg-tog')].map(e => e.getBoundingClientRect()); return { sw: document.documentElement.scrollWidth, w: innerWidth, hSt: Math.min(...b.map(r => r.height)), hTog: Math.min(...l.filter(r => r.height).map(r => r.height)), dentro: b.every(r => r.right <= innerWidth + 1 && r.left >= 0) }; });
    check(ar.sw <= ar.w && ar.dentro, 'árvore expandida cabe na tela (nenhum botão fora da tela, sem rolagem horizontal)', JSON.stringify(ar));
    check(ar.hSt >= 44 && ar.hTog >= 44, 'alvos de toque ≥ 44 px (situação e expandir)', JSON.stringify(ar));
    await q.click(`${sel('dir.9.d1')} .pg-st`); await H.sleep(150);
    const pop = await q.evaluate(() => { const r = document.querySelector('#pgMenu .pg-pop').getBoundingClientRect(); return { baixo: Math.round(innerHeight - r.bottom), larg: Math.round(r.width), w: innerWidth }; });
    check(pop.baixo <= 2 && pop.larg >= pop.w - 2, 'no celular o menu de situação é uma folha inferior de largura total', JSON.stringify(pop));
    await q.click('#pgMenu .pg-pop button:has-text("Revisado")'); await H.sleep(150);
    check(await status(q, 'dir.9.d1') === 3, 'tocar em "Revisado" grava a situação');
    await q.click(`${sel('dir.9.d2')} .pg-txt`); await H.sleep(150);
    const dl = await q.evaluate(() => { const r = document.querySelector('#pgDlg .pg-dlg').getBoundingClientRect(); return { baixo: Math.round(innerHeight - r.bottom), w: Math.round(r.width), vw: innerWidth, sw: document.documentElement.scrollWidth }; });
    check(dl.baixo <= 2 && dl.sw <= dl.vw, 'detalhe abre como folha inferior sem estourar a largura', JSON.stringify(dl));
    await q.keyboard.press('Escape'); await H.sleep(100);
    await q.evaluate(() => goTab('inicio')); await H.sleep(200); await q.evaluate(() => abrirMais()); await H.sleep(200);
    check(await q.locator('#moreGrid button:has-text("Programa")').count() === 1, 'no celular, "Programa" aparece na folha "Mais"');
    check(m.erros.length === 0, 'nenhum erro de JavaScript no celular', m.erros.join(' | '));
    await m.b.close();
  }
  process.exit(H.resumo());
})().catch(e => { console.error('ERRO NO TESTE', e); process.exit(2); });
