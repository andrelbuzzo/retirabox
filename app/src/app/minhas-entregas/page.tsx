"use client";

// Painel do morador: entregas da unidade dele (dados reais do backend).

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CabecalhoPainel } from "@/components/cabecalho-painel";
import { entregasDaUnidade, usuarioAtual, type EntregaResumo } from "@/lib/api";

function estadoEntrega(e: EntregaResumo): { rotulo: string; classe: string } {
  if (e.retiradaEm) return { rotulo: "Retirada", classe: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
  if (e.depositadaEm) return { rotulo: "Aguardando você", classe: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
  return { rotulo: "A caminho", classe: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
}

export default function PaginaMinhasEntregas() {
  const router = useRouter();
  const [entregas, setEntregas] = useState<EntregaResumo[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const s = usuarioAtual();
    if (!s || (s.papel !== "morador" && s.papel !== "admin")) {
      router.replace("/login");
      return;
    }
    entregasDaUnidade(s.token).then((r) => {
      if (r.ok && "entregas" in r.dados) setEntregas(r.dados.entregas);
      else setErro("Falha ao carregar suas entregas");
    });
  }, [router]);

  const aguardando = entregas?.filter((e) => e.depositadaEm && !e.retiradaEm) ?? [];

  return (
    <>
      <CabecalhoPainel />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Minhas entregas</h1>
        <p className="mt-1 text-sm text-ink-dim">Encomendas da sua unidade.</p>

        {erro && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</div>
        )}

        {aguardando.length > 0 && (
          <div className="mt-6 rounded-xl border border-blue-500/40 bg-blue-500/10 p-4">
            <p className="font-semibold text-blue-300">
              {aguardando.length === 1
                ? "Você tem 1 encomenda aguardando retirada no locker."
                : `Você tem ${aguardando.length} encomendas aguardando retirada no locker.`}
            </p>
            <p className="mt-1 text-sm text-ink-mid">
              {aguardando.map((e) => `${e.codigoEntrega} (porta ${e.portaId ?? "?"})`).join(", ")}. Use o código de 4
              dígitos que você recebeu no WhatsApp.
            </p>
          </div>
        )}

        <section className="mt-6 space-y-2">
          {(entregas ?? []).map((e) => {
            const est = estadoEntrega(e);
            return (
              <div key={e.entregaId} className="rounded-xl border border-line bg-bg-panel p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold">{e.codigoEntrega}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${est.classe}`}>{est.rotulo}</span>
                </div>
                <p className="mt-1 text-sm text-ink-mid">
                  {e.condominioNome} · unidade {e.unidade}
                  {e.portaId ? ` · porta ${e.portaId}` : ""}
                </p>
                <p className="mt-1 text-xs text-ink-dim">
                  {e.retiradaEm
                    ? `Retirada em ${new Date(e.retiradaEm).toLocaleString("pt-BR")}`
                    : e.depositadaEm
                      ? `Depositada em ${new Date(e.depositadaEm).toLocaleString("pt-BR")}`
                      : "Coletada, a caminho do locker"}
                </p>
              </div>
            );
          })}
          {entregas && entregas.length === 0 && (
            <p className="rounded-xl border border-line bg-bg-panel p-6 text-center text-sm text-ink-dim">
              Nenhuma entrega registrada para a sua unidade ainda.
            </p>
          )}
          {!entregas && <p className="p-6 text-center text-sm text-ink-dim">Carregando...</p>}
        </section>
      </main>
    </>
  );
}
