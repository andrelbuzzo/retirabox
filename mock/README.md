# Mock HTTP do locker ESP32 (RetiraBox)

Simulação de duas partes do contrato de API definido em
`openspec/changes/contrato-api-locker/proposal.md`:

1. **Backend mock** (`servidor.js`): implementa todas as rotas do contrato,
   com os estados canônicos de porta (`livre`, `reservada`, `ocupada`,
   `manutencao`) e os erros padronizados (400, 401, 404, 409, 410, 422).
2. **Simulador do device** (`device.js`): o locker ESP32 em software, com
   8 portas (3 P, 3 M, 2 G), fila local de eventos, retiradas offline e
   injeção de falhas (rede fora, energia fora, porta travada).

Node.js puro, sem dependências externas. Porta 4010.

## Como rodar

```bash
cd mock
npm start        # backend mock em http://localhost:4010
npm run demo     # cenário demo (precisa do npm start rodando em outro terminal)
npm test         # testes E2E (node --test), sobem o próprio servidor
```

## Cenário demo (npm run demo)

1. Síndico registra o locker (8 portas) e recebe `lockerId` + `apiKey`.
2. Device faz boot e busca a config das portas.
3. Entregador coleta para a unidade A-101: backend gera `codigoEntrega` e
   `codigoUso` (4 dígitos).
4. Device abre a porta 4 (tamanho M): porta fica `reservada`.
5. Depósito confirmado: porta fica `ocupada`, TTL de 72h, morador avisado.
6. Rede cai (falha simulada): eventos acumulam localmente.
7. Retirada com o código de uso, emitida offline (enfileirada no device).
8. Rede volta: `sync` envia eventos e retiradas, o backend processa em ordem
   de `quando` e devolve o estado canônico das portas.

## Rotas implementadas x contrato

| Rota | Item do contrato | Observações |
|---|---|---|
| `POST /api/lockers/registrar` | 1. Registro e identidade | `{ nome, condominioId, quantidadePortas, tamanhos }` → `{ lockerId, apiKey }`. Uma vez por locker (409 em duplicidade de nome). |
| `GET /api/lockers/{lockerId}/config` | 1. Registro e identidade | Lista de portas, tamanhos e TTL de retirada. Exige `x-api-key`. |
| `POST /api/coletas` | 2. Ciclo da entrega | Só unidades cadastradas (422 caso contrário). Gera `codigoUso` (4 dígitos, único por locker) e `codigoEntrega` (sigla + sequência). |
| `POST /api/lockers/{lockerId}/portas/{portaId}/abrir` | 2. Ciclo da entrega | Reserva a porta (`reservada`). 409 se locker cheio. Enfileira comando `abrir_porta`. |
| `POST /api/entregas/{entregaId}/confirmar` | 2. Ciclo da entrega | Porta fica `ocupada`, TTL de 72h fixado, notificação devolvida no corpo. |
| `POST /api/retiradas` | 2. Ciclo da entrega | Valida código e TTL, libera a porta (`livre`). 404 código inválido, 410 expirado. |
| `POST /api/lockers/{lockerId}/eventos` | 3. Telemetria e eventos | Lote de eventos com os 8 tipos do contrato. |
| `GET /api/lockers/{lockerId}/comandos` | 3. Telemetria e eventos | Fila de comandos pendentes. |
| `POST /api/comandos/{id}/executado` | 3. Telemetria e eventos | Confirmação de execução do comando. |
| `POST /api/lockers/{lockerId}/sync` | 4. Operação offline e sincronização | Eventos + retiradas offline processados em ordem de `quando`; devolve o estado canônico das portas. Retirada duplicada da mesma porta: vence o primeiro timestamp, a segunda é rejeitada. |

Erros padronizados: `{ erro: string, detalhe?: string }` com os códigos
400, 401, 404, 409, 410 e 422 do contrato.

## Simulador do device (device.js)

```js
const { criarDevice } = require("./device");
const dev = criarDevice({ lockerId, apiKey, log: console.log });
await dev.boot();                        // busca config
await dev.abrirPorta(entregaId, "M");    // reserva e abre porta
await dev.confirmarDeposito(entregaId);  // ocupada + TTL 72h
await dev.retirar("1234");               // online valida no backend; offline enfileira
dev.injetarFalhaRede(true);              // rede cai (chamadas HTTP falham)
dev.injetarFalhaEnergia(true);           // evento energia_falta
dev.travarPorta(5);                      // evento porta_travada
await dev.telemetria();                  // envia fila de eventos
await dev.consumirComandos();            // consome e confirma comandos
await dev.sincronizar();                 // sync devolve estado canônico
```

## Fora do escopo (decisões)

- **Geração real de código de entrega/retirada**: fica para depois. O mock usa
  `codigoUso` fake fixo (1234 quando disponível) e `codigoEntrega` sequencial
  com sigla do condomínio, apenas para exercitar o fluxo.
- **Notificação (WhatsApp/SMS)**: o backend mock só devolve o texto da
  mensagem no corpo da confirmação; não chama provedor.
- **Autenticação de usuários e painel do síndico**: contratos próprios, fora
  deste mock.
- **Estado em memória**: nada persiste entre reinícios do processo. Suficiente
  para validar o contrato; o backend real usará banco.
