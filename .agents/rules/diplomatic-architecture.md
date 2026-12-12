---
description: Regras estritas da Arquitetura Diplomática em app/src/ para garantir núcleo funcional puro e isolamento de efeitos colaterais.
---

# Arquitetura Diplomática — Regras de Camadas (`app/src/`)

Toda implementação em `app/src/` segue estritamente estas 6 camadas, validadas por `eslint-plugin-boundaries`:

1. **`models/`** — Entidades, tipos e constantes imutáveis do domínio.
   - Pode importar: apenas `models/`.
   - Proibido: React, Zod, Browser APIs, qualquer outra camada.
2. **`logic/`** — Núcleo funcional 100% puro (catálogo de tiles, compilador de pistas, decks, Météo 2d6, Breakaway, IA dos bots OSK/Oficial, motor de movimento/slipstream/quedas/Gruppetto, pontuações/GC/camisas).
   - Pode importar: `models/` e `logic/`.
   - Proibido: `wire/`, `adapters/`, `controllers/`, `diplomat/`, React, `Math.random()`, `Date.now()`, `localStorage`, `indexedDB`, `fetch`.
   - Toda fonte de aleatoriedade (dados 2d6, embaralhamento, sorteio de tokens) entra como parâmetro explícito vindo do `controller`.
3. **`wire/`** — Contratos serializáveis externos com schemas **Zod** (persistência IndexedDB, export/import de campanha JSON, catálogo de Tours/Etapas).
   - Pode importar: `wire/` e `zod`.
4. **`adapters/`** — Transformadores puros entre `wire/` ↔ `models/` e `models/` → ViewModels para a UI.
   - Pode importar: `models/`, `wire/` e `adapters/`.
   - Proibido: efeitos colaterais, `controllers/`, `diplomat/`.
5. **`controllers/`** — Orquestração (wiring) entre efeitos colaterais (`diplomat/*_out`), `adapters/` e `logic/`.
   - Pode importar: `models/`, `logic/`, `adapters/`, `wire/`, `controllers/` e portas `diplomat/*_out`.
   - Proibido: componentes React (`diplomat/ui_in/`).
6. **`diplomat/`** — Toda fronteira impura (I/O, Side Effects):
   - `diplomat/rng_out.ts`: geração aleatória real (com alternativa determinística Mulberry32 seedada para testes).
   - `diplomat/storage_out.ts`: persistência offline (IndexedDB via `idb`).
   - `diplomat/ui_in/`: componentes React, hooks finos e SVGs (perfil altimétrico, faixa da pista, ícones de camisas/clima). Componentes **nunca** implementam regras de jogo — apenas chamam `controllers/` e renderizam estado/ViewModels.
