import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-ink-dim sm:flex-row sm:items-center sm:px-6">
        <nav aria-label="Legal" className="flex gap-6">
          <Link href="/privacidade" className="hover:text-ink">Privacidade</Link>
          <Link href="/termos" className="hover:text-ink">Termos de Uso</Link>
        </nav>
        <p className="font-bold tracking-tight text-ink">
          Retira<span className="text-accent">Box</span>
        </p>
      </div>
    </footer>
  );
}
