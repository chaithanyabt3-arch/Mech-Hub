import React from 'react'
import {
  Activity,
  BookOpen,
  CalendarCheck,
  Code2,
  Cog,
  Compass,
  Cpu,
  Flame,
  FolderKanban,
  Layers,
  ListChecks,
  Wrench,
} from 'lucide-react'
import type { AccentKey, SectionIconKey } from '../types'

export const SECTION_ICONS: Record<SectionIconKey, React.ComponentType<{ className?: string }>> = {
  book: BookOpen,
  folder: FolderKanban,
  wrench: Wrench,
  activity: Activity,
  list: ListChecks,
  calendar: CalendarCheck,
  cog: Cog,
  flame: Flame,
  code: Code2,
  layers: Layers,
  cpu: Cpu,
  compass: Compass,
}

export const ICON_KEYS = Object.keys(SECTION_ICONS) as SectionIconKey[]

export const ACCENT_STYLES: Record<
  AccentKey,
  { label: string; swatch: string; badgeBg: string; badgeText: string; ring: string; dot: string }
> = {
  orange: {
    label: 'Orange',
    swatch: 'bg-orange-500',
    badgeBg: 'bg-orange-500/12 dark:bg-orange-500/20',
    badgeText: 'text-orange-600 dark:text-orange-400',
    ring: 'border-orange-400 dark:border-orange-500',
    dot: 'bg-orange-500',
  },
  sky: {
    label: 'Sky',
    swatch: 'bg-sky-500',
    badgeBg: 'bg-sky-500/12 dark:bg-sky-500/20',
    badgeText: 'text-sky-600 dark:text-sky-400',
    ring: 'border-sky-400 dark:border-sky-500',
    dot: 'bg-sky-500',
  },
  emerald: {
    label: 'Emerald',
    swatch: 'bg-emerald-500',
    badgeBg: 'bg-emerald-500/12 dark:bg-emerald-500/20',
    badgeText: 'text-emerald-600 dark:text-emerald-400',
    ring: 'border-emerald-400 dark:border-emerald-500',
    dot: 'bg-emerald-500',
  },
  violet: {
    label: 'Violet',
    swatch: 'bg-violet-500',
    badgeBg: 'bg-violet-500/12 dark:bg-violet-500/20',
    badgeText: 'text-violet-600 dark:text-violet-400',
    ring: 'border-violet-400 dark:border-violet-500',
    dot: 'bg-violet-500',
  },
  amber: {
    label: 'Amber',
    swatch: 'bg-amber-500',
    badgeBg: 'bg-amber-500/12 dark:bg-amber-500/20',
    badgeText: 'text-amber-600 dark:text-amber-400',
    ring: 'border-amber-400 dark:border-amber-500',
    dot: 'bg-amber-500',
  },
  rose: {
    label: 'Rose',
    swatch: 'bg-rose-500',
    badgeBg: 'bg-rose-500/12 dark:bg-rose-500/20',
    badgeText: 'text-rose-600 dark:text-rose-400',
    ring: 'border-rose-400 dark:border-rose-500',
    dot: 'bg-rose-500',
  },
  cyan: {
    label: 'Cyan',
    swatch: 'bg-cyan-500',
    badgeBg: 'bg-cyan-500/12 dark:bg-cyan-500/20',
    badgeText: 'text-cyan-600 dark:text-cyan-400',
    ring: 'border-cyan-400 dark:border-cyan-500',
    dot: 'bg-cyan-500',
  },
  slate: {
    label: 'Slate',
    swatch: 'bg-slate-600',
    badgeBg: 'bg-slate-500/12 dark:bg-slate-500/25',
    badgeText: 'text-slate-700 dark:text-slate-300',
    ring: 'border-slate-400 dark:border-slate-500',
    dot: 'bg-slate-500',
  },
}

export const ACCENT_KEYS = Object.keys(ACCENT_STYLES) as AccentKey[]

export const SectionIcon: React.FC<{ name: SectionIconKey; className?: string }> = ({ name, className }) => {
  const Icon = SECTION_ICONS[name] ?? BookOpen
  return <Icon className={className} />
}
