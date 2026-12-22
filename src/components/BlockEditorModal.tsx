import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  FileText,
  Image as ImageIcon,
  Link2,
  Plus,
  Sigma,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { createId } from '../store/useWorkspaceStore'
import type { BlockPart, BlockType, ContentBlock } from '../types'
import { compressImageFile } from '../utils/imageUtils'

interface BlockEditorModalProps {
  open: boolean
  initialType?: BlockType
  editingBlock?: ContentBlock | null
  onClose: () => void
  onSave: (title: string, parts: BlockPart[]) => void
}

const PART_BUTTONS: {
  type: BlockType
  label: string
  icon: React.ComponentType<{ className?: string }>
  badgeClass: string
}[] = [
  { type: 'note', label: 'Note', icon: FileText, badgeClass: 'text-slate-600 dark:text-slate-300' },
  { type: 'formula', label: 'Formula', icon: Sigma, badgeClass: 'text-sky-600 dark:text-sky-400' },
  { type: 'checklist', label: 'Checklist', icon: CheckSquare, badgeClass: 'text-emerald-600 dark:text-emerald-400' },
  { type: 'image', label: 'Image', icon: ImageIcon, badgeClass: 'text-rose-600 dark:text-rose-400' },
  { type: 'link', label: 'Link', icon: Link2, badgeClass: 'text-violet-600 dark:text-violet-400' },
  { type: 'table', label: 'Table', icon: Table2, badgeClass: 'text-cyan-600 dark:text-cyan-400' },
]

function createEmptyPart(type: BlockType): BlockPart {
  const id = createId('prt')
  switch (type) {
    case 'note':
      return { id, type: 'note', data: { body: '' } }
    case 'formula':
      return { id, type: 'formula', data: { expression: '', variables: '' } }
    case 'checklist':
      return { id, type: 'checklist', data: { items: [{ id: createId('chk'), text: '', done: false }] } }
    case 'image':
      return { id, type: 'image', data: { src: '', caption: '', alt: '' } }
    case 'link':
      return { id, type: 'link', data: { url: '', description: '' } }
    case 'table':
      return { id, type: 'table', data: { headers: ['Column 1', 'Column 2', 'Column 3'], rows: [['', '', '']] } }
  }
}

export const BlockEditorModal: React.FC<BlockEditorModalProps> = ({
  open,
  initialType = 'note',
  editingBlock = null,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('')
  const [parts, setParts] = useState<BlockPart[]>([])
  const [error, setError] = useState<string | null>(null)
  const [uploadingPartId, setUploadingPartId] = useState<string | null>(null)
  const scrollEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (editingBlock) {
      setTitle(editingBlock.title)
      setParts(JSON.parse(JSON.stringify(editingBlock.parts)) as BlockPart[])
    } else {
      setTitle('')
      setParts([createEmptyPart(initialType)])
    }
  }, [open, editingBlock, initialType])

  if (!open) return null

  const appendPart = (type: BlockType) => {
    setParts((prev) => [...prev, createEmptyPart(type)])
    setError(null)
    setTimeout(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }, 30)
  }

  const updatePart = (partId: string, updater: (p: BlockPart) => BlockPart) => {
    setParts((prev) => prev.map((p) => (p.id === partId ? updater(p) : p)))
  }

  const movePart = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= parts.length) return
    setParts((prev) => {
      const next = [...prev]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return next
    })
  }

  const removePart = (partId: string) => {
    setParts((prev) => prev.filter((p) => p.id !== partId))
  }

  const handleImageFile = async (partId: string, file: File) => {
    try {
      setUploadingPartId(partId)
      setError(null)
      const dataUrl = await compressImageFile(file)
      updatePart(partId, (p) =>
        p.type === 'image' ? { ...p, data: { ...p.data, src: dataUrl, alt: p.data.alt || file.name } } : p
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.')
    } finally {
      setUploadingPartId(null)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (parts.length === 0) {
      setError('Add at least one block (Note, Formula, Checklist, Image, Link, or Table).')
      return
    }

    // Clean & filter empty parts gracefully
    const cleaned: BlockPart[] = []
    for (const part of parts) {
      if (part.type === 'note') {
        if (part.data.body.trim()) {
          cleaned.push({ ...part, data: { body: part.data.body } })
        }
      } else if (part.type === 'formula') {
        if (part.data.expression.trim()) {
          cleaned.push({
            ...part,
            data: { expression: part.data.expression.trim(), variables: part.data.variables.trim() },
          })
        }
      } else if (part.type === 'checklist') {
        const items = part.data.items.filter((i) => i.text.trim()).map((i) => ({ ...i, text: i.text.trim() }))
        if (items.length > 0) {
          cleaned.push({ ...part, data: { items } })
        }
      } else if (part.type === 'image') {
        if (part.data.src.trim()) {
          cleaned.push({
            ...part,
            data: {
              src: part.data.src.trim(),
              caption: part.data.caption.trim(),
              alt: part.data.alt.trim() || 'Uploaded image',
            },
          })
        }
      } else if (part.type === 'link') {
        if (part.data.url.trim()) {
          const url = /^https?:\/\//i.test(part.data.url.trim())
            ? part.data.url.trim()
            : `https://${part.data.url.trim()}`
          cleaned.push({ ...part, data: { url, description: part.data.description.trim() } })
        }
      } else if (part.type === 'table') {
        const headers = part.data.headers.map((h, i) => h.trim() || `Col ${i + 1}`)
        const rows = part.data.rows.filter((r) => r.some((c) => c.trim()))
        if (rows.length > 0) {
          cleaned.push({ ...part, data: { headers, rows } })
        }
      }
    }

    if (cleaned.length === 0) {
      setError('Please fill in at least one block before saving.')
      return
    }

    const fallbackTitle =
      PART_BUTTONS.find((b) => b.type === cleaned[0].type)?.label ?? 'Entry'
    onSave(title.trim() || fallbackTitle, cleaned)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="font-bold text-base">
              {editingBlock ? 'Edit Content Entry' : 'New Content Entry'}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Combine as many blocks as you need — Note, Formula, Checklist, Image, Link, or Table — and save once.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content Stack */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Entry Title */}
          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Entry Title <span className="text-slate-400 font-normal">(optional)</span>
            </span>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Beam Bending Notes, Project Assembly Steps, Pump Calculations..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-orange-500"
            />
          </label>

          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Stacked Block Editors */}
          {parts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
              No blocks added yet. Click any command button below to add content.
            </div>
          ) : (
            <div className="space-y-3.5">
              {parts.map((part, idx) => {
                const meta = PART_BUTTONS.find((b) => b.type === part.type)!
                const Icon = meta.icon
                return (
                  <div
                    key={part.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-950/40 p-4 space-y-3"
                  >
                    {/* Part Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className={`inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-bold ${meta.badgeClass}`}>
                        <Icon className="w-3.5 h-3.5" />
                        <span>{meta.label}</span>
                        <span className="text-slate-400 font-normal">#{idx + 1}</span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => movePart(idx, -1)}
                          disabled={idx === 0}
                          title="Move block up"
                          className="p-1 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePart(idx, 1)}
                          disabled={idx === parts.length - 1}
                          title="Move block down"
                          className="p-1 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removePart(part.id)}
                          title="Remove this block"
                          className="p-1 rounded-md text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* NOTE */}
                    {part.type === 'note' && (
                      <textarea
                        rows={4}
                        value={part.data.body}
                        onChange={(e) =>
                          updatePart(part.id, () => ({ ...part, data: { body: e.target.value } }))
                        }
                        placeholder="Write notes here (start a line with - for bullet points)..."
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-orange-500 resize-y"
                      />
                    )}

                    {/* FORMULA */}
                    {part.type === 'formula' && (
                      <div className="space-y-2.5">
                        <input
                          value={part.data.expression}
                          onChange={(e) =>
                            updatePart(part.id, () => ({
                              ...part,
                              data: { ...part.data, expression: e.target.value },
                            }))
                          }
                          placeholder="Equation (e.g., σ = M · y / I)"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 font-mono text-sm outline-none focus:border-sky-500"
                        />
                        <input
                          value={part.data.variables}
                          onChange={(e) =>
                            updatePart(part.id, () => ({
                              ...part,
                              data: { ...part.data, variables: e.target.value },
                            }))
                          }
                          placeholder="Variables & units (optional, e.g., σ in MPa, M in N·m)"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs outline-none focus:border-sky-500"
                        />
                      </div>
                    )}

                    {/* CHECKLIST */}
                    {part.type === 'checklist' && (
                      <div className="space-y-2">
                        {part.data.items.map((item, cIdx) => (
                          <div key={item.id} className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={item.done}
                              onChange={() =>
                                updatePart(part.id, () => ({
                                  ...part,
                                  data: {
                                    items: part.data.items.map((it, i) =>
                                      i === cIdx ? { ...it, done: !it.done } : it
                                    ),
                                  },
                                }))
                              }
                              className="w-4 h-4 accent-emerald-600 cursor-pointer shrink-0"
                            />
                            <input
                              value={item.text}
                              onChange={(e) =>
                                updatePart(part.id, () => ({
                                  ...part,
                                  data: {
                                    items: part.data.items.map((it, i) =>
                                      i === cIdx ? { ...it, text: e.target.value } : it
                                    ),
                                  },
                                }))
                              }
                              placeholder={`Step ${cIdx + 1}...`}
                              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
                            />
                            {part.data.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updatePart(part.id, () => ({
                                    ...part,
                                    data: { items: part.data.items.filter((_, i) => i !== cIdx) },
                                  }))
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updatePart(part.id, () => ({
                              ...part,
                              data: {
                                items: [...part.data.items, { id: createId('chk'), text: '', done: false }],
                              },
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add item
                        </button>
                      </div>
                    )}

                    {/* IMAGE */}
                    {part.type === 'image' && (
                      <div
                        className="space-y-2.5"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault()
                          const file = e.dataTransfer.files?.[0]
                          if (file) void handleImageFile(part.id, file)
                        }}
                        onPaste={(e) => {
                          const items = e.clipboardData?.items
                          if (!items) return
                          for (const it of items) {
                            if (it.type.startsWith('image/')) {
                              const f = it.getAsFile()
                              if (f) {
                                e.preventDefault()
                                void handleImageFile(part.id, f)
                              }
                              break
                            }
                          }
                        }}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer shrink-0">
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingPartId === part.id ? 'Processing...' : 'Upload Image'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (file) void handleImageFile(part.id, file)
                                e.target.value = ''
                              }}
                            />
                          </label>
                          <input
                            value={part.data.src.startsWith('data:') ? '' : part.data.src}
                            onChange={(e) =>
                              updatePart(part.id, () => ({
                                ...part,
                                data: { ...part.data, src: e.target.value },
                              }))
                            }
                            placeholder={
                              part.data.src.startsWith('data:')
                                ? 'Uploaded image attached (paste URL to replace)'
                                : 'Or paste image URL (https://...) or Ctrl+V image'
                            }
                            className="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono outline-none focus:border-rose-500"
                          />
                        </div>

                        {part.data.src ? (
                          <div className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 overflow-hidden">
                            <img
                              src={part.data.src}
                              alt={part.data.alt || 'Preview'}
                              className="max-h-56 w-auto mx-auto rounded-lg object-contain"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updatePart(part.id, () => ({
                                  ...part,
                                  data: { ...part.data, src: '' },
                                }))
                              }
                              title="Remove image"
                              className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-900/75 text-white hover:bg-rose-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-6 text-center text-xs text-slate-400">
                            Drag &amp; drop an image here, click <strong>Upload Image</strong>, paste with <kbd className="font-mono px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800">Ctrl+V</kbd>, or paste a URL
                          </div>
                        )}

                        <input
                          value={part.data.caption}
                          onChange={(e) =>
                            updatePart(part.id, () => ({
                              ...part,
                              data: { ...part.data, caption: e.target.value },
                            }))
                          }
                          placeholder="Image caption (optional)..."
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs outline-none focus:border-rose-500"
                        />
                      </div>
                    )}

                    {/* LINK */}
                    {part.type === 'link' && (
                      <div className="space-y-2">
                        <input
                          value={part.data.url}
                          onChange={(e) =>
                            updatePart(part.id, () => ({
                              ...part,
                              data: { ...part.data, url: e.target.value },
                            }))
                          }
                          placeholder="https://..."
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-mono outline-none focus:border-violet-500"
                        />
                        <input
                          value={part.data.description}
                          onChange={(e) =>
                            updatePart(part.id, () => ({
                              ...part,
                              data: { ...part.data, description: e.target.value },
                            }))
                          }
                          placeholder="Short description (optional)..."
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs outline-none focus:border-violet-500"
                        />
                      </div>
                    )}

                    {/* TABLE */}
                    {part.type === 'table' && (
                      <div className="space-y-2">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              updatePart(part.id, () => ({
                                ...part,
                                data: {
                                  headers: [...part.data.headers, `Col ${part.data.headers.length + 1}`],
                                  rows: part.data.rows.map((r) => [...r, '']),
                                },
                              }))
                            }
                            className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                          >
                            + Add Column
                          </button>
                        </div>
                        <div className="overflow-x-auto space-y-1.5 pb-1">
                          <div className="flex gap-1.5 min-w-max">
                            {part.data.headers.map((h, cIdx) => (
                              <div key={cIdx} className="flex items-center gap-1 w-32">
                                <input
                                  value={h}
                                  onChange={(e) =>
                                    updatePart(part.id, () => ({
                                      ...part,
                                      data: {
                                        ...part.data,
                                        headers: part.data.headers.map((x, i) =>
                                          i === cIdx ? e.target.value : x
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 px-2 py-1 text-xs font-bold outline-none"
                                />
                                {part.data.headers.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePart(part.id, () => ({
                                        ...part,
                                        data: {
                                          headers: part.data.headers.filter((_, i) => i !== cIdx),
                                          rows: part.data.rows.map((r) => r.filter((_, i) => i !== cIdx)),
                                        },
                                      }))
                                    }
                                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                          {part.data.rows.map((row, rIdx) => (
                            <div key={rIdx} className="flex items-center gap-1.5 min-w-max">
                              {row.map((cell, cIdx) => (
                                <input
                                  key={cIdx}
                                  value={cell}
                                  onChange={(e) =>
                                    updatePart(part.id, () => ({
                                      ...part,
                                      data: {
                                        ...part.data,
                                        rows: part.data.rows.map((r, ri) =>
                                          ri === rIdx
                                            ? r.map((c, ci) => (ci === cIdx ? e.target.value : c))
                                            : r
                                        ),
                                      },
                                    }))
                                  }
                                  placeholder="—"
                                  className="w-32 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs outline-none focus:border-cyan-500"
                                />
                              ))}
                              {part.data.rows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updatePart(part.id, () => ({
                                      ...part,
                                      data: {
                                        ...part.data,
                                        rows: part.data.rows.filter((_, i) => i !== rIdx),
                                      },
                                    }))
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updatePart(part.id, () => ({
                              ...part,
                              data: {
                                ...part.data,
                                rows: [...part.data.rows, part.data.headers.map(() => '')],
                              },
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add row
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Sticky Add-Another-Block Bar */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 flex flex-wrap items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add block:
          </span>
          {PART_BUTTONS.map((btn) => {
            const Icon = btn.icon
            return (
              <button
                key={btn.type}
                type="button"
                onClick={() => appendPart(btn.type)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 text-xs font-semibold transition cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5" />
                {btn.label}
              </button>
            )
          })}
        </div>

        {/* Footer Save Bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
          <span className="text-xs text-slate-400 font-mono">
            {parts.length} block{parts.length === 1 ? '' : 's'} in this entry
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-orange-500 hover:bg-orange-400 text-white shadow-sm cursor-pointer"
            >
              {editingBlock ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
