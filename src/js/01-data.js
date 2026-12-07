/* ================= utilidades ================= */
document.documentElement.lang = 'en-GB';                  // a página publicada vem num esqueleto sem idioma: o painel é em inglês
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nf = (v, d = 0) => v.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const frac = s => hash(s) / 4294967296;
const mil = v => nf(v / 1000, v < 10000 ? 2 : 1);           // m³ -> "mil m³"
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const RAD = Math.PI / 180;
const poucoMovimento = matchMedia('(prefers-reduced-motion: reduce)');

/* ================= dados simulados ================= */
// rot: onde fica o nome do subsistema no mapa; cor: a do estado quando a camada dos subsistemas está ligada
const SUBS = {
  N:  { nome: 'North', ufs: 'AM AP PA TO MA RR', rot: [-54.2, -2.4], teto: 120, cor: [12, 34, 50] },
  NE: { nome: 'Northeast', ufs: 'PI CE RN PB PE AL SE BA', rot: [-38.9, -8.0], teto: 520, cor: [13, 46, 46] },
  SE: { nome: 'Southeast / Centre-West', ufs: 'SP RJ MG ES GO DF MT MS AC RO', rot: [-57.5, -15.0], teto: 1400, cor: [17, 30, 56] },
  S:  { nome: 'South', ufs: 'PR SC RS', rot: [-53.6, -32.4], teto: 300, cor: [34, 30, 64] }
};
const SUB_DE = {}; for (const k in SUBS) SUBS[k].ufs.split(' ').forEach(u => { SUB_DE[u] = k; });
const ORGAO = { AC: 'Imac', AL: 'IMA', AM: 'Ipaam', AP: 'Sema', BA: 'Inema', CE: 'Semace', DF: 'Ibram', ES: 'Iema', GO: 'Semad', MA: 'Sema', MG: 'Feam', MS: 'Imasul', MT: 'Sema', PA: 'Semas', PB: 'Sudema', PE: 'CPRH', PI: 'Semarh', PR: 'IAT', RJ: 'Inea', RN: 'Idema', RO: 'Sedam', RR: 'Femarh', RS: 'Fepam', SC: 'IMA', SE: 'Adema', SP: 'Cetesb', TO: 'Naturatins' };
// as doze regiões hidrográficas, com as letras usadas pela ANA; teto só onde há data center simulado
const RHS = {
  A: { nome: 'Amazon', teto: 20000 }, B: { nome: 'Tocantins-Araguaia', teto: 6000 }, C: { nome: 'Western Northeast Atlantic' }, D: { nome: 'Parnaíba' },
  E: { nome: 'Eastern Northeast Atlantic', teto: 40500 }, F: { nome: 'São Francisco' }, G: { nome: 'East Atlantic', teto: 8000 }, H: { nome: 'Southeast Atlantic', teto: 60000 },
  I: { nome: 'South Atlantic', teto: 30000 }, J: { nome: 'Uruguay' }, L: { nome: 'Paraná', teto: 330000 }, M: { nome: 'Paraguay' }
};
// id, nome, município, UF, lon, lat, carga MW, capacidade contratada MW, PUE, % renovável, água em 30 dias (m³), limite da outorga (m³), habilitado no REDATA, fonte da água, região hidrográfica
const DCS = [
  ['itaitinga', 'DC Itaitinga', 'Itaitinga', 'CE', -38.53, -3.97, 84, 120, 1.26, 100, 2150, 2400, 1, 'reuse and well', 'E'],
  ['saogoncalo', 'DC São Gonçalo', 'São Gonçalo do Amarante', 'CE', -38.93, -3.60, 30, 45, 1.24, 100, 640, 900, 1, 'reuse', 'E'],
  ['fortcabo', 'DC Fortaleza Cabo', 'Fortaleza', 'CE', -38.46, -3.75, 62, 70, 1.48, 100, 24500, 27000, 0, 'public supply', 'E'],
  ['maracanau', 'DC Maracanaú', 'Maracanaú', 'CE', -38.63, -3.87, 28, 40, 1.31, 100, 905, 1000, 1, 'well', 'E'],
  ['eusebio', 'DC Eusébio', 'Eusébio', 'CE', -38.45, -3.89, 12, 16, 1.52, 100, 3615, 4200, 0, 'public supply', 'E'],
  ['recife', 'DC Recife Porto', 'Recife', 'PE', -34.90, -8.06, 15, 20, 1.50, 100, 6900, 8000, 0, 'public supply', 'E'],
  ['camacari', 'DC Camaçari', 'Camaçari', 'BA', -38.32, -12.70, 10, 18, 1.30, 100, 190, 300, 1, 'reuse', 'G'],
  ['hortolandia', 'DC Hortolândia', 'Hortolândia', 'SP', -47.22, -22.86, 110, 130, 1.42, 96, 58000, 56000, 0, 'river and well', 'L'],
  ['campinas', 'DC Campinas', 'Campinas', 'SP', -47.06, -22.91, 85, 100, 1.45, 100, 41000, 48000, 0, 'public supply', 'L'],
  ['jundiai', 'DC Jundiaí', 'Jundiaí', 'SP', -46.88, -23.19, 45, 60, 1.25, 100, 1020, 1300, 1, 'reuse', 'L'],
  ['tambore', 'DC Tamboré', 'Barueri', 'SP', -46.85, -23.50, 120, 140, 1.50, 100, 64000, 75000, 0, 'public supply', 'L'],
  ['osasco', 'DC Osasco', 'Osasco', 'SP', -46.79, -23.53, 60, 72, 1.55, 100, 24110, 29000, 0, 'public supply', 'L'],
  ['parnaiba', 'DC Parnaíba', 'Santana de Parnaíba', 'SP', -46.92, -23.44, 60, 75, 1.47, 100, 26000, 31000, 0, 'well', 'L'],
  ['rioporto', 'DC Rio Porto', 'Rio de Janeiro', 'RJ', -43.20, -22.90, 65, 80, 1.50, 95, 34000, 40000, 0, 'public supply', 'H'],
  ['triangulo', 'DC Triângulo', 'Uberlândia', 'MG', -48.28, -18.92, 40, 50, 1.38, 100, 12000, 15000, 0, 'river', 'L'],
  ['planalto', 'DC Planalto', 'Brasília', 'DF', -47.93, -15.78, 20, 26, 1.50, 100, 8200, 10000, 0, 'public supply', 'L'],
  ['guaiba', 'DC Guaíba', 'Guaíba', 'RS', -51.32, -30.11, 40, 60, 1.22, 100, 930, 1200, 1, 'reuse', 'I'],
  ['curitiba', 'DC Curitiba', 'Curitiba', 'PR', -49.27, -25.43, 25, 32, 1.40, 100, 9800, 12000, 0, 'public supply', 'L'],
  ['joinville', 'DC Joinville', 'Joinville', 'SC', -48.85, -26.30, 15, 20, 1.45, 100, 5600, 7000, 0, 'public supply', 'I'],
  ['para', 'DC Pará', 'Belém', 'PA', -48.45, -1.44, 10, 16, 1.35, 90, 240, 320, 1, 'reuse', 'B'],
  ['manaus', 'DC Manaus', 'Manaus', 'AM', -60.02, -3.08, 8, 12, 1.60, 80, 2200, 3000, 0, 'well', 'A']
].map(a => ({ id: a[0], nome: a[1], mun: a[2], uf: a[3], lon: a[4], lat: a[5], mw: a[6], cap: a[7], pue: a[8], ren: a[9], agua: a[10], out: a[11], redata: !!a[12], fonte: a[13], rh: a[14], sub: SUB_DE[a[3]], fase: frac(a[0]) * 6.28 }));
const DC = {}; DCS.forEach(d => { DC[d.id] = d; });

// camadas ilustrativas: posições aproximadas, sem nome de empresa ou de empreendimento
const USINAS = [
  ['eol', 'Serra do Mel, RN', -37.03, -5.17], ['eol', 'Trairi, CE', -39.27, -3.28], ['eol', 'Simões, PI', -40.82, -7.60], ['eol', 'Caetité, BA', -42.48, -14.07],
  ['eol', 'Morro do Chapéu, BA', -41.16, -11.55], ['eol', 'Osório, RS', -50.27, -29.89],
  ['sol', 'Bom Jesus da Lapa, BA', -43.42, -13.25], ['sol', 'Janaúba, MG', -43.31, -15.80], ['sol', 'Pirapora, MG', -44.94, -17.34], ['sol', 'São Gonçalo do Gurguéia, PI', -45.30, -10.03],
  ['hid', 'Xingu River, PA', -51.78, -3.13], ['hid', 'Tocantins River, PA', -49.65, -3.83], ['hid', 'Paraná River, PR', -54.59, -25.41], ['hid', 'São Francisco River, BA', -40.83, -9.43],
  ['hid', 'São Francisco River, AL and SE', -37.79, -9.62], ['hid', 'Paraná River, SP and MS', -51.38, -20.38], ['hid', 'Madeira River, RO', -64.66, -9.26]
].map((a, i) => ({ i, tipo: a[0], local: a[1], lon: a[2], lat: a[3], fase: frac('u' + i) * 6.28 }));
const TIPO_USINA = { eol: 'Wind farm', sol: 'Solar plant', hid: 'Large hydro plant' };
const LINHAS = [
  ['North → Southeast', [[-51.8, -3.3], [-50.0, -8.2], [-49.4, -11.4], [-48.7, -17.6], [-47.5, -21.6]]],
  ['North → Southeast', [[-51.8, -3.3], [-49.0, -8.2], [-47.3, -12.2], [-45.4, -17.6], [-43.9, -22.3]]],
  ['North → Centre-West', [[-49.6, -3.9], [-48.3, -5.4], [-48.4, -10.5], [-48.2, -14.0], [-47.9, -15.9]]],
  ['Northeast → Southeast', [[-38.5, -5.2], [-40.4, -9.3], [-42.4, -13.9], [-44.2, -19.4]]],
  ['Paraná River → São Paulo', [[-54.6, -25.4], [-51.8, -23.8], [-49.6, -23.3], [-47.3, -23.3]]]
];
// q: curva de três pontos (partida, controle, chegada); c: curva suave pelos pontos
const CABOS = [
  ['Fortaleza → North America', 'q', [[-38.5, -3.72], [-41.95, 13.1], [-48.0, 14.3]]],
  ['Fortaleza → Europe', 'q', [[-38.5, -3.72], [-33.25, 9.5], [-21.0, 13.5]]],
  ['Fortaleza → Africa', 'q', [[-38.5, -3.72], [-31.25, 1.6], [-17.0, -5.5]]],
  ['Rio de Janeiro → Africa', 'q', [[-43.2, -22.95], [-33.9, -19.9], [-21.0, -34.0]]],
  ['Fortaleza → Rio de Janeiro → Praia Grande', 'c', [[-38.5, -3.72], [-34.3, -5.4], [-33.9, -9.5], [-36.8, -14.5], [-38.4, -19.5], [-40.9, -23.4], [-43.2, -22.98], [-44.8, -24.1], [-46.4, -24.02]]]
];
const PONTAS = [['Fortaleza', -38.5, -3.72], ['Rio de Janeiro', -43.2, -22.95], ['Praia Grande', -46.4, -24.02]];
const ESTRESSE = [
  ['Fortaleza metropolitan area', -38.75, -3.85, 0.9], ['Central semi-arid backlands', -39.6, -6.8, 2.1], ['Agreste', -36.3, -8.2, 1.2],
  ['Upper Tietê and PCJ basins', -46.9, -23.1, 1.1], ['Federal District', -47.9, -15.8, 0.7], ['Rio de Janeiro metropolitan area', -43.5, -22.75, 0.8]
];

// tipos de ocorrência: linha da página mensal, título, se é dado faltante ou divergente (cinza), conta que deixa de fechar
const TIPOS = {
  ger: { linha: 'energia', titulo: 'Generator hours do not match grid outages', conta: 'ger' },
  sub: { linha: 'energia', titulo: 'Sub-meters do not match the utility meter', conta: 'ene' },
  capt: { linha: 'agua', titulo: 'Water withdrawal above the permit limit' },
  wue: { linha: 'agua', titulo: 'Monthly WUE above 0.05 L/kWh' },
  ruido: { linha: 'agua', titulo: 'Night noise above the licence limit' },
  semagua: { linha: 'agua', titulo: 'Water telemetry not reporting', cinza: 1 },
  copia: { linha: 'energia', titulo: 'Daily copy with no fingerprint in the public log', cinza: 1 },
  horim: { linha: 'energia', titulo: 'Generator hour meter differs from the outage record', cinza: 1, conta: 'ger' },
  recl: { linha: 'viz', titulo: 'Residents\' reports not answered on time' },
  entrega: { linha: 'custo', titulo: 'Incentive-linked delivery overdue' }
};
// ini: dia em que o alerta abre; corr: dia em que a empresa corrige dentro do prazo; fim: dia em que regulariza depois de o processo abrir
const ROTEIRO = [
  { dc: 'itaitinga', tp: 'ger', ini: -41, fim: 34, det: '46 h of generator use in 30 days; grid outages and declared tests add up to 9 h.' },
  { dc: 'hortolandia', tp: 'capt', ini: -12, corr: 10, det: '58.0 thousand m³ in 30 days; the water permit allows 56.0 thousand m³.' },
  { dc: 'rioporto', tp: 'semagua', ini: -6, fim: 21, det: 'Withdrawal telemetry stopped arriving; without the data, the water and heat balance cannot be checked.' },
  { dc: 'fortcabo', tp: 'sub', ini: -20, corr: 6, det: 'A 4.1% gap between the sum of the sub-meters and the utility meter.' },
  { dc: 'maracanau', tp: 'wue', ini: -3, fim: 70, det: 'WUE of 0.059 L/kWh this month; the REDATA limit is 0.05 L/kWh.' },
  { dc: 'guaiba', tp: 'horim', ini: -2, corr: 5, det: 'The hour meter shows 14 h of generator use; the utility recorded 3 h of outages.' },
  { dc: 'campinas', tp: 'ruido', ini: 12, corr: 31, det: '52 dB(A) at night at the site boundary; the licence sets 50 dB(A).' },
  { dc: 'tambore', tp: 'recl', ini: 26, corr: 38, det: 'Seven residents\' reports unanswered for more than ten days.' },
  { dc: 'saogoncalo', tp: 'semagua', ini: 41, corr: 47, det: 'Withdrawal telemetry stopped arriving.' },
  { dc: 'curitiba', tp: 'capt', ini: 55, fim: 112, det: 'Withdrawal 6% above the permit limit over 30 days.' },
  { dc: 'jundiai', tp: 'entrega', ini: 63, corr: 80, det: 'Report on supply to the domestic market filed late.' },
  { dc: 'osasco', tp: 'sub', ini: 78, corr: 90, det: 'A 3.2% gap between the sum of the sub-meters and the utility meter.' },
  { dc: 'parnaiba', tp: 'copia', ini: 88, corr: 95, det: 'The daily copy did not reach the public log; with no fingerprint, those days stay grey.' },
  { dc: 'recife', tp: 'ruido', ini: 96, corr: 118, det: '53 dB(A) at night at the site boundary; the licence sets 50 dB(A).' }
];
const DET_PADRAO = { ger: 'Generator hours exceed grid outages plus declared tests.', sub: 'The sum of the sub-meters differs from the utility meter by more than 2%.', capt: 'Withdrawal over 30 days above the permit limit.',
  wue: 'Monthly WUE above the REDATA limit of 0.05 L/kWh.', ruido: 'Night noise above the limit set in the licence.', semagua: 'Withdrawal telemetry stopped arriving.', horim: 'The hour meter and the utility\'s outage record do not match.',
  recl: 'Residents\' reports unanswered for more than ten days.', entrega: 'Incentive-linked delivery report filed late.', copia: 'The daily copy did not reach the public log.' };
// depois do roteiro, ocorrências geradas por regra fixa (a mesma em toda abertura da página)
function ocorrencias(dc, ate) {
  const r = ROTEIRO.filter(o => o.dc === dc.id);
  const tps = dc.redata ? ['sub', 'wue', 'semagua', 'ger', 'recl', 'entrega', 'ruido'] : ['sub', 'capt', 'semagua', 'ger', 'recl', 'ruido', 'horim'];
  for (let k = 0; ; k++) {
    const jan = 130 + k * 75 + (hash(dc.id) % 40); if (jan > ate) break;
    const h = hash(dc.id + ':' + k); if (h % 100 >= 34) continue;
    const tp = tps[(h >>> 8) % tps.length], prazo = TIPOS[tp].cinza ? 15 : 30, ini = jan + ((h >>> 12) % 30);
    const o = { dc: dc.id, tp, ini, det: DET_PADRAO[tp] };
    if ((h >>> 20) % 10 < 7) o.corr = ini + 4 + ((h >>> 4) % (prazo - 5)); else o.fim = ini + prazo + 8 + ((h >>> 16) % 40);
    r.push(o);
  }
  return r;
}
const ESCADA = ['Public warning, with a deadline', 'One-off or daily fine', 'Loss of incentives and public credit', 'Water-permit restriction or partial suspension', 'Licence suspended or revoked'];
function fase(o, t) {
  if (t < o.ini) return null;
  const prazo = TIPOS[o.tp].cinza ? 15 : 30, venc = o.ini + prazo;
  if (o.corr != null && o.corr <= venc) return t < o.corr ? { f: 'alerta', resta: venc - t, venc } : null;
  if (t < venc) return { f: 'alerta', resta: venc - t, venc };
  if (o.fim != null && t >= o.fim) return null;
  const degrau = Math.min(5, 1 + Math.floor((t - venc) / 30));
  return { f: 'processo', degrau, desde: venc, prox: degrau < 5 ? venc + degrau * 30 : null };
}
// pedidos de nova fase: dupla capacidade (série verde da empresa + folga pública)
const PEDIDOS = [
  { dc: 'tambore', mw: 40, em: -14, dec: [[16, 'approve', 'Green series for 12 months and headroom in the grid and the basin.']], opera: 75 },
  { dc: 'itaitinga', mw: 60, em: -20, dec: [[-18, 'defer', 'Series not green: there is an open case.'], [52, 'approve with conditions', 'Series back to green; new stage conditional on reused water.']], opera: 140 },
  { dc: 'rioporto', mw: 25, em: 2, dec: [[4, 'defer', 'Grey Rule: water data are missing; without proof, no stage is released.'], [44, 'approve', 'Complete data and a green series.']], opera: 110 },
  { dc: 'eusebio', mw: 10, em: 30, dec: [[48, 'approve reduced', 'Green series, but basin headroom cannot take the 10 MW; a 6 MW stage was approved.']], opera: 120, final: 6 },
  { dc: 'maracanau', mw: 15, em: 40, dec: [[58, 'deny', 'Open case and no basin headroom for the new stage.']] }
];
function pedidoEm(p, t) {
  if (t < p.em) return null;
  let d = null; for (const x of p.dec) if (t >= x[0]) d = x;
  const res = d ? d[1] : 'under review', mwOk = p.final || p.mw;
  const aprov = d && (d[1] === 'approve' || d[1] === 'approve with conditions' || d[1] === 'approve reduced');
  return { p, res, motivo: d ? d[2] : 'Series and headroom being checked.', quando: d ? d[0] : p.em, aprov, mwOk, operando: aprov && p.opera != null && t >= p.opera };
}

/* ================= estado e relógio ================= */
// uf, mun e rh: lugar aberto no cartão da direita; sel: data center com a ficha aberta; info: usina, cabo ou linha clicada
const est = { t: 0, papel: 'amb', filtro: { amb: 'todos', rec: 'hab', pub: 'todos' }, uf: null, mun: null, rh: null, sel: null, info: null, vista: 'br',
  cam: { sin: true, rh: false, mun: false, linhas: true, usinas: false, estresse: false, cabos: true, calor: false, satelites: true, redes: true, inventario: true, acudes: false, registro: true, casos: true }, giro: false, pausa: false };
const DIA0 = Date.UTC(2026, 11, 7), MES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], MES_C = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dataDe = t => new Date(DIA0 + t * 864e5);
const fData = t => { const d = dataDe(t); return String(d.getUTCDate()).padStart(2, '0') + ' ' + MES[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
const fDia = t => { const d = dataDe(t); return d.getUTCDate() + ' ' + MES_C[d.getUTCMonth()] + (d.getUTCFullYear() !== dataDe(est.t).getUTCFullYear() ? ' ' + d.getUTCFullYear() : ''); };
const diaDoAno = t => { const d = dataDe(t); return (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5; };

let memo = {};
function sit(dc) {                       // situação do data center no dia do relógio
  if (memo[dc.id]) return memo[dc.id];
  const t = est.t, ativos = [];
  for (const o of ocorrencias(dc, t)) { const f = fase(o, t); if (f) ativos.push({ o, f }); }
  ativos.sort((a, b) => (b.f.f === 'processo') - (a.f.f === 'processo') || a.o.ini - b.o.ini);
  const st = ativos.some(a => a.f.f === 'processo') ? 'crit' : ativos.length ? 'warn' : 'ok';
  return (memo[dc.id] = { st, ativos, tem: tp => ativos.some(a => a.o.tp === tp) });
}
const linhaSt = (dc, linha) => { const a = sit(dc).ativos.filter(x => TIPOS[x.o.tp].linha === linha); return a.some(x => x.f.f === 'processo') ? 'crit' : a.length ? 'warn' : 'ok'; };
function carga(dc) {                     // MW medidos no ponto de conexão (demanda média da última hora)
  let mw = dc.mw; for (const p of PEDIDOS) if (p.dc === dc.id) { const e = pedidoEm(p, est.t); if (e && e.operando) mw += e.mwOk; }
  return mw * (1 + 0.012 * (Math.sin(est.t / 5 + dc.fase) - Math.sin(dc.fase)));
}
function capac(dc) { let c = dc.cap; for (const p of PEDIDOS) if (p.dc === dc.id) { const e = pedidoEm(p, est.t); if (e && e.operando) c += e.mwOk; } return c; }
function agua30(dc) {                    // m³ captados nos últimos 30 dias
  const pico = (dc.sub === 'NE' || dc.sub === 'N') ? 293 : 20, saz = t => Math.cos(2 * Math.PI * (diaDoAno(t) - pico) / 365);
  let a = dc.agua * (carga(dc) / dc.mw) * (1 + 0.10 * (saz(est.t) - saz(0))) * (1 + 0.02 * (Math.sin(est.t / 7 + dc.fase) - Math.sin(dc.fase)));
  const s = sit(dc), lim = dc.out * (capac(dc) / dc.cap);
  if (s.tem('capt')) a = Math.max(a, lim * 1.036); else a = Math.min(a, lim * 0.97);
  if (dc.redata) { const teto = 0.05 * carga(dc) * 720 / dc.pue; a = s.tem('wue') ? Math.max(a, teto * 1.17) : Math.min(a, teto * 0.96); }
  return a;
}
const limOutorga = dc => dc.out * (capac(dc) / dc.cap);
const wue = dc => agua30(dc) * dc.pue / (carga(dc) * 720);
const incentivo = dc => dc.redata ? Math.round(dc.mw * 0.45) : 0;      // R$ milhões por ano, simulado
const calor = dc => 0.6 + carga(dc) / 55 + frac(dc.id + 'c') * 0.8;     // °C acima da vizinhança, leitura de satélite simulada
function pais() {
  let mw = 0, ag = 0, ren = 0, proc = 0, al = 0, rel = 0, relSem = 0;
  for (const d of DCS) { const c = carga(d); mw += c; ag += agua30(d); ren += c * d.ren; const s = sit(d).st; if (s === 'crit') proc++; else if (s === 'warn') al++; const r = relatos(d); rel += r.n; relSem += r.sem; }
  return { mw, ag, ren: ren / mw, proc, al, rel, relSem };
}
function soma(L) { let mw = 0, ag = 0, pend = 0; for (const d of L) { mw += carga(d); ag += agua30(d); if (sit(d).st !== 'ok') pend++; } return { n: L.length, mw, ag, pend }; }

