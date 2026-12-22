import React, { useEffect, useState } from 'react'
import {
  CheckSquare,
  FileText,
  HelpCircle,
  Link2,
  Plus,
  Sigma,
  Table2,
  Trash2,
  X,
} from 'lucide-react'
import { createId } from '../store/useWorkspaceStore'
import type { BlockPayload, BlockType, ChecklistItem, ContentBlock } from '../types'

interface BlockEditorModalProps {
  open: boolean
  initialType?: BlockType
  editingBlock?: ContentBlock | null
  onClose: () => void
  onSave: (title: string, payload: BlockPayload) => void
}

const BLOCK_TYPES: { id: BlockType; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
  { id: 'note', label: 'Note', icon: FileText, desc: 'Text, study notes, summaries' },
  { id: 'formula', label: 'Formula', icon: Sigma, desc: 'Equation + variable definitions' },
  { id: 'checklist', label: 'Checklist', icon: CheckSquare, desc: 'Interactive steps / tasks' },
  { id: 'mcq', label: 'MCQ Quiz', icon: HelpCircle, desc: 'Question, 4 options & answer' },
  { id: 'link', label: 'Resource Link', icon: Link2, desc: 'URL to videos, docs, PDFs' },
  { id: 'table', label: 'Table', icon: Table2, desc: 'BOM, specs, comparison rows' },
]

export const BlockEditorModal: React.FC<BlockEditorModalProps> = ({
  open,
  initialType = 'note',
  editingBlock = null,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<BlockType>(initialType)
  const [title, setTitle] = useState('')

  // Note
  const [noteBody, setNoteBody] = useState('')
  // Formula
  const [expression, setExpression] = useState('')
  const [variables, setVariables] = useState('')
  // Checklist
  const [items, setItems] = useState<ChecklistItem[]>([{ id: createId('chk'), text: '', done: false }])
  // MCQ
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState<[string, string, string, string]>(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  const [explanation, setExplanation] = useState('')
  // Link
  const [url, setUrl] = useState('')
  const [linkDesc, setLinkDesc] = useState('')
  // Table
  const [headers, setHeaders] = useState<string[]>(['Item', 'Value', 'Notes'])
  const [rows, setRows] = useState<string[][]>([['', '', '']])

  useEffect(() => {
    if (!open) return
    if (editingBlock) {
      setType(editingBlock.type)
      setTitle(editingBlock.title)
      if (editingBlock.type === 'note') setNoteBody(editingBlock.data.body)
      if (editingBlock.type === 'formula') {
        setExpression(editingBlock.data.expression)
        setVariables(editingBlock.data.variables)
      }
      if (editingBlock.type === 'checklist') {
        setItems(editingBlock.data.items.length ? editingBlock.data.items : [{ id: createId('chk'), text: '', done: false }])
      }
      if (editingBlock.type === 'mcq') {
        setQuestion(editingBlock.data.question)
        setOptions([...editingBlock.data.options] as [string, string, string, string])
        setCorrectIndex(editingBlock.data.correctIndex)
        setExplanation(editingBlock.data.explanation)
      }
      if (editingBlock.type === 'link') {
        setUrl(editingBlock.data.url)
        setLinkDesc(editingBlock.data.description)
      }
      if (editingBlock.type === 'table') {
        setHeaders([...editingBlock.data.headers])
        setRows(editingBlock.data.rows.map((r) => [...r]))
      }
    } else {
      setType(initialType)
      setTitle('')
      setNoteBody('')
      setExpression('')
      setVariables('')
      setItems([{ id: createId('chk'), text: '', done: false }])
      setQuestion('')
      setOptions(['', '', '', ''])
      setCorrectIndex(0)
      setExplanation('')
      setUrl('')
      setLinkDesc('')
      setHeaders(['Column 1', 'Column 2', 'Column 3'])
      setRows([['', '', '']])
    }
  }, [open, editingBlock, initialType])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cleanTitle = title.trim() || BLOCK_TYPES.find((t) => t.id === type)?.label || 'Untitled'

    let payload: BlockPayload
    if (type === 'note') {
      payload = { type: 'note', data: { body: noteBody } }
    } else if (type === 'formula') {
      if (!expression.trim()) return
      payload = { type: 'formula', data: { expression: expression.trim(), variables: variables.trim() } }
    } else if (type === 'checklist') {
      const cleanItems = items.filter((it) => it.text.trim())
      if (cleanItems.length === 0) return
      payload = { type: 'checklist', data: { items: cleanItems.map((it) => ({ ...it, text: it.text.trim() })) } }
    } else if (type === 'mcq') {
      if (!question.trim()) return
      payload = {
        type: 'mcq',
        data: {
          question: question.trim(),
          options: options.map((o) => o.trim() || '—') as [string, string, string, string],
          correctIndex,
          explanation: explanation.trim(),
        },
      }
    } else if (type === 'link') {
      if (!url.trim()) return
      const normalized = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`
      payload = { type: 'link', data: { url: normalized, description: linkDesc.trim() } }
    } else {
      const cleanHeaders = headers.map((h, i) => h.trim() || `Col ${i + 1}`)
      const cleanRows = rows.filter((r) => r.some((cell) => cell.trim()))
      payload = {
        type: 'table',
        data: { headers: cleanHeaders, rows: cleanRows.length ? cleanRows : [cleanHeaders.map(() => '')] },
      }
    }

    onSave(cleanTitle, payload)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="font-bold text-base">{editingBlock ? 'Edit Content Block' : 'Add Content'}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Block Type Selector (only when creating) */}
          {!editingBlock && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BLOCK_TYPES.map((bt) => {
                const Icon = bt.icon
                const active = type === bt.id
                return (
                  <button
                    key={bt.id}
                    type="button"
                    onClick={() => setType(bt.id)}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/15'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${active ? 'text-orange-500' : 'text-slate-400'}`} />
                      <span className="text-xs font-bold">{bt.label}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 truncate">{bt.desc}</div>
                  </button>
                )
              })}
            </div>
          )}

          {/* Block Title */}
          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Title</span>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give this block a clear heading..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-orange-500"
            />
          </label>

          {/* NOTE FORM */}
          {type === 'note' && (
            <label className="block">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Content</span>
              <textarea
                rows={7}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Write anything you want — notes, explanations, bullet points (start lines with - ), code snippets, or reminders..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-orange-500 resize-y"
              />
            </label>
          )}

          {/* FORMULA FORM */}
          {type === 'formula' && (
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Equation / Expression <span className="text-rose-500">*</span>
                </span>
                <input
                  required
                  value={expression}
                  onChange={(e) => setExpression(e.target.value)}
                  placeholder="e.g., σ = M · y / I"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-orange-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Variables &amp; Units</span>
                <textarea
                  rows={2}
                  value={variables}
                  onChange={(e) => setVariables(e.target.value)}
                  placeholder="e.g., σ = bending stress (MPa), M = moment (N·m), I = moment of inertia (m⁴)"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-orange-500 resize-none"
                />
              </label>
            </div>
          )}

          {/* CHECKLIST FORM */}
          {type === 'checklist' && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">Checklist Items</span>
              {items.map((item, idx) => (
                <div key={item.id} className="flex items-center gap-2">
                  <input
                    value={item.text}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, text: e.target.value } : it))
                      )
                    }
                    placeholder={`Step ${idx + 1}...`}
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  />
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, { id: createId('chk'), text: '', done: false }])}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer pt-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>
          )}

          {/* MCQ FORM */}
          {type === 'mcq' && (
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Question <span className="text-rose-500">*</span>
                </span>
                <textarea
                  required
                  rows={2}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Enter your question..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-orange-500 resize-none"
                />
              </label>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                  Options (select the correct answer)
                </span>
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={correctIndex === idx}
                      onChange={() => setCorrectIndex(idx)}
                      className="accent-emerald-600 w-4 h-4 cursor-pointer"
                      title="Mark as correct"
                    />
                    <span className="font-mono text-xs font-bold text-slate-400 w-4">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <input
                      value={opt}
                      onChange={(e) =>
                        setOptions((prev) => {
                          const next = [...prev] as [string, string, string, string]
                          next[idx] = e.target.value
                          return next
                        })
                      }
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm outline-none focus:border-orange-500"
                    />
                  </div>
                ))}
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Explanation <span className="text-slate-400 font-normal">(optional)</span>
                </span>
                <textarea
                  rows={2}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Why is this option correct?"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-orange-500 resize-none"
                />
              </label>
            </div>
          )}

          {/* LINK FORM */}
          {type === 'link' && (
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  URL <span className="text-rose-500">*</span>
                </span>
                <input
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm font-mono outline-none focus:border-orange-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Description</span>
                <textarea
                  rows={2}
                  value={linkDesc}
                  onChange={(e) => setLinkDesc(e.target.value)}
                  placeholder="What is this resource helpful for?"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-orange-500 resize-none"
                />
              </label>
            </div>
          )}

          {/* TABLE FORM */}
          {type === 'table' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Table Columns &amp; Rows</span>
                <button
                  type="button"
                  onClick={() => {
                    setHeaders((h) => [...h, `Col ${h.length + 1}`])
                    setRows((rs) => rs.map((r) => [...r, '']))
                  }}
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  + Add Column
                </button>
              </div>
              <div className="overflow-x-auto space-y-2 pb-1">
                <div className="flex gap-2 min-w-max">
                  {headers.map((h, cIdx) => (
                    <div key={cIdx} className="flex items-center gap-1 w-36">
                      <input
                        value={h}
                        onChange={(e) =>
                          setHeaders((prev) => prev.map((x, i) => (i === cIdx ? e.target.value : x)))
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 px-2 py-1 text-xs font-bold outline-none"
                      />
                      {headers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setHeaders((prev) => prev.filter((_, i) => i !== cIdx))
                            setRows((rs) => rs.map((r) => r.filter((_, i) => i !== cIdx)))
                          }}
                          className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Remove column"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {rows.map((row, rIdx) => (
                  <div key={rIdx} className="flex items-center gap-2 min-w-max">
                    {row.map((cell, cIdx) => (
                      <input
                        key={cIdx}
                        value={cell}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, ri) =>
                              ri === rIdx ? r.map((c, ci) => (ci === cIdx ? e.target.value : c)) : r
                            )
                          )
                        }
                        placeholder="—"
                        className="w-36 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs outline-none focus:border-orange-500"
                      />
                    ))}
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setRows((prev) => prev.filter((_, i) => i !== rIdx))}
                        className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setRows((prev) => [...prev, headers.map(() => '')])}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Row
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-orange-500 hover:bg-orange-400 text-white shadow-sm cursor-pointer"
          >
            {editingBlock ? 'Save Changes' : 'Add to Sub-Section'}
          </button>
        </div>
      </form>
    </div>
  )
}
