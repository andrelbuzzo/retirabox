// Cenário demo embarcado: coleta para A-101, depósito na porta 4, retirada com
// código de uso, queda de rede com sync ao voltar. Requer o backend rodando.
// Uso: npm run demo (ou node demo.js)
"use strict";

const { criarDevice } = require("./device");

function log(msg) {
  console.log(`  ${msg}`);
}

function pausa(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function aguardarBackend(tentativas = 30) {
  const { requisicao } = require("./device");
  for (let i = 0; i < tentativas; i++) {
    try {
      await requisicao("POST", "/api/lockers/registrar", {});
      return;
    } catch {
      await pausa(300);
    }
  }
  throw new Error("backend não respondeu em http://localhost:4010. Rode npm start antes do demo.");
}

async function principal() {
  console.log("=== RetiraBox: cenário demo do locker ===\n");
  await aguardarBackend();

  // 1. Síndico registra o locker (8 portas: 3 P, 3 M, 2 G)
  const reg = await requisicaoRegistro();
  console.log(`[1] locker registrado: ${reg.lockerId} (apiKey ${reg.apiKey.slice(0, 8)}...)`);

  const device = criarDevice({
    lockerId: reg.lockerId,
    apiKey: reg.apiKey,
    log: (m) => console.log(`    [device] ${m}`),
  });
  await device.boot();
  log(`estado inicial: ${device.estadoLocal()}\n`);

  // 2. Entregador coleta para A-101
  const coleta = await (require("./device")).requisicao("POST", "/api/coletas", {
    condominioId: "c-1",
    unidade: "A-101",
    entregadorNome: "João Entregas",
  });
  if (coleta.status !== 201) throw new Error(`coleta falhou: ${coleta.status} ${JSON.stringify(coleta.corpo)}`);
  console.log(`[2] coleta feita: entrega ${coleta.corpo.codigoEntrega}, código de uso ${coleta.corpo.codigoUso} para unidade ${coleta.corpo.unidade}\n`);

  // 3. Locker abre a porta 4 (tamanho M)
  const abertura = await device.abrirPorta(coleta.corpo.entregaId, "M");
  if (abertura.status !== 200) throw new Error(`abertura falhou: ${abertura.status} ${JSON.stringify(abertura.corpo)}`);
  console.log(`[3] porta ${abertura.corpo.portaId} (${abertura.corpo.tamanho}) reservada e aberta`);
  log(`estado: ${device.estadoLocal()}\n`);
  await device.consumirComandos();

  // 4. Pacote depositado, porta fechada: confirma
  const conf = await device.confirmarDeposito(coleta.corpo.entregaId);
  if (conf.status !== 200) throw new Error(`confirmação falhou: ${conf.status} ${JSON.stringify(conf.corpo)}`);
  console.log(`[4] depósito confirmado na porta ${conf.corpo.portaId}; morador de A-101 avisado (TTL até ${conf.corpo.expiraEm})`);
  log(`estado: ${device.estadoLocal()}\n`);
  await device.telemetria();

  // 5. Rede cai: evento acumula localmente
  device.injetarFalhaRede(true);
  device.eventoLocal("porta_fechada", "porta fechada com pacote dentro");
  console.log("[5] rede caiu; eventos acumulando localmente\n");
  await pausa(200);

  // 6. Retirada com código de uso (offline: enfileirada no device)
  const retirada = await device.retirar(coleta.corpo.codigoUso);
  console.log(`[6] retirada solicitada com código ${coleta.corpo.codigoUso} (status ${retirada.status}${retirada.corpo.offline ? ", offline" : ""})`);
  log(`estado local: ${device.estadoLocal()}\n`);

  // 7. Rede volta: sync processa eventos e retiradas, portas voltam ao canônico
  device.injetarFalhaRede(false);
  const sync = await device.sincronizar();
  console.log(`[7] sync concluído: ${sync.eventosAceitos} eventos aceitos, ${sync.retiradasProcessadas.length} retirada(s) processada(s), ${sync.retiradasRejeitadas.length} rejeitada(s)`);
  log(`estado canônico: ${device.estadoLocal()}`);
  console.log("\n=== demo concluída com sucesso ===");
}

async function requisicaoRegistro() {
  const { requisicao } = require("./device");
  const r = await requisicao("POST", "/api/lockers/registrar", {
    nome: "Locker Jardim Aurora",
    condominioId: "c-1",
    quantidadePortas: 8,
  });
  if (r.status !== 201) throw new Error(`registro falhou: ${r.status} ${JSON.stringify(r.corpo)}`);
  return r.corpo;
}

module.exports = { principal };

if (require.main === module) {
  principal().catch((e) => {
    console.error(`demo falhou: ${e.message}`);
    process.exit(1);
  });
}
