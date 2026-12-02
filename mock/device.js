// Simulador do locker ESP32: consome as rotas do backend mock e mantém
// estado local de 8 portas (P/M/G), fila de eventos e modo offline.
// Node puro, sem dependências.
"use strict";

const http = require("http");

const PORTA_QTD = 8;

function agoraIso() {
  return new Date().toISOString();
}

function requisicao(metodo, caminho, corpo, apiKey) {
  return new Promise((resolve, reject) => {
    const dados = corpo ? JSON.stringify(corpo) : null;
    const opcoes = {
      host: "127.0.0.1",
      port: 4010,
      path: caminho,
      method: metodo,
      headers: { "content-type": "application/json" },
    };
    if (apiKey) opcoes.headers["x-api-key"] = apiKey;
    if (dados) opcoes.headers["content-length"] = Buffer.byteLength(dados);
    const req = http.request(opcoes, (res) => {
      let texto = "";
      res.on("data", (c) => (texto += c));
      res.on("end", () => {
        let json = null;
        try {
          json = texto ? JSON.parse(texto) : null;
        } catch {
          json = { erro: texto };
        }
        resolve({ status: res.statusCode, corpo: json });
      });
    });
    req.on("error", reject);
    req.setTimeout(3000, () => {
      req.destroy(new Error("timeout de rede"));
    });
    if (dados) req.write(dados);
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Device
// ---------------------------------------------------------------------------
class LockerDevice {
  constructor({ lockerId, apiKey, log = () => {} }) {
    this.lockerId = lockerId;
    this.apiKey = apiKey;
    this.log = log;
    this.portas = []; // espelho local: { id, tamanho, estado }
    this.filaEventos = []; // eventos acumulados quando offline
    this.filaRetiradas = []; // retiradas emitidas offline (código gerado localmente)
    this.redeOk = true;
    this.energiaOk = true;
    this.portaTravada = null; // id da porta travada
    this.offlineDesde = null;
  }

  // Boot: busca config e monta o espelho das portas
  async boot() {
    const r = await this.chamada("GET", `/api/lockers/${this.lockerId}/config`);
    if (r.status !== 200) throw new Error(`boot falhou: ${r.status} ${JSON.stringify(r.corpo)}`);
    this.portas = r.corpo.portas.map((p) => ({ id: p.id, tamanho: p.tamanho, estado: "livre" }));
    this.log(`boot ok: ${this.portas.length} portas (${this.portas.map((p) => p.tamanho).join("")}), TTL retirada ${r.corpo.ttlRetiradaHoras}h`);
    return r.corpo;
  }

  // Toda chamada passa por aqui: se a rede caiu, a chamada falha.
  async chamada(metodo, caminho, corpo) {
    if (!this.redeOk) {
      throw new Error("rede indisponível (falha simulada)");
    }
    const r = await requisicao(metodo, caminho, corpo, this.apiKey);
    if (r.status === 401) throw new Error(`autenticação recusada em ${caminho}`);
    return r;
  }

  injetarFalhaRede(caindo) {
    this.redeOk = !caindo;
    if (caindo) {
      this.offlineDesde = agoraIso();
      this.eventoLocal("rede_falta", "rede do condomínio caiu");
    } else {
      this.eventoLocal("rede_retorno", "rede do condomínio voltou");
    }
    this.log(caindo ? "FALHA: rede caiu" : "rede voltou");
  }

  injetarFalhaEnergia(caindo) {
    this.energiaOk = !caindo;
    this.eventoLocal(caindo ? "energia_falta" : "energia_retorno", caindo ? "energia do locker caiu" : "energia voltou");
    this.log(caindo ? "FALHA: energia caiu" : "energia voltou");
  }

  travarPorta(id) {
    this.portaTravada = id;
    this.eventoLocal("porta_travada", `porta ${id} travada (falha mecânica simulada)`);
    this.log(`FALHA: porta ${id} travada`);
  }

  eventoLocal(tipo, descricao, portaId) {
    this.filaEventos.push({ tipo, portaId, descricao, quando: agoraIso() });
  }

  // Ciclo da entrega: abrir porta (deixa reservada), confirmar (vira ocupada)
  async abrirPorta(entregaId, tamanhoMin) {
    const r = await this.chamada("POST", `/api/lockers/${this.lockerId}/portas/0/abrir`, { entregaId, tamanhoMin });
    if (r.status !== 200) return r;
    const porta = this.portas.find((p) => p.id === r.corpo.portaId);
    if (this.portaTravada === porta.id) {
      this.eventoLocal("porta_travada", `porta ${porta.id} não abriu: travada`);
      return { status: 409, corpo: { erro: "Porta travada", detalhe: `porta ${porta.id} com falha mecânica` } };
    }
    porta.estado = "reservada";
    this.eventoLocal("porta_aberta", `porta ${porta.id} aberta para depósito`, porta.id);
    return r;
  }

  async confirmarDeposito(entregaId) {
    const r = await this.chamada("POST", `/api/entregas/${entregaId}/confirmar`);
    if (r.status === 200) {
      // a entrega fica no backend; o device só espelha a porta
      this.eventoLocal("porta_fechada", "depósito confirmado, porta fechada");
    }
    return r;
  }

  // Retirada: morador informa o código no teclado do locker.
  // Com rede: valida no backend. Sem rede: gera retirada local na fila de sync
  // (o backend valida quando a rede volta).
  async retirar(codigoUso) {
    if (this.redeOk) {
      const r = await this.chamada("POST", "/api/retiradas", { codigoUso, lockerId: this.lockerId });
      if (r.status === 200) {
        const porta = this.portas.find((p) => p.id === r.corpo.portaId);
        if (porta) porta.estado = "livre";
        this.eventoLocal("porta_aberta", `porta ${r.corpo.portaId} aberta para retirada (online)`, r.corpo.portaId);
      }
      return r;
    }
    // Offline: o ESP32 valida com o algoritmo determinístico compartilhado;
    // aqui confiamos no código e enfileiramos para o sync.
    this.filaRetiradas.push({ codigoUso, quando: agoraIso() });
    this.eventoLocal("porta_aberta", `retirada offline emitida com código ${codigoUso}`);
    this.log(`retirada offline registrada (código ${codigoUso}); aguardando sync`);
    return { status: 202, corpo: { ok: true, offline: true, codigoUso } };
  }

  // Telemetria em loop: envia a fila de eventos quando há rede
  async telemetria() {
    if (!this.redeOk || this.filaEventos.length === 0) return { enviado: 0 };
    const r = await this.chamada("POST", `/api/lockers/${this.lockerId}/eventos`, { eventos: this.filaEventos.splice(0) });
    return { enviado: r.status === 201 ? r.corpo.aceitos : 0 };
  }

  // Consumir comandos pendentes e confirmar execução
  async consumirComandos() {
    if (!this.redeOk) return [];
    const r = await this.chamada("GET", `/api/lockers/${this.lockerId}/comandos`);
    if (r.status !== 200) return [];
    const executados = [];
    for (const cmd of r.corpo.comandos) {
      this.log(`comando recebido: ${cmd.tipo} ${JSON.stringify(cmd.payload)}`);
      if (cmd.tipo === "abrir_porta" && cmd.payload.portaId) {
        const porta = this.portas.find((p) => p.id === cmd.payload.portaId);
        if (porta && porta.estado === "reservada") this.eventoLocal("porta_aberta", `comando ${cmd.id}: porta ${porta.id} abriu`, porta.id);
      }
      await this.chamada("POST", `/api/comandos/${cmd.id}/executado`, {});
      executados.push(cmd.id);
    }
    return executados;
  }

  // Sync: quando a rede volta, envia eventos + retiradas offline e recebe o
  // estado canônico das portas.
  async sincronizar() {
    if (this.redeOk && (this.filaEventos.length > 0 || this.filaRetiradas.length > 0)) {
      const corpo = {
        eventos: this.filaEventos.splice(0),
        retiradas: this.filaRetiradas.splice(0),
      };
      const r = await this.chamada("POST", `/api/lockers/${this.lockerId}/sync`, corpo);
      if (r.status === 200) {
        this.portas = r.corpo.portas.map((p) => ({ id: p.id, tamanho: p.tamanho, estado: p.estado }));
        this.offlineDesde = null;
        this.log(`sync ok: ${r.corpo.eventosAceitos} eventos, ${r.corpo.retiradasProcessadas.length} retiradas processadas, ${r.corpo.retiradasRejeitadas.length} rejeitadas`);
        return r.corpo;
      }
      throw new Error(`sync falhou: ${r.status} ${JSON.stringify(r.corpo)}`);
    }
    return null;
  }

  estadoLocal() {
    return this.portas.map((p) => `${p.id}${p.tamanho}:${p.estado}`).join(" ");
  }
}

function criarDevice(opcoes) {
  return new LockerDevice(opcoes);
}

module.exports = { criarDevice, requisicao, PORTA_QTD };
