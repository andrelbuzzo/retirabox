# Handoff: RetiraBox

Atualizado em 05/12/2026. Continuar a partir daqui em nova sessão.

## Regra permanente de orquestração (03/12/2026)

**Agentes e subagentes NUNCA usam o OpenCode CLI nem qualquer outra IA/CLI externa sem aprovação explícita do André, por tarefa.** O OpenCode trava e entra em loop de polling (causou 2 horas de espera idle na fase F3 deste projeto). Trabalho delegado usa somente as ferramentas nativas do Hermes (terminal, execute_code, delegate_task, etc.). Em nova sessão, esta regra vale mesmo sem ser relida: foi registrada no handoff e nos lembretes persistentes.

## Estado do produto (tudo no repo D:/Projetos/retirabox, branch master)

| Módulo | O que é | Estado |
|---|---|---|
| `app/` | Landing + demo navegável (Next.js 16). Landing pública, demo com regras v2, contato via Web3Forms | NO AR: https://retirabox.vercel.app (Vercel, projeto `retirabox`, root `app`) |
| `mock/` | Mock HTTP do locker ESP32: backend das rotas do contrato + simulador do device. Node puro, porta 4010 | ✅ 10/10 testes; `npm start` + `npm run demo` |
| `server/` | Backend real: Fastify + Prisma + SQLite. Rotas do contrato idênticas ao mock, JWT por perfil + API key por locker, códigos reais, código offline determinístico, notificação plugável (Evolution API/log) | ✅ 20/20 testes; `npm test`; ✅ container validado ponta a ponta (03/12/2026): build, schema no volume, seed e ciclo completo de entrega via HTTP |
| `openspec/` | Especificações: `mvp-demo` (demo), `regras-negocio-demo` (regras v2 + Web3Forms), `contrato-api-locker` (contrato da API, F1 a F3 concluídas) | Fonte de verdade das decisões |

## Como rodar

- Demo local: `cd app && npm install && npm run dev` (porta 3000)
- Deploy demo: `npx vercel --prod --yes --project retirabox` da raiz (o projeto Vercel já está com root=app, framework=nextjs)
- Mock: `cd mock && npm start` (servidor 4010) + `npm run demo` (outro terminal)
- Backend: `cd server && npm install && npx prisma generate && npm test` (20 testes); container: `docker compose up --build` na raiz (validado ponta a ponta em 03/12/2026, incluindo fix do entrypoint para `dist/src/server.js`)

## Contrato e testes

- Contrato da API publicado em https://retirabox.vercel.app/doc/api (fonte: `openspec/changes/contrato-api-locker/proposal.md`, sincronizada com `app/src/content/contrato-api-locker.md` para o build).
- `mock/` é a especificação comportamental: o backend real deve produzir as mesmas respostas. Os testes E2E do server reutilizam os cenários do mock.
- Mock = simulador do device + backend em um processo, com falhas injetáveis (rede/energia/porta travada) e sync offline.

## Decisões já tomadas (todas registradas nos .md das openspec changes)

- OpenSpec como fluxo (GSD descartado); tech lead via subagente delegado, que coordena subagentes por tarefa (backend/devops) e valida cada entrega antes de liberar a próxima.
- Material de validação comercial pronto: `research/kit-validacao-comercial.md` (hipóteses, roteiro de entrevista, demo script no celular, objeções, checklist de saída); referenciado no card "Validação comercial" do Trello.
- Web3Forms para o contato (250 envios/mês free, envio client-side: POST server-side é bloqueado no free). Key: `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` na Vercel (já configurada e testada, e-mail confirmado).
- Código de uso (retirada): 4 dígitos; offline também 4 dígitos, determinístico, gerado pelo ESP32 e validado no sync.
- Notificação: Evolution API (WhatsApp self-hosted, gratuita) plugável com fallback `log`. Credenciais pendentes para produção.
- Modelos/valores da landing são os das imagens do usuário (Torre Start/Standard/Combo), sem arredondamento.
- Porta de uso único compartilhada entre apartamentos; depósito em dois botões (abrir porta / confirmar entrega); entregador atende vários condomínios e vê o endereço de destino.
- Regra permanente: todo texto (UI, docs, commits) passa pelo humanizer: `bash C:/Users/andre/AppData/Local/hermes/skills/creative/humanizer/scripts/check-vices.sh <alvo>` + grep pelo caractere de travessao. Zero travessao em entregas.

## Armadilhas do ambiente (reincidentes)

- Vercel: NUNCA criar projeto com CLI a partir da raiz (preset "Other", deploy estático vazio). Se root/framework errarem: PATCH `https://api.vercel.com/v9/projects/<id>?teamId=<team>` com `{"rootDirectory":"app","framework":"nextjs"}`. Token do CLI em `C:/Users/andre/AppData/Roaming/com.vercel.cli/Data/auth.json`.
- `ssoProtection` do time dá 404 anônimo com deployment READY: desligar via PATCH `{"ssoProtection": null}` no projeto.
- Autor de commit SEMPRE `André Buzzo <1138225+andrelbuzzo@users.noreply.github.com>` (git -c); outro e-mail bloqueia o build da Vercel.
- OpenCode CLI proibido sem aprovação explícita (ver regra permanente acima): trava em loop.
- Subagente tech-lead: depois de terminar o trabalho, ele pode ficar preso em loop de polling do OpenCode daemon (esperas de 200-290s). Se o log mostrar blocos longos repetidos com a árvore remota já igual à local, pare o subagente (delegate_task stop) e assuma a validação final.
- Servidor `next start`/mock rodando serve build antigo: matar o PID da porta (netstat -ano | grep <porta>, taskkill /F /PID com barra simples) antes de revalidar.
- Trello API via curl subprocess (urllib toma 403 da CloudFront); token em `C:/Users/andre/AppData/Local/hermes/mcp-tokens/trello.json` (expira ~8h, tem refresh).

## Board Trello (reflete os docs)

https://trello.com/b/6b20s9gn/retirabox (id `6b0def59333542a52970fcc6`, workspace Rocketify)
- Colunas: 🎯 Backlog `6b0def6ac2ebb471aa7d0b00` · 🏃 Em desenvolvimento `6b0def6a8a2371441a6a5d37` · 🧪 Testes `6b0def6ad3d3ff0fef4aae63` · ✅ Pronto `6b0def6b23ac007544e1361a`
- Em Pronto: MVP demo, documentação, mock do ESP32, backend real, demo no backend real, WhatsApp em produção (Evolution API na nuvem), deploy GCP. Em Backlog: validação comercial, cotação do protótipo, domínio/marca/HTTPS, decisões pendentes dos sócios.

## Próximos passos (ordem sugerida)

1. ~~**Validar o container de ponta a ponta**~~ ✅ Feito (03/12/2026): `docker compose up --build` sobe, aplica o schema no volume `retirabox-data`, roda seed e respondeu o ciclo completo (login JWT, registrar locker, coleta, abrir porta, confirmar, retirada com código 1234, config do device). Fix aplicado no `docker-entrypoint.sh` (`dist/server.js` -> `dist/src/server.js`), commit ac3d910 já no master.
2. ~~**Migrar a demo para o backend real**~~ ✅ Feito (03/12/2026): demo (`app/`) chama as rotas do server via `app/src/lib/api.ts` (coleta, abrir porta, confirmar, retirada). Sessao demo persiste em sessionStorage (locker exclusivo por sessao, login JWT admin seed). "Reiniciar demo" limpa a sessao. CORS adicionado ao server (@fastify/cors, origens localhost:3000 + vercel.app, configuravel via CORS_ORIGIN). Banco migrado de SQLite para Postgres (então no container `irmana-db`, hoje Postgres 19 nativo na 5432); `dbg-pg` nao e do sistema. 20/20 testes no Postgres; fluxo E2E validado no navegador. Commit 4f69029.
3. ~~**Evolution API em produção (testes)**~~ ✅ Feito (03/12/2026): Evolution API self-hosted local (`evolution/docker-compose.yml`, API :8085, Manager :8081, apikey `retirabox-demo`, fix do nginx.conf bugado da imagem). Instancia Baileys `retirabox` pareada com o numero 554384330172; destino de teste 5543991858190. Backend resolve o WhatsApp do morador pela unidade (campo `telefone` em usuarios, seed ana@ A-101). Ciclo completo validado com mensagens recebidas no WhatsApp. Commits 16d1f14, b728d28, 769857f.
4. ~~**Deploy do backend**~~ ✅ Feito (03/12/2026): GCP projeto `retirabox-prod` (billing RocketifyConsole), VM `retirabox-vm` e2-micro always-free em **us-central1-a** (elegivel ao free tier conforme doc oficial; latencia menor que us-west1/us-east1 nas medicoes), IP 34.10.122.31, Docker + Compose com API (porta 4000) + Evolution API (8085, Manager 8081). Postgres no **Neon free** (projeto `retirabox`, aws-us-east-1; banco `neondb` para o app, `evolution` para a Evolution API). Firewall: allow-ssh e allow-retirabox (4000/8081/8085). Sessao WhatsApp re-pareada na nuvem (state open, numero 554384330172); destino de teste 5543991858190 recebendo mensagens. Sem nenhum backup/snapshot configurado (decisao: so quando houver clientes). Repo clonado publico em /opt/retirabox na VM; env de producao em /opt/retirabox/.env (chmod 600, fora do git). Cost: R$ 0. Commits de infra: bcf4590 (handoff), repo publico (gh api PATCH).
5. **Validação comercial** (sócio comercial): entrevistas em Maringá/Londrina com a landing como material; usar os cards de validação do Trello. Pode ser feita já com o sistema real no ar (demo + WhatsApp funcionando na nuvem).

## Rotas de pós-validação comercial (definidas em 03/12/2026, executar conforme o resultado)

O caminho muda conforme a resposta dos sócios:

**Se aprovarem (interesse real dos condomínios), em ordem:**

1. **Fase 1, fechamento da primeira venda (protótipo real):**
   - Cotação do protótipo físico (card no Trello): locker ESP32 + fechaduras solenoides + gabinete. Converte a demo em produto entregável.
   - Domínio + INPI (depende da decisão de marca dos sócios). Destrava e-mail profissional e endereço de produção.
   - HTTPS no backend: hoje a API responde em HTTP puro no IP 34.10.122.31. Antes de cliente real, colocar Caddy/nginx na VM com certificado (depende do domínio).
2. **Fase 2, ajustes de produto que a validação apontar:**
   - Cadastro self-service de condomínio/síndico (hoje o seed fixo serve à demo; clientes reais precisam de onboarding).
   - Painel do síndico lendo dados reais do backend (a tela do síndico ainda consulta estado local da demo).
   - Gestão de usuários/moradores com telefone (hoje o telefone de notificação só entra via seed).
3. **Fase 3, hardening mínimo para cliente de verdade:**
   - Autenticação com senhas reais (admin/ana usam senhas de seed de teste).
   - Rate limiting e rotação do JWT_SECRET de produção.
   - Só então, primeira política de backup (dump diário Neon + snapshot da VM), quando houver dado de cliente.

**Se os sócios travarem:** as perguntas abertas abaixo são bloqueadores de venda, não de técnica. Nota sobre a Evolution API: ela já roda self-hosted na VM gratuita da GCP (custo zero, sessão pareada na nuvem); falta só decisão formal dos sócios sobre quem mantém.

**Recomendação prática:** fazer a validação com o que existe hoje (landing + demo + sistema na nuvem com WhatsApp real). Se sair um condomínio interessado, o caminho crítico é: protótipo físico → domínio/HTTPS → onboarding do condomínio.

**Ponto em aberto sugerido para a próxima sessão técnica:** RESOLVIDO em 04/12/2026: a demo (`app/`) já aponta para o backend da nuvem. Como a API ainda responde em HTTP puro no IP (mixed content bloqueia o fetch do browser em HTTPS), foi criado um proxy na própria Vercel: rota `app/src/app/api-backend/[...caminho]/route.ts` (target configurável via `API_PROXY_TARGET`, default `http://34.10.122.31:4000`). Em produção `app/src/lib/api.ts` usa `/api-backend` (mesma origem); em dev segue direto na porta 4000. Fluxo completo validado no navegador (04/12/2026): coleta RDJ-108, código 4079, porta 4, confirmação, notificação, retirada e histórico do síndico, tudo contra o backend real. Quando o domínio entrar com Caddy/HTTPS na VM, trocar a demo para chamar a API direta e remover o proxy.

### Login com 4 perfis e painéis (05/12/2026)

- Demo movida para `/demo/*` (`/demo/entregador`, `/demo/morador`, `/demo/sindico`); as rotas antigas redirecionam. O botão Entrar da landing vai para `/login`.
- Login (e-mail/senha) redireciona por papel: admin → `/dashboard`, síndico → `/painel-sindico`, morador → `/minhas-entregas`, entregador → `/coletas`. Sessão em localStorage com checagem de expiração do JWT.
- Seed: sócios placeholder `socio1/2/3@retirabox.com.br` (senha `trocar123`, papel admin, TROCAR nomes/senhas quando definidos), `sindico@retirabox.local`/`sindico123` (c-1), `entregador@retirabox.local`/`entregador123`, `ana@retirabox.local`/`ana123` (morador A-101).
- Endpoints novos (JWT por papel): `GET /api/entregas` (síndico/admin), `GET /api/entregas/minhas` (entregador, filtra por `entregadorNome`), `GET /api/entregas/unidade` (morador), `GET /api/usuarios` (admin). Morador bloqueado (401) em rota de admin, validado.
- Painéis em Tailwind replicando o visual Color Admin (cards, tabelas); o template v6.0.0 (`D:/Projetos/color_admin_v6.0.0/admin/template/template_nextjs`) serviu de referência visual, sem adotar Bootstrap/jQuery.
- Backend na VM atualizado (commit 5228eaf). Atenção: `docker compose up --build` na e2-micro satura a VM durante o build (SSH/porta 4000 ficam inacessíveis alguns minutos; ssh com `nohup` desacoplado para o build não morrer). Se travar de vez, `gcloud compute instances reset` + reexecutar o build.
- Fluxo validado em produção: login dos 4 papéis, dashboard do admin com 7 usuários e entregas reais, coleta na demo refletindo nos painéis.

### Redesign dos painéis (05/12/2026, skill impeccable, modo Operate)

- Shell `PainelShell` (`app/src/components/painel-shell.tsx`): sidebar Color Admin (logo, perfil com inicial, navegação por papel, Sair no rodapé) + header com título/descrição e ações da página. Sem Bootstrap/jQuery: Tailwind replicando o visual.
- Ações reais em cada painel (nada de redirecionar para a demo): admin tem Atualizar; síndico tem Atualizar; morador retira com o código de 4 dígitos dentro do painel; entregador coleta, abre porta e confirma entrega dentro do painel (fluxo de 2 botões igual à demo).
- Mojibake corrigido: `decodificarJwt` agora decodifica UTF-8 de verdade (atob produzia latin1, "Sócio" virava "SÃ³cio"). Seed com acentos ("Carlos Síndico"); upsert atualiza nome.
- Auditoria impeccable: detector com 0 anti-padrões nas 5 páginas; contraste verificado AA (pior par 5.27:1); screenshots desktop auditados (sidebar, cards, tabelas, KPIs coerentes com as tabelas).
- ATENÇÃO infra: o IP externo da VM é EFÊMERO e mudou para 34.68.7.151 (os resets da VM trocam o IP; 34.10.122.31 está velho). Env `API_PROXY_TARGET` atualizada na Vercel para `http://34.68.7.151:4000`. O build Docker na e2-micro trava a VM (sem SSH/porta por 10+ min); receita que funcionou: `gcloud compute instances stop` + `set-machine-type e2-small` + `start`, build, e voltar para e2-micro (custo do upgrade, centavos). Com domínio (retirabox.com.br) o IP deixa de ser problema.

### Login com vídeo de fundo + tema claro/escuro (05/12/2026)

- Login refeito no estilo Color Admin "auth classic" light, com o vídeo do hero como cover de fundo: `videos/video-01-web.mp4` (comprimido de 22 MB para 1,1 MB com ffmpeg, h264 1280px, faststart) + overlay `rgba(0,0,0,.45)` + card branco. O `<video>` é `autoPlay muted loop playsInline`.
- Toggle de tema claro/escuro no header dos painéis (ícone lua/sol, ao lado do botão de atualizar). Persiste em `localStorage` (`retirabox-tema`). Tema escuro = paleta dark do próprio Color Admin v6 (`#20252a`/`#24292e`). Propagação por hook `useTemaPainel` (localStorage + evento `retirabox-tema`; o contexto React não repassava o valor para os children, então o hook lê direto e escuta o evento).
- Botão "Atualizar" virou botão de ícone (setas com rotação enquanto carrega), movido para o shell (props `aoAtualizar`/`atualizando`), disponível nos 4 painéis.
- Aprendizado TSX: ao trocar `className="..."` por template literal, cuidar dos backticks não fechados (tsc reporta "'}' expected" em linha distante do erro real). `tsc --noEmit` antes do build pega isso rápido.
- Delegação usada nesta rodada: subagente frontend (redesign), subagente QA perfil qa (build, 20/20 testes, smoke dos 4 perfis com coleta e retirada reais, detector impeccable por rota com sanity check em /termos). Perfil `tech-lead` do Hermes ficou corrompido (rename incompleto): o dispatch de subagentes falhava com "Profile 'tech-lead' does not exist"; resolvido renomeando de volta e copiando `.env` + `config.yaml` do perfil `geral`.

### Próximos passos do produto (decisão do André em 05/12/2026, pulados por enquanto)

- Revisão dos botões e ações permitidas por perfil (o que cada papel pode fazer em cada tela).
- Melhorias de usuário: painel de edição de usuário, alteração de senha etc.
- Pendente também: nomes/senhas reais dos 3 sócios (seed usa placeholders `socio1/2/3@retirabox.com.br` / `trocar123`).

## Perguntas abertas (decisões dos sócios, ver card "Decisões pendentes" no Trello)

- Locação vs venda; período de sistema incluído na compra (6 ou 12 meses).
- Instância da Evolution API: quem mantém e onde roda.
- Marca RetiraBox: só produto ou também empresa futura; domínios (disponíveis em 29/11/2026) e registro no INPI.

### Banco: Postgres nativo, sem container (03/12/2026)

O container `irmana-db` foi **descontinuado**. O projeto passou a usar o
**PostgreSQL 19 nativo do Windows** (porta 5432, database `retirabox`,
role/senha `retirabox`). Dados migrados por dump/restore (8 tabelas, contagens
conferidas: condominios=2, contadores=1, usuarios=1).

Ajustado: `docker-compose.yml` (DATABASE_URL default → 5432), `server/.env`,
`server/.env.example` e o comentário em `server/src/db.ts`. Como o server roda em
container, ele alcança o banco do host por `host.docker.internal:5432`.

**Atenção ao recriar**: `docker compose up -d` reaproveita a env antiga do
container existente. Depois de mudar `DATABASE_URL`, use
`docker compose up -d --force-recreate server`, sem isso o container continua
apontando para a porta velha e o sintoma é confuso (banco "sincronizado" contra
o banco errado).

Validado: `npm test` 20/20 contra o banco local, e a API responde (401 de apiKey,
que é autorização funcionando, ou seja, leu o banco).
