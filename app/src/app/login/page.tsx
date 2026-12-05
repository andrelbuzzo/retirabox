"use client";

// Login do painel (visual Color Admin auth classic light, em Tailwind do projeto),
// com video de fundo cover atras do card. Redireciona para o dashboard do papel
// apos autenticar.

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
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12">
      {/* Video de fundo (mesmo video do hero da landing) */}
      <video
        autoPlay
        muted
        loop
        playsInline
        poster="/videos/video-01-poster.svg"
        className="absolute inset-0 h-full w-full object-cover"
      >
        <source src="/videos/video-01-web.mp4" type="video/mp4" />
      </video>
      {/* Overlay escuro leve para legibilidade do card */}
      <div className="absolute inset-0 bg-black/45" />

      <div className="relative w-full max-w-md">
        <div className="rounded-2xl border border-[#e9ecef] bg-white p-8 shadow-[0_4px_16px_rgba(0,0,0,0.18)]">
          <div className="mb-6 text-center">
            <Image src="/logo.png" alt="" width={52} height={52} className="mx-auto mb-3 rounded-xl" />
            <h1 className="text-2xl font-bold tracking-tight text-[#2d353c]">RetiraBox</h1>
            <p className="mt-1 text-sm text-[#6c757d]">Acesse o painel do seu perfil.</p>
          </div>

          {erro && (
            <div className="mb-4 rounded-lg border border-[#e53935]/40 bg-[#e53935]/10 px-3 py-2 text-sm text-[#e53935]">
              {erro}
            </div>
          )}

          <form onSubmit={entrar} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-[#2d353c]" htmlFor="email">
                E-mail <span className="text-[#e53935]">*</span>
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="voce@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#e9ecef] bg-white px-3 text-sm text-[#2d353c] outline-none placeholder:text-[#6c757d] focus:border-[#00acac]"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[#2d353c]" htmlFor="senha">
                Senha <span className="text-[#e53935]">*</span>
              </label>
              <input
                id="senha"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#e9ecef] bg-white px-3 text-sm text-[#2d353c] outline-none placeholder:text-[#6c757d] focus:border-[#00acac]"
              />
            </div>
            <button
              type="submit"
              disabled={enviando}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#007d7d] font-semibold text-white transition hover:bg-[#00696b] disabled:opacity-60"
            >
              {enviando ? (
                <>
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                  Entrando...
                </>
              ) : (
                "Entrar"
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#6c757d]">
            Quer ver o produto sem login?{" "}
            <Link href="/demo/entregador" className="font-semibold text-[#007d7d] hover:underline">
              Abrir a demonstração
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
