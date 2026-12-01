"use client";

import { useState } from "react";
import { BarraNavegacao } from "@/components/barra-navegacao";
import { useApp } from "@/lib/estado";
import { retirar } from "@/lib/dados";

export default function PaginaMorador() {
  const { estado, aplicarEvento } = useApp();
  const [codigo, setCodigo] = useState("");
  const [resultado, setResultado] = useState<string | null>(null);
  const [erro, setErro] = useState(false);

  function retirarAgora() {
    const r = retirar(estado, codigo);
    aplicarEvento(r.evento.tipo, r.evento.descricao);
    if (r.ok && r.encomenda) {
      setResultado(
        `Porta ${r.encomenda.portaId} aberta. Retire a encomenda e feche a porta. Código consumido.`,
      );
      setErro(false);
      setCodigo("");
    } else {
      setResultado(r.evento.descricao);
      setErro(true);
    }
  }

  const pendentes = estado.encomendas.filter((e) => !e.retiradaEm);

  return (
    <>
      <BarraNavegacao />
      <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Retirada pelo morador</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          O morador digita o código recebido e a porta correspondente abre.
        </p>
      </div>

      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
        <div>
          <label htmlFor="codigo" className="block text-sm font-medium mb-1">
            Código de retirada
          </label>
          <input
            id="codigo"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            placeholder="0000"
            className="w-40 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono text-lg tracking-widest"
          />
        </div>
        <button
          onClick={retirarAgora}
          className="rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Abrir minha porta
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
          {resultado}
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold mb-2">
          Encomendas aguardando retirada no condomínio ({pendentes.length})
        </h3>
        {pendentes.length === 0 ? (
          <p className="text-sm text-neutral-500">Nenhuma encomenda pendente agora.</p>
        ) : (
          <ul className="space-y-1 text-sm text-neutral-700 dark:text-neutral-300">
            {pendentes.map((e) => (
              <li key={e.id}>
                Porta {e.portaId}, unidade {e.unidade}, depositada às{" "}
                {e.depositadaEm.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
    </>
  );
}