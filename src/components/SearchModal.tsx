import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, FileText, Folder, Search, X } from 'lucide-react'
import type { LearningSection } from '../types'
import { SectionIcon } from '../utils/icons'

interface SearchHit {
  id: string
  title: string
  subtitle: string
  sectionId: string
  subId: string | null
  kind: string
  icon?: LearningSection['icon']
}

interface SearchModalProps {
  open: boolean
  sections: LearningSection[]
  onClose: () => void
  onNavigate: (sectionId: string, subId: string | null) => void
}

export const SearchModal: React.FC<SearchModalProps> = ({ open, sections, onClose, onNavigate }) => {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 40)
    }
  }, [open])

  const allHits = useMemo<SearchHit[]>(() => {
    const out: SearchHit[] = []
    for (const sec of sections) {
      out.push({
        id: `sec-${sec.id}`,
        title: sec.name,
        subtitle: sec.description || `${sec.subSections.length} sub-section(s)`,
        sectionId: sec.id,
        subId: null,
        kind: 'Section',
        icon: sec.icon,
      })
      for (const sub of sec.subSections) {
        out.push({
          id: `sub-${sub.id}`,
          title: sub.name,
          subtitle: `${sec.name} · ${sub.blocks.length} entry(ies)`,
          sectionId: sec.id,
          subId: sub.id,
          kind: 'Sub-Section',
          icon: sub.icon ?? 'file',
        })
        for (const blk of sub.blocks) {
          const textBits: string[] = []
          for (const p of blk.parts) {
            if (p.type === 'note' && p.data.body) textBits.push(p.data.body)
            if (p.type === 'formula' && p.data.expression) textBits.push(p.data.expression)
            if (p.type === 'image' && p.data.caption) textBits.push(p.data.caption)
            if (p.type === 'link' && p.data.url) textBits.push(p.data.url)
            if (p.type === 'checklist') textBits.push(p.data.items.map((i) => i.text).join(' '))
          }
          out.push({
            id: `blk-${blk.id}`,
            title: blk.title,
            subtitle: textBits.join(' · ') || `${sec.name} / ${sub.name}`,
            sectionId: sec.id,
            subId: sub.id,
            kind: blk.parts.length > 1 ? `${blk.parts.length} BLOCKS` : blk.parts[0]?.type.toUpperCase() ?? 'ENTRY',
          })
        }
      }
    }
    return out
  }, [sections])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allHits.slice(0, 12)
    return allHits
      .filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.subtitle.toLowerCase().includes(q) ||
          h.kind.toLowerCase().includes(q)
      )
      .slice(0, 16)
  }, [allHits, query])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 backdrop-blur-xs pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'Enter' && results[0]) {
                onNavigate(results[0].sectionId, results[0].subId)
                onClose()
              }
            }}
            placeholder="Search your sections, sub-sections, notes, formulas, images..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-0.5">
          {allHits.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Your workspace is empty. Create a section first to search your content.
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">No matches found for “{query}”.</div>
          ) : (
            results.map((hit) => (
              <button
                key={hit.id}
                onClick={() => {
                  onNavigate(hit.sectionId, hit.subId)
                  onClose()
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-slate-800/80 transition cursor-pointer group"
              >
                <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                  {hit.icon ? (
                    <SectionIcon name={hit.icon} className="w-4 h-4 text-orange-500" />
                  ) : hit.kind === 'Sub-Section' ? (
                    <Folder className="w-4 h-4 text-sky-500" />
                  ) : (
                    <FileText className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold truncate">{hit.title}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                      {hit.kind}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{hit.subtitle}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-orange-500 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
