import React, { useState, useEffect } from 'react'
import {
  ShieldAlert,
  AlertTriangle,
  Info,
  Copy,
  Check,
  Sparkles,
  Maximize2,
  Minimize2,
  Wrench,
  ChevronDown,
  ChevronUp,
  FileCode2,
  X
} from 'lucide-react'
import type { ReviewFile, CodeBug } from '../../data/codeReviewData'
import { useToast } from '../ui'

interface InteractiveCodeViewerProps {
  file: ReviewFile
  activeBugId?: string | null
  onClose?: () => void
  onApplyFix?: (fileId: string, bugId: string, newSnippet: string) => void
}

export const InteractiveCodeViewer: React.FC<InteractiveCodeViewerProps> = ({
  file,
  activeBugId,
  onClose,
  onApplyFix
}) => {
  const toast = useToast()
  const [selectedBugId, setSelectedBugId] = useState<string | null>(activeBugId || null)
  const [diffModeBugId, setDiffModeBugId] = useState<string | null>(null)
  const [copiedLine, setCopiedLine] = useState<number | null>(null)
  const [isExpanded, setIsExpanded] = useState(false)
  const [appliedFixes, setAppliedFixes] = useState<Record<string, boolean>>({})

  // If activeBugId prop changes, sync selection
  useEffect(() => {
    if (activeBugId) {
      setSelectedBugId(activeBugId)
    } else if (file.bugs.length > 0) {
      setSelectedBugId(file.bugs[0].id)
    }
  }, [activeBugId, file])

  const lines = file.content.split('\n')

  const copyLine = (lineNum: number, lineContent: string) => {
    navigator.clipboard.writeText(lineContent)
    setCopiedLine(lineNum)
    toast(`Copied line ${lineNum} to clipboard.`)
    setTimeout(() => setCopiedLine(null), 2000)
  }

  const handleApplyFix = (bug: CodeBug) => {
    if (!bug.fixedCodeSnippet) return
    setAppliedFixes(prev => ({ ...prev, [bug.id]: true }))
    onApplyFix?.(file.id, bug.id, bug.fixedCodeSnippet)
    toast(`AI Fix applied to line ${bug.lineNumber}!`)
  }

  const getSeverityPill = (sev: CodeBug['severity']) => {
    switch (sev) {
      case 'critical':
        return <span className="inline-flex items-center gap-1 rounded bg-[#EF4444]/20 border border-[#EF4444]/40 px-2 py-0.5 text-xs font-semibold text-[#F87171]"><ShieldAlert size={12} /> Critical</span>
      case 'high':
        return <span className="inline-flex items-center gap-1 rounded bg-[#F97316]/20 border border-[#F97316]/40 px-2 py-0.5 text-xs font-semibold text-[#FB923C]"><AlertTriangle size={12} /> High</span>
      case 'medium':
        return <span className="inline-flex items-center gap-1 rounded bg-[#F59E0B]/20 border border-[#F59E0B]/40 px-2 py-0.5 text-xs font-semibold text-[#FBBF24]"><AlertTriangle size={12} /> Medium</span>
      case 'low':
        return <span className="inline-flex items-center gap-1 rounded bg-[#3B82F6]/20 border border-[#3B82F6]/40 px-2 py-0.5 text-xs font-semibold text-[#60A5FA]"><Info size={12} /> Low</span>
      default:
        return <span className="inline-flex items-center gap-1 rounded bg-gray-500/20 border border-gray-500/40 px-2 py-0.5 text-xs font-semibold text-gray-300"><Info size={12} /> Info</span>
    }
  }

  return (
    <div className={`card overflow-hidden rounded-xl border border-[#272D38] bg-[#0E1217] shadow-2xl transition-all duration-200 ${isExpanded ? 'fixed inset-4 z-50 flex flex-col' : 'my-4'}`}>
      {/* File Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222834] bg-[#12161E] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 items-center justify-center rounded bg-elev text-accent">
            <FileCode2 size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="mono text-sm font-semibold text-ink truncate">{file.path}</span>
              <span className="rounded bg-elev px-2 py-0.5 text-[11px] font-mono text-mute uppercase">{file.language}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-sub mt-0.5">
              <span>{lines.length} lines</span>
              <span>•</span>
              <span className="text-[#F87171] font-medium">{file.bugs.length} detected bug{file.bugs.length !== 1 ? 's' : ''} in code</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {file.bugs.length > 0 && (
            <div className="flex items-center gap-1.5 bg-[#191E27] px-2 py-1 rounded text-xs text-sub">
              <span>Jump to bug:</span>
              {file.bugs.map(b => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBugId(b.id === selectedBugId ? null : b.id)}
                  className={`px-1.5 py-0.5 rounded font-mono text-xs transition-colors ${selectedBugId === b.id ? 'bg-[#EF4444] text-white font-bold' : 'bg-surf hover:bg-elev text-sub'}`}
                  title={`Line ${b.lineNumber}: ${b.title}`}
                >
                  L{b.lineNumber}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(file.content)
              toast('Full file content copied.')
            }}
            className="icon-btn"
            title="Copy file content"
          >
            <Copy size={15} />
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(v => !v)}
            className="icon-btn"
            title={isExpanded ? 'Collapse' : 'Expand full screen'}
          >
            {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="icon-btn hover:text-err"
              title="Close code viewer"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Code Viewer Container */}
      <div className={`overflow-x-auto font-mono text-[13px] leading-relaxed select-text ${isExpanded ? 'flex-1 overflow-y-auto' : 'max-h-[560px] overflow-y-auto'}`}>
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((lineContent, index) => {
              const lineNum = index + 1
              const bugOnThisLine = file.bugs.find(b => b.lineNumber === lineNum)
              const isBugLine = !!bugOnThisLine
              const isSelectedBug = bugOnThisLine && selectedBugId === bugOnThisLine.id
              const isFixed = bugOnThisLine && appliedFixes[bugOnThisLine.id]

              return (
                <React.Fragment key={lineNum}>
                  {/* Source Code Line Row */}
                  <tr
                    id={`file-line-${lineNum}`}
                    className={`group transition-colors ${
                      isSelectedBug
                        ? 'bg-[#EF4444]/15 border-l-4 border-l-[#EF4444]'
                        : isBugLine
                        ? 'bg-[#EF4444]/5 hover:bg-[#EF4444]/10 border-l-2 border-l-[#EF4444]/50'
                        : 'hover:bg-[#161B23]'
                    }`}
                  >
                    {/* Line Number Column */}
                    <td className="w-14 select-none px-3 py-1 text-right text-xs text-mute/60 border-r border-[#222834] group-hover:text-mute">
                      <div className="flex items-center justify-end gap-1.5">
                        {isBugLine && (
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${isFixed ? 'bg-[#22C55E]' : 'bg-[#EF4444] animate-pulse'}`}
                            title={isFixed ? 'Fix Applied' : 'Bug Detected on this line'}
                          />
                        )}
                        <span>{lineNum}</span>
                      </div>
                    </td>

                    {/* Code Content Column */}
                    <td className="px-4 py-1 text-ink whitespace-pre font-mono">
                      <div className="flex items-center justify-between gap-4">
                        <span className={isBugLine && !isFixed ? 'text-[#FCA5A5] font-medium' : isFixed ? 'text-[#86EFAC]' : ''}>
                          {isFixed && bugOnThisLine?.fixedCodeSnippet
                            ? bugOnThisLine.fixedCodeSnippet
                            : lineContent || ' '}
                        </span>

                        {/* Interactive toggle button on the line */}
                        {bugOnThisLine && (
                          <button
                            type="button"
                            onClick={() => setSelectedBugId(selectedBugId === bugOnThisLine.id ? null : bugOnThisLine.id)}
                            className="opacity-90 hover:opacity-100 flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-sans font-medium transition-transform cursor-pointer shadow-sm ml-auto"
                            style={{
                              backgroundColor: isFixed ? '#166534' : '#991B1B',
                              color: '#FFFFFF'
                            }}
                          >
                            <ShieldAlert size={12} />
                            <span>{isFixed ? 'Fixed' : 'Inspect Bug'}</span>
                            {selectedBugId === bugOnThisLine.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* IN-LINE BUG INSPECTION & FIX DRAWER DIRECTLY UNDER THE LINE OF CODE */}
                  {bugOnThisLine && selectedBugId === bugOnThisLine.id && (
                    <tr className="bg-[#121620] border-y border-[#2E3646]">
                      <td colSpan={2} className="p-0">
                        <div className="p-4 bg-gradient-to-b from-[#141822] to-[#0F131A] text-sans">
                          {/* Bug Banner Header */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#232B3B]">
                            <div className="flex items-center gap-2">
                              {getSeverityPill(bugOnThisLine.severity)}
                              <span className="mono text-xs text-mute font-semibold">{bugOnThisLine.ruleId}</span>
                              <span className="text-xs text-sub">via {bugOnThisLine.tool}</span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setDiffModeBugId(diffModeBugId === bugOnThisLine.id ? null : bugOnThisLine.id)}
                                className="btn !py-1 text-xs"
                              >
                                {diffModeBugId === bugOnThisLine.id ? 'Hide Diff' : 'View AI Diff'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApplyFix(bugOnThisLine)}
                                className="btn btn-primary !py-1 text-xs"
                                disabled={isFixed}
                              >
                                <Sparkles size={13} />
                                <span>{isFixed ? 'Fix Applied ✓' : 'Auto-Fix Line'}</span>
                              </button>
                            </div>
                          </div>

                          {/* Bug Title & Explanation */}
                          <div className="mt-3">
                            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                              <span>{bugOnThisLine.title}</span>
                              <span className="text-xs font-normal text-[#F87171]">(Line {bugOnThisLine.lineNumber})</span>
                            </h4>
                            <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                              {bugOnThisLine.description}
                            </p>
                          </div>

                          {/* Impact description */}
                          <div className="mt-2.5 rounded bg-[#1A1F2B] p-2.5 border border-[#273040]">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#F87171]">Security Impact: </span>
                            <span className="text-xs text-sub">{bugOnThisLine.impact}</span>
                          </div>

                          {/* Suggested Action & Fix Code Block */}
                          <div className="mt-3">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-accent mb-1 flex items-center gap-1.5">
                              <Wrench size={12} />
                              <span>Recommended Solution</span>
                            </div>
                            <p className="text-xs text-sub mb-2">{bugOnThisLine.suggestedFix}</p>

                            {/* Diff View or Proposed Code Snippet */}
                            {bugOnThisLine.fixedCodeSnippet && (
                              <div className="rounded border border-[#273040] bg-[#0A0D12] overflow-hidden text-xs">
                                <div className="flex items-center justify-between bg-[#141923] px-3 py-1.5 border-b border-[#222834]">
                                  <span className="text-mute font-mono">Suggested replacement:</span>
                                  <button
                                    type="button"
                                    onClick={() => copyLine(lineNum, bugOnThisLine.fixedCodeSnippet!)}
                                    className="text-sub hover:text-ink flex items-center gap-1 text-[11px]"
                                  >
                                    {copiedLine === lineNum ? <Check size={12} className="text-ok" /> : <Copy size={12} />}
                                    <span>Copy fix</span>
                                  </button>
                                </div>

                                {diffModeBugId === bugOnThisLine.id ? (
                                  <div className="p-3 font-mono text-xs space-y-1">
                                    <div className="text-[#F87171] bg-[#EF4444]/10 px-2 py-1 rounded">
                                      - {lineContent}
                                    </div>
                                    <div className="text-[#4ADE80] bg-[#22C55E]/10 px-2 py-1 rounded">
                                      + {bugOnThisLine.fixedCodeSnippet}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="p-3 font-mono text-xs text-[#4ADE80]">
                                    {bugOnThisLine.fixedCodeSnippet}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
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

      {/* Code Viewer Footer */}
      <div className="flex items-center justify-between border-t border-[#222834] bg-[#12161E] px-4 py-2.5 text-xs text-sub">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
            <span>Bug highlighted on line</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
            <span>AI Auto-fix available</span>
          </span>
        </div>
        <div>
          Click <span className="font-semibold text-ink">"Inspect Bug"</span> on any highlighted line to view vulnerability analysis & AI Fix.
        </div>
      </div>
    </div>
  )
}
