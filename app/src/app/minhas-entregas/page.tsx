"use client";

// Painel do morador: entregas da unidade dele e retirada por codigo.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PainelShell } from "@/components/painel-shell";
import { entregasDaUnidade, retirarApi, usuarioAtual, type EntregaResumo } from "@/lib/api";

function estadoEntrega(e: EntregaResumo): { rotulo: string; classe: string } {
  if (e.retiradaEm) return { rotulo: "Retirada", classe: "bg-[#1eaa59]/10 text-[#1eaa59]" };
  if (e.depositadaEm) return { rotulo: "Aguardando você", classe: "bg-[#0c83f0]/10 text-[#0c83f0]" };
  return { rotulo: "A caminho", classe: "bg-[#f59d1e]/10 text-[#f59d1e]" };
}

export default function PaginaMinhasEntregas() {
  const router = useRouter();
  const [entregas, setEntregas] = useState<EntregaResumo[] | null>(null);
  const [erro, setErro] = useState("");
  const [atualizando, setAtualizando] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [msgRetirada, setMsgRetirada] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [retirando, setRetirando] = useState(false);

  const carregar = useCallback(async () => {
    const s = usuarioAtual();
    if (!s || (s.papel !== "morador" && s.papel !== "admin")) {
      router.replace("/login");
      return;
    }
    setAtualizando(true);
    setErro("");
    const r = await entregasDaUnidade(s.token);
    if (r.ok && "entregas" in r.dados) setEntregas(r.dados.entregas);
    else setErro("Falha ao carregar suas entregas. Verifique a conexão e tente de novo.");
    setAtualizando(false);
  }, [router]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function retirar(e: React.FormEvent) {
    e.preventDefault();
    setMsgRetirada(null);
    setRetirando(true);
    const s = usuarioAtual();
    if (!s || !s.condominioId) {
      setMsgRetirada({ tipo: "erro", texto: "Sessão sem condomínio vinculado. Entre novamente." });
      setRetirando(false);
      return;
    }
    // O locker da unidade: entrega depositada sem retirada define o locker.
    const pendente = entregas?.find((x) => x.depositadaEm && !x.retiradaEm && x.lockerId);
    if (!pendente?.lockerId) {
      setMsgRetirada({ tipo: "erro", texto: "Nenhuma encomenda aguardando retirada no locker agora." });
      setRetirando(false);
      return;
    }
    const r = await retirarApi(codigo.trim(), pendente.lockerId);
    setRetirando(false);
    if (r.ok && "portaAberta" in r.dados) {
      setMsgRetirada({ tipo: "ok", texto: `Porta ${r.dados.portaAberta} aberta. Retire a encomenda e feche a porta.` });
      setCodigo("");
      carregar();
    } else {
      const d = r.dados as { erro: string; detalhe?: string };
      setMsgRetirada({ tipo: "erro", texto: d.detalhe ? `${d.erro}: ${d.detalhe}` : d.erro });
    }
  }

  const aguardando = entregas?.filter((e) => e.depositadaEm && !e.retiradaEm) ?? [];

  return (
    <PainelShell
      titulo="Minhas entregas"
      descricao="Encomendas da sua unidade"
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

      {aguardando.length > 0 && (
        <div className="mb-6 rounded-xl border border-[#0c83f0]/40 bg-[#0c83f0]/10 p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
          <p className="font-semibold text-[#0c83f0]">
            {aguardando.length === 1
              ? "Você tem 1 encomenda aguardando no locker."
              : `Você tem ${aguardando.length} encomendas aguardando no locker.`}
          </p>
          <p className="mt-1 text-sm text-[#2d353c]">
            {aguardando.map((e) => `${e.codigoEntrega} (porta ${e.portaId ?? "?"})`).join(", ")}. Use o código de 4
            dígitos que você recebeu no WhatsApp.
          </p>
          <form onSubmit={retirar} className="mt-4 flex flex-wrap gap-2">
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              placeholder="Código de 4 dígitos"
              className="h-11 w-40 rounded-lg border border-[#e9ecef] bg-white px-3 text-center font-mono text-lg tracking-widest text-[#2d353c] outline-none placeholder:text-sm placeholder:font-sans placeholder:tracking-normal placeholder:text-[#6c757d] focus:border-[#00acac]"
            />
            <button
              type="submit"
              disabled={retirando || codigo.length !== 4}
              className="h-11 rounded-lg bg-[#007d7d] px-5 font-semibold text-white transition-colors hover:bg-[#00696b] disabled:opacity-50"
            >
              {retirando ? "Abrindo..." : "Abrir minha porta"}
            </button>
          </form>
          {msgRetirada && (
            <p className={`mt-3 text-sm ${msgRetirada.tipo === "ok" ? "text-[#1eaa59]" : "text-[#e53935]"}`}>
              {msgRetirada.texto}
            </p>
          )}
        </div>
      )}

      <section className="space-y-2">
        {(entregas ?? []).map((e) => {
          const est = estadoEntrega(e);
          return (
            <div key={e.entregaId} className="rounded-xl border border-[#e9ecef] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold tabular-nums text-[#2d353c]">{e.codigoEntrega}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${est.classe}`}>{est.rotulo}</span>
              </div>
              <p className="mt-1 text-sm text-[#6c757d]">
                {e.condominioNome} · unidade {e.unidade}
                {e.portaId ? ` · porta ${e.portaId}` : ""}
              </p>
              <p className="mt-1 text-xs text-[#6c757d]">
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
          <p className="rounded-xl border border-[#e9ecef] bg-white p-8 text-center text-sm text-[#6c757d] shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
            Nenhuma entrega para a sua unidade ainda. Quando chegar algo, você recebe o código no WhatsApp.
          </p>
        )}
        {!entregas && <p className="p-8 text-center text-sm text-[#6c757d]">Carregando...</p>}
      </section>
    </PainelShell>
  );
}
