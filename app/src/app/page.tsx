import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const passos = [
  {
    num: "1",
    titulo: "O entregador deposita",
    texto:
      "Ele informa a unidade no teclado ou na tela, o sistema indica a porta livre e grava a movimentação.",
  },
  {
    num: "2",
    titulo: "O morador recebe o código",
    texto:
      "A notificação chega no celular com o código de retirada. Sem app para instalar, sem cadastro trabalhoso.",
  },
  {
    num: "3",
    titulo: "O morador retira quando quiser",
    texto:
      "Digita o código, a porta abre. A portaria deixa de registrar encomenda no caderno e de guardar pacote atrás do balcão.",
  },
];

const diferenciais = [
  {
    titulo: "A portaria volta a ser portaria",
    texto:
      "Quem trabalha na recepção deixa de anotar, avisar e guardar encomenda. O registro fica por conta do sistema.",
  },
  {
    titulo: "Retirada 24 horas",
    texto:
      "O morador busca o pacote às 23h de domingo se quiser. Ninguém precisa estar de plantão para liberar.",
  },
  {
    titulo: "Rastro de cada movimentação",
    texto:
      "Depósito, retirada, porta aberta: tudo fica registrado. Encomenda sumida deixa de ser discussão de elevador.",
  },
  {
    titulo: "Instalação sem obra",
    texto:
      "O locker chega pronto, precisa só de tomada e internet. Sem quebrar parede, sem pedido de licença.",
  },
];

const planos = [
  {
    nome: "Torre Start",
    detalhe: "Compacta: 1 tela de controle + 12 a 14 portas (maioria P e M)",
    resumo: "Atende prédios de 30 a 45 apartamentos. Público: pequenas residências, prédios próximos da unidade.",
    destaque: false,
    venda: "R$ 14.000 a R$ 18.000",
    locacao: "R$ 450 a R$ 600",
    itens: [
      "Portas nos tamanhos P e M",
      "Tela de controle de toque",
      "Painel do síndico e histórico de eventos",
      "Suporte regional",
    ],
  },
  {
    nome: "Torre Standard",
    detalhe: "16 a 18 portas variadas (P, M e G)",
    resumo: "Atende prédios de 50 a 60 apartamentos. Público: edifícios médios, construções tradicionais.",
    destaque: true,
    venda: "R$ 19.000 a R$ 24.000",
    locacao: "R$ 650 a R$ 850",
    itens: [
      "Portas em três tamanhos: P, M e G",
      "Tela de controle de toque",
      "Painel do síndico com métricas de ocupação",
      "Suporte estendido",
    ],
  },
  {
    nome: "Torre Combo",
    detalhe: "1 torre controladora + 1 torre de expansão (total de 32 a 36 portas)",
    resumo: "Atende prédios de 100 a 120 apartamentos. Público: condomínios verticais maiores, novos lançamentos.",
    destaque: false,
    venda: "R$ 29.000 a R$ 36.000",
    locacao: "R$ 1.100 a R$ 1.400",
    itens: [
      "Duas torres em um só sistema",
      "Grande capacidade para lançamentos",
      "Painel do síndico e relatórios de ocupação",
      "Suporte estendido",
    ],
  },
];

export default function Landing() {
  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* Hero com vídeo de fundo */}
        <section className="relative isolate min-h-[92svh] overflow-clip">
          <video
            aria-hidden
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster="/videos/video-01-poster.svg"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          >
            <source src="/videos/video-01.mp4" type="video/mp4" />
          </video>
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-bg/70 via-bg/55 to-bg" />
          <div className="mx-auto flex w-full max-w-6xl items-center px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
              Encomenda chegou, o morador já sabe.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-mid">
              Guardamos a encomenda, avisamos o morador e a portaria volta ao normal.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/contato"
                className="rounded-md bg-accent px-6 py-3 text-base font-semibold text-bg hover:bg-accent-strong active:translate-y-px"
              >
                Quero no meu condomínio
              </Link>
              <a href="#como-funciona" className="text-sm font-medium text-ink-mid underline-offset-4 hover:underline">
                Ver como funciona
              </a>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-dim">
              <span>Sem obras estruturais</span>
              <span aria-hidden className="h-4 w-px bg-line" />
              <span>Instalação rápida</span>
              <span aria-hidden className="h-4 w-px bg-line" />
              <span>Suporte regional</span>
            </p>
          </div>
          </div>
        </section>

        {/* Como funciona */}
        <section id="como-funciona" className="border-y border-line bg-bg-elev">
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Três passos, sem app e sem obra
            </h2>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {passos.map((p) => (
                <div key={p.num} className="border-l-2 border-accent pl-6">
                  <p className="font-mono text-4xl font-bold text-accent">{p.num}</p>
                  <h3 className="mt-3 text-xl font-semibold">{p.titulo}</h3>
                  <p className="mt-2 text-ink-mid">{p.texto}</p>
                </div>
              ))}
            </div>
            <div className="mt-12">
              <Link
                href="/demo/entregador"
                className="text-sm font-semibold text-accent underline-offset-4 hover:underline"
              >
                Testar a demonstração do fluxo
              </Link>
            </div>
          </div>
        </section>

        {/* Diferenciais */}
        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Menos trabalho para a portaria, mais liberdade para o morador
          </h2>
          <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2">
            {diferenciais.map((d) => (
              <div key={d.titulo} className="min-w-0 overflow-wrap">
                <h3 className="text-lg font-semibold">{d.titulo}</h3>
                <p className="mt-2 text-ink-mid">{d.texto}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Planos */}
        <section id="planos" className="border-y border-line bg-bg-elev">
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Planos</h2>
            <p className="mt-3 max-w-xl text-ink-mid">
              Comparativo por torre, capacidade e preço. Escolha locação
              mensal ou venda à vista; a instalação física é cobrada à parte
              (entre R$ 3.000 e R$ 4.500).
            </p>
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {planos.map((pl) => (
                <div
                  key={pl.nome}
                  className={
                    pl.destaque
                      ? "flex flex-col rounded-lg border-2 border-accent bg-bg-panel p-6"
                      : "flex flex-col rounded-lg border border-line bg-bg-panel p-6"
                  }
                >
                  <h3 className="text-xl font-semibold">{pl.nome}</h3>
                  <p className="mt-1 text-sm text-ink-dim">{pl.detalhe}</p>
                  <p className="mt-2 min-h-12 text-sm text-ink-mid">{pl.resumo}</p>
                  <dl className="mt-4 space-y-1.5 font-mono">
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="font-sans text-xs text-ink-dim">Locação</dt>
                      <dd className="text-lg font-bold tabular-nums">
                        {pl.locacao}
                        <span className="text-sm font-normal text-ink-dim"> /mês</span>
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="font-sans text-xs text-ink-dim">Venda à vista</dt>
                      <dd className="text-lg font-bold tabular-nums">{pl.venda}</dd>
                    </div>
                  </dl>
                  <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-mid">
                    {pl.itens.map((i) => (
                      <li key={i} className="flex gap-2">
                        <span aria-hidden className="text-accent">+</span>
                        {i}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/contato"
                    className={
                      pl.destaque
                        ? "mt-8 rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-bg hover:bg-accent-strong active:translate-y-px"
                        : "mt-8 rounded-md border border-line px-4 py-2.5 text-center text-sm font-semibold hover:border-accent"
                    }
                  >
                    Solicitar proposta
                  </Link>
                </div>
              ))}
            </div>
            <p className="mt-8 text-sm text-ink-dim">
              Valores de venda incluem armário, tela touch, leitor de QR Code
              ou biometria e fechaduras eletrônicas instaladas. Na locação,
              manutenção e atualização de software ficam inclusas.
            </p>
          </div>
        </section>

        {/* CTA final */}
        <section id="contato" className="mx-auto w-full max-w-6xl px-4 py-24 text-center sm:px-6">
          <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Seu condomínio recebe encomenda todo dia. Comece a receber bem.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-ink-mid">
            Fale com a gente, dimensionamos o locker para o seu volume e
            agendamos a instalação.
          </p>
          <Link
            href="/contato"
            className="mt-8 inline-block rounded-md bg-accent px-8 py-3.5 text-base font-semibold text-bg hover:bg-accent-strong active:translate-y-px"
          >
            Falar com a RetiraBox
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
