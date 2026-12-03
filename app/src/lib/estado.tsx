"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Estado, Encomenda, Evento, Perfil } from "./tipos";
import { estadoInicial, registrarEvento } from "./dados";
import {
  abrirPortaApi,
  criarColeta,
  confirmarEntregaApi,
  garantirSessaoDemo,
  limparToken,
  retirarApi,
} from "./api";

const CHAVE = "retirabox-demo-estado-v2";

type Ctx = {
  estado: Estado;
  perfil: Perfil;
  setPerfil: (p: Perfil) => void;
  aplicarEvento: (tipo: Evento["tipo"], descricao: string) => void;
  aplicar: (novo: Estado) => void;
  reiniciar: () => void;
  // Operacoes persistidas no backend real (retornam ok/erro para a tela).
  coletarRemoto: (
    condominioId: string,
    unidade: string,
    entregadorNome: string,
  ) => Promise<{ ok: boolean; mensagem: string; encomenda?: Encomenda }>;
  abrirPortaRemoto: (
    encomendaId: string,
    tamanhoMin: string,
  ) => Promise<{ ok: boolean; mensagem: string; encomenda?: Encomenda }>;
  confirmarRemoto: (encomendaId: string) => Promise<{ ok: boolean; mensagem: string }>;
  retirarRemoto: (codigoUso: string) => Promise<{ ok: boolean; mensagem: string }>;
};

const AppCtx = createContext<Ctx | null>(null);

function carregar(): Estado {
  if (typeof window === "undefined") return estadoInicial();
  try {
    const bruto = sessionStorage.getItem(CHAVE);
    if (bruto) {
      const salvo = JSON.parse(bruto) as Estado;
      for (const e of salvo.encomendas) {
        e.coletadaEm = new Date(e.coletadaEm);
        if (e.depositadaEm) e.depositadaEm = new Date(e.depositadaEm);
        if (e.expiraEm) e.expiraEm = new Date(e.expiraEm);
        if (e.retiradaEm) e.retiradaEm = new Date(e.retiradaEm);
      }
      for (const ev of salvo.eventos) ev.quando = new Date(ev.quando);
      return salvo;
    }
  } catch {
    // estado corrompido: recomeça do zero
  }
  return estadoInicial();
}

function msgErro(dados: { erro: string; detalhe?: string }): string {
  return dados.detalhe ? `${dados.erro}: ${dados.detalhe}` : dados.erro;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(() => carregar());
  const [perfil, setPerfil] = useState<Perfil>("entregador");

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch {
      // sem storage disponível: a demo segue só na memória
    }
  }, [estado]);

  const registrarLocal = useCallback((tipo: Evento["tipo"], descricao: string) => {
    setEstado((prev) => {
      const evento = registrarEvento(prev, tipo, descricao);
      return { ...prev, eventos: [...prev.eventos, evento] };
    });
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      estado,
      perfil,
      setPerfil,
      aplicarEvento: registrarLocal,
      aplicar: (novo) => setEstado(novo),
      reiniciar: () => {
        limparToken();
        setEstado(estadoInicial());
      },
      // Coleta no backend real: cria a entrega e guarda id/codigo no estado local.
      coletarRemoto: async (condominioId, unidade, entregadorNome) => {
        try {
          await garantirSessaoDemo();
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Falha ao preparar a sessão da demo";
          registrarLocal("codigo_invalido", msg);
          return { ok: false, mensagem: msg };
        }
        const r = await criarColeta({ condominioId, unidade, entregadorNome });
        if (!r.ok || !("entregaId" in r.dados)) {
          const msg = msgErro(r.dados as { erro: string; detalhe?: string });
          registrarLocal("codigo_invalido", msg);
          return { ok: false, mensagem: msg };
        }
        const d = r.dados;
        const encomenda: Encomenda = {
          id: d.entregaId,
          codigoEntrega: d.codigoEntrega,
          condominioId: d.condominio.id,
          condominioNome: d.condominio.nome,
          enderecoEntrega: d.condominio.endereco,
          unidade: d.unidade,
          moradorNome: "",
          entregadorNome,
          codigoUso: d.codigoUso,
          coletadaEm: new Date(),
          notificada: false,
        };
        setEstado((prev) => ({
          ...prev,
          encomendas: [...prev.encomendas, encomenda],
          eventos: [
            ...prev.eventos,
            registrarEvento(
              prev,
              "coleta",
              `Entrega ${d.codigoEntrega} coletada por ${entregadorNome}: ${d.condominio.nome}, unidade ${d.unidade}. Código de uso ${d.codigoUso} gerado.`,
            ),
          ],
        }));
        return { ok: true, mensagem: `Código de uso ${d.codigoUso}`, encomenda };
      },
      // Abre a porta no backend real (o server escolhe a porta livre pelo tamanho).
      abrirPortaRemoto: async (encomendaId, tamanhoMin) => {
        const enc = estado.encomendas.find((e) => e.id === encomendaId);
        if (!enc) return { ok: false, mensagem: "Entrega não encontrada" };
        let lockerId: string;
        try {
          lockerId = await garantirSessaoDemo();
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Falha ao preparar a sessão da demo";
          registrarLocal("codigo_invalido", msg);
          return { ok: false, mensagem: msg };
        }
        const r = await abrirPortaApi(lockerId, encomendaId, tamanhoMin);
        if (!r.ok || !("portaId" in r.dados)) {
          const tipo: Evento["tipo"] = r.status === 409 ? "locker_cheio" : "codigo_invalido";
          const msg = msgErro(r.dados as { erro: string; detalhe?: string });
          registrarLocal(tipo, `Entrega ${enc.codigoEntrega}: ${msg}`);
          return { ok: false, mensagem: msg };
        }
        const portaId = r.dados.portaId;
        const tamanho = r.dados.tamanho;
        setEstado((prev) => ({
          ...prev,
          encomendas: prev.encomendas.map((e) =>
            e.id === encomendaId ? { ...e, portaId } : e,
          ),
          eventos: [
            ...prev.eventos,
            registrarEvento(
              prev,
              "porta_aberta",
              `Porta ${portaId} (${tamanho}) reservada e aberta para a entrega ${enc.codigoEntrega}, unidade ${enc.unidade}`,
            ),
          ],
        }));
        return { ok: true, mensagem: `Porta ${portaId}`, encomenda: { ...enc, portaId } };
      },
      // Confirma o deposito no backend real (fixa TTL e dispara notificacao).
      confirmarRemoto: async (encomendaId) => {
        const enc = estado.encomendas.find((e) => e.id === encomendaId);
        if (!enc) return { ok: false, mensagem: "Entrega não encontrada" };
        const r = await confirmarEntregaApi(encomendaId);
        if (!r.ok || !("depositadaEm" in r.dados)) {
          const msg = msgErro(r.dados as { erro: string; detalhe?: string });
          registrarLocal("codigo_invalido", `Entrega ${enc.codigoEntrega}: ${msg}`);
          return { ok: false, mensagem: msg };
        }
        const depositadaEm = new Date(r.dados.depositadaEm);
        const expiraEm = new Date(r.dados.expiraEm);
        const portaConfirmada = r.dados.portaId;
        const mensagemNotificacao = r.dados.notificacao.mensagem;
        setEstado((prev) => ({
          ...prev,
          encomendas: prev.encomendas.map((e) =>
            e.id === encomendaId
              ? {
                  ...e,
                  depositadaEm,
                  expiraEm,
                  notificada: true,
                }
              : e,
          ),
          eventos: [
            ...prev.eventos,
            registrarEvento(
              prev,
              "deposito",
              `Entrega ${enc.codigoEntrega} confirmada na porta ${portaConfirmada}, unidade ${enc.unidade} (${enc.condominioNome}).`,
            ),
            registrarEvento(prev, "notificacao", mensagemNotificacao),
          ],
        }));
        return { ok: true, mensagem: "Entrega confirmada" };
      },
      // Retirada no backend real: valida codigo e TTL e libera a porta.
      retirarRemoto: async (codigoUso) => {
        let lockerId: string;
        try {
          lockerId = await garantirSessaoDemo();
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Falha ao preparar a sessão da demo";
          registrarLocal("codigo_invalido", msg);
          return { ok: false, mensagem: msg };
        }
        const r = await retirarApi(codigoUso, lockerId);
        if (!r.ok || !("portaAberta" in r.dados)) {
          const tipo: Evento["tipo"] = r.status === 410 ? "codigo_expirado" : "codigo_invalido";
          const msg = msgErro(r.dados as { erro: string; detalhe?: string });
          registrarLocal(tipo, msg);
          return { ok: false, mensagem: msg };
        }
        const d = r.dados;
        setEstado((prev) => ({
          ...prev,
          encomendas: prev.encomendas.map((e) =>
            e.id === d.entregaId ? { ...e, retiradaEm: new Date(d.retiradaEm) } : e,
          ),
          eventos: [
            ...prev.eventos,
            registrarEvento(
              prev,
              "retirada",
              `Entrega ${d.codigoEntrega} retirada (unidade ${d.moradorUnidade}). Porta ${d.portaAberta} liberada para o próximo uso.`,
            ),
          ],
        }));
        return { ok: true, mensagem: `Porta ${d.portaAberta} aberta` };
      },
    }),
    [estado, perfil, registrarLocal],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp precisa do AppProvider");
  return ctx;
}
