// Layout da demo: envolve as rotas /demo/* com o AppProvider (estado da sessao).
import { ReactNode } from "react";
import { AppProvider } from "@/lib/estado";

export default function DemoLayout({ children }: { children: ReactNode }) {
  return <AppProvider>{children}</AppProvider>;
}
