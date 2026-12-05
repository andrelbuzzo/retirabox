"use client";

// Shell do painel autenticado: sidebar Color Admin (perfil, navegacao por perfil),
// header com marca e usuario, e area de conteudo.

import { ReactNode, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logoutUsuario, usuarioAtual, type Papel } from "@/lib/api";

const rotuloPapel: Record<Papel, string> = {
  admin: "Administração",
  sindico: "Síndico",
  morador: "Morador",
  entregador: "Entregador",
};

// Navegação da sidebar por papel (o admin vê a operação toda).
const navegacao: Record<Papel, Array<{ href: string; rotulo: string; icone: string }>> = {
  admin: [
    { href: "/dashboard", rotulo: "Visão geral", icone: "M3 12h4l3-9 4 18 3-9h4" },
    { href: "/dashboard#usuarios", rotulo: "Usuários", icone: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" },
    { href: "/dashboard#entregas", rotulo: "Entregas", icone: "M21 8l-9-5-9 5v8l9 5 9-5V8zM3.3 8.3L12 13l8.7-4.7M12 22V13" },
  ],
  sindico: [
    { href: "/painel-sindico", rotulo: "Painel do condomínio", icone: "M3 21h18M5 21V7l7-4 7 4v14M9 9h.01M9 12h.01M9 15h.01M12 9h.01M12 12h.01M12 15h.01" },
  ],
  morador: [
    { href: "/minhas-entregas", rotulo: "Minhas entregas", icone: "M21 8l-9-5-9 5v8l9 5 9-5V8zM3.3 8.3L12 13l8.7-4.7M12 22V13" },
  ],
  entregador: [
    { href: "/coletas", rotulo: "Minhas coletas", icone: "M16.5 9.4L7.55 4.24M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" },
    { href: "/coletas#novo", rotulo: "Nova coleta", icone: "M12 5v14M5 12h14" },
  ],
};

function Ic({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0">
      <path d={d} />
    </svg>
  );
}

export function PainelShell({ children, titulo, descricao, acoes }: { children: ReactNode; titulo: string; descricao?: string; acoes?: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const usuario = usuarioAtual();

  useEffect(() => {
    if (!usuario) router.replace("/login");
  }, [usuario, router]);

  if (!usuario) return null;
  const nav = navegacao[usuario.papel] ?? [];

  return (
    <div className="flex min-h-dvh">
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-bg-elev lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-line px-5">
          <Image src="/logo.png" alt="" width={26} height={26} className="rounded-md" />
          <span className="text-[15px] font-bold tracking-tight">
            Retira<span className="text-accent">Box</span>
          </span>
        </div>

        {/* Perfil */}
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
            {usuario.nome.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{usuario.nome}</p>
            <p className="text-xs text-ink-dim">{rotuloPapel[usuario.papel]}</p>
          </div>
        </div>

        {/* Navegação */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-mid">Navegação</p>
          {nav.map((item) => {
            const ativo = pathname === item.href.split("#")[0];
            return (
              <Link
                key={item.rotulo}
                href={item.href}
                className={`mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  ativo ? "bg-accent/10 text-accent" : "text-ink-mid hover:bg-white/5 hover:text-ink"
                }`}
              >
                <Ic d={item.icone} />
                {item.rotulo}
              </Link>
            );
          })}
        </nav>

        {/* Rodapé da sidebar */}
        <div className="border-t border-line px-3 py-3">
          <button
            onClick={() => {
              logoutUsuario();
              router.replace("/login");
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-mid transition-colors hover:bg-red-500/10 hover:text-red-300"
          >
            <Ic d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            Sair
          </button>
        </div>
      </aside>

      {/* Conteúdo */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight">{titulo}</h1>
              {descricao && <p className="truncate text-xs text-ink-dim">{descricao}</p>}
            </div>
            <div className="flex items-center gap-2">
              {acoes}
              <button
                onClick={() => {
                  logoutUsuario();
                  router.replace("/login");
                }}
                className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink-mid transition-colors hover:border-accent hover:text-ink lg:hidden"
              >
                Sair
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
