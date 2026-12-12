---
name: flamme-rouge-rules-audit
description: >-
  Use this skill to audit any rule implementation in app/src/logic/ against the
  official Flamme Rouge rulebooks and OSK Rules_2026.06.pdf before closing a phase.
---

# Flamme Rouge Rules Audit

Procedimento para auditar fidelidade de regras em `app/src/logic/`:

## Passos

1. **Mapear para a Fonte Canônica**
   - Regras base/Peloton/Météo/Grand Tour: `Oficial_rules/*.pdf`
   - Regras OSK Solo (3 ciclistas, bots, Météo 2d6, Gruppetto, Especialistas, ITT, Long Race): `osk_tours/Rules_2026.06.pdf`
   - Estatísticas de pista (Stage Stats): `osk_tours/Tour_de_France_2025_V2.pdf`, `Giro_2026.pdf`, `La_Vuelta_2026.pdf`
2. **Validar Casos de Borda Obrigatórios**
   - Todos os 11 resultados de `2d6` (2..12) estão cobertos sem sobreposição em todas as 6 linhas da tabela Météo OSK?
   - Matrizes de IA `Flat` e `Hilly–Mountain` conferem célula a célula com `Rules_2026.06.pdf` p. 3?
   - Regras de *Slipstreaming* bloqueiam corretamente em Ascent, Cobblestones, Crosswind, ciclista caído e Time Trial, e aplicam a regra de funil 3→2 faixas em Supply Zones?
   - *Gruppetto* respeita velocidade fixa (5/3/6), largura (2 faixas / 1 em paralelepípedo), inversão de posição quando bloqueia alguém, isenção de Exhaustion atrás dele e tempo de corte na chegada?
   - Modo **OSK Solo** e **Grand Tour Oficial Solo** mantêm suas regras isoladas e configuráveis sem vazar regras de um modo para o outro?
3. **Atualizar o Cânone**
   - Documente qualquer nova desambiguação em `.agents/rules/flamme-rouge-osk-canon.md`.
