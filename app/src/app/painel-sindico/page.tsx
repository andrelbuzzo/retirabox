"use client";

// Painel do sindico: entregas do condominio dele (dados reais do backend).

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PainelShell, useTemaPainel } from "@/components/painel-shell";
import { listarEntregas, usuarioAtual, type EntregaResumo } from "@/lib/api";

function estadoEntrega(e: EntregaResumo): { rotulo: string; classe: string } {
  if (e.retiradaEm) return { rotulo: "Retirada", classe: "bg-[#1eaa59]/10 text-[#1eaa59]" };
  if (e.depositadaEm) return { rotulo: "Aguardando retirada", classe: "bg-[#0c83f0]/10 text-[#0c83f0]" };
  return { rotulo: "Coletada", classe: "bg-[#f59d1e]/10 text-[#f59d1e]" };
}

export default function PaginaPainelSindico() {
  const router = useRouter();
  const [entregas, setEntregas] = useState<EntregaResumo[] | null>(null);
  const [erro, setErro] = useState("");
  const [atualizando, setAtualizando] = useState(false);
  const temaClaro = useTemaPainel() === "claro";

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
      aoAtualizar={carregar}
      atualizando={atualizando}
    >
      {erro && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#e53935]/40 bg-[#e53935]/10 px-4 py-3 text-sm text-[#e53935]">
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
          <div key={c.titulo} className={`rounded-xl border p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08)] ${c.destaque ? "border-[#00acac]/40 bg-[#007d7d]/5" : temaClaro ? "border-[#e9ecef] bg-white" : "border-[#3a4046] bg-[#24292e]"}`}>
            <p className={`text-xs font-medium ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>{c.titulo}</p>
            <p className={`mt-1 text-3xl font-bold tabular-nums tracking-tight ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>{c.valor}</p>
          </div>
        ))}
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className={`text-lg font-semibold tracking-tight ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>Entregas registradas</h2>
          <span className={`text-xs ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>registros: {entregas?.length ?? 0}</span>
        </div>
        <div className={`overflow-x-auto rounded-xl border ${temaClaro ? "border-[#e9ecef] bg-white" : "border-[#3a4046] bg-[#24292e]"} shadow-[0_1px_3px_rgba(0,0,0,0.08)]`}>
          <table className="w-full text-sm">
            <thead className={`border-b text-left text-[11px] uppercase tracking-wider ${temaClaro ? "border-[#e9ecef] bg-[#f8f9fa] text-[#6c757d]" : "border-[#3a4046] bg-[#20252a] text-[#aab2bd]"}`}>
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
                  <tr key={e.entregaId} className={`border-b last:border-0 ${temaClaro ? "border-[#e9ecef]/60 hover:bg-black/[0.03]" : "border-[#3a4046]/60 hover:bg-white/[0.03]"}`}>
                    <td className={`px-4 py-3 font-semibold tabular-nums ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>{e.codigoEntrega}</td>
                    <td className={`px-4 py-3 ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>{e.unidade}</td>
                    <td className={`px-4 py-3 ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>{e.entregadorNome ?? "—"}</td>
                    <td className={`px-4 py-3 tabular-nums ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>{e.portaId ?? "—"}</td>
                    <td className={`px-4 py-3 ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>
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
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#6c757d]">
                    Nenhuma entrega ainda. Quando o entregador depositar uma encomenda, ela aparece aqui.
                  </td>
                </tr>
              )}
              {!entregas && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#6c757d]">Carregando...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </PainelShell>
  );
}
