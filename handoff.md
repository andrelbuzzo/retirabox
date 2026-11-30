# Handoff — RetiraBox

## Contexto

O usuário está planejando com dois amigos um concorrente de lockers inteligentes para condomínios. O produto escolhido se chama **RetiraBox**. O usuário pediu um planejamento de produto e agora solicitou organizar o contexto em `handoff.md` e `README.md`.

Este projeto ainda está em planejamento; não há neste momento decisão técnica fechada nem produto implementado.

## Acordos e decisões atuais

- Começar por **condomínios residenciais**.
- Cobrar acesso ao sistema em qualquer modalidade comercial.
- Avaliar **locação** do locker com sistema e **venda do hardware** com mensalidade do sistema.
- Na venda, considerar incluir 6 ou 12 meses de sistema; a duração ainda não foi decidida.
- A equipe pretende fabricar os armários. O sócio comercial tem acesso a empresa que corta e dobra chapas metálicas; cotar também fornecedores alternativos.
- ESP32 é a placa considerada para o hardware, ainda sem decisão final.
- O usuário será responsável pelo sistema de apoio ao produto.
- Região: começar em **Maringá e Londrina**; depois **Arapongas e Apucarana**; expandir posteriormente para cidades maiores do Paraná, SC, RS e SP.
- Uma empresa poderá ser criada no futuro para RetiraBox e outros produtos.

## Responsabilidades

- Sócio A: comercial e vendas, prospecção, relacionamento com condomínios e implantação comercial dos pilotos.
- Sócio B: hardware/placa, firmware e projeto dos armários.
- Usuário: sistema e software de apoio ao produto.

Validar em conjunto quem será responsável pela manutenção em campo, atendimento de suporte, desenho industrial e segurança do produto.

## Direção de produto sugerida

O posicionamento recomendado é **recebimento confiável de encomendas para condomínios**, combinando hardware, sistema, instalação e suporte. Diferenciais para testar com clientes:

1. operação local com falhas de internet, sincronização posterior e procedimento de contingência;
2. tratamento simples de exceções (locker cheio, pacote grande/frágil, avaria, encomenda esquecida e retirada assistida);
3. implantação e suporte regional rápidos;
4. integração com administradoras e portarias remotas;
5. painel com ocupação, tempo de retirada, falhas e entregas fora do locker;
6. acesso acessível para moradores sem smartphone.

WhatsApp, retirada 24/7, notificações, câmeras e histórico digital aparecem nas ofertas concorrentes consultadas. Não assumir que sejam diferenciais por si só. Ver `research/mercado-lockers-condominios.md` para as fontes e o contexto competitivo.

## Nome

O usuário escolheu **RetiraBox** após rejeitar as sugestões anteriores. Em 29/11/2026, consultas RDAP não encontraram registros para `retirabox.com.br`, `retirabox.com` e `retirabox.app`. A busca por radical de RetiraBox na base pública do INPI não retornou resultados; dados da base atualizados até 24/11/2026. Isso é uma triagem, não reserva dos domínios nem garantia de registro. Confirmar disponibilidade no registrador e buscar semelhanças nas classes pertinentes antes de investir em marca e divulgação.

## Próximos passos para quem retomar

1. Entrevistar síndicos, administradoras, porteiros e moradores de condomínios em Maringá e Londrina; há acesso a potenciais clientes para entrevistas/piloto.
2. Medir volume, picos, dimensões de pacotes, tempo até retirada, restrições de espaço, energia e internet.
3. Escolher um condomínio piloto e critérios de sucesso antes de fabricar vários armários.
4. Cotar protótipo/lote pequeno com a empresa de chapas e dobras e com pelo menos uma alternativa, considerando custo total de fabricação, instalação e assistência.
5. Comparar locação e venda com custos reais: investimento por locker, instalação, manutenção, conectividade, suporte e churn.
6. Fechar requisitos de fluxo, modelo de acesso, contingência/offline, notificações, painel e logs antes de escolher a arquitetura final do sistema.
7. Definir política comercial para licença do sistema, período inicial incluído, suporte, manutenção e garantia separadamente.

## Perguntas ainda abertas

- Quantas portas e quais tamanhos terá o módulo piloto?
- Qual capital está disponível para protótipo e primeiro lote?
- Quem fará instalação, manutenção e atendimento local?
- O locker terá tela no equipamento, teclado, QR code ou combinação desses meios?
- As notificações devem depender de WhatsApp ou ter alternativas por SMS/e-mail?
- A marca RetiraBox será apenas o nome do produto ou também da empresa futura?
- Os domínios foram registrados pelo usuário? (As consultas anteriores só verificaram disponibilidade.)

## Fontes internas

- [README do projeto](README.md)
- [Pesquisa de mercado de lockers](research/mercado-lockers-condominios.md)
