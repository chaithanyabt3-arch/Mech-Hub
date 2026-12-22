import React, { useState } from 'react'
import {
  CheckCircle2,
  CheckSquare,
  Circle,
  FileText,
  HelpCircle,
  Link2,
  Pencil,
  Plus,
  Sigma,
  Table2,
  Trash2,
} from 'lucide-react'
import type { BlockType, ContentBlock, LearningSection, SubSection } from '../types'
import { BlockCard } from './BlockCard'

interface SubSectionViewProps {
  section: LearningSection
  subSection: SubSection
  onToggleComplete: () => void
  onEditSubSection: () => void
  onDeleteSubSection: () => void
  onAddBlock: (type: BlockType) => void
  onEditBlock: (block: ContentBlock) => void
  onDeleteBlock: (blockId: string) => void
  onMoveBlock: (blockId: string, dir: -1 | 1) => void
  onToggleChecklistItem: (blockId: string, itemId: string) => void
}

const ADD_BUTTONS: { type: BlockType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { type: 'note', label: 'Note', icon: FileText },
  { type: 'formula', label: 'Formula', icon: Sigma },
  { type: 'checklist', label: 'Checklist', icon: CheckSquare },
  { type: 'mcq', label: 'MCQ', icon: HelpCircle },
  { type: 'link', label: 'Link', icon: Link2 },
  { type: 'table', label: 'Table', icon: Table2 },
]

export const SubSectionView: React.FC<SubSectionViewProps> = ({
  section,
  subSection,
  onToggleComplete,
  onEditSubSection,
  onDeleteSubSection,
  onAddBlock,
  onEditBlock,
  onDeleteBlock,
  onMoveBlock,
  onToggleChecklistItem,
}) => {
  const [filterType, setFilterType] = useState<'all' | BlockType>('all')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const visibleBlocks = subSection.blocks.filter(
    (b) => filterType === 'all' || b.type === filterType
  )

  return (
    <div className="space-y-6">
      {/* Sub-Section Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              {section.name}
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight mt-0.5 break-words">{subSection.name}</h1>
            {subSection.description && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{subSection.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={onToggleComplete}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                subSection.completed
                  ? 'bg-emerald-500 text-white border-emerald-500'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              {subSection.completed ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Circle className="w-4 h-4" />
              )}
              {subSection.completed ? 'Completed' : 'Mark Complete'}
            </button>
            <button
              onClick={onEditSubSection}
              title="Rename / edit sub-section"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-600 cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
            {confirmDelete ? (
              <button
                onClick={onDeleteSubSection}
                onBlur={() => setConfirmDelete(false)}
                className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Delete
              </button>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                title="Delete sub-section"
                className="p-2 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Quick Add Content Toolbar */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add:
          </span>
          {ADD_BUTTONS.map((btn) => {
            const Icon = btn.icon
            return (
              <button
                key={btn.type}
                onClick={() => onAddBlock(btn.type)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 text-xs font-semibold transition cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5" />
                {btn.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Type Filter Pills (shown when user has content) */}
      {subSection.blocks.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filterType === 'all'
                ? 'bg-slate-900 dark:bg-orange-500 text-white'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            All ({subSection.blocks.length})
          </button>
          {ADD_BUTTONS.map((bt) => {
            const count = subSection.blocks.filter((b) => b.type === bt.type).length
            if (count === 0) return null
            return (
              <button
                key={bt.type}
                onClick={() => setFilterType(bt.type)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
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
      )}

      {/* Blocks List */}
      {subSection.blocks.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 py-14 px-6 text-center">
          <h2 className="font-bold text-base">Nothing here yet — start adding content</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Pick any block type above to add notes, formulas, interactive checklists, MCQs, resource links, or tables.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-5">
            {ADD_BUTTONS.map((btn) => {
              const Icon = btn.icon
              return (
                <button
                  key={btn.type}
                  onClick={() => onAddBlock(btn.type)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-orange-500 text-xs font-semibold transition cursor-pointer shadow-xs"
                >
                  <Icon className="w-3.5 h-3.5 text-orange-500" />
                  Add {btn.label}
                </button>
              )
            })}
          </div>
        </div>
      ) : visibleBlocks.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
          No blocks match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBlocks.map((blk) => {
            const realIndex = subSection.blocks.findIndex((b) => b.id === blk.id)
            return (
              <BlockCard
                key={blk.id}
                block={blk}
                isFirst={realIndex === 0}
                isLast={realIndex === subSection.blocks.length - 1}
                onEdit={() => onEditBlock(blk)}
                onDelete={() => onDeleteBlock(blk.id)}
                onMove={(dir) => onMoveBlock(blk.id, dir)}
                onToggleChecklistItem={(itemId) => onToggleChecklistItem(blk.id, itemId)}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
