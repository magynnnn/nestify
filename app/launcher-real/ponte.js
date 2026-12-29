// Ponte de demonstração: imita o window.nestifyDesktop do preload do Electron dentro do site.
// Formato copiado de electron/preload.cjs, electron/modules/service.mjs, package-manager.mjs e addons.mjs.
// Nada é baixado nem instalado e nenhuma rede é chamada. O estado vive só na memória desta página.
(() => {
  // O aviso "importar meus projetos" não vem da ponte: o Launcher só o esconde por esta chave dele.
  try { localStorage.setItem('nestify.home.legacy-dismissed', 'true'); } catch { /* armazenamento bloqueado */ }

  // A abertura animada do Launcher dura uns 5 s. Só a primeira leitura do modo rápido (a que decide se
  // a abertura toca) responde "true"; as seguintes dizem a verdade, então as outras animações ficam.
  try {
    const dono = window.Storage ? window.Storage.prototype : window.localStorage;
    const ler = dono.getItem;
    dono.getItem = function (chave) {
      if (chave !== 'nestify.home.fast-mode') return ler.call(this, chave);
      dono.getItem = ler;
      return 'true';
    };
  } catch { /* armazenamento bloqueado */ }

  const MB = 1024 * 1024;
  // [espera em ms, percentual]: ritmo irregular de download, sempre crescente (3,4 s no total).
  const RITMO = [[0, 0], [120, 2], [260, 7], [180, 9], [340, 18], [220, 27], [150, 31], [420, 44], [200, 52], [240, 61], [380, 66], [210, 79], [160, 86], [300, 94], [220, 100]];
  const TEMPO_INSTALANDO = 700;

  const catalogo = {
    draw: { name: 'Nestify Draw', versao: '1.0.0', bytes: 378 * MB },
    renderlab: { name: 'Nestify Render Lab', versao: '1.0.0', bytes: 275 * MB },
    cnc: { name: 'Nestify CNC', versao: '1.0.0', bytes: 272 * MB },
    dxf: { name: 'Nestify DXF', versao: '1.6.0', bytes: 118 * MB, addon: true },
    veene: { name: 'Veene', versao: '1.2.0', bytes: 317 * MB, addon: true },
    cortex: { name: 'Nestify Cortex', versao: '1.0.0', bytes: 106 * MB, addon: true },
  };
  const instalados = new Set(['draw', 'renderlab', 'cnc']);
  const trabalhos = new Map();
  const ouvintes = new Set();

  const ha = horas => new Date(Date.now() - horas * 3600e3).toISOString();
  const projetos = [
    { id: 'ex-1', name: 'Pórtico em ACM', kind: 'renderlab', updatedAt: ha(1) },
    { id: 'ex-2', name: 'Letreiro Loja', kind: 'cnc', updatedAt: ha(5) },
    { id: 'ex-3', name: 'Logo Aurora', kind: 'draw', updatedAt: ha(26) },
    { id: 'ex-4', name: 'Chapa do letreiro', kind: 'cnc', updatedAt: ha(80) },
  ];

  const retrato = id => {
    const { name, versao, addon } = catalogo[id];
    const instalado = instalados.has(id);
    return {
      id,
      name,
      status: instalado ? 'installed' : 'not-installed',
      ...(instalado ? { version: versao } : { availableVersion: versao }),
      ...(addon ? { addon: true } : {}),
      bundled: false,
      catalogConfigured: false,
      downloadAvailable: !instalado,
      repairAvailable: false,
      updateAvailable: false,
    };
  };

  const avisa = evento => {
    for (const ouvinte of [...ouvintes]) {
      try { ouvinte({ ...evento }); } catch (erro) { console.error(erro); }
    }
  };

  function instala(id) {
    const { name, versao, bytes, addon } = catalogo[id];
    if (trabalhos.has(id)) {
      throw new Error(addon
        ? `O instalador do ${name} já está aberto. Conclua ou cancele a instalação na janela aberta.`
        : 'Feche o módulo e aguarde a operação atual.');
    }
    return new Promise((resolve, reject) => {
      const trabalho = { fase: 'downloading', timer: 0, resolve, reject };
      trabalhos.set(id, trabalho);
      const termina = () => {
        trabalhos.delete(id);
        instalados.add(id);
        avisa({ id, phase: 'installed', version: versao });
        resolve({ id, status: 'installed', version: versao });
      };
      const passo = indice => {
        const [espera, percent] = RITMO[indice];
        trabalho.timer = setTimeout(() => {
          avisa({ id, phase: 'downloading', receivedBytes: Math.ceil(bytes * percent / 100), totalBytes: bytes, percent });
          if (indice + 1 < RITMO.length) return passo(indice + 1);
          trabalho.fase = 'installing';
          avisa({ id, phase: 'installing' });
          trabalho.timer = setTimeout(termina, TEMPO_INSTALANDO);
        }, espera);
      };
      passo(0);
    });
  }

  // Como no programa: só cancela enquanto baixa. O estado só muda no fim, então volta sozinho ao anterior.
  function cancela(id) {
    const { addon } = catalogo[id];
    const trabalho = trabalhos.get(id);
    if (trabalho?.fase === 'downloading') {
      clearTimeout(trabalho.timer);
      trabalhos.delete(id);
      if (addon) {
        avisa({ id, phase: 'canceled' });
        trabalho.resolve({ id, status: 'canceled', canceled: true });
      } else {
        const erro = new Error('This operation was aborted');
        erro.name = 'AbortError';
        trabalho.reject(erro);
      }
    }
    return addon ? { canceled: true } : undefined;
  }

  function remove(id) {
    if (trabalhos.has(id)) throw new Error('Feche o módulo e aguarde a operação atual.');
    instalados.delete(id);
    return { id, status: 'not-installed' };
  }

  function abre(id, extra) {
    const { name, addon } = catalogo[id];
    if (!instalados.has(id)) {
      throw new Error(addon
        ? `Use Download para instalar o ${name} antes de abrir.`
        : 'Use Download para instalar o módulo antes de abrir.');
    }
    window.parent.postMessage({ type: 'nestify-site:abrir', id, projeto: extra?.projeto }, window.location.origin);
    return { bundled: false };
  }

  async function pede(action, id, extra) {
    if (action === 'list') return Object.keys(catalogo).map(retrato);
    if (action === 'check-updates') throw new Error('O catálogo de módulos ainda não foi publicado. Nenhum download foi iniciado.');
    if (!Object.hasOwn(catalogo, id)) throw new Error('Módulo não encontrado.');
    if (action === 'open') return abre(id, extra);
    if (action === 'install' || action === 'update' || action === 'repair') return instala(id);
    if (action === 'cancel') return cancela(id);
    if (action === 'uninstall') return remove(id);
    throw new Error('Esta ação não existe na demonstração do site.');
  }

  window.nestifyDesktop = {
    traceDrawUrl: 'nestify-tracedraw://editor/index.html?nestify-host=1',
    handoffs: { enqueue: async () => null, list: async () => [], read: async () => null, acknowledge: async () => null },
    modules: {
      request: pede,
      onProgress: callback => {
        ouvintes.add(callback);
        return () => { ouvintes.delete(callback); };
      },
    },
    projectRecents: { list: async () => projetos.map(item => ({ ...item, thumbnail: window.CAPAS_EXEMPLO?.[item.id] })) },
    workspace: {
      request: async action => ({
        ok: true,
        message: action === 'open-uninstaller'
          ? 'Na demonstração do site, o desinstalador não é aberto.'
          : 'Na demonstração do site, a pasta não é aberta.',
      }),
    },
  };
})();
