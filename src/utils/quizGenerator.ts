import type { VaultFileRecord } from '../store/fileVaultDb'
import type { LearningSection } from '../types'

export interface GeneratedMcq {
  id: string
  question: string
  options: [string, string, string, string]
  correctIndex: number
  explanation: string
  sourceLabel: string
  kind: 'formula' | 'definition' | 'blank' | 'table' | 'checklist'
}

interface RawFact {
  sourceLabel: string
  text: string
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were', 'been', 'being',
  'have', 'has', 'had', 'does', 'did', 'will', 'would', 'should', 'could', 'shall', 'into',
  'onto', 'upon', 'about', 'above', 'below', 'under', 'over', 'between', 'through', 'during',
  'before', 'after', 'than', 'then', 'when', 'where', 'while', 'which', 'what', 'who', 'whom',
  'whose', 'there', 'their', 'they', 'them', 'these', 'those', 'also', 'very', 'more', 'most',
  'some', 'such', 'only', 'just', 'like', 'well', 'used', 'using', 'make', 'made', 'each',
  'many', 'much', 'both', 'other', 'same', 'because', 'however', 'therefore', 'within',
])

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function pickDistractors(correct: string, pool: string[], fallbacks: string[]): string[] {
  const normCorrect = correct.trim().toLowerCase()
  const uniquePool = Array.from(
    new Set(
      pool
        .map((x) => x.trim())
        .filter((x) => x.length >= 2 && x.length <= 90 && x.toLowerCase() !== normCorrect)
    )
  )
  const chosen: string[] = []
  for (const item of shuffle(uniquePool)) {
    if (chosen.length >= 3) break
    if (!chosen.some((c) => c.toLowerCase() === item.toLowerCase())) {
      chosen.push(item)
    }
  }
  for (const fb of shuffle(fallbacks)) {
    if (chosen.length >= 3) break
    if (fb.toLowerCase() !== normCorrect && !chosen.some((c) => c.toLowerCase() === fb.toLowerCase())) {
      chosen.push(fb)
    }
  }
  return chosen.slice(0, 3)
}

function extractSentences(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/^[-•*\d.)]+\s*/, '').trim())
    .filter((s) => s.length >= 22 && s.length <= 220)
}

function extractKeyTerms(facts: RawFact[]): string[] {
  const terms: string[] = []
  for (const f of facts) {
    const words = f.text.match(/[A-Za-z][A-Za-z0-9&°/-]{3,}/g) ?? []
    for (const w of words) {
      if (!STOP_WORDS.has(w.toLowerCase()) && !/^\d+$/.test(w)) {
        terms.push(w)
      }
    }
  }
  return Array.from(new Set(terms))
}

export function generateMcqQuiz(params: {
  files: VaultFileRecord[]
  sections: LearningSection[]
  selectedFileIds: Set<string>
  selectedSectionIds: Set<string>
  count: number
}): GeneratedMcq[] {
  const { files, sections, selectedFileIds, selectedSectionIds, count } = params
  const candidates: GeneratedMcq[] = []
  const rawFacts: RawFact[] = []
  const formulaPool: string[] = []
  const valuePool: string[] = []

  // 1. Collect from selected Dumped Vault Files
  for (const file of files) {
    if (!selectedFileIds.has(file.id)) continue
    if (!file.extractedText.trim()) continue
    const sentences = extractSentences(file.extractedText)
    for (const s of sentences) {
      rawFacts.push({ sourceLabel: file.name, text: s })
    }
  }

  // 2. Collect from selected Manual Sections & Sub-Sections
  for (const sec of sections) {
    if (!selectedSectionIds.has(sec.id)) continue
    for (const sub of sec.subSections) {
      const srcLabel = `${sec.name} / ${sub.name}`
      for (const blk of sub.blocks) {
        for (const p of blk.parts) {
          if (p.type === 'note' && p.data.body.trim()) {
            for (const s of extractSentences(p.data.body)) {
              rawFacts.push({ sourceLabel: srcLabel, text: s })
            }
          } else if (p.type === 'formula' && p.data.expression.trim()) {
            formulaPool.push(p.data.expression.trim())
          } else if (p.type === 'image' && p.data.caption.trim()) {
            rawFacts.push({ sourceLabel: srcLabel, text: p.data.caption.trim() })
          } else if (p.type === 'table') {
            for (const row of p.data.rows) {
              if (row.length >= 2 && row[0]?.trim() && row[1]?.trim()) {
                valuePool.push(row[1].trim())
              }
            }
          } else if (p.type === 'checklist') {
            for (const item of p.data.items) {
              if (item.text.trim().length >= 14) {
                rawFacts.push({ sourceLabel: srcLabel, text: item.text.trim() })
              }
            }
          }
        }
      }
    }
  }

  const allTerms = extractKeyTerms(rawFacts)

  // A. Formula recall questions
  for (const sec of sections) {
    if (!selectedSectionIds.has(sec.id)) continue
    for (const sub of sec.subSections) {
      const srcLabel = `${sec.name} / ${sub.name}`
      for (const blk of sub.blocks) {
        for (const p of blk.parts) {
          if (p.type === 'formula' && p.data.expression.trim()) {
            const expr = p.data.expression.trim()
            const distractors = pickDistractors(expr, formulaPool, [
              'σ = F / A',
              'P = F / A',
              'M = F · d',
              'v = √(2 · g · h)',
              'η = 1 − TL / TH',
              'Re = ρ · v · D / μ',
            ])
            const opts = shuffle([expr, ...distractors]) as [string, string, string, string]
            candidates.push({
              id: `gen_f_${p.id}`,
              question: `Which formula corresponds to "${blk.title}"${p.data.variables ? ` (${p.data.variables.slice(0, 70)})` : ''}?`,
              options: opts,
              correctIndex: opts.indexOf(expr),
              explanation: `${blk.title}: ${expr}${p.data.variables ? ` — ${p.data.variables}` : ''}`,
              sourceLabel: srcLabel,
              kind: 'formula',
            })
          }

          // B. Table lookup questions
          if (p.type === 'table' && p.data.headers.length >= 2) {
            const [colA, colB] = p.data.headers
            for (const [rIdx, row] of p.data.rows.entries()) {
              const key = row[0]?.trim()
              const val = row[1]?.trim()
              if (!key || !val || val.length > 80) continue
              const distractors = pickDistractors(val, valuePool, allTerms.slice(0, 12))
              if (distractors.length < 3) continue
              const opts = shuffle([val, ...distractors]) as [string, string, string, string]
              candidates.push({
                id: `gen_t_${p.id}_${rIdx}`,
                question: `In "${blk.title}", what is the ${colB} for "${key}" (${colA})?`,
                options: opts,
                correctIndex: opts.indexOf(val),
                explanation: `From table "${blk.title}": ${key} → ${val}.`,
                sourceLabel: srcLabel,
                kind: 'table',
              })
            }
          }
        }
      }
    }
  }

  // C. Definition questions ("X is/means/refers to Y") & Fill-in-the-blank from text facts
  const defRegex = /^([A-Za-z][A-Za-z0-9\s&()/-]{2,38}?)\s+(?:is defined as|refers to|means|is a|is the|is)\s+([^.;]{12,110})/i
  const defPool = rawFacts
    .map((f) => f.text.match(defRegex)?.[1]?.trim())
    .filter((x): x is string => !!x)

  for (const [idx, fact] of rawFacts.entries()) {
    const defMatch = fact.text.match(defRegex)
    if (defMatch) {
      const term = defMatch[1].trim()
      const desc = defMatch[2].trim()
      const distractors = pickDistractors(term, defPool, allTerms)
      if (distractors.length === 3 && term.split(' ').length <= 5) {
        const opts = shuffle([term, ...distractors]) as [string, string, string, string]
        candidates.push({
          id: `gen_d_${idx}`,
          question: `Which term matches this description: "…${desc}"?`,
          options: opts,
          correctIndex: opts.indexOf(term),
          explanation: fact.text,
          sourceLabel: fact.sourceLabel,
          kind: 'definition',
        })
        continue
      }
    }

    // Fill in the blank (choose longest/most specific non-stopword)
    const words = (fact.text.match(/[A-Za-z][A-Za-z0-9&/-]{4,}/g) ?? []).filter(
      (w) => !STOP_WORDS.has(w.toLowerCase())
    )
    if (words.length >= 2) {
      const target = words.sort((a, b) => b.length - a.length)[0]
      const blanked = fact.text.replace(new RegExp(`\\b${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`), '______')
      if (blanked !== fact.text) {
        const distractors = pickDistractors(target, allTerms, [
          'Pressure',
          'Tolerance',
          'Friction',
          'Hardness',
          'Deflection',
          'Clearance',
        ])
        if (distractors.length === 3) {
          const opts = shuffle([target, ...distractors]) as [string, string, string, string]
          candidates.push({
            id: `gen_b_${idx}`,
            question: `Fill in the blank: "${blanked}"`,
            options: opts,
            correctIndex: opts.indexOf(target),
            explanation: fact.text,
            sourceLabel: fact.sourceLabel,
            kind: 'blank',
          })
        }
      }
    }
  }

  return shuffle(candidates).slice(0, count)
}
