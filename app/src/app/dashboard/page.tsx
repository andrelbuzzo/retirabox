"use client";

// Painel do admin: visao geral, usuarios e entregas de todos os condominios.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PainelShell } from "@/components/painel-shell";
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

function CardResumo({ titulo, valor, destaque }: { titulo: string; valor: number | string; destaque?: boolean }) {
  return (
    <div className={`rounded-xl border p-5 ${destaque ? "border-accent/40 bg-accent/5" : "border-line bg-bg-panel"}`}>
      <p className="text-xs font-medium text-ink-dim">{titulo}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight">{valor}</p>
    </div>
  );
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
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    const s = usuarioAtual();
    if (!s) {
      router.replace("/login");
      return;
    }
    if (s.papel !== "admin") {
      router.replace("/login");
      return;
    }
    setAtualizando(true);
    setErro("");
    const [ru, re] = await Promise.all([listarUsuarios(s.token), listarEntregas(s.token)]);
    if (ru.ok && "usuarios" in ru.dados) setUsuarios(ru.dados.usuarios);
    else setErro("Falha ao carregar usuários. Verifique a conexão e tente de novo.");
    if (re.ok && "entregas" in re.dados) setEntregas(re.dados.entregas);
    else setErro("Falha ao carregar entregas. Verifique a conexão e tente de novo.");
    setAtualizando(false);
  }, [router]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const aguardando = entregas?.filter((e) => e.depositadaEm && !e.retiradaEm).length ?? 0;
  const retiradas = entregas?.filter((e) => e.retiradaEm).length ?? 0;
  const coletadas = entregas?.filter((e) => !e.depositadaEm && !e.retiradaEm).length ?? 0;

  return (
    <PainelShell
      titulo="Visão geral"
      descricao="Operação de todos os condomínios"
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
        <CardResumo titulo="Usuários cadastrados" valor={usuarios?.length ?? "..."} />
        <CardResumo titulo="Aguardando retirada" valor={entregas ? aguardando : "..."} destaque={aguardando > 0} />
        <CardResumo titulo="Em trânsito" valor={entregas ? coletadas : "..."} />
        <CardResumo titulo="Retiradas concluídas" valor={entregas ? retiradas : "..."} />
      </div>

      <section id="usuarios" className="mt-8 scroll-mt-20">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Usuários</h2>
          <span className="text-xs text-ink-dim">{usuarios?.length ?? 0} cadastrados</span>
        </div>
        <div className="overflow-x-auto rounded-xl border border-line bg-bg-panel">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-[11px] uppercase tracking-wider text-ink-dim">
              <tr>
                <th className="px-4 py-3 font-semibold">Nome</th>
                <th className="px-4 py-3 font-semibold">E-mail</th>
                <th className="px-4 py-3 font-semibold">Papel</th>
                <th className="px-4 py-3 font-semibold">Unidade</th>
                <th className="px-4 py-3 font-semibold">Telefone</th>
              </tr>
            </thead>
            <tbody>
              {(usuarios ?? []).map((u) => (
                <tr key={u.id} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-semibold">{u.nome}</td>
                  <td className="px-4 py-3 text-ink-mid">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${corPapel[u.papel]}`}>
                      {rotuloPapel[u.papel]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-mid">{u.unidade ?? "—"}</td>
                  <td className="px-4 py-3 text-ink-mid tabular-nums">
                    {u.telefone
                      ? `+${u.telefone.slice(0, 2)} ${u.telefone.slice(2, 4)} ${u.telefone.slice(4, 9)}-${u.telefone.slice(9)}`
                      : "—"}
                  </td>
                </tr>
              ))}
              {!usuarios && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink-dim">Carregando usuários...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section id="entregas" className="mt-8 scroll-mt-20">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Entregas</h2>
          <span className="text-xs text-ink-dim">{entregas?.length ?? 0} registros</span>
        </div>
        <div className="overflow-x-auto rounded-xl border border-line bg-bg-panel">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-[11px] uppercase tracking-wider text-ink-dim">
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
                  <tr key={e.entregaId} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-semibold tabular-nums">{e.codigoEntrega}</td>
                    <td className="px-4 py-3 text-ink-mid">{e.condominioNome}</td>
                    <td className="px-4 py-3">{e.unidade}</td>
                    <td className="px-4 py-3 text-ink-mid">{e.entregadorNome ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{e.portaId ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${est.classe}`}>{est.rotulo}</span>
                    </td>
                  </tr>
                );
              })}
              {entregas && entregas.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-ink-dim">
                    Nenhuma entrega registrada. As entregas aparecem aqui depois da primeira coleta.
                  </td>
                </tr>
              )}
              {!entregas && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-ink-dim">Carregando entregas...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </PainelShell>
  );
}
