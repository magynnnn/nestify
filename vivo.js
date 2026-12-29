// O launcher de demonstração dentro da página. Carrega quando a janela está perto da tela;
// até ele pintar, e se não abrir, fica a imagem com os botões que abrem cada programa em tela cheia.
// O programa abre dentro da janela, ao lado do menu, que continua à vista e funcionando.
// Cada programa carrega uma vez só, adiantado e escondido, e continua vivo depois de fechado: abrir é só mostrar.
// Recados: o launcher manda {type:'nestify-site:abrir', id}; o programa manda {tipo:'nestify:fechar', programa}.
{
  const LARG = 1280, PRAZO = 20000;
  const PROG = {
    draw: ['Nestify Draw', 'app/programas/draw/index.html?nestify-host=1'], renderlab: ['Nestify Render Lab', 'app/programas/render-lab/index.html'], cnc: ['Nestify CNC', 'app/programas/cnc/index.html'],
    dxf: ['Nestify DXF'], veene: ['Veene'], cortex: ['Nestify Cortex']
  };
  const caixa = document.getElementById('vivo'), palco = document.getElementById('vivo-palco'), estado = document.getElementById('vivo-estado');
  const barra = document.getElementById('vivo-barra'), nome = document.getElementById('vivo-nome'), voltar = document.getElementById('vivo-volta'), sec = document.getElementById('launcher');
  const area = document.getElementById('vivo-area'), folha = document.getElementById('vivo-prog');
  const estreita = matchMedia('(max-width:760px)');
  let casa = null, prog = null, miolo = null, espera = null, sonda = 0, prazo = 0, pronto = false, falhou = false;

  const mede = (q, onde = palco) => { const w = onde.clientWidth, h = onde.clientHeight; if (!q || !w || !h) return; const e = w / LARG; q.style.width = LARG + 'px'; q.style.height = Math.ceil(h / e) + 'px'; q.style.transform = `scale(${e})`; };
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
  const vivos = new Map(); // id -> { q, pronto, prazo }
  const esconde = v => { v.q.inert = true; v.q.classList.remove('aberto'); };
  const solta = () => { const v = vivos.get(prog); if (v) esconde(v); prog = null; folha.classList.remove('aberta'); sec.classList.remove('com-prog'); diz(''); if (miolo) miolo.inert = false; miolo = null; };
  const fecha = () => { if (!prog) return; solta(); casa.focus({ preventScroll: true }); };
  // Só a parte ao lado do menu fica coberta. Um clique no menu fecha o programa e troca de página.
  const menus = new WeakSet();
  const divide = (cobre = true) => {
    const m = central(), menu = m?.querySelector('.sidebar'); if (!menu) return;
    folha.parentElement.style.setProperty('--menu', menu.offsetWidth / LARG * 100 + '%');
    if (cobre) miolo = m.querySelector('.main'); if (miolo) miolo.inert = true;
    if (!menus.has(m)) { menus.add(m); m.addEventListener('click', e => { const b = e.target.closest?.('.navbtn'); if (!b) return; if (prog) solta(); if (b.dataset.view === 'draw') carrega('draw'); }, true); m.addEventListener('pointerover', e => { if (e.target.closest?.('.navbtn[data-view="draw"]')) carrega('draw'); }); }
  };
  const desiste = () => { clearInterval(sonda); casa?.remove(); casa = null; falhou = true; sec.classList.remove('carrega'); sec.classList.add('sem'); diz(''); };

  const descarta = id => { const v = vivos.get(id); if (!v) return; clearTimeout(v.prazo); v.q.remove(); vivos.delete(id); };
  const falhaProg = id => { descarta(id); if (prog === id) diz(`Não foi possível abrir o ${PROG[id][0]} aqui.`); segue(); };
  const conta = (id, t = PRAZO) => { const v = vivos.get(id); clearTimeout(v.prazo); v.prazo = setTimeout(falhaProg, t, id); };
  const chegou = id => { const v = vivos.get(id); if (!v || v.pronto) return; clearTimeout(v.prazo); v.pronto = true; if (prog === id) mostra(id); segue(); };
  const mostra = id => { const { q } = vivos.get(id); diz(''); q.inert = false; q.classList.add('aberto'); q.focus({ preventScroll: true }); };

  function carrega(id) {
    const [n, src] = PROG[id]; if (!src || vivos.has(id)) return;
    const q = quadro(n, src); q.inert = true; vivos.set(id, { q, pronto: false, prazo: 0 });
    q.addEventListener('load', () => { if (dentro(q)?.getElementById('root')) chegou(id); });
    conta(id); area.append(q); mede(q, area);
  }
  // Um programa escondido não pode tomar o teclado de quem está lendo a página.
  let ultimo = null;
  addEventListener('focusin', e => { if (!area.contains(e.target)) ultimo = e.target; });
  addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (!area.contains(a) || a.classList.contains('aberto')) return; a.blur(); window.focus(); if (ultimo?.isConnected) ultimo.focus({ preventScroll: true }); }));
  // Um por vez, com o launcher já na tela. O Draw (19 MB) espera a pessoa mostrar interesse.
  const fila = navigator.connection?.saveData ? [] : ['renderlab', 'cnc'];
  const segue = () => { const id = fila.shift(); if (id) (window.requestIdleCallback || setTimeout)(() => vivos.has(id) ? segue() : carrega(id)); };

  function abreProg(id) {
    const [n, src] = PROG[id];
    prog = id; nome.textContent = n; divide(); folha.classList.add('aberta'); sec.classList.add('com-prog');
    voltar.focus({ preventScroll: true });
    if (!src) return diz(`O ${n} abre no programa instalado no seu computador.`);
    carrega(id);
    if (vivos.get(id).pronto) mostra(id); else diz(`Abrindo o ${n}…`);
  }

  const veio = (fonte, dona) => { try { return !!fonte && !!dona && (fonte === dona || fonte.parent === dona); } catch { return false; } };
  addEventListener('message', e => {
    if (e.origin !== location.origin || !casa) return;
    const d = e.data;
    const id = [...vivos.keys()].find(k => veio(e.source, vivos.get(k).q.contentWindow));
    if (id) {
      const sai = () => { if (prog === id) fecha(); descarta(id); };
      // O Draw é maior: manda recados próprios de andamento, pronto, erro e saída.
      if (d?.tipo === 'nestify:draw-carga') { if (prog === id) diz(`Abrindo o Nestify Draw… ${d.parte}%`); conta(id, 45000); }
      else if (d === 'nestify:draw-ready') chegou(id);
      else if (d === 'nestify:draw-error') falhaProg(id);
      else if (d === 'nestify:draw-exit' || d?.tipo === 'nestify:fechar' && d.programa === id) sai();
      return;
    }
    if (prog) return;
    if (d?.type === 'nestify-site:abrir' && Object.hasOwn(PROG, d.id) && veio(e.source, casa.contentWindow)) abreProg(d.id);
  });
  voltar.onclick = fecha;

  // Para os botões do resto da página: leva até a janela e abre o programa nela. false: a janela não serve aqui.
  const vaiPara = id => { if (prog === id) return; if (prog) solta(); central()?.querySelector(`.navbtn[data-view="${id === 'renderlab' ? 'render' : id}"]`)?.click(); abreProg(id); };
  window.abreNoLauncher = id => {
    if (estreita.matches || falhou || !PROG[id]) return false;
    comeca(); if (pronto) vaiPara(id); else espera = id;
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
        clearInterval(sonda); clearTimeout(prazo); pronto = true; sec.classList.remove('carrega'); sec.classList.add('pronto'); diz(''); divide(false); if (espera) { const id = espera; espera = null; vaiPara(id); } setTimeout(segue, 600);
      }, 150);
    });
    prazo = setTimeout(() => { if (!pronto) desiste(); }, PRAZO);
    palco.append(casa); mede(casa);
  }

  new ResizeObserver(() => { mede(casa); for (const v of vivos.values()) mede(v.q, area); }).observe(palco);
  new IntersectionObserver((l, o) => { if (l.some(x => x.isIntersecting) && !estreita.matches) { o.disconnect(); comeca(); } }, { rootMargin: '100% 0px' }).observe(caixa);
  estreita.addEventListener?.('change', () => { if (!estreita.matches && caixa.getBoundingClientRect().top < innerHeight * 2) comeca(); });
}
