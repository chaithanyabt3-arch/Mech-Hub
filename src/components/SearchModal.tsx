import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, FileImage, FileSpreadsheet, FileText, Folder, Search, X } from 'lucide-react'
import { formatFileSize, type VaultFileRecord } from '../store/fileVaultDb'
import type { LearningSection } from '../types'
import { SectionIcon } from '../utils/icons'

interface SearchHit {
  id: string
  title: string
  subtitle: string
  sectionId: string | null
  subId: string | null
  kind: string
  icon?: LearningSection['icon']
  fileKind?: VaultFileRecord['kind']
}

interface SearchModalProps {
  open: boolean
  sections: LearningSection[]
  vaultFiles: VaultFileRecord[]
  onClose: () => void
  onNavigate: (sectionId: string | null, subId: string | null) => void
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  sections,
  vaultFiles,
  onClose,
  onNavigate,
}) => {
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

    // Index all uploaded Files Vault items
    for (const file of vaultFiles) {
      const ownerSec = sections.find((s) => s.id === file.sectionId)
      const ownerSub = ownerSec?.subSections.find((sub) => sub.id === file.subSectionId)
      const location = ownerSub
        ? `${ownerSec!.name} / ${ownerSub.name}`
        : ownerSec
          ? ownerSec.name
          : 'Home / Unassigned'
      out.push({
        id: `vf-${file.id}`,
        title: file.name,
        subtitle: `${location} · ${formatFileSize(file.size)}${file.extractedText ? ` · ${file.extractedText.slice(0, 80)}` : ''}`,
        sectionId: ownerSec?.id ?? null,
        subId: ownerSub?.id ?? null,
        kind: `FILE · ${file.kind.toUpperCase()}`,
        fileKind: file.kind,
      })
    }

    return out
  }, [sections, vaultFiles])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allHits.slice(0, 14)
    return allHits
      .filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.subtitle.toLowerCase().includes(q) ||
          h.kind.toLowerCase().includes(q)
      )
      .slice(0, 20)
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
            placeholder="Search sections, sub-sections, entries, PDFs, Word & image files..."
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
              Your workspace is empty. Create a section or upload a file first.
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
                  {hit.fileKind === 'image' ? (
                    <FileImage className="w-4 h-4 text-emerald-500" />
                  ) : hit.fileKind === 'docx' ? (
                    <FileSpreadsheet className="w-4 h-4 text-sky-500" />
                  ) : hit.fileKind === 'pdf' ? (
                    <FileText className="w-4 h-4 text-rose-500" />
                  ) : hit.icon ? (
                    <SectionIcon name={hit.icon} className="w-4 h-4 text-[var(--ui-accent)]" />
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
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[var(--ui-accent)] shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
