import * as mammoth from 'mammoth'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { createId } from '../store/useWorkspaceStore'
import type { VaultFileKind, VaultFileRecord } from '../store/fileVaultDb'
import { compressImageFile } from './imageUtils'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

function detectKind(file: File): VaultFileKind {
  const lower = file.name.toLowerCase()
  if (file.type === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf'
  if (
    lower.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx'
  }
  if (file.type.startsWith('image/')) return 'image'
  return 'text'
}

async function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Failed to read file.'))
    reader.readAsDataURL(file)
  })
}

async function extractPdfText(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise
  const pages: string[] = []
  const maxPages = Math.min(doc.numPages, 60) // safety guard for huge books
  for (let i = 1; i <= maxPages; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    const line = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (line) pages.push(line)
  }
  return pages.join('\n\n')
}

async function extractDocxText(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const res = await mammoth.extractRawText({ arrayBuffer: buf })
  return (res.value ?? '').trim()
}

export async function processUploadedFile(file: File): Promise<VaultFileRecord> {
  const kind = detectKind(file)
  let extractedText = ''
  let dataUrl: string | undefined

  if (kind === 'pdf') {
    try {
      extractedText = await extractPdfText(file)
    } catch {
      extractedText = ''
    }
    // Keep preview/download copy for PDFs up to 10 MB
    if (file.size <= 10 * 1024 * 1024) {
      dataUrl = await readAsDataUrl(file)
    }
  } else if (kind === 'docx') {
    try {
      extractedText = await extractDocxText(file)
    } catch {
      extractedText = ''
    }
    if (file.size <= 10 * 1024 * 1024) {
      dataUrl = await readAsDataUrl(file)
    }
  } else if (kind === 'image') {
    dataUrl = await compressImageFile(file, 1400, 0.82)
    extractedText = ''
  } else {
    extractedText = await file.text()
  }

  return {
    id: createId('vf'),
    name: file.name,
    kind,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    uploadedAt: new Date().toISOString(),
    extractedText,
    dataUrl,
  }
}
