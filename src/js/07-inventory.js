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
  return `<b>${m.nome}, ${m.uf}</b><br>${m.n} ${m.n === 1 ? 'facility' : 'facilities'} in the open registry · ${nf(m.redes)} network presences<br><span class="t-mudo">real data, read 4 Dec 2026 · counts only</span>`;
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
    '<h3 class="olho sub">Demand on the grid</h3>' +
    ind('Projects in the federal connection process' + origem('EPE'), '26.2 GW', 'November 2025, up from 19.8 GW in September 2025') +
    ind('Data-centre access requests to the bulk grid' + origem('ONS'), '38 · 7,040 MW', 'formalised in February 2026; 20 of them in São Paulo, with 3,914 MW') +
    ind('First competitive allocation' + origem('ONS'), '228 MW', 'October 2026, São Paulo: 3 data-centre projects won; 7 projects with 451 MW of qualified demand competed') +
    '</section>';
  return h + '<section class="painel acoes"><button class="bt" data-mostra-inv="1">Show on the map</button><button class="bt" data-prov="fontes">Data provenance</button><button class="bt" data-volta="1">Back to the list</button></section>';
}
function cartaoRegMun(i) {
  const m = INV.muns[i], L = DCS.filter(d => d.mun === m.nome && d.uf === m.uf);
  let h = `<section class="painel cartao"><h2 class="olho">Registered facilities ${real()}</h2><p class="cartao-t">${m.nome}, ${m.uf}</p><dl class="pares">` +
    par('Facilities in the open registry', m.n) + par('Network presences', nf(m.redes)) + par('Hosting an internet exchange', m.ix) + par('First listed', m.ano) +
    par('Population (2022 Census)', nf(m.pop)) + par('Facilities per 100,000 people', nf(m.n / m.pop * 1e5, 1)) + '</dl>' +
    `<p class="nota">Names and addresses are left out: the registry allows research use, not bulk redistribution. ${m.aprox ? 'No coordinates were declared here, so the ring sits on the town centre.' : 'The ring sits at the mean of the declared coordinates.'}</p></section>`;
  if (L.length) h += `<section class="painel lista so"><h3 class="olho" style="padding:0 2px 6px">Simulated sites in this municipality</h3><ul>${L.map(d => itemDc(d)).join('')}</ul></section>`;
  return h + '<section class="painel acoes"><button class="bt" data-inv="1">National inventory</button><button class="bt" data-volta="1">Back to the list</button></section>';
}

