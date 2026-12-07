'use strict';
// ==================================================
// 01 - IMPORTAÇÃO DAS BIBLIOTECAS
// ==================================================
const {
  app,
  BrowserWindow
} = require('electron');
const path = require('node:path');
const { fileURLToPath } = require('node:url');
// ==================================================
// 02 - IMPORTAÇÃO DOS MÓDULOS DO SISTEMA
// ==================================================
const {
  registrarHandlers
} = require('./ipc/handlers');
const {
  obterSessao
} = require('./auth/sessao');
const {
  fecharPool
} = require('./db/conexao');
const {
  registrarAdminPerfilHandlers
} = require('./ipc/admin_perfil');
const {
  fecharPoolAdmin
} = require('./db/admin_perfil');
const {
  registrarCategoriasHandlers
} = require('./ipc/categorias');
const {
  registrarProdutosHandlers
} = require('./ipc/produtos');
const {
  registrarMovimentacoesHandlers
} = require('./ipc/movimentacoes');
const {
  registrarRelatoriosHandlers
} = require('./ipc/relatorios');
// NOVO - Dashboard Gerencial
const {
  registrarDashboardHandlers
} = require('./ipc/dashboard');
// ==================================================
// 03 - PÁGINAS PERMITIDAS
// ==================================================
const paginasPermitidas = new Set([
  'index.html',
  'sistema.html',
  'produtos.html',
  'categorias.html',
  'movimentacoes.html',
  'relatorios.html',
  'dashboard.html',
  'usuarios.html',
  'perfil.html'
]);
// ==================================================
// 04 - PÁGINAS ADMINISTRATIVAS
// ==================================================
const paginasAdmin = new Set([
  'categorias.html',
  'relatorios.html',
  'dashboard.html',
  'usuarios.html'
]);
// ==================================================
// 05 - VARIÁVEL DA JANELA PRINCIPAL
// ==================================================
let janelaPrincipal;
// ==================================================
// 06 - CRIAÇÃO DA JANELA
// ==================================================
function criarJanela() {
  janelaPrincipal = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 850,
    minHeight: 600,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(
        __dirname,
        'preload.js'
      ),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  // ==================================================
  // 07 - BLOQUEIO DE NOVAS JANELAS
  // ==================================================
  janelaPrincipal.webContents.setWindowOpenHandler(
    () => ({ action: 'deny' })
  );
  // ==================================================
  // 08 - CONTROLE DE NAVEGAÇÃO
  // ==================================================
  janelaPrincipal.webContents.on(
    'will-navigate',
    (evento, url) => {
      try {
        const arquivo = fileURLToPath(url);
        const nome = path.basename(arquivo);
        const permitido =
          path.dirname(arquivo) === __dirname &&
          paginasPermitidas.has(nome);
        const sessao = obterSessao();
        const autenticado = Boolean(sessao);
        const ehAdmin =
          Number(sessao?.nivel) === 1;
        const autorizado =
          permitido &&
          (
            nome === 'index.html' ||
            (
              autenticado &&
              (
                !paginasAdmin.has(nome) ||
                ehAdmin
              )
            )
          );
        if (autorizado) return;
        console.warn(
          '[NAVEGACAO BLOQUEADA]',
          nome
        );
      } catch (erro) {
        console.error(
          '[ERRO DE NAVEGACAO]',
          erro.message
        );
      }
      evento.preventDefault();
    }
  );
  // ==================================================
  // 09 - MONITORAMENTO DE CARREGAMENTO
  // ==================================================
  janelaPrincipal.webContents.on(
    'did-fail-load',
    (
      _evento,
      codigo,
      descricao,
      url,
      principal
    ) => {
      if (principal) {
        console.error(
          '[ERRO AO CARREGAR]',
          codigo,
          descricao,
          url
        );
      }
    }
  );
  // ==================================================
  // 10 - PÁGINA INICIAL
  // ==================================================
  janelaPrincipal.loadFile(
    path.join(__dirname, 'index.html')
  );
  // Mantido conforme o main.js atual
  // janelaPrincipal.webContents.openDevTools();
}
// ==================================================
// 11 - INICIALIZAÇÃO DO ELECTRON
// ==================================================
app.whenReady().then(() => {
  registrarHandlers(
    () => janelaPrincipal
  );
  registrarAdminPerfilHandlers();
  registrarCategoriasHandlers(
    () => janelaPrincipal
  );
  registrarProdutosHandlers(
    () => janelaPrincipal
  );
  registrarMovimentacoesHandlers(
    () => janelaPrincipal
  );
  registrarRelatoriosHandlers(
    () => janelaPrincipal
  );
  registrarDashboardHandlers(
    () => janelaPrincipal
  );
  criarJanela();
  app.on('activate', () => {
    if (
      BrowserWindow.getAllWindows().length === 0
    ) {
      criarJanela();
    }
  });
});
// ==================================================
// 12 - ENCERRAMENTO DAS JANELAS
// ==================================================
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
// ==================================================
// 13 - ENCERRAMENTO DOS POOLS MYSQL
// ==================================================
app.on('before-quit', () => {
  void fecharPool().catch(console.error);
  void fecharPoolAdmin().catch(console.error);
});