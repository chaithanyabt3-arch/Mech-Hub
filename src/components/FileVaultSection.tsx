import React, { useRef, useState } from 'react'
import {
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
  sections: LearningSection[]
  onSaveFile: (record: VaultFileRecord) => Promise<void>
  onDeleteFile: (id: string) => Promise<void>
  onSendToSubSection: (file: VaultFileRecord, sectionId: string, subId: string) => void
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
  sections,
  onSaveFile,
  onDeleteFile,
  onSendToSubSection,
  onOpenQuiz,
}) => {
  const inputRef = useRef<HTMLInputElement>(null)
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
        await onSaveFile(rec)
        added += 1
      } catch {
        setNotice(`Could not process "${file.name}".`)
      }
    }
    setProcessing(false)
    if (added > 0) {
      setNotice(`Added ${added} file${added === 1 ? '' : 's'} to your vault.`)
      setTimeout(() => setNotice(null), 3500)
    }
  }

  const sectionsWithSubs = sections.filter((s) => s.subSections.length > 0)
  const chosenSection = sectionsWithSubs.find((s) => s.id === targetSecId) ?? sectionsWithSubs[0]

  const openSendModal = (file: VaultFileRecord) => {
    setSendingFile(file)
    const firstSec = sectionsWithSubs[0]
    setTargetSecId(firstSec?.id ?? '')
    setTargetSubId(firstSec?.subSections[0]?.id ?? '')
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
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base">Files Vault &amp; Quiz Generator</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Dump your PDF, Word (.docx), Image, or TXT files here. Send content into sub-sections or generate an MCQ quiz from everything.
          </p>
        </div>
        <button
          onClick={onOpenQuiz}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ui-btn-accent text-xs font-semibold shadow-sm cursor-pointer shrink-0"
        >
          <HelpCircle className="w-4 h-4" />
          Generate MCQ Quiz
        </button>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          void handleFiles(e.dataTransfer.files)
        }}
        onClick={() => inputRef.current?.click()}
        className={`rounded-xl border-2 border-dashed px-4 py-6 text-center cursor-pointer transition ${
          dragging
            ? 'ui-border-accent bg-orange-50/50 dark:bg-orange-500/10'
            : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 bg-slate-50/60 dark:bg-slate-950/40'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt,.md,.csv,image/*"
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <UploadCloud className="w-7 h-7 mx-auto text-slate-400 mb-1.5" />
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {processing
            ? 'Reading & extracting file content...'
            : 'Drop PDF, Word (.docx), Image, or TXT files here — or click to browse'}
        </div>
        <div className="text-[11px] text-slate-400 mt-0.5">
          Stored privately in browser IndexedDB (handles large files safely)
        </div>
      </div>

      {notice && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Uploaded Files Compact List */}
      {files.length > 0 && (
        <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] max-h-72 overflow-y-auto pr-1">
          {files.map((file) => {
            const ks = KIND_STYLE[file.kind]
            const Icon = ks.icon
            const charCount = file.extractedText.trim().length
            return (
              <div
                key={file.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40"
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
                      <Icon className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{file.name}</div>
                    <div className="text-[10px] font-mono text-slate-400 flex items-center gap-2">
                      <span>{ks.label}</span>
                      <span>· {formatFileSize(file.size)}</span>
                      <span>
                        · {charCount > 0 ? `${charCount.toLocaleString()} chars extracted` : 'Add notes for quiz'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      setEditingFile(file)
                      setDraftText(file.extractedText)
                    }}
                    title="View / edit extracted text or image notes"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-500/15 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => openSendModal(file)}
                    disabled={sectionsWithSubs.length === 0}
                    title={
                      sectionsWithSubs.length === 0
                        ? 'Create a section & sub-section first'
                        : 'Send content to a sub-section'
                    }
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
                  Edit extracted text or add key facts (used when sending to sub-sections &amp; generating MCQs).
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

      {/* Send File Content to Sub-Section Modal */}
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
              <h3 className="font-bold text-sm">Add to Sub-Section</h3>
              <button onClick={() => setSendingFile(null)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-slate-500">
              Send <strong className="text-slate-800 dark:text-white">{sendingFile.name}</strong> into:
            </div>
            <div className="space-y-3">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-500">Section</span>
                <select
                  value={chosenSection?.id ?? ''}
                  onChange={(e) => {
                    const sec = sectionsWithSubs.find((s) => s.id === e.target.value)
                    setTargetSecId(e.target.value)
                    setTargetSubId(sec?.subSections[0]?.id ?? '')
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs outline-none"
                >
                  {sectionsWithSubs.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-500">Sub-Section</span>
                <select
                  value={targetSubId}
                  onChange={(e) => setTargetSubId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs outline-none"
                >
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
                  if (chosenSection && targetSubId) {
                    onSendToSubSection(sendingFile, chosenSection.id, targetSubId)
                    setNotice(`Added "${sendingFile.name}" into ${chosenSection.name}.`)
                    setTimeout(() => setNotice(null), 3500)
                  }
                  setSendingFile(null)
                }}
                className="px-4 py-1.5 rounded-lg ui-btn-accent text-xs font-semibold cursor-pointer"
              >
                Add Content
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
