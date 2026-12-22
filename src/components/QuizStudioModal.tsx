import React, { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, Sparkles, Trophy, X, XCircle } from 'lucide-react'
import type { VaultFileRecord } from '../store/fileVaultDb'
import type { LearningSection } from '../types'
import { generateMcqQuiz, type GeneratedMcq } from '../utils/quizGenerator'

interface QuizStudioModalProps {
  open: boolean
  files: VaultFileRecord[]
  sections: LearningSection[]
  onClose: () => void
}

export const QuizStudioModal: React.FC<QuizStudioModalProps> = ({
  open,
  files,
  sections,
  onClose,
}) => {
  const [selectedFileIds, setSelectedFileIds] = useState<Set<string>>(new Set())
  const [selectedSectionIds, setSelectedSectionIds] = useState<Set<string>>(new Set())
  const [count, setCount] = useState<5 | 10 | 15 | 20>(10)
  const [questions, setQuestions] = useState<GeneratedMcq[] | null>(null)
  const [answers, setAnswers] = useState<Record<string, number>>({})

  useEffect(() => {
    if (open) {
      setSelectedFileIds(new Set(files.filter((f) => f.extractedText.trim()).map((f) => f.id)))
      setSelectedSectionIds(new Set(sections.map((s) => s.id)))
      setQuestions(null)
      setAnswers({})
    }
  }, [open, files, sections])

  if (!open) return null

  const toggleId = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) => {
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleGenerate = () => {
    const generated = generateMcqQuiz({
      files,
      sections,
      selectedFileIds,
      selectedSectionIds,
      count,
    })
    setQuestions(generated)
    setAnswers({})
  }

  const answered = questions ? Object.keys(answers).length : 0
  const correct = questions
    ? questions.reduce((acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0), 0)
    : 0
  const finished = !!questions && questions.length > 0 && answered === questions.length

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 ui-text-accent" />
            <div>
              <h2 className="font-bold text-base">MCQ Quiz Studio</h2>
              <p className="text-[11px] text-slate-400">
                Auto-generates quiz questions from your dumped PDF/Word/Text files and manual sub-section content.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {questions === null ? (
            <>
              {/* Source Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Dumped Files ({files.filter((f) => f.extractedText.trim()).length} with text)
                  </div>
                  {files.length === 0 ? (
                    <p className="text-xs text-slate-400">No files uploaded yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {files.map((f) => {
                        const hasText = f.extractedText.trim().length > 0
                        return (
                          <label
                            key={f.id}
                            className={`flex items-center gap-2 text-xs p-1.5 rounded-lg ${
                              hasText ? 'hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer' : 'opacity-45'
                            }`}
                          >
                            <input
                              type="checkbox"
                              disabled={!hasText}
                              checked={selectedFileIds.has(f.id)}
                              onChange={() => toggleId(setSelectedFileIds, f.id)}
                              className="accent-orange-500"
                            />
                            <span className="truncate flex-1">{f.name}</span>
                            {!hasText && <span className="text-[10px] text-slate-400">no text</span>}
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Your Sections ({sections.length})
                  </div>
                  {sections.length === 0 ? (
                    <p className="text-xs text-slate-400">No sections created yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {sections.map((s) => (
                        <label
                          key={s.id}
                          className="flex items-center gap-2 text-xs p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedSectionIds.has(s.id)}
                            onChange={() => toggleId(setSelectedSectionIds, s.id)}
                            className="accent-orange-500"
                          />
                          <span className="truncate flex-1">{s.name}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {s.subSections.reduce((a, sub) => a + sub.blocks.length, 0)}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Count Picker */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 p-4">
                <span className="text-xs font-semibold">Number of Questions</span>
                <div className="flex gap-1.5">
                  {([5, 10, 15, 20] as const).map((n) => (
                    <button
                      key={n}
                      onClick={() => setCount(n)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold border transition cursor-pointer ${
                        count === n
                          ? 'ui-btn-accent border-transparent'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : questions.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="font-bold text-sm">Not enough readable content to generate MCQs yet</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Upload PDF/Word/TXT files with text, add notes/definitions/formulas/tables to your sub-sections, or click the pencil icon on an image file to type key facts.
              </p>
              <button
                onClick={() => setQuestions(null)}
                className="mt-3 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Back to Sources
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Score Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 px-4 py-2.5 text-xs">
                <span className="font-mono">
                  Answered: <strong>{answered}/{questions.length}</strong> &nbsp;·&nbsp; Correct:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">{correct}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleGenerate}
                    className="inline-flex items-center gap-1 font-semibold ui-text-accent hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Shuffle New
                  </button>
                  <button
                    onClick={() => setQuestions(null)}
                    className="text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    Change Sources
                  </button>
                </div>
              </div>

              {finished && (
                <div className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-4 flex items-center gap-3">
                  <Trophy className="w-7 h-7 text-amber-300 shrink-0" />
                  <div>
                    <div className="font-bold text-sm">
                      Quiz Complete — {Math.round((correct / questions.length) * 100)}%
                    </div>
                    <div className="text-xs text-emerald-100">
                      You got {correct} out of {questions.length} right. Click &ldquo;Shuffle New&rdquo; for another round.
                    </div>
                  </div>
                </div>
              )}

              {questions.map((q, idx) => {
                const picked = answers[q.id]
                const revealed = picked !== undefined
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                      <span>Q{idx + 1} · {q.kind.toUpperCase()}</span>
                      <span className="truncate max-w-[60%]">Source: {q.sourceLabel}</span>
                    </div>
                    <p className="text-sm font-semibold leading-snug">{q.question}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {q.options.map((opt, oi) => {
                        let cls = 'border-slate-200 dark:border-slate-700 hover:border-orange-400'
                        if (revealed) {
                          if (oi === q.correctIndex) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15'
                          else if (picked === oi) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-500/15'
                          else cls = 'border-slate-200 dark:border-slate-800 opacity-50'
                        }
                        return (
                          <button
                            key={oi}
                            onClick={() => {
                              if (!revealed) setAnswers((p) => ({ ...p, [q.id]: oi }))
                            }}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-xs transition cursor-pointer ${cls}`}
                          >
                            <span className="font-mono font-bold opacity-60">
                              {String.fromCharCode(65 + oi)}.
                            </span>
                            <span className="flex-1 break-words">{opt}</span>
                            {revealed && oi === q.correctIndex && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                            {revealed && picked === oi && oi !== q.correctIndex && (
                              <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            )}
                          </button>
                        )
                      })}
                    </div>
                    {revealed && (
                      <div className="text-[11px] rounded-lg bg-slate-50 dark:bg-slate-800/70 p-2.5 text-slate-600 dark:text-slate-300">
                        {q.explanation}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {questions === null && (
          <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2 shrink-0">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              className="px-5 py-2 rounded-xl ui-btn-accent text-xs font-semibold shadow-sm cursor-pointer"
            >
              Generate {count} MCQs
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
