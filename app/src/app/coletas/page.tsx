"use client";

// Painel do entregador: coletas dele e atalho para o fluxo de deposito (demo).

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CabecalhoPainel } from "@/components/cabecalho-painel";
import { minhasColetas, usuarioAtual, type EntregaResumo } from "@/lib/api";

function estadoEntrega(e: EntregaResumo): { rotulo: string; classe: string } {
  if (e.retiradaEm) return { rotulo: "Retirada", classe: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
  if (e.depositadaEm) return { rotulo: "Depositada", classe: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
  return { rotulo: "Coletada, aguardando depósito", classe: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
}

export default function PaginaColetas() {
  const router = useRouter();
  const [entregas, setEntregas] = useState<EntregaResumo[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const s = usuarioAtual();
    if (!s || (s.papel !== "entregador" && s.papel !== "admin")) {
      router.replace("/login");
      return;
    }
    minhasColetas(s.token).then((r) => {
      if (r.ok && "entregas" in r.dados) setEntregas(r.dados.entregas);
      else setErro("Falha ao carregar suas coletas");
    });
  }, [router]);

  const pendentes = entregas?.filter((e) => !e.depositadaEm && !e.retiradaEm) ?? [];

  return (
    <>
      <CabecalhoPainel />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Minhas coletas</h1>
            <p className="mt-1 text-sm text-ink-dim">Entregas que você coletou e o estado de cada uma.</p>
          </div>
          <Link
            href="/demo/entregador"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-bg hover:bg-accent-strong"
          >
            Coletar / depositar
          </Link>
        </div>

        {erro && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</div>
        )}

        {pendentes.length > 0 && (
          <div className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
            <p className="font-semibold text-amber-300">
              {pendentes.length === 1
                ? "1 coleta aguardando depósito no locker."
                : `${pendentes.length} coletas aguardando depósito no locker.`}
            </p>
            <p className="mt-1 text-sm text-ink-mid">
              {pendentes.map((e) => `${e.codigoEntrega} (${e.condominioNome})`).join(", ")}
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
                      : "Aguardando depósito no locker"}
                </p>
              </div>
            );
          })}
          {entregas && entregas.length === 0 && (
            <p className="rounded-xl border border-line bg-bg-panel p-6 text-center text-sm text-ink-dim">
              Você ainda não coletou nenhuma entrega.
            </p>
          )}
          {!entregas && <p className="p-6 text-center text-sm text-ink-dim">Carregando...</p>}
        </section>
      </main>
    </>
  );
}
