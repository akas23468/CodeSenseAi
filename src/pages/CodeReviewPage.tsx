import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Info,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  SAMPLE_REVIEW_FILES,
  SEVERITY_RANK,
  type BugSeverity,
  type CodeBug,
  type SecurityCategory,
} from '../data/codeReviewData'
import { InteractiveCodeViewer } from '../components/codereview/InteractiveCodeViewer'
import { useToast } from '../components/ui'

const SEVERITY_FILTERS: { value: BugSeverity | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

const SEVERITY_TEXT_COLOR: Record<BugSeverity, string> = {
  critical: 'text-[#F87171]',
  high: 'text-[#FB923C]',
  medium: 'text-[#FBBF24]',
  low: 'text-[#60A5FA]',
}

function SeverityIcon({ severity, size = 13 }: { severity: BugSeverity; size?: number }) {
  if (severity === 'critical') return <ShieldAlert size={size} className="text-[#F87171] shrink-0" aria-hidden />
  if (severity === 'high') return <AlertTriangle size={size} className="text-[#FB923C] shrink-0" aria-hidden />
  if (severity === 'medium') return <AlertTriangle size={size} className="text-[#FBBF24] shrink-0" aria-hidden />
  return <Info size={size} className="text-[#60A5FA] shrink-0" aria-hidden />
}

export default function CodeReviewPage() {
  const toast = useToast()
  const [sidebarTab, setSidebarTab] = useState<'files' | 'security'>('files')
  const [activeFileId, setActiveFileId] = useState<string>(SAMPLE_REVIEW_FILES[0].id)
  const [activeBugId, setActiveBugId] = useState<string | null>(SAMPLE_REVIEW_FILES[0].bugs[0]?.id ?? null)
  const [severityFilter, setSeverityFilter] = useState<BugSeverity | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [fixedBugs, setFixedBugs] = useState<Record<string, string>>({})
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({})

  // Flatten all bugs with their parent file metadata for accurate counts & Security tab
  const allFindings = useMemo(() => {
    return SAMPLE_REVIEW_FILES.flatMap((file) =>
      file.bugs.map((bug) => ({ file, bug }))
    ).sort((a, b) => SEVERITY_RANK[a.bug.severity] - SEVERITY_RANK[b.bug.severity])
  }, [])

  const openTotalCount = useMemo(
    () => allFindings.filter(({ bug }) => !fixedBugs[bug.id]).length,
    [allFindings, fixedBugs]
  )

  const openCriticalCount = useMemo(
    () => allFindings.filter(({ bug }) => !fixedBugs[bug.id] && bug.severity === 'critical').length,
    [allFindings, fixedBugs]
  )

  // Filtered files for the Files tab
  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return SAMPLE_REVIEW_FILES.filter((file) => {
      const matchesSeverity =
        severityFilter === 'all' ||
        file.bugs.some((bug) => bug.severity === severityFilter)

      const matchesQuery =
        !q ||
        file.displayName.toLowerCase().includes(q) ||
        file.path.toLowerCase().includes(q) ||
        file.bugs.some(
          (b) =>
            b.title.toLowerCase().includes(q) ||
            b.ruleId.toLowerCase().includes(q) ||
            b.category.toLowerCase().includes(q)
        )

      return matchesSeverity && matchesQuery
    })
  }, [searchQuery, severityFilter])

  // Filtered & grouped findings for the Security tab
  const groupedFindings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = allFindings.filter(({ file, bug }) => {
      const matchesSeverity = severityFilter === 'all' || bug.severity === severityFilter
      const matchesQuery =
        !q ||
        bug.title.toLowerCase().includes(q) ||
        bug.ruleId.toLowerCase().includes(q) ||
        bug.category.toLowerCase().includes(q) ||
        file.displayName.toLowerCase().includes(q) ||
        file.path.toLowerCase().includes(q)
      return matchesSeverity && matchesQuery
    })

    const groups = new Map<SecurityCategory, typeof filtered>()
    for (const item of filtered) {
      const list = groups.get(item.bug.category) ?? []
      list.push(item)
      groups.set(item.bug.category, list)
    }
    return Array.from(groups.entries())
  }, [allFindings, searchQuery, severityFilter])

  const activeFile = useMemo(
    () => SAMPLE_REVIEW_FILES.find((f) => f.id === activeFileId) ?? SAMPLE_REVIEW_FILES[0],
    [activeFileId]
  )

  const handleOpenFile = (fileId: string) => {
    setActiveFileId(fileId)
    const target = SAMPLE_REVIEW_FILES.find((f) => f.id === fileId)
    if (target) {
      const matchingBug =
        severityFilter === 'all'
          ? target.bugs[0]
          : target.bugs.find((b) => b.severity === severityFilter) ?? target.bugs[0]
      setActiveBugId(matchingBug?.id ?? null)
    }
  }

  const handleOpenFinding = (fileId: string, bugId: string) => {
    setActiveFileId(fileId)
    setActiveBugId(bugId)
  }

  const handleApplyFix = (bug: CodeBug) => {
    if (!bug.fixedCodeSnippet) return
    setFixedBugs((prev) => ({ ...prev, [bug.id]: bug.fixedCodeSnippet! }))
    toast(`Applied fix for line ${bug.lineNumber}.`)
  }

  const handleRevertFix = (bugId: string) => {
    setFixedBugs((prev) => {
      const next = { ...prev }
      delete next[bugId]
      return next
    })
    toast('Reverted line to original code.')
  }

  const toggleCategory = (category: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [category]: !prev[category] }))
  }

  return (
    <div className="mx-auto flex h-full max-w-[1440px] flex-col gap-4">
      {/* Focused Header Row: Title + Live Security Summary + Severity Filter */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F1F5F9]">Code Review</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#9AA4B2] tabular-nums">
            <span>{SAMPLE_REVIEW_FILES.length} files</span>
            <span aria-hidden>·</span>
            <span>
              {openTotalCount} open security {openTotalCount === 1 ? 'issue' : 'issues'}
            </span>
            {openCriticalCount > 0 && (
              <>
                <span aria-hidden>·</span>
                <span className="font-medium text-[#F87171]">
                  {openCriticalCount} critical
                </span>
              </>
            )}
          </div>
        </div>

        {/* Clean Segmented Severity Filter */}
        <div
          role="group"
          aria-label="Filter by severity"
          className="inline-flex items-center gap-0.5 rounded-lg border border-[#242B38] bg-[#101318] p-1"
        >
          {SEVERITY_FILTERS.map((f) => {
            const active = severityFilter === f.value
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setSeverityFilter(f.value)}
                aria-pressed={active}
                className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#202736] text-[#F1F5F9]'
                    : 'text-[#9AA4B2] hover:text-[#F1F5F9]'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Two-Pane Workspace: Files & Security Sidebar + Syntax-Highlighted Code Viewer */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[290px_1fr]">
        {/* Left Navigation Panel: Files & Security */}
        <aside className="flex min-h-[340px] flex-col overflow-hidden rounded-lg border border-[#242B38] bg-[#101318] lg:h-[calc(100vh-160px)]">
          {/* Sidebar Mode Switcher: Files | Security */}
          <div className="grid grid-cols-2 border-b border-[#202632] bg-[#12161E] p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setSidebarTab('files')}
              className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                sidebarTab === 'files'
                  ? 'bg-[#1D2331] text-[#F1F5F9]'
                  : 'text-[#9AA4B2] hover:text-[#F1F5F9]'
              }`}
            >
              <span>Files</span>
              <span className="tabular-nums text-[#7C8797]">{filteredFiles.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('security')}
              className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                sidebarTab === 'security'
                  ? 'bg-[#1D2331] text-[#F1F5F9]'
                  : 'text-[#9AA4B2] hover:text-[#F1F5F9]'
              }`}
            >
              <span>Security</span>
              <span className="tabular-nums text-[#7C8797]">{openTotalCount}</span>
            </button>
          </div>

          {/* Lightweight Search Input */}
          <div className="border-b border-[#202632] px-3 py-2">
            <div className="flex items-center gap-2 rounded-md border border-[#242B38] bg-[#0B0D10] px-2.5 py-1.5 focus-within:border-[#8B9CF6]">
              <Search size={13} className="shrink-0 text-[#7C8797]" aria-hidden />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={sidebarTab === 'files' ? 'Filter files...' : 'Filter security issues...'}
                aria-label="Filter files or security issues"
                className="w-full bg-transparent text-xs text-[#F1F5F9] placeholder:text-[#64748B] outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#7C8797] hover:text-[#F1F5F9] cursor-pointer"
                  aria-label="Clear filter"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable List Body */}
          <div className="flex-1 overflow-y-auto p-2">
            {sidebarTab === 'files' ? (
              filteredFiles.length === 0 ? (
                <div className="px-3 py-8 text-center text-xs text-[#7C8797]">
                  No files match the current filter.
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {filteredFiles.map((file) => {
                    const isSelected = file.id === activeFile.id
                    const openInFile = file.bugs.filter((b) => !fixedBugs[b.id])
                    const highestSeverity = openInFile.length
                      ? [...openInFile].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity])[0].severity
                      : null

                    return (
                      <li key={file.id}>
                        <button
                          type="button"
                          onClick={() => handleOpenFile(file.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#1D2331] text-[#F1F5F9]'
                              : 'text-[#9AA4B2] hover:bg-[#161B24] hover:text-[#F1F5F9]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <FileCode2
                              size={14}
                              className={isSelected ? 'shrink-0 text-[#8B9CF6]' : 'shrink-0 text-[#64748B]'}
                              aria-hidden
                            />
                            <div className="min-w-0">
                              <div className="mono truncate text-xs font-medium">
                                {file.displayName}
                              </div>
                              <div className="truncate text-[11px] text-[#64748B]">
                                {file.path}
                              </div>
                            </div>
                          </div>

                          {openInFile.length > 0 && highestSeverity ? (
                            <span
                              className={`mono shrink-0 text-xs font-semibold tabular-nums ${SEVERITY_TEXT_COLOR[highestSeverity]}`}
                              title={`${openInFile.length} open security ${openInFile.length === 1 ? 'issue' : 'issues'}`}
                            >
                              {openInFile.length}
                            </span>
                          ) : (
                            <ShieldCheck
                              size={14}
                              className="shrink-0 text-[#4ADE80]"
                              aria-label="Clean"
                            />
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )
            ) : groupedFindings.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-[#7C8797]">
                No security issues match the current filter.
              </div>
            ) : (
              <div className="space-y-2">
                {groupedFindings.map(([category, items]) => {
                  const isCollapsed = Boolean(collapsedCategories[category])
                  const openInCategory = items.filter(({ bug }) => !fixedBugs[bug.id]).length

                  return (
                    <div key={category}>
                      <button
                        type="button"
                        onClick={() => toggleCategory(category)}
                        className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs font-semibold text-[#CBD5E1] hover:bg-[#161B24] cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          {isCollapsed ? (
                            <ChevronRight size={13} className="shrink-0 text-[#7C8797]" />
                          ) : (
                            <ChevronDown size={13} className="shrink-0 text-[#7C8797]" />
                          )}
                          <span className="truncate">{category}</span>
                        </span>
                        <span className="mono ml-2 shrink-0 text-[11px] font-normal tabular-nums text-[#7C8797]">
                          {openInCategory}
                        </span>
                      </button>

                      {!isCollapsed && (
                        <ul className="mt-0.5 space-y-0.5 pl-2">
                          {items.map(({ file, bug }) => {
                            const isFixed = Boolean(fixedBugs[bug.id])
                            const isSelected = activeFile.id === file.id && activeBugId === bug.id
                            return (
                              <li key={bug.id}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenFinding(file.id, bug.id)}
                                  className={`flex w-full items-start gap-2 rounded-md px-2 py-2 text-left transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-[#1D2331] text-[#F1F5F9]'
                                      : 'text-[#9AA4B2] hover:bg-[#161B24] hover:text-[#F1F5F9]'
                                  }`}
                                >
                                  <div className="mt-0.5">
                                    {isFixed ? (
                                      <CheckCircle2 size={13} className="text-[#4ADE80] shrink-0" aria-hidden />
                                    ) : (
                                      <SeverityIcon severity={bug.severity} />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className={`truncate text-xs font-medium ${isFixed ? 'line-through text-[#64748B]' : ''}`}>
                                      {bug.title}
                                    </div>
                                    <div className="mono mt-0.5 truncate text-[11px] tabular-nums text-[#64748B]">
                                      {file.displayName}:{bug.lineNumber}
                                    </div>
                                  </div>
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Main Code & Security Inspection Pane */}
        <div className="min-w-0 lg:h-[calc(100vh-160px)]">
          <InteractiveCodeViewer
            file={activeFile}
            activeBugId={activeBugId}
            onSelectBug={setActiveBugId}
            fixedBugs={fixedBugs}
            onApplyFix={handleApplyFix}
            onRevertFix={handleRevertFix}
          />
        </div>
      </div>
    </div>
  )
}
