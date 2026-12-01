"use client";

import { useState } from "react";
import { BarraNavegacao } from "@/components/barra-navegacao";
import { useApp } from "@/lib/estado";
import { depositar } from "@/lib/dados";
import { Porta } from "@/lib/tipos";

export default function PaginaEntregador() {
  const { estado, aplicarEvento } = useApp();
  const [unidade, setUnidade] = useState("");
  const [tamanho, setTamanho] = useState<Porta["tamanho"]>("M");
  const [resultado, setResultado] = useState<string | null>(null);
  const [codigoGerado, setCodigoGerado] = useState<string | null>(null);
  const [erro, setErro] = useState(false);

  function confirmar() {
    const u = unidade.trim().toUpperCase();
    if (!u) {
      setResultado("Informe a unidade de destino.");
      setErro(true);
      setCodigoGerado(null);
      return;
    }
    const morador = estado.moradores.find((m) => m.unidade === u);
    if (!morador) {
      setResultado(`Unidade ${u} não encontrada no cadastro.`);
      setErro(true);
      setCodigoGerado(null);
      return;
    }
    const r = depositar(estado, u, tamanho);
    aplicarEvento(r.evento.tipo, r.evento.descricao);
    if (r.ok && r.encomenda) {
      setResultado(
        `Encomenda para ${morador.nome} (${u}) depositada na porta ${r.portaId}. O morador foi avisado.`,
      );
      setCodigoGerado(r.encomenda.codigo);
      setErro(false);
      aplicarEvento(
        "notificacao",
        `Mensagem enviada para ${morador.nome} (${morador.telefone}): encomenda na porta ${r.portaId}, código ${r.encomenda.codigo}`,
      );
      setUnidade("");
    } else {
      setResultado(r.evento.descricao);
      setCodigoGerado(null);
      setErro(true);
    }
  }

  return (
    <>
      <BarraNavegacao />
      <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Depósito de encomenda</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Simula o entregador deixando o pacote no locker. O sistema escolhe a porta, gera o
          código de retirada e avisa o morador.
        </p>
      </div>

      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
        <div>
          <label htmlFor="unidade" className="block text-sm font-medium mb-1">
            Unidade de destino
          </label>
          <input
            id="unidade"
            value={unidade}
            onChange={(e) => setUnidade(e.target.value)}
            placeholder="Ex.: A-101"
            className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm"
          />
          <p className="mt-1 text-xs text-neutral-500">
            Unidades de demonstração: {estado.moradores.map((m) => m.unidade).join(", ")}
          </p>
        </div>

        <div>
          <span className="block text-sm font-medium mb-1">Tamanho do pacote</span>
          <div className="flex gap-2">
            {(["P", "M", "G"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTamanho(t)}
                className={`rounded-md px-4 py-2 text-sm border ${
                  tamanho === t
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-neutral-300 dark:border-neutral-700"
                }`}
              >
                {t === "P" ? "Pequeno" : t === "M" ? "Médio" : "Grande"}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={confirmar}
          className="rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Depositar no locker
        </button>
      </div>

      {resultado && (
        <div
          className={`rounded-lg border p-4 text-sm ${
            erro
              ? "border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200"
              : "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200"
          }`}
        >
          <p>{resultado}</p>
          {codigoGerado && (
            <p className="mt-2">
              Código de retirada do morador:{" "}
              <span className="font-mono text-base font-bold tracking-widest">{codigoGerado}</span>
            </p>
          )}
        </div>
      )}
    </section>
    </>
  );
}