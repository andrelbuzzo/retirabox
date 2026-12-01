import Image from "next/image";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
          <Image src="/logo.png" alt="" width={28} height={28} className="rounded-md" />
          <span>Retira<span className="text-accent">Box</span></span>
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-7 text-sm text-ink-mid md:flex">
          <a href="#como-funciona" className="hover:text-ink">Como funciona</a>
          <a href="#planos" className="hover:text-ink">Planos</a>
          <a href="#contato" className="hover:text-ink">Contato</a>
        </nav>
        <Link
          href="/entregador"
          className="rounded-md border border-line bg-bg-elev px-4 py-2 text-sm font-semibold hover:border-accent active:translate-y-px"
        >
          Entrar
        </Link>
      </div>
    </header>
  );
}
