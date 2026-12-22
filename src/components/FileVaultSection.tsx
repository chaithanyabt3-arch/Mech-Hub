import React, { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Download,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderOutput,
  HelpCircle,
  Pencil,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { formatFileSize, type VaultFileRecord } from '../store/fileVaultDb'
import type { LearningSection } from '../types'
import { processUploadedFile } from '../utils/fileExtractor'

interface FileVaultSectionProps {
  files: VaultFileRecord[]
  sectionId?: string
  subSectionId?: string
  title?: string
  sections: LearningSection[]
  defaultExpanded?: boolean
  showUploadButton?: boolean
  onSaveFile: (record: VaultFileRecord) => Promise<void>
  onDeleteFile: (id: string) => Promise<void>
  onSendToSubSection: (
    file: VaultFileRecord,
    sectionId: string,
    subId?: string
  ) => void
  onOpenQuiz: () => void
}

const KIND_STYLE: Record<
  VaultFileRecord['kind'],
  { label: string; color: string; icon: React.ComponentType<{ className?: string }> }
> = {
  pdf: { label: 'PDF', color: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300', icon: FileText },
  docx: { label: 'WORD', color: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300', icon: FileSpreadsheet },
  image: { label: 'IMAGE', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', icon: FileImage },
  text: { label: 'TEXT', color: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200', icon: FileText },
}

export const FileVaultSection: React.FC<FileVaultSectionProps> = ({
  files,
  sectionId,
  subSectionId,
  title = 'Files Vault',
  sections,
  defaultExpanded = false,
  showUploadButton = false,
  onSaveFile,
  onDeleteFile,
  onSendToSubSection,
  onOpenQuiz,
}) => {
  const headerUploadRef = useRef<HTMLInputElement>(null)
  const [expanded, setExpanded] = useState(defaultExpanded)
  const prevCountRef = useRef(files.length)
  useEffect(() => {
    if (files.length > prevCountRef.current) {
      setExpanded(true)
    }
    prevCountRef.current = files.length
  }, [files.length])

  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [editingFile, setEditingFile] = useState<VaultFileRecord | null>(null)
  const [draftText, setDraftText] = useState('')
  const [sendingFile, setSendingFile] = useState<VaultFileRecord | null>(null)
  const [targetSecId, setTargetSecId] = useState('')
  const [targetSubId, setTargetSubId] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setProcessing(true)
    setNotice(null)
    let added = 0
    for (const file of Array.from(fileList)) {
      try {
        const rec = await processUploadedFile(file)
        if (sectionId) rec.sectionId = sectionId
        if (subSectionId) rec.subSectionId = subSectionId
        await onSaveFile(rec)
        added += 1
      } catch {
        setNotice(`Could not process "${file.name}".`)
      }
    }
    setProcessing(false)
    if (added > 0) {
      setExpanded(true)
      setNotice(`Added ${added} file${added === 1 ? '' : 's'} to vault.`)
      setTimeout(() => setNotice(null), 3500)
    }
  }

  const chosenSection = sections.find((s) => s.id === targetSecId) ?? sections[0]
  const chosenSub = chosenSection?.subSections.find((s) => s.id === targetSubId)

  const openSendModal = (file: VaultFileRecord) => {
    setSendingFile(file)
    const preferredSec = sectionId
      ? sections.find((s) => s.id === sectionId) ?? sections[0]
      : sections[0]
    const preferredSub = subSectionId
      ? preferredSec?.subSections.find((s) => s.id === subSectionId)
      : preferredSec?.subSections[0]
    setTargetSecId(preferredSec?.id ?? '')
    setTargetSubId(preferredSub?.id ?? '')
  }

  const handleDownload = (file: VaultFileRecord) => {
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

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
        if (!expanded) setExpanded(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        void handleFiles(e.dataTransfer.files)
      }}
      className={`rounded-2xl border bg-white dark:bg-slate-900 transition ${
        dragging
          ? 'ui-border-accent ring-2 ring-[var(--ui-accent)]/25'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      {/* Compact Header with Upload (optional) + Expand / Collapse + Quiz */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <button
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center gap-2 text-left cursor-pointer min-w-0"
        >
          <span className="text-slate-400 shrink-0">
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </span>
          <h2 className="font-bold text-xs sm:text-sm truncate">{title}</h2>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
            {files.length}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {showUploadButton && (
            <>
              <input
                ref={headerUploadRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md,.csv,image/*"
                className="hidden"
                onChange={(e) => {
                  void handleFiles(e.target.files)
                  e.target.value = ''
                }}
              />
              <button
                onClick={() => headerUploadRef.current?.click()}
                disabled={processing}
                title="Upload PDF, Word, Image, or TXT file"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] text-[11px] font-semibold transition cursor-pointer"
              >
                <UploadCloud className="w-3 h-3" />
                {processing ? 'Uploading...' : 'Upload File'}
              </button>
            </>
          )}
          <button
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-slate-400 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            {expanded ? 'Collapse Files' : 'Expand Files'}
          </button>
          <button
            onClick={onOpenQuiz}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ui-btn-accent text-[11px] font-semibold cursor-pointer"
          >
            <HelpCircle className="w-3 h-3" /> Quiz
          </button>
        </div>
      </div>

      {/* Expandable Body */}
      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          {notice && (
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-3 py-1.5 text-xs text-emerald-700 dark:text-emerald-300">
              {notice}
            </div>
          )}

          {files.length === 0 ? (
            <div className="text-center text-xs text-slate-400 py-2">
              No files uploaded yet — click <strong>Upload File</strong> above or drag &amp; drop files onto this bar.
            </div>
          ) : (
            <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(330px,1fr))] max-h-64 overflow-y-auto pr-1">
              {files.map((file) => {
                const ks = KIND_STYLE[file.kind]
                const Icon = ks.icon
                const charCount = file.extractedText.trim().length
                return (
                  <div
                    key={file.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {file.kind === 'image' && file.dataUrl ? (
                        <img
                          src={file.dataUrl}
                          alt={file.name}
                          className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className={`p-1.5 rounded-lg ${ks.color} shrink-0`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{file.name}</div>
                        <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 whitespace-nowrap overflow-hidden text-ellipsis">
                          <span>{ks.label}</span>
                          <span>· {formatFileSize(file.size)}</span>
                          <span className="truncate">
                            · {charCount > 0 ? `${charCount.toLocaleString()} chars` : 'no text'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={() => {
                          setEditingFile(file)
                          setDraftText(file.extractedText)
                        }}
                        title="View / edit extracted text or notes"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-500/15 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openSendModal(file)}
                        disabled={sections.length === 0}
                        title="Move file to another vault"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 disabled:opacity-30 cursor-pointer"
                      >
                        <FolderOutput className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDownload(file)}
                        title="Download file"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => void onDeleteFile(file.id)}
                        title="Remove file"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit Extracted Text / Image Notes Modal */}
      {editingFile && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingFile(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="font-bold text-sm truncate">{editingFile.name}</h3>
                <p className="text-[11px] text-slate-400">
                  Edit extracted text or add key facts (used when moving to content entries &amp; generating MCQs).
                </p>
              </div>
              <button
                onClick={() => setEditingFile(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 flex-1 overflow-y-auto space-y-3">
              {editingFile.kind === 'image' && editingFile.dataUrl && (
                <img
                  src={editingFile.dataUrl}
                  alt={editingFile.name}
                  className="max-h-48 mx-auto rounded-xl border border-slate-200 dark:border-slate-800 object-contain"
                />
              )}
              <textarea
                rows={10}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Paste or type key notes/definitions from this file..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs sm:text-sm leading-relaxed outline-none focus:border-orange-500"
              />
            </div>
            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                onClick={() => setEditingFile(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await onSaveFile({ ...editingFile, extractedText: draftText })
                  setEditingFile(null)
                }}
                className="px-4 py-1.5 rounded-lg ui-btn-accent text-xs font-semibold cursor-pointer"
              >
                Save Text
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move File to Selected Section / Sub-Section Files Vault */}
      {sendingFile && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSendingFile(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Move File to Files Vault</h3>
              <button onClick={() => setSendingFile(null)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-slate-500">
              Move <strong className="text-slate-800 dark:text-white">{sendingFile.name}</strong> into:
            </div>
            <div className="space-y-3">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-500">Section</span>
                <select
                  value={chosenSection?.id ?? ''}
                  onChange={(e) => {
                    const sec = sections.find((s) => s.id === e.target.value)
                    setTargetSecId(e.target.value)
                    setTargetSubId(sec?.subSections[0]?.id ?? '')
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs outline-none"
                >
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-slate-500">Sub-Section Files Vault</span>
                <select
                  value={targetSubId}
                  onChange={(e) => setTargetSubId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs outline-none"
                >
                  <option value="">Section Files Vault (top level)</option>
                  {(chosenSection?.subSections ?? []).map((sub) => (
                    <option key={sub.id} value={sub.id}>{sub.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSendingFile(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (chosenSection) {
                    onSendToSubSection(
                      sendingFile,
                      chosenSection.id,
                      targetSubId || undefined
                    )
                    const destName = chosenSub
                      ? `${chosenSection.name} / ${chosenSub.name}`
                      : chosenSection.name
                    setNotice(`Moved "${sendingFile.name}" to ${destName} Files Vault.`)
                    setTimeout(() => setNotice(null), 3500)
                  }
                  setSendingFile(null)
                }}
                className="px-4 py-1.5 rounded-lg ui-btn-accent text-xs font-semibold cursor-pointer"
              >
                Move File
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
