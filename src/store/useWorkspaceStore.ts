import { useEffect, useState } from 'react'
import type {
  AccentKey,
  BlockPart,
  BlockPayload,
  ContentBlock,
  LearningSection,
  SectionIconKey,
  SubSection,
  WorkspaceState,
} from '../types'

const STORAGE_KEY = 'learning_hub_workspace_v1'

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

const EMPTY_STATE: WorkspaceState = {
  workspaceName: 'MechForge',
  theme: 'light',
  sections: [],
}

const VALID_TYPES = new Set(['note', 'formula', 'checklist', 'image', 'link', 'table'])

/**
 * Normalizes legacy single-type blocks (from earlier schema) into multi-part entries
 * and drops removed `mcq` parts cleanly.
 */
function normalizeBlock(raw: Record<string, unknown>): ContentBlock | null {
  const id = typeof raw.id === 'string' ? raw.id : createId('blk')
  const title = typeof raw.title === 'string' ? raw.title : 'Untitled'
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt

  if (Array.isArray(raw.parts)) {
    const cleanParts = raw.parts.filter(
      (p): p is BlockPart =>
        !!p &&
        typeof p === 'object' &&
        typeof (p as { type?: unknown }).type === 'string' &&
        VALID_TYPES.has((p as { type: string }).type)
    )
    if (cleanParts.length === 0) return null
    return { id, title, parts: cleanParts, createdAt, updatedAt }
  }

  // Legacy single-block migration
  const type = typeof raw.type === 'string' ? raw.type : ''
  if (!VALID_TYPES.has(type) || !raw.data || typeof raw.data !== 'object') {
    return null
  }
  const part = {
    id: createId('prt'),
    type,
    data: raw.data,
  } as BlockPart
  return { id, title, parts: [part], createdAt, updatedAt }
}

function normalizeSections(rawSections: unknown): LearningSection[] {
  if (!Array.isArray(rawSections)) return []
  return rawSections
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
    .map((s) => ({
      id: typeof s.id === 'string' ? s.id : createId('sec'),
      name: typeof s.name === 'string' ? s.name : 'Untitled Section',
      description: typeof s.description === 'string' ? s.description : '',
      icon: (typeof s.icon === 'string' ? s.icon : 'book') as SectionIconKey,
      accent: (typeof s.accent === 'string' ? s.accent : 'orange') as AccentKey,
      createdAt: typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
      subSections: Array.isArray(s.subSections)
        ? s.subSections
            .filter((sub): sub is Record<string, unknown> => !!sub && typeof sub === 'object')
            .map((sub) => ({
              id: typeof sub.id === 'string' ? sub.id : createId('sub'),
              name: typeof sub.name === 'string' ? sub.name : 'Untitled Sub-Section',
              description: typeof sub.description === 'string' ? sub.description : '',
              icon: (typeof sub.icon === 'string' ? sub.icon : 'file') as SectionIconKey,
              completed: !!sub.completed,
              createdAt: typeof sub.createdAt === 'string' ? sub.createdAt : new Date().toISOString(),
              blocks: Array.isArray(sub.blocks)
                ? (sub.blocks
                    .filter((b): b is Record<string, unknown> => !!b && typeof b === 'object')
                    .map(normalizeBlock)
                    .filter(Boolean) as ContentBlock[])
                : [],
            }))
        : [],
    }))
}

function loadWorkspace(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_STATE
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>
    return {
      workspaceName:
        typeof parsed.workspaceName === 'string' && parsed.workspaceName.trim()
          ? parsed.workspaceName
          : 'My Learning Hub',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      sections: normalizeSections(parsed.sections),
    }
  } catch {
    return EMPTY_STATE
  }
}

export function useWorkspaceStore() {
  const [state, setState] = useState<WorkspaceState>(loadWorkspace)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      setStorageWarning(null)
    } catch {
      setStorageWarning(
        'Browser storage is nearly full (often from large images). Try removing unused images, using image URLs, or exporting a JSON backup.'
      )
    }
  }, [state])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark')
  }, [state.theme])

  const setWorkspaceName = (name: string) =>
    setState((s) => ({ ...s, workspaceName: name.trim() || 'My Learning Hub' }))

  const toggleTheme = () =>
    setState((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }))

  // Sections CRUD
  const addSection = (input: {
    name: string
    description: string
    icon: SectionIconKey
    accent: AccentKey
  }): LearningSection => {
    const newSec: LearningSection = {
      id: createId('sec'),
      name: input.name.trim(),
      description: input.description.trim(),
      icon: input.icon,
      accent: input.accent,
      subSections: [],
      createdAt: new Date().toISOString(),
    }
    setState((s) => ({ ...s, sections: [...s.sections, newSec] }))
    return newSec
  }

  const updateSection = (
    sectionId: string,
    patch: Partial<Pick<LearningSection, 'name' | 'description' | 'icon' | 'accent'>>
  ) =>
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) => (sec.id === sectionId ? { ...sec, ...patch } : sec)),
    }))

  const deleteSection = (sectionId: string) =>
    setState((s) => ({
      ...s,
      sections: s.sections.filter((sec) => sec.id !== sectionId),
    }))

  const moveSection = (sectionId: string, dir: -1 | 1) =>
    setState((s) => {
      const idx = s.sections.findIndex((sec) => sec.id === sectionId)
      const target = idx + dir
      if (idx < 0 || target < 0 || target >= s.sections.length) return s
      const next = [...s.sections]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return { ...s, sections: next }
    })

  const reorderSection = (fromId: string, toId: string) =>
    setState((s) => {
      if (fromId === toId) return s
      const fromIdx = s.sections.findIndex((sec) => sec.id === fromId)
      const toIdx = s.sections.findIndex((sec) => sec.id === toId)
      if (fromIdx < 0 || toIdx < 0) return s
      const next = [...s.sections]
      const [moved] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, moved)
      return { ...s, sections: next }
    })

  // Sub-Sections CRUD
  const addSubSection = (
    sectionId: string,
    input: { name: string; description: string; icon?: SectionIconKey }
  ): SubSection => {
    const newSub: SubSection = {
      id: createId('sub'),
      name: input.name.trim(),
      description: input.description.trim(),
      icon: input.icon ?? 'file',
      completed: false,
      blocks: [],
      createdAt: new Date().toISOString(),
    }
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId ? { ...sec, subSections: [...sec.subSections, newSub] } : sec
      ),
    }))
    return newSub
  }

  const updateSubSection = (
    sectionId: string,
    subId: string,
    patch: Partial<Pick<SubSection, 'name' | 'description' | 'icon' | 'completed'>>
  ) =>
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              subSections: sec.subSections.map((sub) => (sub.id === subId ? { ...sub, ...patch } : sub)),
            }
          : sec
      ),
    }))

  const deleteSubSection = (sectionId: string, subId: string) =>
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId
          ? { ...sec, subSections: sec.subSections.filter((sub) => sub.id !== subId) }
          : sec
      ),
    }))

  const moveSubSection = (sectionId: string, subId: string, dir: -1 | 1) =>
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) => {
        if (sec.id !== sectionId) return sec
        const idx = sec.subSections.findIndex((sub) => sub.id === subId)
        const target = idx + dir
        if (idx < 0 || target < 0 || target >= sec.subSections.length) return sec
        const next = [...sec.subSections]
        ;[next[idx], next[target]] = [next[target], next[idx]]
        return { ...sec, subSections: next }
      }),
    }))

  // Multi-Part Content Entries CRUD
  const addBlock = (sectionId: string, subId: string, title: string, parts: BlockPart[]) => {
    const now = new Date().toISOString()
    const block: ContentBlock = {
      id: createId('blk'),
      title: title.trim(),
      parts,
      createdAt: now,
      updatedAt: now,
    }
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              subSections: sec.subSections.map((sub) =>
                sub.id === subId ? { ...sub, blocks: [...sub.blocks, block] } : sub
              ),
            }
          : sec
      ),
    }))
  }

  const updateBlock = (
    sectionId: string,
    subId: string,
    blockId: string,
    title: string,
    parts: BlockPart[]
  ) =>
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              subSections: sec.subSections.map((sub) =>
                sub.id === subId
                  ? {
                      ...sub,
                      blocks: sub.blocks.map((blk) =>
                        blk.id === blockId
                          ? { ...blk, title: title.trim(), parts, updatedAt: new Date().toISOString() }
                          : blk
                      ),
                    }
                  : sub
              ),
            }
          : sec
      ),
    }))

  const appendPartToBlock = (
    sectionId: string,
    subId: string,
    blockId: string,
    payload: BlockPayload
  ) =>
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              subSections: sec.subSections.map((sub) =>
                sub.id === subId
                  ? {
                      ...sub,
                      blocks: sub.blocks.map((blk) =>
                        blk.id === blockId
                          ? {
                              ...blk,
                              updatedAt: new Date().toISOString(),
                              parts: [...blk.parts, { id: createId('prt'), ...payload }],
                            }
                          : blk
                      ),
                    }
                  : sub
              ),
            }
          : sec
      ),
    }))

  const toggleChecklistItem = (
    sectionId: string,
    subId: string,
    blockId: string,
    partId: string,
    itemId: string
  ) =>
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              subSections: sec.subSections.map((sub) =>
                sub.id === subId
                  ? {
                      ...sub,
                      blocks: sub.blocks.map((blk) => {
                        if (blk.id !== blockId) return blk
                        return {
                          ...blk,
                          parts: blk.parts.map((part) => {
                            if (part.id !== partId || part.type !== 'checklist') return part
                            return {
                              ...part,
                              data: {
                                items: part.data.items.map((it) =>
                                  it.id === itemId ? { ...it, done: !it.done } : it
                                ),
                              },
                            }
                          }),
                        }
                      }),
                    }
                  : sub
              ),
            }
          : sec
      ),
    }))

  const deleteBlock = (sectionId: string, subId: string, blockId: string) =>
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              subSections: sec.subSections.map((sub) =>
                sub.id === subId ? { ...sub, blocks: sub.blocks.filter((b) => b.id !== blockId) } : sub
              ),
            }
          : sec
      ),
    }))

  const moveBlock = (sectionId: string, subId: string, blockId: string, dir: -1 | 1) =>
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) => {
        if (sec.id !== sectionId) return sec
        return {
          ...sec,
          subSections: sec.subSections.map((sub) => {
            if (sub.id !== subId) return sub
            const idx = sub.blocks.findIndex((b) => b.id === blockId)
            const target = idx + dir
            if (idx < 0 || target < 0 || target >= sub.blocks.length) return sub
            const next = [...sub.blocks]
            ;[next[idx], next[target]] = [next[target], next[idx]]
            return { ...sub, blocks: next }
          }),
        }
      }),
    }))

  // Backup Export / Import / Reset
  const exportJson = () => JSON.stringify(state, null, 2)

  const importJson = (raw: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(raw) as Partial<WorkspaceState>
      if (!Array.isArray(parsed.sections)) {
        return { ok: false, error: 'Invalid backup file: missing sections array.' }
      }
      setState({
        workspaceName:
          typeof parsed.workspaceName === 'string' && parsed.workspaceName.trim()
            ? parsed.workspaceName
            : 'My Learning Hub',
        theme: parsed.theme === 'dark' ? 'dark' : state.theme,
        sections: normalizeSections(parsed.sections),
      })
      return { ok: true }
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' }
    }
  }

  const resetAll = () => setState({ ...EMPTY_STATE, theme: state.theme })

  return {
    state,
    storageWarning,
    dismissStorageWarning: () => setStorageWarning(null),
    setWorkspaceName,
    toggleTheme,
    addSection,
    updateSection,
    deleteSection,
    moveSection,
    reorderSection,
    addSubSection,
    updateSubSection,
    deleteSubSection,
    moveSubSection,
    addBlock,
    updateBlock,
    appendPartToBlock,
    toggleChecklistItem,
    deleteBlock,
    moveBlock,
    exportJson,
    importJson,
    resetAll,
  }
}
