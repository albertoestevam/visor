/* ================= coluna da direita ================= */
const PONTO = '<svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="4.6" fill="currentColor"/></svg>';
const ROTULO = { crit: 'open case', warn: 'technical alert', ok: 'on track' };
const stTxt = (st, txt) => `<span class="st-txt t-${st}">${PONTO}${txt || ROTULO[st]}</span>`;
$('#legenda').innerHTML = '<span class="t-mudo" style="font-size:12px">Simulated sites:</span>' + ['crit', 'warn', 'ok'].map(s => stTxt(s)).join('') + '<span class="leg-real">registered facility (real)</span><span class="leg-caso">case under public scrutiny (real)</span>';
const PAPEIS = {
  amb: ['Environmental agencies\' queue', 'In the live platform, each agency sees only the sites in its own state. Click a state on the map to filter.', [['todos', 'All'], ['pend', 'With issues'], ['ce', 'Ceará pilot']]],
  rec: ['REDATA obligations', 'In the live platform, the tax authority sees the tax suspended at each stage next to what was delivered in return.', [['hab', 'Enabled'], ['pend', 'With issues'], ['todos', 'All']]],
  ons: ['Headroom on the grid and in the basins', 'In the live platform, the grid operator sees load per subsystem and the water agency sees withdrawals per river basin. A new stage needs a green series and public headroom.', null],
  pub: ['Public page', 'In the live platform, anyone sees each site\'s monthly totals, with no customer data. Click one.', [['todos', 'All'], ['pend', 'With issues'], ['ce', 'Ceará']]]
};
const ordem = { crit: 0, warn: 1, ok: 2 };
const porSituacao = L => L.sort((a, b) => ordem[sit(a).st] - ordem[sit(b).st] || b.mw - a.mw);
function filtrados() {
  const f = est.filtro[est.papel];
  return porSituacao(DCS.filter(d => f === 'todos' || (f === 'pend' && sit(d).st !== 'ok') || (f === 'ce' && d.uf === 'CE') || (f === 'hab' && d.redata)));
}
function stFiscal(dc) {                  // leitura da Receita: só o que toca o incentivo
  if (!dc.redata) return ['mudo', 'not enabled'];
  const a = sit(dc).ativos.filter(x => x.o.tp === 'wue' || x.o.tp === 'entrega');
  return a.some(x => x.f.f === 'processo') ? ['crit', 'repayment being collected'] : a.length ? ['warn', 'commitment on alert'] : ['ok', 'on track'];
}
function itemDc(d, agua) {
  const sel = est.sel === d.id ? ' sel' : '';
  if (est.papel === 'rec') {
    const f = stFiscal(d), meta = d.redata ? `WUE ${nf(wue(d), 3)} L/kWh · domestic market ${sit(d).tem('entrega') ? 'overdue' : 'on track'}` : `${d.mun}, ${d.uf} · no REDATA incentive`;
    return `<li><button class="item${sel}" data-dc="${d.id}"><span class="nm">${d.nome}</span><span class="mw">${d.redata ? 'R$ ' + incentivo(d) + ' m/yr' : '—'}</span><span class="meta">${meta}</span>${f[0] === 'mudo' ? '<span class="st-txt t-mudo">' + f[1] + '</span>' : stTxt(f[0], f[1])}</button></li>`;
  }
  return `<li><button class="item${sel}" data-dc="${d.id}"><span class="nm">${d.nome}</span><span class="mw">${agua ? mil(agua30(d)) + ' thousand m³' : nf(carga(d)) + ' MW'}</span><span class="meta">${d.mun}, ${d.uf} · ${ORGAO[d.uf]}</span>${stTxt(sit(d).st)}</button></li>`;
}
function usoSub(k) { let uso = 0, res = 0; for (const d of DCS) if (d.sub === k) uso += carga(d); for (const p of PEDIDOS) { const e = pedidoEm(p, est.t); if (e && e.aprov && !e.operando && DC[p.dc].sub === k) res += e.mwOk; } return { uso, res }; }
function usoRh(k) { let uso = 0; for (const d of DCS) if (d.rh === k) uso += agua30(d); return uso; }
function barra(uso, res, teto) { const a = Math.min(100, uso / teto * 100), b = Math.min(100 - a, res / teto * 100); return `<div class="barra" aria-hidden="true"><i style="width:${a.toFixed(1)}%"></i>${b > 0.4 ? `<u style="width:${b.toFixed(1)}%"></u>` : ''}</div>`; }
function painelOns() {
  let h = '<section class="painel secao"><h3 class="olho">Grid · SIN subsystems</h3>';
  for (const k in SUBS) { const u = usoSub(k), folga = SUBS[k].teto - u.uso - u.res;
    h += `<button class="folga" data-sub="${k}"><span class="l1"><b>${SUBS[k].nome}</b><span>headroom ${nf(folga)} MW</span></span>${barra(u.uso, u.res, SUBS[k].teto)}<small>${nf(u.uso)} MW measured${u.res ? ' · ' + nf(u.res) + ' MW of licensed reserve' : ''} · simulated ceiling ${nf(SUBS[k].teto)} MW${cargaSub(k, u.uso)}</small></button>`; }
  h += '<p class="fonte">Headroom = ceiling − measured use − licensed reserve not yet used. Grid access follows ONS and ANEEL rules; VISOR only informs.</p></section>';
  h += '<section class="painel secao"><h3 class="olho">Water · river basin regions</h3>';
  for (const k of Object.keys(RHS).filter(c => RHS[c].teto).sort((a, b) => usoRh(b) / RHS[b].teto - usoRh(a) / RHS[a].teto)) { const uso = usoRh(k), folga = RHS[k].teto - uso, pouco = folga / RHS[k].teto < 0.1;
    h += `<button class="folga" data-rh="${k}"><span class="l1"><b>${RHS[k].nome}</b><span>headroom ${mil(folga)} thousand m³</span></span>${barra(uso, 0, RHS[k].teto)}<small>${pouco ? '<span class="t-warn">▲ little headroom</span> · ' : ''}${mil(uso)} thousand m³ in 30 days · simulated ceiling ${mil(RHS[k].teto)} thousand m³</small></button>`; }
  h += '<p class="fonte">Simulated ceilings. In the live platform they come from the body that grants water permits in each basin.</p></section>';
  h += '<section class="painel secao"><h3 class="olho">Requests for a new stage</h3>';
  const ped = PEDIDOS.map(p => pedidoEm(p, est.t)).filter(Boolean);
  h += ped.length ? ped.map(e => `<div class="pedido"><b>${DC[e.p.dc].nome}</b> · +${e.p.mw} MW <span class="selo">${e.res}</span><br>${e.motivo} <span class="t-mudo">(${fDia(e.quando)})</span></div>`).join('') : '<p class="vazio">No requests on this date.</p>';
  h += '<p class="fonte">Possible outcomes: approve, approve with conditions, defer, approve reduced or deny.</p></section>';
  return h;
}

/* cartões de lugar (estado, região hidrográfica, município) e de item ilustrativo (usina, cabo, linha) */
const par = (rot, val) => `<div><dt>${rot}</dt><dd>${val}</dd></div>`;
const milC = v => v >= 9950 ? nf(v / 1000) : nf(v / 1000, 1);
function cartaoLugar() {
  let olho, titulo, L, pares, aprox, vazio, agua = false, extra = '';
  if (est.mun) {
    L = DCS.filter(d => d.uf === 'CE' && d.mun === est.mun); const s = soma(L);
    olho = 'Municipality · Ceará · pilot'; titulo = est.mun; aprox = 'Zoom to the municipality'; vazio = 'No simulated data centre in this municipality.';
    pares = par('Environmental agency', ORGAO.CE) + par('Data centres', s.n) + par('Load', nf(s.mw) + ' MW') + par('Water this month', milC(s.ag) + ' thousand m³') + par('With issues', s.pend) + parPop(popMun(est.mun, 'CE'));
  } else if (est.rh) {
    const r = RHS[est.rh]; L = DCS.filter(d => d.rh === est.rh); const s = soma(L); agua = true;
    olho = 'River basin region · ANA'; titulo = r.nome; aprox = 'Zoom to the region'; vazio = 'No simulated data centre draws water in this region.';
    pares = par('Data centres', s.n) + par('Water this month', milC(s.ag) + ' thousand m³') + (r.teto ? par('Simulated ceiling', milC(r.teto) + ' thousand m³') + par('Headroom', milC(r.teto - s.ag) + ' thousand m³') : '') + par('With issues', s.pend);
    if (r.teto) extra = barra(s.ag, 0, r.teto) + `<p class="nota">${(r.teto - s.ag) / r.teto < 0.1 ? '<span class="t-warn">▲ Little headroom.</span> ' : ''}Headroom = ceiling − measured use − licensed reserve not yet used. Disputes over headroom go to the basin committee.</p>`;
  } else {
    const e = estados.find(x => x.uf === est.uf), k = SUB_DE[est.uf]; L = DCS.filter(d => d.uf === est.uf); const s = soma(L);
    olho = 'State · Subsystem ' + SUBS[k].nome; titulo = e ? e.nome : est.uf; aprox = 'Zoom to the state'; vazio = 'No simulated data centre in this state.';
    pares = par('Environmental agency', ORGAO[est.uf]) + par('Data centres', s.n) + par('Load', nf(s.mw) + ' MW') + par('Water this month', milC(s.ag) + ' thousand m³') + par('With issues', s.pend) + parPop(popUf(est.uf)) + (INV ? par('Registered facilities (real)', invUf(est.uf)) : '');
    extra = geracaoUf(est.uf) + (est.uf === 'CE' ? acudesResumo() + rimasResumo() : '') + notaEstado(est.uf);
  }
  porSituacao(L);
  return `<section class="painel cartao"><h2 class="olho">${olho}</h2><p class="cartao-t">${titulo}</p><dl class="pares">${pares}</dl>${extra}</section>` +
    `<section class="painel lista so">${L.length ? `<ul>${L.map(d => itemDc(d, agua)).join('')}</ul>` : `<p class="vazio">${vazio}</p>`}</section>` +
    `<section class="painel acoes"><button class="bt" data-aprox="1">${aprox}</button><button class="bt" data-volta="1">Back to the list</button></section>`;
}
function cartaoInfo() {
  const a = est.info; if (a.k === 'inv') return cartaoInventario(); if (a.k === 'caso') return cartaoCaso(a.id); if (a.k === 'regmun' && INV) return cartaoRegMun(a.id);
  const x = cartaoInfoExtra(a); let olho, titulo, txt;
  if (x) [olho, titulo, txt] = x;
  else if (a.k === 'usina') { const u = USINAS[a.id]; olho = 'Renewable plant · illustrative position'; titulo = `${TIPO_USINA[u.tipo]} · ${u.local}`;
    txt = 'The plants place renewable supply on the map. VISOR does not check a data centre\'s energy by its distance to a plant: it checks the contracts registered with CCEE and the utility meter.'; }
  else if (a.k === 'cabo') { olho = 'Submarine cable · illustrative route'; titulo = CABOS[a.id][0];
    txt = 'The cables help explain why Fortaleza, Rio de Janeiro and Praia Grande attract data centres: that is where international traffic lands in Brazil.'; }
  else { olho = 'Transmission line · illustrative route'; titulo = LINHAS[a.id][0];
    txt = 'Large lines carry power from where it is generated to where it is used. Each substation\'s headroom enters the decision on a new stage; grid access follows ONS and ANEEL rules.'; }
  return `<section class="painel cartao"><h2 class="olho">${olho}</h2><p class="cartao-t">${titulo}</p><p class="nota">${txt}</p></section>` +
    '<section class="painel acoes"><button class="bt" data-volta="1">Back to the list</button></section>';
}

const origem = o => `<i class="origem">${o}</i>`;
const ind = (rot, val, nota, fora) => `<div class="ind${fora ? ' fora' : ''}"><span>${rot}</span><b>${val}</b>${nota ? `<small>${nota}</small>` : ''}</div>`;
function spark(dc) {                     // captação diária dos últimos 30 dias e limite diário da outorga
  const W = 340, H = 78, D = 84, lim = limOutorga(dc) / 30, base = agua30(dc) / 30, v = [];
  for (let i = 29; i >= 0; i--) v.push(base * (1 + 0.09 * Math.sin((est.t - i) / 2.3 + dc.fase) + 0.05 * (frac(dc.id + (est.t - i)) - 0.5)));
  const max = Math.max(lim, ...v) * 1.18, x = i => 4 + i * (W - D - 4) / 29, y = q => H - 14 - q / max * (H - 26);
  const linha = v.map((q, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(q).toFixed(1)).join('');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily withdrawal over the last 30 days, in cubic metres, and the permit's daily limit"><path d="${linha}L${x(29)} ${H - 14}L${x(0)} ${H - 14}Z" fill="#4fb4ff" fill-opacity=".12"/><path d="${linha}" fill="none" stroke="#4fb4ff" stroke-width="1.6"/><circle cx="${x(29)}" cy="${y(v[29]).toFixed(1)}" r="3" fill="#4fb4ff"/><line x1="4" x2="${W - D}" y1="${y(lim).toFixed(1)}" y2="${y(lim).toFixed(1)}" stroke="#c4d2e4" stroke-dasharray="4 3" stroke-width="1"/><text x="${W - D + 7}" y="${(y(lim) + 3.5).toFixed(1)}">limit ${nf(lim)}</text><text x="${W - D + 7}" y="${(y(v[29]) + (Math.abs(y(v[29]) - y(lim)) < 11 ? (v[29] > lim ? -8 : 14) : 3.5)).toFixed(1)}" style="fill:#e6f1ff">today ${nf(v[29])}</text><text x="4" y="${H - 2}">30 days ago</text><text x="${W - D}" y="${H - 2}" text-anchor="end">today</text></svg>`;
}
function ficha(dc) {
  const s = sit(dc), c = carga(dc), a = agua30(dc), lim = limOutorga(dc), pap = est.papel, pior = s.ativos[0];
  const g = geradores(dc), pop = popMun(dc.mun, dc.uf);
  const ruido = s.tem('ruido') ? 52 : 43 + Math.floor(frac(dc.id + 'r') * 5), recl = relatos(dc).n;
  let h = `<section class="painel ficha"><button class="voltar" data-fecha="1">← Back to the list</button><h2>${dc.nome}</h2><p class="sub">${dc.mun}, ${dc.uf} · ${ORGAO[dc.uf]} · ${nf(c)} MW of measured load</p><p style="margin-top:8px">${stTxt(s.st)}</p><p class="aviso-sim">Simulated data centre: it does not match any real facility.</p>`;
  // situação e escada
  if (pior) {
    const f = pior.f, tp = TIPOS[pior.o.tp];
    h += `<div class="bloco"><h3 class="olho">What is pending</h3><p><b style="color:var(--fg)">${tp.titulo}.</b> ${pior.o.det}</p>`;
    if (f.f === 'alerta') h += `<p>${tp.cinza ? 'Missing or inconsistent data' : 'Out of limits'}: alert opened on ${fDia(pior.o.ini)}. The operator has until ${fDia(f.venc)} to ${tp.cinza ? 'complete the data' : 'correct and explain'} (${f.resta} ${f.resta === 1 ? 'day' : 'days'}). ${tp.cinza ? 'Once the deadline passes, an inspection drawn by lot and a fine for the delay follow.' : 'Once the deadline passes, the authority opens a case, with the right of defence.'}</p>`;
    else {
      h += `<p>Deadline passed on ${fDia(f.desde)}. The competent authority opened a case, with defence rights and a public clock.${f.prox != null ? ' Without correction, the next step comes on ' + fDia(f.prox) + '.' : ''}</p><ol class="escada">` +
        ESCADA.map((e, i) => `<li class="${i + 1 < f.degrau ? 'feito' : i + 1 === f.degrau ? 'agora' : ''}"><b>${i + 1}</b>${e}</li>`).join('') + '</ol>';
    }
    if (s.ativos.length > 1) h += `<p class="t-mudo">There ${s.ativos.length === 2 ? 'is' : 'are'} ${s.ativos.length - 1} ${s.ativos.length === 2 ? 'more open issue' : 'more open issues'}: ${s.ativos.slice(1).map(x => TIPOS[x.o.tp].titulo.toLowerCase()).join('; ')}.</p>`;
    h += '</div>';
  } else h += `<div class="bloco"><h3 class="olho">Status</h3><p>${pap === 'pub' ? 'Nothing pending. The four lines below are within the licence limits.' : 'Series on track: the three balances close and no indicator is out of limits.'}</p></div>`;
  const cab = (titulo, linha, tipo) => `<h3 class="olho">${titulo} <span class="origem" title="${tipo === 'teto' ? 'A limit that must not be exceeded' : 'A minimum that must be met'}">${tipo === 'teto' ? 'ceiling' : 'floor'}</span><em>${stTxt(linhaSt(dc, linha))}</em></h3>`;
  // energia e rede
  if (pap !== 'rec') {
    h += `<div class="bloco">${cab('Power and grid', 'energia', 'teto')}` +
      ind('Load now' + origem('measured'), `${nf(c)} of ${nf(capac(dc))} MW`, `${nf(c / capac(dc) * 100)}% of the capacity contracted on the grid`) +
      (pap === 'pub' ? '' : ind('Monthly PUE' + origem('measured'), nf(dc.pue, 2), 'total energy over IT energy, from the sub-meters')) +
      ind('Contracted renewable energy' + origem('declared'), `${dc.ren}%`, 'from the contracts registered with CCEE') +
      ind('Generators, 30 days' + origem('measured'), `${g.uso} h`, `grid outages plus declared tests: ${g.faltas + g.testes} h`, !g.fecha) + '</div>';
  }
  // água, ar e ruído
  if (pap !== 'rec') {
    h += `<div class="bloco">${cab('Water, air and noise', 'agua', 'teto')}` +
      (s.tem('semagua') ? ind('Water drawn, 30 days' + origem('measured'), 'no data', 'telemetry not reporting; the series stays grey until data arrive', true)
        : ind('Water drawn, 30 days' + origem('measured'), `${mil(a)} of ${mil(lim)} thousand m³`, `${nf(a / lim * 100)}% of the permit limit · source: ${dc.fonte}`, a > lim)) +
      (dc.redata && !s.tem('semagua') ? ind('Monthly WUE' + origem('measured'), `${nf(wue(dc), 3)} L/kWh`, 'REDATA limit: 0.05 L/kWh', wue(dc) > 0.05) : '') +
      ind('Night noise at the site boundary' + origem('observed'), `${ruido} dB(A)`, 'limit set in the licence: 50 dB(A) · state network sensor', ruido > 50) +
      (pap === 'pub' || s.tem('semagua') ? '' : '<p class="t-mudo" style="font-size:11.5px;margin-top:8px">Water drawn per day, in m³, over the last 30 days</p>' + spark(dc)) + '</div>';
  }
  // vizinhança
  if (pap === 'amb' || pap === 'pub') {
    h += `<div class="bloco">${cab('Neighbours', 'viz', 'piso')}` +
      ind('Residents\' reports, 30 days' + origem('observed'), String(recl), s.tem('recl') ? 'unanswered for more than ten days' : (recl ? 'all answered on time' : 'no reports in the period'), s.tem('recl')) +
      (pop ? ind('Population of the municipality' + real(), nf(pop), `${dc.mun}, ${dc.uf} · IBGE, 2022 Census`) : '') +
      (pap === 'pub' ? '<p style="margin-top:6px">Listening to residents does not replace prior consultation where it is due.</p>' : '') + '</div>';
  }
  // custo público
  if (pap === 'amb' || pap === 'rec' || pap === 'pub') {
    h += `<div class="bloco">${cab('Public cost', 'custo', 'piso')}` +
      (dc.redata ? (pap === 'pub' ? ind('REDATA incentive', 'enabled', 'the amount per company is published only within the limits of tax secrecy') : ind('Taxes suspended this year' + origem('declared'), `R$ ${incentivo(dc)} m`, 'enabled under REDATA; simulated amount')) +
        ind('Supply to the domestic market', s.tem('entrega') ? 'overdue' : 'on track', 'if supply fails, the benefit is suspended; without correction in 180 days, the enablement is cancelled (Law 15,504/2026, art. 11-H)', s.tem('entrega')) +
        (pap === 'rec' ? ind('Monthly WUE' + origem('measured'), `${nf(wue(dc), 3)} L/kWh`, 'limit of 0.05 L/kWh (art. 11-B, § 1, IV); if the commitment fails, the taxes return with interest and a fine (art. 11-D)', wue(dc) > 0.05) : '')
        : ind('REDATA incentive', 'not enabled', 'no suspended tax to check')) + '</div>';
  }
  // medir: por dentro, por fora e de cima; depois conferir as três contas
  h += blocoInventario(dc, pap);
  if (pap === 'amb' || pap === 'ons') h += blocoQuadrante(dc);
  if (pap !== 'rec') h += blocoSatelite(dc);
  if (pap === 'amb' || pap === 'ons') h += contasComNumeros(dc);
  // direito de crescer
  const ped = PEDIDOS.filter(p => p.dc === dc.id).map(p => pedidoEm(p, est.t)).filter(Boolean);
  if (ped.length && pap !== 'pub') h += '<div class="bloco"><h3 class="olho">Request for a new stage</h3>' + ped.map(e => `<p><b style="color:var(--fg)">+${e.p.mw} MW</b> <span class="selo">${e.res}</span><br>${e.motivo}${e.operando ? ' In operation since ' + fDia(e.p.opera) + '.' : ''}</p>`).join('') +
    `<p class="t-mudo">River basin region: ${RHS[dc.rh].nome} · subsystem ${SUBS[dc.sub].nome}.</p></div>`;
  h += `<div class="bloco"><p class="t-mudo">${pap === 'pub' ? 'You see the totals. Full series stay with regulators and the auditor; customer data, only with the auditor.' : 'Totals are public; full series stay with regulators and the auditor; customer data, only with the auditor drawn by lot.'}</p></div></section>`;
  return h;
}
function pintaDir() {
  const alvo = $('#dir'), rol = alvo.scrollTop; let chave, h;
  if (est.sel) { chave = 'dc:' + est.sel; h = ficha(DC[est.sel]); }
  else if (est.info) { chave = 'info:' + est.info.k + est.info.id; h = cartaoInfo(); }
  else if (est.mun || est.rh || est.uf) { chave = 'lugar:' + (est.mun || est.rh || est.uf); h = cartaoLugar(); }
  else {
    const p = PAPEIS[est.papel]; chave = 'lista:' + est.papel;
    h = `<section class="painel intro"><h2 class="olho">${p[0]}</h2><p>${p[1]}</p></section>` + faixaInventario();
    if (est.papel === 'ons') h += painelOns();
    else { const L = filtrados(), f = est.filtro[est.papel];
      h += `<section class="painel lista"><div class="chips">${p[2].map(c => `<button class="chip" data-filtro="${c[0]}" aria-pressed="${f === c[0]}">${c[1]}</button>`).join('')}</div>` +
        (L.length ? `<ul>${L.map(d => itemDc(d)).join('')}</ul>` : '<p class="vazio">No simulated data centre matches this filter.</p>') + '</section>'; }
  }
  alvo.innerHTML = h; alvo.scrollTop = alvo.dataset.de === chave ? rol : 0; alvo.dataset.de = chave;
}
function pintaTopo() {
  $('#relogio').textContent = fData(est.t);
  const k = pais();
  $('#k-carga').textContent = nf(k.mw / 1000, 2); $('#k-agua').textContent = nf(k.ag / 1000); $('#k-ren').textContent = nf(k.ren);
  $('#k-proc').textContent = k.proc; $('#k-alerta').textContent = k.al;
  $('#k-rel').textContent = k.rel; $('#k-rel-sem').textContent = k.relSem ? k.relSem + ' unanswered for 10+ days' : 'in 30 days, all answered';
  $('#k-rel-sem').className = k.relSem ? 'c-alerta' : '';
}

