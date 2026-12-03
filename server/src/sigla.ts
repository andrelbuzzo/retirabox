// Regra de sigla do codigoEntrega, igual ao mock:
// primeiras letras de palavras com mais de 3 caracteres, ate 3, uppercase.
// Fallback "RB" quando nao sobra nenhuma palavra valida.
export const TAMANHOS = ["P", "M", "G"] as const;
export type Tamanho = (typeof TAMANHOS)[number];

export function siglaCondominio(nome: string): string {
  const sigla = nome
    .split(" ")
    .filter((w) => w.length > 3)
    .map((w) => w[0].toUpperCase())
    .join("")
    .slice(0, 3);
  return sigla || "RB";
}

export function ordemTamanho(tamanho: string): number {
  return (TAMANHOS as readonly string[]).indexOf(tamanho);
}
