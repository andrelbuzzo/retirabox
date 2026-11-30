# Fases

## F1. Base do app

- [ ] F1.1 App Next.js criado e build passando (`npm run build` limpo)
- [ ] F1.2 Layout e navegação entre perfis (entregador, morador, síndico), textos em pt-BR

## F2. Fluxo de encomendas (demo)

- [ ] F2.1 Cadastro: condomínio, blocos, unidades e moradores autorizados
- [ ] F2.2 Depósito: entregador informa unidade, sistema sugere porta livre, gera código de retirada e registra evento
- [ ] F2.3 Retirada: morador informa código, porta abre (simulada), evento registrado
- [ ] F2.4 Exceções: locker cheio (sem porta livre) e código inválido/expirado com mensagens claras

## F3. Painel e eventos

- [ ] F3.1 Painel do síndico: encomendas pendentes, retiradas do dia, ocupação por porta, histórico de eventos
- [ ] F3.2 Notificação simulada ao morador visível na interface

## F4. Entrega

- [ ] F4.1 Sweep de humanizer em todos os textos da UI e arquivos internos (zero em dash, zero AI-isms)
- [ ] F4.2 Build de produção limpo e verificado
- [ ] F4.3 README com instruções de deploy na Vercel
