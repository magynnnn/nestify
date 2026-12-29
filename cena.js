// Motor de desenho da fachada de exemplo: tudo é desenhado em canvas 2D, sem imagens.
// Medidas em centímetros. Uma única lista de peças alimenta 3D, planificação, nesting e corte.
const Cena = (() => {
  const LIME = '#cdf407', CORAL = [255, 88, 52], GRAF = [62, 68, 74];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const suave = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const sai = x => 1 - Math.pow(1 - x, 3);
  const passo = (t, a, b) => suave(seg(t, a, b));
  const quadros = (t, k) => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const A = k[i], B = k[i + 1], q = passo(t, A[0], B[0]); return A.slice(1).map((v, j) => lerp(v, B[j + 1], q)); };

  // ---------- peças ----------
  const PECAS = [];
  const ret = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const add = (id, nome, cor, luz, w, h, q, flat, dir) => PECAS.push({ id, nome, cor, luz, w, h, q, flat, dir, i: PECAS.length });
  for (let i = 0; i < 6; i++) {
    const a = -435 + 145 * i, b = a + 145, fx = 50 + 145 * i;
    add('T', 'Testeira', CORAL, 1, 145, 130, [[a, 400, 50], [b, 400, 50], [b, 270, 50], [a, 270, 50]], ret(fx, 50, 145, 130), [0, 0, 1]);
    add('S', 'Tampa superior', CORAL, 1.18, 145, 50, [[a, 400, 0], [b, 400, 0], [b, 400, 50], [a, 400, 50]], ret(fx, 0, 145, 50), [0, 1, 0]);
    add('I', 'Fundo', CORAL, .42, 145, 50, [[a, 270, 50], [b, 270, 50], [b, 270, 0], [a, 270, 0]], ret(fx, 180, 145, 50), [0, -1, 0]);
  }
  add('L', 'Lateral', CORAL, .66, 50, 130, [[-435, 400, 0], [-435, 400, 50], [-435, 270, 50], [-435, 270, 0]], ret(0, 50, 50, 130), [-1, 0, 0]);
  const v = (id, nome, luz, w, h, q, flat, dir) => add(id, nome, GRAF, luz, w, h, q, flat, dir);
  v('C', 'Coluna', .62, 40, 270, [[-435, 270, 0], [-435, 270, 40], [-435, 0, 40], [-435, 0, 0]], ret(0, 280, 40, 270), [-1, 0, 0]);
  v('C', 'Coluna', 1, 60, 270, [[-435, 270, 40], [-375, 270, 40], [-375, 0, 40], [-435, 0, 40]], ret(40, 280, 60, 270), [0, 0, 1]);
  v('C', 'Coluna', .72, 40, 270, [[-375, 270, 40], [-375, 270, 0], [-375, 0, 0], [-375, 0, 40]], ret(100, 280, 40, 270), [1, 0, 0]);
  // a torre é planificada deitada
  const deita = (a, b, w, h) => ret(a, b, w, h).map(([x, y]) => [330 + y, 295 + 225 - x]);
  [[480, 240, 70], [240, 0, 310]].forEach(([y1, y0, b]) => {
    v('P', 'Torre', .66, 70, 240, [[435, y1, 0], [435, y1, 70], [435, y0, 70], [435, y0, 0]], deita(0, b, 70, 240), [-1, 0, 0]);
    v('P', 'Torre', 1, 85, 240, [[435, y1, 70], [520, y1, 70], [520, y0, 70], [435, y0, 70]], deita(70, b, 85, 240), [0, 0, 1]);
    v('P', 'Torre', .72, 70, 240, [[520, y1, 70], [520, y1, 0], [520, y0, 0], [520, y0, 70]], deita(155, b, 70, 240), [1, 0, 0]);
  });
  v('P', 'Topo da torre', 1.25, 85, 70, [[435, 480, 0], [520, 480, 0], [520, 480, 70], [435, 480, 70]], deita(70, 0, 85, 70), [0, 1, 0]);
  const FW = 920, FH = 550;

  // ---------- nesting: retângulos máximos em chapas de 150 x 500 cm ----------
  const CH = { w: 150, h: 500, folga: 1.5 }, chapas = [];
  (() => {
    const novo = k => { const c = { cor: k, livres: [[0, 0, CH.w + CH.folga, CH.h + CH.folga]], pecas: [] }; chapas.push(c); return c; };
    const ordem = [...PECAS].sort((a, b) => (a.cor === GRAF) - (b.cor === GRAF) || b.w * b.h - a.w * a.h);
    for (const p of ordem) {
      const acha = c => { let m = null; for (const [x, y, w, h] of c.livres) for (const g of [0, 1]) { const pw = (g ? p.h : p.w) + CH.folga, ph = (g ? p.w : p.h) + CH.folga; if (pw <= w && ph <= h) { const s = Math.min(w - pw, h - ph); if (!m || s < m.s) m = { x, y, pw, ph, g, s }; } } return m; };
      let c = chapas.find(c => c.cor === p.cor && acha(c)) || novo(p.cor); const m = acha(c);
      p.nest = { c: chapas.indexOf(c), x: m.x, y: m.y, w: m.pw - CH.folga, h: m.ph - CH.folga, g: m.g }; c.pecas.push(p);
      const out = [];
      for (const [x, y, w, h] of c.livres) {
        if (m.x >= x + w || m.x + m.pw <= x || m.y >= y + h || m.y + m.ph <= y) { out.push([x, y, w, h]); continue; }
        if (m.x > x) out.push([x, y, m.x - x, h]); if (m.x + m.pw < x + w) out.push([m.x + m.pw, y, x + w - m.x - m.pw, h]);
        if (m.y > y) out.push([x, y, w, m.y - y]); if (m.y + m.ph < y + h) out.push([x, m.y + m.ph, w, y + h - m.y - m.ph]);
      }
      c.livres = out.filter((a, i) => !out.some((b, j) => i !== j && b[0] <= a[0] && b[1] <= a[1] && b[0] + b[2] >= a[0] + a[2] && b[1] + b[3] >= a[1] + a[3] && (j < i || b.join() !== a.join())));
    }
  })();
  const AREA = PECAS.reduce((s, p) => s + p.w * p.h, 0);
  const DADOS = { pecas: PECAS.length, chapas: chapas.length, uso: AREA / (chapas.length * CH.w * CH.h) * 100, area: AREA / 1e4 };
  const gira = (q, g) => g ? [q[1], q[2], q[3], q[0]] : q;
  const nestLocal = p => gira(ret(p.nest.x, p.nest.y, p.nest.w, p.nest.h), p.nest.g);

  // ---------- letreiro: traços da marca de exemplo ----------
  const arco = (cx, cy, r, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
  const GL = {
    A: [72, [[[0, 100], [36, 0], [72, 100]], [[13, 66], [59, 66]]]],
    U: [66, [[[0, 0], ...arco(33, 67, 33, 180, 0), [66, 0]]]],
    R: [62, [[[0, 100], [0, 0], ...arco(34, 28, 28, -90, 90), [0, 56]], [[32, 56], [62, 100]]]],
    O: [100, [arco(50, 50, 50, -90, 270, 40)]]
  };
  const LETRAS = [];
  (() => {
    const s = .78, topo = 335 + 50 * s; let x = 0;
    const larg = 118 + 46 + ['A', 'U', 'R', 'O', 'R', 'A'].reduce((a, k) => a + GL[k][0] + 28, -28), x0 = -larg * s / 2;
    const poe = (tr, w) => { LETRAS.push({ tr: tr.map(t => t.map(([u, w]) => [x0 + (x + u) * s, topo - w * s])), s }); x += w; };
    // sol nascente
    poe([arco(59, 88, 27, 180, 360), [[0, 100], [118, 100]], ...[-90, -135, -45, -172, -8].map(a => { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180); return [[59 + 44 * c, 84 + 44 * n], [59 + 62 * c, 84 + 62 * n]]; })], 118 + 46);
    for (const k of 'AURORA') poe(GL[k][1], GL[k][0] + 28);
  })();
  const TRACO = 11.5;

  // ---------- câmera ----------
  const PERTO = 14;
  function projeta(f, cx, cy, [yaw, pit, dist, tx, ty, tz]) {
    const a = yaw * Math.PI / 180, b = pit * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    // cada ponto guarda também a posição no espaço da câmera, usada no recorte
    const P = p => { const x = p[0] - tx, y = p[1] - ty, z = p[2] - tz, x1 = x * ca - z * sa, z1 = x * sa + z * ca, y2 = y * cb - z1 * sb, r = dist - (y * sb + z1 * cb), d = Math.max(PERTO, r); return [cx + f * x1 / d, cy - f * y2 / d, d, x1, y2, r, P]; };
    P.solta = (x, y, r) => [cx + f * x / r, cy - f * y / r, r, x, y, r, P];
    P.esc = p => f / P(p)[2]; P.olho = [tx + dist * cb * sa, ty + dist * sb, tz + dist * cb * ca]; return P;
  }
  const foco = (W, H, larg = 1060, alt = 560) => 1700 * Math.min(.86 * W / larg, .62 * H / alt);
  const camera = (W, H, cam, cx, cy, larg, alt) => projeta(foco(W, H, larg, alt), cx, cy, cam);
  const corta = (p, q) => { const k = (PERTO - p[5]) / (q[5] - p[5]); return p[6].solta(lerp(p[3], q[3], k), lerp(p[4], q[4], k), PERTO); };
  // recorta um polígono que passa por trás da câmera
  function recorta(q) {
    if (!q[0] || !q[0][6] || q.every(p => p[5] >= PERTO)) return q;
    const o = []; q.forEach((p, i) => { const n = q[(i + 1) % q.length], a = p[5] >= PERTO, b = n[5] >= PERTO; if (a) o.push(p); if (a !== b) o.push(corta(p, n)); }); return o;
  }
  const cor = (c, k, a = 1) => `rgba(${c.map(x => Math.round(clamp(x * k, 0, 255))).join()},${a})`;
  const traca = (c, q) => { c.beginPath(); if (q[0] && q[0][6] && q.some(p => p[5] < PERTO)) { for (let i = 1; i < q.length; i++) { let a = q[i - 1], b = q[i]; if (a[5] < PERTO && b[5] < PERTO) continue; if (a[5] < PERTO) a = corta(a, b); else if (b[5] < PERTO) b = corta(b, a); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } return; } q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
  const poli = (c, q, f, s, lw = 1) => { q = recorta(q); if (q.length < 3) return; traca(c, q); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } };
  const area = p => (q => q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0))(recorta(p));
  const mistura = (a, b, m, sobe = 0) => a.map((p, i) => [lerp(p[0], b[i][0], m), lerp(p[1], b[i][1], m) - Math.sin(m * Math.PI) * sobe]);
  const halo = (c, x, y, r, cr, a) => { if (r <= 0 || a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${cr},${a})`); g.addColorStop(.5, `rgba(${cr},${a * .28})`); g.addColorStop(1, `rgba(${cr},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };

  // chapa pintada com um brilho leve e a junta aparente
  function chapa(c, q, p, k, a, borda, lw = 1) {
    c.globalAlpha = a; const g = c.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1] + .01);
    g.addColorStop(0, cor(p.cor, k * 1.12)); g.addColorStop(.55, cor(p.cor, k * .96)); g.addColorStop(1, cor(p.cor, k * .8));
    poli(c, q, g, borda, lw); c.globalAlpha = 1;
  }
  function letreiro(c, P, { a = 1, desenho = 1, cheio = 1, luz = () => 0, nos = 0, claro = 0, espelho = 0 }) {
    if (a <= 0) return;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    LETRAS.forEach((l, i) => {
      const pt = P([l.tr[0][0][0], 335, 60]); if (pt[5] < 60) return;
      const e = P.esc([l.tr[0][0][0], 335, 56]), lz = luz(i), w = TRACO * e, em = z => l.tr.map(t => t.map(([x, y]) => P([x, y, z])));
      if (cheio > 0) {
        c.globalAlpha = a * cheio;
        for (let k = 0; k <= 5; k++) { c.strokeStyle = cor([150, 156, 160], lerp(.35, .62, k / 5) * (1 + lz * .7)); c.lineWidth = w; em(51 + k * 1.7).forEach(t => { traca(c, t); c.stroke(); }); }
        const face = em(60);
        c.strokeStyle = lz > 0 ? cor([255, lerp(236, 246, lz), lerp(228, 226, lz)], lerp(.5, 1, lz)) : '#f3f4ee'; c.lineWidth = w; face.forEach(t => { traca(c, t); c.stroke(); });
        if (lz > 0) { c.globalCompositeOperation = 'lighter'; (espelho ? [[3, .06], [1.8, .12]] : Array.from({ length: 14 }, (_, k) => [6.4 - k * .4, .012 + k * .0022])).forEach(([m, o]) => { c.globalAlpha = a * lz * o; c.strokeStyle = 'rgb(255,186,112)'; c.lineWidth = w * m; face.forEach(t => { traca(c, t); c.stroke(); }); }); c.globalCompositeOperation = 'source-over'; }
      }
      const d = clamp(desenho * (LETRAS.length + 1.5) / 2.5 - i / 2.5);
      if (cheio < 1 && d > 0) {
        c.globalAlpha = a * (1 - cheio * .9); c.strokeStyle = claro ? '#6d8600' : LIME; c.lineWidth = Math.max(1.6, w * .16);
        em(60).forEach(t => { const n = t.reduce((s, p, j) => j ? s + Math.hypot(p[0] - t[j - 1][0], p[1] - t[j - 1][1]) : 0, 0); c.setLineDash([n * d, n * 2]); traca(c, t); c.stroke(); }); c.setLineDash([]);
        if (nos > 0) l.tr.forEach(t => { const pts = t.length < 8 ? t : t.filter((_, j) => j % Math.ceil(t.length / 4) === 0 || j === t.length - 1); pts.forEach((p, j) => { if (j / pts.length > d) return; const [x, y] = P([p[0], p[1], 60]), r = Math.max(2.6, w * .22); c.globalAlpha = a * nos; c.fillStyle = '#0b0e07'; c.strokeStyle = LIME; c.lineWidth = Math.max(1.2, r * .4); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.strokeRect(x - r, y - r, 2 * r, 2 * r); }); });
      }
    });
    c.restore();
  }
  function caixa(c, P, x0, x1, y0, y1, z0, z1, k) {
    const V = (x, y, z) => P([x, y, z]);
    [[[V(x0, y1, z1), V(x1, y1, z1), V(x1, y0, z1), V(x0, y0, z1)], 1], [[V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1)], 1.35], [[V(x1, y1, z1), V(x1, y1, z0), V(x1, y0, z0), V(x1, y0, z1)], .62], [[V(x0, y1, z0), V(x0, y1, z1), V(x0, y0, z1), V(x0, y0, z0)], .62]]
      .forEach(([q, m]) => { if (area(q) > 0) poli(c, q, cor(k, m), 'rgba(0,0,0,.45)', .8); });
  }

  // ---------- rua à noite ----------
  // a tela na parede do fundo: um portal para a primeira cena do processo
  const TELA = { x: 82, y: 160, w: 212, h: 128, z: -556, s: 150 / 1010 };
  const naTela = P => { const T = TELA, M = p => P([T.x + p[0] * T.s, T.y + (p[1] - 335) * T.s, T.z + (p[2] - 60) * T.s]); M.esc = p => P.esc([T.x + p[0] * T.s, T.y, T.z]) * T.s; return M; };
  const roda = (P, x, y, z, r, n = 22) => Array.from({ length: n }, (_, i) => P([x + r * Math.cos(i / n * 6.2832), y, z + r * Math.sin(i / n * 6.2832)]));
  function folhas(c, P, x, y, z, h, cores) { const b = P([x, y, z]); if (b[5] < 40) return; const e = P.esc([x, y, z]); c.lineCap = 'round'; for (let i = 0; i < 11; i++) { const g = (i - 5) / 5, t = P([x + g * h * .62, y + h * (1 - .45 * g * g) * (i % 2 ? 1 : .78), z]); c.strokeStyle = cores[i % cores.length]; c.lineWidth = h * .11 * e; c.beginPath(); c.moveTo(b[0], b[1]); c.quadraticCurveTo(b[0] + (t[0] - b[0]) * .2, t[1] + (b[1] - t[1]) * .25, t[0], t[1]); c.stroke(); } }
  function mesa(c, P, x, z) {
    const e = P([x, 74, z]); if (e[5] < 60) return; const w = P.esc([x, 74, z]); c.lineCap = 'butt';
    const pe = (x, y, z, r, lw) => { traca(c, [P([x, 0, z]), P([x, y, z])]); c.strokeStyle = '#1d100a'; c.lineWidth = lw * w; c.stroke(); poli(c, roda(P, x, 1, z, r), '#1d100a'); };
    pe(x, 74, z, 20, 5); poli(c, roda(P, x, 71, z, 38), '#4d2512'); poli(c, roda(P, x, 75, z, 38), '#f0bd80');
    for (const [dx, dz] of [[-62, 14], [60, -10]]) { pe(x + dx, 45, z + dz, 15, 4); poli(c, roda(P, x + dx, 43, z + dz, 18), '#3a1b0e'); poli(c, roda(P, x + dx, 47, z + dz, 18), '#c0552f'); }
    caixa(c, P, x - 5, x + 5, 75, 84, z - 5, z + 5, [255, 244, 224]);
  }
  function loja(c, P, a, { porta = 0, traco = 1, nos = 0, dentro = false, leve = false } = {}) {
    if (a <= 0) return; c.save(); c.globalAlpha = a; const V = (x, y, z) => P([x, y, z]), q = (x0, x1, y0, y1, z) => [V(x0, y1, z), V(x1, y1, z), V(x1, y0, z), V(x0, y0, z)], lado = (x, z0, z1, y0, y1) => [V(x, y1, z0), V(x, y1, z1), V(x, y0, z1), V(x, y0, z0)];
    const X0 = -420, X1 = 480, Z = -560, vao = recorta(q(-375, 435, 0, 270, 2)); c.save(); if (!dentro && vao.length > 2) { traca(c, vao); c.closePath(); c.clip(); }
    const vert = (y0, y1, z, cs) => { const g = c.createLinearGradient(0, V(82, y1, z)[1], 0, V(82, y0, z)[1] + .01); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };
    const longe = (a, b) => { const p = V(82, 0, a), t = V(82, 0, b), g = c.createLinearGradient(0, p[1], 0, t[1] + .01); g.addColorStop(0, '#a9602f'); g.addColorStop(1, '#5d2c14'); return g; };
    // paredes, piso e forro
    poli(c, [V(X0, 270, Z), V(X1, 270, Z), V(X1, 270, 2), V(X0, 270, 2)], '#2f160b'); poli(c, [V(X0, 0, Z), V(X1, 0, Z), V(X1, 0, 2), V(X0, 0, 2)], longe(Z, 2));
    c.lineWidth = 1; c.strokeStyle = 'rgba(40,16,6,.42)'; for (let x = X0 + 60; x < X1; x += 60) { traca(c, [V(x, 0, Z), V(x, 0, 2)]); c.stroke(); } for (let z = Z + 80, k = 0; z < 0; z += 80, k++) for (let x = X0 + (k % 2) * 60; x < X1; x += 120) { traca(c, [V(x, 0, z), V(Math.min(X1, x + 60), 0, z)]); c.stroke(); }
    poli(c, q(X0, X1, 0, 270, Z), vert(0, 270, Z, ['#f3ae62', '#d07a3c', '#8c4722']));
    for (const [x, k] of [[X0, ['#c9783c', '#7b3c1c']], [X1, ['#b96c35', '#6d3418']]]) { poli(c, lado(x, Z, 2, 0, 270), vert(0, 270, -300, k)); }
    if (!leve) {
    // luz corrida no forro
    c.strokeStyle = 'rgba(255,214,150,.75)'; for (const x of [-320, 380]) { c.lineWidth = Math.max(1, 3 * P.esc([x, 268, -300])); traca(c, [V(x, 269, Z + 10), V(x, 269, -30)]); c.stroke(); }
    // prateleiras do fundo e da lateral
    const COR = ['#ffd9a0', '#7a3418', '#f3bd77', '#5c2712', '#e8864a'];
    for (const [a0, b0] of [[-392, -112], [276, 452]]) for (let k = 0; k < 3; k++) { const y = 104 + k * 50; for (let x = a0 + 8, n = 0; x < b0 - 16; x += 23, n++) { const h = 15 + (n * 7 + k * 5) % 17; poli(c, q(x, x + 14, y, y + h, Z + 14), COR[(n * 2 + k) % 5]); } poli(c, q(a0, b0, y - 5, y, Z + 20), '#43200f'); poli(c, [V(a0, y, Z), V(b0, y, Z), V(b0, y, Z + 20), V(a0, y, Z + 20)], '#6b3518'); }
    for (let k = 0; k < 3; k++) { const y = 104 + k * 50; poli(c, lado(X0 + 1, -500, -130, y - 5, y), '#3b1b0d'); for (let z = -492, n = 0; z < -146; z += 25, n++) poli(c, lado(X0 + 3, z, z + 15, y, y + 15 + (n * 5 + k * 7) % 17), COR[(n + k * 2) % 5]); poli(c, [V(X0, y, -500), V(X0, y, -130), V(X0 + 22, y, -130), V(X0 + 22, y, -500)], '#6b3518'); }
    }
    // painel ripado e a tela
    const T = TELA, m = naTela(P); poli(c, q(-64, 228, 0, 270, Z + 2), '#2a1409'); c.strokeStyle = '#4a2613'; c.lineWidth = Math.max(.8, 6 * P.esc([82, 160, Z])); for (let x = -58; x < 228; x += 13) { traca(c, [V(x, 0, Z + 3), V(x, 270, Z + 3)]); c.stroke(); }
    const o = V(T.x, T.y, T.z), e = P.esc([T.x, T.y, T.z]); if (o[5] > 40) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(o[0], o[1]); c.scale(1, .72); halo(c, 0, 0, 190 * e, '150,190,20', .5 * a); c.restore(); }
    poli(c, q(T.x - T.w / 2 - 4, T.x + T.w / 2 + 4, T.y - T.h / 2 - 4, T.y + T.h / 2 + 4, T.z - 1), '#1b2010'); const vd = recorta(q(T.x - T.w / 2, T.x + T.w / 2, T.y - T.h / 2, T.y + T.h / 2, T.z)); poli(c, vd, '#060804');
    c.save(); traca(c, vd); c.closePath(); c.clip(); halo(c, o[0] + 60 * e, o[1] - 50 * e, 130 * e, '120,155,10', .34); c.restore(); if (traco > 0) { letreiro(c, m, { a, desenho: traco, cheio: 0, nos }); c.globalAlpha = a; }
    c.save(); c.globalCompositeOperation = 'lighter'; const ch = V(T.x, 0, -470); if (ch[5] > 40) { c.translate(ch[0], ch[1]); c.scale(1, .16); halo(c, 0, 0, 170 * P.esc([T.x, 0, -470]), '150,190,20', .4 * a); } c.restore();
    // balcão, mesas, plantas e pendentes, do fundo para a frente
    if (!leve) folhas(c, P, 430, 40, -500, 92, ['#5f7a1e', '#3f5714', '#86a52c']); caixa(c, P, 412, 448, 0, 42, -518, -482, [70, 34, 18]);
    caixa(c, P, -330, -90, 0, 90, -400, -330, [150, 74, 36]); caixa(c, P, -336, -84, 90, 96, -406, -324, [255, 218, 168]); caixa(c, P, -318, -250, 96, 136, -390, -350, [96, 100, 100]); caixa(c, P, -312, -256, 122, 130, -349, -347, [204, 247, 10]);
    if (!leve) for (let i = 0; i < 4; i++) caixa(c, P, -230 + i * 30, -218 + i * 30, 96, 106, -366, -354, [255, 244, 224]);
    mesa(c, P, 330, -330); mesa(c, P, -235, -130); mesa(c, P, 330, -110);
    if (!leve) for (const [x, z] of [[-290, -365], [-210, -365], [-130, -365], [330, -330], [-235, -130], [330, -110]]) { const t = V(x, 270, z), b = V(x, 206, z); if (b[5] < 40) continue; const r = 17 * P.esc([x, 206, z]); c.strokeStyle = '#2b140a'; c.lineWidth = Math.max(1, r * .1); traca(c, [t, b]); c.stroke(); c.fillStyle = '#26110a'; c.beginPath(); c.moveTo(b[0] - r, b[1] + r * .5); c.quadraticCurveTo(b[0], b[1] - r * 1.3, b[0] + r, b[1] + r * .5); c.fill(); c.fillStyle = '#fff3d6'; c.beginPath(); c.ellipse(b[0], b[1] + r * .5, r * .8, r * .25, 0, 0, 7); c.fill(); halo(c, b[0], b[1] + r, r * 6, '255,214,150', .5); }
    if (!dentro && vao.length > 2) { const p0 = V(-375, 270, 2), p1 = V(435, 0, 2), gl = c.createLinearGradient(p0[0], p0[1], p1[0], p1[1] + .01); gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(.3, 'rgba(255,255,255,0)'); gl.addColorStop(.62, 'rgba(255,255,255,.07)'); gl.addColorStop(.63, 'rgba(255,255,255,0)'); c.globalAlpha = a * (1 - porta * .7); poli(c, vao, gl); c.globalAlpha = a; } c.restore();
    // folha da porta, com a dobradiça à esquerda, e os montantes
    const an = porta * 1.45, F = (r, y) => V(28 + r * Math.cos(an), y, 4 - r * Math.sin(an)), fq = (r0, r1, y0, y1) => [F(r0, y1), F(r1, y1), F(r1, y0), F(r0, y0)];
    poli(c, fq(0, 108, 0, 222), 'rgba(255,240,215,.07)'); for (const k of [[0, 6, 0, 222], [102, 108, 0, 222], [0, 108, 216, 222], [0, 108, 0, 10], [90, 95, 92, 150]]) poli(c, fq(...k), '#0d0e0f');
    if (!dentro) { const mont = (x0, x1, y0, y1) => poli(c, q(x0, x1, y0, y1, 6), '#0d0e0f'); mont(-375, 435, 262, 270); mont(-375, 20, 0, 9); mont(144, 435, 0, 9); [-375, -180, 20, 136, 288, 427].forEach(x => mont(x, x + 8, 0, 270)); mont(20, 144, 222, 229); }
    c.restore();
  }
  // objetos da calçada: passam ao lado da câmera durante a caminhada
  function calcada(c, P, a) {
    c.save(); c.globalAlpha = a;
    for (const x of [-290, 240]) { folhas(c, P, x - 40, 40, 58, 46, ['#2c3a10', '#47601a', '#1c260a']); folhas(c, P, x + 40, 40, 58, 50, ['#47601a', '#2c3a10', '#1c260a']); caixa(c, P, x - 80, x + 80, 0, 42, 40, 76, [34, 38, 36]); }
    for (const [x, z] of [[-640, 300], [640, 420]]) { const b = P([x, 0, z]); if (b[5] < 60) continue; const e = P.esc([x, 200, z]); c.lineCap = 'round'; c.strokeStyle = '#0b0d0a'; c.lineWidth = 11 * e; traca(c, [P([x, 0, z]), P([x, 470, z])]); c.stroke(); c.lineWidth = 7 * e; const s = x < 0 ? 1 : -1; traca(c, [P([x, 466, z]), P([x + 70 * s, 478, z])]); c.stroke(); const l = P([x + 74 * s, 470, z]); c.fillStyle = '#ffe9bf'; c.beginPath(); c.ellipse(l[0], l[1], 20 * e, 5 * e, 0, 0, 7); c.fill(); c.save(); c.globalCompositeOperation = 'lighter'; halo(c, l[0], l[1], 170 * e, '255,205,130', .42 * a); const p = P([x + 74 * s, 0, z]); c.translate(p[0], p[1]); c.scale(1, .2); halo(c, 0, 0, 260 * e, '255,190,110', .26 * a); c.restore(); }
    c.restore();
  }
  function rua(c, W, H, P, a) {
    if (a <= 0) return; c.save(); c.globalAlpha = a; const V = (x, y, z) => P([x, y, z]);
    const ceu = c.createLinearGradient(0, 0, 0, H); ceu.addColorStop(0, '#060804'); ceu.addColorStop(.6, '#11170a'); ceu.addColorStop(1, '#060804'); c.fillStyle = ceu; c.fillRect(0, 0, W, H);
    const [hx, hy] = V(560, 560, -200); halo(c, hx, hy, Math.max(W, H) * .62, '150,190,20', .34);
    poli(c, [V(-4000, 0, -900), V(4000, 0, -900), V(4000, 0, -12), V(-4000, 0, -12)], '#090c06');
    // prédios vizinhos e parede de fundo
    const pred = (x0, x1, y1, z, k) => poli(c, [V(x0, y1, z), V(x1, y1, z), V(x1, 0, z), V(x0, 0, z)], k);
    pred(-1900, -760, 760, -420, '#0c1008'); pred(900, 2100, 620, -420, '#0b0f07'); pred(-700, 780, 640, -12, '#14180f');
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1; for (let y = 12, k = 0; y < 640; y += 16, k++) { traca(c, [V(-700, y, -12), V(780, y, -12)]); c.stroke(); }
    for (let k = 0; k < 7; k++) { const x = -610 + k * 200; poli(c, [V(x, 600, -11), V(x + 92, 600, -11), V(x + 92, 505, -11), V(x, 505, -11)], k === 2 ? '#c98a45' : '#0a0d07', '#20271a', 1); if (k === 2) { const m = V(x + 46, 552, -11); halo(c, m[0], m[1], 90 * P.esc([x, 552, -11]), '255,190,110', .3); } }
    for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) if ((k * 3 + j * 5) % 4 < 2) { const x = -1780 + k * 190, y = 180 + j * 140; poli(c, [V(x, y + 70, -419), V(x + 70, y + 70, -419), V(x + 70, y, -419), V(x, y, -419)], (k + j) % 3 ? '#1c2413' : '#7d5a2c'); const u = 1000 + k * 190; poli(c, [V(u, y + 40, -419), V(u + 70, y + 40, -419), V(u + 70, y - 30, -419), V(u, y - 30, -419)], (k + j) % 4 ? '#1a2112' : '#8a6431'); }
    c.restore();
  }
  // faces do 3D em ordem de profundidade
  function faces(c, P, { monta = 99, noite = 0, espelho = 0, borda = 'rgba(0,0,0,.55)', aresta = 0 }) {
    const l = []; for (const p of PECAS) { const g = seg(monta, p.i * .1, p.i * .1 + 1); if (g <= 0) continue; const e = 1 - sai(g), q = p.q.map(o => P([o[0] + p.dir[0] * e * 240, o[1] + p.dir[1] * e * 240, o[2] + p.dir[2] * e * 240])); if (area(q) * (espelho ? -1 : 1) <= 0) continue; l.push({ p, q, g, d: q.reduce((s, o) => s + o[2], 0) / 4 }); }
    l.sort((a, b) => b.d - a.d).forEach(({ p, q, g }) => { const k = p.luz * lerp(1, p.cor === CORAL ? .5 : .36, noite); chapa(c, q, p, k, Math.min(1, g * 2), aresta && g < 1 ? LIME : borda, aresta && g < 1 ? 2 : 1); });
  }
  function grade(c, P, a, claro) { if (a <= 0) return; c.save(); c.globalAlpha = a; c.strokeStyle = claro ? '#c9cfbd' : 'rgba(205,244,7,.16)'; c.lineWidth = 1; for (let x = -1200; x <= 1200; x += 150) { traca(c, [P([x, 0, -600]), P([x, 0, 750])]); c.stroke(); } for (let z = -600; z <= 750; z += 150) { traca(c, [P([-1200, 0, z]), P([1200, 0, z])]); c.stroke(); } c.restore(); }

  function noite(c, W, H, cam, cx, cy, { a = 1, luz = () => 1, monta = 99, letras = 1, P = camera(W, H, cam, cx, cy), porta = 0, traco = 1, nos = 0 } = {}) {
    const op = { porta, traco, nos }; if (P.olho[2] < PERTO + 8) { c.fillStyle = '#060804'; c.fillRect(0, 0, W, H); loja(c, P, a, { ...op, dentro: true }); return P; }
    const fora = P.olho[2] > 100, M = p => P([p[0], -p[1], p[2]]); M.esc = p => P.esc([p[0], -p[1], p[2]]);
    if (!fora) { c.fillStyle = '#0a0d07'; c.fillRect(0, 0, W, H); } else {
    rua(c, W, H, P, a);
    // calçada molhada: a cena espelhada sob uma camada escura
    const hz = P([0, 0, -12])[1], ch = [P([-3000, 0, -12]), P([3000, 0, -12]), [W * 3, H * 2], [-W * 2, H * 2]];
    c.save(); traca(c, ch); c.closePath(); c.clip(); c.globalAlpha = a; c.fillStyle = '#0a0d07'; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    loja(c, M, a, { ...op, leve: true }); c.save(); c.globalAlpha = a; faces(c, M, { noite: 1, espelho: 1, monta }); c.restore(); letreiro(c, M, { a: a * letras, luz, espelho: 1 });
    const g = c.createLinearGradient(0, hz, 0, H); g.addColorStop(0, `rgba(7,10,5,${.5 * a})`); g.addColorStop(.35, `rgba(7,10,5,${.74 * a})`); g.addColorStop(1, `rgba(6,8,4,${.97 * a})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; const m = P([20, 0, 130]); c.save(); c.translate(m[0], m[1]); c.scale(1, .2); halo(c, 0, 0, 640 * P.esc([0, 0, 130]), '255,160,80', .34 * a); c.restore();
    // riscos de reflexo e juntas do piso
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = `rgba(0,0,0,${.4 * a})`; c.lineWidth = 1.5; for (let x = -1500; x <= 1500; x += 150) { traca(c, [P([x, 0, -12]), P([x, 0, 330])]); c.stroke(); } for (const z of [90, 210, 330]) { traca(c, [P([-3000, 0, z]), P([3000, 0, z])]); c.stroke(); } c.restore(); }
    loja(c, P, a, op); faces(c, P, { noite: a, monta });
    if (a > .2) { c.save(); c.globalCompositeOperation = 'lighter'; const s = P([0, 335, 52]), l = LETRAS.reduce((x, _, i) => x + luz(i), 0) / LETRAS.length; c.translate(s[0], s[1]); c.scale(1, .3); halo(c, 0, 0, 470 * P.esc([0, 335, 52]), '255,130,70', .5 * l * a * letras); c.restore(); }
    letreiro(c, P, { a: letras, luz });
    c.save(); traca(c, recorta([[435, 480, 70], [520, 480, 70], [520, 0, 70], [435, 0, 70]].map(P))); c.closePath(); c.clip(); c.globalCompositeOperation = 'lighter'; const b = P([478, 0, 70]); c.translate(b[0], b[1]); c.scale(.36, 1); if (b[5] > 60) halo(c, 0, 0, 430 * P.esc([478, 0, 70]), '255,170,90', .5 * a); c.restore();
    if (fora) calcada(c, P, a);
    return P;
  }

  // ---------- plano: planificação e chapas ----------
  function plano(W, H, cx, cy) { const s = Math.min(.86 * W / FW, .58 * H / FH), x0 = cx - FW * s / 2, y0 = cy - FH * s / 2; const f = p => p.flat.map(([x, y]) => [x0 + x * s, y0 + y * s]); f.s = s; return f; }
  function mesas(W, H, cx, cy) { const n = chapas.length, vao = 26, tw = n * CH.w + (n - 1) * vao, s = Math.min(.86 * W / tw, .56 * H / CH.h), x0 = cx - tw * s / 2, y0 = cy - CH.h * s / 2; const pos = i => [x0 + i * (CH.w + vao) * s, y0]; const f = p => { const [X, Y] = pos(p.nest.c); return nestLocal(p).map(([x, y]) => [X + x * s, Y + y * s]); }; f.s = s; f.pos = pos; return f; }

  // ---------- corte ----------
  const ROTA = []; chapas[0].pecas.slice().sort((a, b) => a.nest.y - b.nest.y || a.nest.x - b.nest.x).forEach(p => { const { x, y, w, h } = p.nest, q = [[y, x], [y + h, x], [y + h, x + w], [y, x + w], [y, x]]; for (let i = 1; i < 5; i++) ROTA.push({ a: q[i - 1], b: q[i], l: Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]), pula: i === 1 }); });
  const TOTAL = ROTA.reduce((s, r) => s + r.l, 0), CODIGO = ['G21', 'G90', 'M3 S18000'], LINHA = [];
  { const mm = n => (n * 10).toFixed(1); for (const r of ROTA) { if (r.pula) CODIGO.push('G0 Z30.0', `G0 X${mm(r.a[0])} Y${mm(r.a[1])}`, 'G1 Z-3.5 F1500'); CODIGO.push(`G1 X${mm(r.b[0])} Y${mm(r.b[1])} F4000`); LINHA.push(CODIGO.length - 1); } CODIGO.push('G0 Z30.0', 'M5', 'M30'); }
  const naMesa = (P, x, y, z = 0) => P([x - 250, z, y - 75]);
  const mesaQ = (p, P) => { const { x, y, w, h, g } = p.nest; return gira([naMesa(P, y, x), naMesa(P, y, x + w), naMesa(P, y + h, x + w), naMesa(P, y + h, x)], g); };
  function onde(pr) { let r = pr * TOTAL; for (let i = 0; i < ROTA.length; i++) { const s = ROTA[i]; if (r <= s.l) return { i, f: r / s.l, p: [lerp(s.a[0], s.b[0], r / s.l), lerp(s.a[1], s.b[1], r / s.l)], linha: pr <= 0 ? 0 : LINHA[i] }; r -= s.l; } return { i: ROTA.length - 1, f: 1, p: ROTA[ROTA.length - 1].b, linha: CODIGO.length - 1 }; }
  function router(c, P, pr, a = 1, tempo = 0, cheia = 0) {
    if (a <= 0) return; const G = [70, 78, 82], h = onde(pr), corta = pr > 0 && pr < 1, lw = P.esc([0, 0, 0]), linha = (q, k, w, al = 1) => { c.globalAlpha = a * al; traca(c, q); c.strokeStyle = k; c.lineWidth = w; c.stroke(); c.globalAlpha = a; };
    c.save(); c.globalAlpha = a; c.lineCap = 'round'; c.lineJoin = 'round';
    // sombra no chão
    for (let k = 0; k < 6; k++) { const o = k * 13; c.globalAlpha = a * .12; poli(c, [P([-285 - o, -95, -108 - o]), P([300 + o, -95, -108 - o]), P([330 + o, -95, 130 + o]), P([-265 - o, -95, 130 + o])], '#000'); } c.globalAlpha = a;
    for (const x of [-262, 232]) for (const z of [-92, 72]) { caixa(c, P, x, x + 24, -90, -24, z, z + 20, [44, 50, 52]); caixa(c, P, x - 4, x + 28, -95, -90, z - 4, z + 24, [30, 34, 36]); }
    caixa(c, P, -250, 250, -72, -66, 76, 84, [36, 41, 43]);
    caixa(c, P, -275, 275, -24, -3, -100, 100, [60, 68, 72]);
    // mesa ranhurada e chapa
    poli(c, [P([-262, -3, -86]), P([262, -3, -86]), P([262, -3, 86]), P([-262, -3, 86])], '#343b3e'); for (let z = -80; z <= 80; z += 16) linha([P([-262, -3, z]), P([262, -3, z])], '#1b2022', 1.6 * lw);
    poli(c, [P([-250, -3, 75]), P([250, -3, 75]), P([250, 0, 75]), P([-250, 0, 75])], cor(chapas[0].cor, .4)); poli(c, [naMesa(P, 0, 0), naMesa(P, 500, 0), naMesa(P, 500, 150), naMesa(P, 0, 150)], cor(chapas[0].cor, .62));
    chapas[0].pecas.forEach(p => { const { x, y, w, h } = p.nest, q = [naMesa(P, y, x), naMesa(P, y + h, x), naMesa(P, y + h, x + w), naMesa(P, y, x + w)], g = c.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1] + .01), k = p.cor === CORAL ? .92 : 1.2; g.addColorStop(0, cor(p.cor, k * 1.1)); g.addColorStop(.5, cor(p.cor, k * .95)); g.addColorStop(1, cor(p.cor, k * .84)); poli(c, q, g); });
    if (cheia) { c.setLineDash([5 * lw, 5 * lw]); for (let i = h.i; i < ROTA.length; i++) linha([naMesa(P, ...ROTA[i].a, .3), naMesa(P, ...ROTA[i].b, .3)], '#fff', 1.1 * lw, .55); for (let i = 1; i < ROTA.length; i++) if (ROTA[i].pula) linha([naMesa(P, ...ROTA[i - 1].b, 6), naMesa(P, ...ROTA[i].a, 6)], '#cdf407', .9 * lw, .5); c.setLineDash([]); const z0 = naMesa(P, 0, 0, 1), zx = naMesa(P, 34, 0, 1), zy = naMesa(P, 0, 34, 1); linha([z0, zx], '#ff6a4d', 2.4 * lw); linha([z0, zy], '#7fe08a', 2.4 * lw); }
    for (let i = 0; i <= h.i && pr > 0; i++) { const s = ROTA[i], l = [naMesa(P, ...s.a, .4), naMesa(P, ...(i < h.i ? s.b : h.p), .4)]; linha(l, LIME, 4.2 * lw, .42); linha(l, '#11160a', 1.6 * lw); }
    // trilho de trás, pórtico e cabeçote
    const trilho = (z0, z1) => { caixa(c, P, -278, 278, -3, 7, z0, z1, [98, 108, 112]); const z = (z0 + z1) / 2; linha([P([-272, 7.2, z]), P([272, 7.2, z])], '#dfe6e6', 1.8 * lw); };
    trilho(-100, -88);
    const x = h.p[0] - 264, z = h.p[1] - 75, up = corta ? 0 : 16;
    c.globalAlpha = a * .24; poli(c, [P([x + 6, .2, -86]), P([x + 34, .2, -86]), P([x + 34, .2, 86]), P([x + 6, .2, 86])], '#000'); c.globalAlpha = a;
    // esteira porta-cabos no trilho
    for (let kx = -262; kx < x - 20; kx += 11.5) { caixa(c, P, kx, kx + 9, 8, 16, -112, -102, [32, 37, 39]); }
    caixa(c, P, x - 15, x + 15, -2, 66, -114, -90, G); caixa(c, P, x - 13, x + 5, 48, 76, -114, 114, [104, 114, 118]); linha([P([x + 5.4, 69, -110]), P([x + 5.4, 69, 110])], '#e7eeee', 2 * lw); linha([P([x + 5.4, 55, -110]), P([x + 5.4, 55, 110])], '#e7eeee', 2 * lw); linha([P([x - 4, 76.4, -108]), P([x - 4, 76.4, 108])], LIME, 1.6 * lw, .9);
    const pt = P([x + 14, .5, z]); if (corta) { c.save(); c.globalCompositeOperation = 'lighter'; halo(c, pt[0], pt[1], 48 * lw, '205,244,7', .7 * a); c.restore(); }
    // mangueira de exaustão
    const m0 = P([x + 14, up + 84, z]), m1 = P([x + 16, 170, z * .6]), m2 = P([x - 70, 250, -70]), gr = (k, t) => { const g = c.createLinearGradient(m0[0], m0[1], m2[0], m2[1]); g.addColorStop(0, k); g.addColorStop(.55, k); g.addColorStop(1, t); return g; }; for (const [w, k] of [[11, '#15191a'], [7.5, '#3b4346'], [2, '#6a7579']]) { c.beginPath(); c.moveTo(m0[0], m0[1]); c.quadraticCurveTo(m1[0], m1[1], m2[0], m2[1]); c.strokeStyle = gr(k + 'ff', k + '00'); c.lineWidth = w * lw; c.stroke(); }
    caixa(c, P, x + 5, x + 9, up + 22, up + 82, z - 13, z + 13, [120, 130, 134]);
    caixa(c, P, x + 12.4, x + 15.6, up, up + 12, z - 1.6, z + 1.6, [226, 232, 232]); caixa(c, P, x + 9, x + 19, up + 10, up + 20, z - 5, z + 5, [92, 100, 104]); c.globalAlpha = a * .82; caixa(c, P, x + 5, x + 23, up + 5, up + 15, z - 9, z + 9, [24, 28, 29]); c.globalAlpha = a; caixa(c, P, x + 6, x + 22, up + 20, up + 80, z - 9, z + 9, [164, 174, 178]); caixa(c, P, x + 5.4, x + 22.6, up + 44, up + 51, z - 9.6, z + 9.6, [204, 247, 10]); for (let k = 0; k < 4; k++) linha([P([x + 22.2, up + 58 + k * 5, z - 7]), P([x + 22.2, up + 58 + k * 5, z + 7])], '#6c777b', 1 * lw);
    if (corta) { for (let i = 0; i < 26; i++) { const an = i * 2.4 + tempo * 5, r = (6 + ((tempo * 90 + i * 31) % 44)) * lw; c.globalAlpha = a * (1 - r / (52 * lw)); c.fillStyle = i % 3 ? '#fff' : LIME; c.fillRect(pt[0] + Math.cos(an) * r, pt[1] + Math.sin(an) * r * .45, 1.7 * lw, 1.7 * lw); } c.globalAlpha = a; }
    caixa(c, P, x - 15, x + 15, -2, 66, 90, 114, G); trilho(88, 100);
    // painel de comando
    caixa(c, P, 284, 290, -95, 4, 60, 66, [40, 46, 48]); caixa(c, P, 276, 298, 2, 40, 50, 76, [54, 62, 65]); poli(c, [P([279, 36, 76.4]), P([295, 36, 76.4]), P([295, 22, 76.4]), P([279, 22, 76.4])], corta ? LIME : '#5f7010'); const bt = P([287, 13, 76.6]); c.fillStyle = '#ff5834'; c.beginPath(); c.arc(bt[0], bt[1], 3.4 * lw, 0, 7); c.fill(); c.restore();
  }

  // ---------- a história contínua, t de 0 a 6 ----------
  const HEROI = [-17, 3.5, 1560, 40, 235, 0];
  // curva suave que passa por todos os quadros sem parar em nenhum
  function trilha(u, k) { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; const A = k[i], B = k[i + 1], h = B[0] - A[0], x = clamp((u - A[0]) / h), x2 = x * x, x3 = x2 * x, inc = (n, j) => n <= 0 || n >= k.length - 1 ? 0 : (k[n + 1][j] - k[n - 1][j]) / (k[n + 1][0] - k[n - 1][0]); return A.slice(1).map((v, n) => { const j = n + 1; return (2 * x3 - 3 * x2 + 1) * v + (x3 - 2 * x2 + x) * h * inc(i, j) + (3 * x2 - 2 * x3) * B[j] + (x3 - x2) * h * inc(i + 1, j); }); }
  const fundo = (c, W, H, a) => { c.globalAlpha = a; c.fillStyle = '#060804'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; halo(c, W * .82, H * .1, Math.max(W, H) * .6, '120,155,10', .26 * a); halo(c, W * .1, H * .95, Math.max(W, H) * .5, '120,155,10', .16 * a); };
  // da rua até a tela, u de 0 a 1; em u = 1 o traço coincide com a primeira cena de historia()
  function passeio(c, W, H, u, tempo = 0, { luz = () => 1, giro = 0, sobe = 0 } = {}) {
    const pe = W < 760, cx = W * .5, cy = H * lerp(pe ? .37 : .4, pe ? .4 : .43, suave(u)), k = [...HEROI]; k[0] += giro; k[1] += sobe;
    const O = projeta(1, 0, 0, k).olho, [ex, ey, ez, yw, pt, zm] = trilha(u, [[0, ...O, k[0], k[1], 1], [.2, -345, 268, 1160, -16, 2.2, .93], [.42, -110, 184, 690, -9.5, .5, .76], [.6, 48, 164, 285, -2, 0, .66], [.73, 82, 161, 20, 0, 0, .66], [.86, 82, 160, -215, 0, 0, .78], [1, 82, TELA.y, TELA.z + 150, 0, 0, 1]]);
    const anda = passo(u, .18, .34) * (1 - passo(u, .8, .95)), ps = u * 58, P = projeta(foco(W, H) * zm, cx, cy, [yw + anda * Math.sin(ps / 2) * .25, pt, 0, ex + anda * Math.sin(ps / 2) * 2.2, ey + anda * Math.abs(Math.sin(ps / 2)) * 3.4, ez]);
    const traco = seg(.3 * seg(u, .7, 1), .02, .62), nos = passo(u, .8, .95), some = passo(u, .88, 1);
    noite(c, W, H, null, cx, cy, { P, luz, porta: passo(u, .46, .68), traco, nos });
    if (some > 0) { fundo(c, W, H, some); letreiro(c, naTela(P), { a: some, desenho: traco, cheio: 0, nos }); c.globalAlpha = 1; }
  }
  function historia(c, W, H, t, tempo = 0) {
    const pe = W < 760, cx = W * .5, cy = H * (pe ? .4 : .43);
    fundo(c, W, H, 1);
    const cam = quadros(t, [[.3, 0, 0, 1010, 0, 335, 60], [.72, 0, 0, 960, 0, 335, 60], [1.45, -34, 15, 2050, 40, 215, 0], [2.05, 20, 12, 1900, 40, 215, 0], [2.6, 0, 6, 1900, 40, 215, 0], [4.9, -44, 16, 2150, 40, 220, 0], [6, ...HEROI]]);
    const P = camera(W, H, cam, cx, cy), F = plano(W, H, cx, cy), N = mesas(W, H, cx, cy);
    if (t < 2.05) {
      grade(c, P, .9 * passo(t, .85, 1.3)); faces(c, P, { monta: seg(t, 1.02, 1.86) * 4.3, aresta: 1 });
      letreiro(c, P, { desenho: seg(t, .02, .62), cheio: passo(t, .62, .82), nos: 1 - seg(t, .66, .8) });
    } else if (t < 4.95) {
      grade(c, P, .9 * (1 - passo(t, 2.05, 2.35)));
      const ch = passo(t, 2.95, 3.25) * (1 - passo(t, 4, 4.2)), M4 = camera(W, H, quadros(t, [[4, -26, 40, 1180, 0, 0, 0], [4.5, 8, 34, 1090, 0, 0, 0], [4.95, 26, 30, 1080, 0, 0, 0]]), cx, cy + H * .02), mesa = passo(t, 4, 4.3);
      if (ch > 0) chapas.forEach((_, i) => { const [x, y] = N.pos(i), s = N.s, d = 30 * (1 - sai(seg(t, 2.95 + i * .04, 3.2 + i * .04))); c.globalAlpha = ch; c.fillStyle = '#e4e8dd'; c.fillRect(x - 3, y - 3 + d, CH.w * s + 6, CH.h * s + 6); c.globalAlpha = 1; });
      if (mesa > 0) router(c, M4, seg(t, 4.3, 4.86), passo(t, 4.12, 4.32), tempo);
      if (mesa < 1) PECAS.map(p => { const m = passo(t, 2.06 + p.i * .009, 2.5 + p.i * .009), n = passo(t, 3.12 + p.i * .009, 3.5 + p.i * .009), q3 = p.q.map(P); let q = m < 1 ? mistura(q3, F(p), m, 60) : mistura(F(p), N(p), n, 90), a = 1; if (mesa > 0) { if (p.nest.c) a = 1 - seg(t, 4, 4.12); else { q = mistura(q, mesaQ(p, M4), mesa); a = 1 - seg(t, 4.24, 4.32); } } return { p, q, m, n, a, vis: m > .02 || area(q3) > 0, d: q3.reduce((s, o) => s + o[2], 0) / 4 }; })
        .filter(o => o.vis && o.a > 0).sort((a, b) => (a.m > .5) - (b.m > .5) || b.d - a.d).forEach(({ p, q, m, a }) => chapa(c, q, p, lerp(p.luz, p.cor === CORAL ? .95 : 1.25, m), a, m > .5 ? 'rgba(6,8,4,.9)' : 'rgba(0,0,0,.55)', lerp(1, 1.6, m)));
      const vin = passo(t, 2.62, 2.8) * (1 - seg(t, 3.02, 3.12)); if (vin > 0) vincos(c, F, vin);
      letreiro(c, P, { a: 1 - seg(t, 2.06, 2.2) });
    } else {
      const nt = passo(t, 5.42, 5.75), lz = i => { const u = seg(t, 5.62 + i * .035, 5.68 + i * .035); return u <= 0 ? 0 : u < .35 ? .8 : u < .6 ? .2 : 1; };
      if (nt > 0) noite(c, W, H, cam, cx, cy, { a: nt, luz: lz, letras: passo(t, 5.38, 5.5), monta: 99 });
      else { grade(c, P, .9 * passo(t, 5, 5.2)); const M4 = camera(W, H, [26, 30, 1080, 0, 0, 0], cx, cy + H * .02); router(c, M4, 1, 1 - passo(t, 4.95, 5.1), tempo); PECAS.map(p => { const m = passo(t, 4.98 + p.i * .007, 5.24 + p.i * .007), q3 = p.q.map(P); return { p, m, q: mistura(p.nest.c ? N(p) : mesaQ(p, M4), q3, m, 120), vis: m < .98 || area(q3) > 0, d: q3.reduce((s, o) => s + o[2], 0) / 4 }; }).filter(o => o.vis && o.m > 0).sort((a, b) => b.d - a.d).forEach(({ p, q, m }) => chapa(c, q, p, lerp(1, p.luz, m), Math.min(1, m * 4), 'rgba(0,0,0,.55)')); letreiro(c, P, { a: passo(t, 5.34, 5.42) }); }
    }
  }
  function vincos(c, F, a, escuro) { c.save(); c.globalAlpha = a; c.strokeStyle = escuro ? '#0b0e07' : LIME; c.lineWidth = 2; c.setLineDash([7, 6]); PECAS.forEach(p => { const q = F(p); if (p.id === 'T') { traca(c, [q[0], q[1]]); c.stroke(); traca(c, [q[3], q[2]]); c.stroke(); } if (p.dir[2] && p.id !== 'T') { traca(c, [q[0], q[3]]); c.stroke(); traca(c, [q[1], q[2]]); c.stroke(); } }); c.restore(); }

  // ---------- convite de apoio: neon do pássaro, balcão e café ----------
  // traço oficial do Nestify (NestifyMark), sem redesenho
  const AVE = 'M 685.5 267.871 C 637.241 276.678 596.544 303.041 563.888 346.649 C 549.989 365.21 536.737 390.471 517.54 435 C 484.778 510.997 458.024 555.63 418.937 599.5 C 378.238 645.18 312.62 693.294 257.381 717.963 C 242.22 724.733 238 729.44 238 739.582 C 238 745.459 240.702 750.259 246.958 755.5 C 249.584 757.7 257.462 764.315 264.464 770.2 C 280.067 783.315 296.737 795.069 316.5 806.893 C 340.367 821.173 347.937 824.969 352.5 824.948 C 358.24 824.921 360.507 823.276 366.065 815.103 C 371.82 806.639 372.552 801.861 368.75 797.575 C 367.512 796.18 359.3 791.155 350.5 786.41 C 328.394 774.49 313.658 764.722 287.155 744.421 C 286.049 743.573 288.624 741.763 299.123 736.005 C 354.851 705.443 416.462 656.689 452.038 615 C 489.505 571.094 518.513 521.993 548.039 452.5 C 572.559 394.789 587.859 368.29 609 346.919 C 644.958 310.57 693.106 294.043 734 304.015 C 738.675 305.154 747 308.238 752.5 310.866 C 768.063 318.305 778.549 327.358 791.529 344.561 C 796.249 350.816 801.096 356.179 802.686 356.903 C 804.232 357.607 811.537 358.82 818.921 359.598 C 826.305 360.376 832.454 361.122 832.585 361.256 C 832.717 361.39 829.436 364.574 825.293 368.33 C 798.382 392.736 778.266 426.462 770.707 459.852 C 768.874 467.946 768.529 472.48 768.567 488 C 768.61 505.954 768.719 506.913 772.237 520.5 C 778.279 543.828 779.163 549.91 779.719 572 C 780.484 602.398 777.336 624.193 767.948 653.505 C 754.389 695.84 726.611 737.448 691.784 767.588 C 630.127 820.948 550.104 843.56 471.211 829.916 C 452.709 826.716 428.777 820.172 411.631 813.623 C 399.925 809.153 393.877 810.508 388.173 818.882 C 381.865 828.144 381.03 835.061 385.61 840.122 C 387.936 842.692 410.07 851.146 428.28 856.42 C 463.465 866.611 499.307 870.871 533.716 868.953 C 552.687 867.895 561.815 866.68 579.233 862.892 C 692.229 838.321 785.039 747.6 808.462 638.821 C 812.255 621.207 813.985 608.223 814.967 590.023 C 816.349 564.387 814.256 544.363 807.359 517.234 C 799.948 488.079 802.021 465.64 814.55 439.392 C 828.484 410.202 852.103 387.057 884.725 370.625 C 895.035 365.432 897.973 362.62 898.692 357.259 C 899.147 353.87 898.78 352.819 896.063 349.725 C 887.676 340.172 857.364 328.764 830.126 324.909 L 820.867 323.599 816.064 317.549 C 795.931 292.19 769.323 275.254 739 268.496 C 727.31 265.891 698.212 265.551 685.5 267.871 M 702.365 346.089 C 691.291 349.298 683.582 359.877 683.596 371.843 C 683.622 392.363 702.501 404.293 721.806 395.988 C 731.678 391.741 737.504 382.647 737.493 371.5 C 737.488 365.624 737.011 363.64 734.527 359.144 C 731.008 352.777 726.261 348.618 720.128 346.528 C 715.227 344.858 707.289 344.662 702.365 346.089';
  function apoio(c, W, H, tempo = 0, luz = 1) {
    const pe = W < 860, cx = W * (pe ? .5 : .745), y0 = pe ? 330 : H * .73, T = pe ? Math.min(230, W * .56) : Math.min(H * .46, W * .27), ny = y0 - (pe ? 92 : H * .16) - T * .52;
    c.globalAlpha = 1; c.fillStyle = '#090c06'; c.fillRect(0, 0, W, H);
    // ripado
    const passo = Math.max(18, Math.min(30, W / 46)); for (let x = (cx % passo) - passo; x < W; x += passo) { const g = c.createLinearGradient(x, 0, x + passo * .72, 0); g.addColorStop(0, '#1b2112'); g.addColorStop(.5, '#12170c'); g.addColorStop(1, '#0c1008'); c.fillStyle = g; c.fillRect(x, 0, passo * .72, y0); }
    let sombra = c.createLinearGradient(0, 0, 0, y0); sombra.addColorStop(0, 'rgba(6,8,4,.72)'); sombra.addColorStop(.5, 'rgba(6,8,4,.12)'); sombra.addColorStop(1, 'rgba(6,8,4,.5)'); c.fillStyle = sombra; c.fillRect(0, 0, W, y0);
    c.save(); c.globalCompositeOperation = 'lighter'; halo(c, cx, ny, T * 2.6, '150,190,20', .26 * luz); halo(c, cx, ny, T * 1.1, '190,235,30', .14 * luz); c.restore();
    // balcão: tampo com o reflexo do neon e a frente escura
    const f = pe ? 64 : H * .1, neon = (dy, a, inv) => {
      c.save(); c.globalAlpha = a; c.translate(cx, dy); c.scale(T / 560, (inv ? -.5 : 1) * T / 560); c.translate(-568, -568); const p = new Path2D(AVE); c.lineCap = c.lineJoin = 'round';
      c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 12; k++) { c.globalAlpha = a * luz * (.014 + k * .004); c.strokeStyle = '#a9d40a'; c.lineWidth = 118 - k * 9; c.stroke(p); } c.globalCompositeOperation = 'source-over';
      c.globalAlpha = a; c.fillStyle = '#2b340f'; c.fill(p, 'evenodd'); c.globalAlpha = a * luz; c.fillStyle = '#f0ffb4'; c.fill(p, 'evenodd'); c.strokeStyle = LIME; c.lineWidth = 11; c.stroke(p); c.restore();
    };
    c.strokeStyle = '#050703'; c.lineWidth = 2; for (const d of [-.22, .2]) { c.beginPath(); c.moveTo(cx + T * d, 0); c.lineTo(cx + T * d, ny + T * (d < 0 ? .13 : -.42)); c.stroke(); }
    neon(ny, 1);
    let g = c.createLinearGradient(0, y0, 0, y0 + f); g.addColorStop(0, '#2a2014'); g.addColorStop(1, '#171109'); c.fillStyle = g; c.fillRect(0, y0, W, f);
    c.save(); c.beginPath(); c.rect(0, y0, W, f); c.clip(); if (!pe) neon(y0 + (y0 - ny) * .5, .2, 1); c.globalCompositeOperation = 'lighter'; c.translate(cx, y0 + f * .35); c.scale(1, .16); halo(c, 0, 0, T * 1.9, '170,215,25', .5 * luz); c.restore();
    c.fillStyle = `rgba(205,244,7,${.1 + .22 * luz})`; c.fillRect(0, y0 + f, W, 1.5); g = c.createLinearGradient(0, y0 + f, 0, H); g.addColorStop(0, '#0f0b06'); g.addColorStop(Math.min(1, .5), '#080905'); g.addColorStop(1, '#060804'); c.fillStyle = g; c.fillRect(0, y0 + f + 1.5, W, H);
    // xícara
    const u = T * .17, x = cx + T * (pe ? .3 : .34), y = y0 + f * .52; c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(u * .15, u * .06, u * 1.75, u * .34, 0, 0, 7); c.fill();
    g = c.createLinearGradient(-u * 1.5, 0, u * 1.5, 0); g.addColorStop(0, '#e9f3b8'); g.addColorStop(.3, '#c9cdb8'); g.addColorStop(1, '#565b4b'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, u * 1.5, u * .27, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, -u * .03, u * .85, u * .14, 0, 0, 7); c.fill();
    c.strokeStyle = '#7d8270'; c.lineWidth = u * .17; c.beginPath(); c.ellipse(u * 1.02, -u * .82, u * .4, u * .34, 0, -1.7, 1.75); c.stroke();
    g = c.createLinearGradient(-u, 0, u, 0); g.addColorStop(0, '#eef8bd'); g.addColorStop(.16, '#dfe3cf'); g.addColorStop(.55, '#b9bda9'); g.addColorStop(1, '#5e6354'); c.fillStyle = g; c.beginPath(); c.moveTo(-u, -u * 1.3); c.bezierCurveTo(-u, -u * .5, -u * .72, -u * .06, -u * .42, -u * .04); c.quadraticCurveTo(0, u * .06, u * .42, -u * .04); c.bezierCurveTo(u * .72, -u * .06, u, -u * .5, u, -u * 1.3); c.closePath(); c.fill();
    c.fillStyle = '#f2f5e4'; c.beginPath(); c.ellipse(0, -u * 1.3, u, u * .25, 0, 0, 7); c.fill(); c.fillStyle = '#3a1c0d'; c.beginPath(); c.ellipse(0, -u * 1.27, u * .87, u * .19, 0, 0, 7); c.fill(); c.fillStyle = '#b5713a'; c.beginPath(); c.ellipse(-u * .1, -u * 1.26, u * .62, u * .12, 0, 0, 7); c.fill();
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let k = 0; k < 3; k++) for (let n = 0; n < 40; n++) { const q = n / 40, w = Math.sin(tempo * 1.1 + k * 2 + q * 5) * u * .22 * q; c.fillStyle = `rgba(220,240,170,${.022 * Math.sin(q * 3.14) * (.5 + .5 * luz)})`; c.beginPath(); c.ellipse((k - 1) * u * .38 + w, -u * (1.5 + q * 2.1), u * (.12 + q * .2), u * .24, 0, 0, 7); c.fill(); }
    c.restore();
    if (!pe) { g = c.createLinearGradient(0, 0, W * .62, 0); g.addColorStop(0, 'rgba(6,8,4,.86)'); g.addColorStop(.6, 'rgba(6,8,4,.55)'); g.addColorStop(1, 'rgba(6,8,4,0)'); c.fillStyle = g; c.fillRect(0, 0, W * .62, H); }
  }

  // ---------- visor do Render Lab: modo 0 = 3D, 1 = planificação, 2 = nesting (valores intermediários animam) ----------
  const FT = 'Inter, system-ui, sans-serif';
  function rotulo(c, x, y, t, { cor: k = '#0b0e07', bg = '#fff', tam = 13 } = {}) { c.font = `600 ${tam}px ${FT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(t).width + tam * 1.1, h = tam * 1.75; c.fillStyle = bg; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill(); c.fillStyle = k; c.fillText(t, x, y + tam * .06); }
  function cota(c, a, b, t, fora) { c.strokeStyle = '#5b6b1a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / n, v = (b[1] - a[1]) / n; for (const p of [a, b]) { c.beginPath(); c.moveTo(p[0] - v * 6, p[1] + u * 6); c.lineTo(p[0] + v * 6, p[1] - u * 6); c.stroke(); } if (n > 60) rotulo(c, (a[0] + b[0]) / 2 + (fora ? fora[0] : 0), (a[1] + b[1]) / 2 + (fora ? fora[1] : 0), t, { bg: '#e9f7a8' }); }
  function papel(c, W, H) { const g = c.createRadialGradient(W * .5, H * .42, 0, W * .5, H * .5, Math.max(W, H) * .72); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#f1f4ea'); g.addColorStop(1, '#d9dfcb'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  const marca = (c, q, a) => { c.globalAlpha = a * .3; poli(c, q, LIME); c.globalAlpha = a; poli(c, q, null, '#0b0e07', 4.5); poli(c, q, null, LIME, 2.4); c.globalAlpha = 1; };
  function solta(p, x) { const [a, b, , d] = p.q, u = b.map((v, i) => v - a[i]), v = d.map((k, i) => k - a[i]), n = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]], l = Math.hypot(...n) || 1, m = p.q.reduce((s, o) => s + o[0], 0) / 4; const e = n.map(k => k / l * 58 * x); e[0] += (m - 40) * .1 * x; return p.q.map(o => o.map((k, i) => k + e[i])); }
  function lab(c, W, H, modo, yaw, pit, sel, exp = 0, medidas = 1) {
    const alem = v => [40 + (v[0] - 40) * (1 + .1 * exp), v[1], v[2] + 58 * exp];
    papel(c, W, H); const pe = W < 560, cx = W / 2, cy = H * (pe ? .54 : .53), P = camera(W, H, [yaw, pit, 1750, 40, 215, 0], cx, cy, pe ? 1080 : 1180, 540), F = plano(W, H, cx, cy), N = mesas(W, H, cx, H * .49);
    const m = suave(clamp(modo)), n = suave(clamp(modo - 1)), solto = 1 - clamp(modo * 4); grade(c, P, .8 * (1 - m), 1);
    if (m < 1) { c.save(); for (let k = 0; k < 7; k++) { const o = k * 9; c.globalAlpha = .035 * (1 - m); for (const [a, b, z0, z1] of [[-435, 520, -10, 80], [-435, -375, 0, 45], [435, 520, 0, 75]]) poli(c, [P([a - o + 26, 0, z0 - o]), P([b + o + 26, 0, z0 - o]), P([b + o + 46, 0, z1 + o + 26]), P([a - o + 46, 0, z1 + o + 26])], '#1a2408'); } c.restore(); }
    if (m > 0) { c.fillStyle = '#b9c2a6'; c.globalAlpha = m; for (let x = 14; x < W; x += 28) for (let y = 14; y < H; y += 28) c.fillRect(x, y, 1.6, 1.6); c.globalAlpha = 1; }
    if (n > 0) chapas.forEach((ch, i) => { const [x, y] = N.pos(i), w = CH.w * N.s, h = CH.h * N.s; c.save(); c.globalAlpha = n; c.shadowColor = 'rgba(40,52,10,.25)'; c.shadowBlur = 16; c.shadowOffsetY = 6; c.fillStyle = '#fff'; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.restore(); c.globalAlpha = n; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = '#e1e6d6'; c.lineWidth = 1; for (let k = -h; k < w; k += 9) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + k + h, y + h); c.stroke(); } c.restore(); c.strokeStyle = '#8d977b'; c.strokeRect(x, y, w, h); const u = ch.pecas.reduce((s, p) => s + p.w * p.h, 0) / (CH.w * CH.h) * 100; if (w > 44) { c.fillStyle = '#0b0e07'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `700 13px ${FT}`; c.fillText((w > 74 ? 'Chapa ' : '') + (i + 1), x + w / 2, y - 12); c.font = `600 13px ${FT}`; c.fillStyle = u > 80 ? '#4d6600' : '#6b735e'; c.fillText(Math.round(u) + '%', x + w / 2, y + h + 20); } c.globalAlpha = 1; });
    const L = PECAS.map(p => { const q3 = (exp ? solta(p, exp) : p.q).map(P); return { p, q: n > 0 ? mistura(F(p), N(p), n, 40) : mistura(q3, F(p), m, 40), vis: m > .02 || area(q3) > 0, d: q3.reduce((s, o) => s + o[2], 0) / 4 }; }).filter(o => o.vis).sort((a, b) => b.d - a.d);
    L.forEach(({ p, q }) => { chapa(c, q, p, lerp(p.luz, p.cor === CORAL ? .98 : 1.15, m), 1, 'rgba(10,14,5,.65)', 1); if (sel === p.nome && (m > .5 || solto > 0)) marca(c, q, 1); });
    if (m === 1 && n < 1) { vincos(c, F, 1 - n, 1); c.globalAlpha = 1 - n; const e = F.s; if (e > .5) L.forEach(({ p, q }) => { const bx = Math.abs(q[2][0] - q[0][0]), by = Math.abs(q[2][1] - q[0][1]); if (bx < 66 || by < 30) return; c.fillStyle = 'rgba(255,255,255,.94)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 13px ${FT}`; const x = (q[0][0] + q[2][0]) / 2, y = (q[0][1] + q[2][1]) / 2; c.fillText(`${p.w} × ${p.h}`, x, y); }); c.globalAlpha = 1; }
    letreiro(c, exp ? Object.assign(v => P(alem(v)), P, { esc: v => P.esc(alem(v)) }) : P, { a: solto });
    if (solto > .6 && !pe && medidas && exp < .02) { c.globalAlpha = (solto - .6) / .4; const a = P([-435, 0, 120]), b = P([520, 0, 120]); cota(c, a, b, '955 cm'); const lado = Math.sin(yaw * Math.PI / 180) < 0 ? 1 : 1, e = P([565, 0, 70]), f = P([565, 480, 70]); cota(c, e, f, '480 cm'); c.globalAlpha = 1; }
    // eixos
    if (solto > 0) { const o = [pe ? 34 : 48, H - (pe ? 34 : 48)], R = (v) => { const a = yaw * Math.PI / 180, b = pit * Math.PI / 180, x = v[0] * Math.cos(a) - v[2] * Math.sin(a), z = v[0] * Math.sin(a) + v[2] * Math.cos(a), y = v[1] * Math.cos(b) - z * Math.sin(b); return [o[0] + x * 26, o[1] - y * 26]; }; c.globalAlpha = solto; c.lineWidth = 3; c.lineCap = 'round'; for (const [v, k, t] of [[[1, 0, 0], '#e5482d', 'X'], [[0, 1, 0], '#5f8200', 'Y'], [[0, 0, 1], '#2f6fd6', 'Z']]) { const p = R(v); c.strokeStyle = k; c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(p[0], p[1]); c.stroke(); c.fillStyle = k; c.font = `700 13px ${FT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, o[0] + (p[0] - o[0]) * 1.42, o[1] + (p[1] - o[1]) * 1.42); } c.globalAlpha = 1; }
  }
  // uma bandeja de ACM que se desdobra, u de 0 (dobrada) a 1 (aberta)
  function abertura(c, W, H, u, yaw, pit, ar = [1, 1, 1, 1]) {
    papel(c, W, H); const w = 72, h = 58, d = 34, P = projeta(1500 * Math.min(W / 330, H / 270), W / 2, H * .53, [yaw, pit, 1500, 0, 0, 0]), dob = i => { const a = suave(clamp(u)) * ar[i] * Math.PI / 2; return [d * Math.sin(a), d * Math.cos(a)]; }, [bs, bk] = dob(0), [es, ek] = dob(1), [cs, ck] = dob(2), [ds, dk] = dob(3);
    c.save(); for (let i = 0; i < 9; i++) { const o = i * 4; c.globalAlpha = .03; poli(c, [[-w - o, -h - d - 8, -d - o], [w + o, -h - d - 8, -d - o], [w + o, -h - d - 8, d + o], [-w - o, -h - d - 8, d + o]].map(P), '#1a2408'); } c.restore();
    const face = [[-w, h, 0], [w, h, 0], [w, -h, 0], [-w, -h, 0]], F = [[face, 1, 'A'], [[[-w, h + bs, -bk], [w, h + bs, -bk], [w, h, 0], [-w, h, 0]], 1.16, 'B'], [[[-w, -h, 0], [w, -h, 0], [w, -h - cs, -ck], [-w, -h - cs, -ck]], .62, 'C'], [[[-w - ds, h, -dk], [-w, h, 0], [-w, -h, 0], [-w - ds, -h, -dk]], .76, 'D'], [[[w, h, 0], [w + es, h, -ek], [w + es, -h, -ek], [w, -h, 0]], .84, 'E']];
    F.map(([q, l, n]) => { const t = q.map(P); return { t, l, n, d: t.reduce((x, p) => x + p[2], 0) / 4 }; }).sort((x, y) => y.d - x.d).forEach(({ t, l, n }) => { const frente = area(t) > 0, lz = lerp(l, .98, suave(clamp(u)) * .8); chapa(c, t, { cor: frente ? CORAL : [214, 220, 214] }, frente ? lz : lz * .85, 1, 'rgba(10,14,5,.7)', 1.4); if (frente && Math.abs(area(t)) > 5200) { const x = t.reduce((v, p) => v + p[0], 0) / 4, y = t.reduce((v, p) => v + p[1], 0) / 4; c.fillStyle = 'rgba(255,255,255,.95)'; c.font = `700 ${n === 'A' ? 22 : 15}px ${FT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y); } });
    c.lineCap = 'round'; for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { const l = [P(face[i]), P(face[j])]; for (const [lw, k] of ar[i] > .5 ? [[6, '#0b0e07'], [3.4, LIME]] : [[2, '#0b0e07']]) { traca(c, l); c.strokeStyle = k; c.lineWidth = lw; c.stroke(); } }
  }
  const PERCURSO = { metros: TOTAL / 100, segundos: TOTAL * 10 / 4000 * 60, pecas: chapas[0].pecas.length };
  function cnc(c, W, H, pr, tempo, yaw = -24, pit = 36) {
    const pe = W < 560, g = c.createRadialGradient(W * .5, H * .4, 0, W * .5, H * .5, Math.max(W, H) * .75); g.addColorStop(0, '#2a3122'); g.addColorStop(.5, '#171b12'); g.addColorStop(1, '#0b0d08'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const P = camera(W, H, [yaw, pit, 1130, 0, -18, 0], W / 2, H * .53, pe ? 1090 : 1150, 470);
    c.save(); c.lineWidth = 1; for (let k = -900; k <= 900; k += 90) { const f = .13 * (1 - Math.abs(k) / 980); c.strokeStyle = `rgba(205,244,7,${f})`; traca(c, [P([k, -95, -620]), P([k, -95, 560])]); c.stroke(); if (k > -640 && k < 580) { traca(c, [P([-900, -95, k]), P([900, -95, k])]); c.stroke(); } } c.restore();
    router(c, P, pr, 1, tempo, 1);
  }

  function corte2d(c, W, H, pr) {
    c.fillStyle = '#202529'; c.fillRect(0, 0, W, H); const e = Math.min((W - 48) / CH.h, (H - 130) / CH.w), x0 = (W - CH.h * e) / 2, y0 = (H - CH.w * e) / 2, X = p => [x0 + p[0] * e, y0 + (CH.w - p[1]) * e], h = onde(pr);
    c.fillStyle = '#111416'; c.fillRect(x0, y0, CH.h * e, CH.w * e); c.strokeStyle = '#aeb6bb'; c.lineWidth = 1; c.strokeRect(x0, y0, CH.h * e, CH.w * e); c.lineCap = 'round';
    const l = (a, b, k, w, al, tr) => { c.globalAlpha = al; c.strokeStyle = k; c.lineWidth = w; c.setLineDash(tr ? [5, 5] : []); const p = X(a), q = X(b); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; };
    ROTA.forEach((s, i) => { if (s.pula) l(i ? ROTA[i - 1].b : [0, 0], s.a, '#aeb6bb', 1.5, i <= h.i && pr > 0 ? 1 : .32, 1); l(s.a, s.b, '#aeb6bb', 2, .32); if (pr > 0 && (i < h.i || pr >= 1)) l(s.a, s.b, LIME, 2, 1); else if (i === h.i && pr > 0) l(s.a, h.p, LIME, 2, 1); });
    const p = X(pr > 0 ? h.p : [0, 0]); c.strokeStyle = '#f4f6f7'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p[0] - 14, p[1]); c.lineTo(p[0] + 14, p[1]); c.moveTo(p[0], p[1] - 14); c.lineTo(p[0], p[1] + 14); c.stroke(); c.fillStyle = LIME; c.beginPath(); c.arc(p[0], p[1], 6, 0, 7); c.fill();
  }

  return { corte2d, AVE, ROTA, chapas, historia, passeio, apoio, noite, lab, abertura, cnc, onde, PERCURSO, LETRAS, HEROI, DADOS, CODIGO, PECAS, clamp };
})();
if (typeof module !== 'undefined') module.exports = Cena;
