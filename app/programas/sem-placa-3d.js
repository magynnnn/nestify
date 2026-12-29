// Render Lab e CNC desenham o 3D com a placa de vídeo (WebGLRenderer, do three.js).
// Quando o navegador não oferece placa, comOuSemPlaca entrega no lugar um desenhista com a mesma
// interface, que pinta a mesma cena pelo processador num canvas 2D: sólidos, linhas, grade, luzes e imagens.
// ?sem-placa=1 no endereço força este modo (depois de uma queda da placa e nos testes).
const FORCA = typeof location !== 'undefined' && new URLSearchParams(location.search).has('sem-placa');

export function comOuSemPlaca(ComPlaca) {
  return function WebGLRenderer(op = {}) {
    if (!FORCA) {
      try { return vigia(new ComPlaca(op)); }
      catch (e) { console.info('Nestify: sem placa de vídeo no navegador, desenhando pelo processador.', e?.message || e); }
    }
    window.nestifySemPlaca = true;
    // O fundo animado das telas iniciais é só enfeite: sem placa, fica a cor lisa.
    if (op.powerPreference === 'low-power') throw new Error('Sem placa de vídeo: o fundo animado fica parado.');
    return new PeloProcessador(op);
  };
}

// A placa caiu com o programa aberto e não voltou: recomeça pelo processador.
function vigia(r) {
  let deProposito = false; const solta = r.forceContextLoss?.bind(r), fim = r.dispose.bind(r);
  if (solta) r.forceContextLoss = () => { deProposito = true; solta(); };
  r.dispose = () => { deProposito = true; fim(); };
  r.domElement.addEventListener('webglcontextlost', () => setTimeout(() => {
    if (deProposito || !r.getContext().isContextLost()) return;
    if (parent !== window) parent.postMessage({ tipo: 'nestify:recomeca' }, location.origin);
    const u = new URL(location.href); u.searchParams.set('sem-placa', '1'); location.replace(u);
  }, 2500));
  return r;
}

const SRGB = new Float32Array(4097); for (let i = 0; i <= 4096; i++) { const x = i / 4096; SRGB[i] = 255 * (x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055); }
const srgb = x => SRGB[x <= 0 ? 0 : x >= 1 ? 4096 : x * 4096 | 0];
const aces = x => { x *= .8; const y = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); return y > 1 ? 1 : y; };
const PI1 = 1 / Math.PI, nada = () => {};

// Posições, normais etc. em arrays simples, guardados por geometria enquanto não mudam.
const lidos = new WeakMap();
function le(a, tam) {
  if (!a) return null;
  if (!a.isInterleavedBufferAttribute && a.itemSize === tam && a.array instanceof Float32Array) return a.array;
  const v = a.isInterleavedBufferAttribute ? a.data.version : a.version, g = lidos.get(a); if (g && g.v === v) return g.d;
  const d = new Float32Array(a.count * tam), f = ['getX', 'getY', 'getZ', 'getW']; for (let i = 0; i < a.count; i++) for (let k = 0; k < tam; k++) d[i * tam + k] = k < a.itemSize ? a[f[k]](i) : 1;
  lidos.set(a, { v, d }); return d;
}
const fotos = new WeakMap();
function pixels(t) {
  const im = t?.image; if (!im) return null; const w = im.naturalWidth || im.videoWidth || im.width, h = im.naturalHeight || im.videoHeight || im.height; if (!w || !h || im.complete === false) return null;
  const g = fotos.get(t); if (g && g.v === t.version && g.im === im) return g;
  let d; const k = Math.min(1, 2048 / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
  try { if (im.data) d = im.data instanceof Uint8Array || im.data instanceof Uint8ClampedArray ? im.data : null; else { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); d = x.getImageData(0, 0, W, H).data; } } catch { d = null; }
  if (!d) return null; const p = { v: t.version, im, w: im.data ? w : W, h: im.data ? h : H, d }; fotos.set(t, p); return p;
}

class PeloProcessador {
  constructor(op) {
    const tela = op.canvas || document.createElement('canvas');
    this.domElement = tela; this.isWebGLRenderer = true; this.c = tela.getContext('2d'); if (!this.c) throw new Error('Este navegador não deixa desenhar nesta tela.');
    this.vazada = !!op.alpha; this.caprichada = !!op.preserveDrawingBuffer;
    this.autoClear = this.autoClearColor = this.autoClearDepth = this.autoClearStencil = this.sortObjects = true;
    this.clippingPlanes = []; this.localClippingEnabled = false; this.outputColorSpace = 'srgb'; this.toneMapping = 0; this.toneMappingExposure = 1; this.coordinateSystem = 2000; this.transmissionResolutionScale = 1;
    this.capabilities = { isWebGL2: true, maxTextureSize: 4096, maxCubemapSize: 2048, maxTextures: 16, maxVertexTextures: 16, maxAttributes: 16, maxSamples: 0, samples: 0, precision: 'highp', logarithmicDepthBuffer: false, reversedDepthBuffer: false, getMaxAnisotropy: () => 1, getMaxPrecision: () => 'highp', textureFormatReadable: () => true, textureTypeReadable: () => true };
    const props = new WeakMap(); this.properties = { has: o => props.has(o), get: o => { if (!props.has(o)) props.set(o, {}); return props.get(o); }, remove: o => props.delete(o), update: nada, dispose: nada };
    this.extensions = { has: () => false, get: () => null, init: nada }; this.info = { autoReset: true, memory: { geometries: 0, textures: 0 }, render: { frame: 0, calls: 0, triangles: 0, points: 0, lines: 0 }, programs: [], reset: nada };
    const m = { setMask: nada, setTest: nada, setFunc: nada, setClear: nada, setLocked: nada, reset: nada, getReversed: () => false, setReversed: nada };
    this.state = { buffers: { color: m, depth: m, stencil: m }, enable: nada, disable: nada, reset: nada, setMaterial: nada, setBlending: nada, bindFramebuffer: nada, viewport: nada, scissor: nada, activeTexture: nada, bindTexture: nada, unbindTexture: nada, useProgram: nada };
    this.renderLists = { get: () => ({}), dispose: nada }; this.shadowMap = { enabled: false, autoUpdate: true, needsUpdate: false, type: 1, render: nada }; this.debug = { checkShaderErrors: false, onShaderError: null };
    this.xr = { enabled: false, isPresenting: false, addEventListener: nada, removeEventListener: nada, getSession: () => null, setAnimationLoop: nada, dispose: nada };
    this.larg = tela.clientWidth || tela.width; this.alt = tela.clientHeight || tela.height; this.pr = 1; this.cor = [0, 0, 0]; this.corA = this.vazada ? 0 : 1; this.alvo = null; this.antes = null; this.custo = 0; this.fundo = 0;
    this.gl = { isContextLost: () => false, getExtension: n => n === 'WEBGL_debug_renderer_info' ? { UNMASKED_VENDOR_WEBGL: 0x9245, UNMASKED_RENDERER_WEBGL: 0x9246 } : null, getSupportedExtensions: () => [], getContextAttributes: () => ({}), getError: () => 0, getParameter: p => p === 0x1F01 || p === 0x9246 ? 'Software raster (processador)' : p === 0x1F02 ? 'WebGL 2.0' : p === 0x0D33 ? 4096 : 0, getShaderPrecisionFormat: () => ({ precision: 23 }), RENDERER: 0x1F01, VENDOR: 0x1F00, VERSION: 0x1F02, MAX_TEXTURE_SIZE: 0x0D33, finish: nada, flush: nada, fenceSync: () => null };
  }
  getContext() { return this.gl; } getContextAttributes() { return {}; }
  forceContextLoss() {} forceContextRestore() {} dispose() { clearTimeout(this.volta); this.morto = true; this.F = this.Z = this.foto = null; } resetState() {} initTexture() {} initRenderTarget() {}
  compile() { return new Set(); } compileAsync(s) { return Promise.resolve(s); } setAnimationLoop(f) { cancelAnimationFrame(this.laco); const v = t => { this.laco = requestAnimationFrame(v); f(t); }; if (f) this.laco = requestAnimationFrame(v); }
  getPixelRatio() { return this.pr; } setPixelRatio(v) { if (v === undefined) return; this.pr = v; this.setSize(this.larg, this.alt, false); }
  getSize(v) { return v.set(this.larg, this.alt); } getDrawingBufferSize(v) { return v.set(this.larg * this.pr, this.alt * this.pr).floor(); }
  setSize(w, h, estilo = true) { this.larg = w; this.alt = h; const k = this.pr * (this.caprichada ? Math.min(3, Math.max(1, 1600 / Math.max(w, h, 1))) : 1), W = Math.max(1, Math.floor(w * k)), H = Math.max(1, Math.floor(h * k)), t = this.domElement; if (t.width !== W || t.height !== H) { t.width = W; t.height = H; this.antes = null; } if (estilo) { t.style.width = w + 'px'; t.style.height = h + 'px'; } }
  setDrawingBufferSize(w, h, p) { this.pr = p; this.setSize(w, h, false); }
  setViewport() {} getViewport(v) { return v.set(0, 0, this.larg, this.alt); } getCurrentViewport(v) { return v.set(0, 0, this.larg * this.pr, this.alt * this.pr); } setScissor() {} getScissor(v) { return v.set(0, 0, this.larg, this.alt); } setScissorTest() {} getScissorTest() { return false; } setOpaqueSort() {} setTransparentSort() {}
  getClearColor(v) { return v.setRGB(...this.cor); } setClearColor(c, a = 1) { const k = c?.isColor ? c : null; if (k) this.cor = [k.r, k.g, k.b]; else if (typeof c === 'number') this.cor = [c >> 16 & 255, c >> 8 & 255, c & 255].map(x => (x / 255) ** 2.2); this.corA = this.vazada ? a : 1; this.antes = null; }
  getClearAlpha() { return this.corA; } setClearAlpha(a) { this.corA = this.vazada ? a : 1; this.antes = null; } clear() {} clearColor() {} clearDepth() {} clearStencil() {}
  setRenderTarget(t) { this.alvo = t || null; } getRenderTarget() { return this.alvo; } getActiveCubeFace() { return 0; } getActiveMipmapLevel() { return 0; }
  readRenderTargetPixels(t, x, y, w, h, b) { b?.fill?.(0); } readRenderTargetPixelsAsync(t, x, y, w, h, b) { b?.fill?.(0); return Promise.resolve(b); } copyFramebufferToTexture() {} copyTextureToTexture() {}

  render(cena, cam) {
    if (this.morto) return;
    // Efeitos de foto (brilho, nitidez) pintam em telas intermediárias. Aqui a cena é guardada e sai pronta no passo final.
    if (this.alvo) { if (cena.isScene && !cena.overrideMaterial && !this.alvo.isWebGLCubeRenderTarget && cena.children.length > 1) this.guardada = [cena, cam]; return; }
    if (!cena.isScene) { const m = cena.material; if (m?.isShaderMaterial && this.guardada) { [cena, cam] = this.guardada; } else if (m?.isShaderMaterial) return; }
    const agora = performance.now();
    // O programa pede quadros sem parar. Se a máquina não vence, espera um respiro em vez de travar a página.
    if (!this.caprichada && agora - this.fundo < this.custo * .6) { clearTimeout(this.volta); this.volta = setTimeout(() => this.render(cena, cam), this.custo); return; }
    const lista = this.junta(cena, cam), mesma = this.antes && this.antes.length === lista.marca.length && lista.marca.every((v, i) => v === this.antes[i]);
    let fino = this.caprichada && this.domElement.width * this.domElement.height < 3e6 ? 2 : 1;
    if (mesma) { if (this.fino >= 2 || this.custo * 4 > 500 || agora - this.mudou < 160 || this.domElement.width * this.domElement.height > 3e6) return; fino = 2; } else this.mudou = agora;
    this.antes = lista.marca; this.fino = fino; this.pinta(cena, cam, lista, fino);
    this.fundo = performance.now(); if (fino === 1) this.custo = this.fundo - agora; this.info.render.frame++;
    if (fino === 1) { clearTimeout(this.volta); this.volta = setTimeout(() => this.render(cena, cam), 200); }
  }

  // Lista o que vai aparecer e uma marca com tudo o que muda a imagem: marca igual, nada a repintar.
  junta(cena, cam) {
    cena.updateMatrixWorld?.(); if (!cam.parent) cam.updateMatrixWorld?.();
    const marca = [this.domElement.width, this.domElement.height, this.toneMapping, this.toneMappingExposure, ...cam.matrixWorldInverse.elements, ...cam.projectionMatrix.elements], solidos = [], vidros = [], luzes = [];
    const b = cena.background; if (b?.isColor) marca.push(b.r, b.g, b.b); else if (b) marca.push(b.id || 1, b.version || 0);
    const V = cam.matrixWorldInverse.elements;
    const anda = o => {
      if (!o.visible) return;
      if (o.isLight) { luzes.push(o); marca.push(o.intensity, o.color.r, o.color.g, o.color.b, o.matrixWorld.elements[12], o.matrixWorld.elements[13], o.matrixWorld.elements[14]); }
      else if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.geometry && (!cam.layers || o.layers.test(cam.layers))) {
        const g = o.geometry, e = o.matrixWorld.elements, p = g.attributes.position; marca.push(o.id, g.id, p?.version || 0, g.index?.version || 0, g.drawRange.start, g.drawRange.count, o.count || 0);
        for (let i = 0; i < 16; i++) marca.push(e[i]);
        const ms = Array.isArray(o.material) ? o.material : [o.material], gs = Array.isArray(o.material) && g.groups.length ? g.groups : [null];
        for (const gr of gs) { const m = ms[gr ? gr.materialIndex : 0]; if (!m || !m.visible) continue; const c = m.color, em = m.emissive; marca.push(m.id, m.opacity, c ? c.r : 0, c ? c.g : 0, c ? c.b : 0, em ? em.r + em.g * 3 + em.b * 7 + (m.emissiveIntensity || 0) * 11 : 0, m.map ? m.map.version + m.map.id : 0, m.side, m.depthTest ? 1 : 0);
          (m.transparent ? vidros : solidos).push({ o, m, gr, ordem: o.renderOrder, z: V[2] * e[12] + V[6] * e[13] + V[10] * e[14] }); }
      }
      for (const f of o.children) anda(f);
    };
    anda(cena); solidos.sort((a, b) => a.ordem - b.ordem || b.z - a.z); vidros.sort((a, b) => a.ordem - b.ordem || a.z - b.z);
    return { marca, solidos, vidros, luzes };
  }

  tom(r, g, b) { const o = this.saida; if (this.toneMapping) { const e = this.toneMappingExposure; if (this.toneMapping === 1) { r = Math.min(1, r * e); g = Math.min(1, g * e); b = Math.min(1, b * e); } else { r = aces(r * e); g = aces(g * e); b = aces(b * e); } } o[0] = srgb(r); o[1] = srgb(g); o[2] = srgb(b); return o; }

  pinta(cena, cam, { solidos, vidros, luzes }, S) {
    const t = this.domElement, W = t.width * S, H = t.height * S; this.saida ??= new Float32Array(3);
    if (this.W !== W || this.H !== H || !this.F) { this.W = W; this.H = H; this.F = new Uint32Array(W * H); this.Z = new Float32Array(W * H); }
    this.S = S; this.Z.fill(-1); this.cam = cam; this.cena = cena;
    const f = cena.background, C = cam.matrixWorld.elements; this.olho = [C[12], C[13], C[14]]; this.orto = !!cam.isOrthographicCamera; this.frente = [-C[8], -C[9], -C[10]];
    const cheio = (r, g, b, a) => this.F.fill((a << 24 | b << 16 | g << 8 | r) >>> 0);
    if (f?.isColor) { const [r, g, b] = [srgb(f.r), srgb(f.g), srgb(f.b)].map(Math.round); cheio(r, g, b, 255); }
    else if (f?.isTexture && f.image && !Array.isArray(f.image) && !f.image.data) { try { const c = this.apoio ??= document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(f.image, 0, 0, W, H); const D = new Uint32Array(x.getImageData(0, 0, W, H).data.buffer); if (this.toneMapping) { const l = v => (v / 255) ** 2.2; let ant = -1, novo = 0; for (let i = 0; i < D.length; i++) { const v = D[i]; if (v !== ant) { ant = v; const q = this.tom(l(v & 255), l(v >> 8 & 255), l(v >> 16 & 255)); novo = (0xff000000 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; } D[i] = novo; } } this.F.set(D); c.width = c.height = 1; } catch { cheio(20, 24, 20, 255); } }
    else { const [r, g, b] = this.cor.map(srgb).map(Math.round); cheio(r, g, b, Math.round(this.corA * 255)); }
    // Luzes no espaço do mundo.
    const L = this.L = { amb: [0, 0, 0], hemi: [], dir: [], pon: [] };
    for (const l of luzes) { const k = l.intensity, c = [l.color.r * k, l.color.g * k, l.color.b * k], e = l.matrixWorld.elements;
      if (l.isAmbientLight) for (let i = 0; i < 3; i++) L.amb[i] += c[i]; else if (l.isHemisphereLight) L.hemi.push({ c, s: [l.groundColor.r * k, l.groundColor.g * k, l.groundColor.b * k] });
      else if (l.isDirectionalLight) { const q = l.target?.matrixWorld.elements, d = [e[12] - (q ? q[12] : 0), e[13] - (q ? q[13] : 0), e[14] - (q ? q[14] : 0)], n = Math.hypot(...d) || 1; L.dir.push({ c, d: d.map(x => x / n), l, alvo: q ? [q[12], q[13], q[14]] : [0, 0, 0] }); }
      else if (l.isPointLight || l.isSpotLight) L.pon.push({ c, p: [e[12], e[13], e[14]], alc: l.distance || 0, dec: l.decay ?? 2 });
      else if (l.isRectAreaLight) L.pon.push({ c: c.map(x => x * l.width * l.height * .25), p: [e[12], e[13], e[14]], alc: 0, dec: 2 }); }
    this.amb = cena.environment ? (cena.environmentIntensity ?? 1) : 0;
    const P = cam.projectionMatrix.elements, V = cam.matrixWorldInverse.elements, PV = this.PV = new Float64Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) PV[c * 4 + l] = P[l] * V[c * 4] + P[l + 4] * V[c * 4 + 1] + P[l + 8] * V[c * 4 + 2] + P[l + 12] * V[c * 4 + 3];
    const sol = this.caprichada && this.shadowMap.enabled && L.dir.find(x => x.l.castShadow); this.sol = sol || null; this.K = sol ? new Uint8Array(W * H).fill(255) : null;
    for (const i of solidos) this.objeto(i); if (sol) this.sombra(sol, solidos); this.K = null; for (const i of vidros) this.objeto(i);
    this.mostra(S);
  }

  mostra(S) {
    const t = this.domElement, w = t.width, h = t.height; if (!this.foto || this.foto.width !== w || this.foto.height !== h) this.foto = new ImageData(w, h);
    const D = new Uint32Array(this.foto.data.buffer), F = this.F, W = this.W;
    if (S === 1) D.set(F); else for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * 2 * W + x * 2, a = F[i], b = F[i + 1], c = F[i + W], d = F[i + W + 1];
      if (a === b && a === c && a === d) { D[y * w + x] = a; continue; }
      const rb = (a & 0xff00ff) + (b & 0xff00ff) + (c & 0xff00ff) + (d & 0xff00ff) + 0x20002, ga = (a >>> 8 & 0xff00ff) + (b >>> 8 & 0xff00ff) + (c >>> 8 & 0xff00ff) + (d >>> 8 & 0xff00ff) + 0x20002; D[y * w + x] = (rb >>> 2 & 0xff00ff | (ga >>> 2 & 0xff00ff) << 8) >>> 0; }
    this.c.putImageData(this.foto, 0, 0);
  }

  objeto({ o, m, gr }) {
    if (m.isShaderMaterial) { if (m.uniforms?.uMinorSize) this.grade(m.uniforms); return; }
    const g = o.geometry, pos = le(g.attributes.position, 3); if (!pos) return;
    if (o.isInstancedMesh) { const e = o.matrixWorld.elements, I = o.instanceMatrix.array, M = new Float64Array(16); for (let k = 0; k < o.count; k++) { for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) { let s = 0; for (let j = 0; j < 4; j++) s += e[j * 4 + l] * I[k * 16 + c * 4 + j]; M[c * 4 + l] = s; } this.malha(o, m, gr, g, pos, M); } return; }
    const e = o.matrixWorld.elements; if (o.isMesh) this.malha(o, m, gr, g, pos, e); else if (o.isLine) this.linhas(o, m, gr, g, pos, e); else if (o.isPoints) this.pontos(m, pos, e, g);
  }

  // Luz que chega a um ponto (posição e normal no mundo), já com o tom de tela. Mesmas contas do three para materiais foscos e um brilho simples para os polidos.
  luz(m, x, y, z, nx, ny, nz, vr, vg, vb, s) {
    const c = m.color, L = this.L; let r = (c ? c.r : 1) * vr, g = (c ? c.g : 1) * vg, b = (c ? c.b : 1) * vb;
    if (m.isMeshNormalMaterial) { r = nx * .5 + .5; g = ny * .5 + .5; b = nz * .5 + .5; }
    else if (!m.isMeshBasicMaterial) {
      const metal = m.metalness || 0, asp = m.roughness ?? 1, fosco = 1 - metal * (this.amb ? 1 : .6); let R = L.amb[0], G = L.amb[1], B = L.amb[2], er = 0, eg = 0, eb = 0;
      let vx, vy, vz; if (this.orto) { vx = -this.frente[0]; vy = -this.frente[1]; vz = -this.frente[2]; } else { vx = this.olho[0] - x; vy = this.olho[1] - y; vz = this.olho[2] - z; const n = Math.hypot(vx, vy, vz) || 1; vx /= n; vy /= n; vz /= n; }
      const nv = Math.max(0, nx * vx + ny * vy + nz * vz), a2 = Math.max(.02, asp * asp) ** 2, f0 = .04 * (1 - metal);
      const soma = (lx, ly, lz, cl, k) => { const d = nx * lx + ny * ly + nz * lz; if (d <= 0) return; R += cl[0] * d * k; G += cl[1] * d * k; B += cl[2] * d * k;
        if (asp > .85) return; let hx = lx + vx, hy = ly + vy, hz = lz + vz; const n = Math.hypot(hx, hy, hz) || 1, nh = Math.max(0, (nx * hx + ny * hy + nz * hz) / n), q = nh * nh * (a2 - 1) + 1, e = Math.min(8, a2 / (Math.PI * q * q) * .25 / Math.max(.1, d * .5 + nv * .5)) * d * k; er += e * cl[0]; eg += e * cl[1]; eb += e * cl[2]; };
      for (const h of L.hemi) { const w = ny * .5 + .5; R += h.s[0] + (h.c[0] - h.s[0]) * w; G += h.s[1] + (h.c[1] - h.s[1]) * w; B += h.s[2] + (h.c[2] - h.s[2]) * w; }
      for (const d of L.dir) if (d !== this.escuro) soma(d.d[0], d.d[1], d.d[2], d.c, 1);
      for (const p of L.pon) { const dx = p.p[0] - x, dy = p.p[1] - y, dz = p.p[2] - z, d = Math.hypot(dx, dy, dz) || 1; let k = 1 / Math.max(d ** p.dec, .01); if (p.alc) k *= Math.max(0, 1 - (d / p.alc) ** 4) ** 2; if (k > 1e-9) soma(dx / d, dy / d, dz / d, p.c, k); }
      let ar = 0; if (this.amb) { const ry = 2 * (nx * vx + ny * vy + nz * vz) * ny - vy, fr = f0 + metal * .9 + (1 - nv) ** 5 * (1 - asp) * .8; R += this.amb * 2.4; G += this.amb * 2.4; B += this.amb * 2.4; ar = this.amb * fr * (.35 + .65 * Math.min(1, Math.max(0, ry * 1.6 + .35))) * (1 - asp * .5); }
      const e = m.emissive, ei = m.emissiveIntensity ?? 1, tr = metal, lr = f0 + tr * r, lg = f0 + tr * g, lb = f0 + tr * b;
      r = r * R * PI1 * fosco + er * lr + ar * (metal ? r : 1); g = g * G * PI1 * fosco + eg * lg + ar * (metal ? g : 1); b = b * B * PI1 * fosco + eb * lb + ar * (metal ? b : 1);
      if (e) { r += e.r * ei; g += e.g * ei; b += e.b * ei; }
    }
    const q = m.toneMapped === false ? (this.saida[0] = srgb(r), this.saida[1] = srgb(g), this.saida[2] = srgb(b), this.saida) : this.tom(r, g, b); s[0] = q[0]; s[1] = q[1]; s[2] = q[2];
  }

  malha(o, m, gr, g, pos, M) {
    const n = pos.length / 3, PV = this.PV; if (!(this.X?.length >= n * 4)) { this.X = new Float64Array(n * 4); this.Q = new Float32Array(n * 3); }
    const X = this.X, Q = this.Q, W2 = this.W / 2, H2 = this.H / 2;
    for (let i = 0; i < n; i++) { const a = pos[i * 3], b = pos[i * 3 + 1], c = pos[i * 3 + 2], x = M[0] * a + M[4] * b + M[8] * c + M[12], y = M[1] * a + M[5] * b + M[9] * c + M[13], z = M[2] * a + M[6] * b + M[10] * c + M[14];
      Q[i * 3] = x; Q[i * 3 + 1] = y; Q[i * 3 + 2] = z; X[i * 4] = PV[0] * x + PV[4] * y + PV[8] * z + PV[12]; X[i * 4 + 1] = PV[1] * x + PV[5] * y + PV[9] * z + PV[13]; X[i * 4 + 2] = PV[2] * x + PV[6] * y + PV[10] * z + PV[14]; X[i * 4 + 3] = PV[3] * x + PV[7] * y + PV[11] * z + PV[15]; }
    const nor = m.flatShading ? null : le(g.attributes.normal, 3), cor = m.vertexColors && g.attributes.color ? le(g.attributes.color, 3) : null, foto = m.map && pixels(m.map), uv = foto && le(g.attributes[m.map.channel ? 'uv' + m.map.channel : 'uv'], 2), idx = g.index?.array;
    // Normais: inversa transposta da matriz (só a direção importa).
    const N = [M[5] * M[10] - M[9] * M[6], M[8] * M[6] - M[4] * M[10], M[4] * M[9] - M[8] * M[5], M[9] * M[2] - M[1] * M[10], M[0] * M[10] - M[8] * M[2], M[8] * M[1] - M[0] * M[9], M[1] * M[6] - M[5] * M[2], M[4] * M[2] - M[0] * M[6], M[0] * M[5] - M[4] * M[1]];
    const det = M[0] * N[0] + M[4] * N[3] + M[8] * N[6], vira = det < 0 ? -1 : 1, lado = m.side || 0, total = idx ? idx.length : n;
    let de = Math.max(0, g.drawRange.start), ate = Math.min(total, g.drawRange.start + g.drawRange.count); if (gr) { de = Math.max(de, gr.start); ate = Math.min(ate, gr.start + gr.count); }
    const opa = Math.min(1, m.opacity ?? 1), mistura = m.transparent, a = mistura ? opa : 1; if (a <= .003) return;
    const pinta = { a, soma: m.blending === 2, z: m.depthTest !== false, grava: m.depthWrite !== false, rec: m.polygonOffset ? 1 - Math.max(-.004, Math.min(.004, (m.polygonOffsetFactor + m.polygonOffsetUnits * .25) * .0003)) : 1, foto: uv ? foto : null, corte: m.alphaTest || 0, rep: m.map?.wrapS === 1000, repT: m.map?.wrapT === 1000, vidro: mistura };
    const mt = m.map?.matrix; if (m.map?.matrixAutoUpdate) m.map.updateMatrix(); const te = mt?.elements, tf = m.map?.flipY !== false;
    const K = [new Float64Array(9), new Float64Array(9), new Float64Array(9)], lz = new Float32Array(3), ids = [0, 0, 0], dentro = [];
    for (let k = de; k + 2 < ate; k += 3) {
      ids[0] = idx ? idx[k] : k; ids[1] = idx ? idx[k + 1] : k + 1; ids[2] = idx ? idx[k + 2] : k + 2;
      const i0 = ids[0] * 4, i1 = ids[1] * 4, i2 = ids[2] * 4, w0 = X[i0 + 3], w1 = X[i1 + 3], w2 = X[i2 + 3];
      if (X[i0] > w0 && X[i1] > w1 && X[i2] > w2 || X[i0] < -w0 && X[i1] < -w1 && X[i2] < -w2 || X[i0 + 1] > w0 && X[i1 + 1] > w1 && X[i2 + 1] > w2 || X[i0 + 1] < -w0 && X[i1 + 1] < -w1 && X[i2 + 1] < -w2) continue;
      const p0 = ids[0] * 3, p1 = ids[1] * 3, p2 = ids[2] * 3, ax = Q[p1] - Q[p0], ay = Q[p1 + 1] - Q[p0 + 1], az = Q[p1 + 2] - Q[p0 + 2], bx = Q[p2] - Q[p0], by = Q[p2 + 1] - Q[p0 + 1], bz = Q[p2 + 2] - Q[p0 + 2];
      let fx = (ay * bz - az * by) * vira, fy = (az * bx - ax * bz) * vira, fz = (ax * by - ay * bx) * vira; const fl = Math.hypot(fx, fy, fz); if (!fl) continue; fx /= fl; fy /= fl; fz /= fl;
      const vis = this.orto ? -(fx * this.frente[0] + fy * this.frente[1] + fz * this.frente[2]) : fx * (this.olho[0] - Q[p0]) + fy * (this.olho[1] - Q[p0 + 1]) + fz * (this.olho[2] - Q[p0 + 2]);
      if (lado === 0 && vis <= 0 || lado === 1 && vis >= 0) continue; const s = vis < 0 ? -1 : 1;
      for (let j = 0; j < 3; j++) {
        const v = ids[j], q = K[j]; q[0] = X[v * 4]; q[1] = X[v * 4 + 1]; q[2] = X[v * 4 + 2]; q[3] = X[v * 4 + 3]; let nx = fx, ny = fy, nz = fz;
        if (nor) { const a = nor[v * 3], b = nor[v * 3 + 1], c = nor[v * 3 + 2]; nx = (N[0] * a + N[3] * b + N[6] * c) * vira; ny = (N[1] * a + N[4] * b + N[7] * c) * vira; nz = (N[2] * a + N[5] * b + N[8] * c) * vira; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (nx !== nx) { nx = fx; ny = fy; nz = fz; } }
        if (this.K && j === 0) { this.luz(m, Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2], nx * s, ny * s, nz * s, 1, 1, 1, lz); const c = lz[0] + lz[1] + lz[2]; this.escuro = this.sol; this.luz(m, Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2], nx * s, ny * s, nz * s, 1, 1, 1, lz); this.escuro = null; pinta.k = c > 0 ? Math.min(255, (lz[0] + lz[1] + lz[2]) / c * 255) : 255; }
        this.luz(m, Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2], nx * s, ny * s, nz * s, cor ? cor[v * 3] : 1, cor ? cor[v * 3 + 1] : 1, cor ? cor[v * 3 + 2] : 1, lz); q[4] = lz[0]; q[5] = lz[1]; q[6] = lz[2];
        if (uv) { let u = uv[v * 2], w = uv[v * 2 + 1]; if (te) { const a = te[0] * u + te[3] * w + te[6]; w = te[1] * u + te[4] * w + te[7]; u = a; } q[7] = u; q[8] = tf ? 1 - w : w; }
      }
      if (K[0][2] >= -w0 && K[1][2] >= -w1 && K[2][2] >= -w2) { this.triangulo(K[0], K[1], K[2], pinta, W2, H2); continue; }
      // Parte atrás da câmera: corta no plano mais próximo.
      dentro.length = 0; for (let j = 0; j < 3; j++) { const p = K[j], q = K[(j + 1) % 3], dp = p[2] + p[3], dq = q[2] + q[3]; if (dp >= 0) dentro.push(p); if (dp >= 0 !== dq >= 0) { const f = dp / (dp - dq); dentro.push(p.map((v, i) => v + (q[i] - v) * f)); } }
      for (let j = 2; j < dentro.length; j++) this.triangulo(dentro[0], dentro[j - 1], dentro[j], pinta, W2, H2);
    }
  }

  // Preenche linha a linha com profundidade. d cresce para perto da câmera (evita perda de precisão longe).
  triangulo(A, B, C, m, W2, H2) {
    const W = this.W, H = this.H, F = this.F, Z = this.Z, ia = 1 / A[3], ib = 1 / B[3], ic = 1 / C[3];
    const x0 = (A[0] * ia + 1) * W2, y0 = (1 - A[1] * ia) * H2, x1 = (B[0] * ib + 1) * W2, y1 = (1 - B[1] * ib) * H2, x2 = (C[0] * ic + 1) * W2, y2 = (1 - C[1] * ic) * H2;
    const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (!(Math.abs(det) > 1e-9)) return; const inv = 1 / det, k = m.rec;
    const e1 = (y2 - y0) * inv, e2 = (y1 - y0) * inv, h1 = (x2 - x0) * inv, h2 = (x1 - x0) * inv, dx = (p, q, r) => (q - p) * e1 - (r - p) * e2, dy = (p, q, r) => (r - p) * h2 - (q - p) * h1;
    const d0 = (A[3] - A[2]) * ia * k, d1 = (B[3] - B[2]) * ib * k, d2 = (C[3] - C[2]) * ic * k, Dx = dx(d0, d1, d2), Dy = dy(d0, d1, d2);
    const lisa = A[4] === B[4] && A[4] === C[4] && A[5] === B[5] && A[5] === C[5] && A[6] === B[6] && A[6] === C[6];
    const Rx = lisa ? 0 : dx(A[4], B[4], C[4]), Ry = lisa ? 0 : dy(A[4], B[4], C[4]), Gx = lisa ? 0 : dx(A[5], B[5], C[5]), Gy = lisa ? 0 : dy(A[5], B[5], C[5]), Bx = lisa ? 0 : dx(A[6], B[6], C[6]), By = lisa ? 0 : dy(A[6], B[6], C[6]);
    const T = m.foto; let Ux, Uy, Vx, Vy, Ix, Iy; if (T) { Ux = dx(A[7] * ia, B[7] * ib, C[7] * ic); Uy = dy(A[7] * ia, B[7] * ib, C[7] * ic); Vx = dx(A[8] * ia, B[8] * ib, C[8] * ic); Vy = dy(A[8] * ia, B[8] * ib, C[8] * ic); Ix = dx(ia, ib, ic); Iy = dy(ia, ib, ic); }
    const cheia = m.a >= 1 && !m.soma && !T, a = m.a, i = 1 - a, solida = (0xff000000 | A[6] + .5 << 16 | A[5] + .5 << 8 | A[4] + .5) >>> 0;
    const K = this.K, kk = m.k; const ya = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), yb = Math.min(H, Math.ceil(Math.max(y0, y1, y2) - .5));
    for (let y = ya; y < yb; y++) {
      const py = y + .5; let xl = Infinity, xr = -Infinity;
      for (let l = 0; l < 3; l++) { let ax, ay, bx, by; if (l === 0) { ax = x0; ay = y0; bx = x1; by = y1; } else if (l === 1) { ax = x1; ay = y1; bx = x2; by = y2; } else { ax = x2; ay = y2; bx = x0; by = y0; } if (ay > by || ay === by && ax > bx) { let t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; } if (py < ay || py >= by) continue; const x = ax + (bx - ax) * (py - ay) / (by - ay); if (x < xl) xl = x; if (x > xr) xr = x; }
      const xa = Math.max(0, Math.ceil(xl - .5)), xb = Math.min(W, Math.ceil(xr - .5)); if (xa >= xb) continue;
      const px = xa + .5 - x0, qy = py - y0; let d = d0 + Dx * px + Dy * qy, q = y * W + xa; const fim = y * W + xb, z = m.z, gz = m.grava;
      if (cheia && lisa) { for (; q < fim; q++, d += Dx) if (!z || d >= Z[q]) { if (gz) Z[q] = d; if (K) K[q] = kk; F[q] = solida; } continue; }
      let r = A[4] + Rx * px + Ry * qy, g = A[5] + Gx * px + Gy * qy, b = A[6] + Bx * px + By * qy;
      if (cheia) { for (; q < fim; q++, d += Dx, r += Rx, g += Gx, b += Bx) if (!z || d >= Z[q]) { if (gz) Z[q] = d; if (K) K[q] = kk; F[q] = (0xff000000 | (b < 0 ? 0 : b > 255 ? 255 : b) << 16 | (g < 0 ? 0 : g > 255 ? 255 : g) << 8 | (r < 0 ? 0 : r > 255 ? 255 : r)) >>> 0; } continue; }
      let u = 0, v = 0, w = 0; if (T) { u = A[7] * ia + Ux * px + Uy * qy; v = A[8] * ia + Vx * px + Vy * qy; w = ia + Ix * px + Iy * qy; }
      for (; q < fim; q++, d += Dx, r += Rx, g += Gx, b += Bx, u += Ux, v += Vx, w += Ix) {
        if (z && d < Z[q]) continue; let R = r, G = g, B2 = b, al = a;
        if (T) {
          let tx = u / w, ty = v / w; tx = m.rep ? tx - Math.floor(tx) : tx < 0 ? 0 : tx > 1 ? 1 : tx; ty = m.repT ? ty - Math.floor(ty) : ty < 0 ? 0 : ty > 1 ? 1 : ty; tx = tx * T.w - .5; ty = ty * T.h - .5;
          let ix = Math.floor(tx), iy = Math.floor(ty); const fx = tx - ix, fy = ty - iy, jx = Math.min(T.w - 1, ix + 1), jy = Math.min(T.h - 1, iy + 1); if (ix < 0) ix = 0; if (iy < 0) iy = 0;
          const p = iy * T.w + ix << 2, p1 = iy * T.w + jx << 2, p2 = jy * T.w + ix << 2, p3 = jy * T.w + jx << 2, wd = fx * fy, wb = fx - wd, wc = fy - wd, wa = 1 - fx - wc, D = T.d, ta = (D[p + 3] * wa + D[p1 + 3] * wb + D[p2 + 3] * wc + D[p3 + 3] * wd) / 255;
          R *= (D[p] * wa + D[p1] * wb + D[p2] * wc + D[p3] * wd) / 255; G *= (D[p + 1] * wa + D[p1 + 1] * wb + D[p2 + 1] * wc + D[p3 + 1] * wd) / 255; B2 *= (D[p + 2] * wa + D[p1 + 2] * wb + D[p2 + 2] * wc + D[p3 + 2] * wd) / 255; if (m.corte && ta < m.corte) continue; if (m.vidro) al *= ta;
        }
        if (al <= .003) continue; if (gz) Z[q] = d; if (K) K[q] = kk; this.poe(q, R, G, B2, al, m.soma);
      }
    }
  }
  // Sombra da luz principal nas fotos: um mapa de profundidade visto da luz e, em cada ponto da imagem, a pergunta "algo tapa o sol aqui?".
  sombra(sol, solidos) {
    const n = 2048, D = sol.d, meio = sol.l.shadow.camera.right || 1, [ax, ay, az] = sol.alvo, h = Math.hypot(D[0], D[2]) || 1, U = [D[2] / h, 0, -D[0] / h], V = [D[1] * U[2], D[2] * U[0] - D[0] * U[2], -D[1] * U[0]], k = n / 2 / meio, T = new Float32Array(n * n).fill(-1e30);
    const luz = (x, y, z, o) => { x -= ax; y -= ay; z -= az; o[0] = (U[0] * x + U[2] * z) * k + n / 2; o[1] = (V[0] * x + V[1] * y + V[2] * z) * k + n / 2; o[2] = D[0] * x + D[1] * y + D[2] * z; };
    const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], t3 = [a, b, c];
    for (const { o, gr } of solidos) { if (!o.isMesh || !o.castShadow || o.isInstancedMesh) continue; const g = o.geometry, p = le(g.attributes.position, 3), idx = g.index?.array, M = o.matrixWorld.elements, fim = gr ? gr.start + gr.count : idx ? idx.length : p.length / 3;
      for (let i = gr ? gr.start : 0; i + 2 < fim; i += 3) { for (let j = 0; j < 3; j++) { const v = (idx ? idx[i + j] : i + j) * 3, x = p[v], y = p[v + 1], z = p[v + 2]; luz(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14], t3[j]); }
        const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(det) < 1e-9) continue; const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(n - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(n - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const w1 = ((x + .5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y + .5 - a[1])) / det, w2 = ((b[0] - a[0]) * (y + .5 - a[1]) - (x + .5 - a[0]) * (b[1] - a[1])) / det; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue; const d = a[2] + (b[2] - a[2]) * w1 + (c[2] - a[2]) * w2, q = y * n + x; if (d > T[q]) T[q] = d; } } }
    const I = this.cam.projectionMatrixInverse.elements, C = this.cam.matrixWorld.elements, W = this.W, H = this.H, F = this.F, Z = this.Z, K = this.K, folga = meio * .004, s = [0, 0, 0];
    for (let y = 0, q = 0; y < H; y++) for (let x = 0; x < W; x++, q++) { const f = K[q]; if (f > 250 || Z[q] < 0) continue; const X = (x + .5) / W * 2 - 1, Y = 1 - (y + .5) / H * 2, Q = 1 - Z[q], w = I[3] * X + I[7] * Y + I[11] * Q + I[15], vx = (I[0] * X + I[4] * Y + I[8] * Q + I[12]) / w, vy = (I[1] * X + I[5] * Y + I[9] * Q + I[13]) / w, vz = (I[2] * X + I[6] * Y + I[10] * Q + I[14]) / w;
      luz(C[0] * vx + C[4] * vy + C[8] * vz + C[12], C[1] * vx + C[5] * vy + C[9] * vz + C[13], C[2] * vx + C[6] * vy + C[10] * vz + C[14], s); const sx = s[0] | 0, sy = s[1] | 0; if (sx < 2 || sy < 2 || sx > n - 3 || sy > n - 3) continue; let tapa = 0; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (T[(sy + j) * n + sx + i] > s[2] + folga) tapa++; if (!tapa) continue;
      const e = 1 - (1 - f / 255) * tapa / 25, v = F[q]; F[q] = (v & 0xff000000 | (v >>> 16 & 255) * e << 16 | (v >>> 8 & 255) * e << 8 | (v & 255) * e) >>> 0; }
  }

  poe(q, r, g, b, a, soma) {
    const F = this.F, d = F[q], da = d >>> 24; r = r < 0 ? 0 : r > 255 ? 255 : r; g = g < 0 ? 0 : g > 255 ? 255 : g; b = b < 0 ? 0 : b > 255 ? 255 : b; const dr = d & 255, dg = d >>> 8 & 255, db = d >>> 16 & 255;
    if (soma) { F[q] = (Math.max(da, a * 255) << 24 | Math.min(255, db + b * a) << 16 | Math.min(255, dg + g * a) << 8 | Math.min(255, dr + r * a)) >>> 0; return; }
    if (da === 255) { const i = 1 - a; F[q] = (0xff000000 | db * i + b * a + .5 << 16 | dg * i + g * a + .5 << 8 | dr * i + r * a + .5) >>> 0; return; }
    const D = da / 255 * (1 - a), o = a + D; F[q] = (o * 255 + .5 << 24 | (db * D + b * a) / o + .5 << 16 | (dg * D + g * a) / o + .5 << 8 | (dr * D + r * a) / o + .5) >>> 0;
  }

  linhas(o, m, gr, g, pos, M) {
    const idx = g.index?.array, total = idx ? idx.length : pos.length / 3; let de = Math.max(0, g.drawRange.start), ate = Math.min(total, g.drawRange.start + g.drawRange.count); if (gr) { de = Math.max(de, gr.start); ate = Math.min(ate, gr.start + gr.count); }
    const cor = m.vertexColors && g.attributes.color ? le(g.attributes.color, 3) : null, c = m.color, a = m.transparent ? m.opacity : 1, tr = m.isLineDashedMaterial ? [m.dashSize, m.gapSize, m.scale || 1] : null, z = m.depthTest !== false; if (a <= .003) return;
    const P = this.PV, pega = i => { const v = (idx ? idx[i] : i) * 3, x = pos[v], y = pos[v + 1], q = pos[v + 2]; return { p: [M[0] * x + M[4] * y + M[8] * q + M[12], M[1] * x + M[5] * y + M[9] * q + M[13], M[2] * x + M[6] * y + M[10] * q + M[14]], c: cor ? [cor[v], cor[v + 1], cor[v + 2]] : null }; };
    const passo = o.isLineSegments ? 2 : 1; let corrido = 0;
    const liga = (A, B) => { const k = A.c; const [r, g2, b] = this.tom((c ? c.r : 1) * (k ? k[0] : 1), (c ? c.g : 1) * (k ? k[1] : 1), (c ? c.b : 1) * (k ? k[2] : 1)), R = r, G = g2, Bz = b;
      if (!tr) return this.risco(A.p, B.p, R, G, Bz, a, a, z); const d = [0, 1, 2].map(i => B.p[i] - A.p[i]), n = Math.hypot(...d); if (!n) return; const t1 = tr[0] / tr[2], t2 = (tr[0] + tr[1]) / tr[2]; if (n / t2 > 600) { this.risco(A.p, B.p, R, G, Bz, a * .6, a * .6, z); return; }
      if (passo === 2) corrido = 0; for (let s = -(corrido % t2); s < n; s += t2) { const i = Math.max(0, s) / n, f = Math.min(n, s + t1) / n; if (f > i) this.risco(d.map((v, j) => A.p[j] + v * i), d.map((v, j) => A.p[j] + v * f), R, G, Bz, a, a, z); } corrido += n; };
    let ant = null; for (let i = de; i + 1 < ate; i += passo) { const A = passo === 1 && ant ? ant : pega(i), B = pega(i + 1); liga(A, B); ant = B; } if (o.isLineLoop && ate - de > 2) liga(ant, pega(de));
  }
  // Uma linha do mundo na tela, com 1 pixel de espessura, borda suave e transparência que pode variar de ponta a ponta.
  risco(p, q, r, g, b, a0, a1, z, folga = 1.0006) {
    const P = this.PV, W = this.W, H = this.H, f = v => [P[0] * v[0] + P[4] * v[1] + P[8] * v[2] + P[12], P[1] * v[0] + P[5] * v[1] + P[9] * v[2] + P[13], P[2] * v[0] + P[6] * v[1] + P[10] * v[2] + P[14], P[3] * v[0] + P[7] * v[1] + P[11] * v[2] + P[15]]; let A = f(p), B = f(q);
    // Corta no plano próximo e nas bordas da tela antes de riscar.
    let t0 = 0, t1 = 1; const corta = (da, db) => { if (da < 0 && db < 0) return false; if (da < 0) t0 = Math.max(t0, da / (da - db)); else if (db < 0) t1 = Math.min(t1, da / (da - db)); return t0 < t1; };
    if (!corta(A[2] + A[3], B[2] + B[3]) || !corta(A[3] - A[2], B[3] - B[2]) || !corta(A[3] * 1.01 + A[0], B[3] * 1.01 + B[0]) || !corta(A[3] * 1.01 - A[0], B[3] * 1.01 - B[0]) || !corta(A[3] * 1.01 + A[1], B[3] * 1.01 + B[1]) || !corta(A[3] * 1.01 - A[1], B[3] * 1.01 - B[1])) return;
    const mi = t => A.map((v, i) => v + (B[i] - v) * t), s = mi(t0), e = mi(t1), al = a0 + (a1 - a0) * t0, am = a0 + (a1 - a0) * t1;
    let x0 = (s[0] / s[3] + 1) * W / 2, y0 = (1 - s[1] / s[3]) * H / 2, x1 = (e[0] / e[3] + 1) * W / 2, y1 = (1 - e[1] / e[3]) * H / 2, d0 = (s[3] - s[2]) / s[3] * folga, d1 = (e[3] - e[2]) / e[3] * folga;
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), deita = dx >= dy, L = Math.max(dx, dy); if (!(L > .01)) return; const meia = this.S * .5 * (this.pr > 1.4 ? 1.25 : 1) * Math.hypot(dx, dy) / L, Z = this.Z;
    const a = deita ? x0 : y0, z1 = deita ? x1 : y1, sinal = z1 > a ? 1 : -1, ini = Math.round(a), n = Math.max(1, Math.round(Math.abs(z1 - a))), m0 = deita ? y0 : x0, dm = ((deita ? y1 : x1) - m0) / L, dd = (d1 - d0) / L, da = (am - al) / L, lim = deita ? H : W, lon = deita ? W : H;
    for (let i = 0; i < n; i++) { const k = ini + (sinal > 0 ? i : -i - 1); if (k < 0 || k >= lon) continue; const t = Math.abs(k + .5 - a), c = m0 + dm * t, d = d0 + dd * t, at = al + da * t, u = Math.max(0, Math.floor(c - meia - .5)), v = Math.min(lim - 1, Math.floor(c + meia + .5));
      for (let j = u; j <= v; j++) { const cob = Math.min(1, meia + .5 - Math.abs(j + .5 - c)); if (cob <= .02) continue; const o = deita ? j * W + k : k * W + j; if (z && d < Z[o]) continue; if (z && at >= 1 && cob > .5) Z[o] = d; this.poe(o, r, g, b, cob * at, false); } }
  }
  pontos(m, pos, M, g) {
    const P = this.PV, W = this.W, H = this.H, c = m.color, [r0, g0, b0] = this.tom(c ? c.r : 1, c ? c.g : 1, c ? c.b : 1), r = r0, gg = g0, b = b0;
    for (let i = 0; i < pos.length; i += 3) { const x = M[0] * pos[i] + M[4] * pos[i + 1] + M[8] * pos[i + 2] + M[12], y = M[1] * pos[i] + M[5] * pos[i + 1] + M[9] * pos[i + 2] + M[13], z = M[2] * pos[i] + M[6] * pos[i + 1] + M[10] * pos[i + 2] + M[14], w = P[3] * x + P[7] * y + P[11] * z + P[15], Zc = P[2] * x + P[6] * y + P[10] * z + P[14]; if (Zc < -w) continue;
      const sx = ((P[0] * x + P[4] * y + P[8] * z + P[12]) / w + 1) * W / 2, sy = (1 - (P[1] * x + P[5] * y + P[9] * z + P[13]) / w) * H / 2, d = (w - Zc) / w * 1.001, s = Math.max(1, m.size * this.S * this.pr * (m.sizeAttenuation && !this.orto ? H / this.S / this.pr * .5 / w : 1)) / 2;
      for (let yy = Math.max(0, Math.round(sy - s)); yy < Math.min(H, Math.round(sy + s)); yy++) for (let xx = Math.max(0, Math.round(sx - s)); xx < Math.min(W, Math.round(sx + s)); xx++) { const q = yy * W + xx; if (m.depthTest === false || d >= this.Z[q]) this.poe(q, r, gg, b, m.transparent ? m.opacity : 1, false); } }
  }

  // O chão quadriculado do Render Lab é um efeito da placa. Aqui vira linhas de verdade, que somem com a distância.
  grade(u) {
    const claro = u.uLightMode.value > .5, forca = claro ? .62 : 1, y = -.5, [ox, oy, oz] = this.olho, P = this.cam.projectionMatrix.elements, alt = Math.max(1, this.orto ? 2 / Math.abs(P[5]) : Math.abs(oy - y)), H = this.H / this.S;
    // Ponto do chão para onde a câmera olha: é em volta dele que as linhas são riscadas.
    const f = this.frente, t = f[1] < -.05 ? (y - oy) / f[1] : 0, cx = t > 0 && t < 1e6 ? ox + f[0] * Math.min(t, alt * 6) : ox + f[0] * alt * 2, cz = t > 0 && t < 1e6 ? oz + f[2] * Math.min(t, alt * 6) : oz + f[2] * alt * 2, base = Math.max(alt, Math.hypot(cx - ox, cz - oz));
    const faz = (passo, cor, op) => { const c = cor.value, px = H * passo / base * .9; if (px < 5) return; const N = Math.min(90, Math.ceil(base * 5 / passo)), R = N * passo, k = op * forca * Math.min(1, (px - 5) / 12), r = c.r * 255, g = c.g * 255, bl = c.b * 255, X = Math.round(cx / passo), Q = Math.round(cz / passo), maior = this.passoMaior;
      const some = (x, z) => { const q = Math.hypot(x - cx, z - cz) / R; return q >= 1 ? 0 : k * (1 - q) * (1 - q); };
      for (let i = -N; i <= N; i++) for (let v = 0; v < 2; v++) { const n = (v ? Q : X) + i; if (passo !== maior && n % 10 === 0) continue; const w = n * passo, o = v ? X * passo : Q * passo; for (let s = -6; s < 6; s++) { const m = o + s * R / 6, e = o + (s + 1) * R / 6, a0 = v ? some(m, w) : some(w, m), a1 = v ? some(e, w) : some(w, e); if (a0 + a1 < .02) continue; if (v) this.risco([m, y, w], [e, y, w], r, g, bl, a0, a1, true, 1); else this.risco([w, y, m], [w, y, e], r, g, bl, a0, a1, true, 1); } } };
    this.passoMaior = u.uMajorSize.value; faz(u.uMinorSize.value, u.uMinorColor, .54); faz(u.uMajorSize.value, u.uMajorColor, .96); if (H * u.uMajorSize.value / base < 40) { this.passoMaior = u.uMajorSize.value * 10; faz(this.passoMaior, u.uMajorColor, .96); }
  }
}
