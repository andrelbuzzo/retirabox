export const metadata = {
  title: "Privacidade | RetiraBox",
};

export default function Privacidade() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Privacidade</h1>
      <div className="mt-8 space-y-6 text-ink-mid">
        <p>
          O RetiraBox registra dados mínimos para operar o locker: a unidade de
          destino, o nome do morador autorizado, o telefone para notificação e o
          histórico de depósitos e retiradas.
        </p>
        <p>
          Os registros de movimentação existem para resolver divergência de
          encomenda. Não vendemos nem compartilhamos dados com terceiros fora
          da operação do serviço.
        </p>
        <p>
          O morador pode pedir a correção ou exclusão dos seus dados de contato
          pelo canal do condomínio ou pelo nosso contato.
        </p>
        <p>
          Esta é a política resumida de lançamento. A versão completa acompanha
          a contratação do serviço.
        </p>
      </div>
    </article>
  );
}
