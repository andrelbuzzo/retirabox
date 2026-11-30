# RetiraBox (demonstração)

Demonstração navegável do fluxo do RetiraBox, armários inteligentes de encomendas para condomínios. Feita para mostrar aos sócios como funciona a operação antes de qualquer decisão de hardware ou backend.

## O que dá para mostrar

- **Home:** visão geral e acesso aos três perfis.
- **Entregador:** informa a unidade, o tamanho do pacote e deposita. O sistema escolhe a porta livre, gera o código de retirada e "avisa" o morador (mensagem simulada, registrada no histórico).
- **Morador:** digita o código e a porta abre. Código errado ou encomenda inexistente devolve erro claro.
- **Síndico:** ocupação porta a porta, encomendas pendentes, retiradas e histórico completo de eventos (depósito, notificação, porta aberta, código inválido, locker cheio).

Os dados vivem no `sessionStorage` do navegador: sobrevivem a troca de aba dentro da mesma sessão e somem ao fechar ou ao clicar em Reiniciar demo. Não há backend, login nem persistência de verdade.

## Rodar local

```bash
cd app
npm install
npm run dev
```

Abra http://localhost:3000.

## Deploy na Vercel

1. Suba o repositório para o GitHub (conta pessoal; repo privado de organização exige plano Pro).
2. Em vercel.com/new, importe o repositório.
3. Framework: Next.js (detectado sozinho). Root directory: `app`. Nenhuma variável de ambiente.
4. Deploy. Em dois minutos o link `*.vercel.app` está pronto para a apresentação.

Ou pela CLI, da raiz do repositório:

```bash
npx vercel --prod --yes
```

Nota: o plano Hobby da Vercel permite uso não comercial. Para uma demo interna aos sócios, cabe; quando o produto começar a ser vendido, migra-se para outro host.

## O que fica para depois

Backend real, banco de dados, autenticação, integração com o firmware do ESP32, notificação por WhatsApp e integração com administradoras. Especificação de referência em `openspec/changes/mvp-demo/`.
