"use client";

// Painel do sindico: entregas do condominio dele (dados reais do backend).

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CabecalhoPainel } from "@/components/cabecalho-painel";
import { listarEntregas, usuarioAtual, type EntregaResumo } from "@/lib/api";

function estadoEntrega(e: EntregaResumo): { rotulo: string; classe: string } {
  if (e.retiradaEm) return { rotulo: "Retirada", classe: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
  if (e.depositadaEm) return { rotulo: "Aguardando retirada", classe: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
  return { rotulo: "Coletada", classe: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
}

export default function PaginaPainelSindico() {
  const router = useRouter();
  const [entregas, setEntregas] = useState<EntregaResumo[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const s = usuarioAtual();
    if (!s || (s.papel !== "sindico" && s.papel !== "admin")) {
      router.replace("/login");
      return;
    }
    listarEntregas(s.token).then((r) => {
      if (r.ok && "entregas" in r.dados) setEntregas(r.dados.entregas);
      else setErro("Falha ao carregar entregas do condomínio");
    });
  }, [router]);

  const aguardando = entregas?.filter((e) => e.depositadaEm && !e.retiradaEm).length ?? 0;
  const retiradas = entregas?.filter((e) => e.retiradaEm).length ?? 0;
  const ocupadas = entregas?.filter((e) => e.depositadaEm && !e.retiradaEm).length ?? 0;

  return (
    <>
      <CabecalhoPainel />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Painel do síndico</h1>
        <p className="mt-1 text-sm text-ink-dim">
          Entregas do seu condomínio. Cada porta é de uso único, compartilhada entre apartamentos.
        </p>

        {erro && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { titulo: "Aguardando retirada", valor: entregas ? aguardando : "..." },
            { titulo: "Retiradas", valor: entregas ? retiradas : "..." },
            { titulo: "Portas ocupadas", valor: entregas ? `${ocupadas}/8` : "..." },
            { titulo: "Ocupação", valor: entregas ? `${Math.round((ocupadas / 8) * 100)}%` : "..." },
          ].map((c) => (
            <div key={c.titulo} className="rounded-xl border border-line bg-bg-panel p-4">
              <p className="text-xs text-ink-dim">{c.titulo}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{c.valor}</p>
            </div>
          ))}
        </div>

        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Entregas registradas neste condomínio</h2>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-bg-elev text-left text-xs uppercase tracking-wide text-ink-dim">
                <tr>
                  <th className="px-4 py-3 font-semibold">Código</th>
                  <th className="px-4 py-3 font-semibold">Unidade</th>
                  <th className="px-4 py-3 font-semibold">Entregador</th>
                  <th className="px-4 py-3 font-semibold">Porta</th>
                  <th className="px-4 py-3 font-semibold">Depositada</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody>
                {(entregas ?? []).map((e) => {
                  const est = estadoEntrega(e);
                  return (
                    <tr key={e.entregaId} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">{e.codigoEntrega}</td>
                      <td className="px-4 py-3">{e.unidade}</td>
                      <td className="px-4 py-3 text-ink-mid">{e.entregadorNome ?? "-"}</td>
                      <td className="px-4 py-3">{e.portaId ?? "-"}</td>
                      <td className="px-4 py-3 text-ink-mid">
                        {e.depositadaEm
                          ? new Date(e.depositadaEm).toLocaleString("pt-BR", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "-"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${est.classe}`}>{est.rotulo}</span>
                      </td>
                    </tr>
                  );
                })}
                {entregas && entregas.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-ink-dim">
                      Nenhuma entrega registrada ainda.
                    </td>
                  </tr>
                )}
                {!entregas && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-ink-dim">
                      Carregando...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
