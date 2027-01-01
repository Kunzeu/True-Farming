export interface MetaEventDef {
  id: string;
  name: string;
  map: string;
  waypoint: string;
  category: 'Core' | 'HoT' | 'PoF' | 'IBS' | 'EoD';
  /** Intervalo en minutos desde 00:00 UTC */
  intervalMinutes: number;
  /** Offset en minutos desde 00:00 UTC */
  offsetMinutes: number;
  /** Duración aproximada en minutos */
  durationMinutes: number;
  rewardNote: string;
}

export const PROFITABLE_META_EVENTS: MetaEventDef[] = [
  {
    id: 'ley-line',
    name: 'Ley-Line Anomaly',
    map: 'Timberline / Iron Marches / Gendarran',
    waypoint: '[&BEICAAA=]',
    category: 'Core',
    intervalMinutes: 120,
    offsetMinutes: 20,
    durationMinutes: 15,
    rewardNote: 'Mystic Coin diaria + 50s',
  },
  {
    id: 'octovine',
    name: 'Battle in Tarir (Octovine)',
    map: 'Auric Basin',
    waypoint: '[&BN0HAAA=]',
    category: 'HoT',
    intervalMinutes: 120,
    offsetMinutes: 60,
    durationMinutes: 20,
    rewardNote: 'Grand Exalted Chests + Rares',
  },
  {
    id: 'chak-gerent',
    name: 'Chak Gerent',
    map: 'Tangled Depths',
    waypoint: '[&BPUHAAA=]',
    category: 'HoT',
    intervalMinutes: 120,
    offsetMinutes: 30,
    durationMinutes: 20,
    rewardNote: 'Chak Egg Sac chance + Amalgamated Gemstone',
  },
  {
    id: 'pinata',
    name: 'Casino Blitz (Choya Piñata)',
    map: 'Crystal Oasis',
    waypoint: '[&BLsKAAA=]',
    category: 'PoF',
    intervalMinutes: 120,
    offsetMinutes: 5,
    durationMinutes: 20,
    rewardNote: 'Confetti Infusion chance + Amalgamated Gemstone',
  },
  {
    id: 'dragonstorm',
    name: 'Dragonstorm (Public)',
    map: 'Eye of the North',
    waypoint: '[&BAkMAAA=]',
    category: 'IBS',
    intervalMinutes: 120,
    offsetMinutes: 60,
    durationMinutes: 20,
    rewardNote: '2g líquidos + Memories of Aurene',
  },
  {
    id: 'drakkar',
    name: 'Drakkar',
    map: 'Bjora Marches',
    waypoint: '[&BDkMAAA=]',
    category: 'IBS',
    intervalMinutes: 120,
    offsetMinutes: 65,
    durationMinutes: 20,
    rewardNote: 'Eternal Ice + Ascended Weapon chance',
  },
  {
    id: 'tequatl',
    name: 'Tequatl the Sunless',
    map: 'Sparkfly Fen',
    waypoint: '[&BNABAAA=]',
    category: 'Core',
    intervalMinutes: 180,
    offsetMinutes: 0,
    durationMinutes: 15,
    rewardNote: '2g + Karma + Ascended Hoard chance',
  },
  {
    id: 'dragon-stand',
    name: 'Dragon’s End (Soo-Won)',
    map: 'Dragon’s End',
    waypoint: '[&BKIMAAA=]',
    category: 'EoD',
    intervalMinutes: 120,
    offsetMinutes: 60,
    durationMinutes: 45,
    rewardNote: 'Antique Summoning Stone + Imperial Favor',
  },
];

export interface MetaEventStatus extends MetaEventDef {
  isActive: boolean;
  minutesUntilStart: number;
  minutesRemaining: number;
  nextStartUtc: string;
}

export function getMetaEventsStatus(now: Date = new Date()): MetaEventStatus[] {
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();

  return PROFITABLE_META_EVENTS.map((ev) => {
    const { intervalMinutes, offsetMinutes, durationMinutes } = ev;
    const cyclePos = ((utcMinutes - offsetMinutes) % intervalMinutes + intervalMinutes) % intervalMinutes;
    const isActive = cyclePos < durationMinutes;
    const minutesRemaining = isActive ? durationMinutes - cyclePos : 0;
    const minutesUntilStart = isActive ? 0 : intervalMinutes - cyclePos;

    const nextStart = new Date(now.getTime() + minutesUntilStart * 60_000);
    const nextStartUtc = `${String(nextStart.getUTCHours()).padStart(2, '0')}:${String(
      nextStart.getUTCMinutes()
    ).padStart(2, '0')} UTC`;

    return {
      ...ev,
      isActive,
      minutesUntilStart,
      minutesRemaining,
      nextStartUtc,
    };
  }).sort((a, b) => {
    if (a.isActive && !b.isActive) return -1;
    if (!a.isActive && b.isActive) return 1;
    return a.minutesUntilStart - b.minutesUntilStart;
  });
}
