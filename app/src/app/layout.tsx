import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/estado";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RetiraBox | Armário inteligente de encomendas para condomínios",
  description:
    "Receba encomendas sem depender da portaria. Morador retira com um código, síndico acompanha tudo no painel. Instalação sem obra.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-bg text-ink">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
