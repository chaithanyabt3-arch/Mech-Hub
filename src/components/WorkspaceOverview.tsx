import React, { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FileImage,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Layers,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import { formatFileSize, type VaultFileRecord } from '../store/fileVaultDb'
import type { LearningSection } from '../types'
import { ACCENT_STYLES, SectionIcon } from '../utils/icons'

type HomeTab = 'sections' | 'sub-sections' | 'entries' | 'files'

interface WorkspaceOverviewProps {
  workspaceName: string
  sections: LearningSection[]
  vaultFiles: VaultFileRecord[]
  onOpenQuiz: () => void
  onRenameWorkspace: (name: string) => void
  onCreateSection: () => void
  onOpenSection: (sectionId: string) => void
  onOpenSubSection: (sectionId: string, subId: string) => void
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
  onOpenQuiz,
  onRenameWorkspace,
  onCreateSection,
  onOpenSection,
  onOpenSubSection,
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
  const [activeTab, setActiveTab] = useState<HomeTab>('sections')

  const allSubSections = useMemo(
    () => sections.flatMap((sec) => sec.subSections.map((sub) => ({ sec, sub }))),
    [sections]
  )

  const allEntries = useMemo(
    () =>
      sections.flatMap((sec) =>
        sec.subSections.flatMap((sub) =>
          sub.blocks.map((blk) => ({ sec, sub, blk }))
        )
      ),
    [sections]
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

  const handleDownloadFile = (file: VaultFileRecord) => {
    if (!file.dataUrl) {
      const blob = new Blob([file.extractedText], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${file.name}.txt`
      a.click()
      URL.revokeObjectURL(url)
      return
    }
    const a = document.createElement('a')
    a.href = file.dataUrl
    a.download = file.name
    a.click()
  }

  const stats: { id: HomeTab; label: string; value: number }[] = [
    { id: 'sections', label: 'Sections', value: sections.length },
    { id: 'sub-sections', label: 'Sub-Sections', value: allSubSections.length },
    { id: 'entries', label: 'Content Entries', value: allEntries.length },
    { id: 'files', label: 'Dumped Files', value: vaultFiles.length },
  ]

  return (
    <div className="space-y-5">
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
            Click any card below to browse Sections, Sub-Sections, Content Entries, or Dumped Files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenQuiz}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] text-xs font-semibold transition cursor-pointer"
            title="Generate MCQ quiz from your sections & dumped files"
          >
            <HelpCircle className="w-3.5 h-3.5 ui-text-accent" /> Quiz
          </button>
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

      {/* Interactive Stats Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((s) => {
          const active = activeTab === s.id
          return (
            <button
              key={s.id}
              onClick={() => setActiveTab(s.id)}
              className={`text-left rounded-xl border p-4 transition cursor-pointer ${
                active
                  ? 'ui-border-accent ring-1 ring-[var(--ui-accent)]/30 bg-white dark:bg-slate-900 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className={`text-xs font-medium ${active ? 'ui-text-accent' : 'text-slate-500 dark:text-slate-400'}`}>
                {s.label}
              </div>
              <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">{s.value}</div>
            </button>
          )
        })}
      </div>

      {/* TAB 1: SECTIONS */}
      {activeTab === 'sections' && (
        sections.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 px-6 py-16 text-center flex flex-col items-center">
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
          <div className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(225px,1fr))]">
            {sections.map((sec, idx) => {
              const st = ACCENT_STYLES[sec.accent]
              return (
                <div
                  key={sec.id}
                  className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm transition"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <button
                      onClick={() => onOpenSection(sec.id)}
                      className={`p-2 rounded-lg ${st.badgeBg} ${st.badgeText} cursor-pointer`}
                    >
                      <SectionIcon name={sec.icon} className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => onMoveSection(sec.id, -1)}
                        disabled={idx === 0}
                        title="Move earlier"
                        className="p-1 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onMoveSection(sec.id, 1)}
                        disabled={idx === sections.length - 1}
                        title="Move later"
                        className="p-1 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onEditSection(sec)}
                        title="Edit section"
                        className="p-1 rounded-md text-slate-400 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteSection(sec.id)}
                        title="Delete section"
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => onOpenSection(sec.id)}
                    className="text-left cursor-pointer group"
                  >
                    <h3 className="font-bold text-sm leading-snug group-hover:text-[var(--ui-accent)] transition flex items-center gap-1">
                      <span className="truncate">{sec.name}</span>
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition shrink-0" />
                    </h3>
                    {sec.description && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {sec.description}
                      </p>
                    )}
                  </button>

                  {sec.subSections.length > 0 && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1">
                      {sec.subSections.map((sub) => (
                        <button
                          key={sub.id}
                          onClick={() => onOpenSubSection(sec.id, sub.id)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-white hover:bg-[var(--ui-accent)] transition cursor-pointer"
                        >
                          <SectionIcon name={sub.icon ?? 'file'} className="w-2.5 h-2.5 opacity-80" />
                          <span className="truncate max-w-[110px]">{sub.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )
      )}

      {/* TAB 2: ALL SUB-SECTIONS */}
      {activeTab === 'sub-sections' && (
        allSubSections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
            No sub-sections created yet.
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
            {allSubSections.map(({ sec, sub }) => {
              const st = ACCENT_STYLES[sec.accent]
              return (
                <button
                  key={sub.id}
                  onClick={() => onOpenSubSection(sec.id, sub.id)}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-[var(--ui-accent)] transition cursor-pointer flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg ${st.badgeBg} ${st.badgeText} shrink-0`}>
                      <SectionIcon name={sub.icon ?? 'file'} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm truncate">{sub.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{sec.name}</div>
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {sub.blocks.length} content entr{sub.blocks.length === 1 ? 'y' : 'ies'}
                  </div>
                </button>
              )
            })}
          </div>
        )
      )}

      {/* TAB 3: ALL CONTENT ENTRIES */}
      {activeTab === 'entries' && (
        allEntries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
            No content entries added yet.
          </div>
        ) : (
          <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
            {allEntries.map(({ sec, sub, blk }) => {
              const types = Array.from(new Set(blk.parts.map((p) => p.type.toUpperCase())))
              return (
                <button
                  key={blk.id}
                  onClick={() => onOpenSubSection(sec.id, sub.id)}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 hover:border-[var(--ui-accent)] transition cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{blk.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {sec.name} / {sub.name}
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1 shrink-0 max-w-[40%]">
                    {types.map((t) => (
                      <span
                        key={t}
                        className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
        )
      )}

      {/* TAB 4: ALL DUMPED FILES */}
      {activeTab === 'files' && (
        vaultFiles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
            No files uploaded yet. Open any section or sub-section to upload PDF, Word, Image, or TXT files.
          </div>
        ) : (
          <div className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
            {vaultFiles.map((file) => {
              const ownerSec = sections.find((s) => s.id === file.sectionId)
              const ownerSub = ownerSec?.subSections.find((sub) => sub.id === file.subSectionId)
              const loc = ownerSub
                ? `${ownerSec!.name} / ${ownerSub.name}`
                : ownerSec
                  ? ownerSec.name
                  : 'Unassigned'
              return (
                <div
                  key={file.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <button
                    onClick={() => {
                      if (ownerSec) {
                        if (ownerSub) onOpenSubSection(ownerSec.id, ownerSub.id)
                        else onOpenSection(ownerSec.id)
                      }
                    }}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                  >
                    {file.kind === 'image' && file.dataUrl ? (
                      <img
                        src={file.dataUrl}
                        alt={file.name}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
                        {file.kind === 'image' ? (
                          <FileImage className="w-4 h-4 text-emerald-500" />
                        ) : file.kind === 'docx' ? (
                          <FileSpreadsheet className="w-4 h-4 text-sky-500" />
                        ) : (
                          <FileText className="w-4 h-4 text-rose-500" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate group-hover:text-[var(--ui-accent)]">
                        {file.name}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {loc} · {formatFileSize(file.size)}
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={() => handleDownloadFile(file)}
                    title="Download file"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              )
            })}
          </div>
        )
      )}
    </div>
  )
}
