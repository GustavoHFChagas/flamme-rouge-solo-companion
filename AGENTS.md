---
description: Diretrizes centrais do projeto Flamme Rouge — Grand Tour & OSK Solo Companion (Arquitetura Diplomática, PWA, PT-BR + termos oficiais).
---

# Flamme Rouge — Grand Tour & OSK Solo Companion

Aplicativo Web PWA (Chrome Linux + Android offline) para auxiliar e automatizar o modo solo de *Flamme Rouge* em **dois modos nativos**:
1. **OSK Solo Mode** (times de 3 ciclistas + Gruppetto + IA por terreno + Météo 2d6 + Super Combativo).
2. **Grand Tour Oficial Solo** (times de 2 ciclistas + Peloton/Muscle Teams + Météo oficial + GC/TP/Sprint/KOM + Special Traits/Especialistas).

## Estrutura do Repositório

- Raiz (`/`): PDFs públicos de referência (`Oficial_rules/`, `osk_tours/`, `Giro_2026.pdf`, `La_Vuelta_2026.pdf`, etc. — versionados no Git) + customizações do agente em `.agents/`.
- `app/`: Código-fonte da aplicação Vite + React 19 + TypeScript 5.8 + Tailwind CSS v4 + PWA.

## Convenções Obrigatórias

1. **Arquitetura Diplomática**: Todo código em `app/src/` DEVE respeitar estritamente as 6 camadas descritas em `.agents/rules/diplomatic-architecture.md` e validadas por `eslint-plugin-boundaries`.
2. **Idioma da UI**: Interface em **Português (PT-BR)**, preservando os termos canônicos do jogo (*Rouleur*, *Sprinteur*, *Baroudeur*, *Puncheur*, *Grimpeur*, *Peloton*, *Muscle Team*, *Gruppetto*, *Slipstreaming*, *Exhaustion*, *Breakaway*, *Supply Zone*, *Cobblestones*, *Ascent*, *Descent*, *Météo*, *Tailwind*, *Headwind*, *Crosswind*, *Wet*, *Fog*, *KOM*, *Sprint*, *Tour Points*, *Time Trial / ITT*).
3. **Cartas Físicas do Jogador**: O jogador joga com suas cartas físicas na mesa e informa os valores jogados no app; o app controla 100% os baralhos dos bots, movimento, slipstreaming, quedas, exhaustion, tempos e pontuações.
4. **Pureza e TDD na camada `logic/`**: Toda regra de pista, decks, clima, bots, movimento e pontuação deve ser função pura (sem I/O, sem `Math.random`, sem `Date.now`, sem React) acompanhada de testes unitários no Vitest.
5. **Mobile-first & Offline-first**: Toda tela deve funcionar perfeitamente em viewport mobile Android (`390x844`) e desktop Linux Chrome (`1280x800`), 100% offline.
