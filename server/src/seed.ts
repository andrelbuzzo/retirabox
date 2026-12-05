// Seed idempotente: condominios da demo + admin.
import { prisma } from "./db";
import { hashSenha } from "./auth";

export async function seed(): Promise<void> {
  await prisma.condominio.upsert({
    where: { id: "c-1" },
    update: {},
    create: {
      id: "c-1",
      nome: "Residencial demo Jardim Aurora",
      endereco: "Av. Tiradentes, 1250, Zona 7, Maringá/PR",
      unidades: JSON.stringify(["A-101", "A-202", "B-101", "B-303"]),
    },
  });
  await prisma.condominio.upsert({
    where: { id: "c-2" },
    update: {},
    create: {
      id: "c-2",
      nome: "Condomínio demo Ville Real",
      endereco: "Rua Néo Alves Martins, 3400, Zona 4, Maringá/PR",
      unidades: JSON.stringify(["A-101"]),
    },
  });

  await prisma.usuario.upsert({
    where: { email: "admin@retirabox.local" },
    update: {},
    create: {
      id: "u-admin",
      nome: "Admin",
      email: "admin@retirabox.local",
      senhaHash: hashSenha("admin"),
      papel: "admin",
      condominioId: "c-1",
    },
  });

  // Moradores de teste com WhatsApp (notificacao Evolution API).
  // A-101 aponta para o numero de teste real; demais unidades ficam sem telefone
  // (notificacao cai no provider com destino=unidade e o log registra a falha).
  await prisma.usuario.upsert({
    where: { email: "ana@retirabox.local" },
    update: { telefone: "5543991858190" },
    create: {
      id: "u-ana",
      nome: "Ana Souza",
      email: "ana@retirabox.local",
      senhaHash: hashSenha("ana123"),
      papel: "morador",
      condominioId: "c-1",
      unidade: "A-101",
      telefone: "5543991858190",
    },
  });

  // Síndico e entregador de teste (painéis por perfil).
  await prisma.usuario.upsert({
    where: { email: "sindico@retirabox.local" },
    update: { nome: "Carlos Síndico" },
    create: {
      id: "u-sindico",
      nome: "Carlos Síndico",
      email: "sindico@retirabox.local",
      senhaHash: hashSenha("sindico123"),
      papel: "sindico",
      condominioId: "c-1",
    },
  });
  await prisma.usuario.upsert({
    where: { email: "entregador@retirabox.local" },
    update: { nome: "João Entregas" },
    create: {
      id: "u-entregador",
      nome: "João Entregas",
      email: "entregador@retirabox.local",
      senhaHash: hashSenha("entregador123"),
      papel: "entregador",
    },
  });

  // Sócios (perfil admin). Placeholders até a definição dos nomes reais;
  // e-mails no domínio oficial retirabox.com.br.
  const socios = [
    { id: "u-socio-1", nome: "Sócio 1", email: "socio1@retirabox.com.br" },
    { id: "u-socio-2", nome: "Sócio 2", email: "socio2@retirabox.com.br" },
    { id: "u-socio-3", nome: "Sócio 3", email: "socio3@retirabox.com.br" },
  ];
  for (const s of socios) {
    await prisma.usuario.upsert({
      where: { email: s.email },
      update: { nome: s.nome },
      create: { ...s, senhaHash: hashSenha("trocar123"), papel: "admin" },
    });
  }

  // seqEntrega comeca em 100, como no mock.
  await prisma.contador.upsert({
    where: { nome: "seqEntrega" },
    update: {},
    create: { nome: "seqEntrega", valor: 100 },
  });
}

// Limpa tudo e re-seeda (usado entre testes).
export async function resetDb(): Promise<void> {
  await prisma.$transaction([
    prisma.evento.deleteMany(),
    prisma.comando.deleteMany(),
    prisma.entrega.deleteMany(),
    prisma.porta.deleteMany(),
    prisma.locker.deleteMany(),
    prisma.usuario.deleteMany(),
    prisma.condominio.deleteMany(),
    prisma.contador.deleteMany(),
  ]);
  await seed();
}
