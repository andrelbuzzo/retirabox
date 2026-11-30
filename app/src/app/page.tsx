"use client";

import Link from "next/link";
import { useApp } from "@/lib/estado";

export default function Home() {
  const { estado } = useApp();
  const portasLivres = estado.portas.filter((p) => !p.ocupada).length;

  return (
    <section className="space-y-8">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">
          Retira<span className="text-blue-600">Box</span>
        </h1>
        <p className="text-lg text-neutral-700 dark:text-neutral-300">
          Armários inteligentes de encomendas para condomínios. Esta demonstração mostra o ciclo
          completo: o entregador deposita, o morador retira com um código e o síndico acompanha
          tudo no painel.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {[
          {
            rota: "/entregador",
            titulo: "Entregador",
            texto: "Deposita o pacote e recebe o código para informar ao morador.",
          },
          {
            rota: "/morador",
            titulo: "Morador",
            texto: "Digita o código recebido e a porta do locker abre.",
          },
          {
            rota: "/sindico",
            titulo: "Síndico",
            texto: "Vê ocupação das portas, encomendas pendentes e o histórico de eventos.",
          },
        ].map((c) => (
          <Link
            key={c.rota}
            href={c.rota}
            className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-5 hover:border-blue-500 transition-colors"
          >
            <h2 className="font-semibold">{c.titulo}</h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{c.texto}</p>
          </Link>
        ))}
      </div>

      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-5 text-sm space-y-2">
        <h2 className="font-semibold">Dados de demonstração</h2>
        <p>
          Condomínio: {estado.condominio.nome} (blocos {estado.condominio.blocos.join(" e ")}).
          Oito portas no locker, {portasLivres} livres neste momento. Quatro moradores
          cadastrados.
        </p>
        <p className="text-neutral-600 dark:text-neutral-400">
          Os dados vivem só nesta página: recarregar ou clicar em Reiniciar demo volta tudo ao
          início. Em um produto real, o locker seria controlado por um ESP32 e as notificações
          chegariam por WhatsApp; aqui as duas coisas aparecem simuladas na tela.
        </p>
      </div>
    </section>
  );
}
