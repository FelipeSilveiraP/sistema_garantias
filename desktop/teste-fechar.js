// TESTE: fechar o sistema fecha TUDO, mesmo se a pagina do RM tentar segurar ("deseja sair
// desta pagina?"). Bug da loja (2026-11-30): a janela escondida do RM segurava o fechamento,
// o processo ficava vivo invisivel e, ao abrir de novo, NADA aparecia (instancia unica).
// Uso: node desktop/teste-fechar.js   (abre o Electron de verdade com banco temporario)
const { spawn } = require("child_process");
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
const electron = require("electron"); // caminho do executavel quando usado pelo node

// pagina do "RM" que tenta segurar o fechamento
const pagina = `<!doctype html><html><head><title>RM</title></head><body>RM FALSO
<script>window.addEventListener("beforeunload", (e) => { e.preventDefault(); e.returnValue = "sair?"; return "sair?"; });</script></body></html>`;

function abrir(pasta, porta) {
  const extra = process.platform === "linux" ? ["--no-sandbox"] : [];
  return spawn(electron, [path.join(__dirname, "teste-fechar-app.js"), ...extra], {
    cwd: RAIZ,
    env: { ...process.env, FINDESK_DB_PATH: path.join(pasta, "garantias.db"), FINDESK_RM_APP: `http://127.0.0.1:${porta}`,
      FINDESK_RM_API: `http://127.0.0.1:${porta}` },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

(async () => {
  const servidor = http.createServer((_req, res) => { res.writeHead(200, { "Content-Type": "text/html" }); res.end(pagina); });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const porta = servidor.address().port;
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "garantias-fechar-"));
  let falhas = 0;
  const teste = (nome, ok, detalhe = "") => {
    if (!ok) falhas++;
    console.log(`${ok ? "[OK]    " : "[FALHA]"} ${nome}${detalhe ? " — " + detalhe : ""}`);
  };

  const proc = abrir(pasta, porta);
  let saida = "";
  proc.stdout.on("data", (d) => { saida += d; });
  proc.stderr.on("data", (d) => { saida += d; });
  const fim = new Promise((ok) => proc.on("exit", (codigo) => ok(codigo)));
  const tempo = await Promise.race([fim.then(() => "saiu"), new Promise((ok) => setTimeout(() => ok("preso"), 60000))]);
  teste("A pagina do RM tentou segurar o fechamento (cenario montado)", /\[teste-fechar\] janela do RM com beforeunload pronta/.test(saida),
    (saida.match(/\[teste-fechar\][^\n]*/g) || []).join(" | "));
  teste("Fechar a janela principal ENCERRA o processo (nao fica vivo escondido)", tempo === "saiu");
  const fechou = /\[teste-fechar\] fechou em (\d+) ms/.exec(saida);
  teste("Encerra em menos de 6 s depois de fechar a janela", fechou && Number(fechou[1]) < 6000, fechou ? `${fechou[1]} ms` : "sem medida");
  if (tempo === "preso") proc.kill("SIGKILL");
  servidor.close();
  fs.rmSync(pasta, { recursive: true, force: true });
  console.log(`\n=== RESULTADO TESTE FECHAR: ${3 - falhas}/3 verificacoes passaram ===`);
  process.exit(falhas ? 1 : 0);
})();
