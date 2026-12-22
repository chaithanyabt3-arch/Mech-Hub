import React, { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  FileText,
  HelpCircle,
  Link2,
  Pencil,
  RotateCcw,
  Sigma,
  Square,
  Table2,
  Trash2,
  XCircle,
} from 'lucide-react'
import type { ContentBlock } from '../types'

interface BlockCardProps {
  block: ContentBlock
  isFirst: boolean
  isLast: boolean
  onEdit: () => void
  onDelete: () => void
  onMove: (dir: -1 | 1) => void
  onToggleChecklistItem: (itemId: string) => void
}

const TYPE_META = {
  note: { label: 'Note', icon: FileText, color: 'text-slate-500 dark:text-slate-400' },
  formula: { label: 'Formula', icon: Sigma, color: 'text-sky-600 dark:text-sky-400' },
  checklist: { label: 'Checklist', icon: CheckSquare, color: 'text-emerald-600 dark:text-emerald-400' },
  mcq: { label: 'MCQ', icon: HelpCircle, color: 'text-amber-600 dark:text-amber-400' },
  link: { label: 'Link', icon: Link2, color: 'text-violet-600 dark:text-violet-400' },
  table: { label: 'Table', icon: Table2, color: 'text-cyan-600 dark:text-cyan-400' },
}

export const BlockCard: React.FC<BlockCardProps> = ({
  block,
  isFirst,
  isLast,
  onEdit,
  onDelete,
  onMove,
  onToggleChecklistItem,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [chosenOpt, setChosenOpt] = useState<number | null>(null)

  const meta = TYPE_META[block.type]
  const Icon = meta.icon

  const renderNoteBody = (body: string) => {
    if (!body.trim()) return <p className="text-sm italic text-slate-400">Empty note — click Edit to add text.</p>
    const lines = body.split('\n')
    return (
      <div className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
        {lines.map((line, i) => {
          if (line.trim().startsWith('- ') || line.trim().startsWith('• ')) {
            return (
              <div key={i} className="flex items-start gap-2.5 pl-1">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                <span>{line.trim().slice(2)}</span>
              </div>
            )
          }
          if (!line.trim()) return <div key={i} className="h-1.5" />
          return <p key={i}>{line}</p>
        })}
      </div>
    )
  }

  return (
    <div className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition space-y-3.5">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className={`inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold ${meta.color} mb-1`}>
            <Icon className="w-3.5 h-3.5" />
            {meta.label}
          </div>
          <h3 className="font-bold text-base leading-snug break-words">{block.title}</h3>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onMove(-1)}
            disabled={isFirst}
            title="Move up"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onMove(1)}
            disabled={isLast}
            title="Move down"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onEdit}
            title="Edit block"
            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-500/15 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          {confirmDelete ? (
            <button
              onClick={onDelete}
              onBlur={() => setConfirmDelete(false)}
              className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
            >
              Confirm
            </button>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              title="Delete block"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Block Body by Type */}
      {block.type === 'note' && renderNoteBody(block.data.body)}

      {block.type === 'formula' && (
        <div className="rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-500/10 p-4 space-y-1.5">
          <div className="font-mono text-base sm:text-lg font-bold text-sky-800 dark:text-sky-200 break-words">
            {block.data.expression}
          </div>
          {block.data.variables && (
            <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {block.data.variables}
            </div>
          )}
        </div>
      )}

      {block.type === 'checklist' && (() => {
        const doneCount = block.data.items.filter((i) => i.done).length
        const total = block.data.items.length
        const pct = total ? Math.round((doneCount / total) * 100) : 0
        return (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
                {doneCount}/{total}
              </span>
            </div>
            <div className="space-y-1.5">
              {block.data.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onToggleChecklistItem(item.id)}
                  className={`w-full flex items-start gap-2.5 text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                    item.done
                      ? 'bg-emerald-50/60 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/25'
                      : 'bg-slate-50/60 dark:bg-slate-950/40 border-slate-200/80 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  {item.done ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <span className={`text-sm ${item.done ? 'line-through text-slate-400' : ''}`}>
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )
      })()}

      {block.type === 'mcq' && (
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
            {block.data.question}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {block.data.options.map((opt, idx) => {
              const revealed = chosenOpt !== null
              const isPicked = chosenOpt === idx
              const isRight = idx === block.data.correctIndex
              let cls = 'border-slate-200 dark:border-slate-700 hover:border-orange-400 bg-slate-50/60 dark:bg-slate-950/40'
              if (revealed) {
                if (isRight) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15'
                else if (isPicked) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-500/15'
                else cls = 'border-slate-200 dark:border-slate-800 opacity-55'
              }
              return (
                <button
                  key={idx}
                  onClick={() => {
                    if (chosenOpt === null) setChosenOpt(idx)
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left text-sm transition cursor-pointer ${cls}`}
                >
                  <span className="font-mono text-xs font-bold opacity-60">{String.fromCharCode(65 + idx)}.</span>
                  <span className="flex-1">{opt}</span>
                  {revealed && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  {revealed && isPicked && !isRight && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                </button>
              )
            })}
          </div>
          {chosenOpt !== null && (
            <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs">
              <div className="text-slate-700 dark:text-slate-200 leading-relaxed flex-1">
                {block.data.explanation ? (
                  <>
                    <strong>Explanation: </strong>
                    {block.data.explanation}
                  </>
                ) : chosenOpt === block.data.correctIndex ? (
                  'Correct answer!'
                ) : (
                  `Correct answer is ${String.fromCharCode(65 + block.data.correctIndex)}.`
                )}
              </div>
              <button
                onClick={() => setChosenOpt(null)}
                className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 font-semibold hover:underline cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" /> Retry
              </button>
            </div>
          )}
        </div>
      )}

      {block.type === 'link' && (
        <a
          href={block.data.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start justify-between gap-3 rounded-xl border border-violet-200 dark:border-violet-500/30 bg-violet-50/60 dark:bg-violet-500/10 p-4 hover:border-violet-400 transition group/link"
        >
          <div className="min-w-0">
            <div className="text-xs font-mono text-violet-700 dark:text-violet-300 truncate">{block.data.url}</div>
            {block.data.description && (
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{block.data.description}</p>
            )}
          </div>
          <ExternalLink className="w-4 h-4 text-violet-500 shrink-0 mt-0.5 group-hover/link:translate-x-0.5 transition" />
        </a>
      )}

      {block.type === 'table' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs text-slate-500">
              <tr>
                {block.data.headers.map((h, i) => (
                  <th key={i} className="px-3.5 py-2 font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {block.data.rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3.5 py-2 text-xs text-slate-700 dark:text-slate-300">
                      {cell || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
