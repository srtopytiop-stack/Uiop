import { StageConfig } from '../types/game';

export const KEYART_URL = '/src/assets/images/keyart_arena_hd_1798717416097.jpg';

export const STAGES: StageConfig[] = [
  {
    id: 'clocktower',
    name: 'Clocktower Courtyard',
    nameAr: 'ساحة برج الساعة',
    description: 'Sunlit stone balcony with giant spinning golden gears & crimson royal carpet',
    imageUrl: '/src/assets/images/stage_clocktower_hd_1798717415238.jpg',
    floorYRatio: 0.86,
    ambientOverlay: 'rgba(255, 240, 195, 0.08)',
    accentColor: '#f59e0b',
    effectType: 'clockwork',
  },
  {
    id: 'sky_temple',
    name: 'Sky Temple Dojo',
    nameAr: 'معبد السماء',
    description: 'Cliffside vermilion courtyard suspended above golden sunset clouds',
    imageUrl: '/src/assets/images/stage_cyber_dojo_hd_1798717413870.jpg',
    floorYRatio: 0.86,
    ambientOverlay: 'rgba(255, 160, 75, 0.1)',
    accentColor: '#fb923c',
    effectType: 'petals',
  },
  {
    id: 'iron_foundry',
    name: 'Iron Foundry Arena',
    nameAr: 'حلبة المصهر الحديدي',
    description: 'Cathedral steel colosseum illuminated by overhead skylights & molten grates',
    imageUrl: '/src/assets/images/stage_foundry_arena_hd_1798717413574.jpg',
    floorYRatio: 0.87,
    ambientOverlay: 'rgba(251, 146, 60, 0.08)',
    accentColor: '#f97316',
    effectType: 'embers',
  },
];

export function getStageById(id: string): StageConfig {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
