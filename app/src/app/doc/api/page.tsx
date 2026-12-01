import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { readFileSync } from "node:fs";
import path from "node:path";

export const metadata = {
  title: "Contrato da API do locker | RetiraBox",
};

type Bloco = { tipo: "h2" | "h3" | "p" | "li" | "code"; linhas: string[] };

function parseMarkdown(md: string): Bloco[] {
  const blocos: Bloco[] = [];
  let atual: Bloco | null = null;
  for (const linha of md.split("\n")) {
    const t = linha.trimEnd();
    if (!t.trim()) {
      atual = null;
      continue;
    }
    if (t.startsWith("## ")) {
      atual = { tipo: "h2", linhas: [t.slice(3)] };
      blocos.push(atual);
    } else if (t.startsWith("### ")) {
      atual = { tipo: "h3", linhas: [t.slice(4)] };
      blocos.push(atual);
    } else if (t.startsWith("- ")) {
      if (!atual || atual.tipo !== "li") {
        atual = { tipo: "li", linhas: [] };
        blocos.push(atual);
      }
      atual.linhas.push(t.slice(2));
    } else if (t.startsWith("`") && t.endsWith("`") && !t.slice(1).includes("`")) {
      atual = { tipo: "code", linhas: [t.slice(1, -1)] };
      blocos.push(atual);
    } else {
      if (!atual || atual.tipo !== "p") {
        atual = { tipo: "p", linhas: [] };
        blocos.push(atual);
      }
      atual.linhas.push(t);
    }
  }
  return blocos;
}

function Inline({ texto }: { texto: string }) {
  const partes = texto.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {partes.map((parte, i) => {
        if (parte.startsWith("`")) {
          return (
            <code key={i} className="rounded bg-bg-elev px-1.5 py-0.5 font-mono text-[0.85em]">
              {parte.slice(1, -1)}
            </code>
          );
        }
        if (parte.startsWith("**")) {
          return (
            <strong key={i} className="font-semibold">
              {parte.slice(2, -2)}
            </strong>
          );
        }
        return <span key={i}>{parte}</span>;
      })}
    </>
  );
}

export default function DocApi() {
  const md = readFileSync(
    path.join(process.cwd(), "src", "content", "contrato-api-locker.md"),
    "utf-8",
  );
  const blocos = parseMarkdown(md);

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6">
        <article className="space-y-5 text-sm leading-relaxed text-ink-mid">
          <h1 className="text-3xl font-bold tracking-tight text-ink">Contrato da API do locker</h1>
          <p>
            Especificação do contrato entre o locker (ESP32) e o backend do
            RetiraBox. Compartilhada para validação com os sócios antes da
            implementação do mock e do backend.
          </p>
          {blocos.map((b, i) => {
            if (b.tipo === "h2")
              return (
                <h2 key={i} className="pt-4 text-xl font-semibold text-ink">
                  {b.linhas[0]}
                </h2>
              );
            if (b.tipo === "h3")
              return (
                <h3 key={i} className="pt-2 text-lg font-semibold text-ink">
                  {b.linhas[0]}
                </h3>
              );
            if (b.tipo === "li")
              return (
                <ul key={i} className="space-y-2">
                  {b.linhas.map((l, j) => (
                    <li key={j} className="border-l border-line pl-4">
                      <Inline texto={l} />
                    </li>
                  ))}
                </ul>
              );
            if (b.tipo === "code")
              return (
                <pre key={i} className="overflow-x-auto rounded-md border border-line bg-bg-elev p-3 font-mono text-xs">
                  {b.linhas.join("\n")}
                </pre>
              );
            return (
              <p key={i}>
                <Inline texto={b.linhas.join(" ")} />
              </p>
            );
          })}
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
