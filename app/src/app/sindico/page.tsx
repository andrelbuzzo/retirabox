"use client";

import { BarraNavegacao } from "@/components/barra-navegacao";
import { useApp } from "@/lib/estado";
import { eventosRecentes } from "@/lib/dados";
import { Evento } from "@/lib/tipos";

const rotulo: Record<Evento["tipo"], string> = {
  deposito: "Depósito",
  retirada: "Retirada",
  porta_aberta: "Porta aberta",
  codigo_invalido: "Código inválido",
  codigo_expirado: "Código expirado",
  locker_cheio: "Locker cheio",
  notificacao: "Notificação",
};

const cor: Record<Evento["tipo"], string> = {
  deposito: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  retirada: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  porta_aberta: "bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200",
  codigo_invalido: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  codigo_expirado: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  locker_cheio: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  notificacao: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
};

export default function PaginaSindico() {
  const { estado } = useApp();
  const pendentes = estado.encomendas.filter((e) => !e.retiradaEm);
  const retiradasHoje = estado.encomendas.filter((e) => e.retiradaEm);
  const ocupadas = estado.portas.filter((p) => p.ocupada);
  const ocupacao = Math.round((ocupadas.length / estado.portas.length) * 100);
  const eventos = eventosRecentes(estado, 20);

  return (
    <>
      <BarraNavegacao />
      <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Painel do síndico</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {estado.condominio.nome}, blocos {estado.condominio.blocos.join(" e ")}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { titulo: "Pendentes", valor: pendentes.length },
          { titulo: "Retiradas", valor: retiradasHoje.length },
          { titulo: "Portas ocupadas", valor: `${ocupadas.length}/${estado.portas.length}` },
          { titulo: "Ocupação", valor: `${ocupacao}%` },
        ].map((c) => (
          <div
            key={c.titulo}
            className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-4"
          >
            <p className="text-xs text-neutral-500">{c.titulo}</p>
            <p className="text-2xl font-semibold">{c.valor}</p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-2">Portas do locker</h3>
        <div className="flex flex-wrap gap-2">
          {estado.portas.map((p) => (
            <div
              key={p.id}
              className={`w-16 rounded-md border p-2 text-center text-xs ${
                p.ocupada
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300"
                  : "border-neutral-300 dark:border-neutral-700 text-neutral-500"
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
          <p className="text-sm text-neutral-500">
            Nada registrado ainda. Faça um depósito na aba do entregador.
          </p>
        ) : (
          <ul className="space-y-2">
            {eventos.map((ev) => (
              <li
                key={ev.id}
                className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 text-sm"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${cor[ev.tipo]}`}>
                    {rotulo[ev.tipo]}
                  </span>
                  <span className="text-xs text-neutral-500">
                    {ev.quando.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </span>
                </div>
                <p className="mt-1 text-neutral-700 dark:text-neutral-300">{ev.descricao}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
    </>
  );
}