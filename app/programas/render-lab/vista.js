// Quando o exemplo termina de abrir, mostra a peça inteira: vista ISO, sem perspectiva.
(function () {
  var passo = 0, voltas = 0;
  var botao = function (t) { return Array.prototype.find.call(document.querySelectorAll('button'), function (b) { return b.innerText.trim() === t; }); };
  var relogio = setInterval(function () {
    if (++voltas > 240) return clearInterval(relogio);
    if (!passo && document.body.innerText.indexOf('carregado.') < 0) return;
    if (!passo++) { var p = botao('PERS'); if (p) p.click(); return; }
    var iso = botao('ISO'); if (!iso) return;
    if (passo++ === 1) { iso.click(); return; }
    if (passo < 6) return;
    var tudo = document.querySelector('button[title="Enquadrar todos os componentes"], button[title="Enquadrar Todas as Peças (Zoom Extents)"]');
    if (tudo) tudo.click(); clearInterval(relogio);
  }, 250);
  addEventListener('pointerdown', function () { clearInterval(relogio); }, { once: true });
})();
