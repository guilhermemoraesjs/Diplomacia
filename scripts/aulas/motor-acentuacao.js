/* ==========================================================================
   motor-acentuacao.js — verificador INDEPENDENTE das regras de acentuação gráfica (Acordo Ortográfico, Bases VII–XI).
   Não é usado pelo aplicativo. Serve para conferir, nos testes, que cada palavra de exemplo das aulas está coerente com as regras:
   dada a palavra, as suas sílabas e a sílaba tônica, o motor decide se a tônica PRECISA de acento gráfico e compara com a grafia.
   Formato do item:  "palavra|sí-LA-bas"          (a sílaba tônica em MAIÚSCULAS; as demais em minúsculas)
                     "palavra|sí-LA-bas|a"        (tônica ABERTA: só importa para ditongos éi, éu, ói em oxítonas e monossílabos)
                     "palavra|sí-LA-bas|dif"      (caso previsto no Acordo fora das regras gerais — diferencial, facultativo etc.: não é julgado pelo motor)
   ========================================================================== */
const SEM_ACENTO = s => s.normalize('NFD').replace(/[̀-̧̂̈]/g, m => '').normalize('NFC');   // remove agudo/grave/circunflexo/trema; mantém til e cedilha
const base = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-̂̈]/g, '').normalize('NFC');   // sem agudo/circunflexo/grave
const semUMudo = s => s.replace(/([gq])u([ei])/g, '$1$2');   // o u de gue/gui/que/qui é mudo: faz parte do dígrafo
const ehVogal = c => /[aeiouãõ]/.test(c || '');
const MARCA = /[áéíóúâêô]/i;

function parse(item) {
  const partes = String(item).split('|'); if (partes.length < 2) throw new Error('item sem sílabas: ' + item);
  const palavra = partes[0], silabas = partes[1].split('-'), marca = partes[2] || '';
  const idx = silabas.map((s, i) => /[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(s) ? i : -1).filter(i => i >= 0);
  if (idx.length !== 1) throw new Error(`"${item}": marque exatamente UMA sílaba tônica em maiúsculas`);
  const juntas = silabas.join('').toLowerCase();
  if (juntas !== palavra.toLowerCase().replace(/-/g, '')) throw new Error(`"${item}": as sílabas não reproduzem a palavra (${juntas} ≠ ${palavra.toLowerCase().replace(/-/g, '')})`);
  return { palavra, silabas: silabas.map(s => s.toLowerCase()), tonica: idx[0], marca, n: silabas.length, pos: silabas.length - idx[0] };
}
const terminaVogalIsolada = sil => /^[^aeiouãõ]*[aeo]s?$/.test(sil);   // a sílaba final é consoante(s) + a, e ou o tônico simples (não ditongo), com ou sem s

/* decide se a tônica deve levar acento gráfico (agudo/circunflexo). Devolve { precisa, regra }. */
function precisaAcento(it) {
  const w = base(it.palavra), t = base(it.silabas[it.tonica]), ant = it.silabas[it.tonica - 1] ? base(it.silabas[it.tonica - 1]) : '', seg = it.silabas[it.tonica + 1] ? base(it.silabas[it.tonica + 1]) : '';
  // 1) i/u tônicos em hiato (Base X)
  if (ant && ehVogal(ant[ant.length - 1])) {
    const sozinho = /^[iu]s?$/.test(t);
    if (sozinho || /^[iu][^s]/.test(t) && /^[iu][bcdfghjklmnpqrtvwxyz]/.test(t)) {
      if (sozinho) {
        if (/^nh/.test(seg)) return { precisa: false, regra: 'Base X, 2º (i/u seguido de nh)' };
        if (it.pos === 2 && /[aeiou][iu]$/.test(ant)) return { precisa: false, regra: 'Base X, 4º (paroxítona com i/u depois de ditongo)' };
        return { precisa: true, regra: 'Base X, 1º (i/u tônicos em hiato)' };
      }
      return { precisa: false, regra: 'Base X, 2º (i/u forma sílaba com a consoante seguinte)' };
    }
  }
  // 2) monossílabos tônicos
  if (it.n === 1) {
    if (terminaVogalIsolada(semUMudo(w))) return { precisa: true, regra: 'Base VIII, 1º, a / 2º, a (monossílabo em a, e, o)' };
    if (it.marca === 'a' && /(ei|eu|oi)s?$/.test(w)) return { precisa: true, regra: 'Base VIII, 1º, d (ditongo aberto)' };
    return { precisa: false, regra: 'monossílabo sem a regra de acento' };
  }
  // 3) oxítonas
  if (it.pos === 1) {
    const ultSil = semUMudo(base(it.silabas[it.n - 1]));
    if (terminaVogalIsolada(ultSil)) return { precisa: true, regra: 'Base VIII, 1º, a / 2º, a (oxítona em a, e, o)' };
    if (/^[^aeiouãõ]*e(m|ns)$/.test(ultSil)) return { precisa: true, regra: 'Base VIII, 1º, c (oxítona em -em/-ens)' };
    if (it.marca === 'a' && /(ei|eu|oi)s?$/.test(w)) return { precisa: true, regra: 'Base VIII, 1º, d (ditongo aberto)' };
    return { precisa: false, regra: 'oxítona sem a regra de acento' };
  }
  // 4) paroxítonas
  if (it.pos === 2) {
    if (/(l|n|r|x|ps|ons|um|uns|us|i|is|ã|ãs|ão|ãos|ei|eis)$/.test(w)) return { precisa: true, regra: 'Base IX, 2º/5º (paroxítona com essa terminação)' };
    const ult = base(it.silabas[it.n - 1]);
    if (/^[^aeiou]*(ea|eo|ia|ie|io|oa|ua|ue|uo)s?$/.test(ult)) return { precisa: true, regra: 'Base XI, 1º, b / 2º, b (proparoxítona aparente)' };
    return { precisa: false, regra: 'paroxítona sem a regra de acento' };
  }
  // 5) proparoxítonas
  return { precisa: true, regra: 'Base XI (todas as proparoxítonas)' };
}
const temAcento = it => MARCA.test(it.silabas[it.tonica]);

function julgar(item) {
  const it = parse(item); if (it.marca === 'dif') return { ok: true, it, isento: true, regra: 'caso especial previsto no Acordo' };
  const r = precisaAcento(it), tem = temAcento(it);
  return { ok: r.precisa === tem, it, precisa: r.precisa, tem, regra: r.regra };
}

/* percorre os arquivos de aula e devolve todos os itens "palavra|sílabas" */
function coletarItens(blocos, saida, origem) {
  for (const b of blocos || []) {
    if (b.t === 'palavras') (b.itens || []).forEach(i => saida.push({ item: i, origem }));
    if (b.t === 'regra') [...(b.ex || []), ...(b.nao || [])].forEach(i => saida.push({ item: i, origem }));
  }
}
module.exports = { parse, precisaAcento, temAcento, julgar, coletarItens, base };
