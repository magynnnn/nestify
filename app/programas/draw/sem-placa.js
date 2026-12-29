// O editor pinta a tela com WebGL2. Quando o navegador não oferece WebGL2, este arquivo entrega
// no lugar um "contexto" que atende só aos comandos que o editor usa (triângulos com cor e textura)
// e pinta pelo processador, num canvas 2D. O editor não percebe a diferença.
// ?sem-placa=1 no endereço força este modo (usado depois de uma queda da placa de vídeo e nos testes).
(() => {
  'use strict';
  const FORCA = new URLSearchParams(location.search).has('sem-placa');
  const original = HTMLCanvasElement.prototype.getContext;
  if (typeof WebGL2RenderingContext === 'undefined') window.WebGL2RenderingContext = class WebGL2RenderingContext {};
  if (typeof WebGLRenderingContext === 'undefined') window.WebGLRenderingContext = class WebGLRenderingContext {};

  HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
    if (tipo !== 'webgl2') return original.call(this, tipo, ...resto);
    if (this.__semPlaca) return this.__semPlaca;
    const gl = FORCA ? null : original.call(this, tipo, ...resto);
    if (gl && !gl.isContextLost()) return gl;
    const c = original.call(this, '2d', { alpha: false });
    if (!c) return null;
    window.nestifySemPlaca = true;
    return (this.__semPlaca = cria(this, c));
  };

  // Mistura de cores já multiplicadas pela transparência, como a placa faz: cor + fundo × (1 − alfa).
  const mistura = (d, rb, g, a) => {
    const i = 255 - a;
    let x = Math.imul(d & 0xff00ff, i) + 0x800080 | 0; x = (x + (x >>> 8 & 0xff00ff) >>> 8) & 0xff00ff;
    let y = (d >>> 8 & 255) * i + 128; y = y + (y >> 8) >> 8;
    x += rb; const o = x & 0x1000100; if (o) x = (x | o - (o >>> 8)) & 0xff00ff;
    y += g; if (y > 255) y = 255;
    return 0xff000000 | x | y << 8;
  };
  const m8 = (a, b) => { const t = a * b + 128; return t + (t >> 8) >> 8; };

  function cria(tela, c2d) {
    const ARRAY = 0x8892, INDICES = 0x8893;
    let W = 0, H = 0, foto = null, F = null; // F: um inteiro ABGR por ponto da tela
    let tex = null, sw = 1, sh = 1, limpa = [0, 0, 0, 0], corte = [0, 0, 0, 0], comCorte = false, marcado = false;
    const bufs = {}, atr = {};
    let vista = null;

    const ajusta = () => { if (W === tela.width && H === tela.height && F) return; W = tela.width; H = tela.height; foto = W && H ? new ImageData(W, H) : null; F = foto && new Uint32Array(foto.data.buffer); };
    const mostra = () => { marcado = false; if (foto && W === tela.width && H === tela.height) c2d.putImageData(foto, 0, 0); };
    const suja = () => { if (!marcado) { marcado = true; queueMicrotask(mostra); } };

    // Lê a textura no ponto (u, v) em pixels dela, com o filtro que o editor pediu.
    let tr = 0, tg = 0, tb = 0, ta = 0;
    const amostra = (T, u, v) => {
      const w = T.w, h = T.h, D = T.d;
      if (T.perto) {
        let x = Math.floor(u), y = Math.floor(v);
        if (T.repete) { x = ((x % w) + w) % w; y = ((y % h) + h) % h; } else { x = x < 0 ? 0 : x >= w ? w - 1 : x; y = y < 0 ? 0 : y >= h ? h - 1 : y; }
        const p = y * w + x << 2; tr = D[p]; tg = D[p + 1]; tb = D[p + 2]; ta = D[p + 3]; return;
      }
      u -= .5; v -= .5; let x0 = Math.floor(u), y0 = Math.floor(v); const fx = u - x0, fy = v - y0; let x1 = x0 + 1, y1 = y0 + 1;
      if (T.repete) { x0 = ((x0 % w) + w) % w; x1 = ((x1 % w) + w) % w; y0 = ((y0 % h) + h) % h; y1 = ((y1 % h) + h) % h; }
      else { x0 = x0 < 0 ? 0 : x0 >= w ? w - 1 : x0; x1 = x1 < 0 ? 0 : x1 >= w ? w - 1 : x1; y0 = y0 < 0 ? 0 : y0 >= h ? h - 1 : y0; y1 = y1 < 0 ? 0 : y1 >= h ? h - 1 : y1; }
      if (fx < .004 && fy < .004) { const p = y0 * w + x0 << 2; tr = D[p]; tg = D[p + 1]; tb = D[p + 2]; ta = D[p + 3]; return; }
      const a = y0 * w + x0 << 2, b = y0 * w + x1 << 2, c = y1 * w + x0 << 2, d = y1 * w + x1 << 2;
      const wd = fx * fy, wb = fx - wd, wc = fy - wd, wa = 1 - fx - wc;
      tr = D[a] * wa + D[b] * wb + D[c] * wc + D[d] * wd; tg = D[a + 1] * wa + D[b + 1] * wb + D[c + 1] * wc + D[d + 1] * wd;
      tb = D[a + 2] * wa + D[b + 2] * wb + D[c + 2] * wc + D[d + 2] * wd; ta = D[a + 3] * wa + D[b + 3] * wb + D[c + 3] * wc + D[d + 3] * wd;
    };

    function triangulos(n, inicio) {
      ajusta(); if (!F || !tex?.d || !bufs[ARRAY] || !bufs[INDICES]) return; suja();
      const T = tex, vb = bufs[ARRAY].d, passo = (atr[0]?.passo || 20) >> 2, idx = new Uint32Array(bufs[INDICES].d.buffer, inicio, n);
      const f = new Float32Array(vb.buffer), B = vb;
      const ox = vista.pos >> 2, ou = vista.uv >> 2, oc = vista.cor, ex = W / sw, ey = H / sh, tw = T.w, th = T.h;
      const cx0 = comCorte ? Math.max(0, corte[0]) : 0, cx1 = comCorte ? Math.min(W, corte[0] + corte[2]) : W;
      const cy0 = comCorte ? Math.max(0, H - corte[1] - corte[3]) : 0, cy1 = comCorte ? Math.min(H, H - corte[1]) : H;
      if (cx0 >= cx1 || cy0 >= cy1) return;

      for (let k = 0; k + 2 < n; k += 3) {
        const i0 = idx[k] * passo, i1 = idx[k + 1] * passo, i2 = idx[k + 2] * passo;
        const x0 = f[i0 + ox] * ex, y0 = f[i0 + ox + 1] * ey, x1 = f[i1 + ox] * ex, y1 = f[i1 + ox + 1] * ey, x2 = f[i2 + ox] * ex, y2 = f[i2 + ox + 1] * ey;
        const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2); if (maxY <= cy0 || minY >= cy1) continue;
        if (Math.max(x0, x1, x2) <= cx0 || Math.min(x0, x1, x2) >= cx1) continue;
        const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (!det || det !== det) continue;
        const ya = Math.max(cy0, Math.ceil(minY - .5)), yb = Math.min(cy1, Math.ceil(maxY - .5)); if (ya >= yb) continue;
        const c0 = (i0 << 2) + oc, c1 = (i1 << 2) + oc, c2 = (i2 << 2) + oc;
        const r0 = B[c0], g0 = B[c0 + 1], b0 = B[c0 + 2], a0 = B[c0 + 3];
        const lisa = B[c1] === r0 && B[c1 + 1] === g0 && B[c1 + 2] === b0 && B[c1 + 3] === a0 && B[c2] === r0 && B[c2 + 1] === g0 && B[c2 + 2] === b0 && B[c2 + 3] === a0;
        const u0 = f[i0 + ou], v0 = f[i0 + ou + 1], u1 = f[i1 + ou], v1 = f[i1 + ou + 1], u2 = f[i2 + ou], v2 = f[i2 + ou + 1];
        const semTex = u0 === u1 && u0 === u2 && v0 === v1 && v0 === v2;
        if (lisa && !(r0 | g0 | b0 | a0)) continue;
        const inv = 1 / det, e1 = (y2 - y0) * inv, e2 = (y1 - y0) * inv, h1 = (x2 - x0) * inv, h2 = (x1 - x0) * inv;
        const dx = (p, q, r) => (q - p) * e1 - (r - p) * e2, dy = (p, q, r) => (r - p) * h2 - (q - p) * h1;

        let cheia = 0, prb = 0, pg = 0, pa = 0;
        let R = r0, G = g0, Bl = b0, A = a0, Rx = 0, Gx = 0, Bx = 0, Ax = 0, Ry = 0, Gy = 0, By = 0, Ay = 0, qr = 255, qg = 255, qb = 255, qa = 255;
        if (semTex) { amostra(T, u0 * tw, v0 * th); qr = tr; qg = tg; qb = tb; qa = ta; }
        if (lisa) {
          if (semTex) { const r = m8(r0, qr | 0), g = m8(g0, qg | 0), b = m8(b0, qb | 0); pa = m8(a0, qa | 0); if (!(r | g | b | pa)) continue; prb = r | b << 16; pg = g; cheia = (0xff000000 | b << 16 | g << 8 | r) >>> 0; }
        } else {
          const s = semTex ? [qr / 255, qg / 255, qb / 255, qa / 255] : [1, 1, 1, 1];
          const p = (j, m) => [B[c0 + j] * m, dx(B[c0 + j], B[c1 + j], B[c2 + j]) * m, dy(B[c0 + j], B[c1 + j], B[c2 + j]) * m];
          [R, Rx, Ry] = p(0, s[0]); [G, Gx, Gy] = p(1, s[1]); [Bl, Bx, By] = p(2, s[2]); [A, Ax, Ay] = p(3, s[3]);
        }
        const Ux = semTex ? 0 : dx(u0, u1, u2) * tw, Uy = semTex ? 0 : dy(u0, u1, u2) * tw, Vx = semTex ? 0 : dx(v0, v1, v2) * th, Vy = semTex ? 0 : dy(v0, v1, v2) * th;
        const U0 = u0 * tw, V0 = v0 * th;

        for (let y = ya; y < yb; y++) {
          const py = y + .5; let xl = Infinity, xr = -Infinity;
          // Cada lado é calculado sempre de cima para baixo: triângulos vizinhos dividem a mesma beirada, sem fresta e sem pintar duas vezes.
          for (let l = 0; l < 3; l++) {
            let ax, ay, bx, by;
            if (l === 0) { ax = x0; ay = y0; bx = x1; by = y1; } else if (l === 1) { ax = x1; ay = y1; bx = x2; by = y2; } else { ax = x2; ay = y2; bx = x0; by = y0; }
            if (ay > by || ay === by && ax > bx) { let t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; }
            if (py < ay || py >= by) continue;
            const x = ax + (bx - ax) * (py - ay) / (by - ay); if (x < xl) xl = x; if (x > xr) xr = x;
          }
          let xa = Math.ceil(xl - .5), xb = Math.ceil(xr - .5); if (xa < cx0) xa = cx0; if (xb > cx1) xb = cx1; if (xa >= xb) continue;
          let q = y * W + xa; const fim = y * W + xb;
          if (lisa && semTex) {
            if (pa === 255) F.fill(cheia, q, fim); else for (; q < fim; q++) F[q] = mistura(F[q], prb, pg, pa);
            continue;
          }
          const px = xa + .5 - x0, qy = py - y0;
          if (semTex) {
            let r = R + Rx * px + Ry * qy, g = G + Gx * px + Gy * qy, b = Bl + Bx * px + By * qy, a = A + Ax * px + Ay * qy;
            for (; q < fim; q++) {
              const ri = r < 0 ? 0 : r > 255 ? 255 : r + .5 | 0, gi = g < 0 ? 0 : g > 255 ? 255 : g + .5 | 0, bi = b < 0 ? 0 : b > 255 ? 255 : b + .5 | 0, ai = a < 0 ? 0 : a > 255 ? 255 : a + .5 | 0;
              if (ai === 255) F[q] = 0xff000000 | bi << 16 | gi << 8 | ri; else if (ri | gi | bi | ai) F[q] = mistura(F[q], ri | bi << 16, gi, ai);
              r += Rx; g += Gx; b += Bx; a += Ax;
            }
            continue;
          }
          let u = U0 + Ux * px + Uy * qy, v = V0 + Vx * px + Vy * qy, r = R + Rx * px + Ry * qy, g = G + Gx * px + Gy * qy, b = Bl + Bx * px + By * qy, a = A + Ax * px + Ay * qy;
          const branca = lisa && r0 === 255 && g0 === 255 && b0 === 255 && a0 === 255;
          for (; q < fim; q++) {
            amostra(T, u, v); u += Ux; v += Vx;
            let ri, gi, bi, ai;
            if (branca) { ri = tr + .5 | 0; gi = tg + .5 | 0; bi = tb + .5 | 0; ai = ta + .5 | 0; }
            else { ri = r * tr / 255 + .5 | 0; gi = g * tg / 255 + .5 | 0; bi = b * tb / 255 + .5 | 0; ai = a * ta / 255 + .5 | 0; if (!lisa) { r += Rx; g += Gx; b += Bx; a += Ax; if (ri < 0) ri = 0; else if (ri > 255) ri = 255; if (gi < 0) gi = 0; else if (gi > 255) gi = 255; if (bi < 0) bi = 0; else if (bi > 255) bi = 255; if (ai < 0) ai = 0; else if (ai > 255) ai = 255; } }
            if (ai === 255) F[q] = 0xff000000 | bi << 16 | gi << 8 | ri; else if (ri | gi | bi | ai) F[q] = mistura(F[q], ri | bi << 16, gi, ai);
          }
        }
      }
    }

    const bytes = d => new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
    const nada = () => {}, objeto = () => ({}), PARAM = { 0x0D33: 8192, 0x1F00: 'Nestify', 0x1F01: 'Processador', 0x1F02: 'WebGL 2.0', 0x8B8C: 'WebGL GLSL ES 3.00', 0x8869: 16 };
    const LOCAL = { a_pos: 0, a_tc: 1, a_srgba: 2 };
    const gl = {
      canvas: tela, isContextLost: () => false, getError: () => 0, getExtension: () => null, getSupportedExtensions: () => [], getContextAttributes: () => ({ alpha: false }),
      getParameter: p => PARAM[p] ?? 0, getShaderParameter: () => true, getProgramParameter: () => true, getShaderInfoLog: () => '', getProgramInfoLog: () => '',
      createShader: objeto, createProgram: objeto, createBuffer: objeto, createTexture: () => ({ w: 0, h: 0, d: null, perto: false, repete: false }), createVertexArray: objeto, createFramebuffer: objeto,
      getAttribLocation: (p, n) => LOCAL[n] ?? -1, getUniformLocation: (p, n) => ({ n }), uniform1i: nada, uniform2f: (l, a, b) => { if (l?.n === 'u_screen_size') { sw = a; sh = b; } },
      vertexAttribPointer: (i, n, t, z, passo, desvio) => { atr[i] = { passo, desvio }; vista = { pos: atr[0]?.desvio ?? 0, uv: atr[1]?.desvio ?? 8, cor: atr[2]?.desvio ?? 16 }; },
      bindBuffer: (a, b) => { bufs[a] = b; }, bufferData: (a, d) => { if (bufs[a] && typeof d !== 'number') bufs[a].d = bytes(d).slice(); }, deleteBuffer: b => { if (b) b.d = null; },
      bindTexture: (a, t) => { tex = t; }, deleteTexture: t => { if (t) t.d = null; },
      texParameteri: (a, p, v) => { if (!tex) return; if (p === 0x2800) tex.perto = v === 0x2600; else if (p === 0x2802) tex.repete = v === 0x2901; },
      texImage2D: (a, n, i, w, h, z, f, t, d) => { if (!tex || n) return; tex.w = w; tex.h = h; tex.d = d ? bytes(d).slice() : new Uint8Array(w * h * 4); },
      texSubImage2D: (a, n, x, y, w, h, f, t, d) => { if (!tex?.d || !d || n) return; const s = bytes(d); for (let l = 0; l < h; l++) tex.d.set(s.subarray(l * w * 4, (l + 1) * w * 4), ((y + l) * tex.w + x) * 4); },
      enable: k => { if (k === 0x0C11) comCorte = true; }, disable: k => { if (k === 0x0C11) comCorte = false; }, scissor: (...r) => { corte = r; },
      clearColor: (...c) => { limpa = c; }, clear: () => { ajusta(); if (F) { F.fill((0xff000000 | limpa[2] * 255 << 16 | limpa[1] * 255 << 8 | limpa[0] * 255) >>> 0); suja(); } },
      drawElements: (m, n, t, inicio) => { if (n) triangulos(n, inicio); },
      readPixels: (x, y, w, h, f, t, d) => { ajusta(); if (!foto || !d) return; const s = foto.data, o = bytes(d); for (let l = 0; l < h; l++) { const de = ((H - 1 - y - l) * W + x) * 4; if (de >= 0 && de + w * 4 <= s.length) o.set(s.subarray(de, de + w * 4), l * w * 4); } }
    };
    // O que o editor chama só por protocolo (programas, estados, limpeza) não muda nada na pintura.
    const alvo = Object.create(WebGL2RenderingContext.prototype);
    for (const n of ['shaderSource', 'compileShader', 'attachShader', 'detachShader', 'deleteShader', 'linkProgram', 'useProgram', 'deleteProgram', 'bindVertexArray', 'deleteVertexArray', 'enableVertexAttribArray', 'disableVertexAttribArray', 'activeTexture', 'pixelStorei', 'generateMipmap', 'blendEquationSeparate', 'blendFuncSeparate', 'colorMask', 'viewport', 'bindFramebuffer', 'deleteFramebuffer', 'framebufferTexture2D', 'flush', 'finish']) Object.defineProperty(alvo, n, { value: nada });
    for (const n in gl) Object.defineProperty(alvo, n, { value: gl[n] });
    return alvo;
  }
})();
