// O launcher de demonstração dentro da página. Ele e os programas carregam assim que a pessoa entra no site, um por vez.
// O programa aberto ocupa a janela inteira do launcher, com uma barra fina para voltar.
// Cada programa carrega uma vez só, escondido, e continua vivo depois de fechado: abrir é só mostrar.
// Enquanto carrega: o Draw mostra o andamento de verdade; Render Lab e CNC mostram a própria tela em foto, que também fica se eles não abrirem.
// Recados: o launcher manda {type:'nestify-site:abrir', id}; o programa manda {tipo:'nestify:fechar', programa}.
{
  const LARG = 1280, PRAZO = 20000;
  const PROG = {
    draw: ['Nestify Draw', 'app/programas/draw/index.html?nestify-host=1'], renderlab: ['Nestify Render Lab', 'app/programas/render-lab/index.html', 'img/renderlab.jpg'], cnc: ['Nestify CNC', 'app/programas/cnc/index.html', 'img/cnc.jpg'],
    dxf: ['Nestify DXF'], veene: ['Veene'], cortex: ['Nestify Cortex']
  };
  const caixa = document.getElementById('vivo'), palco = document.getElementById('vivo-palco'), estado = document.getElementById('vivo-estado');
  const barra = document.getElementById('vivo-barra'), nome = document.getElementById('vivo-nome'), voltar = document.getElementById('vivo-volta'), sec = document.getElementById('launcher');
  const area = document.getElementById('vivo-area'), folha = document.getElementById('vivo-prog');
  const carga = document.getElementById('vivo-carga'), fala = document.getElementById('vivo-fala'), nivel = document.getElementById('vivo-nivel'), denovo = document.getElementById('vivo-denovo');
  const estreita = matchMedia('(max-width:760px)');
  let casa = null, prog = null, sonda = 0, prazo = 0, pronto = false, falhou = false;

  const mede = (q, onde = palco) => { const w = onde.clientWidth, h = onde.clientHeight; if (!q || !w || !h) return; const l = onde === palco ? LARG : Math.max(LARG, w), e = w / l; q.style.width = l + 'px'; q.style.height = Math.ceil(h / e) + 'px'; q.style.transform = `scale(${e})`; };
  const quadro = (titulo, src) => { const q = document.createElement('iframe'); q.title = titulo; q.src = src; return q; };
  const dentro = q => { try { return q.contentDocument; } catch { return null; } };
  const diz = t => { estado.textContent = t; estado.hidden = !t; };

  // Sem nada para rolar dentro do launcher, a roda rola a página.
  const rola = (alvo, dy) => { for (let e = alvo; e && e.nodeType === 1; e = e.parentElement) { const s = e.scrollHeight - e.clientHeight; if (s <= 1) continue; const o = e.ownerDocument.defaultView.getComputedStyle(e).overflowY, r = e === e.ownerDocument.scrollingElement ? o !== 'hidden' && o !== 'clip' : o === 'auto' || o === 'scroll'; if (r && (dy < 0 ? e.scrollTop > .5 : e.scrollTop < s - .5)) return true; } return false; };
  const ligados = new WeakSet();
  const roda = doc => {
    if (!doc || ligados.has(doc)) return; ligados.add(doc);
    doc.addEventListener('wheel', e => { if (!e.cancelable || e.defaultPrevented || e.ctrlKey || !e.deltaY || rola(e.target, e.deltaY)) return; e.preventDefault(); scrollBy({ top: e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1), behavior: 'instant' }); }, { passive: false });
  };

  const central = () => dentro(casa)?.querySelector('iframe')?.contentDocument;
  const vivos = new Map(); // id -> { q, pronto, prazo, parte, fala, erro }
  const quieto = (v, q) => { try { v.q.contentWindow.nestifyQuieto?.(q); } catch { /* já saiu */ } };
  const esconde = v => { v.q.inert = true; v.q.classList.remove('aberto'); if (v.pronto) quieto(v, true); };
  const fecha = () => { if (!prog) return; const v = vivos.get(prog); if (v) esconde(v); prog = null; folha.classList.remove('aberta'); sec.classList.remove('com-prog'); if (casa) { casa.inert = false; casa.focus({ preventScroll: true }); } };
  // A tela de espera do programa aberto. Some só quando ele está mesmo na tela.
  const pinta = () => {
    const v = vivos.get(prog), [n, src, foto] = PROG[prog] || []; if (!n) return;
    const ok = v?.pronto; carga.classList.toggle('foi', !!ok); carga.inert = !!ok; if (ok) return;
    const erro = src && (v ? v.erro : true), semProg = !src;
    carga.classList.toggle('foto', !!foto); carga.style.backgroundImage = foto ? `url(${foto})` : ''; carga.classList.toggle('falhou', !!(erro || semProg)); carga.classList.toggle('anda', !v?.parte);
    document.getElementById('vivo-carga-n').textContent = n; nivel.style.transform = `scaleX(${(v?.parte || 0) / 100})`; denovo.hidden = !(erro && !foto);
    fala.textContent = semProg ? `O ${n} abre no programa instalado no seu computador.` : erro ? foto ? `Esta é uma imagem do ${n}. Para usar de verdade, baixe o Launcher.` : `O ${n} não abriu aqui. Confira a internet e tente de novo.` : v.fala || (foto ? `Abrindo o ${n}…` : 'Preparando o editor…');
  };
  const desiste = () => { clearInterval(sonda); casa?.remove(); casa = null; falhou = true; sec.classList.remove('carrega'); sec.classList.add('sem'); diz(''); };

  const descarta = id => { const v = vivos.get(id); if (!v) return; clearTimeout(v.prazo); v.q.remove(); vivos.delete(id); };
  const falhaProg = id => { const v = vivos.get(id); if (!v || v.pronto) return; clearTimeout(v.prazo); v.erro = true; v.q.remove(); if (prog === id) pinta(); segue(); };
  // Prazo sem nenhuma notícia. Com a aba escondida o navegador segura tudo, então o prazo espera junto.
  const conta = (id, t = PRAZO) => { const v = vivos.get(id); if (!v) return; clearTimeout(v.prazo); v.prazo = setTimeout(() => document.hidden ? conta(id, t) : falhaProg(id), t); };
  const chegou = id => { const v = vivos.get(id); if (!v || v.pronto || v.erro) return; clearTimeout(v.prazo); v.pronto = true; if (prog === id) mostra(id); else setTimeout(() => prog !== id && quieto(v, true), 300); segue(); };
  const mostra = id => { const v = vivos.get(id), { q } = v; quieto(v, false); q.inert = false; q.classList.add('aberto'); pinta(); q.focus({ preventScroll: true }); };
  const noticia = (id, muda, t) => { const v = vivos.get(id); if (!v || v.erro) return; Object.assign(v, muda); conta(id, t); if (prog === id) pinta(); };

  // Montar um programa ocupa o navegador por um instante. Fora da vista, ele espera a pessoa parar de rolar.
  let mexeu = 0; for (const e of ['scroll', 'wheel', 'touchmove', 'pointerdown', 'keydown']) addEventListener(e, () => mexeu = performance.now(), { passive: true, capture: true });
  const calmo = quer => new Promise(vai => { const ve = () => quer() || !document.hidden && performance.now() - mexeu > 1200 ? vai() : setTimeout(ve, 120); ve(); });
  window.nestifyVez = async janela => { const id = [...vivos.keys()].find(k => vivos.get(k).q.contentWindow === janela); if (!id) return; clearTimeout(vivos.get(id).prazo); await calmo(() => prog === id); noticia(id, { parte: 100, fala: 'Montando a tela…' }, 70000); };

  function carrega(id) {
    const [n, src] = PROG[id]; if (!src || vivos.has(id)) return;
    const q = quadro(n, src), v = { q, pronto: false, prazo: 0 }; q.inert = true; vivos.set(id, v);
    // Render Lab e CNC: prontos quando a tela deles tem conteúdo e continua lá.
    if (id !== 'draw') q.addEventListener('load', () => { let bons = 0; const ve = () => { if (vivos.get(id) !== v || v.pronto || v.erro) return; const r = dentro(q)?.getElementById('root'); bons = r?.querySelector('button') && r.textContent.length > 80 ? bons + 1 : 0; if (bons > 2) chegou(id); else setTimeout(ve, 150); }; ve(); });
    conta(id, 45000); area.append(q); mede(q, area);
  }
  denovo.onclick = () => { const id = prog; descarta(id); carrega(id); pinta(); voltar.focus({ preventScroll: true }); };
  // Um programa escondido não pode tomar o teclado de quem está lendo a página.
  let ultimo = null;
  addEventListener('focusin', e => { if (!area.contains(e.target)) ultimo = e.target; });
  addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (!area.contains(a) || a.classList.contains('aberto')) return; a.blur(); window.focus(); if (ultimo?.isConnected) ultimo.focus({ preventScroll: true }); }));
  // Um por vez: o Draw primeiro, que é o maior. Quem economiza dados só carrega o que abrir.
  const fila = navigator.connection?.saveData ? [] : ['draw', 'renderlab', 'cnc'];
  const segue = () => { const id = fila.shift(); if (id) calmo(() => prog === id).then(() => vivos.has(id) ? segue() : carrega(id)); };

  function abreProg(id) {
    prog = id; nome.textContent = PROG[id][0]; folha.classList.add('aberta'); sec.classList.add('com-prog'); if (casa) casa.inert = true; diz('');
    voltar.focus({ preventScroll: true });
    if (vivos.get(id)?.erro) descarta(id);
    carrega(id); if (vivos.get(id)?.pronto) mostra(id); else pinta();
  }

  const veio = (fonte, dona) => { try { return !!fonte && !!dona && (fonte === dona || fonte.parent === dona); } catch { return false; } };
  addEventListener('message', e => {
    if (e.origin !== location.origin) return;
    const d = e.data;
    const id = [...vivos.keys()].find(k => veio(e.source, vivos.get(k).q.contentWindow));
    if (id) {
      const sai = () => { if (prog === id) fecha(); descarta(id); fila.push(id); segue(); };
      // O Draw é maior: manda recados próprios de andamento, pronto, erro e saída.
      if (d?.tipo === 'nestify:draw-carga') noticia(id, { parte: d.parte, fala: `Baixando o editor, ${d.parte}%` }, 45000);
      else if (d?.tipo === 'nestify:draw-recomeca' || d?.tipo === 'nestify:recomeca') { const v = vivos.get(id); v.pronto = false; if (prog === id) v.q.classList.remove('aberto'); noticia(id, { parte: 0, fala: 'Ajustando para este computador…' }, 45000); }
      else if (d === 'nestify:draw-ready') chegou(id);
      else if (d === 'nestify:draw-error') falhaProg(id);
      else if (d === 'nestify:draw-exit' || d?.tipo === 'nestify:fechar' && d.programa === id) sai();
      return;
    }
    if (prog || !casa) return;
    if (d?.type === 'nestify-site:abrir' && Object.hasOwn(PROG, d.id) && veio(e.source, casa.contentWindow)) abreProg(d.id);
  });
  voltar.onclick = fecha;

  // Para os botões do resto da página: leva até a janela e abre o programa nela. false: a janela não serve aqui.
  const vaiPara = id => { if (prog === id) return; if (prog) fecha(); central()?.querySelector(`.navbtn[data-view="${id === 'renderlab' ? 'render' : id}"]`)?.click(); abreProg(id); };
  window.abreNoLauncher = id => {
    if (estreita.matches || falhou || !PROG[id]) return false;
    comeca(); vaiPara(id);
    caixa.scrollIntoView({ block: caixa.offsetHeight > innerHeight ? 'start' : 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
    return true;
  };
  barra.addEventListener('keydown', e => { if (e.key === 'Escape') fecha(); });

  function comeca() {
    if (casa || falhou || estreita.matches) return;
    sec.classList.add('carrega'); diz('Abrindo o launcher…');
    casa = quadro('Nestify Launcher de demonstração', 'app/launcher-real/index.html?v=3');
    casa.addEventListener('load', () => {
      roda(dentro(casa)); clearInterval(sonda);
      sonda = setInterval(() => {
        const m = casa && dentro(casa)?.querySelector('iframe')?.contentDocument; if (!m) return; roda(m);
        if (!m.querySelector('.shell .navbtn') || m.documentElement.classList.contains('waiting')) return;
        clearInterval(sonda); clearTimeout(prazo); pronto = true; sec.classList.remove('carrega'); sec.classList.add('pronto'); diz(''); setTimeout(segue, 300);
      }, 150);
    });
    prazo = setTimeout(() => { if (!pronto) desiste(); }, PRAZO);
    palco.append(casa); mede(casa);
  }

  new ResizeObserver(() => { mede(casa); for (const v of vivos.values()) mede(v.q, area); }).observe(palco);
  // A primeira imagem da página sai antes; logo depois começa o carregamento.
  const entra = () => setTimeout(comeca, 400); if (document.readyState === 'complete') entra(); else addEventListener('load', entra, { once: true });
  estreita.addEventListener?.('change', () => { comeca(); });
}
