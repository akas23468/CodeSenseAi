import React, { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileCode2,
  Info,
  Maximize2,
  Minimize2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import type { BugSeverity, CodeBug, ReviewFile } from '../../data/codeReviewData'
import { useToast } from '../ui'

interface InteractiveCodeViewerProps {
  file: ReviewFile
  activeBugId: string | null
  onSelectBug: (bugId: string | null) => void
  fixedBugs: Record<string, string>
  onApplyFix: (bug: CodeBug) => void
  onRevertFix: (bugId: string) => void
}

type TokenKind = 'plain' | 'comment' | 'string' | 'keyword' | 'number' | 'key'

interface Token {
  text: string
  kind: TokenKind
}

const TS_KEYWORDS = new Set([
  'import', 'from', 'export', 'default', 'const', 'let', 'var', 'function',
  'return', 'if', 'else', 'try', 'catch', 'async', 'await', 'new', 'throw',
  'interface', 'type', 'true', 'false', 'null', 'undefined',
])

const PY_KEYWORDS = new Set([
  'import', 'from', 'def', 'return', 'if', 'else', 'elif', 'and', 'or', 'not',
  'in', 'for', 'None', 'True', 'False', 'class', 'try', 'except', 'with', 'as',
])

function tokenizeLine(line: string, language: ReviewFile['language']): Token[] {
  if (!line) return [{ text: ' ', kind: 'plain' }]

  const tokens: Token[] = []
  let i = 0
  const n = line.length

  const push = (text: string, kind: TokenKind) => {
    if (!text) return
    tokens.push({ text, kind })
  }

  while (i < n) {
    // Line comments
    if (
      (language === 'typescript' && line[i] === '/' && line[i + 1] === '/') ||
      (language === 'python' && line[i] === '#')
    ) {
      push(line.slice(i), 'comment')
      break
    }

    // Strings (', ", `)
    const ch = line[i]
    if (ch === '"' || ch === "'" || (language === 'typescript' && ch === '`')) {
      const quote = ch
      let j = i + 1
      while (j < n && line[j] !== quote) {
        if (line[j] === '\\' && j + 1 < n) j += 2
        else j += 1
      }
      if (j < n) j += 1
      const slice = line.slice(i, j)
      // JSON property keys vs values
      if (language === 'json' && line.slice(j).trimStart().startsWith(':')) {
        push(slice, 'key')
      } else {
        push(slice, 'string')
      }
      i = j
      continue
    }

    // Python f-string prefix
    if (language === 'python' && ch === 'f' && (line[i + 1] === '"' || line[i + 1] === "'")) {
      const quote = line[i + 1]
      let j = i + 2
      while (j < n && line[j] !== quote) {
        if (line[j] === '\\' && j + 1 < n) j += 2
        else j += 1
      }
      if (j < n) j += 1
      push(line.slice(i, j), 'string')
      i = j
      continue
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_$]/.test(line[i - 1]))) {
      let j = i + 1
      while (j < n && /[0-9.]/.test(line[j])) j += 1
      push(line.slice(i, j), 'number')
      i = j
      continue
    }

    // Identifiers / keywords
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1
      while (j < n && /[A-Za-z0-9_$]/.test(line[j])) j += 1
      const word = line.slice(i, j)
      const isKw =
        (language === 'typescript' && TS_KEYWORDS.has(word)) ||
        (language === 'python' && PY_KEYWORDS.has(word)) ||
        (language === 'json' && (word === 'true' || word === 'false' || word === 'null'))
      push(word, isKw ? 'keyword' : 'plain')
      i = j
      continue
    }

    // Plain characters
    let j = i + 1
    while (
      j < n &&
      !/[A-Za-z0-9_$"'`#]/.test(line[j]) &&
      !(language === 'typescript' && line[j] === '/' && line[j + 1] === '/')
    ) {
      j += 1
    }
    push(line.slice(i, j), 'plain')
    i = j
  }

  return tokens
}

const TOKEN_CLASSES: Record<TokenKind, string> = {
  plain: 'text-[#DCE3EE]',
  comment: 'text-[#64748B] italic',
  string: 'text-[#86EFAC]',
  keyword: 'text-[#C4B5FD]',
  number: 'text-[#FCD34D]',
  key: 'text-[#93C5FD]',
}

function getSeverityMeta(severity: BugSeverity) {
  switch (severity) {
    case 'critical':
      return {
        label: 'Critical',
        Icon: ShieldAlert,
        textClass: 'text-[#F87171]',
        rowTint: 'bg-[#EF4444]/[0.09] hover:bg-[#EF4444]/[0.14]',
        rowSelectedTint: 'bg-[#EF4444]/[0.16]',
        markerClass: 'bg-[#F87171]',
      }
    case 'high':
      return {
        label: 'High',
        Icon: AlertTriangle,
        textClass: 'text-[#FB923C]',
        rowTint: 'bg-[#F97316]/[0.08] hover:bg-[#F97316]/[0.13]',
        rowSelectedTint: 'bg-[#F97316]/[0.15]',
        markerClass: 'bg-[#FB923C]',
      }
    case 'medium':
      return {
        label: 'Medium',
        Icon: AlertTriangle,
        textClass: 'text-[#FBBF24]',
        rowTint: 'bg-[#F59E0B]/[0.07] hover:bg-[#F59E0B]/[0.12]',
        rowSelectedTint: 'bg-[#F59E0B]/[0.14]',
        markerClass: 'bg-[#FBBF24]',
      }
    case 'low':
      return {
        label: 'Low',
        Icon: Info,
        textClass: 'text-[#60A5FA]',
        rowTint: 'bg-[#3B82F6]/[0.07] hover:bg-[#3B82F6]/[0.12]',
        rowSelectedTint: 'bg-[#3B82F6]/[0.14]',
        markerClass: 'bg-[#60A5FA]',
      }
  }
}

export const InteractiveCodeViewer: React.FC<InteractiveCodeViewerProps> = ({
  file,
  activeBugId,
  onSelectBug,
  fixedBugs,
  onApplyFix,
  onRevertFix,
}) => {
  const toast = useToast()
  const [isExpanded, setIsExpanded] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const lines = useMemo(() => file.content.split('\n'), [file.content])

  const bugByLine = useMemo(() => {
    const map = new Map<number, CodeBug>()
    for (const bug of file.bugs) {
      map.set(bug.lineNumber, bug)
    }
    return map
  }, [file.bugs])

  // Scroll the selected bug line into view smoothly when activeBugId changes
  useEffect(() => {
    if (!activeBugId) return
    const bug = file.bugs.find((b) => b.id === activeBugId)
    if (!bug) return
    const el = document.getElementById(`code-line-${file.id}-${bug.lineNumber}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [activeBugId, file.id, file.bugs])

  const openBugCount = file.bugs.filter((b) => !fixedBugs[b.id]).length
  const activeBugIndex = file.bugs.findIndex((b) => b.id === activeBugId)

  const handleCopyText = async (text: string, id: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      toast(message)
      setTimeout(() => setCopiedId(null), 1800)
    } catch {
      toast('Clipboard access blocked.', 'err')
    }
  }

  const jumpToIndex = (nextIndex: number) => {
    if (file.bugs.length === 0) return
    const wrapped = (nextIndex + file.bugs.length) % file.bugs.length
    onSelectBug(file.bugs[wrapped].id)
  }

  return (
    <section
      aria-label={`Source code for ${file.path}`}
      className={`flex flex-col overflow-hidden rounded-lg border border-[#242B38] bg-[#0D1016] ${
        isExpanded ? 'fixed inset-4 z-50 shadow-2xl' : 'h-full min-h-[540px]'
      }`}
    >
      {/* File Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#202632] bg-[#12161E] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <FileCode2 size={16} className="shrink-0 text-[#8B9CF6]" aria-hidden />
          <span className="mono truncate text-[13px] font-medium text-[#F1F5F9]">
            {file.path}
          </span>
          <span className="hidden items-center gap-1.5 text-xs text-[#7C8797] sm:inline-flex">
            <span aria-hidden>·</span>
            <span className="capitalize">{file.language}</span>
            <span aria-hidden>·</span>
            <span className="tabular-nums">{lines.length} lines</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick issue line jumpers */}
          {file.bugs.length > 0 ? (
            <div className="flex items-center gap-1 rounded-md bg-[#0B0E14] p-0.5 border border-[#202632]">
              {file.bugs.map((bug) => {
                const isFixed = Boolean(fixedBugs[bug.id])
                const isActive = activeBugId === bug.id
                const meta = getSeverityMeta(bug.severity)
                return (
                  <button
                    key={bug.id}
                    type="button"
                    onClick={() => onSelectBug(isActive ? null : bug.id)}
                    className={`mono whitespace-nowrap rounded px-2 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#252D3D] text-[#F1F5F9]'
                        : isFixed
                          ? 'text-[#4ADE80] hover:bg-[#181D27]'
                          : `${meta.textClass} hover:bg-[#181D27]`
                    }`}
                    title={`Line ${bug.lineNumber}: ${bug.title}`}
                  >
                    L{bug.lineNumber}
                  </button>
                )
              })}
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4ADE80]">
              <ShieldCheck size={14} aria-hidden />
              No security issues
            </span>
          )}

          <button
            type="button"
            onClick={() => handleCopyText(file.content, 'full-file', 'File code copied.')}
            className="icon-btn"
            aria-label="Copy source code"
            title="Copy source code"
          >
            {copiedId === 'full-file' ? <Check size={15} className="text-[#4ADE80]" /> : <Copy size={15} />}
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="icon-btn"
            aria-label={isExpanded ? 'Exit full screen' : 'Expand full screen'}
            title={isExpanded ? 'Exit full screen' : 'Expand full screen'}
          >
            {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {/* Code Viewport */}
      <div className="flex-1 overflow-auto font-mono text-[13px] leading-[1.65]">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((rawLine, index) => {
              const lineNum = index + 1
              const bug = bugByLine.get(lineNum)
              const isFixed = bug ? Boolean(fixedBugs[bug.id]) : false
              const isSelected = bug ? activeBugId === bug.id : false
              const displayedLine = isFixed && bug ? fixedBugs[bug.id] : rawLine
              const meta = bug ? getSeverityMeta(bug.severity) : null
              const tokens = tokenizeLine(displayedLine, file.language)

              const rowClass = bug
                ? isFixed
                  ? 'bg-[#22C55E]/[0.08] hover:bg-[#22C55E]/[0.12] cursor-pointer'
                  : isSelected
                    ? `${meta!.rowSelectedTint} cursor-pointer`
                    : `${meta!.rowTint} cursor-pointer`
                : 'hover:bg-[#141923]'

              return (
                <React.Fragment key={lineNum}>
                  <tr
                    id={`code-line-${file.id}-${lineNum}`}
                    onClick={() => {
                      if (bug) {
                        onSelectBug(isSelected ? null : bug.id)
                      }
                    }}
                    className={`transition-colors duration-100 ${rowClass}`}
                  >
                    {/* Line Gutter */}
                    <td className="w-14 select-none border-r border-[#1C222E] px-3 py-0.5 text-right text-xs tabular-nums text-[#5B6678]">
                      <div className="flex items-center justify-end gap-2">
                        {bug ? (
                          <span
                            className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                              isFixed ? 'bg-[#4ADE80]' : meta!.markerClass
                            }`}
                            aria-hidden
                          />
                        ) : null}
                        <span>{lineNum}</span>
                      </div>
                    </td>

                    {/* Syntax-Highlighted Code Line */}
                    <td className="px-4 py-0.5">
                      <div className="flex items-center justify-between gap-6">
                        <code className="whitespace-pre">
                          {tokens.map((tok, tIdx) => (
                            <span key={tIdx} className={TOKEN_CLASSES[tok.kind]}>
                              {tok.text}
                            </span>
                          ))}
                        </code>

                        {bug && meta && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              onSelectBug(isSelected ? null : bug.id)
                            }}
                            className={`ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-2 py-0.5 font-sans text-xs font-medium transition-colors cursor-pointer ${
                              isFixed
                                ? 'bg-[#14291E] text-[#4ADE80] hover:bg-[#193526]'
                                : isSelected
                                  ? 'bg-[#242B3B] text-[#F1F5F9]'
                                  : `bg-[#161B26] ${meta.textClass} hover:bg-[#1E2534]`
                            }`}
                          >
                            {isFixed ? (
                              <>
                                <CheckCircle2 size={12} aria-hidden />
                                <span>Fixed</span>
                              </>
                            ) : (
                              <>
                                <meta.Icon size={12} aria-hidden />
                                <span>{meta.label}</span>
                                <span className="hidden text-[#7C8797] xl:inline">· {bug.title}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* Inline Security Detail Row */}
                  {bug && isSelected && meta && (
                    <tr className="border-y border-[#242B38] bg-[#121620]">
                      <td colSpan={2} className="p-0">
                        <div className="px-6 py-4 font-sans">
                          {/* Top metadata + actions */}
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className={`inline-flex items-center gap-1 font-semibold ${isFixed ? 'text-[#4ADE80]' : meta.textClass}`}>
                                {isFixed ? <CheckCircle2 size={14} aria-hidden /> : <meta.Icon size={14} aria-hidden />}
                                {isFixed ? 'Resolved' : meta.label}
                              </span>
                              <span className="text-[#4B5568]" aria-hidden>·</span>
                              <span className="mono text-[#9AA4B2]">{bug.ruleId}</span>
                              <span className="text-[#4B5568]" aria-hidden>·</span>
                              <span className="text-[#9AA4B2]">{bug.category}</span>
                              <span className="text-[#4B5568]" aria-hidden>·</span>
                              <span className="mono tabular-nums text-[#7C8797]">Line {bug.lineNumber}</span>
                            </div>

                            <div className="flex items-center gap-2">
                              {file.bugs.length > 1 && (
                                <div className="flex items-center gap-1 mr-1 text-xs text-[#9AA4B2]">
                                  <button
                                    type="button"
                                    onClick={() => jumpToIndex(activeBugIndex - 1)}
                                    className="icon-btn !h-7 !w-7"
                                    aria-label="Previous security issue"
                                    title="Previous issue in file"
                                  >
                                    <ChevronLeft size={14} />
                                  </button>
                                  <span className="tabular-nums px-1">
                                    {activeBugIndex + 1}/{file.bugs.length}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => jumpToIndex(activeBugIndex + 1)}
                                    className="icon-btn !h-7 !w-7"
                                    aria-label="Next security issue"
                                    title="Next issue in file"
                                  >
                                    <ChevronRight size={14} />
                                  </button>
                                </div>
                              )}

                              {bug.fixedCodeSnippet && (
                                isFixed ? (
                                  <button
                                    type="button"
                                    onClick={() => onRevertFix(bug.id)}
                                    className="btn !py-1 text-xs whitespace-nowrap"
                                  >
                                    <RotateCcw size={13} aria-hidden />
                                    Revert
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onApplyFix(bug)}
                                    className="btn btn-primary !py-1 text-xs whitespace-nowrap"
                                  >
                                    <Wrench size={13} aria-hidden />
                                    Apply fix
                                  </button>
                                )
                              )}
                            </div>
                          </div>

                          {/* Title & concise explanation */}
                          <h4 className="mt-2.5 text-[15px] font-semibold text-[#F1F5F9]">
                            {bug.title}
                          </h4>
                          <p className="mt-1 text-[13px] leading-relaxed text-[#CBD5E1] max-w-3xl">
                            {bug.description}
                          </p>

                          {/* Impact & Fix in clean 2-column layout without nested boxes */}
                          <div className="mt-3.5 grid gap-4 border-t border-[#202634] pt-3.5 md:grid-cols-2">
                            <div>
                              <div className="text-xs font-semibold text-[#9AA4B2]">Security risk</div>
                              <p className="mt-1 text-[13px] leading-relaxed text-[#CBD5E1]">
                                {bug.impact}
                              </p>
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-[#9AA4B2]">Recommended fix</div>
                              <p className="mt-1 text-[13px] leading-relaxed text-[#CBD5E1]">
                                {bug.suggestedFix}
                              </p>
                            </div>
                          </div>

                          {/* Clean diff preview */}
                          {bug.fixedCodeSnippet && (
                            <div className="mt-3.5 overflow-hidden rounded-md border border-[#222938] bg-[#090C11]">
                              <div className="flex items-center justify-between border-b border-[#1D2330] px-3 py-1.5 text-xs text-[#7C8797]">
                                <span>Suggested line change</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyText(
                                      bug.fixedCodeSnippet!,
                                      `fix-${bug.id}`,
                                      'Fix snippet copied.'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-[#9AA4B2] hover:text-[#F1F5F9] cursor-pointer"
                                >
                                  {copiedId === `fix-${bug.id}` ? (
                                    <Check size={12} className="text-[#4ADE80]" />
                                  ) : (
                                    <Copy size={12} />
                                  )}
                                  <span>Copy</span>
                                </button>
                              </div>
                              <div className="mono overflow-x-auto py-2 text-xs leading-relaxed">
                                <div className="bg-[#EF4444]/[0.10] px-3 py-0.5 text-[#FCA5A5] whitespace-pre">
                                  - {rawLine}
                                </div>
                                <div className="bg-[#22C55E]/[0.10] px-3 py-0.5 text-[#86EFAC] whitespace-pre">
                                  + {bug.fixedCodeSnippet}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Quiet bottom status bar (only real file state, zero fake telemetry) */}
      <div className="flex items-center justify-between border-t border-[#202632] bg-[#12161E] px-4 py-2 text-xs text-[#7C8797]">
        <span className="tabular-nums">
          {openBugCount === 0
            ? 'All security issues resolved in this file'
            : `${openBugCount} open security ${openBugCount === 1 ? 'issue' : 'issues'} in this file`}
        </span>
        <span className="hidden sm:inline">
          Click any highlighted line to inspect or apply a fix
        </span>
      </div>
    </section>
  )
}
