import React, { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Pencil,
  Sigma,
  Square,
  Table2,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react'
import type { BlockPart, BlockType, ContentBlock } from '../types'

interface BlockCardProps {
  block: ContentBlock
  isFirst: boolean
  isLast: boolean
  expanded: boolean
  onToggleExpand: () => void
  onEdit: () => void
  onDelete: () => void
  onMove: (dir: -1 | 1) => void
  onToggleChecklistItem: (partId: string, itemId: string) => void
}

const TYPE_META: Record<
  BlockType,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  note: { label: 'Note', icon: FileText, color: 'text-slate-500 dark:text-slate-400' },
  formula: { label: 'Formula', icon: Sigma, color: 'text-sky-600 dark:text-sky-400' },
  checklist: { label: 'Checklist', icon: CheckSquare, color: 'text-emerald-600 dark:text-emerald-400' },
  image: { label: 'Image', icon: ImageIcon, color: 'text-rose-600 dark:text-rose-400' },
  link: { label: 'Link', icon: Link2, color: 'text-violet-600 dark:text-violet-400' },
  table: { label: 'Table', icon: Table2, color: 'text-cyan-600 dark:text-cyan-400' },
}

function getPreview(block: ContentBlock): string {
  for (const p of block.parts) {
    if (p.type === 'note' && p.data.body.trim()) {
      return p.data.body.replace(/\s+/g, ' ').trim()
    }
    if (p.type === 'formula' && p.data.expression.trim()) return p.data.expression.trim()
    if (p.type === 'checklist' && p.data.items.length > 0) {
      const done = p.data.items.filter((i) => i.done).length
      return `${done}/${p.data.items.length} done · ${p.data.items[0].text}`
    }
    if (p.type === 'link' && p.data.url.trim()) return p.data.url.trim()
    if (p.type === 'image') return p.data.caption || p.data.alt || 'Image'
    if (p.type === 'table') return `${p.data.rows.length} row(s)`
  }
  return ''
}

export const BlockCard: React.FC<BlockCardProps> = ({
  block,
  isFirst,
  isLast,
  expanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onMove,
  onToggleChecklistItem,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [lightboxSrc, setLightboxSrc] = useState<{ src: string; caption?: string } | null>(null)

  const uniqueTypes = Array.from(new Set(block.parts.map((p) => p.type)))
  const preview = getPreview(block)

  const renderPart = (part: BlockPart) => {
    if (part.type === 'note') {
      const lines = part.data.body.split('\n')
      return (
        <div className="space-y-1 text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
          {lines.map((line, i) => {
            if (line.trim().startsWith('- ') || line.trim().startsWith('• ')) {
              return (
                <div key={i} className="flex items-start gap-2 pl-0.5">
                  <span className="mt-1.5 w-1 h-1 rounded-full bg-orange-500 shrink-0" />
                  <span>{line.trim().slice(2)}</span>
                </div>
              )
            }
            if (!line.trim()) return <div key={i} className="h-0.5" />
            return <p key={i}>{line}</p>
          })}
        </div>
      )
    }

    if (part.type === 'formula') {
      return (
        <div className="rounded-lg border border-sky-200 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-500/10 px-3 py-2 space-y-0.5">
          <div className="font-mono text-sm font-bold text-sky-800 dark:text-sky-200 break-words">
            {part.data.expression}
          </div>
          {part.data.variables && (
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              {part.data.variables}
            </div>
          )}
        </div>
      )
    }

    if (part.type === 'checklist') {
      const doneCount = part.data.items.filter((i) => i.done).length
      const total = part.data.items.length
      const pct = total ? Math.round((doneCount / total) * 100) : 0
      return (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 tabular-nums">
              {doneCount}/{total}
            </span>
          </div>
          <div className="space-y-1">
            {part.data.items.map((item) => (
              <button
                key={item.id}
                onClick={() => onToggleChecklistItem(part.id, item.id)}
                className={`w-full flex items-start gap-2 text-left px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                  item.done
                    ? 'bg-emerald-50/60 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/25'
                    : 'bg-slate-50/60 dark:bg-slate-950/40 border-slate-200/80 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                {item.done ? (
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <span className={`text-xs sm:text-[13px] leading-snug ${item.done ? 'line-through text-slate-400' : ''}`}>
                  {item.text}
                </span>
              </button>
            ))}
          </div>
        </div>
      )
    }

    if (part.type === 'image') {
      return (
        <figure className="space-y-1">
          <div className="relative group/img inline-block max-w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 overflow-hidden">
            <img
              src={part.data.src}
              alt={part.data.alt || part.data.caption || block.title}
              onClick={() => setLightboxSrc({ src: part.data.src, caption: part.data.caption })}
              className="max-h-60 w-auto object-contain cursor-zoom-in"
            />
            <button
              onClick={() => setLightboxSrc({ src: part.data.src, caption: part.data.caption })}
              className="absolute bottom-1.5 right-1.5 p-1 rounded-md bg-slate-900/70 text-white opacity-0 group-hover/img:opacity-100 transition cursor-pointer"
              title="Zoom image"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
          {part.data.caption && (
            <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 italic">
              {part.data.caption}
            </figcaption>
          )}
        </figure>
      )
    }

    if (part.type === 'link') {
      return (
        <a
          href={part.data.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 rounded-lg border border-violet-200 dark:border-violet-500/30 bg-violet-50/60 dark:bg-violet-500/10 px-3 py-2 hover:border-violet-400 transition group/link"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-mono text-violet-700 dark:text-violet-300 truncate">
              {part.data.url}
            </div>
            {part.data.description && (
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{part.data.description}</p>
            )}
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-violet-500 shrink-0" />
        </a>
      )
    }

    if (part.type === 'table') {
      return (
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-[11px] text-slate-500">
              <tr>
                {part.data.headers.map((h, i) => (
                  <th key={i} className="px-2.5 py-1.5 font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {part.data.rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {cell || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }

    return null
  }

  return (
    <>
      <div className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition overflow-hidden">
        {/* Compact Header Bar (click to expand / collapse) */}
        <div className="flex items-center gap-2 px-3 py-2">
          <button
            onClick={onToggleExpand}
            className="flex-1 flex items-center gap-2 min-w-0 text-left cursor-pointer"
          >
            <span className="text-slate-400 shrink-0">
              {expanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </span>

            {/* Tiny type icons */}
            <div className="flex items-center gap-1 shrink-0">
              {uniqueTypes.map((t) => {
                const m = TYPE_META[t]
                const Icon = m.icon
                return (
                  <span key={t} title={m.label} className={m.color}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                )
              })}
            </div>

            <h3 className="font-semibold text-sm truncate shrink-0 max-w-[45%] sm:max-w-[50%]">
              {block.title}
            </h3>

            {!expanded && preview && (
              <span className="text-xs text-slate-400 truncate min-w-0 flex-1 hidden sm:inline">
                — {preview}
              </span>
            )}
          </button>

          {/* Compact Action Buttons */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              onClick={() => onMove(-1)}
              disabled={isFirst}
              title="Move up"
              className="p-1 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-20 cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              onClick={() => onMove(1)}
              disabled={isLast}
              title="Move down"
              className="p-1 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-20 cursor-pointer"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <button
              onClick={onEdit}
              title="Edit entry"
              className="p-1 rounded-md text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-500/15 cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
            </button>
            {confirmDelete ? (
              <button
                onClick={onDelete}
                onBlur={() => setConfirmDelete(false)}
                className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[10px] font-semibold cursor-pointer"
              >
                Delete?
              </button>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                title="Delete entry"
                className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Expandable Compact Body */}
        {expanded && (
          <div className="px-3.5 pb-3 pt-1.5 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
            {block.parts.map((part) => (
              <div key={part.id}>{renderPart(part)}</div>
            ))}
          </div>
        )}
      </div>

      {/* Image Lightbox Modal */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            onClick={() => setLightboxSrc(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-5xl max-h-[90vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxSrc.src}
              alt={lightboxSrc.caption || 'Full view'}
              className="max-w-full max-h-[82vh] rounded-xl object-contain shadow-2xl"
            />
            {lightboxSrc.caption && (
              <div className="text-sm text-slate-200 text-center">{lightboxSrc.caption}</div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
