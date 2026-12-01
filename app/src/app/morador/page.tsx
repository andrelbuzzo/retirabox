"use client";

import { useState } from "react";
import { BarraNavegacao } from "@/components/barra-navegacao";
import { useApp } from "@/lib/estado";
import { retirar } from "@/lib/dados";

export default function PaginaMorador() {
  const { estado, aplicar, aplicarEvento } = useApp();
  const [codigo, setCodigo] = useState("");
  const [resultado, setResultado] = useState<string | null>(null);
  const [erro, setErro] = useState(false);

  function retirarAgora() {
    setErro(false);
    setResultado(null);
    const r = retirar(estado, codigo);
    aplicarEvento(r.evento.tipo, r.evento.descricao);
    aplicar({ ...estado });
    if (r.ok && r.encomenda) {
      setResultado(
        `Porta ${r.portaAberta} aberta. Retire a entrega e feche a porta. Ela volta ao pool para o próximo apartamento.`,
      );
      setCodigo("");
    } else {
      setResultado(r.evento.descricao);
      setErro(true);
    }
  }

  const pendentes = estado.encomendas.filter((e) => e.depositadaEm && !e.retiradaEm);

  return (
    <>
      <BarraNavegacao />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-8">
        <section className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold">Retirada pelo morador</h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Digite o código de uso que você recebeu. A tela mostra qual porta vai abrir.
            </p>
          </div>

          <div className="rounded-lg border border-line bg-bg-panel p-5 space-y-4">
            <div>
              <label htmlFor="codigo" className="block text-sm font-medium mb-1">
                Código de uso
              </label>
              <input
                id="codigo"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                placeholder="0000"
                className="w-40 rounded-md border border-line bg-bg px-3 py-2 font-mono text-lg tracking-widest"
              />
            </div>
            <button
              onClick={retirarAgora}
              className="rounded-md bg-accent px-5 py-2 text-sm font-semibold text-bg hover:bg-accent-strong active:translate-y-px"
            >
              Abrir minha porta
            </button>
          </div>

          {resultado && (
            <div
              className={`rounded-lg border p-4 text-sm ${
                erro
                  ? "border-amber-400 bg-amber-950/30 text-amber-200"
                  : "border-emerald-400 bg-emerald-950/30 text-emerald-200"
              }`}
            >
              {resultado}
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold mb-2">
              Entregas aguardando retirada ({pendentes.length})
            </h3>
            {pendentes.length === 0 ? (
              <p className="text-sm text-ink-dim">Nenhuma entrega aguardando agora.</p>
            ) : (
              <ul className="space-y-2">
                {pendentes.map((e) => (
                  <li
                    key={e.id}
                    className="rounded-lg border border-line bg-bg-panel p-3 text-sm"
                  >
                    <p className="font-semibold">
                      Porta {e.portaId} · {e.condominioNome}
                    </p>
                    <p className="text-ink-mid">
                      Unidade {e.unidade}, depositada às{" "}
                      {e.depositadaEm!.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      {" · "}
                      código {e.codigoUso}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
