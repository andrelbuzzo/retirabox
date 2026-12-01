# Regras de negócio da demo v2 + formulários

## Why

A primeira demo mostrava o caminho feliz abstrato (depósito → código → retirada). A avaliação real trouxe as regras do operador: o entregador atende vários condomínios e precisa saber onde levar cada pacote antes de chegar; o depósito é um ato físico em dois passos (abrir a porta, colocar o pacote, confirmar); a porta é um recurso compartilhado de uso único, não um armário por apartamento. O formulário de contato precisava receber leads de verdade.

## Decisions (fonte: usuário, 01/12/2026)

1. **Entregador coleta antes de depositar.** No momento da coleta o sistema gera o código de uso único (4 dígitos) e o código da entrega (sigla do condomínio + número, ex.: RDJ-268) que identifica a qual condomínio/endereço ela pertence.
2. **Entregador vê o endereço de destino.** A demo tem dois condomínios com endereço (Jardim Aurora e Ville Real, ambos em Maringá). O entregador troca de condomínio num select e vê o endereço do destino.
3. **Depósito em dois botões:** "Abrir porta" (reserva a porta livre do tamanho escolhido e registra a abertura) e depois "Confirmar entrega" (registra o depósito, dispara a notificação). Um sem o outro não conclui; a porta fica reservada entre os dois.
4. **Porta de uso único compartilhada.** Não existe 1 porta por apartamento. Ao retirar, a porta volta ao pool e pode atender outro apartamento. O morador vê na lista qual porta vai abrir antes de digitar o código.
5. **Síndico vê quem é quem.** Cada entrega registrada lista entregador e morador atrelados, além do estado (coletada, depositada, retirada) e da porta.
6. **Formulário: Web3Forms.** Critério do usuário era "SplitForms como padrão free, trocar por Web3Forms se claramente melhor". Pela comparação do próprio SplitForms (out/2026): Web3Forms dá 250 envios/mês grátis contra 50 do Formspree e 500 do SplitForms, sem cartão, com honeypot e hCaptcha no free. SplitForms é competitivo (500/mês) mas a diferença decisiva para este uso é o volume do free e o fato de o Web3Forms ser o serviço mais difundido em Next.js estáticos. Decisão: Web3Forms, com honeypot próprio. Não é "claramente pior" que SplitForms em nada relevante para o volume esperado de leads.
7. **Chave de acesso:** `WEB3FORMS_ACCESS_KEY` via env da Vercel. A key no HTML é pública por design (roteia e-mail, não autentica conta). Sem a env configurada, o envio falha silenciosamente no servidor e redireciona para /contato/obrigado (não vaza status para bots).

## Pendências registradas

- Configurar `WEB3FORMS_ACCESS_KEY` na Vercel com a chave real da conta web3forms.com (o site está no ar com placeholder).
- Moradores de demonstração existem só no Jardim Aurora; Ville Real aceita coleta mas recusa unidades não cadastradas (comportamento real esperado: cadastro por condomínio).
- Encomenda coletada sem porta reservada não expira; o backend real precisa definir TTL de coleta.
- O painel do síndico lista entregas de todos os condomínios que o entregador coletou na sessão (a filtragem por condomínio do síndico é decisão de backend/multi-tenancy).

## Correção pós-teste (01/12/2026)

O teste do formulário revelou que o Web3Forms free rejeita POST server-side ("This method is not allowed. Use our API in client side"): o Server Action engolia o erro e redirecionava para /obrigado como se tivesse enviado. O envio passou a ser client-side (fetch do navegador), caminho suportado no free, com mensagem de erro visível e botão desabilitado durante o envio. Env validada na Vercel: NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY. Entregabilidade confirmada por POST simulando o browser (success: true); usuário deve confirmar a chegada no e-mail configurado.
