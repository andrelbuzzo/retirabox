"use client";

import { BarraNavegacao } from "@/components/barra-navegacao";
import { useApp } from "@/lib/estado";
import { eventosRecentes } from "@/lib/dados";
import { Evento } from "@/lib/tipos";

const rotulo: Record<Evento["tipo"], string> = {
  coleta: "Coleta",
  deposito: "Depósito",
  retirada: "Retirada",
  porta_aberta: "Porta aberta",
  porta_liberada: "Porta liberada",
  codigo_invalido: "Código inválido",
  codigo_expirado: "Código expirado",
  locker_cheio: "Locker cheio",
  notificacao: "Notificação",
};

const cor: Record<Evento["tipo"], string> = {
  coleta: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  deposito: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  retirada: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  porta_aberta: "bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200",
  porta_liberada: "bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200",
  codigo_invalido: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  codigo_expirado: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  locker_cheio: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  notificacao: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
};

export default function PaginaSindico() {
  const { estado } = useApp();
  const pendentes = estado.encomendas.filter((e) => e.depositadaEm && !e.retiradaEm);
  const retiradas = estado.encomendas.filter((e) => e.retiradaEm);
  const emTransito = estado.encomendas.filter((e) => !e.depositadaEm && !e.retiradaEm);
  const ocupadas = estado.portas.filter((p) => p.ocupada);
  const ocupacao = Math.round((ocupadas.length / estado.portas.length) * 100);
  const eventos = eventosRecentes(estado, 20);

  return (
    <>
      <BarraNavegacao />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-8">
        <section className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold">Painel do síndico</h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Locker deste condomínio. Cada porta é de uso único, compartilhada entre apartamentos.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { titulo: "Aguardando retirada", valor: pendentes.length },
              { titulo: "Retiradas", valor: retiradas.length },
              { titulo: "Portas ocupadas", valor: `${ocupadas.length}/${estado.portas.length}` },
              { titulo: "Ocupação", valor: `${ocupacao}%` },
            ].map((c) => (
              <div key={c.titulo} className="rounded-lg border border-line bg-bg-panel p-4">
                <p className="text-xs text-ink-dim">{c.titulo}</p>
                <p className="text-2xl font-semibold tabular-nums">{c.valor}</p>
              </div>
            ))}
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-2">Entregas registradas neste condomínio</h3>
            {estado.encomendas.length === 0 ? (
              <p className="text-sm text-ink-dim">
                Nenhuma entrega ainda. Faça uma coleta na aba do entregador.
              </p>
            ) : (
              <ul className="space-y-2">
                {estado.encomendas.map((e) => (
                  <li key={e.id} className="rounded-lg border border-line bg-bg-panel p-3 text-sm">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold">
                        {e.codigoEntrega} · porta {e.portaId ?? "sem porta"}
                      </p>
                      <p className="text-xs text-ink-dim">
                        {e.retiradaEm
                          ? `retirada às ${e.retiradaEm.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
                          : e.depositadaEm
                            ? `depositada às ${e.depositadaEm.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
                            : `coletada às ${e.coletadaEm.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`}
                      </p>
                    </div>
                    <p className="mt-1 text-ink-mid">
                      <span className="text-ink-dim">Entregador:</span> {e.entregadorNome}
                      {" · "}
                      <span className="text-ink-dim">Morador:</span> {e.moradorNome} ({e.unidade})
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {emTransito.length > 0 && (
              <p className="mt-2 text-xs text-ink-dim">
                Em trânsito (coletadas, ainda sem porta):{" "}
                {emTransito.map((e) => e.codigoEntrega).join(", ")}
              </p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-2">Portas do locker</h3>
            <div className="flex flex-wrap gap-2">
              {estado.portas.map((p) => (
                <div
                  key={p.id}
                  className={`w-16 rounded-md border p-2 text-center text-xs ${
                    p.ocupada
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-line text-ink-dim"
                  }`}
                >
                  <p className="font-semibold">Porta {p.id}</p>
                  <p>{p.tamanho}</p>
                  <p>{p.ocupada ? "Ocupada" : "Livre"}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-2">Histórico de eventos</h3>
            {eventos.length === 0 ? (
              <p className="text-sm text-ink-dim">
                Nada registrado ainda. Faça uma coleta na aba do entregador.
              </p>
            ) : (
              <ul className="space-y-2">
                {eventos.map((ev) => (
                  <li key={ev.id} className="rounded-lg border border-line bg-bg-panel p-3 text-sm">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${cor[ev.tipo]}`}>
                        {rotulo[ev.tipo]}
                      </span>
                      <span className="text-xs text-ink-dim">
                        {ev.quando.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </span>
                    </div>
                    <p className="mt-1 text-ink-mid">{ev.descricao}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
