"use client";

// Painel do sindico: entregas do condominio dele (dados reais do backend).

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PainelShell } from "@/components/painel-shell";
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
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    const s = usuarioAtual();
    if (!s || (s.papel !== "sindico" && s.papel !== "admin")) {
      router.replace("/login");
      return;
    }
    setAtualizando(true);
    setErro("");
    const r = await listarEntregas(s.token);
    if (r.ok && "entregas" in r.dados) setEntregas(r.dados.entregas);
    else setErro("Falha ao carregar as entregas. Verifique a conexão e tente de novo.");
    setAtualizando(false);
  }, [router]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const aguardando = entregas?.filter((e) => e.depositadaEm && !e.retiradaEm).length ?? 0;
  const retiradas = entregas?.filter((e) => e.retiradaEm).length ?? 0;
  const totalPortas = 8;

  return (
    <PainelShell
      titulo="Painel do condomínio"
      descricao="Cada porta é de uso único, compartilhada entre apartamentos"
      acoes={
        <button
          onClick={carregar}
          disabled={atualizando}
          className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold transition-colors hover:border-accent disabled:opacity-60"
        >
          {atualizando ? "Atualizando..." : "Atualizar"}
        </button>
      }
    >
      {erro && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          <span>{erro}</span>
          <button onClick={carregar} className="font-semibold underline underline-offset-2">
            Tentar de novo
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { titulo: "Aguardando retirada", valor: entregas ? aguardando : "...", destaque: aguardando > 0 },
          { titulo: "Retiradas", valor: entregas ? retiradas : "..." },
          { titulo: "Portas ocupadas", valor: entregas ? `${aguardando}/${totalPortas}` : "..." },
          { titulo: "Ocupação", valor: entregas ? `${Math.round((aguardando / totalPortas) * 100)}%` : "..." },
        ].map((c) => (
          <div key={c.titulo} className={`rounded-xl border p-5 ${c.destaque ? "border-accent/40 bg-accent/5" : "border-line bg-bg-panel"}`}>
            <p className="text-xs font-medium text-ink-dim">{c.titulo}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight">{c.valor}</p>
          </div>
        ))}
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Entregas registradas</h2>
          <span className="text-xs text-ink-dim">{entregas?.length ?? 0} registros</span>
        </div>
        <div className="overflow-x-auto rounded-xl border border-line bg-bg-panel">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-[11px] uppercase tracking-wider text-ink-dim">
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
                  <tr key={e.entregaId} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-semibold tabular-nums">{e.codigoEntrega}</td>
                    <td className="px-4 py-3">{e.unidade}</td>
                    <td className="px-4 py-3 text-ink-mid">{e.entregadorNome ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{e.portaId ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-mid">
                      {e.depositadaEm
                        ? new Date(e.depositadaEm).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${est.classe}`}>{est.rotulo}</span>
                    </td>
                  </tr>
                );
              })}
              {entregas && entregas.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-ink-dim">
                    Nenhuma entrega ainda. Quando o entregador depositar uma encomenda, ela aparece aqui.
                  </td>
                </tr>
              )}
              {!entregas && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-ink-dim">Carregando...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </PainelShell>
  );
}
