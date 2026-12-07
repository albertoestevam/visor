/* ================= inventário nacional: data centers registrados no país =================
   Dado real (registro aberto, lido em 04/12/2026), publicado só como contagem por município: a política do registro não permite redistribuir a base. */
let INV = null;
function montaInventario(j) {
  INV = j;
  INV.muns = j.municipios.map((r, i) => ({ i, nome: r[0], uf: r[1], n: r[2], lat: r[3], lon: r[4], redes: r[5], ix: r[6], car: r[7], pop: r[8], aprox: !!r[9], ano: r[10], sx: -999, sy: -999, rx: 0, ry: 0, vis: false }));
  INV.redesTot = INV.muns.reduce((s, m) => s + m.redes, 0);
  const c = $('#cam-registro'); if (c) c.disabled = false;
}
const invUf = uf => INV && INV.ufs[uf] ? INV.ufs[uf][0] : 0;
const raioInv = m => (2.4 + 2.2 * Math.sqrt(m.n)) * clamp(Math.pow(40 / cam.dist, 0.22), 0.85, 1.7);
function projetaInv(m) {                     // anel deitado no chão: raio na tela pela raiz da contagem
  m.vis = proj(m.lon, m.lat, 0) && qx > -30 && qx < W + 30 && qy > -30 && qy < H + 30;
  m.sx = qx; m.sy = qy; m.rx = raioInv(m); m.ry = Math.max(1.4, m.rx * SI * cam.dist / Math.max(qd, PERTO));
  return m.vis;
}
function desenhaInventario(c) {
  const fo = foco && foco.k === 'regmun' ? foco.id : est.info && est.info.k === 'regmun' ? est.info.id : -1, perto = cam.dist < 26;
  c.save();
  for (const m of INV.muns) {
    if (!projetaInv(m)) continue;
    const f = m.i === fo;
    c.beginPath(); c.ellipse(m.sx, m.sy, m.rx, m.ry, 0, 0, 6.2832);
    c.fillStyle = f ? 'rgba(232,241,255,.34)' : 'rgba(232,241,255,.10)'; c.fill();
    c.lineWidth = f ? 2 : 1.15; c.strokeStyle = f ? '#ffffff' : 'rgba(232,241,255,.78)'; c.stroke();
    if (perto && m.n >= 3 && m.rx >= 9) { c.font = '600 10px "JetBrains Mono", ui-monospace, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f2f7ff'; c.fillText(String(m.n), m.sx, m.sy + 0.5); }
  }
  c.restore();
}
function alvoInventario(x, y) {              // o anel mais próximo do centro sob o ponteiro
  let m = null, dm = 1.0001;
  for (const q of INV.muns) {
    if (!projetaInv(q)) continue;
    const dx = (x - q.sx) / Math.max(q.rx, 6), dy = (y - q.sy) / Math.max(q.ry, 5), d = dx * dx + dy * dy;
    if (d < dm) { dm = d; m = q; }
  }
  return m ? { k: 'regmun', id: m.i } : null;
}
function dicaInventario(i) {
  const m = INV.muns[i];
  return `<b>${m.nome}, ${m.uf}</b><br>${m.n} ${m.n === 1 ? 'facility' : 'facilities'} in the open registry · ${nf(m.redes)} network presences<br><span class="t-mudo">real data, read ${diaReal(INV.lido_em)} · counts only</span>`;
}
function faixaInventario() {                 // resumo no topo da coluna da direita, em todas as abas
  if (!INV) return '';
  const top = Object.entries(INV.ufs).sort((a, b) => b[1][0] - a[1][0]).slice(0, 5), max = top[0][1][0];
  return `<section class="painel faixa-inv"><div class="fi-cab"><h2 class="olho">Brazil today ${real()}</h2><button class="lk" data-inv="1">National inventory →</button></div>` +
    `<p class="fi-num"><b>${nf(INV.total)}</b> data-centre facilities in the open registry, in <b>${INV.municipios_n}</b> municipalities</p>` +
    `<ol class="mini" aria-label="States with the most registered facilities">${top.map(([uf, v]) => `<li><span>${uf}</span><i style="width:${(v[0] / max * 100).toFixed(1)}%"></i><b>${v[0]}</b></li>`).join('')}</ol></section>`;
}
function cartaoInventario() {
  if (!INV) return '<section class="painel cartao"><p class="vazio">Loading the national inventory…</p></section><section class="painel acoes"><button class="bt" data-volta="1">Back to the list</button></section>';
  const ufs = Object.entries(INV.ufs).sort((a, b) => b[1][0] - a[1][0] || a[0].localeCompare(b[0])), max = ufs[0][1][0], sp = invUf('SP');
  let h = `<section class="painel cartao"><h2 class="olho">National inventory ${real()}</h2><p class="cartao-t">Data centres in Brazil</p>` +
    `<p class="nota">The open registry lists <b>${nf(INV.total)}</b> facilities in <b>${INV.municipios_n}</b> municipalities and <b>${INV.ufs_n}</b> of the 27 federative units. São Paulo state holds ${sp} of them (${nf(sp / INV.total * 100)}%). The registry shows where interconnection sites are, not their power.</p>` +
    '<dl class="pares">' + par('Facilities in the open registry', nf(INV.total)) + par('Hosting an internet exchange', nf(INV.com_ix)) + par('Network presences', nf(INV.redesTot)) + par('Records updated in 2026', nf(INV.atualizados_2026)) + '</dl>' +
    '<h3 class="olho sub">By federative unit</h3><ol class="barras">' +
    ufs.map(([uf, v]) => `<li><button data-uf="${uf}" aria-label="${uf} ${v[0]} facilities"><span>${uf}</span> <i style="width:${(v[0] / max * 100).toFixed(1)}%"></i> <b>${v[0]}</b></button></li>`).join('') + '</ol>' +
    '<h3 class="olho sub">Municipalities with the most facilities</h3><ol class="top-mun">' +
    INV.muns.slice(0, 10).map(m => `<li><button data-regmun="${m.i}"><span>${m.nome}, ${m.uf}</span><b>${m.n}</b><small>${nf(m.pop)} inhabitants · ${nf(m.redes)} network presences</small></button></li>`).join('') + '</ol>' +
    '<h3 class="olho sub">Other counts</h3>' +
    ind('NIC.br and Cetic.br mapping' + origem('Nov 2025'), '465 + 89', 'potentially private data centres, plus public bodies with their own network; five sources consulted in May–June 2025') +
    ind('Anatel White Paper' + origem('2025'), '196', 'data centres in Brazil; Anatel plans a national data-centre dashboard') +
    '<p class="nota" style="margin-top:6px">According to NIC.br, no universal public registry identifies data centres in Brazil, so each count depends on its sources.</p>' +
    '<h3 class="olho sub">Requested and measured</h3>' +
    '<p class="nota">A connection request is not a data centre in operation. VISOR shows requests with their source and never adds them to what is measured.</p>' +
    '<ol class="funil">' +
    `<li><span class="f-et">Requested ${real()}</span>` +
    ind('Projects in the federal connection process' + origem('EPE'), '26.2 GW', 'November 2025, up from 19.8 GW in September 2025') +
    ind('Data-centre access requests to the bulk grid' + origem('ONS'), '38 · 7,040 MW', 'formalised in February 2026; 20 of them in São Paulo, with 3,914 MW') +
    ind('First competitive allocation' + origem('ONS'), '228 MW', 'October 2026, São Paulo: 3 data-centre projects won; 7 projects with 451 MW of qualified demand competed') + '</li>' +
    `<li><span class="f-et">Measured · VISOR ${origem('simulated in the pilot')}</span><p class="nota">Each stage\'s load and water at the meter, published monthly. A request becomes a number on this page only once it is built and measured.</p></li>` +
    '</ol>' +
    `<h3 class="olho sub">Under public scrutiny ${real()}</h3><ul class="casos-l">` +
    CASOS.map(k => `<li><button data-caso="${k.i}"><span>${k.lista[0]}</span><small>${k.lista[1]}</small></button></li>`).join('') +
    '<li><button data-uf="PE"><span>Pernambuco</span><small>First data-centre licence; cancellation requested six months later</small></button></li></ul>' +
    `<h3 class="olho sub">From pilot to scale ${proposta()}</h3>` + cronograma() +
    '</section>';
  return h + '<section class="painel acoes"><button class="bt" data-mostra-inv="1">Show on the map</button><button class="bt" data-prov="fontes">Data provenance</button><button class="bt" data-volta="1">Back to the list</button></section>';
}
function cartaoRegMun(i) {
  const m = INV.muns[i], L = DCS.filter(d => d.mun === m.nome && d.uf === m.uf);
  let h = `<section class="painel cartao"><h2 class="olho">Registered facilities ${real()}</h2><p class="cartao-t">${m.nome}, ${m.uf}</p><dl class="pares">` +
    par('Facilities in the open registry', m.n) + par('Network presences', nf(m.redes)) + par('Hosting an internet exchange', m.ix) + par('First listed', m.ano) +
    par('Population (2022 Census)', nf(m.pop)) + par('Facilities per 100,000 people', nf(m.n / m.pop * 1e5, 1)) + '</dl>' +
    `<p class="nota">Names and addresses are left out: the registry allows research use, not bulk redistribution. ${m.aprox ? 'No coordinates were declared here, so the ring sits on the town centre.' : 'The ring sits at the mean of the declared coordinates.'}</p>` +
    CASOS.filter(k => k.mun === m.nome && k.uf === m.uf).map(k => `<p class="nota">A case under public scrutiny is mapped in this municipality. <button class="lk" data-caso="${k.i}">See the case</button></p>`).join('') + '</section>';
  if (L.length) h += `<section class="painel lista so"><h3 class="olho" style="padding:0 2px 6px">Simulated sites in this municipality</h3><ul>${L.map(d => itemDc(d)).join('')}</ul></section>`;
  return h + '<section class="painel acoes"><button class="bt" data-inv="1">National inventory</button><button class="bt" data-volta="1">Back to the list</button></section>';
}


/* ================= casos sob escrutínio público e cronograma do piloto à escala =================
   Casos: fatos públicos sobre projetos anunciados (inquérito, licença), sem nome de empresa nem de projeto; posição aproximada.
   Cronograma: o que a proposta pede, marcado como proposta, e não como dado. */
const CASOS = [{
  i: 0, uf: 'PA', mun: 'Belém', lon: -48.488, lat: -1.412, sx: -999, sy: -999, vis: false,
  nome: 'Announced AI data centre, Belém (PA)', resumo: 'civil inquiry by the state prosecutor',
  lista: ['Belém, PA', 'Announced AI data centre; civil inquiry by the state prosecutor'],
  pares: [['Announced capacity', '7.5 → 100 MW'], ['Planned completion', 'Q2 2027'], ['Public inquiry', 'civil inquiry'], ['Position on the map', 'approximate']],
  fatos: ['The Pará State Prosecutor\'s Office opened a civil inquiry into the project\'s legality and socio-environmental impacts, asking state and municipal agencies and the company for licensing information (reported on 17 Aug 2026).',
    'The inquiry looks at riverside and fishing communities across the bay, about 4.5 km away. The diamond marks the port area it names.',
    'In a 2026 TV report, the prosecutor said the city and state environment secretariats reported no licensing request.']
}];
function projetaCaso(k) { k.vis = proj(k.lon, k.lat, 0) && qx > -20 && qx < W + 20 && qy > -20 && qy < H + 20; k.sx = qx; k.sy = qy; return k.vis; }
function desenhaCasos(c) {                  // losango fixo, sem pulso: o painel registra o caso, não o julga
  const fo = foco && foco.k === 'caso' ? foco.id : est.info && est.info.k === 'caso' ? est.info.id : -1;
  c.save();
  for (const k of CASOS) {
    if (!projetaCaso(k)) continue;
    const f = k.i === fo, r = f ? 7.5 : 5.5, x = k.sx, y = k.sy - 1;
    if (f) { c.beginPath(); c.arc(x, y, r + 5, 0, 6.2832); c.fillStyle = 'rgba(183,124,242,.22)'; c.fill(); }
    c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath();
    c.fillStyle = '#b77cf2'; c.fill(); c.lineWidth = f ? 2 : 1.4; c.strokeStyle = '#ffffff'; c.stroke();
  }
  c.restore();
}
function alvoCaso(x, y) { for (const k of CASOS) if (k.vis && Math.hypot(x - k.sx, y - (k.sy - 1)) <= 9) return { k: 'caso', id: k.i }; return null; }
const dicaCaso = i => { const k = CASOS[i]; return `<b>Case under public scrutiny</b> · real data<br>${k.nome}<br><span class="t-mudo">${k.resumo} · click for facts and sources</span>`; };
function cartaoCaso(i) {
  const k = CASOS[i];
  return `<section class="painel cartao"><h2 class="olho">Case under public scrutiny ${real()}</h2><p class="cartao-t">${k.nome}</p>` +
    `<dl class="pares">${k.pares.map(([a, b]) => par(a, b)).join('')}</dl><ul class="fatos">${k.fatos.map(f => `<li>${f}</li>`).join('')}</ul>` +
    '<p class="nota">VISOR does not judge the project. Under the protocol, any public support for this stage would come with the stage clause: water by source and in the peak month, energy by source, neighbours and the public account, measured and published monthly. Company and project names are left out.</p></section>' +
    '<section class="painel acoes"><button class="bt" data-prov="fontes">Data provenance</button><button class="bt" data-inv="1">National inventory</button><button class="bt" data-volta="1">Back to the list</button></section>';
}
const CRONO = [
  ['Dec 2026 – Apr 2027', 'Ceará', 'Draft decree and public consultation; agreements with FUNCEME and the State Comptroller'],
  ['Apr 2027', 'Ceará', 'Decree signed'],
  ['+100 days', 'Ceará', 'First monthly page, baselines and a retroactive test on public image archives'],
  ['2027', 'Ceará', 'Consultative year, with a shadow test at one campus: self-reported figures against independent measurement'],
  ['2028', 'Ceará · Pernambuco', 'Binding for new and pending licences in Ceará; Pernambuco joins as the second state'],
  ['2029 – 2030', 'Other states', 'The kit is copied, with a shared auditor registry; the ten states with the most registered facilities hold 83% of them'],
  ['2031 →', 'Federal', 'Federal criteria, if the tests pass']
];
function cronograma() {
  return '<ol class="crono">' + CRONO.map(([q, o, t]) => `<li><b>${q}</b><span><em>${o}</em>${t}.</span></li>`).join('') + '</ol>' +
    '<p class="nota">Cost to the state: about R$&nbsp;3.3 million in the first year and R$&nbsp;2.6 million a year after, with 10% contingency; about R$&nbsp;1.6 million a year for each state that joins. Meters and auditors are paid by licence holders. Team estimate at 2026 prices.</p>';
}
function notaEstado(uf) {                    // o que o cronograma e os casos públicos dizem de cada estado
  if (uf === 'CE') return `<p class="nota"><b>Pilot state</b> ${proposta()} Decree by April 2027; consultative in 2027, with a shadow test at one campus; binding from 2028.</p>`;
  if (uf === 'PE') return `<h3 class="olho sub">Why Pernambuco next ${real()}</h3><ul class="fatos">` +
    '<li>The environmental agency\'s first data-centre licence, an installation licence for a project in Paranatama, came out in May 2026. After the agency said it would suspend it pending further studies, the developer asked to cancel it on 10 Nov 2026.</li>' +
    '<li>The state prosecutor\'s office held a public hearing on data centres in Garanhuns on 11 Nov 2026.</li>' +
    '<li>On 14 Oct 2026 the state launched a 90-day study of its digital infrastructure, run by a consultancy and paid for by three private companies.</li>' +
    '<li>29 of the 99 reservoirs monitored by the state water agency were in collapse, below 10% of capacity, on 6 Nov 2026.</li></ul>' +
    `<p class="nota">In the proposal, Pernambuco is the second state, from 2028 ${proposta()}. Sources in Data provenance.</p>`;
  return CASOS.filter(k => k.uf === uf).map(k => `<p class="nota">${k.lista[0]}: ${k.lista[1].toLowerCase()} ${real()} <button class="lk" data-caso="${k.i}">See the case</button></p>`).join('');
}
