export type BlockType = 'note' | 'formula' | 'checklist' | 'mcq' | 'link' | 'table'

export type SectionIconKey =
  | 'book'
  | 'folder'
  | 'wrench'
  | 'activity'
  | 'list'
  | 'calendar'
  | 'cog'
  | 'flame'
  | 'code'
  | 'layers'
  | 'cpu'
  | 'compass'

export type AccentKey =
  | 'orange'
  | 'sky'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'cyan'
  | 'slate'

export interface NoteBlockData {
  body: string
}

export interface FormulaBlockData {
  expression: string
  variables: string
}

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

export interface ChecklistBlockData {
  items: ChecklistItem[]
}

export interface McqBlockData {
  question: string
  options: [string, string, string, string]
  correctIndex: number
  explanation: string
}

export interface LinkBlockData {
  url: string
  description: string
}

export interface TableBlockData {
  headers: string[]
  rows: string[][]
}

export type BlockPayload =
  | { type: 'note'; data: NoteBlockData }
  | { type: 'formula'; data: FormulaBlockData }
  | { type: 'checklist'; data: ChecklistBlockData }
  | { type: 'mcq'; data: McqBlockData }
  | { type: 'link'; data: LinkBlockData }
  | { type: 'table'; data: TableBlockData }

export type ContentBlock = {
  id: string
  title: string
  createdAt: string
  updatedAt: string
} & BlockPayload

export interface SubSection {
  id: string
  name: string
  description: string
  completed: boolean
  blocks: ContentBlock[]
  createdAt: string
}

export interface LearningSection {
  id: string
  name: string
  description: string
  icon: SectionIconKey
  accent: AccentKey
  subSections: SubSection[]
  createdAt: string
}

export interface WorkspaceState {
  workspaceName: string
  theme: 'light' | 'dark'
  sections: LearningSection[]
}
