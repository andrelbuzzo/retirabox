"use client";

// Painel do entregador: coleta e deposito reais dentro do painel, mais o
// historico de coletas dele.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PainelShell } from "@/components/painel-shell";
import { abrirPortaApi, confirmarEntregaApi, criarColeta, garantirSessaoDemo, minhasColetas, usuarioAtual, type EntregaResumo } from "@/lib/api";

function estadoEntrega(e: EntregaResumo): { rotulo: string; classe: string } {
  if (e.retiradaEm) return { rotulo: "Retirada", classe: "bg-[#1eaa59]/10 text-[#1eaa59]" };
  if (e.depositadaEm) return { rotulo: "Depositada", classe: "bg-[#0c83f0]/10 text-[#0c83f0]" };
  return { rotulo: "Coletada, aguardando depósito", classe: "bg-[#f59d1e]/10 text-[#f59d1e]" };
}

export default function PaginaColetas() {
  const router = useRouter();
  const [entregas, setEntregas] = useState<EntregaResumo[] | null>(null);
  const [erro, setErro] = useState("");
  const [atualizando, setAtualizando] = useState(false);

  // formulario de coleta
  const [unidade, setUnidade] = useState("");
  const [condominioId, setCondominioId] = useState("c-1");
  const [coletando, setColetando] = useState(false);
  const [msgColeta, setMsgColeta] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [coletaAtual, setColetaAtual] = useState<{ entregaId: string; codigoUso: string; codigoEntrega: string } | null>(null);
  const [porta, setPorta] = useState<number | null>(null);
  const [depositando, setDepositando] = useState(false);

  const carregar = useCallback(async () => {
    const s = usuarioAtual();
    if (!s || (s.papel !== "entregador" && s.papel !== "admin")) {
      router.replace("/login");
      return;
    }
    setAtualizando(true);
    setErro("");
    const r = await minhasColetas(s.token);
    if (r.ok && "entregas" in r.dados) setEntregas(r.dados.entregas);
    else setErro("Falha ao carregar suas coletas. Verifique a conexão e tente de novo.");
    setAtualizando(false);
  }, [router]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const usuario = usuarioAtual();

  async function coletar(e: React.FormEvent) {
    e.preventDefault();
    setMsgColeta(null);
    setColetando(true);
    setColetaAtual(null);
    setPorta(null);
    const r = await criarColeta({ condominioId, unidade: unidade.trim().toUpperCase(), entregadorNome: usuario?.nome ?? "Entregador" });
    setColetando(false);
    if (r.ok && "entregaId" in r.dados) {
      setColetaAtual({ entregaId: r.dados.entregaId, codigoUso: r.dados.codigoUso, codigoEntrega: r.dados.codigoEntrega });
      setUnidade("");
      carregar();
    } else {
      const d = r.dados as { erro: string; detalhe?: string };
      setMsgColeta({ tipo: "erro", texto: d.detalhe ? `${d.erro}: ${d.detalhe}` : d.erro });
    }
  }

  async function abrirPorta() {
    if (!coletaAtual) return;
    setDepositando(true);
    await garantirSessaoDemo();
    const lockerId = await garantirSessaoDemo();
    const r = await abrirPortaApi(lockerId, coletaAtual.entregaId, "M");
    setDepositando(false);
    if (r.ok && "portaId" in r.dados) setPorta(r.dados.portaId);
    else {
      const d = r.dados as { erro: string; detalhe?: string };
      setMsgColeta({ tipo: "erro", texto: d.detalhe ? `${d.erro}: ${d.detalhe}` : d.erro });
    }
  }

  async function confirmar() {
    if (!coletaAtual) return;
    setDepositando(true);
    const r = await confirmarEntregaApi(coletaAtual.entregaId);
    setDepositando(false);
    if (r.ok && "depositadaEm" in r.dados) {
      setMsgColeta({ tipo: "ok", texto: `Entrega ${coletaAtual.codigoEntrega} depositada. O morador recebeu o código no WhatsApp.` });
      setColetaAtual(null);
      setPorta(null);
      carregar();
    } else {
      const d = r.dados as { erro: string; detalhe?: string };
      setMsgColeta({ tipo: "erro", texto: d.detalhe ? `${d.erro}: ${d.detalhe}` : d.erro });
    }
  }

  const pendentes = entregas?.filter((e) => !e.depositadaEm && !e.retiradaEm) ?? [];

  return (
    <PainelShell
      titulo="Minhas coletas"
      descricao="Coleta, depósito no locker e histórico"
      acoes={
        <button
          onClick={carregar}
          disabled={atualizando}
          className="rounded-lg border border-[#e9ecef] bg-white px-3 py-1.5 text-sm font-semibold text-[#2d353c] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors hover:border-[#00acac] disabled:opacity-60"
        >
          {atualizando ? "Atualizando..." : "Atualizar"}
        </button>
      }
    >
      {erro && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#e53935]/40 bg-[#e53935]/10 px-4 py-3 text-sm text-[#e53935]">
          <span>{erro}</span>
          <button onClick={carregar} className="font-semibold underline underline-offset-2">Tentar de novo</button>
        </div>
      )}

      {/* Coletar / depositar */}
      <section id="novo" className="scroll-mt-20 rounded-xl border border-[#e9ecef] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
        <h2 className="text-lg font-semibold tracking-tight text-[#2d353c]">Coletar e depositar</h2>

        {!coletaAtual ? (
          <form onSubmit={coletar} className="mt-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6c757d]" htmlFor="cond">Condomínio</label>
              <select
                id="cond"
                value={condominioId}
                onChange={(e) => setCondominioId(e.target.value)}
                className="h-11 rounded-lg border border-[#e9ecef] bg-white px-3 text-sm text-[#2d353c] outline-none focus:border-[#00acac]"
              >
                <option value="c-1">Residencial demo Jardim Aurora</option>
                <option value="c-2">Condomínio demo Ville Real</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6c757d]" htmlFor="unid">Unidade de destino</label>
              <input
                id="unid"
                value={unidade}
                onChange={(e) => setUnidade(e.target.value)}
                placeholder="Ex.: A-101"
                className="h-11 w-36 rounded-lg border border-[#e9ecef] bg-white px-3 text-sm text-[#2d353c] outline-none placeholder:text-[#6c757d] focus:border-[#00acac]"
              />
            </div>
            <button
              type="submit"
              disabled={coletando || !unidade.trim()}
              className="h-11 rounded-lg bg-[#007d7d] px-5 font-semibold text-white transition-colors hover:bg-[#00696b] disabled:opacity-50"
            >
              {coletando ? "Coletando..." : "Coletar entrega"}
            </button>
          </form>
        ) : (
          <div className="mt-4 rounded-xl border border-[#00acac]/40 bg-[#007d7d]/5 p-4">
            <p className="text-sm text-[#2d353c]">
              Coleta <span className="font-bold tabular-nums">{coletaAtual.codigoEntrega}</span> registrada. Código de uso
              do morador: <span className="font-mono text-lg font-bold text-[#007d7d]">{coletaAtual.codigoUso}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {!porta ? (
                <button
                  onClick={abrirPorta}
                  disabled={depositando}
                  className="h-11 rounded-lg bg-[#007d7d] px-5 font-semibold text-white transition-colors hover:bg-[#00696b] disabled:opacity-50"
                >
                  {depositando ? "Abrindo..." : "1. Abrir porta"}
                </button>
              ) : (
                <>
                  <span className="flex h-11 items-center rounded-lg border border-[#e9ecef] bg-white px-4 text-sm font-semibold text-[#2d353c]">
                    Porta {porta} aberta: coloque o pacote e feche
                  </span>
                  <button
                    onClick={confirmar}
                    disabled={depositando}
                    className="h-11 rounded-lg bg-[#1eaa59] px-5 font-semibold text-white transition-colors hover:bg-[#178f4a] disabled:opacity-50"
                  >
                    {depositando ? "Confirmando..." : "2. Confirmar entrega"}
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {msgColeta && (
          <p className={`mt-3 text-sm ${msgColeta.tipo === "ok" ? "text-[#1eaa59]" : "text-[#e53935]"}`}>{msgColeta.texto}</p>
        )}
      </section>

      {/* Historico */}
      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-[#2d353c]">Histórico de coletas</h2>
          <span className="text-xs text-[#6c757d]">registros: {entregas?.length ?? 0}</span>
        </div>
        {pendentes.length > 0 && (
          <div className="mb-3 rounded-xl border border-[#f59d1e]/40 bg-[#f59d1e]/10 p-4 text-sm text-[#b06f10]">
            {pendentes.length === 1
              ? "1 coleta ainda sem depósito no locker."
              : `${pendentes.length} coletas ainda sem depósito no locker.`}
          </div>
        )}
        <div className="overflow-x-auto rounded-xl border border-[#e9ecef] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
          <table className="w-full text-sm">
            <thead className="border-b border-[#e9ecef] bg-[#f8f9fa] text-left text-[11px] uppercase tracking-wider text-[#6c757d]">
              <tr>
                <th className="px-4 py-3 font-semibold">Código</th>
                <th className="px-4 py-3 font-semibold">Condomínio</th>
                <th className="px-4 py-3 font-semibold">Unidade</th>
                <th className="px-4 py-3 font-semibold">Porta</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody>
              {(entregas ?? []).map((e) => {
                const est = estadoEntrega(e);
                return (
                  <tr key={e.entregaId} className="border-b border-[#e9ecef]/60 last:border-0 hover:bg-black/[0.03]">
                    <td className="px-4 py-3 font-semibold tabular-nums text-[#2d353c]">{e.codigoEntrega}</td>
                    <td className="px-4 py-3 text-[#6c757d]">{e.condominioNome}</td>
                    <td className="px-4 py-3 text-[#2d353c]">{e.unidade}</td>
                    <td className="px-4 py-3 tabular-nums text-[#2d353c]">{e.portaId ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${est.classe}`}>{est.rotulo}</span>
                    </td>
                  </tr>
                );
              })}
              {entregas && entregas.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#6c757d]">
                    Você ainda não coletou nenhuma entrega. Comece pelo formulário acima.
                  </td>
                </tr>
              )}
              {!entregas && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#6c757d]">Carregando...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </PainelShell>
  );
}
