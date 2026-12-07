/* ================= cena 3D =================
   O chão é o plano de longitude e latitude, em graus; a altura sai dele. A câmera gira em torno de um alvo no chão
   (giro, inclinação, distância) e projeta em perspectiva. Duas telas: o chão (grade, estados, camadas paradas),
   redesenhado só quando a câmera ou os dados mudam, e a cena (linhas, cabos, pinos), redesenhada a cada quadro. */
const palco = $('#palco'), cvChao = $('#chao'), cvCena = $('#cena'), rotulos = $('#rotulos'), dica = $('#dica');
const g0 = cvChao.getContext('2d', { alpha: false }), g1 = cvCena.getContext('2d');
// câmera padrão medida nos prints do original: alvo (-52, -15), giro de -9,5°, inclinação de 40,9°, campo de visão vertical de 41°
const FOCO = 0.5 / Math.tan(20.5 * RAD), GIRO0 = -9.5 * RAD, INCL0 = 40.9 * RAD, D_REF = 68.7, D_MIN = 0.5, D_MAX = 200, INCL_MIN = 7 * RAD, INCL_MAX = 86 * RAD;
// alt: graus de chão que cabem na altura da tela (51,4 reproduz a distância do original); o, l: graus livres a oeste e a leste do alvo
const VISTAS = { br: { lon: -52, lat: -15, alt: 51.4, o: 26, l: 21 }, se: { lon: -46.2, lat: -21.3, alt: 18, o: 8.5, l: 7.5 }, ne: { lon: -40.5, lat: -9.6, alt: 25, o: 9.5, l: 8.5 },
  ce: { lon: -39.3, lat: -5.2, alt: 9, o: 3.5, l: 3.3 }, sul: { lon: -51.6, lat: -27.8, alt: 16.5, o: 7.5, l: 6.5 } };
const cam = { lon: -52, lat: -15, dist: D_REF, giro: GIRO0, incl: INCL0 };
let W = 800, H = 500, DPR = 1, PX = 400, PY = 250, FF = 660, estreito = false;      // tela em px de CSS, ponto principal e distância focal
let pal = { x0: 0, y0: 0, x1: 800, y1: 500 };                                       // palco visível (o vão entre os painéis), em coordenadas da tela
let CG = Math.cos(GIRO0), SG = Math.sin(GIRO0), CI = Math.cos(INCL0), SI = Math.sin(INCL0), PERTO = 4;
function preparaCam() { CG = Math.cos(cam.giro); SG = Math.sin(cam.giro); CI = Math.cos(cam.incl); SI = Math.sin(cam.incl); PERTO = cam.dist * 0.06; }

/* projeção: proj() devolve em qx, qy a posição na tela e em qd a profundidade; falso se o ponto fica atrás da câmera */
let qx = 0, qy = 0, qd = 1;
function proj(lon, lat, z) {
  const X = lon - cam.lon, Y = lat - cam.lat, xr = X * CG - Y * SG, yf = X * SG + Y * CG;
  qd = cam.dist + yf * CI - z * SI;
  const s = FF / (qd < PERTO ? PERTO : qd);
  qx = PX + xr * s; qy = PY - (yf * SI + z * CI) * s;
  return qd >= PERTO;
}
function noChao(x, y) {                  // ponto do chão (lon, lat) sob um ponto da tela; nulo acima do horizonte
  const a = (PY - y) / FF, den = SI - a * CI; if (den < 0.012) return null;
  const yf = a * cam.dist / den, d = cam.dist + yf * CI, xr = (x - PX) * d / FF;
  return [cam.lon + xr * CG + yf * SG, cam.lat - xr * SG + yf * CG];
}
let BX = new Float32Array(4096), BU = new Float32Array(4096), BD = new Float32Array(4096);
function anel(c, a) {                    // acrescenta ao caminho um anel do chão, recortado no plano próximo da câmera
  const n = a.length >> 1; if (n > BX.length) { BX = new Float32Array(n * 2); BU = new Float32Array(n * 2); BD = new Float32Array(n * 2); }
  const lon0 = cam.lon, lat0 = cam.lat, dist = cam.dist; let min = 1e9;
  for (let i = 0, k = 0; i < n; i++, k += 2) { const X = a[k] - lon0, Y = a[k + 1] - lat0, yf = X * SG + Y * CG, d = dist + yf * CI; BX[i] = X * CG - Y * SG; BU[i] = yf * SI; BD[i] = d; if (d < min) min = d; }
  if (min >= PERTO) {
    let s = FF / BD[0]; c.moveTo(PX + BX[0] * s, PY - BU[0] * s);
    for (let i = 1; i < n; i++) { s = FF / BD[i]; c.lineTo(PX + BX[i] * s, PY - BU[i] * s); }
    c.closePath(); return;
  }
  let ini = false; const sp = FF / PERTO;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const di = BD[i], dj = BD[j], vi = di >= PERTO, vj = dj >= PERTO;
    if (vi !== vj) { const t = (PERTO - dj) / (di - dj), x = PX + (BX[j] + (BX[i] - BX[j]) * t) * sp, y = PY - (BU[j] + (BU[i] - BU[j]) * t) * sp; if (ini) c.lineTo(x, y); else { c.moveTo(x, y); ini = true; } }
    if (vi) { const s = FF / di, x = PX + BX[i] * s, y = PY - BU[i] * s; if (ini) c.lineTo(x, y); else { c.moveTo(x, y); ini = true; } }
  }
  if (ini) c.closePath();
}
function segmento(c, lon1, lat1, lon2, lat2) {      // reta no chão, recortada
  let X = lon1 - cam.lon, Y = lat1 - cam.lat, x1 = X * CG - Y * SG, f1 = X * SG + Y * CG, d1 = cam.dist + f1 * CI;
  X = lon2 - cam.lon; Y = lat2 - cam.lat; let x2 = X * CG - Y * SG, f2 = X * SG + Y * CG, d2 = cam.dist + f2 * CI;
  if (d1 < PERTO && d2 < PERTO) return;
  if (d1 < PERTO) { const t = (PERTO - d1) / (d2 - d1); x1 += (x2 - x1) * t; f1 += (f2 - f1) * t; d1 = PERTO; }
  else if (d2 < PERTO) { const t = (PERTO - d2) / (d1 - d2); x2 += (x1 - x2) * t; f2 += (f1 - f2) * t; d2 = PERTO; }
  const s1 = FF / d1, s2 = FF / d2; c.moveTo(PX + x1 * s1, PY - f1 * SI * s1); c.lineTo(PX + x2 * s2, PY - f2 * SI * s2);
}
let ex = 0, ey = 0;
function elipse(lon, lat, r) {           // círculo deitado no chão: centro em qx, qy e raios na tela em ex, ey; falso se não aparece
  if (!proj(lon, lat, 0)) return false;
  ex = r * FF / qd; ey = Math.max(0.6, ex * SI * cam.dist / qd);
  return qx + ex > 0 && qx - ex < W && qy + ey > 0 && qy - ey < H;
}
function disco(c, lon, lat, r, cores) {  // disco no chão com degradê do centro para a borda
  if (!elipse(lon, lat, r)) return;
  c.save(); c.translate(qx, qy); c.scale(1, ey / ex);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, ex); for (const p of cores) g.addColorStop(p[0], p[1]);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, ex, 0, 6.2832); c.fill(); c.restore();
}
const rgb = (c, k) => 'rgb(' + Math.min(255, c[0] * k | 0) + ',' + Math.min(255, c[1] * k | 0) + ',' + Math.min(255, c[2] * k | 0) + ')';
const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - ax - dx * t, py - ay - dy * t); }

/* malhas e linhas */
const estados = [], municipios = [], regioes = []; let contorno = [], pronto = false;
const dec = (flat, q) => { const n = flat.length >> 1, a = new Float32Array(n * 2); let x = flat[0], y = flat[1]; a[0] = x / q; a[1] = y / q; for (let i = 1; i < n; i++) { x += flat[2 * i]; y += flat[2 * i + 1]; a[2 * i] = x / q; a[2 * i + 1] = y / q; } return a; };
function caixa(aneis) { const b = [999, 999, -999, -999]; for (const a of aneis) for (let i = 0; i < a.length; i += 2) { if (a[i] < b[0]) b[0] = a[i]; if (a[i] > b[2]) b[2] = a[i]; if (a[i + 1] < b[1]) b[1] = a[i + 1]; if (a[i + 1] > b[3]) b[3] = a[i + 1]; } return b; }
function dentro(f, lon, lat) {           // ponto dentro do polígono (regra par-ímpar, com furos)
  const b = f.bb; if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) return false; let c = false;
  for (const a of f.aneis) for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) { const yi = a[i + 1], yj = a[j + 1]; if ((yi > lat) !== (yj > lat) && lon < (a[j] - a[i]) * (lat - yi) / (yj - yi) + a[i]) c = !c; }
  return c;
}
function montaMapa(geo) {
  const q = geo.escala, feicao = (aneis, mais) => { const A = aneis.map(r => dec(r, q)); return Object.assign({ aneis: A, bb: caixa(A), caminho: null }, mais); };
  for (const [uf, nome, aneis] of geo.estados) estados.push(feicao(aneis, { uf, nome, sub: SUB_DE[uf] }));
  const comDc = new Set(DCS.filter(d => d.uf === 'CE').map(d => d.mun));
  for (const [id, nome, aneis] of geo.municipios) municipios.push(feicao(aneis, { id, nome, tem: comDc.has(nome) }));
  for (const [sg, nome, aneis] of geo.regioes || []) regioes.push(feicao(aneis, { sg, nome }));
  contorno = (geo.brasil || []).map(r => dec(r, q));
  pronto = true; $('#carregando').hidden = true;
}
function suave(pts, n) {                 // curva suave (Catmull-Rom) pelos pontos
  const P = [pts[0], ...pts, pts[pts.length - 1]], o = [];
  for (let i = 1; i < P.length - 2; i++) for (let j = 0; j < n; j++) {
    const u = j / n, u2 = u * u, u3 = u2 * u;
    for (let k = 0; k < 2; k++) o.push(0.5 * ((2 * P[i][k]) + (-P[i - 1][k] + P[i + 1][k]) * u + (2 * P[i - 1][k] - 5 * P[i][k] + 4 * P[i + 1][k] - P[i + 2][k]) * u2 + (-P[i - 1][k] + 3 * P[i][k] - 3 * P[i + 1][k] + P[i + 2][k]) * u3));
  }
  o.push(pts[pts.length - 1][0], pts[pts.length - 1][1]); return o;
}
function arco(p, n) { const o = []; for (let j = 0; j <= n; j++) { const u = j / n, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u; o.push(a * p[0][0] + b * p[1][0] + d * p[2][0], a * p[0][1] + b * p[1][1] + d * p[2][1]); } return o; }
function linhaDe(nome, pontos, i) {      // p: pontos no chão; s: os mesmos na tela (refeitos a cada quadro); ac: comprimento acumulado
  const p = Float32Array.from(pontos), n = p.length >> 1, ac = new Float32Array(n);
  for (let k = 1; k < n; k++) ac[k] = ac[k - 1] + Math.hypot(p[2 * k] - p[2 * k - 2], p[2 * k + 1] - p[2 * k - 1]);
  return { i, nome, p, n, ac, comp: ac[n - 1], s: new Float32Array(n * 2), fase: frac(nome + i) };
}
const linhas = LINHAS.map((l, i) => linhaDe(l[0], suave(l[1], 12), i));
const cabos = CABOS.map((c, i) => linhaDe(c[0], c[1] === 'q' ? arco(c[2], 44) : suave(c[2], 10), i));
function pontoEm(L, u) {                 // ponto a uma fração u do comprimento; devolve em qx, qy, qd
  const alvo = u * L.comp; let a = 0, b = L.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L.ac[m] <= alvo) a = m; else b = m; }
  const t = (alvo - L.ac[a]) / ((L.ac[b] - L.ac[a]) || 1);
  return proj(L.p[2 * a] + (L.p[2 * b] - L.p[2 * a]) * t, L.p[2 * a + 1] + (L.p[2 * b + 1] - L.p[2 * a + 1]) * t, 0);
}
function tracaLinha(c, L) {              // desenha a linha e guarda a projeção para o toque do mouse
  let aberto = false; const s = L.s;
  for (let k = 0; k < L.n; k++) { const ok = proj(L.p[2 * k], L.p[2 * k + 1], 0); s[2 * k] = ok ? qx : NaN; s[2 * k + 1] = qy; if (ok) { if (aberto) c.lineTo(qx, qy); else c.moveTo(qx, qy); aberto = true; } else aberto = false; }
}
function distLinha(L, x, y) { let m = 1e9; const s = L.s; for (let i = 2; i < s.length; i += 2) { if (s[i] !== s[i] || s[i - 2] !== s[i - 2]) continue; const d = distSeg(x, y, s[i - 2], s[i - 1], s[i], s[i + 1]); if (d < m) m = d; } return m; }

/* rótulos em HTML, por cima da cena */
rotulos.setAttribute('aria-hidden', 'true');
const rotSub = {}; for (const k in SUBS) { const e = document.createElement('div'); e.className = 'rot-sub'; e.innerHTML = `<b><i>${SUBS[k].nome.replace(' / ', ' /<br>')}</i></b><span></span>`; rotulos.appendChild(e); rotSub[k] = e; }
function medeSub(e) { const h = e.hidden; e.hidden = false; e.lh = e.offsetHeight || 36; e.bw = e.firstChild.firstChild.offsetWidth || 120; e.bh = e.firstChild.offsetHeight || 18; e.sw = e.lastChild.offsetWidth || 180; e.hidden = h; }
const altura = d => 0.5 + 0.0265 * carga(d);        // altura do pino, em graus (medida nos prints do original)
DCS.forEach((d, i) => {
  d.alt = 0; d.ox = 0; d.oy = 0; d.atraso = 0.25 + 0.05 * i; d.vis = false; d.temRot = false;
  d.rot = document.createElement('button'); d.rot.className = 'rot-dc'; d.rot.textContent = d.nome; d.rot.dataset.dc = d.id; d.rot.tabIndex = -1; rotulos.appendChild(d.rot);
});
function medeRotulos() {
  for (const d of DCS) { const h = d.rot.hidden; d.rot.hidden = false; d.lw = d.rot.offsetWidth || 110; d.lh = d.rot.offsetHeight || 22; d.rot.hidden = h; }
  for (const k in SUBS) medeSub(rotSub[k]);
}
function pintaRotulos() {                // o que muda com relógio e seleção
  for (const k in SUBS) { const e = rotSub[k], t = `${nf(usoSub(k).uso)} MW of data centres`; if (e.lastChild.textContent !== t) { e.lastChild.textContent = t; e.lh = 0; } }
  for (const d of DCS) { const cls = `rot-dc s-${sit(d).st}${est.sel === d.id ? ' sel' : ''}`; if (d.rot.className !== cls) d.rot.className = cls; }
}

/* estado do desenho */
let foco = null, sujoChao = true, sujoCena = true, sujoRot = true, assentando = false, quadro = 0, tAnt = 0, tInicio = -1;
let voo = null, inercia = 0, ultimoToque = -1e9, camLivre = false, arrasto = null;
let dprTeto = 2, mediaMs = 16, ultimaTroca = 0;       // se o aparelho não dá conta, a cena passa a ser desenhada com menos pontos por pixel
const ponteiro = { x: 0, y: 0, cx: 0, cy: 0, dentro: false, sujo: false };
const sujaTudo = () => { sujoChao = sujoCena = sujoRot = true; acorda(); };
const acorda = () => { if (!quadro) quadro = requestAnimationFrame(passo); };
const vivo = () => !est.pausa && !poucoMovimento.matches;
const ehFoco = (k, id) => foco !== null && foco.k === k && foco.id === id;
const escala = () => clamp(Math.pow(cam.dist / 30, 1.1), 0.02, 1);            // pinos têm tamanho fixo no mapa, como no original; só encolhem quando a câmera chega bem perto
const COR = { ok: [85, 214, 158], warn: [255, 181, 71], crit: [255, 107, 125] };
const NEUTRA = [15, 29, 48], SELECIONADO = [42, 93, 123];

function desenhaChao() {
  const c = g0; c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.fillStyle = '#050b16'; c.fillRect(0, 0, W, H);
  const hz = PY - FF * Math.tan(cam.incl);            // altura do horizonte na tela
  // grade do chão: uma linha a cada 2 graus
  c.beginPath();
  for (let lo = -150; lo <= 46; lo += 2) segmento(c, lo, -113, lo, 83);
  for (let la = -112; la <= 82; la += 2) segmento(c, -150, la, 46, la);
  c.strokeStyle = 'rgba(44,116,178,.17)'; c.lineWidth = 1; c.stroke();
  // névoa: a grade tem fim (a 98 graus do centro) e some aos poucos antes dele, sem borda dura
  const tx = SG > 0 ? (46 - cam.lon) / SG : SG < 0 ? (-150 - cam.lon) / SG : 1e9, ty = CG > 0 ? (83 - cam.lat) / CG : CG < 0 ? (-113 - cam.lat) / CG : 1e9, fim = Math.min(tx, ty);
  const yb = PY - fim * SI * FF / (cam.dist + fim * CI);                 // onde a borda da grade aparece na tela, na direção em que a câmera olha
  if (yb > -0.3 * H) {
    const n = c.createLinearGradient(0, yb, 0, yb + 0.26 * H); n.addColorStop(0, 'rgba(5,11,22,1)'); n.addColorStop(0.12, 'rgba(5,11,22,.94)'); n.addColorStop(0.5, 'rgba(5,11,22,.45)'); n.addColorStop(1, 'rgba(5,11,22,0)');
    c.fillStyle = '#050b16'; c.fillRect(0, hz - 3, W, Math.max(0, yb - hz) + 4); c.fillStyle = n; c.fillRect(0, yb, W, 0.26 * H);
  }
  if (!pronto) return;
  // estados
  const luz = 1 + 1.2 * Math.max(0, CI - 0.756);       // o plano clareia quando visto de lado, como no original
  for (const e of estados) {
    const p = new Path2D(); for (const r of e.aneis) anel(p, r); e.caminho = p;
    let cor = est.cam.sin ? SUBS[e.sub].cor : NEUTRA, k = luz;
    if (est.uf === e.uf) { cor = SELECIONADO; k = ehFoco('uf', e.uf) ? 1.12 : 1; } else if (ehFoco('uf', e.uf)) k *= 1.5; else if (est.cam.mun && e.uf === 'CE') k *= 1.3;
    c.fillStyle = rgb(cor, k); c.fill(p, 'evenodd');
  }
  c.lineJoin = 'round'; c.strokeStyle = 'rgba(72,150,186,.5)'; c.lineWidth = 0.8;
  for (const e of estados) c.stroke(e.caminho);
  // municípios do Ceará
  if (est.cam.mun) {
    for (const m of municipios) {
      const p = new Path2D(); for (const r of m.aneis) anel(p, r); m.caminho = p;
      const a = est.mun === m.nome ? 0.38 : ehFoco('mun', m.nome) ? 0.26 : m.tem ? 0.13 : 0;
      if (a) { c.fillStyle = 'rgba(79,180,255,' + a + ')'; c.fill(p, 'evenodd'); }
    }
    c.strokeStyle = 'rgba(150,212,238,.42)'; c.lineWidth = 0.6; for (const m of municipios) c.stroke(m.caminho);
    const ce = estados.find(e => e.uf === 'CE'); if (ce) { c.strokeStyle = 'rgba(150,226,250,.95)'; c.lineWidth = 1.5; c.stroke(ce.caminho); }       // o estado piloto fica destacado
    const s = municipios.find(m => m.nome === est.mun); if (s) { c.strokeStyle = '#4fb4ff'; c.lineWidth = 1.6; c.stroke(s.caminho); }
  }
  // regiões hidrográficas
  if (est.cam.rh) {
    for (const r of regioes) {
      const p = new Path2D(); for (const a of r.aneis) anel(p, a); r.caminho = p;
      c.fillStyle = 'rgba(79,180,255,' + (est.rh === r.sg ? 0.22 : ehFoco('rh', r.sg) ? 0.15 : 0.05) + ')'; c.fill(p, 'evenodd');
    }
    c.strokeStyle = 'rgba(143,227,255,.9)'; c.lineWidth = 1.2; c.setLineDash([5, 3]); for (const r of regioes) if (est.rh !== r.sg) c.stroke(r.caminho);
    c.setLineDash([]); const s = regioes.find(r => r.sg === est.rh); if (s) { c.strokeStyle = '#8fe3ff'; c.lineWidth = 2; c.stroke(s.caminho); }
  }
  // estado selecionado e contorno do país
  const sel = estados.find(e => e.uf === est.uf); if (sel) { c.strokeStyle = 'rgba(138,214,242,.95)'; c.lineWidth = 1.2; c.stroke(sel.caminho); }
  if (contorno.length) {
    const p = new Path2D(); for (const r of contorno) anel(p, r);
    c.strokeStyle = 'rgba(96,196,232,.5)'; c.lineWidth = 1; c.stroke(p);
  }
  if (est.cam.linhas && REDE) desenhaRede(c);         // rede básica real do ONS
  // estresse hídrico: halos ilustrativos
  if (est.cam.estresse) for (const e of ESTRESSE) {
    disco(c, e[1], e[2], e[3], [[0, 'rgba(255,176,72,.42)'], [0.55, 'rgba(255,128,60,.2)'], [1, 'rgba(255,128,60,0)']]);
    if (elipse(e[1], e[2], e[3] * 0.78)) { c.beginPath(); c.ellipse(qx, qy, ex, ey, 0, 0, 6.2832); c.strokeStyle = 'rgba(255,196,120,.55)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.stroke(); c.setLineDash([]); }
  }
}

function projetaDcs() {
  const esc = escala();
  for (const d of DCS) {
    d.vis = proj(d.lon, d.lat, 0); d.bx = qx; d.by = qy; d.pd = qd;
    const s = FF / (qd < PERTO ? PERTO : qd);
    d.larg = clamp(0.28 * esc * s, 2.6, 30); d.rb = Math.max(5, 0.42 * esc * s); d.rby = Math.max(1.6, d.rb * SI * cam.dist / Math.max(qd, PERTO));
    proj(d.lon, d.lat, d.alt * esc); d.tx = qx; d.ty = qy;
  }
}
function posicionaRotulos(dt) {
  for (const k in SUBS) {
    const e = rotSub[k], ok = est.cam.sin && proj(SUBS[k].rot[0], SUBS[k].rot[1], 0) && qx > -90 && qx < W + 90 && qy > -30 && qy < H + 30;
    if (ok) { e.style.transform = `translate(${qx.toFixed(1)}px,${qy.toFixed(1)}px) translate(-50%,-50%)`; e.px = qx; e.py = qy; }
    if (e.hidden === ok) e.hidden = !ok;
    if (ok && !e.lh) medeSub(e);
  }
  // data centers: o rótulo fica em cima do pino; se cobrir outro, sobe um andar e ganha uma linha de guia.
  // Quem tem pendência, está selecionado ou sob o mouse sempre aparece; os demais só quando há vaga (na página pública ou de perto)
  const perto = cam.dist < 40, todos = est.papel === 'pub', vis = [];
  for (const d of DCS) {
    const s = sit(d).st, sel = est.sel === d.id, hov = ehFoco('dc', d.id), naTela = d.vis && d.tx > pal.x0 - 30 && d.tx < pal.x1 + 30 && d.ty > pal.y0 - 6 && d.by < pal.y1 + 30;     // só rotula o que está no vão entre os painéis
    const certo = s !== 'ok' || sel || hov || cam.dist < 20 || (est.uf !== null && d.uf === est.uf) || (est.rh !== null && d.rh === est.rh) || (est.mun !== null && d.mun === est.mun && d.uf === 'CE');
    d.opc = !certo; d.temRot = naTela && (certo || todos || perto);
    if (!d.temRot) { if (!d.rot.hidden) d.rot.hidden = true; d.ox = d.oy = 0; continue; }
    d.pri = (sel ? 0 : hov ? 1 : s === 'crit' ? 2 : s === 'warn' ? 3 : certo ? 4 : 9) * 1000 - d.mw; vis.push(d);
  }
  vis.sort((a, b) => a.pri - b.pri);
  const postos = [], topo = pal.y0 + 4, livre = (x, y, w, h) => { for (const q of postos) if (x < q.x + q.w + 3 && x + w + 3 > q.x && y < q.y + q.h + 2 && y + h + 2 > q.y) return q; return null; };
  if (est.cam.redes) for (const s of sensores) if (s.tipo !== 'relato') postos.push({ x: s.sx - 8, y: s.sy - 12, w: 16, h: 18 });   // de perto, o rótulo não cobre sensor nem subestação
  const COLUNAS = [0, 1, -1, 2, -2, 3, -3];
  for (let i = 0; i < vis.length; i++) {
    const d = vis[i], w = d.lw, h = d.lh, noPalco = d.tx > pal.x0 && d.tx < pal.x1, xa = noPalco ? pal.x0 + 4 : 4, xb = Math.max(xa, (noPalco ? pal.x1 : W) - w - 4);
    const x0 = clamp(d.tx - w / 2, xa, xb), y0 = d.ty - d.larg / 2 - 8 - h; let x = x0, y = y0, achou = false;
    for (let k = 0; k < (d.opc ? 1 : COLUNAS.length) && !achou; k++) {                     // sobe na coluna do pino; sem vaga dentro do palco, tenta as colunas vizinhas
      const xc = clamp(x0 + COLUNAS[k] * (w + 8), xa, xb); if (k > 0 && Math.abs(xc - x0) < 12) continue;
      let yc = y0, q = null, n = 0; const andares = d.opc ? 2 : 16; while (n++ < andares && (q = livre(xc, yc, w, h)) !== null) yc = q.y - h - 3;
      if (q === null && livre(xc, yc, w, h) === null && (yc >= topo || y0 < topo)) { x = xc; y = yc; achou = true; }
    }
    if (d.opc && !achou) { d.temRot = false; if (!d.rot.hidden) d.rot.hidden = true; d.ox = d.oy = 0; continue; }
    if (d.rot.hidden) d.rot.hidden = false;
    postos.push({ x, y, w, h, dc: true });
    const ax = x - x0, ay = y - y0;
    if (dt === 0 || (Math.abs(ax - d.ox) < 0.4 && Math.abs(ay - d.oy) < 0.4)) { d.ox = ax; d.oy = ay; } else { const k = 1 - Math.exp(-dt / 0.09); d.ox += (ax - d.ox) * k; d.oy += (ay - d.oy) * k; assentando = true; }
    d.lx = x0 + d.ox; d.ly = y0 + d.oy;
    d.rot.style.transform = `translate(${d.lx.toFixed(1)}px,${d.ly.toFixed(1)}px)`; d.rot.style.zIndex = String(40 - i);
  }
  // a legenda do subsistema é pano de fundo: se o rótulo de um data center cobre o título, ela se apaga; se cobre só a linha de MW, some a linha
  const cobre = (x, y, w, h) => { for (const q of postos) if (q.dc && x < q.x + q.w + 4 && x + w + 4 > q.x && y < q.y + q.h + 2 && y + h + 2 > q.y) return true; return false; };
  for (const k in SUBS) {
    const e = rotSub[k]; if (e.hidden) continue;
    const y = e.py - e.lh / 2, tit = cobre(e.px - e.bw / 2, y, e.bw, e.bh), lin = tit || cobre(e.px - e.sw / 2, y + e.bh, e.sw, e.lh - e.bh), cob = tit ? 2 : lin ? 1 : 0;
    if (e.cob !== cob) { e.cob = cob; e.classList.toggle('coberto', cob === 2); e.classList.toggle('sem-linha', cob > 0); }
  }
}

function usina(c, u, t) {                // símbolos pequenos, em pé sobre o ponto
  const e = clamp(FF / u.pd / 10, 0.85, 2.4), x = u.sx, y = u.sy; c.lineCap = 'round'; c.lineJoin = 'round';
  if (ehFoco('usina', u.i)) { c.beginPath(); c.arc(x, y - 5 * e, 11 * e, 0, 6.2832); c.fillStyle = 'rgba(79,180,255,.16)'; c.fill(); c.strokeStyle = 'rgba(79,180,255,.8)'; c.lineWidth = 1; c.stroke(); }
  if (u.tipo === 'eol') {                // torre e três pás que giram
    const hy = y - 9.5 * e, r = 6.4 * e, a0 = t * 2.2 + u.fase;
    for (let passada = 0; passada < 2; passada++) {
      c.strokeStyle = passada ? '#e3f2ff' : '#050b16'; c.lineWidth = passada ? 1.4 : 3.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x, hy);
      for (let k = 0; k < 3; k++) { const a = a0 + k * 2.0944; c.moveTo(x, hy); c.lineTo(x + Math.cos(a) * r, hy + Math.sin(a) * r); }
      c.stroke();
    }
  } else if (u.tipo === 'sol') {         // painel inclinado
    const w = 6.6 * e, h = 5.4 * e, k = 2.4 * e, yb = y - 0.5 * e;
    c.beginPath(); c.moveTo(x - w + k, yb - h); c.lineTo(x + w + k, yb - h); c.lineTo(x + w - k, yb); c.lineTo(x - w - k, yb); c.closePath();
    c.fillStyle = '#ffd98a'; c.strokeStyle = '#050b16'; c.lineWidth = 1.3; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + k, yb - h); c.lineTo(x - k, yb); c.moveTo(x - w, yb - h / 2); c.lineTo(x + w, yb - h / 2); c.strokeStyle = 'rgba(5,11,22,.55)'; c.lineWidth = 0.9; c.stroke();
  } else {                               // hidrelétrica: gota
    const r = 4.4 * e, yc = y - r * 0.9;
    c.beginPath(); c.moveTo(x, yc - r * 2.1); c.bezierCurveTo(x + r * 1.5, yc - r * 0.4, x + r, yc + r * 0.9, x, yc + r * 0.9); c.bezierCurveTo(x - r, yc + r * 0.9, x - r * 1.5, yc - r * 0.4, x, yc - r * 2.1);
    c.fillStyle = '#7fd0ff'; c.strokeStyle = '#050b16'; c.lineWidth = 1.3; c.fill(); c.stroke();
  }
}
function desenhaCena(t) {                // t em segundos; parado quando a animação está em pausa
  const c = g1; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
  const esc = escala(); c.lineCap = 'round'; c.lineJoin = 'round';
  // grandes linhas de transmissão: traço que corre do Norte e do Nordeste para o Sudeste
  if (est.cam.linhas && REDE) fluxoRede(c, t);
  if (est.cam.linhas && !REDE) for (const L of linhas) {
    const f = ehFoco('linha', L.i) || (est.info !== null && est.info.k === 'linha' && est.info.id === L.i);
    c.beginPath(); tracaLinha(c, L); c.setLineDash([3, 4]); c.lineDashOffset = -t * 12; c.strokeStyle = f ? 'rgba(170,238,255,.95)' : 'rgba(168,214,240,.42)'; c.lineWidth = f ? 1.8 : 1; c.stroke(); c.setLineDash([]);
    if (t > 0) { const u = (t * 3.6 / L.comp + L.fase) % 1; if (pontoEm(L, u)) { c.fillStyle = 'rgba(150,232,255,.2)'; c.beginPath(); c.arc(qx, qy, 3.6, 0, 6.2832); c.fill(); c.fillStyle = '#d6f6ff'; c.beginPath(); c.arc(qx, qy, 1.5, 0, 6.2832); c.fill(); } }
  }
  // cabos submarinos: pontos que saem da costa
  if (est.cam.cabos) {
    for (const L of cabos) {
      const f = ehFoco('cabo', L.i) || (est.info !== null && est.info.k === 'cabo' && est.info.id === L.i);
      c.beginPath(); tracaLinha(c, L); c.setLineDash([0.1, 4.4]); c.lineDashOffset = -t * 7; c.strokeStyle = f ? 'rgba(226,200,255,1)' : 'rgba(176,132,244,.62)'; c.lineWidth = f ? 2.2 : 1.3; c.stroke(); c.setLineDash([]);
      if (t > 0) { const u = (t * 3 / L.comp + L.fase) % 1; if (pontoEm(L, u)) { c.fillStyle = 'rgba(190,150,255,.22)'; c.beginPath(); c.arc(qx, qy, 4, 0, 6.2832); c.fill(); c.fillStyle = '#ead9ff'; c.beginPath(); c.arc(qx, qy, 1.7, 0, 6.2832); c.fill(); } }
      if (L.i < 4 && proj(L.p[2 * L.n - 2], L.p[2 * L.n - 1], 0)) { c.fillStyle = '#b98cff'; c.beginPath(); c.arc(qx, qy, 2.2, 0, 6.2832); c.fill(); }
    }
    for (const p of PONTAS) if (proj(p[1], p[2], 0)) { c.fillStyle = '#050b16'; c.strokeStyle = '#cdb4f8'; c.lineWidth = 1.2; c.beginPath(); c.arc(qx, qy, 2.4, 0, 6.2832); c.fill(); c.stroke(); }
  }
  // usinas renováveis
  if (est.cam.usinas) {
    for (const u of USINAS) { u.vis = proj(u.lon, u.lat, 0) && qx > -30 && qx < W + 30 && qy > -10 && qy < H + 40; u.sx = qx; u.sy = qy; u.pd = qd; }
    for (const u of USINAS.filter(u => u.vis).sort((a, b) => b.pd - a.pd)) usina(c, u, t);
  }
  // calor no entorno, visto de satélite: halo em volta de cada data center
  if (est.cam.calor) for (const d of DCS) {
    const k = calor(d), r = (0.55 + 0.24 * k) * clamp(Math.pow(cam.dist / 40, 0.6), 0.3, 1) * (1 + 0.05 * Math.sin(t * 1.7 + d.fase));
    disco(c, d.lon, d.lat, r, [[0, 'rgba(255,88,52,.55)'], [0.45, 'rgba(255,150,64,.26)'], [1, 'rgba(255,150,64,0)']]);
  }
  if (est.cam.acudes && ACUDES) desenhaAcudes(c);
  if (est.cam.registro && INV) desenhaInventario(c);
  if (est.cam.redes) desenhaSensores(c, t); else sensores = [];
  // pinos dos data centers, os de trás primeiro
  const ord = DCS.filter(d => d.vis && d.bx > -80 && d.bx < W + 80).sort((a, b) => b.pd - a.pd);
  for (const d of ord) {
    const st = sit(d).st, cor = COR[st], sel = est.sel === d.id, hov = ehFoco('dc', d.id);
    // base
    if (st !== 'ok' || sel || hov) { c.beginPath(); c.ellipse(d.bx, d.by, d.rb, d.rby, 0, 0, 6.2832); c.strokeStyle = rgba(cor, 0.8); c.lineWidth = sel || hov ? 1.8 : 1.1; c.stroke(); }
    if (sel) { c.beginPath(); c.ellipse(d.bx, d.by, d.rb * 1.7, d.rby * 1.7, 0, 0, 6.2832); c.strokeStyle = 'rgba(79,180,255,.9)'; c.lineWidth = 1.4; c.stroke(); }
    if (st !== 'ok') for (let k = 0, n = st === 'crit' ? 2 : 1; k < n; k++) {          // pulso das pendências
      if (t <= 0) break; const u = (t * (st === 'crit' ? 0.8 : 0.5) + d.fase + k * 0.5) % 1, r = 1 + 1.9 * u;
      c.beginPath(); c.ellipse(d.bx, d.by, d.rb * r, d.rby * r, 0, 0, 6.2832); c.strokeStyle = rgba(cor, (0.6 * (1 - u)).toFixed(3)); c.lineWidth = 1.1; c.stroke();
    }
    // haste
    const g = c.createLinearGradient(d.bx, d.by, d.tx, d.ty); g.addColorStop(0, rgb(cor, 0.55)); g.addColorStop(1, rgb(cor, hov ? 1.15 : 1));
    c.strokeStyle = g; c.lineWidth = d.larg; c.beginPath(); c.moveTo(d.bx, d.by); c.lineTo(d.tx, d.ty); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = Math.max(0.8, d.larg * 0.26); c.beginPath(); c.moveTo(d.bx - d.larg * 0.2, d.by); c.lineTo(d.tx - d.larg * 0.2, d.ty); c.stroke();
    // topo
    if (sel || hov) { c.fillStyle = rgba(cor, 0.22); c.beginPath(); c.arc(d.tx, d.ty, d.larg * 0.5 + 3.5, 0, 6.2832); c.fill(); }
    c.fillStyle = rgb([cor[0] * 0.6 + 102, cor[1] * 0.6 + 102, cor[2] * 0.6 + 102], 1); c.beginPath(); c.arc(d.tx, d.ty, d.larg * 0.5, 0, 6.2832); c.fill();
  }
  // linhas de guia dos rótulos que subiram de andar
  c.strokeStyle = 'rgba(196,210,228,.6)'; c.lineWidth = 1; c.beginPath();
  for (const d of ord) if (d.temRot && (d.oy < -5 || Math.abs(d.ox) > 5)) {
    c.moveTo(d.tx, d.ty - d.larg / 2 - 2); c.lineTo(clamp(d.tx, d.lx + 8, d.lx + d.lw - 8), d.ly + d.lh);
  }
  c.stroke();
  if (est.cam.casos) desenhaCasos(c);              // casos públicos por cima dos pinos: o losango é pequeno e não pode sumir
  if (est.cam.redes) desenhaEtiquetas(c);
  if (est.cam.inventario) desenhaRegistro(c, t);
  if (est.cam.satelites) desenhaSatelites(c, t);
}

/* quem está sob o ponteiro: data center, usina, cabo, linha, município, região ou estado */
function alvoEm(x, y) {
  const alto = alvoAlto(x, y); if (alto) return alto;
  if (est.cam.casos) { const a = alvoCaso(x, y); if (a) return a; }      // o losango vem antes dos pinos, que podem cobri-lo na vista do país
  let m = null;
  for (const d of DCS) if (d.vis && distSeg(x, y, d.bx, d.by, d.tx, d.ty) <= Math.max(7, d.larg / 2 + 4) && (m === null || d.pd < m.pd)) m = d;
  if (m) return { k: 'dc', id: m.id };
  if (est.cam.usinas) for (const u of USINAS) if (u.vis && Math.hypot(x - u.sx, y - (u.sy - 5)) <= 12) return { k: 'usina', id: u.i };
  if (est.cam.cabos) for (const L of cabos) if (distLinha(L, x, y) <= 6) return { k: 'cabo', id: L.i };
  if (est.cam.acudes && ACUDES) { const a = alvoAcude(x, y); if (a) return a; }
  if (est.cam.registro && INV) { const a = alvoInventario(x, y); if (a) return a; }
  if (est.cam.linhas && REDE) { const r = alvoRede(x, y); if (r) return r; }
  if (est.cam.linhas && !REDE) for (const L of linhas) if (distLinha(L, x, y) <= 6) return { k: 'linha', id: L.i };
  const g = noChao(x, y); if (!g) return null;
  if (est.cam.mun) for (const f of municipios) if (dentro(f, g[0], g[1])) return { k: 'mun', id: f.nome, g };
  if (est.cam.rh) for (const f of regioes) if (dentro(f, g[0], g[1])) return { k: 'rh', id: f.sg, g };
  for (const f of estados) if (dentro(f, g[0], g[1])) return { k: 'uf', id: f.uf, g };
  return null;
}

/* câmera: voos, vistas prontas e enquadramento */
const menorGiro = a => Math.atan2(Math.sin(a), Math.cos(a));
function limitaAlvo() { cam.lon = clamp(cam.lon, -84, -24); cam.lat = clamp(cam.lat, -42, 14); }
function voa(dest, ms) {
  const a = { lon: cam.lon, lat: cam.lat, dist: cam.dist, giro: cam.giro, incl: cam.incl };
  const b = { lon: dest.lon != null ? dest.lon : a.lon, lat: dest.lat != null ? dest.lat : a.lat, dist: clamp(dest.dist != null ? dest.dist : a.dist, D_MIN, D_MAX),
    giro: dest.giro != null ? a.giro + menorGiro(dest.giro - a.giro) : a.giro, incl: clamp(dest.incl != null ? dest.incl : a.incl, INCL_MIN, INCL_MAX) };
  inercia = 0;
  if (!(ms > 0) || poucoMovimento.matches) { Object.assign(cam, b); cam.giro = menorGiro(cam.giro); voo = null; limitaAlvo(); sujaTudo(); return; }
  voo = { a, b, t0: performance.now(), ms }; acorda();
}
function distVista(v) {                 // distância que enquadra a vista: pela altura da tela, sem deixar a área sair do palco
  const f = estreito ? 0.78 : 1, m = estreito ? 0.88 : 1;                              // no celular a tela é só o palco: enquadra mais justo
  const K = Math.min(H / (v.alt * f), (pal.y1 - pal.y0) / (v.alt * 0.6), (PX - pal.x0) / (v.o * m), (pal.x1 - PX) / (v.l * m)); return clamp(FF / Math.max(K, 1.5), D_MIN, D_MAX);
}
function irPara(nome, ms) { est.vista = nome; camLivre = false; const v = VISTAS[nome]; voa({ lon: v.lon, lat: v.lat, dist: distVista(v), giro: GIRO0, incl: INCL0 }, ms == null ? 900 : ms); }
function soltaCamera() { camLivre = true; $('#dica3d').classList.add('visto'); }
function enquadra(bb, folga) {           // leva a câmera até uma caixa (lon, lat), sem mexer no giro
  const w = bb[2] - bb[0], h = bb[3] - bb[1];
  soltaCamera(); voa({ lon: (bb[0] + bb[2]) / 2, lat: (bb[1] + bb[3]) / 2, dist: distVista({ alt: Math.max(h * 1.5 + folga * 1.4, w * 0.7, folga * 3), o: w * 0.62 + folga * 0.5, l: w * 0.62 + folga * 0.5 }), incl: 46 * RAD }, 900);
}
function mostraDc(d) {                   // traz para o palco o data center que ficou fora dele
  preparaCam(); if (proj(d.lon, d.lat, 0) && qx > pal.x0 + 40 && qx < pal.x1 - 40 && qy > pal.y0 + 90 && qy < pal.y1 - 30) return;
  soltaCamera(); voa({ lon: d.lon, lat: d.lat, dist: Math.min(cam.dist, 60) }, 700);
}
function gira(s) { soltaCamera(); voa({ giro: (voo ? voo.b.giro : cam.giro) + s * 15 * RAD }, 260); }
function inclina(s) { soltaCamera(); voa({ incl: (voo ? voo.b.incl : cam.incl) + s * 9 * RAD }, 260); }
function aproxima(f) { soltaCamera(); voa({ dist: (voo ? voo.b.dist : cam.dist) * f }, 260); }
function desliza(dx, dy) {               // move o alvo, em passos da tela
  const p = cam.dist * 0.12, lon = cam.lon + (dx * CG + dy * SG) * p, lat = cam.lat + (-dx * SG + dy * CG) * p;
  soltaCamera(); voa({ lon: clamp(lon, -84, -24), lat: clamp(lat, -42, 14) }, 220);
}
function zoomEm(x, y, fator) {           // aproxima mantendo sob o ponteiro o mesmo ponto do chão
  const g = noChao(x, y); voo = null; cam.dist = clamp(cam.dist * fator, D_MIN, D_MAX);
  if (g) { const h = noChao(x, y); if (h) { cam.lon += g[0] - h[0]; cam.lat += g[1] - h[1]; } }
  limitaAlvo(); soltaCamera(); sujaTudo();
}

/* laço de desenho */
function passo(agora) {
  quadro = 0; if (tInicio === -1) tInicio = agora;
  const bruto = agora - tAnt, dt = Math.min(0.05, Math.max(0.001, bruto / 1000)); tAnt = agora; let mexeu = false;
  if (voo) {
    const u = clamp((agora - voo.t0) / voo.ms, 0, 1), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, a = voo.a, b = voo.b;
    cam.lon = a.lon + (b.lon - a.lon) * e; cam.lat = a.lat + (b.lat - a.lat) * e; cam.dist = a.dist * Math.pow(b.dist / a.dist, e); cam.giro = a.giro + (b.giro - a.giro) * e; cam.incl = a.incl + (b.incl - a.incl) * e;
    if (u >= 1) { voo = null; cam.giro = menorGiro(cam.giro); } mexeu = true;
  } else if (!arrasto) {
    if (Math.abs(inercia) > 0.002) { cam.giro += inercia * dt; inercia *= Math.exp(-dt / 0.3); mexeu = true; } else inercia = 0;
    if (est.giro && agora - ultimoToque > 1500) { cam.giro += 0.075 * dt; mexeu = true; }
  }
  if (mexeu) {
    sujoChao = sujoCena = sujoRot = true; if (ponteiro.dentro) ponteiro.sujo = true;
    if (bruto < 250) mediaMs = mediaMs * 0.9 + Math.min(bruto, 60) * 0.1;       // um engasgo isolado não conta; só lentidão sustentada
    if (mediaMs > 30 && DPR > 1 && agora - ultimaTroca > 1200) { dprTeto = Math.max(1, DPR * 0.75); ultimaTroca = agora; mediaMs = 18; mede(); }
  }
  // os pinos crescem até a altura da carga
  let cresce = false; const idade = (agora - tInicio) / 1000;
  for (const d of DCS) { const alvo = idade < d.atraso && vivo() ? 0 : altura(d); if (Math.abs(alvo - d.alt) > 0.004) { d.alt = poucoMovimento.matches ? alvo : d.alt + (alvo - d.alt) * (1 - Math.exp(-dt / 0.2)); cresce = true; } else d.alt = alvo; }
  if (cresce || (idade < 1.5 && vivo())) sujoCena = sujoRot = true;
  preparaCam();
  const anima = vivo();
  if (sujoCena || sujoRot || anima) projetaDcs();
  if (ponteiro.sujo) { ponteiro.sujo = false; atualizaFoco(); }
  if (sujoRot || assentando) { assentando = false; sujoRot = false; posicionaRotulos(dt); sujoCena = true; }
  if (sujoChao) { sujoChao = false; desenhaChao(); }
  if (sujoCena || anima) { sujoCena = false; desenhaCena(anima ? agora / 1000 : 0); }
  if (anima || voo || mexeu || cresce || assentando || est.giro || idade < 1.6) acorda();
}
function assenta() {                     // termina na hora voos, crescimentos e deslizes (para capturas e testes)
  if (voo) { Object.assign(cam, voo.b); cam.giro = menorGiro(cam.giro); voo = null; } inercia = 0; tInicio = -2e9;
  for (const d of DCS) d.alt = altura(d);
  preparaCam(); projetaDcs(); if (ponteiro.sujo) { ponteiro.sujo = false; atualizaFoco(); }
  assentando = false; posicionaRotulos(0); desenhaChao(); desenhaCena(vivo() ? performance.now() / 1000 : 0); sujoChao = sujoCena = sujoRot = false; acorda();
}
let rotPequeno = null;
function mede() {
  const r = cvCena.getBoundingClientRect(), rp = palco.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return;
  W = r.width; H = r.height; estreito = matchMedia('(max-width: 900px)').matches;
  DPR = Math.min(window.devicePixelRatio || 1, dprTeto); if (W * H * DPR * DPR > 5.2e6) DPR = Math.sqrt(5.2e6 / (W * H));
  for (const cv of [cvChao, cvCena]) { const w = Math.round(W * DPR), h = Math.round(H * DPR); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  PY = H / 2 - (estreito ? 8 : 0); FF = FOCO * H;
  pal = { x0: rp.left - r.left, y0: rp.top - r.top, x1: rp.right - r.left, y1: rp.bottom - r.top };
  // o centro da câmera é o centro da tela, como no original; só se desloca quando o Brasil não caberia no vão entre os painéis
  const v0 = VISTAS.br, K0 = H / (v0.alt * (estreito ? 0.78 : 1)), mg = estreito ? 0.88 : 1, xa = pal.x0 + v0.o * mg * K0, xb = pal.x1 - v0.l * mg * K0;
  PX = xa <= xb ? clamp(W / 2, xa, xb) : pal.x0 + (pal.x1 - pal.x0) * v0.o / (v0.o + v0.l);
  const pq = matchMedia('(max-width: 560px)').matches; if (pq !== rotPequeno) { rotPequeno = pq; medeRotulos(); }
  if (!camLivre) { const v = VISTAS[est.vista], d = distVista(v); if (voo) voo.b.dist = d; else cam.dist = d; }
  sujaTudo();
}

