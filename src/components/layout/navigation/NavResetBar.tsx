'use client';

import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, Clock, Star } from 'lucide-react';
import { useI18n } from '@/contexts/I18nContext';

interface NavResetBarProps {
  daily: string;
  weekly: string;
  special: string;
  compact?: boolean;
}

function TimerChip({
  icon: Icon,
  label,
  value,
  tone,
  title,
  compact,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  tone: 'sky' | 'violet' | 'amber';
  title: string;
  compact?: boolean;
}) {
  const tones = {
    sky: 'border-sky-500/25 bg-sky-500/10 text-sky-100',
    violet: 'border-violet-500/25 bg-violet-500/10 text-violet-100',
    amber: 'border-amber-500/25 bg-amber-500/10 text-amber-100',
  };

  return (
    <div
      title={title}
      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${tones[tone]} ${
        compact ? 'flex-col gap-1 px-1.5 py-2 text-center' : 'text-xs'
      }`}
    >
      <Icon className={compact ? 'h-3 w-3 shrink-0 opacity-80' : 'h-3.5 w-3.5 shrink-0 opacity-80'} />
      <span
        className={
          compact
            ? 'font-mono text-[10px] font-semibold tabular-nums leading-none'
            : 'min-w-[5.75rem] font-mono text-[11px] font-semibold tabular-nums sm:min-w-[6.25rem] sm:text-xs'
        }
      >
        {value}
      </span>
      {compact && <span className="text-[9px] uppercase tracking-wide opacity-70">{label}</span>}
    </div>
  );
}

export default function NavResetBar({ daily, weekly, special, compact }: NavResetBarProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (compact) {
    return (
      <div className="grid grid-cols-3 gap-1.5">
        <TimerChip
          icon={Clock}
          label={t('nav.daily', 'Daily')}
          value={daily}
          tone="sky"
          title={t('nav.dailyReset', 'Reset Daily')}
          compact
        />
        <TimerChip
          icon={Calendar}
          label={t('nav.weekly', 'Weekly')}
          value={weekly}
          tone="violet"
          title={t('nav.weeklyReset', 'Reset Weekly')}
          compact
        />
        <TimerChip
          icon={Star}
          label={t('nav.special', 'Special')}
          value={special}
          tone="amber"
          title={t('nav.specialEvent', "Wizard's Vault Reset")}
          compact
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative hidden shrink-0 xl:block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="true"
        title={t('nav.dailyReset', 'Reset Daily')}
        className="flex h-9 items-center gap-2 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <Clock className="h-3.5 w-3.5 shrink-0 opacity-80" />
        <span className="font-mono text-[11px] tabular-nums">{daily}</span>
        <ChevronDown className={`h-3.5 w-3.5 opacity-75 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 space-y-2 rounded-xl border border-white/10 bg-slate-900/95 p-3 shadow-xl backdrop-blur-md"
        >
          <TimerChip
            icon={Clock}
            label={t('nav.daily', 'Daily')}
            value={daily}
            tone="sky"
            title={t('nav.dailyReset', 'Reset Daily')}
          />
          <TimerChip
            icon={Calendar}
            label={t('nav.weekly', 'Weekly')}
            value={weekly}
            tone="violet"
            title={t('nav.weeklyReset', 'Reset Weekly')}
          />
          <TimerChip
            icon={Star}
            label={t('nav.special', 'Special')}
            value={special}
            tone="amber"
            title={t('nav.specialEvent', "Wizard's Vault Reset")}
          />
        </div>
      )}
    </div>
  );
}
