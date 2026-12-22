export type BlockType = 'note' | 'formula' | 'checklist' | 'image' | 'link' | 'table'

export type SectionIconKey =
  | 'cog'
  | 'settings'
  | 'wrench'
  | 'hammer'
  | 'bolt'
  | 'nut'
  | 'gauge'
  | 'thermometer'
  | 'flame'
  | 'flame-kindling'
  | 'wind'
  | 'waves'
  | 'droplets'
  | 'fan'
  | 'factory'
  | 'workflow'
  | 'scissors'
  | 'drafting-compass'
  | 'ruler'
  | 'compass'
  | 'target'
  | 'crosshair'
  | 'square-dashed'
  | 'frame'
  | 'move-horizontal'
  | 'git-compare'
  | 'scan-line'
  | 'sheet'
  | 'fold-vertical'
  | 'layers3'
  | 'box'
  | 'cylinder'
  | 'hexagon'
  | 'layers'
  | 'sliders'
  | 'sliders-vertical'
  | 'git-branch'
  | 'pipette'
  | 'hard-hat'
  | 'construction'
  | 'paint-bucket'
  | 'spray-can'
  | 'palette'
  | 'gem'
  | 'sparkles'
  | 'sparkle'
  | 'brush'
  | 'car'
  | 'plane'
  | 'rocket'
  | 'magnet'
  | 'zap'
  | 'plug-zap'
  | 'battery'
  | 'battery-full'
  | 'battery-charging'
  | 'circuit'
  | 'cpu'
  | 'atom'
  | 'scale'
  | 'shield'
  | 'activity'
  | 'messages'
  | 'question'
  | 'briefcase'
  | 'user-check'
  | 'code'
  | 'book'
  | 'folder'
  | 'list'
  | 'calendar'
  | 'file'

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

export interface ImageBlockData {
  src: string // data URL (compressed) or external https:// URL
  caption: string
  alt: string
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
  | { type: 'image'; data: ImageBlockData }
  | { type: 'link'; data: LinkBlockData }
  | { type: 'table'; data: TableBlockData }

export type BlockPart = {
  id: string
} & BlockPayload

export interface ContentBlock {
  id: string
  title: string
  parts: BlockPart[]
  createdAt: string
  updatedAt: string
}

export interface SubSection {
  id: string
  name: string
  description: string
  icon?: SectionIconKey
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
