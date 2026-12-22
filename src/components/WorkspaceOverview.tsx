import React, { useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FolderPlus,
  Layers,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import type { VaultFileRecord } from '../store/fileVaultDb'
import type { LearningSection } from '../types'
import { ACCENT_STYLES, SectionIcon } from '../utils/icons'
import { FileVaultSection } from './FileVaultSection'

interface WorkspaceOverviewProps {
  workspaceName: string
  sections: LearningSection[]
  vaultFiles: VaultFileRecord[]
  onSaveVaultFile: (rec: VaultFileRecord) => Promise<void>
  onDeleteVaultFile: (id: string) => Promise<void>
  onSendVaultFile: (file: VaultFileRecord, sectionId: string, subId: string) => void
  onOpenQuiz: () => void
  onRenameWorkspace: (name: string) => void
  onCreateSection: () => void
  onOpenSection: (sectionId: string) => void
  onOpenSubSection: (sectionId: string, subId: string) => void
  onAddSubSection: (sectionId: string) => void
  onEditSection: (sec: LearningSection) => void
  onDeleteSection: (sectionId: string) => void
  onMoveSection: (sectionId: string, dir: -1 | 1) => void
  onExport: () => void
  onImport: (raw: string) => { ok: boolean; error?: string }
}

export const WorkspaceOverview: React.FC<WorkspaceOverviewProps> = ({
  workspaceName,
  sections,
  vaultFiles,
  onSaveVaultFile,
  onDeleteVaultFile,
  onSendVaultFile,
  onOpenQuiz,
  onRenameWorkspace,
  onCreateSection,
  onOpenSection,
  onOpenSubSection,
  onAddSubSection,
  onEditSection,
  onDeleteSection,
  onMoveSection,
  onExport,
  onImport,
}) => {
  const fileRef = useRef<HTMLInputElement>(null)
  const [editingName, setEditingName] = useState(false)
  const [draftName, setDraftName] = useState(workspaceName)
  const [importMsg, setImportMsg] = useState<string | null>(null)

  const totalSubs = sections.reduce((acc, s) => acc + s.subSections.length, 0)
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
                className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-white dark:bg-slate-900 border ui-border-accent rounded-xl px-3 py-1 outline-none"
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
                className="p-1.5 rounded-lg text-slate-400 hover:text-[var(--ui-accent)] hover:bg-slate-200/50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          )}
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organize sections, dump your PDF/Word/Image files, generate MCQ quizzes, and customize your UI anytime.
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ui-btn-accent text-xs font-semibold shadow-sm cursor-pointer"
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

      {/* Files Vault & MCQ Quiz Generator */}
      <FileVaultSection
        files={vaultFiles}
        sections={sections}
        onSaveFile={onSaveVaultFile}
        onDeleteFile={onDeleteVaultFile}
        onSendToSubSection={onSendVaultFile}
        onOpenQuiz={onOpenQuiz}
      />

      {/* Empty State or Sections Grid */}
      {sections.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 px-6 py-14 text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 ui-text-accent flex items-center justify-center mb-3">
            <Layers className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold tracking-tight">Create your first section</h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mt-1.5 leading-relaxed">
            Name your section, add sub-sections inside it, and combine notes, formulas, checklists, images, links, or tables.
          </p>
          <button
            onClick={onCreateSection}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ui-btn-accent text-sm font-semibold shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Section
          </button>
        </div>
      ) : (
        <>
          {/* Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Sections', value: sections.length },
              { label: 'Sub-Sections', value: totalSubs },
              { label: 'Content Entries', value: totalBlocks },
              { label: 'Dumped Files', value: vaultFiles.length },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">{s.label}</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">{s.value}</div>
              </div>
            ))}
          </div>

          {/* Section Cards — auto-fills 3, 4, 5+ columns based on available space */}
          <div className="grid gap-3.5 grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
            {sections.map((sec, idx) => {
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
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => onMoveSection(sec.id, -1)}
                        disabled={idx === 0}
                        title="Move earlier"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onMoveSection(sec.id, 1)}
                        disabled={idx === sections.length - 1}
                        title="Move later"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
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
                    <h3 className="font-bold text-base group-hover:text-[var(--ui-accent)] transition flex items-center gap-1.5">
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
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-white hover:bg-[var(--ui-accent)] transition cursor-pointer"
                          >
                            <SectionIcon name={sub.icon ?? 'file'} className="w-3 h-3 opacity-80" />
                            <span>{sub.name}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={() => onAddSubSection(sec.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold ui-text-accent hover:underline self-start cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" /> Add Sub-Section
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
