import type {
  CompiledSquare,
  CompiledTrack,
  StageBlueprint,
  TrackStats,
} from '../models/track';
import { TILE_CATALOG, parseSetupString } from './tile_catalog';
import { classifyStageByAscentCount } from './weather_and_stage';

/**
 * Compila um StageBlueprint (sequência de tiles canônicos) em uma malha linear tipada
 * de casas, com altimetria, linha de largada, linha de chegada, estatísticas e
 * classificação automática OSK (Flat / Hilly / Mountain).
 */
export function compileTrack(blueprint: StageBlueprint): CompiledTrack {
  const squares: CompiledSquare[] = [];
  const straightTileIndices: number[] = [];

  let startLineIndex = 0;
  let finishLineIndex = -1;
  let elevation = 0;

  let flat = 0;
  let ascent = 0;
  let descent = 0;
  let supply = 0;
  let cobblestones = 0;

  blueprint.setupTokens.forEach((rawCode, tileIndex) => {
    const spec = TILE_CATALOG[rawCode];
    if (!spec) {
      throw new Error(`Tile desconhecido no setup da etapa "${blueprint.name}": "${rawCode}".`);
    }

    if (spec.isStraight && !spec.isStart && !spec.isFinish) {
      straightTileIndices.push(tileIndex);
    }

    spec.squares.forEach((tileSq) => {
      const squareIndex = squares.length;

      if (tileSq.terrain === 'ASCENT') {
        elevation += 1;
      } else if (tileSq.terrain === 'DESCENT') {
        elevation = Math.max(0, elevation - 1);
      }

      const isFirstFinishSquare = tileSq.isAfterFinish === true && finishLineIndex === -1;
      if (isFirstFinishSquare) {
        finishLineIndex = squareIndex;
      }

      if (tileSq.terrain === 'START') {
        startLineIndex = squareIndex + 1;
      } else if (!tileSq.isAfterFinish) {
        switch (tileSq.terrain) {
          case 'FLAT':
            flat += 1;
            break;
          case 'ASCENT':
            ascent += 1;
            break;
          case 'DESCENT':
            descent += 1;
            break;
          case 'SUPPLY':
            supply += 1;
            break;
          case 'COBBLESTONES':
            cobblestones += 1;
            break;
          case 'FINISH':
            break;
        }
      }

      squares.push({
        index: squareIndex,
        tileCode: spec.code,
        tileIndex,
        terrain: tileSq.terrain,
        lanes: tileSq.lanes,
        isSharpTurn: tileSq.isSharpTurn ?? false,
        isRoundabout: tileSq.isRoundabout ?? false,
        isFinishLine: isFirstFinishSquare,
        isAfterFinish: tileSq.isAfterFinish ?? false,
        elevation,
      });
    });
  });

  if (finishLineIndex === -1) {
    finishLineIndex = Math.max(startLineIndex, squares.length - 1);
  }

  const totalRaceSquares = Math.max(0, finishLineIndex - startLineIndex);
  const stats: TrackStats = {
    totalRaceSquares,
    flat,
    ascent,
    descent,
    supply,
    cobblestones,
  };

  return {
    stageId: blueprint.id,
    name: blueprint.name,
    setupTokens: blueprint.setupTokens,
    squares,
    startLineIndex,
    finishLineIndex,
    stats,
    classification: classifyStageByAscentCount(ascent),
    straightTileIndices,
    checkpoints: blueprint.checkpoints,
  };
}

/**
 * Helper puro para construir um StageBlueprint ad-hoc a partir de uma string de tiles
 * digitada ou colada pelo usuário.
 */
export function buildCustomStageBlueprint(name: string, setupString: string): StageBlueprint {
  const setupTokens = parseSetupString(setupString);
  return {
    id: `custom-${setupTokens.join('')}`,
    tourId: 'custom',
    stageNumber: 1,
    name: name.trim() || 'Etapa Customizada',
    subtitle: `Setup: ${setupTokens.join(' ')}`,
    setupTokens,
    checkpoints: [],
  };
}
