import type { StageBlueprint } from '../models/track';
import { TOUR_CATALOGS } from './tour_catalogs';

/**
 * Lista consolidada de todas as etapas de todos os campeonatos cadastrados
 * (mantida para compatibilidade com seleção avulsa e testes).
 */
export const STAGE_PRESETS: readonly StageBlueprint[] = TOUR_CATALOGS.flatMap((t) => t.stages);
