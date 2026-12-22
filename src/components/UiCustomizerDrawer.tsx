import React from 'react'
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react'

export type UiAccent = 'orange' | 'sky' | 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan'
export type UiBgPattern = 'grid' | 'dots' | 'clean'
export type UiRadius = 'sharp' | 'balanced' | 'rounded'
export type UiFontScale = 'compact' | 'normal' | 'large'
export type UiSidebarWidth = 'slim' | 'normal' | 'wide'
export type UiGearSpeed = 'off' | 'slow' | 'normal' | 'fast'

export interface UiPrefs {
  accent: UiAccent
  bgPattern: UiBgPattern
  radius: UiRadius
  fontScale: UiFontScale
  sidebarWidth: UiSidebarWidth
  gearSpeed: UiGearSpeed
}

export const DEFAULT_UI_PREFS: UiPrefs = {
  accent: 'orange',
  bgPattern: 'grid',
  radius: 'balanced',
  fontScale: 'normal',
  sidebarWidth: 'normal',
  gearSpeed: 'slow',
}

export const UI_ACCENT_HEX: Record<UiAccent, { primary: string; hover: string; label: string; swatch: string }> = {
  orange: { primary: '#f97316', hover: '#fb923c', label: 'Orange', swatch: 'bg-orange-500' },
  sky: { primary: '#0284c7', hover: '#38bdf8', label: 'Sky', swatch: 'bg-sky-600' },
  emerald: { primary: '#10b981', hover: '#34d399', label: 'Emerald', swatch: 'bg-emerald-500' },
  violet: { primary: '#7c3aed', hover: '#a78bfa', label: 'Violet', swatch: 'bg-violet-600' },
  amber: { primary: '#f59e0b', hover: '#fbbf24', label: 'Amber', swatch: 'bg-amber-500' },
  rose: { primary: '#e11d48', hover: '#fb7185', label: 'Rose', swatch: 'bg-rose-600' },
  cyan: { primary: '#06b6d4', hover: '#22d3ee', label: 'Cyan', swatch: 'bg-cyan-500' },
}

interface UiCustomizerDrawerProps {
  open: boolean
  theme: 'light' | 'dark'
  prefs: UiPrefs
  onToggleTheme: () => void
  onChangePrefs: (patch: Partial<UiPrefs>) => void
  onResetPrefs: () => void
  onClose: () => void
}

export const UiCustomizerDrawer: React.FC<UiCustomizerDrawerProps> = ({
  open,
  theme,
  prefs,
  onToggleTheme,
  onChangePrefs,
  onResetPrefs,
  onClose,
}) => {
  if (!open) return null

  const segBtn = (active: boolean) =>
    `flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
      active
        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent shadow-xs'
        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
    }`

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs" onClick={onClose}>
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-80 max-w-[90vw] h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[var(--ui-accent)]" />
            <h2 className="font-bold text-sm">Customize UI</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Theme */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-600 dark:text-slate-300">Theme Mode</div>
            <div className="flex gap-1.5">
              <button
                onClick={() => theme === 'dark' && onToggleTheme()}
                className={segBtn(theme === 'light')}
              >
                Light
              </button>
              <button
                onClick={() => theme === 'light' && onToggleTheme()}
                className={segBtn(theme === 'dark')}
              >
                Dark
              </button>
            </div>
          </div>

          {/* Primary Accent */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-600 dark:text-slate-300">Accent Color</div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(UI_ACCENT_HEX) as UiAccent[]).map((key) => {
                const a = UI_ACCENT_HEX[key]
                const active = prefs.accent === key
                return (
                  <button
                    key={key}
                    onClick={() => onChangePrefs({ accent: key })}
                    title={a.label}
                    className={`w-8 h-8 rounded-full ${a.swatch} transition cursor-pointer ${
                      active ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110' : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                )
              })}
            </div>
          </div>

          {/* Background Pattern */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-600 dark:text-slate-300">Canvas Background</div>
            <div className="flex gap-1.5">
              {(['grid', 'dots', 'clean'] as UiBgPattern[]).map((p) => (
                <button
                  key={p}
                  onClick={() => onChangePrefs({ bgPattern: p })}
                  className={segBtn(prefs.bgPattern === p)}
                >
                  {p === 'grid' ? 'Grid' : p === 'dots' ? 'Dots' : 'Clean'}
                </button>
              ))}
            </div>
          </div>

          {/* Font Scale */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-600 dark:text-slate-300">Text Size</div>
            <div className="flex gap-1.5">
              {([
                ['compact', 'Small'],
                ['normal', 'Normal'],
                ['large', 'Large'],
              ] as [UiFontScale, string][]).map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => onChangePrefs({ fontScale: val })}
                  className={segBtn(prefs.fontScale === val)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Sidebar Width */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-600 dark:text-slate-300">Sidebar Width</div>
            <div className="flex gap-1.5">
              {([
                ['slim', 'Slim'],
                ['normal', 'Normal'],
                ['wide', 'Wide'],
              ] as [UiSidebarWidth, string][]).map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => onChangePrefs({ sidebarWidth: val })}
                  className={segBtn(prefs.sidebarWidth === val)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Gear Rotation Speed */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-600 dark:text-slate-300">Gear Animation</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['off', 'slow', 'normal', 'fast'] as UiGearSpeed[]).map((spd) => (
                <button
                  key={spd}
                  onClick={() => onChangePrefs({ gearSpeed: spd })}
                  className={segBtn(prefs.gearSpeed === spd)}
                >
                  {spd.charAt(0).toUpperCase() + spd.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Corner Radius */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-600 dark:text-slate-300">Card Corners</div>
            <div className="flex gap-1.5">
              {([
                ['sharp', 'Sharp'],
                ['balanced', 'Balanced'],
                ['rounded', 'Rounded'],
              ] as [UiRadius, string][]).map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => onChangePrefs({ radius: val })}
                  className={segBtn(prefs.radius === val)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">Saved automatically</span>
          <button
            onClick={onResetPrefs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset UI
          </button>
        </div>
      </aside>
    </div>
  )
}
