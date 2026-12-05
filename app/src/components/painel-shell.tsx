"use client";

// Shell do painel autenticado: sidebar Color Admin (perfil, navegacao por perfil),
// header com marca, tema claro/escuro e area de conteudo.

import { ReactNode, useEffect, useState } from "react";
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

// Paletas do painel (Color Admin v6: claro = default; escuro = apps dark do template).
const tema = {
  claro: {
    shell: "flex min-h-dvh bg-[#dee2e6] text-[#2d353c]",
    sidebar: "border-[#e9ecef] bg-white",
    sidebarTexto: "text-[#6c757d]",
    perfilBorda: "border-[#e9ecef]",
    navLabel: "text-[#8a939f]",
    navAtivo: "bg-[#f8f9fa] text-[#00696b] font-semibold shadow-[inset_3px_0_0_#00acac]",
    navInativo: "text-[#6c757d] hover:bg-black/5 hover:text-[#2d353c]",
    header: "border-[#e9ecef] bg-white/95 shadow-[0_1px_3px_rgba(0,0,0,0.08)]",
    botao: "border-[#e9ecef] bg-white text-[#6c757d] hover:border-[#00acac] hover:text-[#2d353c]",
    iconeBotao: "text-[#6c757d]",
  },
  escuro: {
    shell: "flex min-h-dvh bg-[#20252a] text-[#dee2e6]",
    sidebar: "border-[#2d353c] bg-[#24292e]",
    sidebarTexto: "text-[#aab2bd]",
    perfilBorda: "border-[#2d353c]",
    navLabel: "text-[#7a828c]",
    navAtivo: "bg-white/5 text-[#00acac] font-semibold shadow-[inset_3px_0_0_#00acac]",
    navInativo: "text-[#aab2bd] hover:bg-white/5 hover:text-white",
    header: "border-[#2d353c] bg-[#24292e]/95 shadow-[0_1px_3px_rgba(0,0,0,0.4)]",
    botao: "border-[#3a4046] bg-transparent text-[#aab2bd] hover:border-[#00acac] hover:text-white",
    iconeBotao: "text-[#aab2bd]",
  },
} as const;

type NomeTema = keyof typeof tema;
const TEMA_KEY = "retirabox-tema";

// Hook do tema para as páginas de painel: lê localStorage e reage ao evento
// disparado pelo toggle do shell (evita dependência da identidade do contexto).
export function useTemaPainel(): NomeTema {
  const [tema, setTema] = useState<NomeTema>("claro");
  useEffect(() => {
    try {
      const salvo = localStorage.getItem(TEMA_KEY);
      if (salvo === "escuro" || salvo === "claro") setTema(salvo);
    } catch {
      // sem storage: claro
    }
    function aoTrocar(e: Event) {
      const detalhe = (e as CustomEvent<string>).detail;
      if (detalhe === "escuro" || detalhe === "claro") setTema(detalhe);
    }
    window.addEventListener("retirabox-tema", aoTrocar);
    return () => window.removeEventListener("retirabox-tema", aoTrocar);
  }, []);
  return tema;
}

function Ic({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`h-[18px] w-[18px] shrink-0 ${className}`}>
      <path d={d} />
    </svg>
  );
}

export function PainelShell({
  children,
  titulo,
  descricao,
  acoes,
  aoAtualizar,
  atualizando,
}: {
  children: ReactNode;
  titulo: string;
  descricao?: string;
  acoes?: ReactNode;
  aoAtualizar?: () => void;
  atualizando?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const usuario = usuarioAtual();
  const [nomeTema, setNomeTema] = useState<NomeTema>("claro");

  useEffect(() => {
    if (!usuario) router.replace("/login");
  }, [usuario, router]);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(TEMA_KEY);
      if (salvo === "escuro" || salvo === "claro") setNomeTema(salvo);
    } catch {
      // sem storage: fica claro
    }
  }, []);

  function alternarTema() {
    const novo = nomeTema === "claro" ? "escuro" : "claro";
    setNomeTema(novo);
    try {
      localStorage.setItem(TEMA_KEY, novo);
    } catch {
      // sem storage: so na sessao
    }
    window.dispatchEvent(new CustomEvent("retirabox-tema", { detail: novo }));
  }

  if (!usuario) return null;
  const t = tema[nomeTema];
  const nav = navegacao[usuario.papel] ?? [];

  return (
    <div className={t.shell}>
      {/* Sidebar */}
      <aside className={`sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r lg:flex ${t.sidebar}`}>
        <div className={`flex h-16 items-center gap-2 border-b px-5 ${t.perfilBorda}`}>
          <Image src="/logo.png" alt="" width={26} height={26} className="rounded-md" />
          <span className="text-[15px] font-bold tracking-tight">
            Retira<span className="text-[#00acac]">Box</span>
          </span>
        </div>

        {/* Perfil */}
        <div className={`flex items-center gap-3 border-b px-5 py-4 ${t.perfilBorda}`}>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00acac]/15 text-sm font-bold text-[#00696b]">
            {usuario.nome.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{usuario.nome}</p>
            <p className={`text-xs ${t.sidebarTexto}`}>{rotuloPapel[usuario.papel]}</p>
          </div>
        </div>

        {/* Navegação */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className={`px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider ${t.navLabel}`}>Navegação</p>
          {nav.map((item) => {
            const ativo = pathname === item.href.split("#")[0];
            return (
              <Link
                key={item.rotulo}
                href={item.href}
                className={`mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${ativo ? t.navAtivo : t.navInativo}`}
              >
                <Ic d={item.icone} />
                {item.rotulo}
              </Link>
            );
          })}
        </nav>

        {/* Rodapé da sidebar */}
        <div className={`border-t px-3 py-3 ${t.perfilBorda}`}>
          <button
            onClick={() => {
              logoutUsuario();
              router.replace("/login");
            }}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-[#e53935]/10 hover:text-[#e53935] ${t.sidebarTexto}`}
          >
            <Ic d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            Sair
          </button>
        </div>
      </aside>

      {/* Conteúdo */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className={`sticky top-0 z-30 border-b backdrop-blur ${t.header}`}>
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight">{titulo}</h1>
              {descricao && <p className="truncate text-xs text-[#6c757d]">{descricao}</p>}
            </div>
            <div className="flex items-center gap-2">
              {aoAtualizar && (
                <button
                  onClick={aoAtualizar}
                  disabled={atualizando}
                  title="Atualizar dados"
                  aria-label="Atualizar dados"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors disabled:opacity-50 ${t.botao}`}
                >
                  <Ic
                    d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"
                    className={atualizando ? "animate-spin" : ""}
                  />
                </button>
              )}
              {acoes}
              <button
                onClick={alternarTema}
                title={nomeTema === "claro" ? "Tema escuro" : "Tema claro"}
                aria-label={nomeTema === "claro" ? "Mudar para tema escuro" : "Mudar para tema claro"}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${t.botao}`}
              >
                {nomeTema === "claro" ? (
                  <Ic d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                ) : (
                  <Ic d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                )}
              </button>
              <button
                onClick={() => {
                  logoutUsuario();
                  router.replace("/login");
                }}
                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors lg:hidden ${t.botao}`}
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
