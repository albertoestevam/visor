/* ================= camadas novas: rede real do ONS, açudes, sensores, registro público e satélites ================= */
let REDE = null, ACUDES = null;
const kmEntre = (p, q) => { const k = Math.PI / 180, dl = (q.lon - p.lon) * k, df = (q.lat - p.lat) * k, x = Math.sin(df / 2) ** 2 + Math.cos(p.lat * k) * Math.cos(q.lat * k) * Math.sin(dl / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
function montaContexto(ctx) {              // decodifica a rede do ONS (subestações e linhas) e os açudes
  CTX = ctx; const o = ctx.ons, sitios = [], linhas = [];
  for (let i = 0; i < o.sit.length; i += 7) sitios.push({ lon: parseInt(o.sit.slice(i, i + 3), 36) / 100 - 75, lat: parseInt(o.sit.slice(i + 3, i + 6), 36) / 100 - 35, cls: +o.sit[i + 6] });
  for (let i = 0; i < o.lin.length; i += 5) {
    const a = parseInt(o.lin.slice(i, i + 2), 36), b = parseInt(o.lin.slice(i + 2, i + 4), 36), kv = o.lin[i + 4];
    const [n, s] = sitios[a].lat >= sitios[b].lat ? [a, b] : [b, a];          // fluxo ilustrativo: da ponta ao norte para a ponta ao sul
    linhas.push({ i: linhas.length, a: n, b: s, kv, km: kmEntre(sitios[a], sitios[b]), cls: kv === '2' ? 2 : (kv === '3' || kv === '4') ? 3 : 5, cc: kv === 'c' || kv === 'd' });
  }
  REDE = { sitios, linhas };
  ACUDES = ctx.acudes.map((x, i) => ({ i, nome: x[0], lon: x[3], lat: x[4], cap: x[5], perc: x[7], r: 0.022 * (1 + Math.log10(x[5] + 1)) }));
  $('#cam-acudes').disabled = false;
}

/* rede básica: linhas retas entre subestações, no chão; fluxo animado nas de 500 kV ou mais */
let RX = null, RY = null, RD = null;
function projetaSitios() {                // as subestações são projetadas uma vez por desenho; as linhas usam essas posições
  const S = REDE.sitios, n = S.length; if (!RX) { RX = new Float32Array(n); RY = new Float32Array(n); RD = new Float32Array(n); }
  for (let i = 0; i < n; i++) { const X = S[i].lon - cam.lon, Y = S[i].lat - cam.lat, xr = X * CG - Y * SG, yf = X * SG + Y * CG, d = cam.dist + yf * CI, s = FF / (d < PERTO ? PERTO : d); RD[i] = d; RX[i] = PX + xr * s; RY[i] = PY - yf * SI * s; }
}
function segRede(P, l) {                   // linha fora da tela não entra no caminho; perto da câmera, recorte completo
  const a = l.a, b = l.b;
  if (RD[a] < PERTO || RD[b] < PERTO) { const A = REDE.sitios[a], B = REDE.sitios[b]; segmento(P, A.lon, A.lat, B.lon, B.lat); return; }
  const xa = RX[a], ya = RY[a], xb = RX[b], yb = RY[b];
  if ((xa < -20 && xb < -20) || (xa > W + 20 && xb > W + 20) || (ya < -20 && yb < -20) || (ya > H + 20 && yb > H + 20)) return;
  P.moveTo(xa, ya); P.lineTo(xb, yb);
}
function desenhaRede(c) {
  const R = REDE, perto = cam.dist < 32, P = { 2: new Path2D(), 3: new Path2D(), 5: new Path2D() };
  projetaSitios();
  for (const l of R.linhas) { if (l.cls === 2 && !perto) continue; segRede(P[l.cls], l); }
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(140,196,232,.2)'; c.lineWidth = 0.6; c.stroke(P[2]);
  c.strokeStyle = 'rgba(150,206,240,.22)'; c.lineWidth = 0.8; c.stroke(P[3]);
  c.strokeStyle = 'rgba(168,220,250,.32)'; c.lineWidth = 1; c.stroke(P[5]);
  c.fillStyle = 'rgba(206,234,252,.55)';
  for (const s of R.sitios) { if (s.cls < (perto ? 2 : 5)) continue; if (!proj(s.lon, s.lat, 0) || qx < -4 || qx > W + 4 || qy < -4 || qy > H + 4) continue; const r = s.cls === 5 ? 1.6 : 1.1; c.fillRect(qx - r, qy - r, 2 * r, 2 * r); }
}
function fluxoRede(c, t) {
  const R = REDE, A = new Path2D(), B = new Path2D();
  projetaSitios();
  for (const l of R.linhas) { if (l.cls !== 5) continue; segRede(l.cc ? B : A, l); }
  c.lineCap = 'butt'; c.setLineDash([2, 11]); c.lineDashOffset = -t * 16;
  c.strokeStyle = 'rgba(214,244,255,.42)'; c.lineWidth = 1.2; c.stroke(A);
  c.setLineDash([3, 9]); c.lineDashOffset = -t * 26; c.strokeStyle = 'rgba(255,236,170,.85)'; c.lineWidth = 2; c.stroke(B);
  c.setLineDash([]); c.lineCap = 'round';
  const f = foco && (foco.k === 'linha' || foco.k === 'sub') ? foco : est.info && (est.info.k === 'linha' || est.info.k === 'sub') ? est.info : null;
  if (f && f.k === 'linha') { const l = R.linhas[f.id], a = R.sitios[l.a], b = R.sitios[l.b]; c.beginPath(); segmento(c, a.lon, a.lat, b.lon, b.lat); c.strokeStyle = 'rgba(79,180,255,.95)'; c.lineWidth = 2.4; c.stroke(); }
  if (f && f.k === 'sub') { const s = R.sitios[f.id]; if (proj(s.lon, s.lat, 0)) { c.beginPath(); c.arc(qx, qy, 6, 0, 6.2832); c.strokeStyle = '#4fb4ff'; c.lineWidth = 1.6; c.stroke(); } }
}
function alvoRede(x, y) {                  // na vista do país a rede é só contexto (o clique fica com os estados); de perto, linhas e subestações respondem
  if (cam.dist >= 36) return null;
  const R = REDE, perto = cam.dist < 32; let m = null, dm = 4.5;
  for (let i = 0; i < R.sitios.length; i++) { const s = R.sitios[i]; if (s.cls < (perto ? 2 : 5)) continue; if (!proj(s.lon, s.lat, 0)) continue; const d = Math.hypot(x - qx, y - qy); if (d < dm) { dm = d; m = i; } }
  if (m !== null) return { k: 'sub', id: m };
  dm = 3;
  for (const l of R.linhas) {
    if (l.cls === 2 && !perto) continue; const a = R.sitios[l.a], b = R.sitios[l.b];
    if (!proj(a.lon, a.lat, 0)) continue; const ax = qx, ay = qy; if (!proj(b.lon, b.lat, 0)) continue;
    const d = distSeg(x, y, ax, ay, qx, qy); if (d < dm) { dm = d; m = l.i; }
  }
  return m !== null ? { k: 'linha', id: m } : null;
}

/* açudes do Ceará: tanques com o volume real de cada um */
const corAcude = p => p < 15 ? [255, 107, 125] : p < 40 ? [255, 181, 71] : [79, 180, 255];
function desenhaAcudes(c) {
  for (const a of ACUDES) { a.vis = proj(a.lon, a.lat, 0) && qx > -30 && qx < W + 30 && qy > -10 && qy < H + 40; a.sx = qx; a.sy = qy; a.pd = qd; }
  for (const a of ACUDES.filter(q => q.vis).sort((p, q) => q.pd - p.pd)) {
    const s = FF / a.pd, rx = Math.max(1.4, a.r * s), ry = Math.max(0.7, rx * SI * cam.dist / a.pd), h = Math.max(2, a.r * 1.3 * s * CI + 2), cor = corAcude(a.perc), nv = h * a.perc / 100, f = ehFoco('acude', a.i) || (est.info && est.info.k === 'acude' && est.info.id === a.i);
    a.rx = rx; a.h = h;
    if (rx < 2.2) { c.fillStyle = rgba(cor, 0.85); c.beginPath(); c.arc(a.sx, a.sy, rx + 0.6, 0, 6.2832); c.fill(); continue; }
    c.fillStyle = 'rgba(79,180,255,.06)'; c.fillRect(a.sx - rx, a.sy - h, 2 * rx, h);
    c.fillStyle = rgba(cor, 0.5); c.fillRect(a.sx - rx, a.sy - nv, 2 * rx, nv);
    c.beginPath(); c.ellipse(a.sx, a.sy, rx, ry, 0, 0, 3.1416); c.fill();
    c.fillStyle = rgba(cor, 0.75); c.beginPath(); c.ellipse(a.sx, a.sy - nv, rx, ry, 0, 0, 6.2832); c.fill();
    c.strokeStyle = f ? '#e6f1ff' : 'rgba(170,225,250,.55)'; c.lineWidth = f ? 1.4 : 0.8;
    c.beginPath(); c.ellipse(a.sx, a.sy - h, rx, ry, 0, 0, 6.2832); c.moveTo(a.sx - rx, a.sy - h); c.lineTo(a.sx - rx, a.sy); c.moveTo(a.sx + rx, a.sy - h); c.lineTo(a.sx + rx, a.sy); c.stroke();
  }
}
function alvoAcude(x, y) {
  let m = null, dm = 1e9;
  for (const a of ACUDES) { if (!a.vis) continue; const r = Math.max(6, (a.rx || 0) + 2), d = Math.hypot(x - a.sx, y - (a.sy - (a.h || 0) / 2)); if (d <= r && d < dm) { dm = d; m = a.i; } }
  return m !== null ? { k: 'acude', id: m } : null;
}

/* redes do Estado e medidor: aparecem de perto, em volta de cada data center */
let sensores = [];
const SENSORES = [['medidor', 0.07, -0.04], ['poco', -0.1, 0.06], ['ruido', 0.03, -0.085], ['ar', -0.085, -0.03], ['estacao', -0.05, -0.165]];   // longe do mar: no litoral do Ceará, o oceano fica a nordeste
const NOME_SENSOR = { medidor: 'meter', poco: 'well', ruido: 'noise', ar: 'air', estacao: 'weather station', relato: 'report' };
function centroDoEntorno() {              // de perto, os sensores aparecem em volta de um data center só: o selecionado ou o mais perto do centro do palco
  if (est.sel && DC[est.sel].vis) return DC[est.sel];
  const cx = (pal.x0 + pal.x1) / 2, cy = (pal.y0 + pal.y1) / 2; let m = null, dm = 1e9;
  for (const d of DCS) { if (!d.vis) continue; const k = Math.hypot(d.bx - cx, d.by - cy); if (k < dm) { dm = k; m = d; } }
  return m;
}
let etiquetas = [], pendentes = [], alfaSens = 0;
function etiqueta(c, txt, x, y, cor, ax, ay) {     // rótulo curto com fundo escuro; se cobrir outro, troca de lado e ganha linha de guia até o símbolo
  const w = c.measureText(txt).width + 8, cand = [[x, y], [x - w - 18, y], [x, y + 18], [x, y - 18], [x - w - 18, y + 18], [x - w - 18, y - 18], [x, y + 36], [x - w - 18, y + 36], [x + 24, y - 30], [x + 24, y + 30]];
  let p = cand[0], i0 = 0;
  for (let i = 0; i < cand.length; i++) { const q = cand[i]; if (!etiquetas.some(e => q[0] - 3 < e[0] + e[2] && q[0] - 3 + w > e[0] && q[1] - 8 < e[1] + e[3] && q[1] + 8 > e[1])) { p = q; i0 = i; break; } }
  etiquetas.push([p[0] - 3, p[1] - 8, w, 16]);
  if (i0 > 0) { c.strokeStyle = 'rgba(196,210,228,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, ay); c.lineTo(clamp(ax, p[0] - 3, p[0] - 3 + w), clamp(ay, p[1] - 8, p[1] + 8)); c.stroke(); }
  c.fillStyle = 'rgba(6,12,22,.82)'; c.beginPath(); if (c.roundRect) c.roundRect(p[0] - 3, p[1] - 8, w, 16, 4); else c.rect(p[0] - 3, p[1] - 8, w, 16); c.fill();
  c.fillStyle = cor; c.fillText(txt, p[0] + 1, p[1]);
}
function desenhaSensores(c, t) {           // símbolos no chão, antes dos pinos; os rótulos vêm depois, por cima
  sensores = []; pendentes = []; alfaSens = clamp((6.5 - cam.dist) / 1.5, 0, 1); const a = alfaSens; if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const so = centroDoEntorno();
  for (const d of so ? [so] : []) {
    const s = sit(d), pr = CTX && CTX.ons.proxima[d.id];
    // medidor até a subestação real mais próxima, com uma leitura correndo a cada 5 minutos (acelerado)
    if (pr && proj(d.lon + 0.07, d.lat - 0.04, 0)) { const mx = qx, my = qy; if (proj(pr[2], pr[3], 0)) {
      const sx = qx, sy = qy; c.strokeStyle = 'rgba(150,210,240,.45)'; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(mx, my); c.lineTo(sx, sy); c.stroke(); c.setLineDash([]);
      if (t > 0) { const u = (t * 0.5 + d.fase) % 1; c.fillStyle = '#4fb4ff'; c.beginPath(); c.arc(mx + (sx - mx) * u, my + (sy - my) * u, 2.2, 0, 6.2832); c.fill(); }
      pendentes.push({ sub: true, txt: `substation ${pr[0]} kV`, x: sx + 9, y: sy, cor: '#c4d2e4', ax: sx, ay: sy });
      sensores.push({ sx, sy, dc: d.id, tipo: 'sub' });
    } }
    for (const [tipo, dx, dy] of SENSORES) {
      if (tipo === 'poco' && !poco(d)) continue;
      if (!proj(d.lon + dx, d.lat + dy, 0)) continue; const x = qx, y = qy; let alerta = false;
      c.strokeStyle = '#9fdcf2'; c.fillStyle = '#9fdcf2'; c.lineWidth = 1.3;
      if (tipo === 'medidor') { c.fillStyle = '#0b1a2b'; c.fillRect(x - 5, y - 9, 10, 9); c.strokeRect(x - 5, y - 9, 10, 9); c.fillStyle = '#4fb4ff'; c.fillRect(x - 3, y - 7, 6, 2); }
      else if (tipo === 'poco') { const p = poco(d), f = clamp(1 - p.reb / 4, 0.1, 1); alerta = p.reb > p.limite; c.strokeRect(x - 3, y - 16, 6, 16); c.fillStyle = alerta ? '#ffb547' : '#4fb4ff'; c.fillRect(x - 2, y - 16 * f, 4, 16 * f); }
      else if (tipo === 'ruido') { alerta = s.tem('ruido'); c.strokeStyle = alerta ? '#ffb547' : '#9fdcf2'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 12); c.stroke();
        for (let k = 0; k < 2; k++) { const u = t > 0 ? (t * 0.8 + k * 0.5) % 1 : 0.5 * k + 0.3; c.globalAlpha = a * (1 - u); c.beginPath(); c.arc(x, y - 12, 3 + 9 * u, -0.9, 0.9); c.stroke(); c.beginPath(); c.arc(x, y - 12, 3 + 9 * u, 2.24, 4.04); c.stroke(); }
        c.globalAlpha = a; }
      else if (tipo === 'ar') { const ar = arGeradores(d); alerta = ar.ligados; c.beginPath(); for (let k = 0; k < 6; k++) { const an = k * 1.0472 + 0.5236; c.lineTo(x + 5 * Math.cos(an), y - 6 + 5 * Math.sin(an)); } c.closePath(); c.stroke();
        if (alerta && t > 0) for (let k = 0; k < 3; k++) { const u = (t * 0.4 + k / 3) % 1; c.fillStyle = `rgba(190,198,210,${(0.5 * (1 - u)).toFixed(2)})`; c.beginPath(); c.arc(x + 4 * u, y - 12 - 16 * u, 2 + 4 * u, 0, 6.2832); c.fill(); } }
      else if (tipo === 'estacao') { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 15); c.stroke(); const an = t * 3; c.beginPath(); c.moveTo(x - 5 * Math.cos(an), y - 15 - 2 * Math.sin(an)); c.lineTo(x + 5 * Math.cos(an), y - 15 + 2 * Math.sin(an)); c.stroke(); }
      pendentes.push({ txt: NOME_SENSOR[tipo], x: x + 9, y: y - 6, cor: alerta ? '#ffb547' : '#c4d2e4', ax: x + 4, ay: y - 6 });
      sensores.push({ sx: x, sy: y - 6, dc: d.id, tipo });
    }
    // relatos de moradores no entorno
    const n = s.tem('recl') ? 7 : Math.floor(frac(d.id + 'q') * 4);
    for (let k = 0; k < n; k++) { const an = (2.1 + frac(d.id + 'ra' + k) * 3.6), rr = 0.06 + frac(d.id + 'rr' + k) * 0.06; if (!proj(d.lon + rr * Math.cos(an), d.lat + rr * Math.sin(an), 0)) continue;
      c.fillStyle = s.tem('recl') ? '#ffb547' : 'rgba(196,210,228,.75)'; c.beginPath(); c.arc(qx, qy, 2.4, 0, 6.2832); c.fill(); sensores.push({ sx: qx, sy: qy, dc: d.id, tipo: 'relato' }); }
  }
  c.restore();
}
function desenhaEtiquetas(c) {             // depois dos pinos: subestação e rótulos, desviando dos rótulos e pinos dos data centers
  etiquetas = []; if (alfaSens <= 0 || !pendentes.length) return;
  for (const d of DCS) {
    if (d.temRot) etiquetas.push([d.lx - 2, d.ly - 2, d.lw + 4, d.lh + 4]);
    if (d.vis) etiquetas.push([d.tx - d.larg / 2 - 3, d.ty - d.larg / 2 - 3, d.larg + 6, d.by - d.ty + d.larg + 6]);
  }
  c.save(); c.globalAlpha = alfaSens; c.font = '500 10px "JetBrains Mono", ui-monospace, monospace'; c.textBaseline = 'middle';
  for (const p of pendentes) if (p.sub) { c.fillStyle = '#050b16'; c.fillRect(p.ax - 4.5, p.ay - 4.5, 9, 9); c.strokeStyle = 'rgba(206,234,252,.95)'; c.lineWidth = 1.2; c.strokeRect(p.ax - 4.5, p.ay - 4.5, 9, 9); c.fillStyle = '#ffd166'; c.fillRect(p.ax - 1.5, p.ay - 1.5, 3, 3); etiquetas.push([p.ax - 6, p.ay - 6, 12, 12]); }
  for (const p of pendentes) etiqueta(c, p.txt, p.x, p.y, p.cor, p.ax, p.ay);
  c.restore();
}
function vePerto(d) { soltaCamera(); voa({ lon: d.lon - 0.01, lat: d.lat - 0.05, dist: clamp(FF / 850, 0.5, 2), incl: 55 * RAD }, 1100); }   // cerca de 850 px por grau: os rótulos cabem em qualquer tela

/* inventário: a cópia de cada dia sai do data center para o registro público, que só aceita acréscimos */
const REG = { lon: -49.5, lat: -13.2, sx: -999, sy: -999, vis: false, pulso: 0 };
let copiaCache = { t: null, m: null };
const copiaHoje = d => { if (copiaCache.t !== est.t) copiaCache = { t: est.t, m: {} }; const m = copiaCache.m; if (m[d.id] === undefined) m[d.id] = copiaDoDia(d, est.t); return m[d.id]; };
function desenhaRegistro(c, t) {
  const esc = escala(), zr = clamp(cam.dist * 0.22, 0.8, 16);
  REG.vis = proj(REG.lon, REG.lat, zr); REG.sx = qx; REG.sy = qy; const s = clamp(FF / Math.max(qd, PERTO) * 0.35, 6, 13);
  for (const d of DCS) {
    if (!d.vis) continue;
    if (!copiaHoje(d)) {                     // sem cópia hoje: um quadrado cinza pisca sobre o pino
      if (t <= 0 || (t * 2) % 2 < 1.3) { c.fillStyle = 'rgba(160,172,188,.95)'; c.fillRect(d.tx - 4, d.ty - d.larg / 2 - 16, 8, 8); c.strokeStyle = '#050b16'; c.lineWidth = 1; c.strokeRect(d.tx - 4, d.ty - d.larg / 2 - 16, 8, 8); }
      continue;
    }
    if (t <= 0 || !REG.vis) continue;
    const P = 9, w = (t + frac(d.id + 'pk') * P) % P; if (w > 2.4) continue;
    const z0 = d.alt * esc, hz = Math.max(z0, zr) + Math.hypot(REG.lon - d.lon, REG.lat - d.lat) * 0.28;
    for (let k = 3; k >= 0; k--) {
      const u = w / 2.4 - k * 0.025; if (u < 0) continue;
      const v = 1 - u, lon = d.lon * v + REG.lon * u, lat = d.lat * v + REG.lat * u, z = v * v * z0 + 2 * u * v * hz + u * u * zr;
      if (!proj(lon, lat, z)) continue;
      c.fillStyle = k ? `rgba(79,180,255,${(0.5 - k * 0.12).toFixed(2)})` : '#d8f7ff'; c.beginPath(); c.arc(qx, qy, k ? 1.6 : 2.3, 0, 6.2832); c.fill();
    }
    if (w > 2.25) REG.pulso = t;
  }
  if (!REG.vis || REG.sx < -40 || REG.sx > W + 40 || REG.sy < -40 || REG.sy > H + 40) return;
  const x = REG.sx, y = REG.sy, p = t > 0 ? clamp(1 - (t - REG.pulso) / 0.6, 0, 1) : 0, f = ehFoco('registro', 0) || (est.info && est.info.k === 'registro');
  c.fillStyle = `rgba(79,180,255,${(0.1 + 0.25 * p).toFixed(2)})`; c.beginPath(); c.arc(x, y, s * 1.9 + 4 * p, 0, 6.2832); c.fill();
  const hexa = (r) => { c.beginPath(); for (let k = 0; k < 6; k++) { const an = k * 1.0472 - 1.5708; c.lineTo(x + r * Math.cos(an), y + r * Math.sin(an)); } c.closePath(); };
  hexa(s); c.fillStyle = '#071423'; c.fill(); c.strokeStyle = f ? '#e6f1ff' : '#4fb4ff'; c.lineWidth = 1.5; c.stroke();
  hexa(s * 0.45); c.fillStyle = '#4fb4ff'; c.fill();
  c.font = '600 10px "JetBrains Mono", ui-monospace, monospace'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#9fdcf2'; c.fillText('PUBLIC LOG', x, y - s - 5); c.textAlign = 'start';
}

/* satélites: passagens com a faixa varrida no chão; quando a faixa cobre um data center, a leitura aparece sobre ele */
const passagens = [], leituras = []; let proxPassagem = 0, cicloSat = 0;
function novaPassagem(t, satId, dcId, u0) {
  let sat = satId ? SAT[satId] : SATS[cicloSat % SATS.length];
  if (!satId) for (let k = 0; k < SATS.length && passagens.some(p => p.sat === sat); k++) sat = SATS[++cicloSat % SATS.length];   // um satélite de cada vez no céu
  let alvo = dcId ? DC[dcId] : est.sel ? DC[est.sel] : null;
  if (!alvo) { const vis = DCS.filter(d => d.vis && d.bx > pal.x0 + 20 && d.bx < pal.x1 - 20 && d.by > pal.y0 + 30 && d.by < pal.y1 - 20); alvo = vis.length ? vis[(cicloSat * 5) % vis.length] : DCS[cicloSat % DCS.length]; }
  const meia = clamp(cam.dist * 0.3, 0.5, 18), dir = sat.sobe ? 1 : -1;     // de perto, a passagem é curta: o rastro não fica atrás da câmera
  passagens.push({ sat, alvo, t0: t - (u0 || 0) * 7.5, dur: 7.5, lat0: alvo.lat - dir * meia, lat1: alvo.lat + dir * meia, k: sat.sobe ? -0.21 : 0.21, lido: (u0 || 0) > 0.5, sx: -999, sy: -999 });
  cicloSat++; proxPassagem = t + 3.9;
}
function desenhaSatelites(c, t) {
  if (t <= 0) return;
  if (t >= proxPassagem && passagens.length < 2) novaPassagem(t);
  for (let i = passagens.length - 1; i >= 0; i--) { const p = passagens[i], u = (t - p.t0) / p.dur; if (u >= 1 || u < 0) { if (u >= 1) passagens.splice(i, 1); continue; } desenhaPassagem(c, p, u, t); }
  for (let i = leituras.length - 1; i >= 0; i--) { const L = leituras[i], v = (t - L.t0) / 3.4; if (v >= 1) { leituras.splice(i, 1); continue; } desenhaLeitura(c, L, v); }
}
function desenhaPassagem(c, p, u, t) {
  const sat = p.sat, dLat = p.lat1 - p.lat0, dLon = p.k * dLat, n = Math.hypot(dLon, dLat), nx = -dLat / n, ny = dLon / n, w = sat.faixa / 2;
  const em = uu => { const la = p.lat0 + dLat * uu; return [p.alvo.lon + p.k * (la - p.alvo.lat), la]; };
  const zs = Math.max(clamp(cam.dist * 0.1, 0.45, 8), sat.faixa * 2.4), u0 = Math.max(0, u - 0.4), E = [], D = [];   // de perto, o satélite fica fora do quadro e só a faixa varre o chão
  for (let j = 0; j <= 10; j++) { const [lo, la] = em(u0 + (u - u0) * j / 10); if (!proj(lo + nx * w, la + ny * w, 0)) return; E.push(qx, qy); if (!proj(lo - nx * w, la - ny * w, 0)) return; D.push(qx, qy); }
  const cor = sat.cor, tx = (E[0] + D[0]) / 2, ty = (E[1] + D[1]) / 2, hx = (E[20] + D[20]) / 2, hy = (E[21] + D[21]) / 2;
  const g = c.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, rgba(cor, 0)); g.addColorStop(1, rgba(cor, cam.dist < 15 ? 0.12 : 0.2));
  c.fillStyle = g; c.beginPath(); c.moveTo(E[0], E[1]); for (let j = 2; j < E.length; j += 2) c.lineTo(E[j], E[j + 1]); for (let j = D.length - 2; j >= 0; j -= 2) c.lineTo(D[j], D[j + 1]); c.closePath(); c.fill();
  c.strokeStyle = rgba(cor, 0.55); c.lineWidth = 1.2; c.beginPath(); c.moveTo(E[20], E[21]); c.lineTo(D[20], D[21]); c.stroke();
  const [lo, la] = em(u); if (!proj(lo, la, zs)) return; const sx = qx, sy = qy; p.sx = sx; p.sy = sy;
  c.fillStyle = rgba(cor, 0.07); c.beginPath(); c.moveTo(sx, sy); c.lineTo(E[20], E[21]); c.lineTo(D[20], D[21]); c.closePath(); c.fill();
  c.strokeStyle = rgba(cor, 0.3); c.lineWidth = 1; c.beginPath(); c.moveTo(sx, sy); c.lineTo(E[20], E[21]); c.moveTo(sx, sy); c.lineTo(D[20], D[21]); c.stroke();
  const [la2, lo2] = [em(Math.max(0, u - 0.02))[1], em(Math.max(0, u - 0.02))[0]]; proj(lo2, la2, zs); const an = Math.atan2(sy - qy, sx - qx);
  const f = ehFoco('sat', sat.id) || (est.info && est.info.k === 'sat' && est.info.id === sat.id);
  c.fillStyle = rgba(cor, f ? 0.35 : 0.18); c.beginPath(); c.arc(sx, sy, f ? 13 : 10, 0, 6.2832); c.fill();
  c.save(); c.translate(sx, sy); c.rotate(an);
  c.fillStyle = '#e6f1ff'; c.fillRect(-3.5, -2.5, 7, 5);
  c.fillStyle = rgba(cor, 1); c.fillRect(-2.2, -11, 4.4, 7); c.fillRect(-2.2, 4, 4.4, 7);
  c.restore();
  c.font = '600 10px "JetBrains Mono", ui-monospace, monospace'; c.textBaseline = 'bottom'; c.fillStyle = rgba(cor, 1); c.fillText(sat.curto, sx + 12, sy - 6);
  if (!p.lido && (dLat < 0 ? la <= p.alvo.lat : la >= p.alvo.lat)) { p.lido = true; leituras.push({ dc: p.alvo, sat, txt: leituraCurta(p.alvo, sat), t0: t }); }
}
function desenhaLeitura(c, L, v) {
  const d = L.dc; if (!d.vis) return; const cor = L.sat.cor, a = v < 0.75 ? 1 : (1 - v) / 0.25;
  c.save(); c.globalAlpha = a;
  c.strokeStyle = rgba(cor, (0.9 * (1 - v)).toFixed(2)); c.lineWidth = 1.6; c.beginPath(); c.ellipse(d.bx, d.by, d.rb * (1 + 3 * v), d.rby * (1 + 3 * v), 0, 0, 6.2832); c.stroke();
  const txt = L.sat.curto + ' · ' + L.txt; c.font = '600 10px "JetBrains Mono", ui-monospace, monospace'; const w = c.measureText(txt).width + 14, x = clamp(d.tx + 12, pal.x0 + 4, pal.x1 - w - 4), y = d.ty + 6;
  c.fillStyle = 'rgba(5,11,22,.92)'; c.strokeStyle = rgba(cor, 1); c.lineWidth = 1.2; c.beginPath(); c.roundRect(x, y, w, 19, 5); c.fill(); c.stroke();
  c.fillStyle = rgba(cor.map(k => Math.min(255, k + 40)), 1); c.textBaseline = 'middle'; c.fillText(txt, x + 7, y + 10);
  c.restore();
}

/* o que está sob o ponteiro, nas camadas novas */
function alvoAlto(x, y) {                  // satélites, registro e sensores ficam por cima de tudo
  if (est.cam.satelites) for (const p of passagens) if (Math.hypot(x - p.sx, y - p.sy) <= 14) return { k: 'sat', id: p.sat.id };
  if (est.cam.inventario && REG.vis && Math.hypot(x - REG.sx, y - REG.sy) <= 16) return { k: 'registro', id: 0 };
  if (est.cam.redes) { let m = null, dm = 9; for (const s of sensores) { const d = Math.hypot(x - s.sx, y - s.sy); if (d < dm) { dm = d; m = s; } } if (m) return { k: 'sensor', id: m.dc + ':' + m.tipo }; }
  return null;
}
function dicaExtra(a) {
  const k = a.k, id = a.id;
  if (k === 'sat') { const s = SAT[id]; return `<b>${s.nome}</b> · ${s.tipo}, ${s.res}<br>passes ${s.revisita === 1 ? 'every day' : 'every ' + s.revisita + ' days'} · reads ${s.le}<br><span class="t-mudo">approximate orbit and timing; screening</span>`; }
  if (k === 'registro') { const n = DCS.filter(d => copiaHoje(d)).length; return `<b>Public fingerprint log</b><br>${n} of ${DCS.length} daily copies logged today<br><span class="t-mudo">it only accepts additions</span>`; }
  if (k === 'acude' && CTX) { const x = CTX.acudes[id]; return `<b>${x[0]} reservoir</b> · ${x[1]}<br>${nf(x[7], 1)}% of ${nf(x[5], x[5] < 10 ? 2 : 0)} hm³ on ${diaReal(x[8])}${x[9] ? ' · spilling' : ''}<br><span class="t-mudo">real data, Ceará Hydrological Portal</span>`; }
  if (k === 'sub' && REDE) { const s = REDE.sitios[id]; return `<b>Grid substation</b> · ${s.cls === 5 ? '500 kV or more' : s.cls === 3 ? '345 to 440 kV' : '230 kV'}<br><span class="t-mudo">real position, ONS</span>`; }
  if (k === 'linha' && REDE) { const l = REDE.linhas[id]; return `<b>${KV_TXT[l.kv]} line</b> · ONS<br>about ${nf(l.km)} km in a straight line<br><span class="t-mudo">drawn straight; flow direction illustrative</span>`; }
  if (k === 'sensor') {
    const [dcId, tipo] = id.split(':'), d = DC[dcId], s = sit(d);
    if (tipo === 'medidor') { const cv = curvaMedidor(d); return `<b>Utility meter</b> · ${d.nome}<br>reading every 5 minutes · now ${nf(cv[287])} MW<br><span class="t-mudo">outside: the operator does not control it</span>`; }
    if (tipo === 'sub') { const pr = CTX.ons.proxima[dcId]; return `<b>Grid substation</b> · ${pr[0]} kV<br>${nf(pr[1], 1)} km from ${d.nome}<br><span class="t-mudo">real position, ONS</span>`; }
    if (tipo === 'poco') { const p = poco(d); return `<b>Observation well</b> · ${d.nome}<br>water at ${nf(p.nivel, 1)} m · drawdown of ${nf(p.reb, 1)} m in 30 days<br><span class="t-mudo">the permit allows ${nf(p.limite)} m</span>`; }
    if (tipo === 'ruido') return `<b>Noise sensor</b> at the site boundary<br>${s.tem('ruido') ? '52' : String(43 + Math.floor(frac(d.id + 'r') * 5))} dB(A) at night · limit 50 dB(A)`;
    if (tipo === 'ar') { const ar = arGeradores(d); return `<b>Air sensor</b> next to the generators<br>NO₂: ${ar.no2} µg/m³ in the worst hour of the day${ar.ligados ? '<br><span class="t-warn">generators running outside grid outages</span>' : ''}`; }
    if (tipo === 'estacao') { const cl = clima(d, est.t); return `<b>Weather station</b><br>${nf(cl.T, 1)} °C · humidity ${nf(cl.U)}% · wet bulb ${nf(cl.tw, 1)} °C<br><span class="t-mudo">used in the water and heat balance</span>`; }
    return `<b>Resident report</b> · near ${d.nome}<br>${s.tem('recl') ? '<span class="t-warn">unanswered for more than ten days</span>' : 'answered on time'}`;
  }
  return null;
}

