import React, { useRef, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FolderPlus,
  Layers,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import type { LearningSection } from '../types'
import { ACCENT_STYLES, SectionIcon } from '../utils/icons'

interface WorkspaceOverviewProps {
  workspaceName: string
  sections: LearningSection[]
  onRenameWorkspace: (name: string) => void
  onCreateSection: () => void
  onOpenSection: (sectionId: string) => void
  onOpenSubSection: (sectionId: string, subId: string) => void
  onAddSubSection: (sectionId: string) => void
  onEditSection: (sec: LearningSection) => void
  onDeleteSection: (sectionId: string) => void
  onExport: () => void
  onImport: (raw: string) => { ok: boolean; error?: string }
  onResetAll: () => void
}

export const WorkspaceOverview: React.FC<WorkspaceOverviewProps> = ({
  workspaceName,
  sections,
  onRenameWorkspace,
  onCreateSection,
  onOpenSection,
  onOpenSubSection,
  onAddSubSection,
  onEditSection,
  onDeleteSection,
  onExport,
  onImport,
  onResetAll,
}) => {
  const fileRef = useRef<HTMLInputElement>(null)
  const [editingName, setEditingName] = useState(false)
  const [draftName, setDraftName] = useState(workspaceName)
  const [importMsg, setImportMsg] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const totalSubs = sections.reduce((acc, s) => acc + s.subSections.length, 0)
  const doneSubs = sections.reduce(
    (acc, s) => acc + s.subSections.filter((sub) => sub.completed).length,
    0
  )
  const totalBlocks = sections.reduce(
    (acc, s) => acc + s.subSections.reduce((a, sub) => a + sub.blocks.length, 0),
    0
  )

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const res = onImport(String(reader.result ?? ''))
      setImportMsg(res.ok ? 'Workspace imported successfully!' : res.error ?? 'Import failed.')
      setTimeout(() => setImportMsg(null), 3500)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          {editingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                onRenameWorkspace(draftName)
                setEditingName(false)
              }}
              className="flex items-center gap-2"
            >
              <input
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={() => {
                  onRenameWorkspace(draftName)
                  setEditingName(false)
                }}
                className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-white dark:bg-slate-900 border border-orange-400 rounded-xl px-3 py-1 outline-none"
              />
            </form>
          ) : (
            <div className="flex items-center gap-2 group">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{workspaceName}</h1>
              <button
                onClick={() => {
                  setDraftName(workspaceName)
                  setEditingName(true)
                }}
                title="Rename workspace"
                className="p-1.5 rounded-lg text-slate-400 hover:text-orange-500 hover:bg-slate-200/50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          )}
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Build your own learning structure — create sections, nest sub-sections, and add notes, formulas, checklists, MCQs, links, or tables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFileChange} />
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="Import JSON backup"
          >
            <Upload className="w-3.5 h-3.5" /> Import
          </button>
          {sections.length > 0 && (
            <button
              onClick={onExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              title="Export JSON backup"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          )}
          <button
            onClick={onCreateSection}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Section
          </button>
        </div>
      </div>

      {importMsg && (
        <div className="rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-500/10 px-4 py-2.5 text-xs font-medium text-sky-800 dark:text-sky-200">
          {importMsg}
        </div>
      )}

      {/* Empty State */}
      {sections.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 px-6 py-20 text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center mb-4">
            <Layers className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold tracking-tight">Your workspace is a blank canvas</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-2 leading-relaxed">
            No pre-loaded content. Create your first section, name it whatever you want, then add sub-sections and fill them with your own content.
          </p>
          <button
            onClick={onCreateSection}
            className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold shadow-lg shadow-orange-500/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Your First Section
          </button>
          <p className="text-[11px] text-slate-400 mt-4">
            Everything saves automatically in your browser. Use Export/Import anytime to back up.
          </p>
        </div>
      ) : (
        <>
          {/* Stats Strip */}
          <div className="grid grid-cols-3 gap-3.5">
            {[
              { label: 'Sections', value: sections.length },
              { label: 'Sub-Sections', value: `${doneSubs}/${totalSubs}`, sub: 'completed' },
              { label: 'Content Blocks', value: totalBlocks },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">{s.label}</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">{s.value}</div>
                {s.sub && <div className="text-[10px] text-slate-400 mt-0.5">{s.sub}</div>}
              </div>
            ))}
          </div>

          {/* Section Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sections.map((sec) => {
              const st = ACCENT_STYLES[sec.accent]
              return (
                <div
                  key={sec.id}
                  className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <button
                      onClick={() => onOpenSection(sec.id)}
                      className={`p-2.5 rounded-xl ${st.badgeBg} ${st.badgeText} cursor-pointer`}
                    >
                      <SectionIcon name={sec.icon} className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onEditSection(sec)}
                        title="Edit section"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteSection(sec.id)}
                        title="Delete section"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => onOpenSection(sec.id)}
                    className="text-left cursor-pointer group"
                  >
                    <h3 className="font-bold text-base group-hover:text-orange-600 dark:group-hover:text-orange-400 transition flex items-center gap-1.5">
                      <span className="truncate">{sec.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition shrink-0" />
                    </h3>
                    {sec.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {sec.description}
                      </p>
                    )}
                  </button>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex-1 flex flex-col justify-between gap-3">
                    {sec.subSections.length === 0 ? (
                      <div className="text-xs text-slate-400 italic">No sub-sections yet.</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {sec.subSections.map((sub) => (
                          <button
                            key={sub.id}
                            onClick={() => onOpenSubSection(sec.id, sub.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-orange-500 hover:text-white transition cursor-pointer"
                          >
                            {sub.completed && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                            <span>{sub.name}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={() => onAddSubSection(sec.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline self-start cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" /> Add Sub-Section
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Clear Workspace Footer */}
          <div className="pt-4 flex justify-end">
            {confirmClear ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-rose-600 font-medium">Delete all sections and content?</span>
                <button
                  onClick={() => {
                    onResetAll()
                    setConfirmClear(false)
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                >
                  Yes, clear all
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                className="text-xs text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Clear entire workspace
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
