// Fila de comandos por locker (contrato item 3).
import { prisma } from "./db";

export async function registrarComando(
  lockerId: string,
  tipo: string,
  payload: Record<string, unknown> | null,
): Promise<string> {
  // id `cmd-N`, sequencial.
  const seq = await proximoValor("seqComando");
  const id = `cmd-${seq}`;
  await prisma.comando.create({
    data: {
      id,
      lockerId,
      tipo,
      payload: JSON.stringify(payload ?? {}),
      pendente: true,
    },
  });
  return id;
}

export async function proximoValor(nome: string): Promise<number> {
  // Incremento atomico simples em SQLite (processo unico).
  const atual = await prisma.contador.findUnique({ where: { nome } });
  const novo = (atual?.valor ?? 0) + 1;
  await prisma.contador.upsert({
    where: { nome },
    update: { valor: novo },
    create: { nome, valor: novo },
  });
  return novo;
}
