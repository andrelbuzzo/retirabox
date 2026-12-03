# Notificação ao morador (F3.3)

Quando o endpoint `POST /api/entregas/{entregaId}/confirmar` confirma uma entrega, o backend fixa o TTL de retirada de 72h e dispara, de forma assíncrona (fire-and-forget), uma notificação ao morador.

A mensagem segue o mesmo formato do mock:

```
Encomenda {codigoEntrega} na porta {portaId} de {condominioNome}. Retire com o código de uso {codigoUso}.
```

O destino (`destino`) enviado ao provedor é a unidade do morador (`entrega.unidade`, o `moradorUnidade` da resposta). O locker não participa da notificação.

## Erros não derrubam o confirmar

A notificação não é aguardada pela resposta HTTP. Se o provedor falhar (rede fora, Evolution API respondendo erro, instância inexistente, etc.), o erro é registrado no log (`console.error`, prefixo `[notificacao]`) e o `confirmar` continua com sucesso. O TTL de 72h permanece fixado.

## Provedores

Interface única em `server/src/notificacao.ts`:

```ts
interface Notificador {
  enviar(destino: string, mensagem: string): Promise<void>;
}
```

Seleção por variável de ambiente `NOTIFICACAO_PROVIDER`:

| Valor | Provedor | Comportamento |
| --- | --- | --- |
| `log` (default) | `NotificadorLog` | Escreve a mensagem no console (`console.info`, prefixo `[notificacao]`). Bom para dev e testes. |
| `evolution` | `NotificadorEvolution` | WhatsApp via Evolution API self-hosted (HTTP POST). |

Qualquer valor diferente de `evolution` cai no provedor `log`.

## Trocar o provedor

Sem mudança de código. Defina `NOTIFICACAO_PROVIDER` no ambiente antes de subir o servidor.

### Provider `log` (padrão)

```bash
export NOTIFICACAO_PROVIDER=log
npm start
```

Cada notificação aparece no log no formato:

```
[notificacao] destino=A-101 mensagem=Encomenda RDJ-102 na porta 4 de Residencial demo Jardim Aurora. Retire com o código de uso 1234.
```

### Provider `evolution` (WhatsApp)

Suba uma instância da [Evolution API](https://github.com/EvolutionAPI/evolution-api) (self-hosted, gratuita), crie uma instância WhatsApp e conecte o número (QR code), e aponte o backend para ela:

```bash
export NOTIFICACAO_PROVIDER=evolution
export EVOLUTION_API_URL=http://localhost:8080      # base da Evolution API, sem barra no final
export EVOLUTION_INSTANCE=retirabox                 # nome da instância criada na Evolution API
export EVOLUTION_API_TOKEN=seu-token-aqui           # token da API (header `apikey` da Evolution API)
npm start
```

O backend faz, por notificação:

```
POST {EVOLUTION_API_URL}/message/sendText/{EVOLUTION_INSTANCE}
apikey: {EVOLUTION_API_TOKEN}
content-type: application/json

{ "number": "<destino>", "text": "<mensagem>" }
```

Resposta HTTP fora de 2xx é tratada como erro de envio: logada e ignorada, sem afetar o `confirmar`.

Observação sobre o `number`: hoje o backend passa como `destino` a unidade do morador (ex.: `A-101`). Para entrega real via WhatsApp, o `destino` precisa ser um número de telefone no formato da Evolution API (ex.: `5544999999999`). Como o schema atual não armazena telefone do morador, aponte sua instância Evolution para converter o destino em número, ou estenda a resolução de destino em `notificarAsync` no `app.ts`. O contrato da interface não muda.

## Como testar

### Com provider `log`

```bash
export NOTIFICACAO_PROVIDER=log
npm start
# faça um ciclo: registrar locker, coleta, abrir porta, confirmar
# POST /api/entregas/{entregaId}/confirmar
```

A mensagem aparece no console do servidor. Nenhuma infraestrutura externa é necessária.

### Nos testes

`server/test/notificacao.test.ts` cobre:

- seleção de provedor por `NOTIFICACAO_PROVIDER` (`criarNotificador`);
- `confirmar` dispara notificação ao morador com provider `log` (saída capturada), após fixar TTL de 72h;
- falha de provedor de notificação não quebra o `confirmar` (resposta 200 e TTL persistido).

Rodar:

```bash
cd server
npm test
```

Para injetar um provedor em testes (ex.: um que sempre falha ou captura mensagens), `buildApp` aceita um `Notificador` opcional:

```ts
const app = await buildApp(meuNotificador);
```
