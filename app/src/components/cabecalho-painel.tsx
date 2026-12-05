"use client";

// Cabecalho do painel autenticado: marca, nome do usuario, papel e sair.

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { logoutUsuario, usuarioAtual, type Papel } from "@/lib/api";

const rotuloPapel: Record<Papel, string> = {
  admin: "Administração",
  sindico: "Síndico",
  morador: "Morador",
  entregador: "Entregador",
};

export function CabecalhoPainel() {
  const router = useRouter();
  const usuario = usuarioAtual();

  function sair() {
    logoutUsuario();
    router.replace("/login");
  }

  return (
    <header className="border-b border-line bg-bg-elev">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <Image src="/logo.png" alt="" width={28} height={28} className="rounded-md" />
          <span>
            Retira<span className="text-accent">Box</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          {usuario && (
            <div className="text-right leading-tight">
              <p className="text-sm font-semibold">{usuario.nome}</p>
              <p className="text-xs text-ink-dim">{rotuloPapel[usuario.papel]}</p>
            </div>
          )}
          <button
            onClick={sair}
            className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold hover:border-accent"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  );
}
