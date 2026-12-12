---
name: diplomatic-feature-workflow
description: >-
  Use this skill whenever implementing a new game rule, track compiler, bot AI,
  scoring engine, or UI feature in app/. Enforces vertical slices following
  Diplomatic Architecture and TDD in the pure logic layer.
---

# Diplomatic Feature Workflow

Siga esta sequência estrita para toda nova feature em `app/`:

## Passos

1. **Conferir o Cânone de Regras**
   - Consulte `.agents/rules/flamme-rouge-osk-canon.md` e, se necessário, valide detalhes nos PDFs na raiz do workspace (`Oficial_rules/` e `osk_tours/`).
2. **Modelagem (`app/src/models/`)**
   - Defina ou estenda tipos imutáveis (`readonly`) e uniões discriminadas. Zero dependências externas.
3. **Núcleo Puro + TDD (`app/src/logic/`)**
   - Escreva os testes unitários em `app/src/logic/*.test.ts` cobrindo o fluxo feliz e casos de borda (subidas, bloqueios, slipstream, Gruppetto, desempates).
   - Implemente funções puras em `app/src/logic/*.ts` (injetando RNG como parâmetro, nunca usando `Math.random` ou Browser APIs).
   - Rode `npm --prefix app test` e garanta 100% de aprovação.
4. **Fronteiras (`app/src/wire/` e `app/src/adapters/`)**
   - Atualize schemas Zod em `wire/` e tradutores puros em `adapters/` sempre que persistir ou transformar dados.
5. **Orquestração (`app/src/controllers/`)**
   - Conecte `diplomat/*_out` (storage/RNG) com `logic/` e `adapters/`.
6. **Interface (`app/src/diplomat/ui_in/`)**
   - Crie/atualize componentes React focados apenas em renderização e disparo de ações no controller.
   - Garanta usabilidade mobile-first (`390x844`) e desktop (`1280x800`).
7. **Validação Obrigatória**
   - `npm --prefix app run lint` (zero violações de `eslint-plugin-boundaries`)
   - `npm --prefix app run typecheck`
   - `npm --prefix app test`
   - `npm --prefix app run build`
