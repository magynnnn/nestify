// Programa carregado mas fora da vista: a página pede quietude e as animações dele esperam.
// Assim os três ficam prontos sem disputar o computador com a animação da página.
(() => {
  const pede = window.requestAnimationFrame.bind(window), solta = window.cancelAnimationFrame.bind(window);
  const fila = new Map(), vale = new Map(); let quieto = false, n = 1e9;
  window.requestAnimationFrame = f => { const id = ++n; if (quieto) fila.set(id, f); else vale.set(id, pede(t => { vale.delete(id); if (quieto) fila.set(id, f); else f(t); })); return id; };
  window.cancelAnimationFrame = id => { fila.delete(id); if (vale.has(id)) { solta(vale.get(id)); vale.delete(id); } };
  window.nestifyQuieto = q => { quieto = q; if (q) return; const antes = [...fila]; fila.clear(); for (const [id, f] of antes) vale.set(id, pede(t => { vale.delete(id); f(t); })); };
})();

// Se o programa não baixar inteiro, avisa a página na hora, sem esperar o prazo.
addEventListener('error', function (e) { if (e.target && e.target.tagName === 'SCRIPT' && parent !== window) parent.postMessage('nestify:draw-error', location.origin); }, true);
