export type AccountAchievementProgress = {
  id: number;
  current?: number;
  done: boolean;
  repeated?: number;
  unlocked?: boolean;
};

export type AchievementPointDefinition = {
  id: number;
  flags: string[];
  tiers: { count: number; points: number }[];
  point_cap?: number;
};

export function calculateAchievementPoints(
  progress: AccountAchievementProgress[],
  definitions: AchievementPointDefinition[],
  dailyAp = 0,
  monthlyAp = 0,
): { points: number | null; complete: boolean } {
  const definitionById = new Map(definitions.map((definition) => [definition.id, definition]));
  if (!Number.isFinite(dailyAp) || dailyAp < 0 || !Number.isFinite(monthlyAp) || monthlyAp < 0) {
    return { points: null, complete: false };
  }
  let total = dailyAp + monthlyAp;
  let complete = true;
  let knownProgress = total > 0;

  for (const achievement of progress) {
    if (!Number.isInteger(achievement.id) || typeof achievement.done !== 'boolean') {
      complete = false;
      continue;
    }
    if (achievement.unlocked === false) continue;
    if ((achievement.current !== undefined && !Number.isFinite(achievement.current))
      || (achievement.repeated !== undefined && (!Number.isFinite(achievement.repeated) || achievement.repeated < 0))) {
      complete = false;
      continue;
    }

    const definition = definitionById.get(achievement.id);
    if (!definition) {
      if (achievement.done || (achievement.current ?? 0) > 0 || (achievement.repeated ?? 0) > 0) complete = false;
      continue;
    }
    if (!Array.isArray(definition.flags) || !Array.isArray(definition.tiers) || !definition.tiers.length
      || definition.tiers.some((tier) => !Number.isFinite(tier.count) || !Number.isFinite(tier.points))) {
      complete = false;
      continue;
    }
    if (definition.flags.includes('Daily') || definition.flags.includes('Monthly')) continue;

    const earned = definition.tiers
      .filter((tier) => achievement.done || (achievement.current ?? 0) >= tier.count)
      .reduce((points, tier) => points + tier.points, 0);

    if (achievement.done || (achievement.current ?? 0) > 0 || (achievement.repeated ?? 0) > 0) knownProgress = true;
    const pointsPerRepeat = definition.tiers.reduce((points, tier) => points + tier.points, 0);
    if (definition.flags.includes('Repeatable') && (achievement.repeated ?? 0) > 0) {
      const pointCap = definition.point_cap;
      if (typeof pointCap !== 'number' || !Number.isFinite(pointCap)) {
        complete = false;
        total += earned;
      } else {
        total += Math.min(pointCap, earned + (achievement.repeated ?? 0) * pointsPerRepeat);
      }
    } else {
      total += earned;
    }
  }

  return { points: complete || knownProgress ? total : null, complete };
}
