'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Copy,
  Check,
  CheckCircle2,
  Circle,
  Coins,
  Sparkles,
  RefreshCw,
  Wrench,
  ArrowRight,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/contexts/I18nContext';
import { usePageTitle } from '@/hooks/usePageTitle';
import { getMetaEventsStatus, type MetaEventStatus } from '@/lib/meta-events';

interface DailyStatusResponse {
  dailyCrafting: string[];
  homeNodes: string[];
  wizardsVaultDaily: {
    meta_progress_current?: number;
    meta_progress_complete?: number;
    meta_reward_claimed?: boolean;
    objectives?: Array<{
      id: number;
      title: string;
      progress_current: number;
      progress_complete: number;
      claimed: boolean;
    }>;
  } | null;
  wallet: Array<{ id: number; value: number }>;
}

const DAILY_CRAFTS = [
  { id: 'lump_of_mithrilium', label: 'Lump of Mithrillium' },
  { id: 'glob_of_elder_spirit_residue', label: 'Glob of Elder Spirit Residue' },
  { id: 'spool_of_silk_weaving_thread', label: 'Spool of Silk Weaving Thread' },
  { id: 'spool_of_thick_elonian_cord', label: 'Spool of Thick Elonian Cord' },
  { id: 'charged_quartz_crystal', label: 'Charged Quartz Crystal' },
];

function formatGold(copper: number): string {
  const gold = Math.floor(copper / 10000);
  const silver = Math.floor((copper % 10000) / 100);
  const c = copper % 100;
  return `${gold.toLocaleString()}g ${silver}s ${c}c`;
}

export default function FarmingToolsPage() {
  const { t } = useI18n();
  usePageTitle(t('toolsPage.title'), t('toolsPage.title'));
  const { user } = useAuth();

  const [now, setNow] = useState<Date>(() => new Date());
  const [copiedWp, setCopiedWp] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const [dailyStatus, setDailyStatus] = useState<DailyStatusResponse | null>(null);
  const [loadingDaily, setLoadingDaily] = useState(false);
  const [dailyError, setDailyError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const fetchDailyStatus = useCallback(async () => {
    if (!user?.id) return;
    setLoadingDaily(true);
    setDailyError(null);
    try {
      const res = await fetch(`/api/gw2/daily-status?user_id=${encodeURIComponent(user.id)}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || 'No se pudo cargar el estado diario');
      }
      const data = (await res.json()) as DailyStatusResponse;
      setDailyStatus(data);
    } catch (err) {
      setDailyError(err instanceof Error ? err.message : 'Error al consultar la API de GW2');
    } finally {
      setLoadingDaily(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) {
      fetchDailyStatus();
    }
  }, [user?.id, fetchDailyStatus]);

  const metaEvents: MetaEventStatus[] = useMemo(() => {
    const all = getMetaEventsStatus(now);
    if (categoryFilter === 'ALL') return all;
    return all.filter((ev) => ev.category === categoryFilter);
  }, [now, categoryFilter]);

  const walletMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const entry of dailyStatus?.wallet ?? []) {
      map.set(entry.id, entry.value);
    }
    return map;
  }, [dailyStatus]);

  const goldCopper = walletMap.get(1) ?? 0;
  const karma = walletMap.get(2) ?? 0;
  const laurels = walletMap.get(3) ?? 0;
  const spiritShards = walletMap.get(23) ?? 0;
  const unboundMagic = walletMap.get(32) ?? 0;
  const volatileMagic = walletMap.get(45) ?? 0;

  // Estimaciones conservadoras de conversión a oro
  const trophyShipments = Math.floor(volatileMagic / 250);
  const magicWarpedBundles = Math.floor(unboundMagic / 1250);
  const heavyCraftingBags = laurels;

  const handleCopyWp = async (wp: string) => {
    try {
      await navigator.clipboard.writeText(wp);
      setCopiedWp(wp);
      setTimeout(() => setCopiedWp(null), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white py-10 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">
              <Wrench className="w-8 h-8 text-emerald-400" />
              {t('toolsPage.title')}
            </h1>
            <p className="text-slate-300 mt-1">
              {t('toolsPage.subtitle')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/garden"
              className="px-4 py-2 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 text-sm font-medium"
            >
              {t('toolsPage.nav.gardens')}
            </Link>
            <Link
              href="/account/wallet"
              className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 text-sm font-medium"
            >
              {t('toolsPage.nav.wallet')}
            </Link>
            <Link
              href="/account/storage"
              className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 text-sm font-medium"
            >
              {t('toolsPage.nav.storage')}
            </Link>
          </div>
        </div>

        {/* Grid Principal */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Columna 1 y 2: Meta-Event Timers */}
          <div className="lg:col-span-2 bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                {t('toolsPage.meta.title')}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'Core', 'HoT', 'PoF', 'IBS', 'EoD'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      categoryFilter === cat
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {cat === 'ALL' ? t('toolsPage.meta.all') : cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {metaEvents.map((ev) => (
                <div
                  key={ev.id}
                  className={`rounded-xl p-4 border transition-colors ${
                    ev.isActive
                      ? 'bg-emerald-950/40 border-emerald-500/50'
                      : 'bg-slate-800/50 border-slate-700/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-700 text-slate-200">
                        {ev.category}
                      </span>
                      <h3 className="font-bold text-white mt-1.5">{ev.name}</h3>
                      <p className="text-xs text-slate-400">{ev.map}</p>
                    </div>
                    <div className="text-right">
                      {ev.isActive ? (
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          {t('toolsPage.meta.active')} · {ev.minutesRemaining}m
                        </span>
                      ) : (
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-700 text-slate-200">
                          {t('toolsPage.meta.inMinutes').replace('{minutes}', String(ev.minutesUntilStart))}
                        </span>
                      )}
                      <p className="text-[11px] text-slate-400 mt-1">{ev.nextStartUtc}</p>
                    </div>
                  </div>
                  <p className="text-xs text-amber-300/90 mb-3">{t(`toolsPage.meta.reward.${ev.id}`)}</p>
                  <div className="flex items-center justify-between bg-slate-900/80 rounded-lg px-3 py-2 border border-slate-700/60">
                    <code className="text-xs font-mono text-emerald-400">{ev.waypoint}</code>
                    <button
                      type="button"
                      onClick={() => handleCopyWp(ev.waypoint)}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                    >
                      {copiedWp === ev.waypoint ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedWp === ev.waypoint ? t('toolsPage.meta.copied') : t('toolsPage.meta.copyWp')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Columna 3: Checklist Diario + Billetera */}
          <div className="space-y-6">
            {/* Checklist Diario */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                  {t('toolsPage.daily.title')}
                </h2>
                {user?.id && (
                  <button
                    type="button"
                    onClick={fetchDailyStatus}
                    disabled={loadingDaily}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                    title={t('toolsPage.daily.refreshTitle')}
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingDaily ? 'animate-spin' : ''}`} />
                  </button>
                )}
              </div>

              {!user?.id ? (
                <div className="text-sm text-slate-300 space-y-3">
                  <p>{t('toolsPage.daily.loginPrompt')}</p>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
                  >
                    <KeyRound className="w-4 h-4" />
                    {t('toolsPage.daily.loginButton')}
                  </Link>
                </div>
              ) : dailyError ? (
                <p className="text-sm text-red-300">{dailyError}</p>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400 mb-2">{t('toolsPage.daily.crafts')}</p>
                    <div className="space-y-2">
                      {DAILY_CRAFTS.map((craft) => {
                        const done = dailyStatus?.dailyCrafting.includes(craft.id) ?? false;
                        return (
                          <div
                            key={craft.id}
                            className="flex items-center justify-between text-sm bg-slate-800/60 px-3 py-2 rounded-lg"
                          >
                            <span className={done ? 'text-slate-400 line-through' : 'text-white'}>
                              {t(`toolsPage.craft.${craft.id}`)}
                            </span>
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {dailyStatus?.wizardsVaultDaily && (
                    <div className="pt-2 border-t border-slate-800">
                      <p className="text-xs font-semibold uppercase text-slate-400 mb-1">{t('toolsPage.daily.vault')}</p>
                      <p className="text-sm text-emerald-300">
                        {t('toolsPage.daily.progress')}: {dailyStatus.wizardsVaultDaily.meta_progress_current ?? 0} /{' '}
                        {dailyStatus.wizardsVaultDaily.meta_progress_complete ?? 4}
                        {dailyStatus.wizardsVaultDaily.meta_reward_claimed ? ` ${t('toolsPage.daily.claimed')}` : ''}
                      </p>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-800 text-xs text-slate-400">
                    {t('toolsPage.daily.homeNodes')}{' '}
                    <span className="text-white font-semibold">{dailyStatus?.homeNodes.length ?? 0}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Conversor de Monedas */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
              <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
                <Coins className="w-5 h-5 text-amber-400" />
                {t('toolsPage.wallet.title')}
              </h2>
              {!user?.id ? (
                <p className="text-sm text-slate-400">{t('toolsPage.wallet.loginPrompt')}</p>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between bg-slate-800/60 px-3 py-2 rounded-lg">
                    <span className="text-slate-300">{t('toolsPage.wallet.currentGold')}</span>
                    <span className="font-semibold text-amber-300">{formatGold(goldCopper)}</span>
                  </div>
                  <div className="flex justify-between bg-slate-800/60 px-3 py-2 rounded-lg">
                    <span className="text-slate-300">Volatile Magic ({volatileMagic.toLocaleString()})</span>
                    <span className="font-semibold text-emerald-300">{trophyShipments} Trophy Shipments</span>
                  </div>
                  <div className="flex justify-between bg-slate-800/60 px-3 py-2 rounded-lg">
                    <span className="text-slate-300">Unbound Magic ({unboundMagic.toLocaleString()})</span>
                    <span className="font-semibold text-blue-300">{magicWarpedBundles} Bundles</span>
                  </div>
                  <div className="flex justify-between bg-slate-800/60 px-3 py-2 rounded-lg">
                    <span className="text-slate-300">Laurels ({laurels.toLocaleString()})</span>
                    <span className="font-semibold text-purple-300">{heavyCraftingBags} Heavy Bags</span>
                  </div>
                  <div className="flex justify-between bg-slate-800/60 px-3 py-2 rounded-lg">
                    <span className="text-slate-300">Spirit Shards / Karma</span>
                    <span className="font-semibold text-slate-200">
                      {spiritShards.toLocaleString()} / {karma.toLocaleString()}
                    </span>
                  </div>
                  <Link
                    href="/account/wallet"
                    className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 pt-1"
                  >
                    {t('toolsPage.wallet.viewFull')} <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
