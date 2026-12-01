export const metadata = {
  title: "Termos de Uso | RetiraBox",
};

export default function Termos() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Termos de Uso</h1>
      <div className="mt-8 space-y-6 text-ink-mid">
        <p>
          O RetiraBox fornece armários inteligentes e o sistema que os opera.
          O condomínio contrata o serviço; o morador usa o locker dentro das
          regras do condomínio e destas condições.
        </p>
        <p>
          O código de retirada é pessoal da unidade. Compartilhar o código com
          quem não é autorizado é responsabilidade do morador. Encomendas não
          retiradas no prazo combinado seguem a política do condomínio.
        </p>
        <p>
          O sistema registra cada movimentação para rastreabilidade. Esses
          registros são a referência em caso de divergência entre morador,
          portaria e transportadora.
        </p>
        <p>
          Disponibilidade, suporte e garantia do equipamento seguem o plano
          contratado com o condomínio.
        </p>
        <p>
          Esta é a versão resumida de lançamento. O contrato completo acompanha
          a contratação do serviço.
        </p>
      </div>
    </article>
  );
}
