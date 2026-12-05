"use client";

// Login do painel (visual Color Admin auth classic, em Tailwind do projeto).
// Redireciona para o dashboard do papel apos autenticar.

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { loginUsuario, rotaPorPapel, usuarioAtual } from "@/lib/api";

export default function PaginaLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    // Ja autenticado: vai direto para o painel do papel.
    const s = usuarioAtual();
    if (s) router.replace(rotaPorPapel(s.papel));
  }, [router]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    const r = await loginUsuario(email.trim(), senha);
    setEnviando(false);
    if (!r.ok || !r.sessao) {
      setErro(r.erro ?? "Falha no login");
      return;
    }
    router.replace(rotaPorPapel(r.sessao.papel));
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-line bg-bg-panel p-8 shadow-lg">
          <div className="mb-6 text-center">
            <Image src="/logo.png" alt="" width={52} height={52} className="mx-auto mb-3 rounded-xl" />
            <h1 className="text-2xl font-bold tracking-tight">RetiraBox</h1>
            <p className="mt-1 text-sm text-ink-dim">Acesse o painel do seu perfil.</p>
          </div>

          {erro && (
            <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {erro}
            </div>
          )}

          <form onSubmit={entrar} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="email">
                E-mail <span className="text-red-400">*</span>
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="voce@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-lg border border-line bg-bg px-3 text-sm outline-none placeholder:text-ink-dim focus:border-accent"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="senha">
                Senha <span className="text-red-400">*</span>
              </label>
              <input
                id="senha"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="h-11 w-full rounded-lg border border-line bg-bg px-3 text-sm outline-none placeholder:text-ink-dim focus:border-accent"
              />
            </div>
            <button
              type="submit"
              disabled={enviando}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent font-semibold text-bg transition hover:bg-accent-strong disabled:opacity-60"
            >
              {enviando ? (
                <>
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-bg border-t-transparent"></span>
                  Entrando...
                </>
              ) : (
                "Entrar"
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-ink-dim">
            Quer ver o produto sem login?{" "}
            <Link href="/demo/entregador" className="font-semibold text-accent hover:underline">
              Abrir a demonstração
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
