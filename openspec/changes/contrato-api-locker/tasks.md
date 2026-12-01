# Tasks

## F1. Validação do contrato
- [ ] F1.1 Validar as rotas com os sócios (regra de negócio de coleta/depósito/retirada bate com a operação real?)
- [x] F1.2 Código de retirada offline: 4 dígitos, mesmo formato do online, gerado pelo ESP32 com algoritmo determinístico compartilhado (a escolha do algoritmo específico fica para o backend)

## F2. Mock do ESP32 (repo próprio)
- [ ] F2.1 Simulador de locker: 8 portas, estados, falhas injetáveis (rede/energia)
- [ ] F2.2 Consome as rotas do contrato; sync offline testável

## F3. Backend real
- [ ] F3.1 Banco: condomínios, lockers, portas, entregas, eventos, usuários
- [ ] F3.2 Implementar rotas do contrato + auth de usuários
- [ ] F3.3 Notificação no confirmar (provedor a decidir: WhatsApp vs SMS)
