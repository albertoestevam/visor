/* ================= de onde vêm os dados =================
   Por fora, o Quadrante: medidor da concessionária, satélite e redes do Estado. Por dentro, o Inventário: submedidores
   assinados, cópia diária e impressão digital pública. Tudo simulado, como os data centers; o contexto real vem de contexto.json. */
let CTX = null;                          // dados públicos reais (ONS, açudes do Ceará, IBGE, SGB), quando carregados
const popMun = (mun, uf) => CTX ? CTX.populacao.municipios[mun + '|' + uf] : null;
const popUf = uf => CTX ? CTX.populacao.estados[uf] : null;

// satélites: faixa (graus), revisita (dias) e horário de passagem aproximados; o que cada um lê de um data center
const SATS = [
  { id: 'ls', nome: 'Landsat 8 and 9', curto: 'LANDSAT', tipo: 'thermal', res: '100 m in the thermal band', revisita: 8, faixa: 1.66, sobe: false, cor: [255, 140, 104], le: 'land surface temperature on the site and around it' },
  { id: 's2', nome: 'Sentinel-2', curto: 'SENTINEL-2', tipo: 'optical', res: '10 m', revisita: 5, faixa: 2.6, sobe: false, cor: [128, 230, 172], le: 'new works, bare soil and roofs' },
  { id: 'cb', nome: 'CBERS\u20114A', curto: 'CBERS-4A', tipo: 'optical', res: '2 m panchromatic', revisita: 31, faixa: 0.83, sobe: false, cor: [79, 180, 255], le: 'rows of cooling units and generator yards' },
  { id: 's1', nome: 'Sentinel-1', curto: 'SENTINEL-1', tipo: 'radar', res: '10 m', revisita: 6, faixa: 2.3, sobe: true, cor: [255, 206, 112], le: 'new works, even under cloud' }
];
const SAT = {}; SATS.forEach(s => { SAT[s.id] = s; });
// obras vistas de cima: uma começa antes da licença e vira triagem; as outras são fases já licenciadas
const OBRAS = [
  { dc: 'eusebio', de: 18, ate: 47, licenciada: false, txt: 'earthworks next to the site, before the new stage was licensed' },
  { dc: 'eusebio', de: 48, ate: 118, licenciada: true, txt: 'works for the new stage, already licensed' },
  { dc: 'tambore', de: 20, ate: 74, licenciada: true, txt: 'works for the new stage, already licensed' },
  { dc: 'rioporto', de: 48, ate: 109, licenciada: true, txt: 'works for the new stage, already licensed' },
  { dc: 'itaitinga', de: 56, ate: 139, licenciada: true, txt: 'works for the new stage, conditional on reused water' }
];
const EQUIP_EXTRA = { osasco: { de: -120, unidades: 30 } };   // resfriadores instalados além da potência licenciada

function ultimasPassagens(dc, sat, ate, n) {   // dias das últimas n passagens até a data, da mais recente para a mais antiga
  const r = sat.revisita, f = hash(dc.id + sat.id) % r, o = []; let d = ate - ((((ate - f) % r) + r) % r);
  while (o.length < n) { o.push(d); d -= r; }
  return o;
}
function nublado(dc, sat, dia) {           // estação chuvosa: litoral do Nordeste de fevereiro a junho; Sudeste, Centro-Oeste e Sul de outubro a março
  if (sat.id === 's1') return false;       // o radar enxerga através de nuvens
  const m = dataDe(dia).getUTCMonth(), p = dc.sub === 'N' ? 0.62 : dc.sub === 'NE' ? (m >= 1 && m <= 5 ? 0.58 : 0.2) : (m >= 9 || m <= 2 ? 0.55 : 0.24);
  return frac(dc.id + sat.id + dia) < p;
}
const calorEm = (dc, dia) => calor(dc) + 0.35 * Math.sin(2 * Math.PI * (diaDoAno(dia) - 40) / 365) + 0.25 * (frac(dc.id + 'ls' + dia) - 0.5);
function equipamentos(dc, dia) {           // contagem na imagem e potência estimada pelos resfriadores (cada um rejeita cerca de 1,5 MW; folga de 15%)
  const lic = capac(dc), it = lic / dc.pue, x = EQUIP_EXTRA[dc.id];
  const nr = Math.round(it * 1.15 / 1.5) + (x && dia >= x.de ? x.unidades : 0), ng = Math.ceil(lic / 2.5) + 2;
  const pot = nr * 1.5 / 1.15 * 1.4;       // TI estimada vezes PUE padrão de 1,4, porque de fora não se sabe a PUE
  return { nr, ng, pot, faixa: [pot / 1.4, pot * 1.4], lic, acima: pot / 1.4 > lic * 1.05 };
}
function leituraSat(dc, sat, ate) {        // última passagem e última leitura útil (sem nuvem) até a data
  const ps = ultimasPassagens(dc, sat, ate, 8), util = ps.find(d => !nublado(dc, sat, d));
  const r = { sat, ult: ps[0], util: util == null ? null : util, nuvem: nublado(dc, sat, ps[0]) };
  if (r.util == null) return r;
  if (sat.id === 'ls') r.calor = calorEm(dc, r.util);
  else if (sat.id === 'cb') Object.assign(r, equipamentos(dc, r.util));
  else r.obra = OBRAS.find(o => o.dc === dc.id && r.util >= o.de && r.util <= o.ate) || null;
  return r;
}
function leituraCurta(dc, sat) {           // o que aparece sobre o pino quando a faixa do satélite passa
  const r = leituraSat(dc, sat, est.t);
  if (r.nuvem) return 'CLOUDS · NO READING';
  if (sat.id === 'ls') return '+' + nf(r.calor, 1) + ' °C AROUND THE SITE';
  if (sat.id === 'cb') return r.acima ? r.nr + ' COOLING UNITS · ABOVE LICENCE' : r.nr + ' COOLING UNITS · ' + r.ng + ' GENERATORS';
  return r.obra ? (r.obra.licenciada ? 'LICENSED WORKS' : 'UNLICENSED WORKS') : 'NO NEW WORKS';
}
function triagem(dc) {                     // achados de satélite que pedem inspeção (não mudam a situação do data center)
  const o = [], hd = leituraSat(dc, SAT.cb, est.t), ob = [SAT.s2, SAT.s1].map(s => leituraSat(dc, s, est.t)).find(r => r.obra && !r.obra.licenciada);
  if (hd.acima) o.push('equipment above licensed capacity');
  if (ob) o.push('unlicensed works');
  return o;
}

// estação meteorológica mais próxima: média e amplitude de temperatura e umidade, dia do pico de calor; bulbo úmido pela fórmula de Stull (2011)
const CLIMA = { N: [27.4, 1.0, 80, -6, 280], NE: [27.0, 1.4, 72, -7, 293], SE: [22.0, 3.0, 68, 7, 20], S: [19.5, 4.5, 74, 2, 20] };
function clima(dc, dia) {
  const c = CLIMA[dc.sub], s = Math.cos(2 * Math.PI * (diaDoAno(dia) - c[4]) / 365), r = frac(dc.id + 'cl' + dia) - 0.5;
  const T = c[0] + c[1] * s + 0.8 * r, U = clamp(c[2] + c[3] * s + 4 * r, 35, 98);
  const tw = T * Math.atan(0.151977 * Math.sqrt(U + 8.313659)) + Math.atan(T + U) - Math.atan(U - 1.676331) + 0.00391838 * Math.pow(U, 1.5) * Math.atan(0.023101 * U) - 4.686035;
  return { T, U, tw };
}
// água compatível com o calor rejeitado: energia de TI vezes o consumo de projeto do resfriamento, corrigido pelo clima do mês
const wueProjeto = dc => { const w = dc.agua / (dc.mw * 720 / dc.pue); return dc.redata ? Math.min(w, 0.048) : w; };
const sazAgua = (dc, t) => Math.cos(2 * Math.PI * (diaDoAno(t) - ((dc.sub === 'NE' || dc.sub === 'N') ? 293 : 20)) / 365);
function aguaEsperada(dc) {
  const c = wueProjeto(dc) * carga(dc) * 720 / dc.pue * (1 + 0.10 * (sazAgua(dc, est.t) - sazAgua(dc, 0)));
  return [c * 0.85, c * 1.15];
}
const aguaFecha = dc => { if (sit(dc).tem('semagua')) return false; const e = aguaEsperada(dc), a = agua30(dc); return a >= e[0] && a <= e[1]; };
function curvaMedidor(dc) {                // carga a cada 5 minutos nas últimas 24 horas, pelo medidor da concessionária
  const o = [], c = carga(dc);
  for (let i = 0; i < 288; i++) o.push(c * (1 + 0.022 * Math.sin(2 * Math.PI * (i / 12 - 9) / 24) + 0.012 * (frac(dc.id + 'm' + est.t + ':' + i) - 0.5)));
  return o;
}
function telemetria(dc) {                  // envios da telemetria de captação a cada 15 minutos (96 por dia)
  const a = sit(dc).ativos.find(x => x.o.tp === 'semagua');
  return a ? { ok: false, envios: 0, desde: a.o.ini } : { ok: true, envios: 96 - (hash(dc.id + 't' + est.t) % 4 === 0 ? 1 : 0) };
}
function poco(dc) {                        // poço de observação exigido na outorga quando a água vem de poço ou de rio
  if (!/well|river/.test(dc.fonte)) return null;
  const s = sit(dc), base = 9 + frac(dc.id + 'p') * 14, reb = s.tem('capt') ? 2.1 + frac(dc.id + 'c' + est.t) * 0.5 : 0.25 + frac(dc.id + 'r' + Math.floor(est.t / 7)) * 0.6;
  return { nivel: base + reb, reb, limite: 2 };
}
function arGeradores(dc) {                 // NO2 junto aos geradores: maior média de 1 hora no dia (µg/m³)
  const s = sit(dc), g = s.tem('ger') || s.tem('horim');
  return { no2: Math.round((g ? 140 : 26) + frac(dc.id + 'ar' + est.t) * (g ? 80 : 30)), ligados: g };
}
function geradores(dc) {                   // horas de uso pelo horímetro, faltas da rede pelo medidor e testes declarados
  const s = sit(dc), uso = s.tem('ger') ? 46 : s.tem('horim') ? 14 : 3 + Math.floor(frac(dc.id + 'g') * 5);
  const testes = 2, faltas = s.tem('ger') ? 7 : s.tem('horim') ? 3 : uso - testes;
  return { uso, faltas, testes, fecha: !s.tem('ger') && !s.tem('horim') };
}
function submedidores(dc) {                // energia em 30 dias (MWh): soma dos submedidores e medidor da concessionária mais geração no local
  const s = sit(dc), tot = carga(dc) * 720, ti = tot / dc.pue, frio = (tot - ti) * 0.8, outros = tot - ti - frio, g = geradores(dc);
  const dif = s.tem('sub') ? (dc.id === 'fortcabo' ? 0.041 : dc.id === 'osasco' ? 0.032 : 0.035) : (frac(dc.id + 's' + est.t) - 0.5) * 0.008;
  const ger = g.uso * carga(dc) * 0.9, medidor = tot * (1 - dif) - ger;
  return { tot, ti, frio, outros, ger, medidor, dif, fecha: !s.tem('sub') };
}
const mistura = h => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
function impressao(dc, dia) {              // impressão digital da cópia do dia (simulada): começo e fim, como nos registros públicos
  const a = mistura(hash(dc.id + '|' + dia)).toString(16).padStart(8, '0'), b = mistura(hash(dia + '|' + dc.id + '#')).toString(16).padStart(8, '0');
  return a.slice(0, 4) + ' ' + a.slice(4) + ' … ' + b.slice(4);
}
function relatos(dc) {                     // relatos de moradores em 30 dias e quantos seguem sem resposta no prazo
  const aberto = sit(dc).tem('recl');
  return { n: aberto ? 7 : Math.floor(frac(dc.id + 'q') * 4), sem: aberto ? 7 : 0 };
}
const copiaDoDia = (dc, dia) => !ocorrencias(dc, dia).some(o => o.tp === 'copia' && fase(o, dia));

