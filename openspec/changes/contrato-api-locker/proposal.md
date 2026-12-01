# Contrato da API do locker (ESP32 ↔ backend)

## Why

O mock do ESP32 e o backend real precisam do mesmo contrato para poderem ser construídos em paralelo. Este documento define as rotas, payloads e regras de sincronização a partir das regras de negócio já implementadas na demo (ver `openspec/changes/regras-negocio-demo`).

## Premissas

- O locker (ESP32) é o dispositivo: ele controla portas fisicamente e reporta eventos.
- A rede do condomínio falha. O locker precisa operar localmente e sincronizar depois (diferencial declarado no README).
- Autenticação: o locker tem credencial própria (API key por dispositivo, emitida no cadastro do locker); usuários (síndico, morador, entregador) têm sessão/conta, fora do escopo deste contrato.

## Rotas (backend ↔ locker)

### 1. Registro e identidade
- `POST /api/lockers/registrar` — cadastro do dispositivo (síndico/admin): `{ nome, condominioId, quantidadePortas, tamanhos }` → retorna `{ lockerId, apiKey }`. Uma vez por locker.
- `GET /api/lockers/{lockerId}/config` — o locker busca config no boot: lista de portas, tamanhos, TTL de retirada.

### 2. Ciclo da entrega (espelha a demo)
- `POST /api/coletas` — entregador informa `{ condominioId, unidade, entregadorNome }` → backend gera `codigoUso` (4 dígitos, único no locker) e `codigoEntrega` (sigla do condomínio + sequência). Resposta inclui endereço de destino. Regra: só unidades cadastradas.
- `POST /api/lockers/{lockerId}/portas/{portaId}/abrir` — o backend manda abrir; payload `{ entregaId, tamanhoMin }`. Backend reserva a porta (`ocupada=true`). Falha 409 se nenhuma porta livre no tamanho (locker cheio).
- `POST /api/entregas/{entregaId}/confirmar` — entrega depositada; backend dispara notificação ao morador e fixa TTL de 72h.
- `POST /api/retiradas` — `{ codigoUso, lockerId }` → backend valida código e TTL, libera a porta (`ocupada=false`), registra evento. Porta volta ao pool.

### 3. Telemetria e eventos
- `POST /api/lockers/{lockerId}/eventos` — lote de eventos locais: `{ eventos: [{ tipo, portaId?, descricao, quando }] }`. Tipos: `porta_aberta`, `porta_fechada`, `porta_travada`, `energia_falta`, `energia_retorno`, `rede_falta`, `rede_retorno`, `abertura_forcada`.
- `GET /api/lockers/{lockerId}/comandos` — fila de comandos pendentes (abrir porta de contingência, reiniciar, atualizar). O locker consome e confirma com `POST /comandos/{id}/executado`.

### 4. Operação offline e sincronização
- O locker guarda localmente: fila de eventos (com timestamp do dispositivo), estado das portas e um código de retirada emitido offline (gerado no próprio ESP32 com algoritmo determinístico compartilhado, validado no sync).
- Ao voltar a rede: `POST /api/lockers/{lockerId}/sync` — envia eventos acumulados + retiradas offline; backend processa em ordem de `quando`, resolve conflitos (mesma porta retirada duas vezes: vence o primeiro timestamp) e devolve o estado canônico das portas.
- Painel do síndico mostra "offline desde {quando}" quando o locker não sincroniza há mais de 5 minutos.

### 5. Estados de porta (canônicos, no backend)
`livre` | `reservada` (aberta para depósito, sem confirmação) | `ocupada` (entrega dentro, aguardando retirada) | `manutencao`.

## Erros padronizados

`400` payload inválido · `401` apiKey inválida · `404` entrega/porta inexistente · `409` porta ocupada ou locker cheio · `410` código expirado · `422` unidade não cadastrada. Corpo: `{ erro: string, detalhe?: string }`.

## Fora do escopo deste contrato

- Notificação (WhatsApp/SMS): o backend chama o provedor após `confirmar`; o locker não participa.
- Autenticação de usuários e painel: contratos próprios, próximos.
- Controle de pagamento do entregador e integração com administradoras: depois do backend.

## Impact

- Backend real implementa estas rotas; mock do ESP32 as consome.
- A demo atual (sessionStorage) continua como material de venda; as regras aqui são o mesmo fluxo descrito para duas partes independentes.
