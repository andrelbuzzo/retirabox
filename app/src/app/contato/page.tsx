import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Contato | RetiraBox",
};

export default function Contato() {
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
        <form className="mt-10 space-y-5">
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
          <button
            type="submit"
            className="rounded-md bg-accent px-6 py-3 text-sm font-semibold text-bg hover:bg-accent-strong"
          >
            Enviar
          </button>
          <p className="text-xs text-ink-dim">
            Formulário de demonstração: o envio ainda não está conectado a um
            sistema de mensagens.
          </p>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}
