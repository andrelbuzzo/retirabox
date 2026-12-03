// Regras de entrega e retirada (online e offline, no sync).
import { prisma } from "./db";
import type { Locker, Porta } from "@prisma/client";

export const TTL_RETIRADA_MS = 72 * 60 * 60 * 1000; // 72h, conforme contrato

export interface ResultadoRetirada {
  code: number;
  corpo: Record<string, unknown>;
}

export async function retirarPorCodigo(
  locker: Locker & { portas: Porta[] },
  codigoUso: unknown,
  quando?: string,
): Promise<ResultadoRetirada> {
  // Retorna { code, corpo }. Regra de retirada online e no sync.
  const agora = quando ? new Date(quando) : new Date();
  const codigo = String(codigoUso ?? "").trim();

  // codigoUso unico entre entregas aguardando retirada no locker.
  const enc = await prisma.entrega.findFirst({
    where: {
      lockerId: locker.id,
      codigoUso: codigo,
      depositadaEm: { not: null },
      retiradaEm: null,
    },
  });

  if (!enc) {
    return {
      code: 404,
      corpo: {
        erro: "Código inválido",
        detalhe: `Código ${String(codigoUso)} não corresponde a nenhuma entrega aguardando retirada`,
      },
    };
  }

  if (enc.expiraEm && enc.expiraEm < agora) {
    return {
      code: 410,
      corpo: {
        erro: "Código expirado",
        detalhe: `Entrega ${enc.codigoEntrega} passou do TTL de 72h`,
      },
    };
  }

  const porta = locker.portas.find((p) => p.id === enc.portaId);

  await prisma.$transaction(async (tx) => {
    await tx.entrega.update({ where: { id: enc.id }, data: { retiradaEm: agora } });
    if (porta) {
      await tx.porta.update({
        where: { lockerId_id: { lockerId: locker.id, id: porta.id } },
        data: { estado: "livre", entregaId: null },
      });
    }
  });

  return {
    code: 200,
    corpo: {
      ok: true,
      entregaId: enc.id,
      codigoEntrega: enc.codigoEntrega,
      portaId: enc.portaId,
      portaAberta: enc.portaId,
      moradorUnidade: enc.unidade,
      retiradaEm: agora.toISOString(),
    },
  };
}
