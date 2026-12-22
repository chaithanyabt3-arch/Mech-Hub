import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Home,
  Layers,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react'
import { BlockEditorModal } from './components/BlockEditorModal'
import { SearchModal } from './components/SearchModal'
import { SectionDetailView } from './components/SectionDetailView'
import { SectionModal } from './components/SectionModal'
import { SubSectionView } from './components/SubSectionView'
import { WorkspaceOverview } from './components/WorkspaceOverview'
import { useWorkspaceStore } from './store/useWorkspaceStore'
import type { BlockType, ContentBlock, LearningSection, SubSection } from './types'
import { ACCENT_STYLES, SectionIcon } from './utils/icons'

type ModalState =
  | { kind: 'none' }
  | { kind: 'create-section' }
  | { kind: 'edit-section'; section: LearningSection }
  | { kind: 'create-sub'; sectionId: string; sectionName: string }
  | { kind: 'edit-sub'; sectionId: string; sub: SubSection }

export function App() {
  const store = useWorkspaceStore()
  const { sections, workspaceName, theme } = store.state

  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [modal, setModal] = useState<ModalState>({ kind: 'none' })
  const [blockModal, setBlockModal] = useState<{
    open: boolean
    type: BlockType
    editing: ContentBlock | null
  }>({ open: false, type: 'note', editing: null })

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

  const activeSection = sections.find((s) => s.id === selectedSectionId) ?? null
  const activeSub =
    activeSection?.subSections.find((sub) => sub.id === selectedSubId) ?? null

  const navigate = (secId: string | null, subId: string | null = null) => {
    setSelectedSectionId(secId)
    setSelectedSubId(subId)
    if (secId) setExpanded((p) => ({ ...p, [secId]: true }))
    setMobileOpen(false)
  }

  const handleExport = () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'learning-hub'}-backup.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0f172a] text-slate-200 select-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80">
        <button
          onClick={() => navigate(null, null)}
          className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-sm tracking-tight text-white truncate">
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

      {/* Search + New Section */}
      <div className="p-3 space-y-2">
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

        <button
          onClick={() => {
            setModal({ kind: 'create-section' })
            setMobileOpen(false)
          }}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Section
        </button>
      </div>

      {/* Navigation Tree */}
      <nav className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-1">
        <button
          onClick={() => navigate(null, null)}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
            !selectedSectionId
              ? 'bg-orange-500/15 text-orange-300 border border-orange-500/25'
              : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
          }`}
        >
          <Home className={`w-4 h-4 ${!selectedSectionId ? 'text-orange-400' : 'text-slate-400'}`} />
          <span>Overview</span>
        </button>

        {sections.length > 0 && (
          <div className="pt-2 pb-1 px-3 text-[10px] font-mono uppercase tracking-widest text-slate-500">
            Your Sections ({sections.length})
          </div>
        )}

        {sections.map((sec) => {
          const isSecSelected = selectedSectionId === sec.id
          const isOpen = !!expanded[sec.id]
          const st = ACCENT_STYLES[sec.accent]

          return (
            <div key={sec.id}>
              <div
                className={`flex items-center rounded-lg border transition ${
                  isSecSelected && !selectedSubId
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'border-transparent text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                <button
                  onClick={() => setExpanded((p) => ({ ...p, [sec.id]: !p[sec.id] }))}
                  className="p-2 text-slate-500 hover:text-slate-300 cursor-pointer shrink-0"
                  title={isOpen ? 'Collapse' : 'Expand'}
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
                  className="p-1.5 mr-1 rounded-md text-slate-500 hover:text-orange-400 hover:bg-slate-700/60 cursor-pointer shrink-0"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                </button>
              </div>

              {isOpen && (
                <div className="mt-0.5 ml-5 pl-3 border-l border-slate-800 space-y-0.5 pb-1">
                  {sec.subSections.map((sub) => {
                    const subActive = selectedSectionId === sec.id && selectedSubId === sub.id
                    return (
                      <button
                        key={sub.id}
                        onClick={() => navigate(sec.id, sub.id)}
                        className={`w-full flex items-center gap-1.5 text-left px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer ${
                          subActive
                            ? 'bg-slate-800 text-white font-semibold'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                        }`}
                      >
                        {sub.completed && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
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
                    className="w-full flex items-center gap-1.5 text-left px-2.5 py-1 rounded-md text-[11px] text-slate-500 hover:text-orange-400 transition cursor-pointer"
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
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800">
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
              className="text-slate-400 hover:text-slate-800 dark:hover:text-white truncate cursor-pointer"
            >
              {workspaceName}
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
                <span className="font-semibold text-orange-600 dark:text-orange-400 truncate">
                  {activeSub.name}
                </span>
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
              onClick={store.toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Scrollable Canvas */}
        <main className="flex-1 overflow-y-auto blueprint-grid">
          <div className="max-w-5xl mx-auto px-4 lg:px-8 py-6 lg:py-8">
            {!activeSection ? (
              <WorkspaceOverview
                workspaceName={workspaceName}
                sections={sections}
                onRenameWorkspace={store.setWorkspaceName}
                onCreateSection={() => setModal({ kind: 'create-section' })}
                onOpenSection={(id) => navigate(id, null)}
                onOpenSubSection={(secId, subId) => navigate(secId, subId)}
                onAddSubSection={(secId) => {
                  const s = sections.find((x) => x.id === secId)
                  if (s) setModal({ kind: 'create-sub', sectionId: s.id, sectionName: s.name })
                }}
                onEditSection={(sec) => setModal({ kind: 'edit-section', section: sec })}
                onDeleteSection={(id) => {
                  store.deleteSection(id)
                  if (selectedSectionId === id) navigate(null, null)
                }}
                onExport={handleExport}
                onImport={store.importJson}
                onResetAll={() => {
                  store.resetAll()
                  navigate(null, null)
                }}
              />
            ) : activeSub ? (
              <SubSectionView
                section={activeSection}
                subSection={activeSub}
                onToggleComplete={() =>
                  store.updateSubSection(activeSection.id, activeSub.id, {
                    completed: !activeSub.completed,
                  })
                }
                onEditSubSection={() =>
                  setModal({ kind: 'edit-sub', sectionId: activeSection.id, sub: activeSub })
                }
                onDeleteSubSection={() => {
                  store.deleteSubSection(activeSection.id, activeSub.id)
                  navigate(activeSection.id, null)
                }}
                onAddBlock={(type) => setBlockModal({ open: true, type, editing: null })}
                onEditBlock={(block) => setBlockModal({ open: true, type: block.type, editing: block })}
                onDeleteBlock={(blockId) => store.deleteBlock(activeSection.id, activeSub.id, blockId)}
                onMoveBlock={(blockId, dir) => store.moveBlock(activeSection.id, activeSub.id, blockId, dir)}
                onToggleChecklistItem={(blockId, itemId) =>
                  store.toggleChecklistItem(activeSection.id, activeSub.id, blockId, itemId)
                }
              />
            ) : (
              <SectionDetailView
                section={activeSection}
                onEditSection={() => setModal({ kind: 'edit-section', section: activeSection })}
                onDeleteSection={() => {
                  store.deleteSection(activeSection.id)
                  navigate(null, null)
                }}
                onAddSubSection={() =>
                  setModal({ kind: 'create-sub', sectionId: activeSection.id, sectionName: activeSection.name })
                }
                onOpenSubSection={(subId) => navigate(activeSection.id, subId)}
                onEditSubSection={(sub) =>
                  setModal({ kind: 'edit-sub', sectionId: activeSection.id, sub })
                }
                onDeleteSubSection={(subId) => store.deleteSubSection(activeSection.id, subId)}
                onMoveSubSection={(subId, dir) => store.moveSubSection(activeSection.id, subId, dir)}
              />
            )}
          </div>
        </main>
      </div>

      {/* Create / Edit Section or Sub-Section Modal */}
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
        initialIcon={modal.kind === 'edit-section' ? modal.section.icon : 'book'}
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
            })
            navigate(modal.sectionId, created.id)
          } else if (modal.kind === 'edit-sub') {
            store.updateSubSection(modal.sectionId, modal.sub.id, {
              name: data.name,
              description: data.description,
            })
          }
        }}
      />

      {/* Add / Edit Content Block Modal */}
      <BlockEditorModal
        open={blockModal.open}
        initialType={blockModal.type}
        editingBlock={blockModal.editing}
        onClose={() => setBlockModal((m) => ({ ...m, open: false, editing: null }))}
        onSave={(title, payload) => {
          if (!activeSection || !activeSub) return
          if (blockModal.editing) {
            store.updateBlock(activeSection.id, activeSub.id, blockModal.editing.id, title, payload)
          } else {
            store.addBlock(activeSection.id, activeSub.id, title, payload)
          }
        }}
      />

      {/* Global Search */}
      <SearchModal
        open={searchOpen}
        sections={sections}
        onClose={() => setSearchOpen(false)}
        onNavigate={(secId, subId) => navigate(secId, subId)}
      />
    </div>
  )
}

export default App
