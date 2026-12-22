import { useEffect, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Cog,
  FolderPlus,
  GripVertical,
  Menu,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react'
import { BlockEditorModal } from './components/BlockEditorModal'
import { ConfirmModal } from './components/ConfirmModal'
import { QuizStudioModal } from './components/QuizStudioModal'
import { SearchModal } from './components/SearchModal'
import { SectionDetailView } from './components/SectionDetailView'
import { SectionModal } from './components/SectionModal'
import { SubSectionView } from './components/SubSectionView'
import {
  DEFAULT_UI_PREFS,
  UI_ACCENT_HEX,
  UiCustomizerDrawer,
  type UiPrefs,
} from './components/UiCustomizerDrawer'
import { WorkspaceOverview } from './components/WorkspaceOverview'
import {
  deleteVaultFile,
  listVaultFiles,
  putVaultFile,
  type VaultFileRecord,
} from './store/fileVaultDb'
import { useWorkspaceStore } from './store/useWorkspaceStore'
import type { BlockType, ContentBlock, LearningSection, SubSection } from './types'
import { ACCENT_STYLES, SectionIcon } from './utils/icons'

const UI_PREFS_KEY = 'mechforge_ui_prefs_v1'

function loadUiPrefs(): UiPrefs {
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY)
    if (!raw) return DEFAULT_UI_PREFS
    return { ...DEFAULT_UI_PREFS, ...(JSON.parse(raw) as Partial<UiPrefs>) }
  } catch {
    return DEFAULT_UI_PREFS
  }
}

type ModalState =
  | { kind: 'none' }
  | { kind: 'create-section' }
  | { kind: 'edit-section'; section: LearningSection }
  | { kind: 'create-sub'; sectionId: string; sectionName: string }
  | { kind: 'edit-sub'; sectionId: string; sub: SubSection }

export function App() {
  const store = useWorkspaceStore()
  const { sections, workspaceName, theme } = store.state

  const [uiPrefs, setUiPrefs] = useState<UiPrefs>(loadUiPrefs)
  const [customizerOpen, setCustomizerOpen] = useState(false)
  const [vaultFiles, setVaultFiles] = useState<VaultFileRecord[]>([])
  const [quizOpen, setQuizOpen] = useState(false)

  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [draggedSecId, setDraggedSecId] = useState<string | null>(null)
  const [dragOverSecId, setDragOverSecId] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [modal, setModal] = useState<ModalState>({ kind: 'none' })
  const [blockModal, setBlockModal] = useState<{
    open: boolean
    type: BlockType
    editing: ContentBlock | null
  }>({ open: false, type: 'note', editing: null })
  const [confirmState, setConfirmState] = useState<{
    title: string
    message: string
    onConfirm: () => void
  } | null>(null)

  const askConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmState({ title, message, onConfirm })
  }

  // Load IndexedDB Vault files
  useEffect(() => {
    void listVaultFiles()
      .then(setVaultFiles)
      .catch(() => setVaultFiles([]))
  }, [])

  // Persist & apply live UI preferences
  useEffect(() => {
    try {
      localStorage.setItem(UI_PREFS_KEY, JSON.stringify(uiPrefs))
    } catch {
      // ignore
    }
    const root = document.documentElement
    const hex = UI_ACCENT_HEX[uiPrefs.accent] ?? UI_ACCENT_HEX.orange
    root.style.setProperty('--ui-accent', hex.primary)
    root.style.setProperty('--ui-accent-hover', hex.hover)
    root.setAttribute('data-radius', uiPrefs.radius)
    root.style.fontSize =
      uiPrefs.fontScale === 'compact' ? '14.5px' : uiPrefs.fontScale === 'large' ? '17.5px' : '16px'
  }, [uiPrefs])

  // Keyboard shortcut Ctrl+K for search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleSaveVaultFile = async (rec: VaultFileRecord) => {
    await putVaultFile(rec)
    setVaultFiles(await listVaultFiles())
  }

  const handleDeleteVaultFile = async (id: string) => {
    await deleteVaultFile(id)
    setVaultFiles((prev) => prev.filter((f) => f.id !== id))
  }

  const handleSendVaultFileToSub = async (
    file: VaultFileRecord,
    sectionId: string,
    subId?: string
  ) => {
    const updated: VaultFileRecord = {
      ...file,
      sectionId,
      subSectionId: subId || undefined,
    }
    await putVaultFile(updated)
    setVaultFiles(await listVaultFiles())
    navigate(sectionId, subId || null)
  }

  const activeSection = sections.find((s) => s.id === selectedSectionId) ?? null
  const activeSub =
    activeSection?.subSections.find((sub) => sub.id === selectedSubId) ?? null

  const navigate = (secId: string | null, subId: string | null = null) => {
    setSelectedSectionId(secId)
    setSelectedSubId(subId)
    if (secId) {
      setExpanded((p) => ({ ...p, [secId]: true }))
    }
    setMobileOpen(false)
  }

  const allSubsExpanded = sections.length > 0 && sections.every((s) => !!expanded[s.id])
  const toggleAllSubSections = () => {
    if (allSubsExpanded) {
      setExpanded({})
    } else {
      const next: Record<string, boolean> = {}
      sections.forEach((s) => {
        next[s.id] = true
      })
      setExpanded(next)
    }
  }

  const handleExport = () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'mechforge'}-backup.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const gearAnimClass =
    uiPrefs.gearSpeed === 'off'
      ? ''
      : uiPrefs.gearSpeed === 'fast'
        ? 'animate-[spin_4s_linear_infinite]'
        : uiPrefs.gearSpeed === 'normal'
          ? 'animate-[spin_9s_linear_infinite]'
          : 'animate-[spin_16s_linear_infinite]'

  const sidebarWidthClass =
    uiPrefs.sidebarWidth === 'slim'
      ? 'w-60'
      : uiPrefs.sidebarWidth === 'wide'
        ? 'w-78'
        : 'w-68'

  const bgPatternClass =
    uiPrefs.bgPattern === 'dots'
      ? 'bg-pattern-dots'
      : uiPrefs.bgPattern === 'clean'
        ? 'bg-pattern-clean'
        : 'bg-pattern-grid'

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0f172a] text-slate-200 select-none">
      {/* Brand Header (click to go home) */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80">
        <button
          onClick={() => navigate(null, null)}
          title="Go to Home"
          className="flex items-center gap-2.5 text-left cursor-pointer min-w-0 group"
        >
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-md"
            style={{ backgroundColor: 'var(--ui-accent)' }}
          >
            <Cog className={`w-5 h-5 text-white ${gearAnimClass}`} />
          </div>
          <span className="font-bold text-sm tracking-tight text-white group-hover:text-orange-200 transition truncate">
            {workspaceName}
          </span>
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search */}
      <div className="p-3">
        <button
          onClick={() => {
            setSearchOpen(true)
            setMobileOpen(false)
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-xs text-slate-400 transition cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="flex-1 text-left">Search...</span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-700">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Always-visible Sections Tree with Collapse All Sub-Sections button */}
      <nav className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-1">
        {sections.length > 0 && (
          <div className="flex items-center justify-between px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-slate-500">
            <span>Your Sections ({sections.length})</span>
            <button
              onClick={toggleAllSubSections}
              title={allSubsExpanded ? 'Collapse all sub-sections' : 'Expand all sub-sections'}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-sans font-semibold normal-case tracking-normal text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              {allSubsExpanded ? (
                <>
                  <ChevronsDownUp className="w-3 h-3" /> Collapse
                </>
              ) : (
                <>
                  <ChevronsUpDown className="w-3 h-3" /> Expand
                </>
              )}
            </button>
          </div>
        )}

        {sections.map((sec) => {
          const isSecSelected = selectedSectionId === sec.id
          const isOpen = !!expanded[sec.id]
          const st = ACCENT_STYLES[sec.accent]
          const isDragging = draggedSecId === sec.id
          const isDragOver = dragOverSecId === sec.id && draggedSecId !== sec.id

          return (
            <div
              key={sec.id}
              draggable
              onDragStart={(e) => {
                setDraggedSecId(sec.id)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => {
                e.preventDefault()
                if (draggedSecId && draggedSecId !== sec.id) {
                  setDragOverSecId(sec.id)
                }
              }}
              onDragLeave={() => {
                if (dragOverSecId === sec.id) setDragOverSecId(null)
              }}
              onDrop={(e) => {
                e.preventDefault()
                if (draggedSecId && draggedSecId !== sec.id) {
                  store.reorderSection(draggedSecId, sec.id)
                }
                setDraggedSecId(null)
                setDragOverSecId(null)
              }}
              onDragEnd={() => {
                setDraggedSecId(null)
                setDragOverSecId(null)
              }}
              className={`rounded-lg transition ${isDragging ? 'opacity-40' : ''} ${
                isDragOver ? 'ring-2 ring-[var(--ui-accent)]' : ''
              }`}
            >
              <div
                className={`flex items-center rounded-lg border transition ${
                  isSecSelected && !selectedSubId
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'border-transparent text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                <span
                  title="Drag to reorder"
                  className="pl-1.5 pr-0.5 py-2 text-slate-600 hover:text-slate-300 cursor-grab active:cursor-grabbing shrink-0"
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </span>
                <button
                  onClick={() => setExpanded((p) => ({ ...p, [sec.id]: !p[sec.id] }))}
                  className="p-1 text-slate-500 hover:text-slate-300 cursor-pointer shrink-0"
                  title={isOpen ? 'Collapse sub-sections' : 'Expand sub-sections'}
                >
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  onClick={() => navigate(sec.id, null)}
                  className="flex-1 flex items-center gap-2 py-2 pr-1 text-left text-sm font-medium min-w-0 cursor-pointer"
                >
                  <SectionIcon name={sec.icon} className={`w-4 h-4 shrink-0 ${st.badgeText}`} />
                  <span className="truncate">{sec.name}</span>
                </button>

                <button
                  onClick={() => {
                    setModal({ kind: 'create-sub', sectionId: sec.id, sectionName: sec.name })
                    setMobileOpen(false)
                  }}
                  title={`Add sub-section to ${sec.name}`}
                  className="p-1.5 mr-1 rounded-md text-slate-500 hover:text-[var(--ui-accent)] hover:bg-slate-700/60 cursor-pointer shrink-0"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                </button>
              </div>

              {isOpen && (
                <div className="mt-0.5 ml-6 pl-3 border-l border-slate-800 space-y-0.5 pb-1">
                  {sec.subSections.map((sub) => {
                    const subActive = selectedSectionId === sec.id && selectedSubId === sub.id
                    return (
                      <button
                        key={sub.id}
                        onClick={() => navigate(sec.id, sub.id)}
                        className={`w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer ${
                          subActive
                            ? 'bg-slate-800 text-white font-semibold'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                        }`}
                      >
                        <SectionIcon
                          name={sub.icon ?? 'file'}
                          className={`w-3.5 h-3.5 shrink-0 ${subActive ? st.badgeText : 'text-slate-500'}`}
                        />
                        <span className="truncate flex-1">{sub.name}</span>
                        <span className="font-mono text-[10px] opacity-50">{sub.blocks.length}</span>
                      </button>
                    )
                  })}
                  <button
                    onClick={() => {
                      setModal({ kind: 'create-sub', sectionId: sec.id, sectionName: sec.name })
                      setMobileOpen(false)
                    }}
                    className="w-full flex items-center gap-1.5 text-left px-2.5 py-1 rounded-md text-[11px] text-slate-500 hover:text-[var(--ui-accent)] transition cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> New sub-section
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </nav>
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block ${sidebarWidthClass} shrink-0 border-r border-slate-800 transition-all duration-200`}>
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-50 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 text-sm">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => navigate(null, null)}
              className="flex items-center gap-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white truncate cursor-pointer"
            >
              <Cog className={`w-4 h-4 ui-text-accent shrink-0 ${gearAnimClass}`} />
              <span className="truncate">{workspaceName}</span>
            </button>
            {activeSection && (
              <>
                <span className="text-slate-300 dark:text-slate-600">/</span>
                <button
                  onClick={() => navigate(activeSection.id, null)}
                  className={`truncate cursor-pointer ${
                    activeSub ? 'text-slate-500 hover:text-slate-800 dark:hover:text-white' : 'font-semibold'
                  }`}
                >
                  {activeSection.name}
                </button>
              </>
            )}
            {activeSub && (
              <>
                <span className="text-slate-300 dark:text-slate-600">/</span>
                <span className="font-semibold ui-text-accent truncate">{activeSub.name}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen(true)}
              className="sm:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCustomizerOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-200 cursor-pointer"
              title="Customize UI"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 ui-text-accent" />
              <span className="hidden sm:inline">Customize UI</span>
            </button>
            <button
              onClick={store.toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Scrollable Canvas */}
        <main className={`flex-1 overflow-y-auto ${bgPatternClass}`}>
          <div className="w-full px-4 sm:px-6 lg:px-7 py-5 lg:py-6">
            {store.storageWarning && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                <span>{store.storageWarning}</span>
                <button
                  onClick={store.dismissStorageWarning}
                  className="p-1 hover:bg-amber-200/50 dark:hover:bg-amber-500/20 rounded-md cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {!activeSection ? (
              <WorkspaceOverview
                workspaceName={workspaceName}
                sections={sections}
                vaultFiles={vaultFiles}
                onOpenQuiz={() => setQuizOpen(true)}
                onRenameWorkspace={store.setWorkspaceName}
                onCreateSection={() => setModal({ kind: 'create-section' })}
                onOpenSection={(id) => navigate(id, null)}
                onOpenSubSection={(secId, subId) => navigate(secId, subId)}
                onEditSection={(sec) => setModal({ kind: 'edit-section', section: sec })}
                onDeleteSection={(id) => {
                  const target = sections.find((s) => s.id === id)
                  askConfirm(
                    'Delete Section?',
                    `Are you sure you want to delete "${target?.name ?? 'this section'}" and all its sub-sections and content entries? This cannot be undone.`,
                    () => {
                      store.deleteSection(id)
                      if (selectedSectionId === id) navigate(null, null)
                    }
                  )
                }}
                onMoveSection={store.moveSection}
                onExport={handleExport}
                onImport={store.importJson}
              />
            ) : activeSub ? (
              <SubSectionView
                section={activeSection}
                subSection={activeSub}
                allSections={sections}
                vaultFiles={vaultFiles.filter(
                  (f) => f.sectionId === activeSection.id && f.subSectionId === activeSub.id
                )}
                onSaveVaultFile={handleSaveVaultFile}
                onDeleteVaultFile={async (id) => {
                  const f = vaultFiles.find((x) => x.id === id)
                  askConfirm(
                    'Delete File?',
                    `Remove "${f?.name ?? 'this file'}" from the Files Vault? This cannot be undone.`,
                    () => void handleDeleteVaultFile(id)
                  )
                }}
                onSendVaultFile={handleSendVaultFileToSub}
                onOpenQuiz={() => setQuizOpen(true)}
                onEditSubSection={() =>
                  setModal({ kind: 'edit-sub', sectionId: activeSection.id, sub: activeSub })
                }
                onDeleteSubSection={() =>
                  askConfirm(
                    'Delete Sub-Section?',
                    `Delete "${activeSub.name}" and all ${activeSub.blocks.length} content entry(ies) inside it? This cannot be undone.`,
                    () => {
                      store.deleteSubSection(activeSection.id, activeSub.id)
                      navigate(activeSection.id, null)
                    }
                  )
                }
                onAddBlock={(type) => setBlockModal({ open: true, type, editing: null })}
                onEditBlock={(block) =>
                  setBlockModal({ open: true, type: block.parts[0]?.type ?? 'note', editing: block })
                }
                onDeleteBlock={(blockId) => {
                  const blk = activeSub.blocks.find((b) => b.id === blockId)
                  askConfirm(
                    'Delete Entry?',
                    `Delete "${blk?.title ?? 'this entry'}"? This cannot be undone.`,
                    () => store.deleteBlock(activeSection.id, activeSub.id, blockId)
                  )
                }}
                onMoveBlock={(blockId, dir) => store.moveBlock(activeSection.id, activeSub.id, blockId, dir)}
                onToggleChecklistItem={(blockId, partId, itemId) =>
                  store.toggleChecklistItem(activeSection.id, activeSub.id, blockId, partId, itemId)
                }
              />
            ) : (
              <SectionDetailView
                section={activeSection}
                allSections={sections}
                vaultFiles={vaultFiles.filter(
                  (f) => (f.sectionId === activeSection.id && !f.subSectionId) || !f.sectionId
                )}
                onSaveVaultFile={handleSaveVaultFile}
                onDeleteVaultFile={async (id) => {
                  const f = vaultFiles.find((x) => x.id === id)
                  askConfirm(
                    'Delete File?',
                    `Remove "${f?.name ?? 'this file'}" from the Files Vault? This cannot be undone.`,
                    () => void handleDeleteVaultFile(id)
                  )
                }}
                onSendVaultFile={handleSendVaultFileToSub}
                onOpenQuiz={() => setQuizOpen(true)}
                onEditSection={() => setModal({ kind: 'edit-section', section: activeSection })}
                onDeleteSection={() =>
                  askConfirm(
                    'Delete Section?',
                    `Are you sure you want to delete "${activeSection.name}" and all its sub-sections and content entries? This cannot be undone.`,
                    () => {
                      store.deleteSection(activeSection.id)
                      navigate(null, null)
                    }
                  )
                }
                onAddSubSection={() =>
                  setModal({ kind: 'create-sub', sectionId: activeSection.id, sectionName: activeSection.name })
                }
                onOpenSubSection={(subId) => navigate(activeSection.id, subId)}
                onEditSubSection={(sub) =>
                  setModal({ kind: 'edit-sub', sectionId: activeSection.id, sub })
                }
                onDeleteSubSection={(subId) => {
                  const sub = activeSection.subSections.find((s) => s.id === subId)
                  askConfirm(
                    'Delete Sub-Section?',
                    `Delete "${sub?.name ?? 'this sub-section'}" and all its content entries? This cannot be undone.`,
                    () => store.deleteSubSection(activeSection.id, subId)
                  )
                }}
                onMoveSubSection={(subId, dir) => store.moveSubSection(activeSection.id, subId, dir)}
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals & Drawers */}
      <SectionModal
        open={modal.kind !== 'none'}
        mode={modal.kind === 'none' ? 'create-section' : modal.kind}
        initialName={
          modal.kind === 'edit-section'
            ? modal.section.name
            : modal.kind === 'edit-sub'
              ? modal.sub.name
              : ''
        }
        initialDescription={
          modal.kind === 'edit-section'
            ? modal.section.description
            : modal.kind === 'edit-sub'
              ? modal.sub.description
              : ''
        }
        initialIcon={
          modal.kind === 'edit-section'
            ? modal.section.icon
            : modal.kind === 'edit-sub'
              ? modal.sub.icon ?? 'file'
              : modal.kind === 'create-sub'
                ? 'file'
                : 'cog'
        }
        initialAccent={modal.kind === 'edit-section' ? modal.section.accent : 'orange'}
        parentSectionName={modal.kind === 'create-sub' ? modal.sectionName : undefined}
        onClose={() => setModal({ kind: 'none' })}
        onSave={(data) => {
          if (modal.kind === 'create-section') {
            const created = store.addSection(data)
            navigate(created.id, null)
          } else if (modal.kind === 'edit-section') {
            store.updateSection(modal.section.id, data)
          } else if (modal.kind === 'create-sub') {
            const created = store.addSubSection(modal.sectionId, {
              name: data.name,
              description: data.description,
              icon: data.icon,
            })
            navigate(modal.sectionId, created.id)
          } else if (modal.kind === 'edit-sub') {
            store.updateSubSection(modal.sectionId, modal.sub.id, {
              name: data.name,
              description: data.description,
              icon: data.icon,
            })
          }
        }}
      />

      <BlockEditorModal
        open={blockModal.open}
        initialType={blockModal.type}
        editingBlock={blockModal.editing}
        onClose={() => setBlockModal((m) => ({ ...m, open: false, editing: null }))}
        onSave={(title, parts) => {
          if (!activeSection || !activeSub) return
          if (blockModal.editing) {
            store.updateBlock(activeSection.id, activeSub.id, blockModal.editing.id, title, parts)
          } else {
            store.addBlock(activeSection.id, activeSub.id, title, parts)
          }
        }}
      />

      <SearchModal
        open={searchOpen}
        sections={sections}
        vaultFiles={vaultFiles}
        onClose={() => setSearchOpen(false)}
        onNavigate={(secId, subId) => navigate(secId, subId)}
      />

      <QuizStudioModal
        open={quizOpen}
        files={vaultFiles}
        sections={sections}
        onClose={() => setQuizOpen(false)}
      />

      <UiCustomizerDrawer
        open={customizerOpen}
        theme={theme}
        prefs={uiPrefs}
        onToggleTheme={store.toggleTheme}
        onChangePrefs={(patch) => setUiPrefs((p) => ({ ...p, ...patch }))}
        onResetPrefs={() => setUiPrefs(DEFAULT_UI_PREFS)}
        onClose={() => setCustomizerOpen(false)}
      />

      <ConfirmModal
        open={!!confirmState}
        title={confirmState?.title ?? 'Confirm Delete'}
        message={confirmState?.message ?? 'Are you sure you want to delete this item?'}
        onConfirm={() => {
          confirmState?.onConfirm()
          setConfirmState(null)
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  )
}

export default App
