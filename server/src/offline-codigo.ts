// Codigo de retirada OFFLINE de 4 digitos, deterministico e compartilhado.
//
// O ESP32 precisa gerar e validar o codigo sem rede. Backend e dispositivo
// usam a mesma funcao com os mesmos inputs. A validacao no sync recomputa o
// codigo e compara com o informado (ver POST /api/lockers/{lockerId}/sync).
//
// Funcao exata:
//   codigoRetiradaOffline(chaveLocker, dia, contador) -> string de 4 digitos
//
// Entradas:
//   chaveLocker: string. Chave secreta por locker. Usamos a apiKey do locker.
//                O ESP32 ja conhece essa chave; o backend tem a mesma.
//   dia:         string. Dia UTC no formato YYYY-MM-DD. Use diaUtc(quando).
//                Equivale ao "dia" do sistema no momento da emissao offline.
//   contador:    inteiro >= 0. Contador local de retiradas offline no locker,
//                monotonicamente crescente, persistido pelo ESP32. Nao reseta
//                por dia; o dia entra na mensagem para separar janelas.
//
// Algoritmo:
//   mensagem = `${dia}|${contador}` (string UTF-8, sem espacos extra)
//   digest   = HMAC-SHA256(chave = chaveLocker, mensagem = mensagem)
//   num      = digest.readUInt32BE(0) mod 10000   (big-endian, 4 primeiros bytes)
//   codigo   = num.toString().padStart(4, "0")    ("0000".."9999")
//
// Compatibilidade: qualquer biblioteca HMAC-SHA256 reproduz. Em C para ESP32,
// use mbedTLS mbedtls_md_hmac com SHA256; leia os 4 primeiros bytes do digest
// como uint32 big-endian; modulo 10000; imprima 4 digitos com zeros a esquerda.
//
// Casos de teste: ver server/test/offline-codigo.test.ts.
//   - mesma entrada sempre mesmo codigo (determinismo)
//   - contadores diferentes geram codigos independentes
//   - dias diferentes geram codigos independentes
//   - chaves diferentes geram codigos independentes
//   - saida sempre 4 digitos (com zero a esquerda quando num < 1000)
//   - validarCodigoRetiradaOffline aceita codigo correto e rejeita adulterado
//   - validacao no sync recomputa com apiKey do locker (POST .../sync)
//
// Sem travessao. Texto pt-BR.

import { createHmac, timingSafeEqual } from "node:crypto";

export const CODIGO_OFFLINE_DIGITOS = 4;
export const CODIGO_OFFLINE_MODULO = 10 ** CODIGO_OFFLINE_DIGITOS;

// Dia UTC YYYY-MM-DD usado na mensagem do HMAC.
export function diaUtc(quando: Date | string = new Date()): string {
  const d = typeof quando === "string" ? new Date(quando) : quando;
  if (Number.isNaN(d.getTime())) {
    throw new Error("data invalida para diaUtc");
  }
  return d.toISOString().slice(0, 10);
}

// Funcao exata compartilhada. Lanca em entrada invalida.
export function codigoRetiradaOffline(
  chaveLocker: string,
  dia: string,
  contador: number,
): string {
  if (!chaveLocker) {
    throw new Error("chaveLocker obrigatoria");
  }
  if (typeof dia !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) {
    throw new Error("dia deve ser YYYY-MM-DD");
  }
  if (!Number.isInteger(contador) || contador < 0) {
    throw new Error("contador deve ser inteiro >= 0");
  }
  const mensagem = `${dia}|${contador}`;
  const digest = createHmac("sha256", chaveLocker).update(mensagem, "utf8").digest();
  const num = digest.readUInt32BE(0) % CODIGO_OFFLINE_MODULO;
  return num.toString().padStart(CODIGO_OFFLINE_DIGITOS, "0");
}

// Validacao no sync: recomputa e compara em tempo constante.
export function validarCodigoRetiradaOffline(
  chaveLocker: string,
  dia: string,
  contador: number,
  codigo: string,
): boolean {
  if (typeof codigo !== "string" || codigo.length !== CODIGO_OFFLINE_DIGITOS || !/^\d{4}$/.test(codigo)) {
    return false;
  }
  let esperado: string;
  try {
    esperado = codigoRetiradaOffline(chaveLocker, dia, contador);
  } catch {
    return false;
  }
  const a = Buffer.from(esperado, "utf8");
  const b = Buffer.from(codigo, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
