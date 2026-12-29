// ponte.js: gerado por ferramentas/programas.mjs. Não edite a cópia; edite o modelo e gere de novo.
// Imita window.nestifyDesktop para o programa abrir dentro de um iframe do site, já com um exemplo.
(function () {
  'use strict';
  var CFG = {"programa":"cnc","pedido":{"id":"exemplo-letreiro","tipo":"dxf"},"banco":{"nome":"nestify-cnc-recent-dxf","versao":1,"lojas":[{"nome":"files","indices":[]}]},"exemplo":{"nome":"exemplo-letreiro.dxf","texto":"0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1015\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nLWPOLYLINE\n8\nCORTE\n90\n8\n70\n1\n10\n40\n20\n0\n10\n1160\n20\n0\n42\n0.414214\n10\n1200\n20\n40\n10\n1200\n20\n360\n42\n0.414214\n10\n1160\n20\n400\n10\n40\n20\n400\n42\n0.414214\n10\n0\n20\n360\n10\n0\n20\n40\n42\n0.414214\n0\nLWPOLYLINE\n8\nFUROS\n90\n2\n70\n1\n10\n24\n20\n30\n42\n1\n10\n36\n20\n30\n42\n1\n0\nLWPOLYLINE\n8\nFUROS\n90\n2\n70\n1\n10\n1164\n20\n30\n42\n1\n10\n1176\n20\n30\n42\n1\n0\nLWPOLYLINE\n8\nFUROS\n90\n2\n70\n1\n10\n24\n20\n370\n42\n1\n10\n36\n20\n370\n42\n1\n0\nLWPOLYLINE\n8\nFUROS\n90\n2\n70\n1\n10\n1164\n20\n370\n42\n1\n10\n1176\n20\n370\n42\n1\n0\nLWPOLYLINE\n8\nCORTE\n90\n6\n70\n1\n10\n100\n20\n440\n10\n300\n20\n440\n10\n300\n20\n510\n10\n170\n20\n510\n10\n170\n20\n740\n10\n100\n20\n740\n0\nLWPOLYLINE\n8\nCORTE\n90\n8\n70\n1\n10\n440\n20\n440\n10\n480\n20\n440\n42\n0.414214\n10\n570\n20\n530\n10\n570\n20\n650\n42\n0.414214\n10\n480\n20\n740\n10\n440\n20\n740\n42\n0.414214\n10\n350\n20\n650\n10\n350\n20\n530\n42\n0.414214\n0\nLWPOLYLINE\n8\nFUROS\n90\n8\n70\n1\n10\n455\n20\n510\n10\n465\n20\n510\n42\n0.414214\n10\n500\n20\n545\n10\n500\n20\n635\n42\n0.414214\n10\n465\n20\n670\n10\n455\n20\n670\n42\n0.414214\n10\n420\n20\n635\n10\n420\n20\n545\n42\n0.414214\n0\nLWPOLYLINE\n8\nCORTE\n90\n6\n70\n1\n10\n750\n20\n740\n10\n750\n20\n540\n42\n-1\n10\n690\n20\n540\n10\n620\n20\n540\n42\n1\n10\n820\n20\n540\n10\n820\n20\n740\n0\nLWPOLYLINE\n8\nCORTE\n90\n8\n70\n1\n10\n870\n20\n440\n10\n945\n20\n440\n10\n963\n20\n510\n10\n1017\n20\n510\n10\n1035\n20\n440\n10\n1110\n20\n440\n10\n1030\n20\n740\n10\n950\n20\n740\n0\nLWPOLYLINE\n8\nFUROS\n90\n3\n70\n1\n10\n975\n20\n570\n10\n1005\n20\n570\n10\n990\n20\n640\n0\nENDSEC\n0\nEOF\n"}};
  var LIMITE_MS = 4000;

  function montarRegistros() {
    var agora = new Date().toISOString();
    if (CFG.pedido.tipo === 'dxf') {
      return {
        files: {
          id: CFG.pedido.id,
          name: CFG.exemplo.nome,
          bytes: new TextEncoder().encode(CFG.exemplo.texto),
          createdAtIso: agora
        }
      };
    }
    var projeto = JSON.parse(JSON.stringify(CFG.exemplo));
    projeto.createdAt = agora;
    projeto.updatedAt = agora;
    return {
      projects: projeto,
      projectSummaries: {
        id: projeto.id,
        name: projeto.name,
        createdAt: agora,
        updatedAt: agora,
        pieceCount: projeto.pieces.length,
        unit: projeto.unit
      }
    };
  }

  // Regrava o exemplo a cada carga, por cima do que o visitante tenha mexido nele.
  function gravar() {
    return new Promise(function (resolve, reject) {
      var pedido = window.indexedDB.open(CFG.banco.nome, CFG.banco.versao);
      pedido.onupgradeneeded = function () {
        var db = pedido.result;
        CFG.banco.lojas.forEach(function (loja) {
          if (db.objectStoreNames.contains(loja.nome)) return;
          var criada = db.createObjectStore(loja.nome, { keyPath: 'id' });
          loja.indices.forEach(function (indice) { criada.createIndex(indice, indice); });
        });
      };
      pedido.onerror = function () { reject(pedido.error); };
      pedido.onblocked = function () { reject(new Error('Banco ocupado por outra aba.')); };
      pedido.onsuccess = function () {
        var db = pedido.result;
        try {
          var registros = montarRegistros();
          var lojas = Object.keys(registros);
          var transacao = db.transaction(lojas, 'readwrite');
          transacao.oncomplete = function () { db.close(); resolve(); };
          transacao.onerror = transacao.onabort = function () { db.close(); reject(transacao.error); };
          lojas.forEach(function (loja) { transacao.objectStore(loja).put(registros[loja]); });
        } catch (erro) {
          db.close();
          reject(erro);
        }
      };
    });
  }

  // Começa já, antes de o programa montar. Sempre resolve: true se gravou, false se não.
  var gravado = new Promise(function (resolve) {
    var prazo = setTimeout(function () { resolve(false); }, LIMITE_MS);
    function fim(ok) { clearTimeout(prazo); resolve(ok); }
    gravar().then(function () { fim(true); }, function (erro) {
      console.warn('Não foi possível gravar o exemplo.', erro);
      fim(false);
    });
  });

  var entregue = false;
  var ponte = {
    moduleId: CFG.programa,
    closeModule: function () {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ tipo: 'nestify:fechar', programa: CFG.programa }, window.location.origin);
      }
      return Promise.resolve();
    },
    projectRecents: {
      upsert: function (itens) { return Promise.resolve(Array.isArray(itens) ? itens.length : 0); }
    },
    openRequest: {
      take: function () {
        return gravado.then(function (ok) {
          if (!ok || entregue) return undefined;
          entregue = true;
          return { id: CFG.pedido.id, tipo: CFG.pedido.tipo };
        });
      },
      on: function () { return function () {}; }
    }
  };

  // Só o CNC ganha handoffs. No Render Lab, sem eles o programa não oferece o envio ao CNC
  // e orienta a exportar em DXF, o que é verdade no site.
  if (CFG.programa === 'cnc') {
    var semEnvios = function () { return Promise.reject(new Error('Envio indisponível nesta demonstração.')); };
    ponte.handoffs = {
      list: function () { return Promise.resolve({ items: [], warnings: [] }); },
      read: semEnvios,
      enqueue: semEnvios,
      acknowledge: function () { return Promise.resolve(); }
    };
  }

  window.nestifyDesktop = ponte;
})();
