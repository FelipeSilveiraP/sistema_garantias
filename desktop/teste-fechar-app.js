// Parte Electron do teste-fechar.js: abre o sistema de verdade, espera a janela escondida do
// RM carregar a pagina que segura o fechamento, da um clique nela (o navegador so deixa a
// pagina pedir "deseja sair?" depois de um clique) e fecha a janela principal como a pessoa.
const { app, BrowserWindow } = require("electron");
require("./main.js");

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
(async () => {
  await app.whenReady();
  let principal = null;
  let rm = null;
  for (let i = 0; i < 200 && !(principal && rm); i++) {
    await esperar(250);
    for (const j of BrowserWindow.getAllWindows()) {
      if (j.getTitle().startsWith("RM SOFTWARE")) rm = j;
      else principal = j;
    }
  }
  if (!rm) {
    console.log("[teste-fechar] a janela do RM nao abriu");
  } else {
    while (rm.webContents.isLoading()) await esperar(200);
    rm.webContents.sendInputEvent({ type: "mouseDown", x: 20, y: 20, button: "left", clickCount: 1 });
    rm.webContents.sendInputEvent({ type: "mouseUp", x: 20, y: 20, button: "left", clickCount: 1 });
    await esperar(500);
    console.log("[teste-fechar] janela do RM com beforeunload pronta");
  }
  const inicio = Date.now();
  process.on("exit", () => console.log(`[teste-fechar] fechou em ${Date.now() - inicio} ms`));
  principal.close();
})();
