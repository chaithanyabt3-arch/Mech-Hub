import { useEffect, useState } from 'react'
import type {
  AccentKey,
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
  workspaceName: 'My Learning Hub',
  theme: 'light',
  sections: [],
}

function loadWorkspace(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_STATE
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>
    return {
      workspaceName: typeof parsed.workspaceName === 'string' && parsed.workspaceName.trim()
        ? parsed.workspaceName
        : 'My Learning Hub',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      sections: Array.isArray(parsed.sections) ? parsed.sections : [],
    }
  } catch {
    return EMPTY_STATE
  }
}

export function useWorkspaceStore() {
  const [state, setState] = useState<WorkspaceState>(loadWorkspace)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore quota errors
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

  // Sub-Sections CRUD
  const addSubSection = (
    sectionId: string,
    input: { name: string; description: string }
  ): SubSection => {
    const newSub: SubSection = {
      id: createId('sub'),
      name: input.name.trim(),
      description: input.description.trim(),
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
    patch: Partial<Pick<SubSection, 'name' | 'description' | 'completed'>>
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

  // Content Blocks CRUD
  const addBlock = (sectionId: string, subId: string, title: string, payload: BlockPayload) => {
    const now = new Date().toISOString()
    const block: ContentBlock = {
      id: createId('blk'),
      title: title.trim(),
      createdAt: now,
      updatedAt: now,
      ...payload,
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
                          ? ({
                              ...blk,
                              title: title.trim(),
                              updatedAt: new Date().toISOString(),
                              ...payload,
                            } as ContentBlock)
                          : blk
                      ),
                    }
                  : sub
              ),
            }
          : sec
      ),
    }))

  const toggleChecklistItem = (sectionId: string, subId: string, blockId: string, itemId: string) =>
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
                        if (blk.id !== blockId || blk.type !== 'checklist') return blk
                        return {
                          ...blk,
                          data: {
                            items: blk.data.items.map((it) =>
                              it.id === itemId ? { ...it, done: !it.done } : it
                            ),
                          },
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
        workspaceName: typeof parsed.workspaceName === 'string' && parsed.workspaceName.trim()
          ? parsed.workspaceName
          : 'My Learning Hub',
        theme: parsed.theme === 'dark' ? 'dark' : state.theme,
        sections: parsed.sections,
      })
      return { ok: true }
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' }
    }
  }

  const resetAll = () => setState({ ...EMPTY_STATE, theme: state.theme })

  return {
    state,
    setWorkspaceName,
    toggleTheme,
    addSection,
    updateSection,
    deleteSection,
    moveSection,
    addSubSection,
    updateSubSection,
    deleteSubSection,
    moveSubSection,
    addBlock,
    updateBlock,
    toggleChecklistItem,
    deleteBlock,
    moveBlock,
    exportJson,
    importJson,
    resetAll,
  }
}
