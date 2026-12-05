"use client";

// Painel do admin: visao geral, usuarios e entregas de todos os condominios.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PainelShell, useTemaPainel } from "@/components/painel-shell";
import { listarEntregas, listarUsuarios, usuarioAtual, type EntregaResumo, type Papel } from "@/lib/api";

const rotuloPapel: Record<Papel, string> = {
  admin: "Admin",
  sindico: "Síndico",
  morador: "Morador",
  entregador: "Entregador",
};

const corPapel: Record<Papel, string> = {
  admin: "bg-[#8e44ad]/10 text-[#8e44ad]",
  sindico: "bg-[#0c83f0]/10 text-[#0c83f0]",
  morador: "bg-[#1eaa59]/10 text-[#1eaa59]",
  entregador: "bg-[#f59d1e]/10 text-[#f59d1e]",
};

function estadoEntrega(e: EntregaResumo): { rotulo: string; classe: string } {
  if (e.retiradaEm) return { rotulo: "Retirada", classe: "bg-[#1eaa59]/10 text-[#1eaa59]" };
  if (e.depositadaEm) return { rotulo: "Aguardando retirada", classe: "bg-[#0c83f0]/10 text-[#0c83f0]" };
  return { rotulo: "Coletada", classe: "bg-[#f59d1e]/10 text-[#f59d1e]" };
}

function CardResumo({ titulo, valor, destaque, escuro }: { titulo: string; valor: number | string; destaque?: boolean; escuro: boolean }) {
  return (
    <div className={`rounded-xl border p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08)] ${destaque ? "border-[#00acac]/40 bg-[#007d7d]/5" : escuro ? "border-[#3a4046] bg-[#24292e]" : "border-[#e9ecef] bg-white"}`}>
      <p className={`text-xs font-medium ${escuro ? "text-[#aab2bd]" : "text-[#6c757d]"}`}>{titulo}</p>
      <p className={`mt-1 text-3xl font-bold tabular-nums tracking-tight ${escuro ? "text-[#dee2e6]" : "text-[#2d353c]"}`}>{valor}</p>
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
  const temaClaro = useTemaPainel() === "claro";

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
        <CardResumo titulo="Usuários cadastrados" valor={usuarios?.length ?? "..."} escuro={!temaClaro} />
        <CardResumo titulo="Aguardando retirada" valor={entregas ? aguardando : "..."} destaque={aguardando > 0} escuro={!temaClaro} />
        <CardResumo titulo="Em trânsito" valor={entregas ? coletadas : "..."} escuro={!temaClaro} />
        <CardResumo titulo="Retiradas concluídas" valor={entregas ? retiradas : "..."} escuro={!temaClaro} />
      </div>

      <section id="usuarios" className="mt-8 scroll-mt-20">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className={`text-lg font-semibold tracking-tight ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>Usuários</h2>
          <span className={`text-xs ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>usuários: {usuarios?.length ?? 0}</span>
        </div>
        <div className={`overflow-x-auto rounded-xl border shadow-[0_1px_3px_rgba(0,0,0,0.08)] ${temaClaro ? "border-[#e9ecef] bg-white" : "border-[#3a4046] bg-[#24292e]"}`}>
          <table className="w-full text-sm">
            <thead className={`border-b text-left text-[11px] uppercase tracking-wider ${temaClaro ? "border-[#e9ecef] bg-[#f8f9fa] text-[#6c757d]" : "border-[#3a4046] bg-[#20252a] text-[#aab2bd]"}`}>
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
                <tr key={u.id} className={`border-b last:border-0 ${temaClaro ? "border-[#e9ecef]/60 hover:bg-black/[0.03]" : "border-[#3a4046]/60 hover:bg-white/[0.03]"}`}>
                  <td className={`px-4 py-3 font-semibold ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>{u.nome}</td>
                  <td className={`px-4 py-3 ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${corPapel[u.papel]}`}>
                      {rotuloPapel[u.papel]}
                    </span>
                  </td>
                  <td className={`px-4 py-3 ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>{u.unidade ?? "—"}</td>
                  <td className="px-4 py-3 text-[#6c757d] tabular-nums">
                    {u.telefone
                      ? `+${u.telefone.slice(0, 2)} ${u.telefone.slice(2, 4)} ${u.telefone.slice(4, 9)}-${u.telefone.slice(9)}`
                      : "—"}
                  </td>
                </tr>
              ))}
              {!usuarios && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#6c757d]">Carregando usuários...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section id="entregas" className="mt-8 scroll-mt-20">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className={`text-lg font-semibold tracking-tight ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>Entregas</h2>
          <span className={`text-xs ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>registros: {entregas?.length ?? 0}</span>
        </div>
        <div className={`overflow-x-auto rounded-xl border shadow-[0_1px_3px_rgba(0,0,0,0.08)] ${temaClaro ? "border-[#e9ecef] bg-white" : "border-[#3a4046] bg-[#24292e]"}`}>
          <table className="w-full text-sm">
            <thead className={`border-b text-left text-[11px] uppercase tracking-wider ${temaClaro ? "border-[#e9ecef] bg-[#f8f9fa] text-[#6c757d]" : "border-[#3a4046] bg-[#20252a] text-[#aab2bd]"}`}>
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
                  <tr key={e.entregaId} className={`border-b last:border-0 ${temaClaro ? "border-[#e9ecef]/60 hover:bg-black/[0.03]" : "border-[#3a4046]/60 hover:bg-white/[0.03]"}`}>
                    <td className={`px-4 py-3 font-semibold tabular-nums ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>{e.codigoEntrega}</td>
                    <td className={`px-4 py-3 ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>{e.condominioNome}</td>
                    <td className={`px-4 py-3 ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>{e.unidade}</td>
                    <td className={`px-4 py-3 ${temaClaro ? "text-[#6c757d]" : "text-[#aab2bd]"}`}>{e.entregadorNome ?? "—"}</td>
                    <td className={`px-4 py-3 tabular-nums ${temaClaro ? "text-[#2d353c]" : "text-[#dee2e6]"}`}>{e.portaId ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${est.classe}`}>{est.rotulo}</span>
                    </td>
                  </tr>
                );
              })}
              {entregas && entregas.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#6c757d]">
                    Nenhuma entrega registrada. As entregas aparecem aqui depois da primeira coleta.
                  </td>
                </tr>
              )}
              {!entregas && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#6c757d]">Carregando entregas...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </PainelShell>
  );
}
