# Tasks

## F1. Validação do contrato
- [x] F1.1 Validar as rotas com os sócios (aprovado pelo usuário em 02/12/2026)
- [x] F1.2 Código de retirada offline: 4 dígitos, mesmo formato do online, gerado pelo ESP32 com algoritmo determinístico compartilhado (a escolha do algoritmo específico fica para o backend)

## F2. Mock do ESP32 (repo próprio)
- [x] F2.1 Simulador de locker: 8 portas, estados, falhas injetáveis (mock/ em Node puro, commit 8d1b0ad)
- [x] F2.2 Consome as rotas do contrato; sync offline testável (10/10 testes, cenário demo de ponta a ponta)

## F3. Backend real
- [x] F3.1 Banco: condomínios, lockers, portas, entregas, eventos, usuários (Prisma + SQLite em server/, 780809c)
- [x] F3.2 Implementar rotas do contrato + auth de usuários (Fastify, JWT + API key por locker, código offline determinístico, 20/20 testes reutilizando os cenários do mock, b1b72d2/6879bcc)
- [x] F3.3 Notificação no confirmar: provedor Evolution API (WhatsApp self-hosted) implementado plugável com fallback 'log' para testes (a097682, README-notificacao.md)
- [x] F3.4 Containerização e documentação: Dockerfile multi-stage, docker-compose (SQLite em volume), .env.example, README de arquitetura (433b9ed, c81eb43, 9e2d8b9)
