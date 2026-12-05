"use client";

// Painel do admin: usuarios (3 socios + equipe) e entregas de todos os condominios.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CabecalhoPainel } from "@/components/cabecalho-painel";
import { listarEntregas, listarUsuarios, usuarioAtual, type EntregaResumo, type Papel } from "@/lib/api";

const rotuloPapel: Record<Papel, string> = {
  admin: "Admin",
  sindico: "Síndico",
  morador: "Morador",
  entregador: "Entregador",
};

const corPapel: Record<Papel, string> = {
  admin: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  sindico: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  morador: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  entregador: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
};

function estadoEntrega(e: EntregaResumo): { rotulo: string; classe: string } {
  if (e.retiradaEm) return { rotulo: "Retirada", classe: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
  if (e.depositadaEm) return { rotulo: "Aguardando retirada", classe: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
  return { rotulo: "Coletada", classe: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
}

export default function PaginaDashboard() {
  const router = useRouter();
  const [usuarios, setUsuarios] = useState<Array<{
    id: string;
    nome: string;
    email: string;
    papel: Papel;
    condominioId: string | null;
    unidade: string | null;
    telefone: string | null;
  }> | null>(null);
  const [entregas, setEntregas] = useState<EntregaResumo[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const s = usuarioAtual();
    if (!s) {
      router.replace("/login");
      return;
    }
    if (s.papel !== "admin") {
      router.replace("/login");
      return;
    }
    listarUsuarios(s.token).then((r) => {
      if (r.ok && "usuarios" in r.dados) setUsuarios(r.dados.usuarios);
      else setErro("Falha ao carregar usuários");
    });
    listarEntregas(s.token).then((r) => {
      if (r.ok && "entregas" in r.dados) setEntregas(r.dados.entregas);
      else setErro("Falha ao carregar entregas");
    });
  }, [router]);

  const aguardando = entregas?.filter((e) => e.depositadaEm && !e.retiradaEm).length ?? 0;
  const retiradas = entregas?.filter((e) => e.retiradaEm).length ?? 0;
  const coletadas = entregas?.filter((e) => !e.depositadaEm && !e.retiradaEm).length ?? 0;

  return (
    <>
      <CabecalhoPainel />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-ink-dim">Visão geral da operação: usuários e entregas de todos os condomínios.</p>

        {erro && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { titulo: "Usuários", valor: usuarios?.length ?? "..." },
            { titulo: "Aguardando retirada", valor: entregas ? aguardando : "..." },
            { titulo: "Em trânsito", valor: entregas ? coletadas : "..." },
            { titulo: "Retiradas", valor: entregas ? retiradas : "..." },
          ].map((c) => (
            <div key={c.titulo} className="rounded-xl border border-line bg-bg-panel p-4">
              <p className="text-xs text-ink-dim">{c.titulo}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{c.valor}</p>
            </div>
          ))}
        </div>

        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Usuários</h2>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-bg-elev text-left text-xs uppercase tracking-wide text-ink-dim">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nome</th>
                  <th className="px-4 py-3 font-semibold">E-mail</th>
                  <th className="px-4 py-3 font-semibold">Papel</th>
                  <th className="px-4 py-3 font-semibold">Unidade</th>
                </tr>
              </thead>
              <tbody>
                {(usuarios ?? []).map((u) => (
                  <tr key={u.id} className="border-t border-line">
                    <td className="px-4 py-3 font-semibold">{u.nome}</td>
                    <td className="px-4 py-3 text-ink-mid">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${corPapel[u.papel]}`}>
                        {rotuloPapel[u.papel]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-mid">{u.unidade ?? "-"}</td>
                  </tr>
                ))}
                {!usuarios && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-ink-dim">
                      Carregando...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Entregas (todos os condomínios)</h2>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-bg-elev text-left text-xs uppercase tracking-wide text-ink-dim">
                <tr>
                  <th className="px-4 py-3 font-semibold">Código</th>
                  <th className="px-4 py-3 font-semibold">Condomínio</th>
                  <th className="px-4 py-3 font-semibold">Unidade</th>
                  <th className="px-4 py-3 font-semibold">Entregador</th>
                  <th className="px-4 py-3 font-semibold">Porta</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody>
                {(entregas ?? []).map((e) => {
                  const est = estadoEntrega(e);
                  return (
                    <tr key={e.entregaId} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">{e.codigoEntrega}</td>
                      <td className="px-4 py-3 text-ink-mid">{e.condominioNome}</td>
                      <td className="px-4 py-3">{e.unidade}</td>
                      <td className="px-4 py-3 text-ink-mid">{e.entregadorNome ?? "-"}</td>
                      <td className="px-4 py-3">{e.portaId ?? "-"}</td>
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
