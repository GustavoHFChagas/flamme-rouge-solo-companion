---
description: Cânone consolidado das regras de Flamme Rouge (Oficial + Peloton + Météo + Grand Tour) e do modo OSK Solo (Rules_2026.06.pdf).
---

# Cânone de Regras — Flamme Rouge (OSK Solo & Grand Tour Oficial)

Fontes públicas na raiz do workspace (versionadas no Git):
- `osk_tours/Rules_2026.06.pdf` (regras completas OSK Solo: 3 ciclistas/time, bots, Météo 2d6, Gruppetto, Especialistas, ITT, Long Race)
- `Oficial_rules/Flamme_Rouge_rulebook_2016-04-27_web.pdf` (manual base)
- `Oficial_rules/1a-flamme-rouge-peloton-rulebook.pdf` (Peloton: Cobblestones, Supply Zones, Breakaway, Peloton Team, Muscle Teams)
- `Oficial_rules/Flamme_Rouge_Meteo_rules_for_internet_1.pdf` (Météo: Crosswind, Tailwind, Headwind, Wet, Crashes)
- `Oficial_rules/GrandTourRules-FlammeRouge.pdf` (Grand Tour: GC, Tour Points, Between Stages, Special Traits)
- `FlammeRouge-SoloPlayRules.pdf` & `FR_Grand_Tour_Solo_(1.1).pdf` (regras solo oficiais e expansão solo)
- Tours em PDF: `Giro_2026.pdf`, `La_Vuelta_2026.pdf`, `osk_tours/Tour_de_France_2025_V2.pdf` e `2020..2024` (e futuro `Tour_de_France_2026.pdf`).

## Decisões Canônicas Aprovadas

1. **Dois Modos de Jogo Nativos**:
   - **OSK Solo**:
     - Seu Time (3): `Sprinteur`, `Grimpeur`, `Rouleur`.
     - Bot Time A (3): `Sprinteur`, `Grimpeur`, `Rouleur`.
     - Bot Time B (3): `Peloton`, `Baroudeur`, `Puncheur`.
     - **Gruppetto**: começa na última linha do tile de largada; ocupa 2 faixas (1 em paralelepípedos); move 5 (plano/supply), 3 (subida), 6 (descida); recebe slipstream; não cai nem causa queda; inverte posição se bloquear ciclista; ciclistas atrás e descolados não ganham Exhaustion e recebem o tempo do Gruppetto na chegada.
   - **Grand Tour Oficial Solo**:
     - Seu Time (2): `Rouleur`, `Sprinteur` (+ Exhaustion inicial configurável, padrão 3).
     - Adversários: `Peloton Team` (2 ciclistas compartilhando 1 baralho Rouleur + 2x `Attack! 2/9`, sempre 1 carta) + `1..N Muscle Teams` (2 ciclistas cada; Sprinteur com +1 carta Muscle `5`, compra 1 carta cada, sem Exhaustion).
     - Suporta *Special Traits* (2016) e *Specialists* (Grand Tour) configuráveis.

2. **Cartas Físicas do Jogador**:
   - O jogador sempre usa suas cartas físicas na mesa e informa ao app o valor da carta jogada por cada um de seus ciclistas no turno.

3. **Decks Base Oficiais dos 6 Perfis** (15 cartas, exceto Peloton com 17):
   - `Rouleur (75)`: `3x (3, 4, 5, 6, 7)` — Muscle: `+1` no `7`, `-1` no `3`.
   - `Sprinteur (69)` *(padrão oficial adotado)*: `3x (2, 3, 4, 5, 9)` — Muscle: `+1` no `5`, `-1` no `2`.
   - `Baroudeur* (72)`: `3x (2, 3, 5, 6[red], 8)` — Muscle: `+1` no `6[red]`, `-1` no `3`. Soma `+1` no leilão de Breakaway.
   - `Puncheur (72)`: `3x (2, 3, 4, 7[red], 8)` — Muscle: `+1` no `7[red]`, `-1` no `4`.
   - `Grimpeur (69)`: `3x (2, 3, 5, 6[red], 7[red])` — Muscle: `+1` no `6[red]`, `-1` no `3`.
   - `Peloton`: `2x (2/9), 3x (3, 4, 5, 6, 7)`.
   - `6[red]` e `7[red]` movem 6 e 7 mesmo em **Ascent** (ignorando o teto padrão de 5).
   - `6+` e `7+` (Especialistas) dão bônus `+1` em **Ascent** (movendo 7 ou 8 na subida).

4. **Météo OSK (Cadeia de Markov 2d6)**:
   - 1ª etapa ou pós-Rest Day: `Storm={2,3}`, `Wind={4,6}`, `Cloud={5,7,9}`, `Sun={8,10}`, `Heatwave={11,12}`.
   - Transição (rolar 2d6 para a *próxima* etapa antes de iniciar a atual):
     - De `Storm`: Storm `{5,6}`, Wind `{4,7,9}`, Cloud `{8,10}`, Sun `{2,3,11}`, Heatwave `{12}`
     - De `Wind`: Storm `{10,11,12}`, Wind `{4,5,6}`, Cloud `{8,9}`, Sun `{7}`, Heatwave `{2,3}`
     - De `Cloud`: Storm `{9}`, Wind `{2,3,8}`, Cloud `{4,5,6}`, Sun `{7,11}`, Heatwave `{10,12}`
     - De `Sun`: Storm `{2,3}`, Wind `{7}`, Cloud `{8,9}`, Sun `{4,5,6}`, Heatwave `{10,11,12}`
     - De `Heatwave`: Storm `{12}`, Wind `{2,3,11}`, Cloud `{8,10}`, Sun `{4,7,9}`, Heatwave `{5,6}`
   - `Fog` (token branco): maior carta do ciclista (`9, 8, 7, 2/9`) bloqueada -> queda.
   - `Storm`: token de chuva + risco de queda nas curvas retas planas/descidas `e, g, i, j, o, p, I, J, P`.
   - `Heatwave`: Exhaustion vai para o **topo** do baralho.

5. **IA dos Bots OSK**:
   - Classificação da etapa: `Flat (< 6 subidas)`, `Hilly (6–11)`, `Mountain (> 11)`.
   - Prioridade das tabelas: `1 (Verde) > 2 (Amarelo) > 3 (Laranja) > 4 (Vermelho)`.
   - Se a 1ª carta for Verde (`1`), joga. Senão, compra 2ª carta e escolhe a de menor número de prioridade. Cartas não usadas voltam ao **fundo** do baralho do bot.
   - Lookahead: se começa no plano mas uma subida à frente bloquearia o movimento -> usa coluna **Ascent**.
   - Exceção `*` (Hilly–Mountain, cartas `8/9/10/11` no plano bloqueadas por subida): se o deslocamento efetivo for `> 6`, joga a carta.
   - *Ascent Finish*: joga a carta mais alta.
   - *Peloton*: sempre compra apenas 1 carta.
   - *Tailwind*: +1 carta extra; *Headwind*: apenas 1 carta; *Recovery* / *Relentless* em bots = +1 carta no próximo turno.
   - Bots não ganham Exhaustion por ficarem na frente (exceto `+1` ao vencer Breakaway e `+1` ao vencer a etapa).

6. **Pontuações & Camisas**:
   - **GC (Amarela)**: minutos (turnos após o 1º cruzar) + blocos de 10s por casa após a meta; grupo conectado sem slipstream recebe o tempo do líder do grupo; bônus Top 2 (`-10s` oficial; configurável); corte do Gruppetto (OSK).
   - **Sprint (Verde)** e **KOM (Bolinhas)**: pontua conforme marcadores da etapa ao cruzar as linhas.
   - **Super Combativo (OSK)**: +1 token ao líder de cada turno; quem tiver mais tokens ao fim da etapa ganha 1 ponto (desempate: esteve no Breakaway > melhor colocação na etapa; no Tour: total de pontos > total de tokens).
   - **Tour Points (TP)**: `3/2/1` por Top 3 da etapa e Top 3 da GC final.
