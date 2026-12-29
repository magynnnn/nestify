// ponte.js: gerado por ferramentas/programas.mjs. Não edite a cópia; edite o modelo e gere de novo.
// Imita window.nestifyDesktop para o programa abrir dentro de um iframe do site, já com um exemplo.
(function () {
  'use strict';
  var CFG = {"programa":"renderlab","pedido":{"id":"exemplo-portico","tipo":"renderlab"},"banco":{"nome":"nestify-3d-planner-projects-m9holg","versao":2,"lojas":[{"nome":"projects","indices":["updatedAt","name"]},{"nome":"projectSummaries","indices":["updatedAt","name"]}]},"exemplo":{"id":"exemplo-portico","name":"Exemplo: pórtico de demonstração","unit":"mm","createdAt":"2026-01-01T00:00:00.000Z","updatedAt":"2026-01-01T00:00:00.000Z","pieces":[{"id":"coluna_inclinada_demo_1","name":"Pórtico Inclinado 300x20x50/90cm","type":"tapered_column","isComponent":true,"contour2D":[{"x":-100,"y":-250},{"x":100,"y":-250},{"x":100,"y":250},{"x":-100,"y":250}],"extrusionDepth":3000,"position":{"x":0,"y":0,"z":0},"rotation":{"x":0,"y":0,"z":0},"color":"#3b82f6","visible":true,"locked":false,"taperedParams":{"height":3000,"bottomWidth":200,"topWidth":200,"bottomDepth":500,"topDepth":900,"alignment":"portico_straight_back","tabWidth":0},"createdAt":"2026-12-29T16:02:16.547Z","updatedAt":"2026-12-29T16:02:16.556Z","unfoldedNet":{"id":"coluna_inclinada_demo_1_net_1798560136566","pieceId":"coluna_inclinada_demo_1","name":"Pórtico Inclinado 300x20x50/90cm (6 Faces Planificadas)","outerContour":[{"x":1092.11,"y":3500},{"x":1092.11,"y":3000},{"x":1092.11,"y":0},{"x":892.11,"y":0},{"x":892.11,"y":3000},{"x":892.11,"y":3500},{"x":396.49,"y":3433.92},{"x":0,"y":6407.6},{"x":892.11,"y":6526.55},{"x":892.11,"y":7426.55},{"x":1092.11,"y":7426.55},{"x":1092.11,"y":6526.55},{"x":1984.21,"y":6407.6},{"x":1587.72,"y":3433.92},{"x":1092.11,"y":3500}],"foldLines":[{"id":"coluna_inclinada_demo_1_fold_2_0","name":"Vinco: Frente / Base (Fundo Inferior) (97.59464336859145°)","start":{"x":892.11,"y":3500},"end":{"x":1092.11,"y":3500},"angleDeg":97.59464336859145,"type":"v_groove"},{"id":"coluna_inclinada_demo_1_fold_2_1","name":"Vinco: Frente / Topo (Tampa Superior) (82.40535663140855°)","start":{"x":1092.11,"y":6526.55},"end":{"x":892.11,"y":6526.55},"angleDeg":82.40535663140855,"type":"v_groove"},{"id":"coluna_inclinada_demo_1_fold_2_5","name":"Vinco: Frente / Lateral Esquerda (90°)","start":{"x":892.11,"y":3500},"end":{"x":892.11,"y":6526.55},"angleDeg":90,"type":"v_groove"},{"id":"coluna_inclinada_demo_1_fold_2_3","name":"Vinco: Frente / Lateral Direita (90°)","start":{"x":1092.11,"y":3500},"end":{"x":1092.11,"y":6526.55},"angleDeg":90,"type":"v_groove"},{"id":"coluna_inclinada_demo_1_fold_0_4","name":"Vinco: Base (Fundo Inferior) / Fundo (Traseira) (90°)","start":{"x":1092.11,"y":3000},"end":{"x":892.11,"y":3000},"angleDeg":90,"type":"v_groove"}],"faceLabels":[{"name":"Frente","center":{"x":992.11,"y":5013.27},"width":200,"height":3027},{"name":"Base (Fundo Inferior)","center":{"x":992.11,"y":3250},"width":200,"height":500},{"name":"Topo (Tampa Superior)","center":{"x":992.11,"y":6976.55},"width":200,"height":900},{"name":"Lateral Esquerda","center":{"x":446.05,"y":4980.23},"width":892,"height":3093},{"name":"Lateral Direita","center":{"x":1538.16,"y":4980.23},"width":892,"height":3093},{"name":"Fundo (Traseira)","center":{"x":992.11,"y":1500},"width":200,"height":3000}],"facePolygons":[{"id":"coluna_inclinada_demo_1_face_2","faceId":2,"name":"Frente","points":[{"x":892.11,"y":3500},{"x":1092.11,"y":3500},{"x":1092.11,"y":6526.55},{"x":892.11,"y":6526.55}],"width":199.9999999999999,"height":3026.55,"areaMm2":605310},{"id":"coluna_inclinada_demo_1_face_0","faceId":0,"name":"Base (Fundo Inferior)","points":[{"x":892.11,"y":3500},{"x":1092.11,"y":3500},{"x":1092.11,"y":3000},{"x":892.11,"y":3000}],"width":199.9999999999999,"height":500,"areaMm2":100000},{"id":"coluna_inclinada_demo_1_face_1","faceId":1,"name":"Topo (Tampa Superior)","points":[{"x":892.11,"y":6526.55},{"x":892.11,"y":7426.55},{"x":1092.11,"y":7426.55},{"x":1092.11,"y":6526.55}],"width":199.9999999999999,"height":900,"areaMm2":180000},{"id":"coluna_inclinada_demo_1_face_5","faceId":5,"name":"Lateral Esquerda","points":[{"x":396.49,"y":3433.92},{"x":892.11,"y":3500},{"x":892.11,"y":6526.55},{"x":0,"y":6407.6}],"width":892.11,"height":3092.63,"areaMm2":2100015.4306500005},{"id":"coluna_inclinada_demo_1_face_3","faceId":3,"name":"Lateral Direita","points":[{"x":1092.11,"y":3500},{"x":1587.72,"y":3433.92},{"x":1984.21,"y":6407.6},{"x":1092.11,"y":6526.55}],"width":892.1000000000001,"height":3092.63,"areaMm2":2099985.4295},{"id":"coluna_inclinada_demo_1_face_4","faceId":4,"name":"Fundo (Traseira)","points":[{"x":1092.11,"y":3000},{"x":892.11,"y":3000},{"x":892.11,"y":0},{"x":1092.11,"y":0}],"width":199.9999999999999,"height":3000,"areaMm2":599999.9999999995}],"cutoutContours":[],"width":1984,"height":7427,"areaMm2":5685310.86015,"color":"#3b82f6","sheetPosition":{"x":60,"y":60,"rotation":0,"isPlaced":true}},"unfoldedFaces":[{"id":"coluna_inclinada_demo_1_face_2","pieceId":"coluna_inclinada_demo_1","name":"Frente","points":[{"x":892.11,"y":3500},{"x":1092.11,"y":3500},{"x":1092.11,"y":6526.55},{"x":892.11,"y":6526.55}],"width":199.9999999999999,"height":3026.55,"areaMm2":605310,"edgeLengths":[199.9999999999999,3026.55,199.9999999999999,3026.55],"color":"#3b82f6","sheetPosition":{"x":60,"y":60,"rotation":0,"isPlaced":true}},{"id":"coluna_inclinada_demo_1_face_0","pieceId":"coluna_inclinada_demo_1","name":"Base (Fundo Inferior)","points":[{"x":892.11,"y":3500},{"x":1092.11,"y":3500},{"x":1092.11,"y":3000},{"x":892.11,"y":3000}],"width":199.9999999999999,"height":500,"areaMm2":100000,"edgeLengths":[199.9999999999999,500,199.9999999999999,500],"color":"#3b82f6","sheetPosition":{"x":299.9999999999999,"y":60,"rotation":0,"isPlaced":true}},{"id":"coluna_inclinada_demo_1_face_1","pieceId":"coluna_inclinada_demo_1","name":"Topo (Tampa Superior)","points":[{"x":892.11,"y":6526.55},{"x":892.11,"y":7426.55},{"x":1092.11,"y":7426.55},{"x":1092.11,"y":6526.55}],"width":199.9999999999999,"height":900,"areaMm2":180000,"edgeLengths":[900,199.9999999999999,900,199.9999999999999],"color":"#3b82f6","sheetPosition":{"x":539.9999999999998,"y":60,"rotation":0,"isPlaced":true}},{"id":"coluna_inclinada_demo_1_face_5","pieceId":"coluna_inclinada_demo_1","name":"Lateral Esquerda","points":[{"x":396.49,"y":3433.92},{"x":892.11,"y":3500},{"x":892.11,"y":6526.55},{"x":0,"y":6407.6}],"width":892.11,"height":3092.63,"areaMm2":2100015.4306500005,"edgeLengths":[500.00575076692866,3026.55,900.0051969849952,2999.9961770808977],"color":"#3b82f6","sheetPosition":{"x":779.9999999999997,"y":60,"rotation":0,"isPlaced":true}},{"id":"coluna_inclinada_demo_1_face_3","pieceId":"coluna_inclinada_demo_1","name":"Lateral Direita","points":[{"x":1092.11,"y":3500},{"x":1587.72,"y":3433.92},{"x":1984.21,"y":6407.6},{"x":1092.11,"y":6526.55}],"width":892.1000000000001,"height":3092.63,"areaMm2":2099985.4295,"edgeLengths":[499.99583848268185,2999.9961770808977,899.9952847098701,3026.55],"color":"#3b82f6","sheetPosition":{"x":1712.1099999999997,"y":60,"rotation":0,"isPlaced":true}},{"id":"coluna_inclinada_demo_1_face_4","pieceId":"coluna_inclinada_demo_1","name":"Fundo (Traseira)","points":[{"x":1092.11,"y":3000},{"x":892.11,"y":3000},{"x":892.11,"y":0},{"x":1092.11,"y":0}],"width":199.9999999999999,"height":3000,"areaMm2":599999.9999999995,"edgeLengths":[199.9999999999999,3000,199.9999999999999,3000],"color":"#3b82f6","sheetPosition":{"x":2644.21,"y":60,"rotation":0,"isPlaced":true}}]}],"cotas":[],"sheetSettings":{"width":5000,"height":1500,"margin":20,"kerf":10},"foldMachiningAllowance":true}};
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
