# Kit de validação comercial: RetiraBox

Uso interno da sociedade. Objetivo: sair das entrevistas em Maringá e Londrina com dados de volume, dinheiro e processo, não com elogios. A landing (https://retirabox.vercel.app) é o material de apresentação; a demo navegável chama o sistema real na nuvem, com WhatsApp funcionando.

Fontes usadas: handoff.md da raiz, `research/mercado-lockers-condominios.md`, `openspec/changes/regras-negocio-demo/proposal.md` e os cards do Trello "Validação comercial: entrevistas e condomínio piloto" e "Decisões pendentes dos sócios".

## 1. Objetivos e hipóteses a testar

Hipóteses (responda sim/não com evidência em cada entrevista):

- H1: há dor real. O condomínio recebe volume suficiente para o locker pagar a si mesmo (Zap Locker e ZiBox publicam mensalidades por capacidade; o ponto de referência é quanto custa hoje o trabalho de portaria gasto com encomendas).
- H2: o síndico consegue aprovar. Locação mensal costuma caber em despesa ordinária; compra precisa de assembleia. Descobrir o ciclo real de aprovação.
- H3: WhatsApp é o canal aceito. Concorrentes já treinaram o mercado nisso; confirmar expectativa e medir resistência a app.
- H4: espaço, energia e internet existem no ponto de instalação (locker precisa dos três).
- H5: disposição a pagar. Perguntar faixa antes de citar preço; comparar depois com os preços públicos dos concorrentes.

Não vender na primeira conversa. Validar dor, processo e aprovação; preço entra como faixa.

## 2. Roteiro de entrevista (30 a 40 min, perguntas abertas)

### Hoje (10 min)
1. Como as encomendas chegam e quem recebe? Quantas por dia, em média e em pico?
2. O que acontece com pacote grande, frágil ou quando a portaria está cheia?
3. Quanto tempo um pacote fica esperando? Já houve extravio ou confusão?
4. Quem cuida disso hoje e quanto tempo de trabalho representa?

### Decisão (10 min)
5. Quem decide sobre uma compra dessas: síndico, administradora ou assembleia? Quanto tempo demorou a última compra similar?
6. O condomínio já pesquisou locker? O que travou?
7. Prefere mensalidade (locação) ou compra? Qual faixa mensal seria confortável?

### Demonstração (10 min, demo no celular)
8. Mostre o fluxo: entregador coleta, vê o endereço de destino, abre a porta, confirma; morador recebe WhatsApp e retira com o código de 4 dígitos; síndico vê o histórico. (roteiro detalhado na seção 3)
9. Isso resolve o que você descreveu? O que falta?

### Viabilidade (5 min)
10. Onde instalar? Tem tomada e wifi (ou 4G) nesse ponto?
11. Aceitaria um piloto de 30 a 60 dias sem custo? Quem assinaria?

## 3. Demo script no celular (sistema real no ar)

Preparação antes de sair: abrir https://retirabox.vercel.app no celular com wifi ou 4G; conferir que a demo carrega (o build aponta para a API da nuvem em http://34.10.122.31:4000); deixar o WhatsApp do seu número de teste à mão para mostrar a mensagem chegando (destino de teste 5543991858190, sessão pareada na VM GCP).

Roteiro:
1. Tela inicial: landing com os três modelos (Torre Start, Standard, Combo) e valores.
2. Entrar na demo: escolher o condomínio (Jardim Aurora e Ville Real) e mostrar o endereço de destino que o entregador vê.
3. Coleta: informar unidade e entregador; o sistema gera o código da entrega (ex.: RDJ-268) e o código de uso de 4 dígitos.
4. Depósito em dois passos: "Abrir porta" reserva a porta do tamanho escolhido; "Confirmar entrega" registra o depósito. Mostrar que a porta fica reservada entre os dois.
5. WhatsApp chega no morador (mensagem real da Evolution API). Esse é o momento de impacto: deixar a notificação visível.
6. Retirada: morador digita o código de 4 dígitos, vê qual porta vai abrir, retira; a porta volta ao pool.
7. Painel do síndico: histórico com entregador, morador, estado e porta de cada entrega.
8. Botão "Reiniciar demo" cria uma sessão limpa para a próxima apresentação.

Plano B sem internet: os mesmos cenários rodam local com `cd server && npm run dev` e `NEXT_PUBLIC_API_URL=http://localhost:4000`, ou o mock do device (`cd mock && npm start`).

## 4. Objeções prováveis e respostas

- "Já recebemos na portaria de graça." Portaria também custa: tempo de funcionário, espaço e risco de extravio. Peça o número de entregas por dia e calcule junto o custo por entrega. Lockers viraram expectativa de mercado (Zap Locker, ZiBox, Box Aí, Airlocker já operam assim).
- "E se faltar luz ou internet?" O projeto tem modo offline: o ESP32 gera código determinístico de 4 dígitos e sincroniza quando a conexão volta. Falhas injetáveis (rede, energia, porta travada) estão testadas no backend.
- "Moro em condomínio pequeno, não vale." Portas são de uso único compartilhadas, não uma por apartamento; o dimensionamento é por volume de encomendas, não por número de unidades. Mostre a torre menor (Start).
- "E pacote grande ou frágil?" Portas por tamanho; itens fora do locker ficam na regra atual do condomínio, o sistema não obriga tudo.
- "Segurança: e o código vazando?" Código de uso único, válvido por TTL configurável, porta abre só uma vez e volta ao pool. Histórico completo fica no painel do síndico.
- "Quem mantém o WhatsApp e o sistema?" Ponto honesto: a Evolution API roda self-hosted na VM gratuita da GCP; a manutenção é decisão dos sócios ainda pendente (card "Decisões pendentes dos sócios"). Resposta segura: "temos o sistema operando na nuvem; a operação está sendo definida pelos sócios".
- "Quanto custa?" Não citar preço antes de ouvir a faixa do entrevistado (pergunta 7). Concorrentes publicam mensalidade por capacidade; usar como teto de referência depois.

## 5. Checklist de saída (preencher em até 10 min após cada entrevista)

Para cada condomínio visitado, registrar:

- [ ] Nome, bairro/cidade, número de unidades, tipo (torre única, condomínio, administradora)
- [ ] Entregas por dia: média e pico; horário do pico
- [ ] Quem recebe hoje e quanto tempo isso consome
- [ ] Ocorrências no último ano (extravio, avaria, conflito)
- [ ] Faixa de mensalidade aceitável (a que o entrevistado disse, antes de citar preço)
- [ ] Quem decide e o ciclo de aprovação (assembleia? administradora?)
- [ ] Espaço, energia e internet no ponto de instalação (sim/não, detalhes)
- [ ] Aceita piloto de 30 a 60 dias sem custo? Quem assina?
- [ ] Nível de interesse (1 a 5) e próxima ação com data
- [ ] Objeção que mais pesou (uma frase)

Regra de saída da fase: pelo menos 5 entrevistas com dor medida (número de entregas por dia) e uma faixa de preço coletada; um piloto verbalmente aceito destrava a cotação do protótipo físico (card no Trello).
