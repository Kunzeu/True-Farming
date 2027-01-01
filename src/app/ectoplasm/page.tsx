'use client';
import dynamic from 'next/dynamic';
const Motion = dynamic(() => import('@/components/ectoplasm/EctoplasmMotion').then(m => m.default), { ssr: false });
import { useState, useEffect } from 'react';
import { 
  Table, 
  Layers, 
  TrendingUp, 
  BarChart3, 
  Info,
  Calculator,
  ArrowRight,
  ArrowLeftRight
} from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useI18n } from '@/contexts/I18nContext';
import Image from 'next/image';
import Link from 'next/link';
import EctoRecycleCompareTable from '@/components/ectoplasm/EctoRecycleCompareTable';

// IDs de los materiales
const MATERIAL_IDS = {
  ecto: 19721,
  dust: 24277,
  luckBlue: 45175,
  luckGreen: 45176,
  luckYellow: 45177,
  luckOrange: 45178,
  kitMaster: 23043,
  kitMystic: 23045,
  kitSilver: 67027,
};

const TABLE_DATA = [
  [8250, 15263, 60018, 3803, 368, 172],
  [1730, 3201, 12919, 737, 88, 30],
  [25000, 46250, 178616, 12158, 1231, 510],
  [15020, 27787, 107426, 7256, 741, 322],
  [15000, 27750, 107866, 7273, 672, 294],
  [15000, 27750, 107585, 7482, 659, 319],
  [20000, 36999, 142609, 9922, 925, 438],
];

const TOTALS = [100000, 185000, 717039, 48631, 4684, 2085];

const SAMPLE_COLS = [
  { key: 'ecto', id: MATERIAL_IDS.ecto, color: '' },
  { key: 'dust', id: MATERIAL_IDS.dust, color: 'text-blue-300' },
  { key: 'blueEssence', id: MATERIAL_IDS.luckBlue, color: 'text-blue-400' },
  { key: 'greenEssence', id: MATERIAL_IDS.luckGreen, color: 'text-green-400' },
  { key: 'yellowEssence', id: MATERIAL_IDS.luckYellow, color: 'text-yellow-500' },
  { key: 'orangeEssence', id: MATERIAL_IDS.luckOrange, color: 'text-orange-500' },
] as const;

export default function EctoplasmSalvagePage() {
  const { t, lang } = useI18n();
  usePageTitle(t('ectoplasm.title'), t('ectoplasm.title'));

  const [materialIcons, setMaterialIcons] = useState<Record<number, string>>({});
  const [materialNames, setMaterialNames] = useState<Record<number, string>>({});
  const [marketPrices, setMarketPrices] = useState<Record<number, { buy: number; sell: number }>>({});
  const [ectoCount, setEctoCount] = useState<number>(250);
  const [dustCount, setDustCount] = useState<number>(462);
  const [selectedKit, setSelectedKit] = useState<string>('silver'); // Default to Silver

  useEffect(() => {
    const fetchMaterialData = async () => {
      try {
        const itemIds = Object.values(MATERIAL_IDS).join(',');
        
        // Fetch Names and Icons
        const response = await fetch(`https://api.guildwars2.com/v2/items?ids=${itemIds}&lang=${lang}`);
        if (response.ok) {
          const items = await response.json();
          const icons: Record<number, string> = {};
          const names: Record<number, string> = {};
          items.forEach((item: any) => {
            icons[item.id] = item.icon;
            names[item.id] = item.name;
          });
          setMaterialIcons(icons);
          setMaterialNames(names);
        }

        // Fetch Market Prices
        const priceIds = [MATERIAL_IDS.ecto, MATERIAL_IDS.dust].join(',');
        const pricesResponse = await fetch(`https://api.guildwars2.com/v2/commerce/prices?ids=${priceIds}`);
        if (pricesResponse.ok) {
          const prices = await pricesResponse.json();
          const priceMap: Record<number, { buy: number; sell: number }> = {};
          prices.forEach((p: any) => {
            priceMap[p.id] = { buy: p.buys.unit_price, sell: p.sells.unit_price };
          });
          setMarketPrices(priceMap);
        }
      } catch (error) {
        console.error('Error fetching material data:', error);
      }
    };
    fetchMaterialData();
  }, [lang]);

  function formatPrice(copper: number) {
    if (!copper) return '...';
    const g = Math.floor(copper / 10000);
    const s = Math.floor((copper % 10000) / 100);
    const c = copper % 100;
    return (
      <span className="flex items-center gap-1">
        {g > 0 && <span className="text-amber-400">{g}g</span>}
        {s > 0 && <span className="text-slate-300">{s}s</span>}
        <span className="text-amber-600">{c}c</span>
      </span>
    );
  }

  function materialismIcon(id: number) {
    return materialIcons[id] || null;
  }

  const KITS_INFO = {
    master: { price: 1536, charges: 25, itemId: MATERIAL_IDS.kitMaster },
    mystic: { price: 2624, charges: 250, itemId: MATERIAL_IDS.kitMystic },
    silver: { price: 60, charges: 1, itemId: MATERIAL_IDS.kitSilver },
  };

  // Calculadora: comparar (polvo * 1.85) a 90% vs ecto (precio mercado)
  const DUST_MULTIPLIER = 1.85;
  const COMMON_FACTOR = 0.9; // 90% aplicado al polvo según usuario
  
  const ectoPrice = marketPrices[MATERIAL_IDS.ecto]?.sell || 0;
  const dustPrice = marketPrices[MATERIAL_IDS.dust]?.sell || 0;

  const expectedDust = ectoCount * DUST_MULTIPLIER;
  
  // Valor de polvos generados por 1 solo Ecto
  const valuePerEcto = Math.floor(dustPrice * COMMON_FACTOR * DUST_MULTIPLIER);
  
  // Coste del reciclaje (Kits completos para consumibles, por uso para permanente)
  const kit = KITS_INFO[selectedKit as keyof typeof KITS_INFO];
  const totalKitCost = Math.ceil(ectoCount / kit.charges) * kit.price;
  const renderKitCost = (info: { price: number; charges: number }) => (
    <span className="inline-flex min-w-0 flex-wrap items-center justify-end gap-x-1">
      {formatPrice(info.price)}
      <span className="text-xs font-medium text-gray-400">
        {info.charges === 1
          ? t('ectoplasm.kits.perUse')
          : `/ ${info.charges} ${t('ectoplasm.kits.uses')}`}
      </span>
    </span>
  );

  const renderSampleCells = (values: number[], highlight = false) => (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
      {SAMPLE_COLS.map((col, i) => (
        <div key={col.key} className="flex min-w-0 items-center justify-between gap-2">
          <dt className={`flex min-w-0 items-center gap-1 ${col.color}`}>
            {materialIcons[col.id] && (
              <Image src={materialIcons[col.id]} alt="" width={16} height={16} className="shrink-0" />
            )}
            <span className="truncate">{t(`ectoplasm.table.${col.key}`)}</span>
          </dt>
          <dd className={`shrink-0 font-mono ${highlight ? 'font-black text-white' : i === 0 ? 'text-white' : 'text-gray-300'}`}>
            {values[i].toLocaleString('en-US')}
          </dd>
        </div>
      ))}
    </dl>
  );

  // Inversión y Retornos Totales:
  // 1) Con existencias (90% oportunidad / 90% intercambio)
  const totalInvestment = Math.floor(ectoCount * ectoPrice * COMMON_FACTOR);
  const totalReturns = Math.floor(expectedDust * dustPrice * COMMON_FACTOR);
  const totalProfit = totalReturns - totalInvestment - totalKitCost;

  // 2) Ya tienes los ectos (85% neto en ambos: vender polvo vs vender ectos)
  const TP_NET_FACTOR = 0.85;
  const ownedNetProfit =
    Math.floor(expectedDust * dustPrice * TP_NET_FACTOR) -
    Math.floor(ectoCount * ectoPrice * TP_NET_FACTOR) -
    totalKitCost;

  // 3) Al comprar en Trading Post (100% compra / 85% neto tras 15% comisión TP)
  const tpInvestment = Math.floor(ectoCount * ectoPrice);
  const tpReturns = Math.floor(expectedDust * dustPrice * TP_NET_FACTOR);
  const tpProfit = tpReturns - tpInvestment - totalKitCost;

  const ectosNeeded = Math.ceil(dustCount / DUST_MULTIPLIER);
  const reverseExpectedDust = ectosNeeded * DUST_MULTIPLIER;
  const reverseKitCost = Math.ceil(ectosNeeded / kit.charges) * kit.price;
  const reverseInvestment = Math.floor(ectosNeeded * ectoPrice * COMMON_FACTOR);
  const reverseReturns = Math.floor(reverseExpectedDust * dustPrice * COMMON_FACTOR);
  const reverseProfit = reverseReturns - reverseInvestment - reverseKitCost;

  return (
    <div className="flex min-h-screen min-w-0 flex-col overflow-x-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800">
      
      <main className="container mx-auto min-w-0 px-4 py-6 sm:py-12 flex-1">

        {/* Header Section */}
        <div className="mb-8 text-center sm:mb-16">
          <Motion
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4"
          >
            <div className="rounded-2xl border border-purple-500/20 bg-purple-500/10 p-2.5 sm:p-3">
              <Layers className="h-8 w-8 text-purple-400 sm:h-10 sm:w-10" />
            </div>
            <h1 className="min-w-0 text-2xl font-black tracking-tight text-white sm:text-4xl md:text-5xl">
              <span 
                className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent"
                style={{ WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
              >
                {t('ectoplasm.title')}
              </span>
            </h1>
          </Motion>
          <p className="mx-auto max-w-2xl px-1 text-sm font-medium text-gray-400 sm:text-xl">
            {t('ectoplasm.subtitle')}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {[
            { label: t('ectoplasm.table.ecto'), value: '100,000', icon: materialismIcon(MATERIAL_IDS.ecto), color: 'purple', subtitle: 'Tamaño de Muestra' },
            { label: t('ectoplasm.table.dust'), value: '185,000', icon: materialismIcon(MATERIAL_IDS.dust), color: 'blue', subtitle: '1.85 Media por Ecto' },
            { label: t('ectoplasm.totalLuck'), value: '772,439', icon: materialismIcon(MATERIAL_IDS.luckOrange), color: 'orange', subtitle: '7.72 Media por Ecto' },
          ].map((stat, i) => (
            <Motion
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * i }}
              className="flex items-center gap-3 rounded-2xl border border-slate-700/50 bg-slate-800/40 p-4 backdrop-blur-md transition-all hover:border-slate-600/50 group sm:gap-4 sm:p-6"
            >
              <div className={`shrink-0 rounded-xl p-3 sm:p-4 ${stat.color === 'orange' ? 'bg-amber-500/10' : stat.color === 'purple' ? 'bg-purple-500/10' : 'bg-blue-500/10'} group-hover:scale-110 transition-transform`}>
                {stat.icon ? (
                  <Image src={stat.icon} alt={stat.label} width={40} height={40} className="h-8 w-8 sm:h-10 sm:w-10" />
                ) : (
                  <TrendingUp className={`h-7 w-7 sm:h-8 sm:w-8 ${stat.color === 'orange' ? 'text-amber-400' : stat.color === 'purple' ? 'text-purple-400' : 'text-blue-400'}`} />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-widest text-gray-500 sm:text-sm">{stat.label}</p>
                <div className="flex flex-col">
                  <p className="text-2xl font-black text-white sm:text-3xl">{stat.value}</p>
                  <p className="mt-1 text-[11px] font-bold uppercase text-gray-500 sm:text-xs">{stat.subtitle}</p>
                </div>
              </div>
            </Motion>
          ))}
        </div>

        <EctoRecycleCompareTable
          className="mb-12"
          ectoSell={marketPrices[MATERIAL_IDS.ecto]?.sell}
          dustSell={marketPrices[MATERIAL_IDS.dust]?.sell}
          ectoIcon={materialIcons[MATERIAL_IDS.ecto]}
          dustIcon={materialIcons[MATERIAL_IDS.dust]}
        />

          {/* Profitability Analysis Section */}
          <Motion
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative mb-12 overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-800/60 p-4 shadow-2xl backdrop-blur-2xl sm:rounded-3xl sm:p-8"
          >          
          <div className="relative z-10 mb-6 text-center sm:mb-8">
            <h2 className="flex items-center justify-center gap-2 text-lg font-black uppercase tracking-tighter text-white sm:gap-3 sm:text-2xl">
              <Calculator className="h-5 w-5 shrink-0 text-blue-400 sm:h-6 sm:w-6" />
              {t('ectogamblingPage.stats')}
            </h2>
          </div>
          <div className="flex flex-col items-center gap-6 relative z-10 max-w-4xl mx-auto">
            <p className="text-xs font-black text-gray-500 uppercase tracking-widest">{t('ectoplasm.calc.fromEctos')}</p>
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/5 bg-slate-900/40 p-4 sm:gap-4 sm:p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{t('ectoplasm.calc.ectoQuantity')}</span>
                <div className="text-center w-full">
                  <input
                    type="number"
                    min={1}
                    value={ectoCount}
                    onChange={(e) => setEctoCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full text-center bg-transparent border border-slate-700/40 rounded-md px-3 py-2 text-white font-black"
                  />
                  <p className="text-xs text-gray-400 mt-2">{t('ectoplasm.calc.addQuantity')}</p>
                </div>
              </div>

              <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/5 bg-slate-900/40 p-4 sm:gap-4 sm:p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{t('ectoplasm.calc.selectKit')}</span>
                <div className="flex w-full min-w-0 items-center gap-2">
                  {materialIcons[kit.itemId] ? (
                    <Image src={materialIcons[kit.itemId]} alt="" width={32} height={32} className="shrink-0" />
                  ) : (
                    <span className="h-8 w-8 shrink-0 rounded bg-slate-700" />
                  )}
                  <select
                    value={selectedKit}
                    onChange={(e) => setSelectedKit(e.target.value)}
                    className="w-full min-w-0 cursor-pointer appearance-none rounded-md border border-slate-700/40 bg-slate-800 px-3 py-2 text-center font-bold text-white"
                  >
                    <option value="master">{t('ectoplasm.kits.master.name')}</option>
                    <option value="mystic">{t('ectoplasm.kits.mystic.name')}</option>
                    <option value="silver">{t('ectoplasm.kits.silver.name')}</option>
                  </select>
                </div>
                <div className="text-center text-xs text-gray-400">
                  {renderKitCost(kit)}
                </div>
              </div>

              <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/5 bg-slate-900/40 p-4 sm:gap-4 sm:p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{t('ectoplasm.calc.dustValueSell')}</span>
                <div className="text-center font-mono text-white text-xl">{formatPrice(dustPrice)}</div>
                {materialIcons[MATERIAL_IDS.dust] && <Image src={materialIcons[MATERIAL_IDS.dust]} alt="Polvo" width={48} height={48} />}
              </div>
            </div>

            <div className="flex w-full flex-col gap-4 rounded-2xl border border-white/5 bg-slate-900/40 p-4 sm:p-6 md:flex-row md:items-center md:justify-between">
              <div className="text-center md:text-left">
                <p className="text-sm text-gray-400">{t('ectoplasm.calc.estimatedDust')}</p>
                <p className="text-2xl font-black text-white sm:text-3xl">{parseFloat(expectedDust.toFixed(2))} <span className="text-xs text-gray-400">{t('ectoplasm.table.dust')}</span></p>
                <p className="mt-2 flex flex-wrap items-center justify-center gap-1 text-xs text-gray-400 md:justify-start">{t('ectoplasm.calc.valuePerEcto')}: {formatPrice(valuePerEcto)}</p>
              </div>

              <div className="w-full space-y-2 md:w-auto md:min-w-[16rem]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase text-slate-500">{t('ectoplasm.calc.investment')}</span>
                  <span className="text-base font-black text-white sm:text-lg">{formatPrice(totalInvestment)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase text-blue-400">{t('ectoplasm.calc.returns')}</span>
                  <span className="text-base font-black text-blue-400 sm:text-lg">{formatPrice(totalReturns)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-bold uppercase text-slate-500">{t('ectoplasm.calc.kitCost')}</span>
                  <span className="inline-flex items-center text-sm font-mono text-slate-400">-{formatPrice(totalKitCost)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/5 pt-2">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    {t('ectoplasm.calc.profit')} (90% existencias)
                  </span>
                  <span className={`inline-flex flex-wrap items-center justify-end gap-1 text-xl font-black sm:text-2xl ${totalProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatPrice(Math.abs(totalProfit))}
                    {totalProfit < 0 ? ` (${t('ectoplasm.calc.loss')})` : ''}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/5 pt-2">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    {t('ectoplasm.calc.profit')} (Ya tienes ectos · 85% TP)
                  </span>
                  <span className={`inline-flex flex-wrap items-center justify-end gap-1 text-lg font-bold ${ownedNetProfit >= 0 ? 'text-sky-400' : 'text-red-400'}`}>
                    {formatPrice(Math.abs(ownedNetProfit))}
                    {ownedNetProfit < 0 ? ` (${t('ectoplasm.calc.loss')})` : ''}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/5 pt-2">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    {t('ectoplasm.calc.profit')} (TP 100% compra / 85% venta)
                  </span>
                  <span className={`inline-flex flex-wrap items-center justify-end gap-1 text-lg font-bold ${tpProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {formatPrice(Math.abs(tpProfit))}
                    {tpProfit < 0 ? ` (${t('ectoplasm.calc.loss')})` : ''}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400 pt-1">
                  Kit: {selectedKit} · Suerte (Essence of Luck) no incluida en el oro.
                </p>
              </div>
            </div>

            <div className="flex w-full items-center gap-3 py-2">
              <div className="h-px flex-1 bg-slate-700/50" />
              <span className="flex shrink-0 items-center gap-2 text-[10px] font-black uppercase tracking-widest text-purple-400 sm:text-xs">
                <ArrowLeftRight className="h-4 w-4" />
                {t('ectoplasm.calc.fromDust')}
              </span>
              <div className="h-px flex-1 bg-slate-700/50" />
            </div>

            <div className="grid w-full grid-cols-1 items-stretch gap-4 md:grid-cols-3">
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/5 bg-slate-900/40 p-4 sm:gap-4 sm:p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{t('ectoplasm.calc.dustQuantity')}</span>
                <div className="w-full text-center">
                  <input
                    type="number"
                    min={1}
                    value={dustCount}
                    onChange={(e) => setDustCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-md border border-slate-700/40 bg-transparent px-3 py-2 text-center font-black text-white"
                  />
                  <p className="mt-2 text-xs text-gray-400">{t('ectoplasm.calc.addDustQuantity')}</p>
                </div>
              </div>

              <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/5 bg-slate-900/40 p-4 sm:gap-4 sm:p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{t('ectoplasm.calc.selectKit')}</span>
                <div className="flex w-full min-w-0 items-center gap-2">
                  {materialIcons[kit.itemId] ? (
                    <Image src={materialIcons[kit.itemId]} alt="" width={32} height={32} className="shrink-0" />
                  ) : (
                    <span className="h-8 w-8 shrink-0 rounded bg-slate-700" />
                  )}
                  <select
                    value={selectedKit}
                    onChange={(e) => setSelectedKit(e.target.value)}
                    className="w-full min-w-0 cursor-pointer appearance-none rounded-md border border-slate-700/40 bg-slate-800 px-3 py-2 text-center font-bold text-white"
                  >
                    <option value="master">{t('ectoplasm.kits.master.name')}</option>
                    <option value="mystic">{t('ectoplasm.kits.mystic.name')}</option>
                    <option value="silver">{t('ectoplasm.kits.silver.name')}</option>
                  </select>
                </div>
                <div className="text-center text-xs text-gray-400">
                  {renderKitCost(kit)}
                </div>
              </div>

              <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/5 bg-slate-900/40 p-4 sm:gap-4 sm:p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{t('ectoplasm.calc.ectoValueSell')}</span>
                <div className="text-center font-mono text-xl text-white">{formatPrice(ectoPrice)}</div>
                {materialIcons[MATERIAL_IDS.ecto] && <Image src={materialIcons[MATERIAL_IDS.ecto]} alt="Ecto" width={48} height={48} />}
              </div>
            </div>

            <div className="flex w-full flex-col gap-4 rounded-2xl border border-white/5 bg-slate-900/40 p-4 sm:p-6 md:flex-row md:items-center md:justify-between">
              <div className="text-center md:text-left">
                <p className="text-sm text-gray-400">{t('ectoplasm.calc.requiredEctos')}</p>
                <p className="text-2xl font-black text-white sm:text-3xl">
                  {ectosNeeded.toLocaleString('en-US')}{' '}
                  <span className="text-xs text-gray-400">{t('ectoplasm.table.ecto')}</span>
                </p>
                <p className="mt-2 text-xs text-gray-400">
                  {t('ectoplasm.calc.actualDust')}: {parseFloat(reverseExpectedDust.toFixed(2))} {t('ectoplasm.table.dust')}
                </p>
              </div>

              <div className="w-full space-y-2 md:w-auto md:min-w-[16rem]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase text-slate-500">{t('ectoplasm.calc.investment')}</span>
                  <span className="text-base font-black text-white sm:text-lg">{formatPrice(reverseInvestment)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase text-blue-400">{t('ectoplasm.calc.returns')}</span>
                  <span className="text-base font-black text-blue-400 sm:text-lg">{formatPrice(reverseReturns)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-bold uppercase text-slate-500">{t('ectoplasm.calc.kitCost')}</span>
                  <span className="inline-flex items-center text-sm font-mono text-slate-400">-{formatPrice(reverseKitCost)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/5 pt-2">
                  <span className="text-xs font-bold uppercase text-slate-500">{t('ectoplasm.calc.profit')}</span>
                  <span className={`inline-flex flex-wrap items-center justify-end gap-1 text-xl font-black sm:text-2xl ${reverseProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatPrice(Math.abs(reverseProfit))}
                    {reverseProfit < 0 ? ` (${t('ectoplasm.calc.loss')})` : ''}
                  </span>
                </div>
              </div>
            </div>

            <div className="w-full text-center">
              <Link href="/conversion-guide" className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-lg shadow hover:opacity-90 transition-opacity">
                {t('conversionGuidePage.sidebar.title')}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Profit Indicator */}
          <div className="mt-8 flex flex-col items-center">
             <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl max-w-lg text-center">
               <p className="text-xs text-gray-400 font-medium leading-relaxed italic">
                 {t('ectoplasm.calc.disclaimer')}
                 <span className="mt-1 block text-[10px] font-bold uppercase tracking-widest text-blue-400 sm:text-xs">⚠️ {t('ectoplasm.calc.kitNote')}</span>
               </p>
             </div>
          </div>
        </Motion>

        {/* Market Analysis Mini-Header */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
           <Motion 
             initial={{ opacity: 0, x: -20 }}
             animate={{ opacity: 1, x: 0 }}
             className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-700/50 bg-slate-800/40 p-4"
           >
              <div className="flex min-w-0 items-center gap-3">
                {materialIcons[MATERIAL_IDS.ecto] && <Image src={materialIcons[MATERIAL_IDS.ecto]} alt="" width={32} height={32} className="shrink-0" />}
                <span className="truncate font-bold text-gray-300">{materialNames[MATERIAL_IDS.ecto] || 'Ecto'}</span>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="text-xs font-bold uppercase text-slate-500">TP (Venta)</span>
                <span className="font-mono">{formatPrice(marketPrices[MATERIAL_IDS.ecto]?.sell || 0)}</span>
              </div>
           </Motion>
           <Motion 
             initial={{ opacity: 0, x: 20 }}
             animate={{ opacity: 1, x: 0 }}
             className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-700/50 bg-slate-800/40 p-4"
           >
              <div className="flex min-w-0 items-center gap-3">
                {materialIcons[MATERIAL_IDS.dust] && <Image src={materialIcons[MATERIAL_IDS.dust]} alt="" width={32} height={32} className="shrink-0" />}
                <span className="truncate font-bold text-gray-300">{materialNames[MATERIAL_IDS.dust] || 'Polvo T6'}</span>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="text-xs font-bold uppercase text-slate-500">TP (Venta)</span>
                <span className="font-mono">{formatPrice(marketPrices[MATERIAL_IDS.dust]?.sell || 0)}</span>
                </div>
              </Motion>
        </div>

        {/* Salvage Kits Section */}
        <div className="mb-12">
          <Motion as="h3" 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6 flex items-center gap-3 text-xl font-bold text-white sm:text-2xl"
          >
            <BarChart3 className="w-6 h-6 text-purple-400" />
            {t('ectoplasm.kits.title')}
          </Motion>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { id: 'master', itemId: MATERIAL_IDS.kitMaster, color: 'yellow' },
              { id: 'mystic', itemId: MATERIAL_IDS.kitMystic, color: 'purple' },
              { id: 'silver', itemId: MATERIAL_IDS.kitSilver, color: 'slate' },
            ].map((card, i) => {
              const info = KITS_INFO[card.id as keyof typeof KITS_INFO];
              return (
              <Motion
                key={card.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i + 0.3 }}
                className="rounded-2xl border border-slate-700/50 bg-slate-800/40 p-4 transition-all hover:border-slate-600/50 sm:p-6"
              >
                <div className="mb-4 flex items-center gap-3 sm:gap-4">
                  <div className="shrink-0 rounded-xl bg-slate-900/50 p-2.5 sm:p-3">
                    {materialIcons[card.itemId] && <Image src={materialIcons[card.itemId]} alt="" width={40} height={40} />}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-white">{t(`ectoplasm.kits.${card.id}.name`)}</h4>
                    <p className="text-xs font-medium uppercase text-gray-500">{t(`ectoplasm.kits.${card.id}.desc`)}</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex flex-col gap-1 rounded-lg border border-slate-700/30 bg-slate-900/30 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <span className="text-sm text-gray-400">{t('salvage.label.costPerUse')}</span>
                    <span className={`font-black ${card.color === 'yellow' ? 'text-yellow-400' : card.color === 'purple' ? 'text-purple-400' : 'text-gray-300'}`}>
                      {renderKitCost(info)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 rounded-lg border border-blue-500/10 bg-blue-500/5 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <span className="text-xs font-bold uppercase text-blue-400/80">{t('ectoplasm.kits.totalCost100k')}</span>
                    <span className="font-black italic text-white">
                      {formatPrice(Math.ceil(100000 / info.charges) * info.price)}
                    </span>
                  </div>
                </div>
                </Motion>
            );
            })}
          </div>
        </div>

        {/* Main Table Card */}
          <Motion
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-12 overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-800/50 shadow-2xl backdrop-blur-xl sm:rounded-3xl"
          >
          <div className="flex flex-col gap-2 border-b border-slate-700/50 bg-slate-800/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex min-w-0 items-center gap-3">
              <Table className="h-5 w-5 shrink-0 text-blue-400 sm:h-6 sm:w-6" />
              <h2 className="text-lg font-bold text-white sm:text-2xl">{t('ectoplasm.table.title')}</h2>
            </div>
            <div className="flex w-fit items-center gap-2 rounded-full border border-slate-700/50 bg-slate-900/50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 sm:text-xs">
              <Info className="h-3.5 w-3.5 shrink-0" />
              {t('ectoplasm.sampleData')}
            </div>
          </div>

          <div className="divide-y divide-slate-700/30 md:hidden">
            <div className="border-l-2 border-blue-500/40 bg-blue-500/5 px-4 py-3">
              <p className="mb-2 text-xs font-black uppercase italic tracking-tighter text-blue-400">
                {t('ectoplasm.table.totals')}
              </p>
              {renderSampleCells(TOTALS, true)}
            </div>
            {TABLE_DATA.map((row, rowIndex) => (
              <div key={rowIndex} className="px-4 py-3">
                <p className="mb-2 font-mono text-xs text-gray-500">#{rowIndex + 1}</p>
                {renderSampleCells(row)}
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-900/40">
                  <th className="w-24 border-b border-slate-700/50 px-8 py-5 text-sm font-black uppercase tracking-wider text-gray-400">#</th>
                  {SAMPLE_COLS.map((col) => (
                    <th
                      key={col.key}
                      className="border-b border-slate-700/50 px-6 py-5 text-sm font-black uppercase tracking-wider text-gray-400"
                    >
                      <div className={`flex items-center gap-2 ${col.color}`}>
                        {materialIcons[col.id] && (
                          <Image src={materialIcons[col.id]} alt="" width={20} height={20} />
                        )}
                        {t(`ectoplasm.table.${col.key}`)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/30">
                 <tr className="group border-b-2 border-blue-500/20 bg-blue-500/5 transition-colors hover:bg-blue-500/10">
                  <td className="px-8 py-5 font-black uppercase italic tracking-tighter text-blue-400">{t('ectoplasm.table.totals')}</td>
                  {TOTALS.map((total, idx) => (
                    <td key={idx} className="origin-left px-6 py-5 text-xl font-black text-white transition-transform group-hover:scale-105">
                      {total.toLocaleString('en-US')}
                    </td>
                  ))}
                </tr>

                {TABLE_DATA.map((row, rowIndex) => (
                  <tr key={rowIndex} className="transition-colors hover:bg-slate-700/20">
                    <td className="px-8 py-5 font-mono text-sm text-gray-500">{rowIndex + 1}</td>
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className={`px-6 py-5 font-medium ${cellIndex === 0 ? 'text-white' : 'text-gray-300'}`}>
                        {cell.toLocaleString('en-US')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Motion>

        {/* Info Card */}
          <Motion
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-8 flex items-start gap-3 rounded-2xl border border-blue-500/20 bg-blue-900/20 p-4 sm:mt-12 sm:gap-4 sm:p-6"
          >
          <div className="shrink-0 rounded-lg bg-blue-500/20 p-2">
            <Info className="h-5 w-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h4 className="mb-1 font-bold text-white">{t('ectoplasm.info.title')}</h4>
            <p className="text-sm leading-relaxed text-gray-400">
              {t('ectoplasm.info.content')}
            </p>
          </div>
        </Motion>
      </main>
    </div>
  );
}
