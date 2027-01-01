'use client';

import { useEffect, useState } from 'react';
import { Award, ArrowUpRight, CalendarDays, Check, Compass, ExternalLink, Info, LoaderCircle, Shield, Swords, Trophy } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/contexts/I18nContext';
import { usePageTitle } from '@/hooks/usePageTitle';
import { getItems, getUnlockedMiniatures } from '@/lib/gw2-api';
import { fetchUserGw2ApiKey, fetchGw2ByIds, gw2AuthedGet } from '@/lib/gw2-client-api';
import { calculateAchievementPoints } from '@/lib/gw2-achievement-points';

type ProgressSource =
  | { type: 'achievement'; id: number; target?: number; completionVerified?: boolean }
  | { type: 'achievementPoints'; target: number }
  | { type: 'miniatures'; target: number }
  | { type: 'legendaryWeapons'; target: number };

type Objective = {
  titleKey: string;
  fallbackTitle: string;
  nameSource?: { type: 'achievement' | 'title'; id: number };
  descriptionKey: string;
  fallbackDescription: string;
  href: string;
  progress?: ProgressSource;
};

type ProgressValue = { current: number; max: number; done: boolean };
type AccountProgress = {
  achievements: Record<number, ProgressValue>;
  achievementNames: Record<number, string>;
  achievementPoints: number | null;
  titleNames: Record<number, string>;
  miniatures: number | null;
  legendaryWeapons: number | null;
};
type AccountAchievement = {
  id: number;
  current?: number;
  max?: number;
  done: boolean;
  repeated?: number;
  unlocked?: boolean;
};
type AchievementDefinition = { id: number; name?: string; flags: string[]; tiers: { count: number; points: number }[]; point_cap?: number };
type TitleDefinition = { id: number; name: string };
type LegendaryArmoryEntry = { id: number; count: number };
type Gw2AccountProgress = { daily_ap?: number; monthly_ap?: number };
type ProgressStatus = 'loading' | 'signIn' | 'noApiKey' | 'ready' | 'partial' | 'partialPoints' | 'error';

async function getAccountJson<T>(path: string, apiKey: string): Promise<T> {
  const response = await gw2AuthedGet(path, apiKey);
  if (!response.ok) throw new Error(`GW2 ${path}: ${response.status}`);
  return response.json() as Promise<T>;
}

function getAchievementProgress(record: AccountAchievement | undefined, max: number | undefined): ProgressValue | null {
  if (record?.unlocked === false) return null;
  const total = record?.max ?? max;
  if (!Number.isFinite(total) || !total || total < 1) return null;
  const value = record?.done ? total : record?.current ?? 0;
  const current = Number.isFinite(value) ? Math.min(value, total) : 0;
  return { current, max: total, done: record?.done ?? current >= total };
}

function getObjectiveProgress(objective: Objective, data: AccountProgress): ProgressValue | null {
  const source = objective.progress;
  if (!source) return null;
  if (source.type === 'achievement') {
    const progress = data.achievements[source.id] ?? null;
    if (!progress || source.target === undefined) return progress;
    const current = Math.min(progress.current, source.target);
    return {
      current,
      max: source.target,
      done: source.completionVerified === false ? false : current >= source.target,
    };
  }
  if (source.type === 'achievementPoints') {
    const current = data.achievementPoints;
    return current === null ? null : { current: Math.min(current, source.target), max: source.target, done: current >= source.target };
  }
  const current = source.type === 'miniatures' ? data.miniatures : data.legendaryWeapons;
  return current === null ? null : { current, max: source.target, done: current >= source.target };
};

const pveObjectives: Objective[] = [
  { titleKey: 'hallMonuments.masterHeroics', fallbackTitle: 'Master of Heroics', nameSource: { type: 'achievement', id: 690 }, descriptionKey: 'hallMonuments.level80', fallbackDescription: 'Reach level 80 with one character.', href: 'https://wiki.guildwars2.com/wiki/Hero_(achievements)#achievement690', progress: { type: 'achievement', id: 690 } },
  { titleKey: 'hallMonuments.beenThereDoneThat', fallbackTitle: 'Been There, Done That', nameSource: { type: 'achievement', id: 137 }, descriptionKey: 'hallMonuments.mapCompletion', fallbackDescription: 'Complete all map locations in Tyria.', href: 'https://wiki.guildwars2.com/wiki/Hero_(achievements)#achievement137', progress: { type: 'achievement', id: 137 } },
  { titleKey: 'hallMonuments.respectedAchiever', fallbackTitle: 'Respected Achiever', nameSource: { type: 'title', id: 162 }, descriptionKey: 'hallMonuments.achievementPoints5000', fallbackDescription: 'Earn at least 5,000 achievement points.', href: 'https://wiki.guildwars2.com/wiki/Respected_Achiever', progress: { type: 'achievementPoints', target: 5000 } },
  { titleKey: 'hallMonuments.legendaryOwner', fallbackTitle: 'Legendary Weapon Owner', descriptionKey: 'hallMonuments.oneLegendary', fallbackDescription: 'Bind one unique legendary weapon.', href: 'https://wiki.guildwars2.com/wiki/Legendary_weapon', progress: { type: 'legendaryWeapons', target: 1 } },
  { titleKey: 'hallMonuments.legendaryTripleThreat', fallbackTitle: 'Legendary Weapon Triple Threat', descriptionKey: 'hallMonuments.threeLegendaries', fallbackDescription: 'Bind three unique legendary weapons.', href: 'https://wiki.guildwars2.com/wiki/Legendary_weapon', progress: { type: 'legendaryWeapons', target: 3 } },
  { titleKey: 'hallMonuments.acclaimedAchiever', fallbackTitle: 'Acclaimed Achiever', nameSource: { type: 'title', id: 163 }, descriptionKey: 'hallMonuments.achievementPoints10000', fallbackDescription: 'Earn at least 10,000 achievement points.', href: 'https://wiki.guildwars2.com/wiki/Acclaimed_Achiever', progress: { type: 'achievementPoints', target: 10000 } },
  { titleKey: 'hallMonuments.incursiveInvestigation', fallbackTitle: 'Incursive Investigation', nameSource: { type: 'achievement', id: 8826 }, descriptionKey: 'hallMonuments.incursiveInvestigationDesc', fallbackDescription: 'Complete 5 key Fractal Incursion achievements.', href: 'https://wiki.guildwars2.com/wiki/Incursive_Investigation', progress: { type: 'achievement', id: 8826 } },
  { titleKey: 'hallMonuments.vistasDiscovered', fallbackTitle: 'Map Completion: Vistas Discovered', descriptionKey: 'hallMonuments.vistas', fallbackDescription: 'Have a character view 100 vistas.', href: 'https://wiki.guildwars2.com/wiki/Vista' },
  { titleKey: 'hallMonuments.miniatureAficionado', fallbackTitle: 'Miniature Aficionado', descriptionKey: 'hallMonuments.miniatures', fallbackDescription: 'Unlock 400 unique miniatures in your wardrobe.', href: 'https://wiki.guildwars2.com/wiki/Miniature', progress: { type: 'miniatures', target: 400 } },
];

const wvwObjectives: Objective[] = [
  { titleKey: 'hallMonuments.yakslapperTitle', fallbackTitle: 'Yakslapper', nameSource: { type: 'achievement', id: 288 }, descriptionKey: 'hallMonuments.yakslapper', fallbackDescription: 'Destroy 600 enemy supply caravans (lifetime) to complete tier 3 of Yakslapper, then visit the Record Keeper at the Eye of the North.', href: 'https://wiki.guildwars2.com/wiki/World_vs._World_(achievements)#achievement288', progress: { type: 'achievement', id: 288, target: 600, completionVerified: false } },
];

const objectiveCategories = [
  { labelKey: 'hallMonuments.pve', fallbackLabel: 'PvE', Icon: Compass, accent: 'border-sky-400/20 bg-sky-400/10 text-sky-200', objectives: pveObjectives },
  { labelKey: 'hallMonuments.pvp', fallbackLabel: 'PvP', Icon: Swords, accent: 'border-fuchsia-400/20 bg-fuchsia-400/10 text-fuchsia-200', objectives: [] },
  { labelKey: 'hallMonuments.wvw', fallbackLabel: 'WvW', Icon: Shield, accent: 'border-amber-400/20 bg-amber-400/10 text-amber-200', objectives: wvwObjectives },
];

const panel = 'rounded-2xl border border-white/10 bg-slate-900/70 shadow-xl shadow-black/10 backdrop-blur';

export default function HallOfMonumentsPage() {
  const { t, lang } = useI18n();
  const { user, isLoading: authLoading } = useAuth();
  const [accountProgress, setAccountProgress] = useState<AccountProgress | null>(null);
  const [progressStatus, setProgressStatus] = useState<ProgressStatus>('loading');
  usePageTitle('hallMonuments.title', 'Hall of Monuments');

  useEffect(() => {
    let active = true;
    setAccountProgress(null);
    setProgressStatus('loading');

    if (authLoading) return () => { active = false; };
    if (!user?.id) {
      setProgressStatus('signIn');
      return () => { active = false; };
    }
    const userId = user.id;

    async function loadProgress() {
      try {
        const apiKey = await fetchUserGw2ApiKey(userId);
        if (!active) return;
        if (!apiKey) {
          setProgressStatus('noApiKey');
          return;
        }

        const results = await Promise.allSettled([
          getAccountJson<AccountAchievement[]>('/account/achievements', apiKey),
          getAccountJson<Gw2AccountProgress>('/account', apiKey),
          getUnlockedMiniatures(apiKey),
          getAccountJson<LegendaryArmoryEntry[]>('/account/legendaryarmory', apiKey),
        ]);
        if (!active) return;

        let hasErrors = false;
        for (const result of results) {
          if (result.status === 'rejected') {
            console.error('Error fetching Hall of Monuments progress:', result.reason);
            hasErrors = true;
          }
        }

        const [achievementsResult, accountResult, miniaturesResult, armoryResult] = results;
        const achievementData = achievementsResult.status === 'fulfilled' ? achievementsResult.value : null;
        const achievements = Array.isArray(achievementData) ? achievementData : null;
        const accountData = accountResult.status === 'fulfilled' ? accountResult.value : null;
        const dailyAp = typeof accountData?.daily_ap === 'number' && Number.isFinite(accountData.daily_ap)
          ? accountData.daily_ap
          : null;
        const monthlyAp = typeof accountData?.monthly_ap === 'number' && Number.isFinite(accountData.monthly_ap)
          ? accountData.monthly_ap
          : null;
        if (achievementsResult.status === 'fulfilled' && !achievements) {
          console.error('Unexpected GW2 account achievements response:', achievementData);
          hasErrors = true;
        }
        if (accountResult.status === 'fulfilled' && (dailyAp === null || monthlyAp === null)) {
          console.error('GW2 account response is missing daily_ap or monthly_ap:', accountData);
          hasErrors = true;
        }
        let definitions: AchievementDefinition[] | null = null;
        let titleDefinitions: TitleDefinition[] = [];
        try {
          titleDefinitions = await fetchGw2ByIds<TitleDefinition>('titles', [162, 163], `&lang=${lang}`);
        } catch (error) {
          console.error('Error fetching localized GW2 title names:', error);
        }
        const achievementIds = [...new Set([
          ...(achievements ?? [])
            .filter((achievement) => achievement.unlocked !== false
              && (achievement.done || (achievement.current ?? 0) > 0 || (achievement.repeated ?? 0) > 0))
            .map((achievement) => achievement.id),
          690,
          137,
          288,
          8826,
        ])];
        try {
          definitions = await fetchGw2ByIds<AchievementDefinition>('achievements', achievementIds, `&lang=${lang}`);
        } catch (error) {
          console.error('Error fetching GW2 achievement definitions:', error);
          hasErrors = true;
        }
        const achievementMap = new Map((achievements ?? [])
          .filter((achievement) => achievement && Number.isInteger(achievement.id) && typeof achievement.done === 'boolean')
          .map((achievement) => [achievement.id, achievement]));
        const maxMap = new Map((definitions ?? [])
          .filter((definition) => definition && Number.isInteger(definition.id) && Array.isArray(definition.tiers))
          .map((definition) => [
          definition.id,
          definition.tiers[definition.tiers.length - 1]?.count,
          ]));
        const achievementProgress: AccountProgress['achievements'] = {};
        const achievementPointsResult = achievements && definitions
          && dailyAp !== null && monthlyAp !== null
          ? calculateAchievementPoints(achievements, definitions, dailyAp, monthlyAp)
          : null;
        const achievementPoints = achievementPointsResult?.points ?? null;
        let hasPartialAchievementPoints = false;
        if (!achievementPointsResult?.complete) {
          console.error('GW2 achievement-point total is partial because some achievement data is unavailable.');
          hasPartialAchievementPoints = true;
        }

        if (achievements) {
          for (const id of [690, 137, 288, 8826]) {
            const progress = getAchievementProgress(achievementMap.get(id), maxMap.get(id));
            if (progress) achievementProgress[id] = progress;
          }
        }

        let legendaryWeapons: number | null = null;
        if (armoryResult.status === 'fulfilled') {
          const armory = Array.isArray(armoryResult.value) ? armoryResult.value : null;
          if (!armory) {
            console.error('Unexpected GW2 legendary armory response:', armoryResult.value);
            hasErrors = true;
          } else {
            const ids = [...new Set(armory
              .filter((item) => item && Number.isInteger(item.id) && item.id > 0)
              .map((item) => item.id))];
            try {
              const batches: number[][] = [];
              for (let index = 0; index < ids.length; index += 200) {
                batches.push(ids.slice(index, index + 200));
              }
              const items = (await Promise.all(batches.map(getItems))).flat();
              legendaryWeapons = new Set(
                items
                  .filter((item) => item.type === 'Weapon' && item.rarity === 'Legendary')
                  .map((item) => item.id),
              ).size;
            } catch (error) {
              console.error('Error fetching legendary weapon metadata:', error);
              hasErrors = true;
            }
          }
        }

        let miniatures: number | null = null;
        if (miniaturesResult.status === 'fulfilled') {
          if (Array.isArray(miniaturesResult.value)) {
            miniatures = new Set(miniaturesResult.value.filter(Number.isInteger)).size;
          } else {
            console.error('Unexpected GW2 miniatures response:', miniaturesResult.value);
            hasErrors = true;
          }
        }

        if (!active) return;
        setAccountProgress({
          achievements: achievementProgress,
          achievementNames: Object.fromEntries((definitions ?? [])
            .filter((definition): definition is AchievementDefinition & { name: string } => typeof definition.name === 'string')
            .map((definition) => [definition.id, definition.name])),
          achievementPoints,
          titleNames: Object.fromEntries(titleDefinitions.map((title) => [title.id, title.name])),
          miniatures,
          legendaryWeapons,
        });
        setProgressStatus(hasErrors ? 'partial' : hasPartialAchievementPoints ? 'partialPoints' : 'ready');
      } catch (error) {
        console.error('Error loading Hall of Monuments progress:', error);
        if (active) setProgressStatus('error');
      }
    }

    void loadProgress();
    return () => { active = false; };
  }, [authLoading, lang, user?.id]);

  const progressMessage = {
    loading: t('hallMonuments.loadingProgress', 'Loading account progress...'),
    signIn: t('hallMonuments.signInProgress', 'Sign in to see progress from your GW2 account.'),
    noApiKey: t('hallMonuments.apiKeyProgress', 'Add an API key with account, progression, and unlocks permissions.'),
    ready: t('hallMonuments.progressSource', 'Progress is read from your linked GW2 account. Some objectives are not exposed by the API.'),
    partial: t('hallMonuments.partialProgress', 'Some progress could not be loaded. Check that the API key has account, progression, and unlocks permissions.'),
    partialPoints: t('hallMonuments.partialAchievementPoints', 'The achievement point total may be incomplete because some achievement data is unavailable from the GW2 API.'),
    error: t('hallMonuments.errorProgress', 'Could not load progress from the Guild Wars 2 API.'),
  }[progressStatus];

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-32 h-96 w-96 rounded-full bg-indigo-600/15 blur-3xl" />
        <div className="absolute -right-32 top-80 h-96 w-96 rounded-full bg-fuchsia-600/10 blur-3xl" />
      </div>
      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <header className="relative mb-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 px-6 py-9 shadow-2xl shadow-black/20 sm:px-10 sm:py-12">
          <div aria-hidden="true" className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/5 bg-white/[0.03]" />
          <div className="relative flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-amber-200">
                <Trophy className="h-4 w-4" aria-hidden="true" />
                {t('hallMonuments.title', 'Hall of Monuments')}
              </div>
              <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl xl:text-5xl">
                {t('hallMonuments.title', 'Hall of Monuments')}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                {t('hallMonuments.subtitle', 'Officially announced achievements and rewards.')}
              </p>
            </div>
            <div className="inline-flex w-fit items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-200 backdrop-blur">
              <CalendarDays className="h-5 w-5 shrink-0 text-indigo-300" aria-hidden="true" />
              <span>{t('hallMonuments.release', 'Announced for December 8, 2026')}</span>
            </div>
          </div>
        </header>

        <div className="mb-10">
          <section className={`${panel} flex items-start gap-4 p-5 sm:p-6`}>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-400/10 text-indigo-300">
              <Info className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-semibold text-white">{t('hallMonuments.overviewTitle', 'What is Hall of Monuments?')}</h2>
              <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-300">
                {t('hallMonuments.overview', 'Hall of Monuments is a new Guild Wars 2 feature that brings together achievements recognizing your account’s past accomplishments and new challenges. It also introduces an updated interface and a refreshed Eye of the North.')}
              </p>
            </div>
          </section>
        </div>

        <section className="mb-10">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-300/10 text-amber-200">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {t('hallMonuments.objectivesTitle', 'Official objectives')}
            </h2>
          </div>
          <div
            role={progressStatus === 'partial' || progressStatus === 'error' ? 'alert' : 'status'}
            className={`mb-4 flex flex-wrap items-center gap-3 rounded-xl border p-4 text-sm leading-6 ${
              progressStatus === 'partial' || progressStatus === 'error'
                ? 'border-amber-300/20 bg-amber-300/[0.07] text-amber-100/90'
                : 'border-indigo-300/15 bg-indigo-300/[0.05] text-slate-300'
            }`}
          >
            {progressStatus === 'loading'
              ? <LoaderCircle className="h-5 w-5 shrink-0 animate-spin text-indigo-300" aria-hidden="true" />
              : <Info className="h-5 w-5 shrink-0 text-indigo-300" aria-hidden="true" />}
            <p className="flex-1">{progressMessage}</p>
            {progressStatus === 'signIn' && (
              <a href="/login" className="font-semibold text-indigo-200 underline decoration-indigo-200/40 underline-offset-4">
                {t('miniatures.login', 'Sign in')}
              </a>
            )}
            {progressStatus === 'noApiKey' && (
              <a href="/profile" className="font-semibold text-indigo-200 underline decoration-indigo-200/40 underline-offset-4">
                {t('miniatures.profile', 'Profile')}
              </a>
            )}
          </div>
          <div className="space-y-4">
            {objectiveCategories.map((category) => {
              const Icon = category.Icon;
              return (
                <section key={category.labelKey} className={`${panel} p-4 sm:p-5`}>
                  <div className="mb-4 flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${category.accent}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      {t(category.labelKey, category.fallbackLabel)}
                    </h3>
                  </div>
                  {category.objectives.length ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {category.objectives.map((objective) => {
                        const progress = accountProgress && getObjectiveProgress(objective, accountProgress);
                        const nameSource = objective.nameSource;
                        const apiName = nameSource && (nameSource.type === 'achievement'
                          ? accountProgress?.achievementNames[nameSource.id]
                          : accountProgress?.titleNames[nameSource.id]);
                        const objectiveTitle = apiName ?? t(objective.titleKey, objective.fallbackTitle);
                        return (
                          <article key={objective.titleKey} className="group rounded-xl border border-white/[0.07] bg-slate-800/60 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300/30 hover:bg-slate-800 hover:shadow-lg hover:shadow-black/10">
                            <a
                              href={objective.href}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-start justify-between gap-3 font-semibold leading-5 text-slate-100 transition-colors group-hover:text-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                            >
                              {objectiveTitle}
                              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-indigo-300" aria-hidden="true" />
                            </a>
                            <p className="mt-2 text-sm leading-5 text-slate-400">
                              {t(objective.descriptionKey, objective.fallbackDescription)}
                            </p>
                            {progressStatus === 'loading' ? (
                              <div className="mt-4 h-2 animate-pulse rounded-full bg-slate-700" />
                            ) : progress ? (
                              <div className="mt-4">
                                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                                  <span className="font-medium tabular-nums text-slate-300">
                                    {progress.current.toLocaleString(lang)} / {progress.max.toLocaleString(lang)}
                                  </span>
                                  {progress.done && (
                                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                      {t('hallMonuments.progressComplete', 'Complete')}
                                    </span>
                                  )}
                                </div>
                                <progress
                                  value={progress.current}
                                  max={progress.max}
                                  aria-label={`${t('hallMonuments.progressLabel', 'Progress')}: ${progress.current} / ${progress.max}`}
                                  className="h-1.5 w-full overflow-hidden rounded-full accent-indigo-400"
                                />
                              </div>
                            ) : accountProgress ? (
                              <p className="mt-3 text-xs text-slate-500">
                                {t('hallMonuments.progressUnavailable', 'Progress is not available from the connected GW2 API for this objective.')}
                              </p>
                            ) : null}
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-dashed border-white/10 bg-slate-800/30 px-4 py-5 text-sm leading-6 text-slate-400">
                      {t('hallMonuments.pvpPending', 'No PvP objectives have been detailed in the available preview yet.')}
                    </p>
                  )}
                </section>
              );
            })}
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-slate-900/40 p-4 text-sm leading-6 text-slate-400">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <p>
              <span className="font-semibold text-slate-300">{t('hallMonuments.moreObjectives', 'Other previewed objectives')}:</span>{' '}
              {t('hallMonuments.moreObjectivesDesc', 'The preview also mentions unlocking a still-redacted number of wardrobe skins.')}
            </p>
          </div>
        </section>

        <section className="mb-10">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-fuchsia-300/20 bg-fuchsia-300/10 text-fuchsia-200">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {t('hallMonuments.rewardsTitle', 'Announced rewards')}
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <article className={`${panel} overflow-hidden p-5 sm:p-6`}>
              <div className="mb-4 inline-flex rounded-xl border border-amber-300/20 bg-amber-300/10 p-2.5 text-amber-200">
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-white">Guild Wars 2</h3>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {t('hallMonuments.rewardsGw2', 'Monument weapons, homestead decorations, and the Prismatic armor set. Progress banners will also be displayed at the updated Eye of the North.')}
              </p>
            </article>
            <article className={`${panel} overflow-hidden p-5 sm:p-6`}>
              <div className="mb-4 inline-flex rounded-xl border border-fuchsia-300/20 bg-fuchsia-300/10 p-2.5 text-fuchsia-200">
                <Award className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-white">Guild Wars 3</h3>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {t('hallMonuments.rewardsGw3', 'Cosmetic rewards such as armor sets, face paintings, and titles.')}
              </p>
            </article>
          </div>
        </section>

        <footer className={`${panel} flex flex-wrap gap-3 p-4`}>
          <a
            href="https://en-forum.guildwars2.com/topic/178849-gw2s-december-update-and-2027-plans/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-indigo-200 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          >
            {t('hallMonuments.officialSource', 'ArenaNet announcement')} <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href="https://wiki.guildwars2.com/wiki/Hall_of_Monuments"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-indigo-200 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          >
            {t('hallMonuments.wikiSource', 'Guild Wars 2 Wiki preview')} <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </footer>
      </div>
    </main>
  );
}
