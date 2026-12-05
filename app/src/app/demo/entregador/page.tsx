"use client";

import { useState } from "react";
import { BarraNavegacao } from "@/components/barra-navegacao";
import { useApp } from "@/lib/estado";
import { condominioAtivo } from "@/lib/dados";
import { Porta, Encomenda } from "@/lib/tipos";

export default function PaginaEntregador() {
  const { estado, aplicar, coletarRemoto, abrirPortaRemoto, confirmarRemoto } = useApp();
  const [unidade, setUnidade] = useState("");
  const [entregadorNome, setEntregadorNome] = useState("João Entregas");
  const [tamanho, setTamanho] = useState<Porta["tamanho"]>("M");
  const [coletada, setColetada] = useState<Encomenda | null>(null);
  const [resultado, setResultado] = useState<string | null>(null);
  const [erro, setErro] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  function registrarErro(msg: string) {
    setResultado(msg);
    setErro(true);
  }

  async function coletarAgora() {
    const u = unidade.trim().toUpperCase();
    if (!u) return registrarErro("Informe a unidade de destino.");
    setErro(false);
    setResultado(null);
    setOcupado(true);
    try {
      const r = await coletarRemoto(estado.condominioAtivoId, u, entregadorNome || "Entregador");
      if (r.ok && r.encomenda) {
        setColetada(r.encomenda);
      } else {
        registrarErro(r.mensagem);
      }
    } finally {
      setOcupado(false);
    }
  }

  async function abrirAgora() {
    if (!coletada) return;
    setErro(false);
    setResultado(null);
    setOcupado(true);
    try {
      const r = await abrirPortaRemoto(coletada.id, tamanho);
      if (r.ok && r.encomenda) {
        setColetada({ ...r.encomenda });
      } else {
        registrarErro(r.mensagem);
      }
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarAgora() {
    if (!coletada) return;
    setErro(false);
    setResultado(null);
    setOcupado(true);
    try {
      const r = await confirmarRemoto(coletada.id);
      if (r.ok) {
        setColetada(null);
        setUnidade("");
        setResultado(`Entrega confirmada. O morador da unidade ${coletada.unidade} recebeu o código de uso.`);
      } else {
        registrarErro(r.mensagem);
      }
    } finally {
      setOcupado(false);
    }
  }

  const cond = condominioAtivo(estado);
  const pendentesDeConfirmacao = estado.encomendas.filter((e) => e.portaId && !e.depositadaEm);

  return (
    <>
      <BarraNavegacao />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-8">
        <section className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold">Coleta e depósito de encomendas</h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Você atende vários condomínios. Colete a entrega, receba o código de uso e
              deposite no locker do condomínio de destino.
            </p>
          </div>

          <div className="rounded-lg border border-line bg-bg-panel p-5 space-y-4">
            <div>
              <label htmlFor="entregador" className="block text-sm font-medium mb-1">
                Seu nome
              </label>
              <input
                id="entregador"
                value={entregadorNome}
                onChange={(e) => setEntregadorNome(e.target.value)}
                className="w-full rounded-md border border-line bg-bg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="condominio" className="block text-sm font-medium mb-1">
                Condomínio de destino
              </label>
              <select
                id="condominio"
                value={estado.condominioAtivoId}
                onChange={(e) => aplicar({ ...estado, condominioAtivoId: e.target.value })}
                className="w-full rounded-md border border-line bg-bg px-3 py-2 text-sm"
              >
                {estado.condominios.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-ink-dim">
                Endereço da entrega: {cond.endereco}
              </p>
            </div>
            <div>
              <label htmlFor="unidade" className="block text-sm font-medium mb-1">
                Unidade de destino
              </label>
              <input
                id="unidade"
                value={unidade}
                onChange={(e) => setUnidade(e.target.value)}
                placeholder="Ex.: A-101"
                className="w-40 rounded-md border border-line bg-bg px-3 py-2 text-sm"
              />
            </div>

            <button
              onClick={coletarAgora}
              disabled={ocupado}
              className="rounded-md bg-accent px-5 py-2 text-sm font-semibold text-bg hover:bg-accent-strong active:translate-y-px disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {ocupado ? "Coletando..." : "Coletar entrega (gera código de uso)"}
            </button>
          </div>

          {coletada && (
            <div className="rounded-lg border-2 border-accent bg-bg-panel p-5 space-y-3">
              <h3 className="font-semibold">Entrega {coletada.codigoEntrega}</h3>
              <dl className="grid grid-cols-1 gap-1 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-dim">Endereço</dt>
                  <dd className="text-right">{coletada.enderecoEntrega}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-dim">Condomínio</dt>
                  <dd className="text-right">{coletada.condominioNome}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-dim">Unidade</dt>
                  <dd className="text-right">{coletada.unidade} · {coletada.moradorNome}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-dim">Código de uso (morador)</dt>
                  <dd className="font-mono font-bold tracking-widest">{coletada.codigoUso}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-dim">Porta reservada</dt>
                  <dd className="text-right">
                    {coletada.portaId ? `Porta ${coletada.portaId}` : "nenhuma ainda"}
                  </dd>
                </div>
              </dl>

              <div>
                <span className="block text-sm font-medium mb-1">Tamanho do pacote</span>
                <div className="flex gap-2">
                  {(["P", "M", "G"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTamanho(t)}
                      className={`rounded-md px-4 py-2 text-sm border ${
                        tamanho === t
                          ? "border-accent bg-accent text-bg"
                          : "border-line"
                      }`}
                    >
                      {t === "P" ? "Pequeno" : t === "M" ? "Médio" : "Grande"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick={abrirAgora}
                  disabled={!!coletada.portaId || ocupado}
                  className="rounded-md border border-accent px-5 py-2 text-sm font-semibold text-accent hover:bg-accent hover:text-bg disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {coletada.portaId ? `Porta ${coletada.portaId} aberta` : "Abrir porta"}
                </button>
                <button
                  onClick={confirmarAgora}
                  disabled={!coletada.portaId || ocupado}
                  className="rounded-md bg-accent px-5 py-2 text-sm font-semibold text-bg hover:bg-accent-strong active:translate-y-px disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {ocupado ? "Processando..." : "Confirmar entrega"}
                </button>
              </div>
            </div>
          )}

          {resultado && (
            <div
              className={`rounded-lg border p-4 text-sm ${
                erro
                  ? "border-amber-400 bg-amber-950/30 text-amber-200"
                  : "border-emerald-400 bg-emerald-950/30 text-emerald-200"
              }`}
            >
              {resultado}
            </div>
          )}

          {pendentesDeConfirmacao.length > 0 && (
            <div className="text-sm text-ink-dim">
              Aguardando confirmação:{" "}
              {pendentesDeConfirmacao
                .map((e) => `${e.codigoEntrega} (porta ${e.portaId})`)
                .join(", ")}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
