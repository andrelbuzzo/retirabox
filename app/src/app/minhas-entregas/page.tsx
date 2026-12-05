"use client";

// Painel do morador: entregas da unidade dele e retirada por codigo.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PainelShell } from "@/components/painel-shell";
import { entregasDaUnidade, retirarApi, usuarioAtual, type EntregaResumo } from "@/lib/api";

function estadoEntrega(e: EntregaResumo): { rotulo: string; classe: string } {
  if (e.retiradaEm) return { rotulo: "Retirada", classe: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
  if (e.depositadaEm) return { rotulo: "Aguardando você", classe: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
  return { rotulo: "A caminho", classe: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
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
          className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold transition-colors hover:border-accent disabled:opacity-60"
        >
          {atualizando ? "Atualizando..." : "Atualizar"}
        </button>
      }
    >
      {erro && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          <span>{erro}</span>
          <button onClick={carregar} className="font-semibold underline underline-offset-2">Tentar de novo</button>
        </div>
      )}

      {aguardando.length > 0 && (
        <div className="mb-6 rounded-xl border border-blue-500/40 bg-blue-500/10 p-5">
          <p className="font-semibold text-blue-300">
            {aguardando.length === 1
              ? "Você tem 1 encomenda aguardando no locker."
              : `Você tem ${aguardando.length} encomendas aguardando no locker.`}
          </p>
          <p className="mt-1 text-sm text-ink-mid">
            {aguardando.map((e) => `${e.codigoEntrega} (porta ${e.portaId ?? "?"})`).join(", ")}. Use o código de 4
            dígitos que você recebeu no WhatsApp.
          </p>
          <form onSubmit={retirar} className="mt-4 flex flex-wrap gap-2">
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              placeholder="Código de 4 dígitos"
              className="h-11 w-40 rounded-lg border border-line bg-bg px-3 text-center font-mono text-lg tracking-widest outline-none placeholder:text-sm placeholder:font-sans placeholder:tracking-normal placeholder:text-ink-dim focus:border-accent"
            />
            <button
              type="submit"
              disabled={retirando || codigo.length !== 4}
              className="h-11 rounded-lg bg-accent px-5 font-semibold text-bg transition-colors hover:bg-accent-strong disabled:opacity-50"
            >
              {retirando ? "Abrindo..." : "Abrir minha porta"}
            </button>
          </form>
          {msgRetirada && (
            <p className={`mt-3 text-sm ${msgRetirada.tipo === "ok" ? "text-emerald-300" : "text-red-300"}`}>
              {msgRetirada.texto}
            </p>
          )}
        </div>
      )}

      <section className="space-y-2">
        {(entregas ?? []).map((e) => {
          const est = estadoEntrega(e);
          return (
            <div key={e.entregaId} className="rounded-xl border border-line bg-bg-panel p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold tabular-nums">{e.codigoEntrega}</p>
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
          <p className="rounded-xl border border-line bg-bg-panel p-8 text-center text-sm text-ink-dim">
            Nenhuma entrega para a sua unidade ainda. Quando chegar algo, você recebe o código no WhatsApp.
          </p>
        )}
        {!entregas && <p className="p-8 text-center text-sm text-ink-dim">Carregando...</p>}
      </section>
    </PainelShell>
  );
}
