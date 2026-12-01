"use client";

import { useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadataLegivel = undefined;

// Web3Forms: envio direto do navegador é o caminho suportado no plano free
// (POST server-side exige Pro). A key é pública por design: roteia o e-mail,
// não autentica conta.
const WEB3FORMS_ACCESS_KEY = process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY ?? "TROCAR-PELA-CHAVE-REAL";

export default function Contato() {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: "RetiraBox: contato do site",
          from_name: "RetiraBox - Site",
          nome: fd.get("nome"),
          condominio: fd.get("condominio"),
          cidade: fd.get("cidade"),
          unidades: fd.get("unidades"),
          mensagem: fd.get("mensagem"),
        }),
      });
      const data = await res.json();
      if (data.success) {
        window.location.href = "/contato/obrigado";
        return;
      }
      setErro(data.message ?? "Não foi possível enviar agora. Tente de novo em instantes.");
    } catch {
      setErro("Falha de conexão. Verifique sua internet e tente de novo.");
    }
    setEnviando(false);
  }

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-20 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Falar com a RetiraBox
        </h1>
        <p className="mt-4 text-ink-mid">
          Conte o número de unidades e o volume de encomendas do condomínio.
          Dimensionamos o locker e enviamos a proposta.
        </p>
        <form onSubmit={enviar} className="mt-10 space-y-5">
          <input type="hidden" name="access_key" value={WEB3FORMS_ACCESS_KEY} />
          {/* honeypot anti-spam: humanos não veem, bots preenchem */}
          <input
            type="text"
            name="empresa_honeypot"
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
          <div>
            <label htmlFor="nome" className="block text-sm font-medium">
              Nome
            </label>
            <input
              id="nome"
              name="nome"
              required
              className="mt-1 w-full rounded-md border border-line bg-bg-elev px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="condominio" className="block text-sm font-medium">
              Condomínio
            </label>
            <input
              id="condominio"
              name="condominio"
              required
              className="mt-1 w-full rounded-md border border-line bg-bg-elev px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cidade" className="block text-sm font-medium">
              Cidade
            </label>
            <input
              id="cidade"
              name="cidade"
              required
              className="mt-1 w-full rounded-md border border-line bg-bg-elev px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="unidades" className="block text-sm font-medium">
              Número de unidades
            </label>
            <input
              id="unidades"
              name="unidades"
              inputMode="numeric"
              className="mt-1 w-40 rounded-md border border-line bg-bg-elev px-3 py-2.5 text-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="mensagem" className="block text-sm font-medium">
              Mensagem
            </label>
            <textarea
              id="mensagem"
              name="mensagem"
              rows={4}
              className="mt-1 w-full rounded-md border border-line bg-bg-elev px-3 py-2.5 text-sm"
            />
          </div>
          {erro && (
            <p role="alert" className="rounded-md border border-amber-400 bg-amber-950/30 p-3 text-sm text-amber-200">
              {erro}
            </p>
          )}
          <button
            type="submit"
            disabled={enviando}
            className="rounded-md bg-accent px-6 py-3 text-sm font-semibold text-bg hover:bg-accent-strong active:translate-y-px disabled:opacity-50"
          >
            {enviando ? "Enviando..." : "Enviar"}
          </button>
          <p className="text-xs text-ink-dim">
            Seus dados vão direto para o e-mail da RetiraBox pelo Web3Forms e
            ficam retidos por 30 dias no histórico do serviço.
          </p>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}
