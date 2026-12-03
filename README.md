# RetiraBox

RetiraBox é o nome escolhido para o produto de armários inteligentes de encomendas para condomínios residenciais. Este repositório está na fase de planejamento de produto; decisões técnicas e comerciais abaixo são hipóteses ou direcionamentos iniciais, não especificações finais.

## Arquitetura atual

O repositório tem três partes que funcionam de forma independente:

- **`app/`**: landing e demo navegável em Next.js. A demo guarda os dados no `sessionStorage` do navegador; não tem backend, login nem persistência real. Ver [app/README.md](app/README.md).
- **`mock/`**: mock HTTP de referência do contrato, em Node puro, sem dependências externas. Inclui backend mock (`servidor.js`) e simulador do locker ESP32 (`device.js`), com cenário demo e testes E2E. Porta 4010. Ver [mock/README.md](mock/README.md).
- **`server/`**: backend real em Node + TypeScript + Fastify + Prisma. SQLite em `server/dev.db` (dev) ou `/data/retirabox.db` no container. Mesmos caminhos, payloads e códigos de erro do contrato em `openspec/changes/contrato-api-locker`; auth por API key por locker (`x-api-key`) para device e JWT (HS256) para gestão; notificação ao morador plugável (`log` ou Evolution API). Porta 4000. Ver [server/README-notificacao.md](server/README-notificacao.md) e [server/.env.example](server/.env.example).

Contrato de API: `openspec/changes/contrato-api-locker`.

Decisão de banco no backend real: SQLite (Prisma provider `sqlite`). Em dev, arquivo `server/dev.db`. No Docker, arquivo em volume nomeado (`retirabox-data:/data`), com `prisma db push` rodando no entrypoint do container. Postgres fica como evolução futura; seria preciso trocar o provider no `schema.prisma` e usar um serviço `db` no compose.

## Como rodar

Requisitos: Node.js 26 e npm. Docker Desktop para os comandos Docker.

### app/ (landing + demo, porta 3000)

```bash
cd app
npm install
npm run dev                  # desenvolvimento
npm run build && npm start   # produção local
npm run lint
```

`app/` não tem script de testes.

### mock/ (mock HTTP de referência, porta 4010)

```bash
cd mock
npm install      # sem dependências externas
npm test         # testes E2E (node --test); sobem o próprio servidor
npm start        # backend mock em http://localhost:4010
npm run demo     # cenário demo (com npm start rodando em outro terminal)
```

### server/ (backend real, porta 4000)

```bash
cd server
npm install
cp .env.example .env   # ajustar; ver server/.env.example
npx prisma db push     # cria/atualiza o schema SQLite (server/dev.db)
npm test               # build + prisma db push + node --test
npm run build          # prisma generate + tsc -> dist/
npm start              # node dist/src/server.js em http://localhost:4000
```

Variáveis de ambiente: `DATABASE_URL`, `JWT_SECRET`, `PORT`, `NOTIFICACAO_PROVIDER=log|evolution`, `EVOLUTION_API_URL`, `EVOLUTION_INSTANCE`, `EVOLUTION_API_TOKEN`. Detalhes em [server/.env.example](server/.env.example) e [server/README-notificacao.md](server/README-notificacao.md).

### Docker

```bash
docker compose up --build   # server na porta 4000; SQLite no volume retirabox-data
docker compose down         # mantém o volume; `docker compose down -v` apaga o banco
docker build server/        # build só do backend (server/Dockerfile, Node 26 slim, multi-stage)
```

No container, `prisma db push` roda no entrypoint antes do servidor subir. `PORT` dentro do container é 4000; `SERVER_PORT` muda a porta exposta no host. Segredos como `JWT_SECRET` são passados por variável de ambiente, nunca embutidos na imagem.

## Visão do produto

Oferecer aos condomínios uma forma confiável de receber, registrar e disponibilizar encomendas para retirada pelos moradores, reduzindo o trabalho manual da portaria e dando rastreabilidade à operação.

O produto reúne três partes: armário e eletrônica embarcada, sistema digital e operação local (instalação, manutenção e suporte). A experiência precisa funcionar para entregadores, moradores, portaria, síndico e administradora.

## Cliente inicial e região

- **Segmento inicial:** condomínios residenciais.
- **Primeira região:** Maringá e Londrina, Paraná.
- **Expansão pretendida:** Arapongas e Apucarana; depois outras cidades maiores do Paraná, Santa Catarina, Rio Grande do Sul e São Paulo.
- **Estratégia:** validar fabricação, implantação e suporte em uma área curta antes de ampliar a cobertura.

## Modelo de negócio em avaliação

O acesso ao sistema será pago em qualquer modalidade.

1. **Locação:** cobrança recorrente pelo locker e pelo sistema. Definir se manutenção e suporte ficam incluídos na mensalidade e estabelecer níveis de atendimento.
2. **Venda:** o condomínio compra o hardware e paga uma mensalidade para continuar usando o sistema. Está em avaliação incluir 6 ou 12 meses de acesso inicial.

Separar contratualmente acesso/licença do sistema, suporte, manutenção e garantia do hardware. O período gratuito de acesso na venda e os limites de suporte ainda precisam ser decididos. Comparar margem, capital necessário, ciclo de venda e custo de manutenção nos dois modelos.

## Equipe fundadora e responsabilidades iniciais

- **Comercial e vendas:** validação com síndicos e administradoras, prospecção, proposta, aprovação em assembleia, parceiros e acompanhamento comercial dos pilotos.
- **Hardware e embarcados:** desenho do armário e eletrônica, firmware, fechaduras/sensores, testes, documentação para fabricação e manutenção. ESP32 é a placa considerada inicialmente, ainda não uma decisão final.
- **Sistema e software (fundador solicitante):** plataforma que dá apoio ao produto, incluindo gestão, registros, notificações, operação remota e integrações.

Os três também precisarão compartilhar decisões de custo, implantação, qualidade, segurança e atendimento.

## Fabricação

Há acesso, por meio do sócio comercial, a uma empresa que corta e dobra chapas metálicas. A intenção é fabricar os armários, comparando os custos e a qualidade desse caminho com fornecedores alternativos.

O custo de fabricação deve incluir material, acabamento, ferragens, fechaduras, montagem, transporte, retrabalho, instalação, manutenção e reposição. O projeto físico deve permitir trocar componentes e executar abertura de contingência com segurança.

## Diferenciação a validar

Recursos como WhatsApp, retirada 24/7, notificações, câmeras e registro de movimentações já são divulgados por concorrentes. Evitar tratar esses itens isoladamente como diferencial sustentável. Áreas promissoras para teste:

- operação local em falhas de internet, sincronização posterior e contingência clara para falta de energia;
- fluxo de exceções: locker cheio, pacote grande ou frágil, porta aberta, avaria, encomenda esquecida e retirada assistida;
- instalação e cadastro simples, com suporte regional próximo;
- integração com administradoras e sistemas de portaria remota;
- métricas de ocupação, tempo até retirada, falhas e entregas que ficaram fora do locker;
- experiência acessível para moradores sem smartphone ou com pouca familiaridade digital.

## MVP e piloto

Validar primeiro a operação completa com um módulo piloto antes de fabricar uma frota. Escopo inicial sugerido:

- cadastro do condomínio, blocos, unidades e contatos autorizados;
- fluxo de depósito pelo entregador e retirada pelo morador;
- controle eletrônico das portas com registro de eventos;
- notificação ao morador;
- painel simples para síndico/administradora;
- tratamento de exceções e operação durante falhas de conectividade;
- procedimento de instalação, treinamento, suporte e manutenção.

Antes de congelar o desenho do locker, levantar com condomínios-piloto o número de entregas por dia, horários de pico, tamanhos de pacotes, tempo médio até retirada, espaço físico, infraestrutura elétrica/rede e necessidade de atendimento assistido.

## Métricas do piloto

- entregas registradas no locker versus entregas recebidas manualmente;
- ocupação máxima e tempo de permanência das encomendas;
- taxa de falha de abertura/fechamento e incidentes;
- notificações entregues e tempo entre depósito e aviso;
- pedidos de suporte por condomínio e por entrega;
- custo de instalação e manutenção;
- disposição a pagar e preferência entre locação e compra.

## Nome, domínios e marca

O nome **RetiraBox** foi escolhido pelo fundador. Na consulta feita em 29/11/2026, os domínios `retirabox.com.br`, `retirabox.com` e `retirabox.app` não tinham registro encontrado em RDAP. A busca por radical na base pública do INPI não encontrou resultado para RetiraBox; a base informava atualização até 24/11/2026. Isso não confirma reserva de domínio nem garante concessão da marca. Confirmar domínios diretamente em registradores e fazer análise de registrabilidade antes de investimentos em identidade e divulgação.

## Pesquisa de mercado

Ver [research/mercado-lockers-condominios.md](research/mercado-lockers-condominios.md) para o levantamento exploratório de Zap Locker, ZiBox, Biccateca/Box Aí e Airlocker, com fontes e ressalvas sobre alegações comerciais.

## Decisões pendentes

- tamanho e capacidade do módulo piloto;
- custo-alvo e capital disponível para primeiro lote;
- primeira configuração de portas e compartimentos;
- canais de notificação e dependência de WhatsApp;
- locação versus venda, política de período inicial do sistema e serviços incluídos;
- definição elétrica, conectividade, operação offline e contingência;
- nome da empresa que poderá reunir RetiraBox e outros produtos;
- domínios e pedido de marca a registrar.
