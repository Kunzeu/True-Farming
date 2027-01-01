export interface HeavyLootBagDrop {
  id: number;
  name: string;
  rate: number;
}

export const HEAVY_LOOT_BAG_ID = 19923;
export const HEAVY_LOOT_BAG_SAMPLE_SIZE = 10000;
export const HEAVY_LOOT_BAG_GOLD_COPPER = 0;

export const HEAVY_LOOT_BAG_DROPS: HeavyLootBagDrop[] = [
  { id: 24295, name: 'Vial of Powerful Blood', rate: 0.045 },
  { id: 24358, name: 'Ancient Bone', rate: 0.045 },
  { id: 24351, name: 'Vicious Claw', rate: 0.045 },
  { id: 24357, name: 'Vicious Fang', rate: 0.045 },
  { id: 24300, name: 'Elaborate Totem', rate: 0.045 },
  { id: 24289, name: 'Armored Scale', rate: 0.045 },
  { id: 24283, name: 'Powerful Venom Sac', rate: 0.045 },
  { id: 24277, name: 'Pile of Crystalline Dust', rate: 0.045 },
  { id: 19721, name: 'Glob of Ectoplasm', rate: 0.015 },
];
