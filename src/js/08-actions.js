/* ================= dicas ao passar o mouse ================= */
const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
function textoDica(a) {
  const k = a.k, id = a.id; if (k === 'regmun' && INV) return dicaInventario(id); if (k === 'caso') return dicaCaso(id);
  const extra = dicaExtra(a); if (extra) return extra;
  if (k === 'uf') {
    const e = estados.find(x => x.uf === id), L = DCS.filter(d => d.uf === id);
    let h = `<b>${e.nome}</b><br>Subsystem ${SUBS[SUB_DE[id]].nome} · environmental agency: ${ORGAO[id]}<br>${L.length ? plural(L.length, 'simulated data centre', 'simulated data centres') + ' · ' + nf(L.reduce((s, d) => s + carga(d), 0)) + ' MW' : 'No simulated data centre'}`;
    const z = est.cam.estresse && a.g ? ESTRESSE.find(q => Math.hypot(a.g[0] - q[1], a.g[1] - q[2]) <= q[3]) : null;
    return z ? h + `<br><span class="t-warn">Contested water (illustrative): ${z[0]}</span>` : h;
  }
  if (k === 'mun') { const L = DCS.filter(d => d.mun === id && d.uf === 'CE'); return `<b>${id}</b>, CE<br>${L.length ? L.map(d => d.nome).join(', ') : 'No simulated data centre'}`; }
  if (k === 'rh') { const n = DCS.filter(d => d.rh === id).length; return `<b>River basin region ${RHS[id].nome}</b><br>` + (n ? `${plural(n, 'simulated data centre', 'simulated data centres')} · ${mil(usoRh(id))} thousand m³ drawn in 30 days` : 'No simulated data centre'); }
  if (k === 'dc') { const d = DC[id], s = sit(d), p = s.ativos[0]; return `<b>${d.nome}</b> · ${nf(carga(d))} MW<br>${d.mun}, ${d.uf} · ${ORGAO[d.uf]}<br>${stTxt(s.st)}${p ? '<br>' + TIPOS[p.o.tp].titulo : ''}${est.cam.calor ? `<br>Heat around the site: +${nf(calor(d), 1)} °C (satellite; screening, not proof)` : ''}`; }
  if (k === 'usina') { const u = USINAS[id]; return `<b>${TIPO_USINA[u.tipo]}</b> · illustrative position<br>${u.local}`; }
  if (k === 'cabo') return `<b>Submarine cable</b> · illustrative route<br>${CABOS[id][0]}`;
  return `<b>Large transmission line</b> · illustrative route<br>${LINHAS[id][0]}`;
}
let dicaDe = '';
function mostraDica(a) {
  const z = a.k === 'uf' && est.cam.estresse && a.g ? ESTRESSE.findIndex(q => Math.hypot(a.g[0] - q[1], a.g[1] - q[2]) <= q[3]) : -1, ch = a.k + ':' + a.id + ':' + z;
  if (ch !== dicaDe) { dica.innerHTML = textoDica(a); dicaDe = ch; }
  dica.hidden = false;
  const w = dica.offsetWidth, h = dica.offsetHeight, r = palco.getBoundingClientRect(), x = ponteiro.cx, y = ponteiro.cy;       // a dica fica dentro do vão do mapa, sem cobrir os painéis
  const dx = x + 14 + w > r.right - 6 && x - 14 - w >= r.left + 6 ? x - 14 - w : clamp(x + 14, r.left + 6, Math.max(r.left + 6, r.right - w - 6));
  dica.style.transform = `translate(${dx.toFixed(0)}px,${(y + h + 24 > Math.min(r.bottom, window.innerHeight) ? y - h - 12 : y + 18).toFixed(0)}px)`;
}
function atualizaFoco() {
  const a = ponteiro.dentro && !arrasto ? alvoEm(ponteiro.x, ponteiro.y) : null, novo = a ? a.k + ':' + a.id : '', velho = foco ? foco.k + ':' + foco.id : '';
  if (novo !== velho) { foco = a; cvCena.classList.toggle('alvo', !!a); sujoCena = sujoRot = true; if (/^(uf|mun|rh):/.test(novo) || /^(uf|mun|rh):/.test(velho)) sujoChao = true; }
  if (a) mostraDica(a); else dica.hidden = true;
}

/* ================= ações ================= */
function tudo() { memo = {}; pintaTopo(); pintaDir(); pintaRotulos(); dicaDe = ''; sujaTudo(); }
const faixaEstreita = matchMedia('(max-width: 900px)');
const rola = (el, bloco) => el.scrollIntoView({ behavior: poucoMovimento.matches ? 'auto' : 'smooth', block: bloco });
function mostraPainel() { if (faixaEstreita.matches) rola($('#dir'), 'start'); }
function limpaLugar() { est.uf = est.mun = est.rh = est.info = null; }
function seleciona(id, daLista) {
  est.sel = est.sel === id && !daLista ? null : id; tudo();
  if (est.sel) { if (daLista && !faixaEstreita.matches) mostraDc(DC[id]); mostraPainel(); }
}
function clique(a) {                     // clique no mapa
  if (!a) { if (!est.sel && (est.info || est.uf || est.mun || est.rh)) { limpaLugar(); tudo(); } return; }
  if (a.k === 'dc') { seleciona(a.id); return; }
  if (a.k === 'sensor') { const d = a.id.split(':')[0]; est.sel = null; seleciona(d); return; }
  const igual = a.k === 'uf' ? est.uf === a.id && !est.sel : a.k === 'mun' ? est.mun === a.id && !est.sel : a.k === 'rh' ? est.rh === a.id && !est.sel : false;
  limpaLugar(); est.sel = null;
  if (!igual) { if (a.k === 'uf') est.uf = a.id; else if (a.k === 'mun') est.mun = a.id; else if (a.k === 'rh') est.rh = a.id; else est.info = { k: a.k, id: a.id }; }
  tudo(); if (!igual) mostraPainel();
}
function aproximaLugar() {
  const f = est.mun ? municipios.find(m => m.nome === est.mun) : est.rh ? regioes.find(r => r.sg === est.rh) : estados.find(e => e.uf === est.uf); if (!f) return;
  enquadra(f.bb, est.mun ? 0.3 : 1.2); if (faixaEstreita.matches) rola(palco, 'center');
}

/* ponteiro na cena: arrastar gira e inclina; Shift ou botão direito move; roda e pinça aproximam */
const pont = new Map(); let tClique = 0, xClique = 0, yClique = 0;
const local = ev => { const r = cvCena.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
cvCena.addEventListener('pointerdown', ev => {
  if (ev.pointerType === 'mouse' && ev.button > 2) return;
  if (ev.button === 1) ev.preventDefault();          // botão do meio move o mapa em vez de ligar a rolagem automática
  const [x, y] = local(ev); pont.set(ev.pointerId, { x, y }); try { cvCena.setPointerCapture(ev.pointerId); } catch (e) { /* o ponteiro já foi solto */ }
  voo = null; inercia = 0; ultimoToque = performance.now(); dica.hidden = true; ponteiro.dentro = false; preparaCam();
  if (pont.size === 1) arrasto = { modo: ev.button === 2 || ev.button === 1 || ev.shiftKey ? 'mover' : 'girar', x0: x, y0: y, moveu: false, v: 0, t: performance.now(), g: noChao(x, y) };
  else if (pont.size === 2) { const v = [...pont.values()]; arrasto = { modo: 'pinca', d0: Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) || 1, dist0: cam.dist, moveu: true }; }
  cvCena.classList.add('arrastando');
});
cvCena.addEventListener('pointermove', ev => {
  const [x, y] = local(ev), p = pont.get(ev.pointerId);
  if (!p) { if (ev.pointerType !== 'touch') { ponteiro.x = x; ponteiro.y = y; ponteiro.cx = ev.clientX; ponteiro.cy = ev.clientY; ponteiro.dentro = true; ponteiro.sujo = true; acorda(); } return; }
  const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; if (!arrasto) return;
  if (arrasto.modo === 'pinca') { const v = [...pont.values()]; if (v.length < 2) return; cam.dist = clamp(arrasto.dist0 * arrasto.d0 / (Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) || 1), D_MIN, D_MAX); }
  else {
    if (!arrasto.moveu) { if (Math.hypot(x - arrasto.x0, y - arrasto.y0) < 5) return; arrasto.moveu = true; }
    if (arrasto.modo === 'girar') {
      const agora = performance.now(), dg = dx * 0.0061; cam.giro += dg; cam.incl = clamp(cam.incl + dy * 0.0044, INCL_MIN, INCL_MAX);
      arrasto.v = 0.6 * arrasto.v + 0.4 * dg / Math.max(0.006, (agora - arrasto.t) / 1000); arrasto.t = agora;
    } else if (arrasto.g) { preparaCam(); const h = noChao(x, y); if (h) { cam.lon += arrasto.g[0] - h[0]; cam.lat += arrasto.g[1] - h[1]; limitaAlvo(); } }
  }
  ultimoToque = performance.now(); soltaCamera(); sujaTudo();
});
function solta(ev) {
  if (!pont.has(ev.pointerId)) return; pont.delete(ev.pointerId); const a = arrasto;
  if (pont.size === 0) {
    arrasto = null; cvCena.classList.remove('arrastando');
    if (a && !a.moveu && ev.type === 'pointerup') {           // clique; o segundo toque de um duplo clique só aproxima
      const agora = performance.now(), [x, y] = local(ev), duplo = agora - tClique < 330 && Math.hypot(x - xClique, y - yClique) < 6;
      if (!duplo) { preparaCam(); projetaDcs(); clique(alvoEm(x, y)); } tClique = agora; xClique = x; yClique = y;
    }
    else if (a && a.modo === 'girar' && ev.type === 'pointerup' && performance.now() - a.t < 90 && !poucoMovimento.matches) inercia = clamp(a.v, -3.5, 3.5);
    if (ev.pointerType === 'mouse' && ev.type === 'pointerup') { const [x, y] = local(ev); ponteiro.x = x; ponteiro.y = y; ponteiro.cx = ev.clientX; ponteiro.cy = ev.clientY; ponteiro.dentro = true; ponteiro.sujo = true; }
  } else if (pont.size === 1) arrasto = { modo: 'girar', x0: 0, y0: 0, moveu: true, v: 0, t: 0, g: null };
  ultimoToque = performance.now(); acorda();
}
cvCena.addEventListener('pointerup', solta);
cvCena.addEventListener('pointercancel', solta);
cvCena.addEventListener('pointerleave', ev => { if (!pont.has(ev.pointerId)) { ponteiro.dentro = false; ponteiro.sujo = true; acorda(); } });
cvCena.addEventListener('contextmenu', ev => ev.preventDefault());
cvCena.addEventListener('dblclick', ev => {
  const [x, y] = local(ev); preparaCam(); const g = noChao(x, y); if (!g) return;
  soltaCamera(); voa({ lon: clamp(cam.lon + (g[0] - cam.lon) * 0.6, -84, -24), lat: clamp(cam.lat + (g[1] - cam.lat) * 0.6, -42, 14), dist: cam.dist * 0.55 }, 420);
});
function roda(ev) {                      // no celular, com a página empilhada, a roda rola a página (Ctrl + roda aproxima)
  if (faixaEstreita.matches && !ev.ctrlKey && !ev.metaKey) return;
  ev.preventDefault(); const [x, y] = local(ev); preparaCam(); ultimoToque = performance.now();
  zoomEm(x, y, Math.exp(clamp(ev.deltaY * (ev.deltaMode === 1 ? 0.05 : ev.ctrlKey ? 0.01 : 0.0016), -0.45, 0.45)));
}
cvCena.addEventListener('wheel', roda, { passive: false });
rotulos.addEventListener('wheel', roda, { passive: false });
cvCena.addEventListener('focus', () => palco.classList.toggle('foco', cvCena.matches(':focus-visible')));       // moldura de foco no vão do mapa, não na janela inteira
cvCena.addEventListener('blur', () => palco.classList.remove('foco'));
cvCena.addEventListener('keydown', ev => {
  const k = ev.key; let feito = true;
  if (k === 'ArrowLeft') { if (ev.shiftKey) desliza(-1, 0); else gira(-1); }
  else if (k === 'ArrowRight') { if (ev.shiftKey) desliza(1, 0); else gira(1); }
  else if (k === 'ArrowUp') { if (ev.shiftKey) desliza(0, 1); else inclina(1); }
  else if (k === 'ArrowDown') { if (ev.shiftKey) desliza(0, -1); else inclina(-1); }
  else if (k === '+' || k === '=') aproxima(0.8);
  else if (k === '-' || k === '_') aproxima(1.25);
  else if (k === 'Home' || k === '0') irPara('br');
  else feito = false;
  if (feito) { ev.preventDefault(); ultimoToque = performance.now(); }
});
const MOV = { esq: () => gira(-1), dir: () => gira(1), cima: () => inclina(1), baixo: () => inclina(-1), mais: () => aproxima(0.8), menos: () => aproxima(1.25) };
$$('[data-mov]').forEach(b => b.addEventListener('click', () => { ultimoToque = performance.now(); MOV[b.dataset.mov](); }));
$('#giro').addEventListener('click', () => { est.giro = !est.giro; $('#giro').setAttribute('aria-pressed', est.giro); ultimoToque = -1e9; if (est.giro) soltaCamera(); acorda(); });
$('#pausa').addEventListener('click', () => {
  est.pausa = !est.pausa; const b = $('#pausa'), txt = est.pausa ? 'Resume the animation' : 'Pause the animation';
  b.setAttribute('aria-pressed', est.pausa); b.setAttribute('aria-label', txt); b.title = txt; if (est.pausa && est.giro) { est.giro = false; $('#giro').setAttribute('aria-pressed', false); } sujaTudo();
});

rotulos.addEventListener('click', ev => { const b = ev.target.closest('[data-dc]'); if (b) seleciona(b.dataset.dc); });
$('#dir').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.dc) seleciona(b.dataset.dc, true);
  else if (b.dataset.fecha) { est.sel = null; tudo(); }
  else if (b.dataset.volta) { limpaLugar(); est.sel = null; tudo(); }
  else if (b.dataset.aprox) aproximaLugar();
  else if (b.dataset.filtro) { est.filtro[est.papel] = b.dataset.filtro; tudo(); }
  else if (b.dataset.sub) { irPara({ N: 'br', NE: 'ne', SE: 'se', S: 'sul' }[b.dataset.sub]); if (faixaEstreita.matches) rola(palco, 'center'); }
  else if (b.dataset.rh) { limpaLugar(); est.rh = b.dataset.rh; if (!est.cam.rh) { est.cam.rh = true; $('#cam-rh').checked = true; } tudo(); }
  else if (b.dataset.inv) { limpaLugar(); est.sel = null; est.info = { k: 'inv', id: 0 }; tudo(); }
  else if (b.dataset.regmun) { limpaLugar(); est.sel = null; est.info = { k: 'regmun', id: +b.dataset.regmun }; tudo(); }
  else if (b.dataset.caso) { limpaLugar(); est.sel = null; est.info = { k: 'caso', id: +b.dataset.caso }; tudo(); }
  else if (b.dataset.uf) { limpaLugar(); est.sel = null; est.uf = b.dataset.uf; tudo(); }
  else if (b.dataset.mostraInv) { if (!est.cam.registro) { est.cam.registro = true; $('#cam-registro').checked = true; } irPara('br'); tudo(); if (faixaEstreita.matches) rola(palco, 'center'); }
  else if (b.dataset.prov) abreProv(b.dataset.prov);
  else if (b.dataset.perto) { vePerto(DC[b.dataset.perto]); if (!est.cam.redes) { est.cam.redes = true; $('#cam-redes').checked = true; } if (faixaEstreita.matches) rola(palco, 'center'); }
});
$$('[data-papel]').forEach(b => b.addEventListener('click', () => { est.papel = b.dataset.papel; est.sel = null; $$('[data-papel]').forEach(x => x.setAttribute('aria-selected', x === b)); tudo(); }));
$$('[data-avanca]').forEach(b => b.addEventListener('click', () => { const n = +b.dataset.avanca; est.t = n ? est.t + n : 0; tudo(); }));
$$('[data-vista]').forEach(b => b.addEventListener('click', () => irPara(b.dataset.vista)));
const ITEM_DA_CAMADA = { usinas: ['usina'], cabos: ['cabo'], linhas: ['linha', 'sub'], satelites: ['sat'], inventario: ['registro'], acudes: ['acude'], registro: ['regmun'], casos: ['caso'] };
$$('[data-cam]').forEach(c => c.addEventListener('change', () => {
  const k = c.dataset.cam; est.cam[k] = c.checked;
  if (k === 'mun' || k === 'acudes') { if (c.checked) irPara('ce'); else if (k === 'mun') est.mun = null; }
  if (k === 'rh' && !c.checked) est.rh = null;
  if (!c.checked && est.info && (ITEM_DA_CAMADA[k] || []).includes(est.info.k)) est.info = null;
  tudo();
}));
$('#k-pend').addEventListener('click', () => { if (est.papel === 'ons') return; est.sel = null; limpaLugar(); est.filtro[est.papel] = 'pend'; tudo(); mostraPainel(); });
/* procedência dos dados: diálogo com as fontes e os painéis públicos; #provenance e #panels abrem direto */
const prov = $('#prov');
function abaProv(qual) { $$('[data-aba]').forEach(b => b.setAttribute('aria-selected', b.dataset.aba === qual)); $('#pv-fontes').hidden = qual !== 'fontes'; $('#pv-paineis').hidden = qual !== 'paineis'; $('#prov-corpo').scrollTop = 0; }
function abreProv(qual) { abaProv(qual || 'fontes'); if (!prov.open) { if (prov.showModal) prov.showModal(); else prov.setAttribute('open', ''); } }
function fechaProv() { if (prov.open) { if (prov.close) prov.close(); else prov.removeAttribute('open'); } }
$$('[data-aba]').forEach(b => b.addEventListener('click', () => abaProv(b.dataset.aba)));
$('#fecha-prov').addEventListener('click', fechaProv);
prov.addEventListener('click', ev => { if (ev.target === prov) fechaProv(); });
$('#abre-prov').addEventListener('click', () => abreProv('fontes'));
$('#fonte').addEventListener('click', ev => { const b = ev.target.closest('[data-prov]'); if (b) abreProv(b.dataset.prov); });
prov.addEventListener('close', () => { if (/^#(provenance|panels)$/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sem histórico: fica o endereço */ } } });
const pelaUrl = () => { if (location.hash === '#provenance') abreProv('fontes'); else if (location.hash === '#panels') abreProv('paineis'); };
addEventListener('hashchange', pelaUrl);
document.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || prov.open) return; if (est.sel) { est.sel = null; tudo(); } else if (est.info || est.uf || est.mun || est.rh) { limpaLugar(); tudo(); } });
new ResizeObserver(mede).observe(palco);
addEventListener('resize', mede);
poucoMovimento.addEventListener('change', sujaTudo);
if (document.fonts && document.fonts.ready) {       // os rótulos mudam de tamanho quando as fontes chegam: mede de novo
  const refaz = () => { medeRotulos(); sujaTudo(); };
  document.fonts.ready.then(refaz); document.fonts.addEventListener('loadingdone', refaz); document.fonts.load('700 11px "Montserrat"').then(refaz, () => {});
}

/* ================= partida ================= */
pintaTopo(); pintaDir(); pintaRotulos(); mede();
if (vivo()) {                            // a câmera chega girando até a vista padrão
  const v = VISTAS.br, d = distVista(v);
  cam.lon = -50; cam.lat = -13; cam.dist = d * 1.5; cam.giro = -46 * RAD; cam.incl = 63 * RAD;
  voa({ lon: v.lon, lat: v.lat, dist: d, giro: GIRO0, incl: INCL0 }, 2300);
}
pelaUrl();
fetch('malhas.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(geo => { montaMapa(geo); tudo(); })
  .catch(() => { $('#carregando').textContent = 'The map outlines could not load. Pins and lists still work.'; });
fetch('inventario.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => { montaInventario(j); tudo(); })
  .catch(() => { const e = $('#fonte'); if (e) e.insertAdjacentText('beforeend', ' The national inventory did not load.'); });
fetch('contexto.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(ctx => { montaContexto(ctx); tudo(); })
  .catch(() => { const e = $('#fonte'); if (e) e.insertAdjacentText('beforeend', ' The real public data (ONS, reservoirs, IBGE) did not load: illustrative lines are shown.'); });
// alça para conferência: câmera, posição na tela de um ponto do mapa e alvo sob um ponto da tela
window.monitor = { est, assenta, dcs: DCS,
  camera: () => ({ lon: cam.lon, lat: cam.lat, dist: cam.dist, giro: cam.giro / RAD, incl: cam.incl / RAD }),
  tela: (lon, lat, z) => { preparaCam(); const ok = proj(lon, lat, z || 0), r = cvCena.getBoundingClientRect(); return [r.left + qx, r.top + qy, ok]; },
  alvo: (cx, cy) => { const r = cvCena.getBoundingClientRect(); preparaCam(); projetaDcs(); return alvoEm(cx - r.left, cy - r.top); },
  vai: c => { soltaCamera(); voa({ lon: c.lon, lat: c.lat, dist: c.dist, giro: c.giro != null ? c.giro * RAD : null, incl: c.incl != null ? c.incl * RAD : null }, c.ms || 0); },
  palco: () => pal, voando: () => voo !== null,
  passagem: (sat, dc, u) => { novaPassagem(performance.now() / 1000, sat, dc, u); acorda(); },
  rede: () => REDE && { sitios: REDE.sitios.length, linhas: REDE.linhas.length },
  meioLinha: i => { const l = REDE.linhas[i], a = REDE.sitios[l.a], b = REDE.sitios[l.b]; return [(a.lon + b.lon) / 2, (a.lat + b.lat) / 2, l.kv, l.cls]; },
  sitio: i => REDE.sitios[i], acude: i => ACUDES[i], contexto: () => CTX, sensores: () => sensores.map(s => [s.dc, s.tipo, Math.round(s.sx), Math.round(s.sy)]),
  registro: () => [REG.sx, REG.sy, REG.vis], inventario: () => INV && { total: INV.total, municipios: INV.muns.length, ufs: INV.ufs_n }, regmun: i => INV.muns[i], casos: () => CASOS.map(k => [k.lon, k.lat, k.nome]), leituras: () => leituras.map(l => l.sat.id + ':' + l.dc.id + ':' + l.txt) };
