import React, { useEffect, useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { AccentKey, SectionIconKey } from '../types'
import { ACCENT_KEYS, ACCENT_STYLES, ICON_KEYS, ICON_LABELS, SectionIcon } from '../utils/icons'

interface SectionModalProps {
  open: boolean
  mode: 'create-section' | 'edit-section' | 'create-sub' | 'edit-sub'
  initialName?: string
  initialDescription?: string
  initialIcon?: SectionIconKey
  initialAccent?: AccentKey
  parentSectionName?: string
  onClose: () => void
  onSave: (data: {
    name: string
    description: string
    icon: SectionIconKey
    accent: AccentKey
  }) => void
}

export const SectionModal: React.FC<SectionModalProps> = ({
  open,
  mode,
  initialName = '',
  initialDescription = '',
  initialIcon = 'cog',
  initialAccent = 'orange',
  parentSectionName,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initialName)
  const [description, setDescription] = useState(initialDescription)
  const [icon, setIcon] = useState<SectionIconKey>(initialIcon)
  const [accent, setAccent] = useState<AccentKey>(initialAccent)
  const [iconSearch, setIconSearch] = useState('')

  useEffect(() => {
    if (open) {
      setName(initialName)
      setDescription(initialDescription)
      setIcon(initialIcon)
      setAccent(initialAccent)
      setIconSearch('')
    }
  }, [open, initialName, initialDescription, initialIcon, initialAccent])

  const filteredIcons = useMemo(() => {
    const q = iconSearch.trim().toLowerCase()
    if (!q) return ICON_KEYS
    return ICON_KEYS.filter(
      (k) => k.toLowerCase().includes(q) || (ICON_LABELS[k] ?? '').toLowerCase().includes(q)
    )
  }, [iconSearch])

  if (!open) return null

  const isSection = mode === 'create-section' || mode === 'edit-section'
  const heading =
    mode === 'create-section'
      ? 'Create New Section'
      : mode === 'edit-section'
        ? 'Edit Section'
        : mode === 'create-sub'
          ? `Add Sub-Section${parentSectionName ? ` to “${parentSectionName}”` : ''}`
          : 'Edit Sub-Section'

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({ name, description, icon, accent })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-bold text-base truncate">{heading}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isSection ? 'Section Name' : 'Sub-Section Name'} <span className="text-rose-500">*</span>
            </span>
            <input
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                isSection
                  ? 'e.g., Mechanical Basics, Projects, Analysis...'
                  : 'e.g., Thermodynamics, Gear Design...'
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Description <span className="text-slate-400 font-normal">(optional)</span>
            </span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note about what belongs here..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-orange-500 resize-none"
            />
          </label>

          {/* Icon Picker — searchable, available for BOTH Sections & Sub-Sections */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Icon ({filteredIcons.length})
              </span>
              <span className="text-[10px] font-mono text-slate-400 truncate max-w-[190px]">
                {ICON_LABELS[icon] ?? icon}
              </span>
            </div>
            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={iconSearch}
                onChange={(e) => setIconSearch(e.target.value)}
                placeholder="Search: battery, GD&T, valve, welding, sheet metal..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs outline-none focus:border-orange-500"
              />
            </div>
            <div className="grid grid-cols-7 gap-1.5 max-h-44 overflow-y-auto pr-1">
              {filteredIcons.map((key) => {
                const active = icon === key
                return (
                  <button
                    key={key}
                    type="button"
                    title={ICON_LABELS[key] ?? key}
                    onClick={() => setIcon(key)}
                    className={`h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                      active
                        ? 'bg-slate-900 dark:bg-orange-500 text-white border-transparent shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-slate-400 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    <SectionIcon name={key} className="w-4 h-4" />
                  </button>
                )
              })}
              {filteredIcons.length === 0 && (
                <div className="col-span-7 py-4 text-center text-xs text-slate-400">
                  No icon matching &ldquo;{iconSearch}&rdquo;
                </div>
              )}
            </div>
          </div>

          {isSection && (
            <div>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-2">
                Color Accent
              </span>
              <div className="flex flex-wrap gap-2">
                {ACCENT_KEYS.map((key) => {
                  const st = ACCENT_STYLES[key]
                  const active = accent === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setAccent(key)}
                      title={st.label}
                      className={`w-7 h-7 rounded-full ${st.swatch} transition cursor-pointer ${
                        active
                          ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-white shadow-sm cursor-pointer"
          >
            {mode.startsWith('create') ? 'Create' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}
