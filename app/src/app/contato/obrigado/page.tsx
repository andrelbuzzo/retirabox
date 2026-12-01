import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Mensagem enviada | RetiraBox",
};

export default function Obrigado() {
  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-24 text-center sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight">Mensagem enviada</h1>
        <p className="mx-auto mt-4 max-w-md text-ink-mid">
          Recebemos seu contato. A RetiraBox responde em até um dia útil com o
          dimensionamento do locker para o seu condomínio.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
