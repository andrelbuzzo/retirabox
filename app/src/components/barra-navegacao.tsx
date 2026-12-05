"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Perfil } from "@/lib/tipos";
import { useApp } from "@/lib/estado";
import { condominioAtivo } from "@/lib/dados";

const abas: { rota: string; perfil: Perfil; rotulo: string }[] = [
  { rota: "/demo/entregador", perfil: "entregador", rotulo: "Entregador" },
  { rota: "/demo/morador", perfil: "morador", rotulo: "Morador" },
  { rota: "/demo/sindico", perfil: "sindico", rotulo: "Síndico" },
];

export function BarraNavegacao() {
  const pathname = usePathname();
  const { perfil, setPerfil, reiniciar, estado } = useApp();

  function ir(rota: string, p: Perfil) {
    setPerfil(p);
  }

  return (
    <header className="border-b border-neutral-200 dark:border-neutral-800">
      <div className="w-full max-w-3xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-2 font-bold text-lg">
            <Image src="/logo.png" alt="" width={24} height={24} className="rounded-md" />
            <span>Retira<span className="text-blue-600">Box</span></span>
          </Link>
          <span className="hidden sm:inline text-xs text-neutral-500">
            {condominioAtivo(estado).nome}
          </span>
        </div>
        <nav className="flex items-center gap-1">
          {abas.map((a) => {
            const ativo = pathname === a.rota;
            return (
              <Link
                key={a.rota}
                href={a.rota}
                onClick={() => ir(a.rota, a.perfil)}
                className={`rounded-md px-3 py-1.5 text-sm ${
                  ativo
                    ? "bg-blue-600 text-white"
                    : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                }`}
              >
                {a.rotulo}
              </Link>
            );
          })}
          <button
            onClick={reiniciar}
            title="Volta os dados de demonstração ao estado inicial"
            className="ml-2 rounded-md px-2 py-1.5 text-xs text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            Reiniciar demo
          </button>
        </nav>
      </div>
    </header>
  );
}
