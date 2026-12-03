// Notificacao ao morador apos confirmar a entrega (F3.3).
// Provedor plugavel: selecao por env NOTIFICACAO_PROVIDER=log|evolution.
// Erros de envio NAO falham o confirmar: loga e segue.

// Interface unica de envio de notificacao.
export interface Notificador {
  enviar(destino: string, mensagem: string): Promise<void>;
}

// Provider 'log': escreve a mensagem no log/console. Fallback para testes e dev.
export class NotificadorLog implements Notificador {
  // Mensagens ja emitidas (util para inspecao em testes).
  readonly enviadas: Array<{ destino: string; mensagem: string }> = [];

  constructor(private readonly sink?: (destino: string, mensagem: string) => void) {}

  async enviar(destino: string, mensagem: string): Promise<void> {
    this.enviadas.push({ destino, mensagem });
    (this.sink ?? logPadrao)(destino, mensagem);
  }
}

function logPadrao(destino: string, mensagem: string): void {
  console.info(`[notificacao] destino=${destino} mensagem=${mensagem}`);
}

// Provider 'evolution': WhatsApp via Evolution API self-hosted.
// Env: EVOLUTION_API_URL (base da API), EVOLUTION_INSTANCE (instancia), EVOLUTION_API_TOKEN (token/apikey).
export class NotificadorEvolution implements Notificador {
  constructor(
    private readonly apiUrl: string,
    private readonly instancia: string,
    private readonly token: string,
  ) {}

  async enviar(destino: string, mensagem: string): Promise<void> {
    const base = this.apiUrl.replace(/\/+$/, "");
    const resp = await fetch(`${base}/message/sendText/${this.instancia}`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: this.token },
      body: JSON.stringify({ number: destino, text: mensagem }),
    });
    if (!resp.ok) {
      const detalhe = await resp.text().catch(() => "");
      throw new Error(`Evolution API respondeu ${resp.status} ${resp.statusText}: ${detalhe}`);
    }
  }
}

// Cria o notificador conforme env NOTIFICACAO_PROVIDER (default 'log').
export function criarNotificador(env: NodeJS.ProcessEnv = process.env): Notificador {
  const provider = (env.NOTIFICACAO_PROVIDER ?? "log").trim().toLowerCase();
  if (provider === "evolution") {
    return new NotificadorEvolution(
      env.EVOLUTION_API_URL ?? "",
      env.EVOLUTION_INSTANCE ?? "",
      env.EVOLUTION_API_TOKEN ?? "",
    );
  }
  return new NotificadorLog();
}

// Dispara notificacao assincrona (fire-and-forget). Erros de envio sao logados, nunca propagados.
export function notificarAsync(notificador: Notificador, destino: string, mensagem: string): void {
  void (async () => {
    try {
      await notificador.enviar(destino, mensagem);
    } catch (err) {
      console.error(
        `[notificacao] falha ao enviar para ${destino}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  })();
}

// Mensagem ao morador, mesmo formato do mock (rota confirmar).
export function mensagemNotificacao(entrega: {
  codigoEntrega: string;
  portaId: number | null;
  condominioNome: string;
  codigoUso: string;
}): string {
  return `Encomenda ${entrega.codigoEntrega} na porta ${entrega.portaId} de ${entrega.condominioNome}. Retire com o código de uso ${entrega.codigoUso}.`;
}
