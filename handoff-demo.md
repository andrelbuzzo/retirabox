# Handoff — RetiraBox (demo publicada)

Atualizado em 30/11/2026. Estado: demonstração navegável no ar, consolidada com os sócios pendente.

## O que existe hoje

- **Demo no ar:** https://retirabox.vercel.app (Vercel, projeto `retirabox`, produção vinda de `app/`).
- **Repositório:** https://github.com/andrelbuzzo/retirabox (privado, branch `master`).
- **App:** Next.js 16 + TypeScript + Tailwind em `app/`. Sem backend, sem login, sem env vars.
- **Estado da demo:** `sessionStorage` no navegador. Sobrevive à troca de aba; morre ao fechar ou clicar em "Reiniciar demo".
- **Especificação:** `openspec/changes/mvp-demo/` (proposal.md + tasks.md, todos concluídos).

## Telas e fluxo demonstrado

| Rota | Perfil | O que mostra |
|---|---|---|
| `/` | todos | Visão geral e entrada dos três perfis |
| `/entregador` | entregador | Unidade + tamanho do pacote; sistema escolhe porta livre, gera código de 4 dígitos, registra notificação simulada |
| `/morador` | morador | Código abre a porta; código errado dá mensagem clara |
| `/sindico` | síndico | Ocupação porta a porta, pendentes, retiradas e histórico de eventos |

Exceções tratadas: locker cheio (recusa o depósito), código inválido e código expirado.
Dados de demonstração: Residencial demo Jardim Aurora, blocos A e B, 8 portas, 4 moradores.

## Como rodar e como deployar

- Local: `cd app && npm install && npm run dev` (http://localhost:3000).
- Deploy: `npx vercel --prod --yes --project retirabox` da raiz do repo, ou push em `master` se a integração Git estiver ligada (hoje o deploy é por CLI; integração Git não conectada).
- Verificação pós-deploy: `curl -s -o /dev/null -w '%{http_code}' https://retirabox.vercel.app/sindico` deve dar 200.

## Armadilhas registradas nesta rodada

- **Criar projeto Vercel a partir da raiz** deixa Root Directory `.` e preset "Other": o build sai como estático vazio e o domínio dá 404 sem erro de build. O projeto precisa estar com Root Directory `app` e framework `nextjs`.
- **Deployment Protection (SSO)** do time dá 404 anônimo no domínio. Está desligado neste projeto; se voltar a dar 404 com o deployment `READY`, checar `ssoProtection` na API do projeto.
- **Autor do commit** tem de ser `André Buzzo <1138225+andrelbuzzo@users.noreply.github.com>`; e-mail que não resolve para conta GitHub bloqueia o build da Vercel.
- `vercel rm <projeto> --hard --confirm-name <nome>` para remover projeto; sem `--hard` ele não apaga.

## Decisões já tomadas (produto)

- OpenSpec como fluxo de especificação (GSD descartado: MVP curto, não precisa de máquina de marcos).
- Demo sem backend por decisão: o objetivo é mostrar o fluxo aos sócios, não validar arquitetura.
- Modelos comerciais em avaliação: locação vs venda + mensalidade (ver README.md da raiz).
- Região inicial: Maringá e Londrina.

## Regras de negócio da demo (v2, 01/12/2026)

Especificação completa em `openspec/changes/regras-negocio-demo/proposal.md`. Resumo:

- Coleta gera código de uso único + código da entrega (sigla do condomínio); entregador vê endereço de destino (2 condomínios demo).
- Depósito em dois passos: "Abrir porta" e "Confirmar entrega".
- Porta de uso único compartilhada entre apartamentos; volta ao pool na retirada.
- Painel do síndico mostra entregador e morador de cada entrega.
- Formulário de contato: Web3Forms (250 envios/mês free, honeypot). **Pendente:** configurar `WEB3FORMS_ACCESS_KEY` na Vercel com a chave real.

## Próximos passos (ordem sugerida)

1. **Mock do ESP32 em repo GitHub** (decisão do usuário): firmware simulando um locker real para testar integração antes de hardware físico. É a ponte entre a demo e o sistema real.
2. **Backend real:** requisitos primeiro (autenticação, banco, API do locker), depois arquitetura. A spec em `openspec/changes/mvp-demo/` é o ponto de partida.
3. **Persistência real da demo:** substituir `sessionStorage` por banco quando o backend existir.
4. **Notificação real:** WhatsApp Business API ou alternativa (SMS/e-mail), conforme decisão de canais.
5. **Validação comercial:** entrevistas com síndicos/administradoras em Maringá e Londrina (handoff original da raiz lista o roteiro).

## Perguntas abertas (do handoff original, ainda válidas)

- Quantas portas e quais tamanhos no módulo piloto?
- Locação ou venda? Período de sistema incluído na compra (6 ou 12 meses)?
- Tela/teclado/QR no locker? Dependência de WhatsApp?
- Marca RetiraBox: só produto ou também empresa futura?


## Board no Trello

- Board: https://trello.com/b/6b20s9gn/retirabox (id `6b0def59333542a52970fcc6`, workspace Rocketify)
- Colunas: 🎯 Backlog `6b0def6ac2ebb471aa7d0b00` · 🏃🏻‍♂️‍➡️ Em desenvolvimento `6b0def6a8a2371441a6a5d37` · 🧪🐞 Testes `6b0def6ad3d3ff0fef4aae63` · ✅ Pronto `6b0def6b23ac007544e1361a`
- Conteúdo: 2 cards em Pronto (MVP publicado, documentação consolidada) e 7 em Backlog (mock ESP32, backend real, persistência, notificação, validação comercial, cotação do protótipo, decisões pendentes). O board é o reflexo operacional deste arquivo e do README.
