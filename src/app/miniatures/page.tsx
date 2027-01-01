'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Search } from 'lucide-react';
import SalvageCurrency from '@/components/salvage/SalvageCurrency';
import WikiItemLink from '@/components/ui/WikiItemLink';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/contexts/I18nContext';
import { useAccountGw2, AccountGw2Provider } from '@/hooks/useAccountGw2';
import { usePageTitle } from '@/hooks/usePageTitle';
import { getMiniatureCatalog, getMiniaturePrices, getMiniatureProgress, getUnlockedMiniatures } from '@/lib/gw2-api';
import type { GW2Miniature } from '@/lib/gw2-api';
import type { GW2Price } from '@/types/gw2';

type SortOrder = 'name' | 'buyAsc' | 'buyDesc' | 'sellAsc' | 'sellDesc';
type CollectionFilter = 'all' | 'locked';

function MiniaturesPage() {
  const { t, lang } = useI18n();
  const { user, isLoading: authLoading } = useAuth();
  const { apiKey, summary, loading: accountLoading } = useAccountGw2();
  usePageTitle('miniatures.title', 'Miniature Prices');
  const [items, setItems] = useState<GW2Miniature[]>([]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOrder>('buyAsc');
  const [collectionFilter, setCollectionFilter] = useState<CollectionFilter>('all');
  const [prices, setPrices] = useState<GW2Price[]>([]);
  const [ownedState, setOwnedState] = useState<{ userId: string; apiKey: string; ids: Set<number> } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [loadingOwned, setLoadingOwned] = useState(false);
  const [catalogError, setCatalogError] = useState(false);
  const [priceError, setPriceError] = useState(false);
  const [accountError, setAccountError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setCatalogError(false);
    setItems([]);
    getMiniatureCatalog(lang)
      .then((catalog) => {
        if (active) setItems(catalog);
      })
      .catch((error) => {
        console.error('Error fetching miniature catalog:', error);
        if (active) setCatalogError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [lang]);

  useEffect(() => {
    let active = true;
    setPrices([]);
    setPriceError(false);
    if (!items.length) {
      setLoadingPrices(false);
      return () => { active = false; };
    }
    setLoadingPrices(true);
    getMiniaturePrices(items.flatMap((mini) => mini.item ? [mini.item.id] : []))
      .then((data) => {
        if (active) setPrices(data);
      })
      .catch((error) => {
        console.error('Error fetching miniature prices:', error);
        if (active) {
          setPriceError(true);
          setSort('name');
        }
      })
      .finally(() => {
        if (active) setLoadingPrices(false);
      });
    return () => { active = false; };
  }, [items]);

  useEffect(() => {
    let active = true;
    setOwnedState(null);
    setAccountError(false);
    if (!apiKey || !user?.id || accountLoading) {
      setLoadingOwned(false);
      return () => { active = false; };
    }
    const userId = user.id;
    setLoadingOwned(true);
    getUnlockedMiniatures(apiKey)
      .then((ids) => {
        if (active) setOwnedState({ userId, apiKey, ids: new Set(ids) });
      })
      .catch((error) => {
        console.error('Error fetching unlocked miniatures:', error);
        if (active) setAccountError(true);
      })
      .finally(() => {
        if (active) setLoadingOwned(false);
      });
    return () => { active = false; };
  }, [apiKey, user?.id, accountLoading]);

  const pricesById = useMemo(() => new Map(prices.map((price) => [price.id, price])), [prices]);
  const owned = ownedState && !accountLoading && ownedState.userId === user?.id && ownedState.apiKey === apiKey
    ? ownedState.ids
    : null;
  const filtered = useMemo(() => {
    const text = query.trim().toLocaleLowerCase(lang);
    const value = (mini: GW2Miniature) => {
      const price = mini.item && pricesById.get(mini.item.id);
      const amount = sort.startsWith('buy') ? price?.buys.unit_price : price?.sells.unit_price;
      return amount && amount > 0 ? amount : null;
    };
    return items
      .filter((mini) => mini.name.toLocaleLowerCase(lang).includes(text))
      .filter((mini) => collectionFilter === 'all' || (owned && !owned.has(mini.id)))
      .sort((a, b) => {
        if (sort !== 'name') {
          const aPrice = value(a);
          const bPrice = value(b);
          if (aPrice === null && bPrice !== null) return 1;
          if (aPrice !== null && bPrice === null) return -1;
          if (aPrice !== null && bPrice !== null && aPrice !== bPrice) {
            return sort.endsWith('Asc') ? aPrice - bPrice : bPrice - aPrice;
          }
        }
        return a.name.localeCompare(b.name, lang);
      });
  }, [items, query, sort, pricesById, lang, collectionFilter, owned]);

  const { count: ownedCount, percent: percentage } = getMiniatureProgress(items, owned ?? new Set());

  return (
    <div className="min-h-screen bg-slate-900/50">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-white sm:text-4xl">{t('miniatures.title', 'Miniature Prices')}</h1>
          <p className="mt-3 text-sm text-zinc-400 sm:text-base">
            {t('miniatures.subtitle', 'Check Trading Post buy and sell prices for miniatures.')}
          </p>
        </div>

        <section className="mb-6 rounded-xl border border-slate-700 bg-slate-800 p-4" aria-label={t('miniatures.collection', 'Your collection')}>
          <h2 className="font-semibold text-white">{t('miniatures.collection', 'Your collection')}</h2>
          {authLoading || (user && accountLoading) || loadingOwned ? (
            <p className="mt-2 text-sm text-gray-400">{t('common.loading', 'Loading...')}</p>
          ) : !user ? (
            <p className="mt-2 text-sm text-gray-300">
              {t('miniatures.signIn', 'Sign in and add a GW2 API key to see your collection.')} <a href="/login" className="text-blue-400 underline">{t('miniatures.login', 'Sign in')}</a>
            </p>
          ) : !apiKey && summary && !summary.hasApiKey ? (
            <p className="mt-2 text-sm text-gray-300">
              {t('miniatures.addKey', 'Add a GW2 API key with account and unlocks permissions to see your collection.')} <a href="/profile" className="text-blue-400 underline">{t('miniatures.profile', 'Profile')}</a>
            </p>
          ) : !apiKey || accountError ? (
            <p role="alert" className="mt-2 text-sm text-red-400">{t('miniatures.accountError', 'Could not load your collection. Check that your API key has account and unlocks permissions.')}</p>
          ) : owned && !loading && !catalogError ? (
            <div className="mt-2">
              <p className="text-sm text-gray-300">
                {t('miniatures.progress', '{owned} / {total} unlocked ({percent}%)')
                  .replace('{owned}', String(ownedCount))
                  .replace('{total}', String(items.length))
                  .replace('{percent}', percentage.toLocaleString(lang, { maximumFractionDigits: 1 }))}
              </p>
              <progress className="mt-2 h-2 w-full" value={ownedCount} max={items.length || 1} aria-label={t('miniatures.collection', 'Your collection')} />
            </div>
          ) : null}
        </section>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={t('miniatures.search', 'Search miniatures by name...')}
              placeholder={t('miniatures.search', 'Search miniatures by name...')}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 pl-12 pr-4 text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <select
            value={collectionFilter}
            onChange={(event) => setCollectionFilter(event.target.value as CollectionFilter)}
            aria-label={t('miniatures.filter', 'Filter by')}
            disabled={!owned}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white disabled:opacity-50"
          >
            <option value="all">{t('miniatures.filterAll', 'All miniatures')}</option>
            <option value="locked">{t('miniatures.filterLocked', 'Not unlocked only')}</option>
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOrder)}
            aria-label={t('miniatures.sort', 'Sort by')}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white"
          >
            <option value="name">{t('miniatures.sortName', 'Name')}</option>
            <option value="buyAsc" disabled={loadingPrices || priceError}>{t('miniatures.buyAsc', 'Buy price: low to high')}</option>
            <option value="buyDesc" disabled={loadingPrices || priceError}>{t('miniatures.buyDesc', 'Buy price: high to low')}</option>
            <option value="sellAsc" disabled={loadingPrices || priceError}>{t('miniatures.sellAsc', 'Sell price: low to high')}</option>
            <option value="sellDesc" disabled={loadingPrices || priceError}>{t('miniatures.sellDesc', 'Sell price: high to low')}</option>
          </select>
        </div>

        <p className="mb-6 text-center text-xs text-gray-500">{t('miniatures.apiNotice', 'Some miniatures have incomplete data in the GW2 API.')}</p>
        {loading && <p className="text-center text-gray-400">{t('common.loading', 'Loading...')}</p>}
        {catalogError && <p role="alert" className="text-center text-red-400">{t('miniatures.error', 'Could not load data from the Guild Wars 2 API')}</p>}
        {!loading && !catalogError && filtered.length === 0 && (
          <p className="text-center text-gray-400">{t('miniatures.empty', 'No miniatures found')}</p>
        )}
        {loadingPrices && <p className="mb-4 text-center text-gray-400">{t('miniatures.loadingPrices', 'Loading Trading Post prices...')}</p>}
        {priceError && <p role="alert" className="mb-4 text-center text-red-400">{t('miniatures.error', 'Could not load data from the Guild Wars 2 API')}</p>}

        <div className="grid gap-3">
          {filtered.map((mini) => {
            const price = mini.item && pricesById.get(mini.item.id);
            const name = /^\(\(\d+\)\)$/.test(mini.name)
              ? t('miniatures.unknown', 'Unknown miniature #{id}').replace('{id}', String(mini.id))
              : mini.name;
            return (
              <div key={mini.id} className="flex flex-col gap-3 rounded-xl border border-slate-700 bg-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  {mini.icon ? (
                    <Image src={mini.icon} alt="" width={48} height={48} className="shrink-0 rounded-md bg-slate-900" />
                  ) : <div className="h-12 w-12 shrink-0 rounded-md bg-slate-700" />}
                  <div>
                    {mini.item ? (
                      <WikiItemLink name={name} itemId={mini.item.id} chatLink={mini.item.chat_link} className="font-medium text-white hover:text-blue-400">
                        {name}
                      </WikiItemLink>
                    ) : <span className="font-medium text-white">{name}</span>}
                    {owned && <p className={`text-xs ${owned.has(mini.id) ? 'text-green-400' : 'text-gray-400'}`}>
                      {owned.has(mini.id) ? t('miniatures.unlocked', 'Unlocked') : t('miniatures.locked', 'Not unlocked')}
                    </p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-6 text-sm sm:justify-end">
                  {loadingPrices ? (
                    <span className="text-gray-400">{t('common.loading', 'Loading...')}</span>
                  ) : priceError ? null : price ? (
                    <>
                      <div><span className="mr-2 text-gray-400">{t('miniatures.buy', 'Buy')}:</span>{price.buys.unit_price > 0 ? <SalvageCurrency copper={price.buys.unit_price} size="sm" /> : <span className="text-gray-400">—</span>}</div>
                      <div><span className="mr-2 text-gray-400">{t('miniatures.sell', 'Sell')}:</span>{price.sells.unit_price > 0 ? <SalvageCurrency copper={price.sells.unit_price} size="sm" /> : <span className="text-gray-400">—</span>}</div>
                    </>
                  ) : <span className="text-gray-400">{t('miniatures.unavailable', 'Price unavailable')}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}


export default function MiniaturesPageWithProvider() {
  return (
    <AccountGw2Provider>
      <MiniaturesPage />
    </AccountGw2Provider>
  );
}
