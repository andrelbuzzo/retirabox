import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Contato | RetiraBox",
};

// Web3Forms escolhido (250 envios/mês grátis vs 50 do Formspree; sem cartão).
// A access key é pública por design: roteia o e-mail, não dá acesso à conta.
// Trocar WEB3FORMS_ACCESS_KEY pela chave real da conta em web3forms.com.
const WEB3FORMS_ACCESS_KEY = process.env.WEB3FORMS_ACCESS_KEY ?? "TROCAR-PELA-CHAVE-REAL";

export default function Contato() {
  async function enviar(formData: FormData) {
    "use server";
    if (!formData.get("empresa_honeypot")) {
      await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: "RetiraBox: contato do site",
          nome: formData.get("nome"),
          condominio: formData.get("condominio"),
          cidade: formData.get("cidade"),
          unidades: formData.get("unidades"),
          mensagem: formData.get("mensagem"),
          from_name: "RetiraBox - Site",
        }),
      });
    }
    // Redireciona para confirmação em qualquer caso (não vaza status ao bot de spam)
    const { redirect } = await import("next/navigation");
    redirect("/contato/obrigado");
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
        <form action={enviar} className="mt-10 space-y-5">
          <input type="hidden" name="access_key" value={WEB3FORMS_ACCESS_KEY} />
          {/* honeypot anti-spam: humanos não veem, bots preenchem */}
          <input type="text" name="empresa_honeypot" className="hidden" tabIndex={-1} autoComplete="off" />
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
            className="rounded-md bg-accent px-6 py-3 text-sm font-semibold text-bg hover:bg-accent-strong active:translate-y-px"
          >
            Enviar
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
