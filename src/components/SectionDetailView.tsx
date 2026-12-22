import React from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  FolderPlus,
  Pencil,
  Trash2,
} from 'lucide-react'
import type { VaultFileRecord } from '../store/fileVaultDb'
import type { LearningSection, SubSection } from '../types'
import { ACCENT_STYLES, SectionIcon } from '../utils/icons'
import { FileVaultSection } from './FileVaultSection'

interface SectionDetailViewProps {
  section: LearningSection
  allSections: LearningSection[]
  vaultFiles: VaultFileRecord[]
  onSaveVaultFile: (rec: VaultFileRecord) => Promise<void>
  onDeleteVaultFile: (id: string) => Promise<void>
  onSendVaultFile: (
    file: VaultFileRecord,
    sectionId: string,
    subId?: string
  ) => void
  onOpenQuiz: () => void
  onEditSection: () => void
  onDeleteSection: () => void
  onAddSubSection: () => void
  onOpenSubSection: (subId: string) => void
  onEditSubSection: (sub: SubSection) => void
  onDeleteSubSection: (subId: string) => void
  onMoveSubSection: (subId: string, dir: -1 | 1) => void
}

export const SectionDetailView: React.FC<SectionDetailViewProps> = ({
  section,
  allSections,
  vaultFiles,
  onSaveVaultFile,
  onDeleteVaultFile,
  onSendVaultFile,
  onOpenQuiz,
  onEditSection,
  onDeleteSection,
  onAddSubSection,
  onOpenSubSection,
  onEditSubSection,
  onDeleteSubSection,
  onMoveSubSection,
}) => {
  const st = ACCENT_STYLES[section.accent]

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div className={`p-3 rounded-2xl ${st.badgeBg} ${st.badgeText} shrink-0`}>
            <SectionIcon name={section.icon} className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight break-words">{section.name}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {section.description || 'Add sub-sections inside this section to organize your content.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onEditSection}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
          <button
            onClick={onDeleteSection}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
          <button
            onClick={onAddSubSection}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ui-btn-accent text-xs font-semibold shadow-sm cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" /> Add Sub-Section
          </button>
        </div>
      </div>

      {/* Collapsible Section Files Vault (Upload File sits before Expand/Collapse) */}
      <FileVaultSection
        files={vaultFiles}
        sectionId={section.id}
        title={`${section.name} — Files Vault`}
        sections={allSections}
        defaultExpanded={vaultFiles.length > 0}
        showUploadButton
        onSaveFile={onSaveVaultFile}
        onDeleteFile={onDeleteVaultFile}
        onSendToSubSection={onSendVaultFile}
        onOpenQuiz={onOpenQuiz}
      />

      {/* Sub-Sections List */}
      {section.subSections.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 py-14 px-6 text-center">
          <FolderPlus className="w-9 h-9 text-slate-400 mx-auto mb-3" />
          <h2 className="font-bold text-base">No sub-sections inside &ldquo;{section.name}&rdquo; yet</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Create sub-sections to break this topic into smaller modules, then combine notes, formulas, checklists, images, links, or tables.
          </p>
          <button
            onClick={onAddSubSection}
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" /> Create First Sub-Section
          </button>
        </div>
      ) : (
        <div className="grid gap-3.5 grid-cols-[repeat(auto-fill,minmax(250px,1fr))]">
          {section.subSections.map((sub, idx) => (
            <div
              key={sub.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-orange-300 dark:hover:border-orange-500/50 transition flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => onOpenSubSection(sub.id)}
                    className="text-left group cursor-pointer flex-1 min-w-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-xl ${st.badgeBg} ${st.badgeText} shrink-0`}>
                        <SectionIcon name={sub.icon ?? 'file'} className="w-4 h-4" />
                      </div>
                      <h3 className="font-bold text-base group-hover:text-orange-600 dark:group-hover:text-orange-400 truncate">
                        {sub.name}
                      </h3>
                    </div>
                    {sub.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {sub.description}
                      </p>
                    )}
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      onClick={() => onMoveSubSection(sub.id, -1)}
                      disabled={idx === 0}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onMoveSubSection(sub.id, 1)}
                      disabled={idx === section.subSections.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onEditSubSection(sub)}
                      className="p-1 text-slate-400 hover:text-sky-600 cursor-pointer"
                      title="Edit sub-section"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteSubSection(sub.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Delete sub-section"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="font-mono text-slate-400">{sub.blocks.length} content block(s)</span>
                <button
                  onClick={() => onOpenSubSection(sub.id)}
                  className="inline-flex items-center gap-1 font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
                >
                  Open <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
