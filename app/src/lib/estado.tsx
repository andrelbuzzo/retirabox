"use client";

import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { Estado, Evento, Perfil } from "./tipos";
import { estadoInicial, registrarEvento } from "./dados";

const CHAVE = "retirabox-demo-estado-v2";

type Ctx = {
  estado: Estado;
  perfil: Perfil;
  setPerfil: (p: Perfil) => void;
  aplicarEvento: (tipo: Evento["tipo"], descricao: string) => void;
  aplicar: (novo: Estado) => void;
  reiniciar: () => void;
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

  const value = useMemo<Ctx>(
    () => ({
      estado,
      perfil,
      setPerfil,
      aplicarEvento: (tipo, descricao) => {
        setEstado((prev) => {
          const evento = registrarEvento(prev, tipo, descricao);
          return { ...prev, eventos: [...prev.eventos, evento] };
        });
      },
      aplicar: (novo) => setEstado(novo),
      reiniciar: () => setEstado(estadoInicial()),
    }),
    [estado, perfil],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp precisa do AppProvider");
  return ctx;
}
