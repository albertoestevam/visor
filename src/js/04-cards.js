/* ================= ficha: satélite, Quadrante e Inventário; cartões com o contexto real ================= */
const MES_ABR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mesAno = s => MES_ABR[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4);           // '2026-09' -> 'Sep 2026'
const diaReal = s => +s.slice(8, 10) + ' ' + MES_ABR[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4);  // '2026-12-04' -> '4 Dec 2026'
const real = () => '<i class="origem o-real">real data</i>';
const proposta = () => '<i class="origem o-prop">proposal</i>';       // o que o projeto propõe, não dado
function curvaSvg(v, cap) {                // medidor da concessionária: carga a cada 5 minutos nas últimas 24 horas
  const W = 340, H = 60, max = Math.max(cap, ...v) * 1.1, x = i => 4 + i * (W - 8) / (v.length - 1), y = q => H - 13 - q / max * (H - 22);
  const L = v.map((q, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(q).toFixed(1)).join('');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Load every 5 minutes over the last 24 hours, from the utility meter, and contracted capacity"><line x1="4" x2="${W - 4}" y1="${y(cap).toFixed(1)}" y2="${y(cap).toFixed(1)}" stroke="#c4d2e4" stroke-dasharray="4 3" stroke-width="1"/><text x="${W - 4}" y="${(y(cap) - 4).toFixed(1)}" text-anchor="end">contracted ${nf(cap)} MW</text><path d="${L}L${x(v.length - 1)} ${H - 13}L4 ${H - 13}Z" fill="#4fb4ff" fill-opacity=".1"/><path d="${L}" fill="none" stroke="#4fb4ff" stroke-width="1.3"/><text x="4" y="${H - 3}">24 h ago</text><text x="${W - 4}" y="${H - 3}" text-anchor="end">now · 288 readings</text></svg>`;
}
function blocoSatelite(dc) {
  let h = '<div class="bloco"><h3 class="olho">Satellite <span class="origem">screening</span></h3>';
  for (const sat of SATS) {
    const r = leituraSat(dc, sat, est.t); let val, nota, fora = false;
    if (r.util == null) { val = 'no reading'; nota = 'clouds over the last passes'; }
    else if (sat.id === 'ls') { val = '+' + nf(r.calor, 1) + ' °C'; nota = 'land surface temperature around the site, above the pre-operation baseline'; }
    else if (sat.id === 'cb') { val = `${r.nr} cooling units · ${r.ng} generators`; nota = `power estimated from the equipment: ${nf(r.faixa[0])} to ${nf(r.faixa[1])} MW; licensed capacity: ${nf(r.lic)} MW${r.acima ? ' · above the licence: inspection scheduled' : ' · consistent'}`; fora = r.acima; }
    else { val = r.obra ? (r.obra.licenciada ? 'licensed works' : 'unlicensed works') : 'no change'; nota = r.obra ? r.obra.txt + (r.obra.licenciada ? '' : ' · inspection scheduled') : 'built-up area unchanged since the previous pass'; fora = !!(r.obra && !r.obra.licenciada); }
    const quando = r.util == null ? '' : ` · read on ${fDia(r.util)}${r.util !== r.ult ? ', clouds on ' + fDia(r.ult) : ''}`;
    h += ind(sat.nome + origem(sat.tipo), val, nota + quando, fora);
  }
  return h + '<p class="t-mudo" style="font-size:11.5px;margin-top:6px">Satellites only screen: they point to where to inspect, they do not fine anyone and do not change a site\'s status.</p></div>';
}
function blocoQuadrante(dc) {
  const s = sit(dc), cv = curvaMedidor(dc), pico = Math.max(...cv), tel = telemetria(dc), p = poco(dc), ar = arGeradores(dc), cl = clima(dc, est.t), g = geradores(dc);
  const pr = CTX && CTX.ons.proxima[dc.id];
  let h = '<div class="bloco"><h3 class="olho">Quadrant <span class="origem">outside</span></h3>';
  h += ind('Utility meter' + origem('every 5 min'), `peak of ${nf(pico)} MW`, `over 24 hours; contracted capacity: ${nf(capac(dc))} MW` + (g.fecha ? '' : ` · the meter recorded ${g.faltas} h of grid outage in 30 days, and the hour meter shows ${g.uso} h of generator use`), !g.fecha) + curvaSvg(cv, capac(dc));
  h += ind('Withdrawal telemetry' + origem('every 15 min'), tel.ok ? `${tel.envios} of 96 reports` : 'not reporting', tel.ok ? 'over the last 24 hours, in the ANA standard' : `stopped since ${fDia(tel.desde)}: the series stays grey until data arrive`, !tel.ok);
  h += p ? ind('Observation well' + origem('state network'), `${nf(p.nivel, 1)} m`, `depth to water; drawdown of ${nf(p.reb, 1)} m in 30 days, and the permit allows ${nf(p.limite)} m`, p.reb > p.limite)
    : ind('Observation well', 'not required', `water comes from ${dc.fonte}`);
  if (p) h += rimasLinha();
  h += ind('Air next to the generators' + origem('validated sensor'), `${ar.no2} µg/m³`, 'NO₂, highest 1-hour mean of the day; licence limit: 200 µg/m³' + (ar.ligados ? ' · generators running outside grid outages' : ''), ar.no2 > 200);
  h += ind('Weather station' + origem('state network'), `${nf(cl.T, 1)} °C · ${nf(cl.U)}%`, `wet-bulb temperature of ${nf(cl.tw, 1)} °C, used in the water and heat balance`);
  if (pr) h += ind('Nearest grid substation' + real(), `${pr[0]} kV`, `${nf(pr[1], 1)} km in a straight line (ONS)`);
  return h + `<p style="margin-top:10px"><button class="bt" data-perto="${dc.id}">See the surroundings up close</button></p></div>`;
}
function blocoInventario(dc, pap) {
  const sm = submedidores(dc), hoje = copiaDoDia(dc, est.t);
  let h = '<div class="bloco"><h3 class="olho">Inventory <span class="origem">inside</span></h3>';
  if (pap !== 'pub') h += ind('Signed sub-meters' + origem('30 days'), `${nf(sm.tot)} MWh`, `IT ${nf(sm.ti)} · cooling ${nf(sm.frio)} · losses and other ${nf(sm.outros)} MWh`);
  h += ind('Fingerprint of today\'s copy', hoje ? impressao(dc, est.t) : 'no copy', hoje ? 'published in the public log, which only accepts additions' : 'the copy has not arrived: the day stays grey until it does', !hoje);
  let cad = '';
  for (let d = est.t - 6; d <= est.t; d++) { const ok = copiaDoDia(dc, d); cad += `<li class="${ok ? 'ok' : 'falta'}"><b>${fDia(d).slice(0, 6)}</b><i>${ok ? impressao(dc, d).slice(0, 4) : 'grey'}</i></li>`; }
  return h + `<ol class="cadeia" aria-label="Last 7 days in the public log">${cad}</ol><p class="t-mudo" style="font-size:11.5px;margin-top:6px">No one can delete or replace a published day. The auditor drawn by lot checks the copy against the day's fingerprint.</p></div>`;
}
function contasComNumeros(dc) {            // as três contas, com os números que as fecham ou não
  const s = sit(dc), sm = submedidores(dc), g = geradores(dc), ae = aguaEsperada(dc), a = agua30(dc);
  const conta = (nome, ok, txt) => `<div class="ind${ok ? '' : ' fora'}"><span>${nome}</span><b>${ok ? 'closes' : 'does not close'}</b><small>${txt}</small></div>`;
  return `<div class="bloco"><h3 class="olho">Three balances</h3><div class="contas">` +
    conta('Energy', sm.fecha, `sub-meters ${nf(sm.tot)} MWh · meter ${nf(sm.medidor)} + on-site generation ${nf(sm.ger)} MWh · gap of ${nf(Math.abs(sm.dif) * 100, 1)}%`) +
    conta('Water and heat', aguaFecha(dc), s.tem('semagua') ? 'without the withdrawal telemetry, the balance cannot be computed' : `from the heat rejected and the weather, expected ${mil(ae[0])} to ${mil(ae[1])} thousand m³ · measured ${mil(a)} thousand m³`) +
    conta('Generators', g.fecha, `${g.uso} h of use on the hour meter · grid outages ${g.faltas} h + declared tests ${g.testes} h`) + '</div></div>';
}
const parPop = p => p ? par('Population' + ' (2022 Census)', nf(p)) : '';
const NOME_FONTE = { eol: 'wind', sol: 'solar', hid: 'hydro', ter: 'thermal', nuc: 'nuclear' };
function geracaoUf(uf) {                   // capacidade em operação nas usinas da operação do ONS, por fonte
  const c = CTX && CTX.ons.capacidade[uf]; if (!c) return '';
  const L = Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${NOME_FONTE[k]} ${v >= 1000 ? nf(v / 1000, 1) + ' GW' : nf(v) + ' MW'}`);
  return `<p class="nota">Generation in operation at ONS-dispatched plants ${real()}: ${L.join(' · ')}.</p>`;
}
function rimasLinha() {                   // rede pública de poços do Serviço Geológico do Brasil: só os totais entram aqui
  const r = CTX && CTX.rimas; if (!r) return '';
  return ind('Public well network' + real(), `${nf(r.pocos)} wells`, `RIMAS, Geological Survey of Brazil, in ${nf(r.municipios)} municipalities; only network totals are shown here`);
}
function rimasResumo() {
  const r = CTX && CTX.rimas; if (!r) return '';
  return `<p class="nota">Groundwater ${real()}: in Ceará, the RIMAS network of the Geological Survey of Brazil monitors ${r.ceara}; nationwide, ${nf(r.pocos)} wells in ${nf(r.municipios)} municipalities.</p>`;
}
function acudesResumo() {
  if (!CTX) return ''; const A = CTX.acudes, cap = A.reduce((s, x) => s + x[5], 0), vol = A.reduce((s, x) => s + x[6], 0), baixo = A.filter(x => x[7] < 15).length;
  return `<p class="nota">Monitored reservoirs ${real()}: ${nf(vol)} of ${nf(cap)} hm³ (${nf(vol / cap * 100, 1)}%), read on ${diaReal(CTX.lido_em)}; ${baixo} of ${A.length} below 15%. Turn on the reservoirs layer to see each one.</p>`;
}
function cargaSub(k, uso) {                // carga real do subsistema (ONS) para comparar com os data centers simulados
  const c = CTX && CTX.ons.carga[k]; if (!c) return '';
  return `<br>subsystem load: ${nf(c.media12)} MW, 12-month mean from ${mesAno(c.de)} to ${mesAno(c.ate)} (ONS) · the simulated data centres would be ${nf(uso / c.media12 * 100, 1)}%`;
}
const KV_TXT = { 2: '230 kV', 3: '345 kV', 4: '440 kV', 5: '500 kV', 6: '525 kV', 7: '765 kV', c: '±600 kV direct current', d: '±800 kV direct current' };
function cartaoInfoExtra(a) {              // cartões de satélite, registro, açude, subestação e linha real; nulo para os demais
  if (a.k === 'sat') { const s = SAT[a.id];
    return ['Satellite · approximate orbit and timing', s.nome, `${s.tipo[0].toUpperCase() + s.tipo.slice(1)}, ${s.res}, passes ${s.revisita === 1 ? 'every day' : 'every ' + s.revisita + ' days'}. Reads ${s.le}. ` +
      (s.id === 'cb' ? 'Counting cooling units and generators gives a power estimate that can be checked against the licence; researchers use this method to track data centres. CBERS-4A, the Brazil–China satellite operated with INPE, resolves 2 m details: enough to spot rows of cooling units and generator yards, with free images. Exact counts may need finer imagery. For frequent revisits, public agencies have daily images through the Brasil MAIS programme of the Ministry of Justice and Public Security.'
        : s.id === 'ls' ? 'A 2026 satellite study found average warming of about 2 °C near data centres, reaching up to 10 km; it was released as a preprint and compares before and after, so here it stays a screening signal.'
          : s.id === 's1' ? 'Radar sees through clouds: in the rainy season, it is the one that follows construction.' : 'Free imagery from the European Copernicus programme; it shows clearing, bare soil and new roofs.') +
      ' Satellites only screen: they point to where to inspect.'];
  }
  if (a.k === 'registro') { const n = DCS.filter(d => copiaDoDia(d, est.t)).length;
    return ['Inventory · public log', 'Fingerprint log', `Today, ${n} of ${DCS.length} daily copies arrived. Each data centre keeps the day's copy and publishes only its fingerprint; the log only accepts additions, on the Certificate Transparency model (RFC 6962). Anyone holding the copy can check that it matches. A day without a fingerprint stays grey.`];
  }
  if (a.k === 'acude' && CTX) { const x = CTX.acudes[a.id];
    return ['Reservoir · real data from the Ceará Hydrological Portal', x[0], `${x[1]}, river basin region ${x[2]}. Volume ${nf(x[6], 2)} hm³, or ${nf(x[7], 1)}% of ${nf(x[5], 2)} hm³, on ${diaReal(x[8])}${x[9] ? '; spilling' : ''}. Source: FUNCEME and COGERH. The same portal publishes chlorophyll and turbidity of the reservoirs measured by satellite.`];
  }
  if (a.k === 'sub' && REDE) { const s = REDE.sitios[a.id];
    return ['Substation · real data from ONS', `Bulk grid, ${s.cls === 5 ? '500 kV or more' : s.cls === 3 ? '345 to 440 kV' : '230 kV'}`, 'Real position, from ONS open data. Each substation\'s headroom enters the decision on a new stage; grid access follows ONS and ANEEL rules. Substation names are left out: some carry company names.'];
  }
  if (a.k === 'linha' && REDE) { const l = REDE.linhas[a.id];
    return ['Transmission line · real data from ONS', `Line of ${KV_TXT[l.kv]}`, `About ${nf(l.km)} km in a straight line between substations. ONS publishes lines with the substation at each end; here they are drawn straight, and the direction of the animated flow is illustrative. The large lines carry power from the North and Northeast to the Southeast.`];
  }
  return null;
}

