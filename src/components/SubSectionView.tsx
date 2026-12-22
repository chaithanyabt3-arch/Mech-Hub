import React, { useMemo, useState } from 'react'
import {
  CheckSquare,
  ChevronsDownUp,
  ChevronsUpDown,
  FileText,
  Image as ImageIcon,
  Link2,
  Pencil,
  Plus,
  Search,
  Sigma,
  Table2,
  Trash2,
} from 'lucide-react'
import type { VaultFileRecord } from '../store/fileVaultDb'
import type { BlockType, ContentBlock, LearningSection, SubSection } from '../types'
import { ACCENT_STYLES, SectionIcon } from '../utils/icons'
import { BlockCard } from './BlockCard'
import { FileVaultSection } from './FileVaultSection'

interface SubSectionViewProps {
  section: LearningSection
  subSection: SubSection
  allSections: LearningSection[]
  vaultFiles: VaultFileRecord[]
  onSaveVaultFile: (rec: VaultFileRecord) => Promise<void>
  onDeleteVaultFile: (id: string) => Promise<void>
  onSendVaultFile: (
    file: VaultFileRecord,
    sectionId: string,
    subId?: string
  ) => void
  onOpenQuiz: () => void
  onEditSubSection: () => void
  onDeleteSubSection: () => void
  onAddBlock: (type: BlockType) => void
  onEditBlock: (block: ContentBlock) => void
  onDeleteBlock: (blockId: string) => void
  onMoveBlock: (blockId: string, dir: -1 | 1) => void
  onToggleChecklistItem: (blockId: string, partId: string, itemId: string) => void
}

const ADD_BUTTONS: { type: BlockType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { type: 'note', label: 'Note', icon: FileText },
  { type: 'formula', label: 'Formula', icon: Sigma },
  { type: 'checklist', label: 'Checklist', icon: CheckSquare },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'link', label: 'Link', icon: Link2 },
  { type: 'table', label: 'Table', icon: Table2 },
]

export const SubSectionView: React.FC<SubSectionViewProps> = ({
  section,
  subSection,
  allSections,
  vaultFiles,
  onSaveVaultFile,
  onDeleteVaultFile,
  onSendVaultFile,
  onOpenQuiz,
  onEditSubSection,
  onDeleteSubSection,
  onAddBlock,
  onEditBlock,
  onDeleteBlock,
  onMoveBlock,
  onToggleChecklistItem,
}) => {
  const [filterType, setFilterType] = useState<'all' | BlockType>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  const visibleBlocks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return subSection.blocks.filter((b) => {
      const typeMatch = filterType === 'all' || b.parts.some((p) => p.type === filterType)
      if (!typeMatch) return false
      if (!q) return true
      if (b.title.toLowerCase().includes(q)) return true
      return b.parts.some((p) => {
        if (p.type === 'note') return p.data.body.toLowerCase().includes(q)
        if (p.type === 'formula') {
          return (
            p.data.expression.toLowerCase().includes(q) ||
            p.data.variables.toLowerCase().includes(q)
          )
        }
        if (p.type === 'checklist') return p.data.items.some((i) => i.text.toLowerCase().includes(q))
        if (p.type === 'image') return p.data.caption.toLowerCase().includes(q)
        if (p.type === 'link') {
          return p.data.url.toLowerCase().includes(q) || p.data.description.toLowerCase().includes(q)
        }
        if (p.type === 'table') {
          return (
            p.data.headers.some((h) => h.toLowerCase().includes(q)) ||
            p.data.rows.some((r) => r.some((c) => c.toLowerCase().includes(q)))
          )
        }
        return false
      })
    })
  }, [subSection.blocks, filterType, searchQuery])

  const allExpanded =
    visibleBlocks.length > 0 && visibleBlocks.every((b) => !!expandedIds[b.id])

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedIds({})
    } else {
      const next: Record<string, boolean> = {}
      visibleBlocks.forEach((b) => {
        next[b.id] = true
      })
      setExpandedIds(next)
    }
  }

  return (
    <div className="space-y-3.5">
      {/* Compact Header + Quick Add Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`p-2 rounded-xl ${ACCENT_STYLES[section.accent].badgeBg} ${ACCENT_STYLES[section.accent].badgeText} shrink-0`}
            >
              <SectionIcon name={subSection.icon ?? 'file'} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                {section.name}
              </div>
              <h1 className="text-xl font-extrabold tracking-tight leading-tight break-words">
                {subSection.name}
              </h1>
              {subSection.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {subSection.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onEditSubSection}
              title="Rename / edit sub-section"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-600 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onDeleteSubSection}
              title="Delete sub-section"
              className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Add Content Toolbar */}
        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 mr-1 flex items-center gap-1">
            <Plus className="w-3 h-3" /> Add:
          </span>
          {ADD_BUTTONS.map((btn) => {
            const Icon = btn.icon
            return (
              <button
                key={btn.type}
                onClick={() => onAddBlock(btn.type)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 text-xs font-semibold transition cursor-pointer"
              >
                <Icon className="w-3 h-3" />
                {btn.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Collapsible Sub-Section Files Vault (with Upload File before Expand Files) */}
      <FileVaultSection
        files={vaultFiles}
        sectionId={section.id}
        subSectionId={subSection.id}
        title="Sub-Section Files Vault"
        sections={allSections}
        defaultExpanded={vaultFiles.length > 0}
        showUploadButton
        onSaveFile={onSaveVaultFile}
        onDeleteFile={onDeleteVaultFile}
        onSendToSubSection={onSendVaultFile}
        onOpenQuiz={onOpenQuiz}
      />

      {/* Search + Filter + Expand/Collapse All Bar (compact for 100s of entries) */}
      {subSection.blocks.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter entries..."
                className="w-44 sm:w-56 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-8 pr-2.5 py-1.5 text-xs outline-none focus:border-orange-400"
              />
            </div>

            <button
              onClick={() => setFilterType('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                filterType === 'all'
                  ? 'bg-slate-900 dark:bg-orange-500 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              All ({subSection.blocks.length})
            </button>
            {ADD_BUTTONS.map((bt) => {
              const count = subSection.blocks.filter((b) =>
                b.parts.some((p) => p.type === bt.type)
              ).length
              if (count === 0) return null
              return (
                <button
                  key={bt.type}
                  onClick={() => setFilterType(bt.type)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                    filterType === bt.type
                      ? 'bg-slate-900 dark:bg-orange-500 text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {bt.label} ({count})
                </button>
              )
            })}
          </div>

          <button
            onClick={toggleExpandAll}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-orange-400 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            {allExpanded ? (
              <>
                <ChevronsDownUp className="w-3.5 h-3.5" /> Collapse All
              </>
            ) : (
              <>
                <ChevronsUpDown className="w-3.5 h-3.5" /> Expand All
              </>
            )}
          </button>
        </div>
      )}

      {/* Entries List */}
      {subSection.blocks.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 py-12 px-6 text-center">
          <h2 className="font-bold text-sm">Nothing here yet — start adding content</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Add a single block or combine Note, Formula, Checklist, Image, Link, and Table together in one entry.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            {ADD_BUTTONS.map((btn) => {
              const Icon = btn.icon
              return (
                <button
                  key={btn.type}
                  onClick={() => onAddBlock(btn.type)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-orange-500 text-xs font-semibold transition cursor-pointer shadow-xs"
                >
                  <Icon className="w-3.5 h-3.5 text-orange-500" />
                  Add {btn.label}
                </button>
              )
            })}
          </div>
        </div>
      ) : visibleBlocks.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center text-xs text-slate-500">
          No entries match your filter.
        </div>
      ) : (
        <div className="space-y-1.5">
          {visibleBlocks.map((blk) => {
            const realIndex = subSection.blocks.findIndex((b) => b.id === blk.id)
            return (
              <BlockCard
                key={blk.id}
                block={blk}
                isFirst={realIndex === 0}
                isLast={realIndex === subSection.blocks.length - 1}
                expanded={!!expandedIds[blk.id]}
                onToggleExpand={() =>
                  setExpandedIds((prev) => ({ ...prev, [blk.id]: !prev[blk.id] }))
                }
                onEdit={() => onEditBlock(blk)}
                onDelete={() => onDeleteBlock(blk.id)}
                onMove={(dir) => onMoveBlock(blk.id, dir)}
                onToggleChecklistItem={(partId, itemId) =>
                  onToggleChecklistItem(blk.id, partId, itemId)
                }
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
