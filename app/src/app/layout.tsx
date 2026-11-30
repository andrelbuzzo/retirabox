import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { BarraNavegacao } from "@/components/barra-navegacao";
import { AppProvider } from "@/lib/estado";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RetiraBox",
  description:
    "Armários inteligentes de encomendas para condomínios. Demonstração do fluxo de depósito, retirada e painel do síndico.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppProvider>
        <BarraNavegacao />
        <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-8">{children}</main>
        </AppProvider>
        <footer className="border-t border-neutral-200 dark:border-neutral-800 py-4 text-center text-xs text-neutral-500">
          Demonstração com dados de exemplo. Nada aqui é persistido.
        </footer>
      </body>
    </html>
  );
}
