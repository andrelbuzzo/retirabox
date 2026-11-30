# MVP de demonstração do RetiraBox

## Why

O produto está em planejamento (ver README.md e handoff.md na raiz). Antes de qualquer decisão de hardware ou arquitetura, os sócios precisam ver a operação funcionando: depósito de encomenda, retirada pelo morador e painel do síndico. Esta change entrega um front-end Next.js com dados de demonstração em memória, sem backend e sem login, publicável na Vercel.

## What Changes

- Criação do app Next.js em `app/` (App Router, TypeScript, Tailwind).
- Telas: cadastro de condomínio/unidades/moradores, depósito pelo entregador, retirada pelo morador com código, painel do síndico com ocupação e eventos, tratamento de locker cheio e código inválido/expirado.
- Notificação ao morador simulada na própria interface (WhatsApp real fica para depois do MVP).
- Dados vivem em memória no cliente (React state), resetados a cada reload. Nenhuma persistência, nenhum backend.
- Sem autenticação: uma navegação simples alterna os perfis de entregador, morador e síndico.

## Capabilities

- **New:** `demo-fluxo-encomendas` (telas e fluxos de depósito, retirada e painel)
- **New:** `demo-eventos` (registro de eventos e tratamento de exceções)

## Impact

- Adiciona `app/` ao repositório. Nenhum arquivo existente muda.
- Deploy na Vercel com configuração padrão de Next.js, sem env vars.
- Backend real, integração com ESP32 e notificação por WhatsApp ficam deliberadamente fora.

## Dependency

Nenhuma. Decisões de arquitetura definitiva (banco, auth, firmware) virão depois da demonstração.

## Decisão de fluxo de trabalho

Escolhido **OpenSpec** em vez de GSD. Critério estrutural: GSD assume o ciclo de vida do projeto (PROJECT.md, ROADMAP.md, fases), indicado para execução autônoma de marcos em projetos longos. OpenSpec apenas documenta o delta em `openspec/changes/`, sem criar uma segunda máquina de processo. RetiraBox é um MVP curto de entrega única, mostrado aos sócios; a especificação do delta já serve de base para as mudanças seguintes quando o produto crescer.
