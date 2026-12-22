export type VaultFileKind = 'pdf' | 'docx' | 'image' | 'text'

export interface VaultFileRecord {
  id: string
  name: string
  kind: VaultFileKind
  mimeType: string
  size: number
  uploadedAt: string
  extractedText: string
  dataUrl?: string // Used for preview/download (images & PDFs)
  sectionId?: string // Owning section (undefined = legacy unassigned)
  subSectionId?: string // Optional owning sub-section
}

const DB_NAME = 'mechforge_vault_v1'
const STORE_NAME = 'files'
const DB_VERSION = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'))
  })
}

export async function listVaultFiles(): Promise<VaultFileRecord[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const req = tx.objectStore(STORE_NAME).getAll()
    req.onsuccess = () => {
      const items = (req.result as VaultFileRecord[]) ?? []
      items.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
      resolve(items)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function putVaultFile(record: VaultFileRecord): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function deleteVaultFile(id: string): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
