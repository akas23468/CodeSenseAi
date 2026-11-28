import { useState, useMemo } from 'react'
import {
  ShieldAlert,
  AlertTriangle,
  Info,
  CheckCircle2,
  Folder,
  FileCode,
  Upload,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Filter,
  Copy,
  Check,
  RotateCw,
  Lock,
  MessageSquare,
  User,
  LogOut,
  Zap,
  ArrowRight
} from 'lucide-react'
import { SAMPLE_REVIEW_FILES, AI_FIX_PACK_SNIPPET, type ReviewFile } from '../data/codeReviewData'
import { InteractiveCodeViewer } from '../components/codereview/InteractiveCodeViewer'
import { useToast } from '../components/ui'

export default function CodeReviewPage() {
  const toast = useToast()

  // State
  const [files, setFiles] = useState<ReviewFile[]>(SAMPLE_REVIEW_FILES)
  const [activeFileId, setActiveFileId] = useState<string>('app-tsx')
  const [activeBugId, setActiveBugId] = useState<string | null>('bug-app-1')
  const [selectedSeverity, setSelectedSeverity] = useState<string | null>(null)
  const [showOnlyIssues, setShowOnlyIssues] = useState(false)
  const [hideDuplicates, setHideDuplicates] = useState(true)
  const [includeContext, setIncludeContext] = useState(true)
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [copiedCursorFixes, setCopiedCursorFixes] = useState(false)
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    security: true,
    apiKeys: true,
    passwords: true,
    injection: false
  })

  // Currently active file
  const activeFile = useMemo(() => {
    return files.find(f => f.id === activeFileId) || files[0]
  }, [files, activeFileId])

  // Filtered files for the left sidebar
  const visibleFiles = useMemo(() => {
    return files.filter(f => {
      if (showOnlyIssues && !f.hasIssues) return false
      if (selectedSeverity && f.highestSeverity !== selectedSeverity) return false
      return true
    })
  }, [files, showOnlyIssues, selectedSeverity])

  // Stats
  const totalFiles = files.length
  const filesWithIssues = files.filter(f => f.hasIssues).length
  const cleanFiles = files.filter(f => !f.hasIssues).length

  // Quick jump to file and bug
  const selectFileAndBug = (fileId: string, bugId: string) => {
    setActiveFileId(fileId)
    setActiveBugId(bugId)
    toast(`Opening ${files.find(f => f.id === fileId)?.displayName} at issue line`)
  }

  // Handle live fix in frontend state
  const handleApplyFix = (fileId: string, bugId: string, fixedSnippet: string) => {
    setFiles(prev =>
      prev.map(f => {
        if (f.id !== fileId) return f
        const targetBug = f.bugs.find(b => b.id === bugId)
        if (!targetBug) return f

        const lineIndex = targetBug.lineNumber - 1
        const lines = f.content.split('\n')
        if (lines[lineIndex] !== undefined) {
          lines[lineIndex] = fixedSnippet
        }

        return {
          ...f,
          content: lines.join('\n')
        }
      })
    )
  }

  const copyPromptToClipboard = () => {
    navigator.clipboard.writeText(AI_FIX_PACK_SNIPPET)
    setCopiedPrompt(true)
    toast('Copied AI Fix prompt for IDE to clipboard.')
    setTimeout(() => setCopiedPrompt(false), 2500)
  }

  const copyCursorFixes = () => {
    navigator.clipboard.writeText(AI_FIX_PACK_SNIPPET)
    setCopiedCursorFixes(true)
    toast('28 Fixes copied for Cursor auto-apply.')
    setTimeout(() => setCopiedCursorFixes(false), 2500)
  }

  return (
    <div className="-m-4 lg:-m-6 flex flex-col min-h-[calc(100vh-48px)] bg-[#0B0D10] text-ink">
      {/* Top Navbar matching safeVibe header from screenshot */}
      <header className="flex flex-wrap items-center justify-between border-b border-[#232936] bg-[#0E1217] px-4 py-2.5 gap-3">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/20 text-accent font-bold">
              <Lock size={15} />
            </div>
            <span className="text-base font-bold tracking-tight text-white">safeVibe</span>
          </div>
          <span className="hidden sm:inline-block rounded bg-[#1C222E] px-2 py-0.5 text-[11px] font-mono text-mute">
            Code Review & Vulnerability Scanner
          </span>
        </div>

        {/* Center / Right Links from screenshot */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs">
          <button
            type="button"
            onClick={() => toast('Blog articles opening soon.')}
            className="text-sub hover:text-white transition-colors"
          >
            Blog
          </button>

          {/* Upload & Scan pill button */}
          <button
            type="button"
            onClick={() => toast('Upload & Scan dialog opened. Select a ZIP to begin.')}
            className="flex items-center gap-1.5 rounded-full bg-[#22C55E] hover:bg-[#16A34A] px-3.5 py-1.5 font-semibold text-black transition-colors"
          >
            <Upload size={13} />
            <span>Upload & Scan</span>
          </button>

          <button
            type="button"
            onClick={() => toast('Displaying your saved scan history.')}
            className="text-sub hover:text-white transition-colors"
          >
            Your Scans
          </button>

          {/* Scans: inf badge */}
          <div className="flex items-center gap-1 rounded bg-[#202736] px-2.5 py-1 text-sub">
            <span className="text-[#FBBF24]">👑</span>
            <span>Scans: <strong>∞</strong></span>
          </div>

          <span className="hidden md:inline text-mute">deal.conversion@gmail.co...</span>

          {/* Feedback */}
          <button
            type="button"
            onClick={() => toast('Feedback dialog: Thank you for testing SafeVibe code review!')}
            className="flex items-center gap-1.5 rounded bg-[#2563EB] hover:bg-[#1D4ED8] px-3 py-1 font-medium text-white transition-colors"
          >
            <MessageSquare size={13} />
            <span>Feedback</span>
          </button>

          <div className="flex items-center gap-2 text-mute pl-1">
            <button type="button" className="icon-btn !w-6 !h-6" aria-label="Profile">
              <User size={14} />
            </button>
            <button type="button" className="icon-btn !w-6 !h-6" aria-label="Logout">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Main 3-Column Review Interface */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
        {/* ========================================================= */}
        {/* LEFT COLUMN: Files Tree & Issue Badges (Col 1-3)           */}
        {/* ========================================================= */}
        <aside className="md:col-span-3 lg:col-span-2.5 border-r border-[#222834] bg-[#0E1217] p-3 flex flex-col gap-3 overflow-y-auto max-h-[calc(100vh-98px)]">
          {/* Header */}
          <div className="flex items-center justify-between text-xs font-semibold text-mute uppercase tracking-wider">
            <span>Files ({totalFiles} total)</span>
          </div>

          {/* Metric Cards (43 with issues / 0 clean) */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-2 text-center">
              <div className="flex items-center justify-center gap-1 text-[#F87171] font-bold text-base">
                <AlertTriangle size={15} />
                <span>{filesWithIssues}</span>
              </div>
              <div className="text-[11px] text-[#FCA5A5] mt-0.5">with issues</div>
            </div>

            <div className="rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 p-2 text-center">
              <div className="flex items-center justify-center gap-1 text-[#4ADE80] font-bold text-base">
                <CheckCircle2 size={15} />
                <span>{cleanFiles}</span>
              </div>
              <div className="text-[11px] text-[#86EFAC] mt-0.5">clean</div>
            </div>
          </div>

          {/* Issue Badges Legend (from screenshot) */}
          <div className="rounded-lg border border-[#222834] bg-[#141820] p-2.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-mute font-medium text-[11px] pb-1 border-b border-[#222834]">
              <span>Issue Badges</span>
              <Info size={12} />
            </div>
            <div className="flex items-center justify-between text-sub text-[11px]">
              <span>Critical/High</span>
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#EF4444] text-[9px] font-bold text-black">!</span>
            </div>
            <div className="flex items-center justify-between text-sub text-[11px]">
              <span>Medium</span>
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#F59E0B] text-[9px] font-bold text-black">!</span>
            </div>
            <div className="flex items-center justify-between text-sub text-[11px]">
              <span>Low/Info</span>
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#3B82F6] text-[9px] font-bold text-black">i</span>
            </div>
            <div className="flex items-center justify-between text-sub text-[11px]">
              <span>Clean</span>
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#22C55E] text-[9px] font-bold text-black">✓</span>
            </div>
            <div className="flex items-center justify-between text-sub text-[11px]">
              <span>Premium</span>
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-mute text-[9px] font-bold text-black">?</span>
            </div>
          </div>

          {/* Show Only Issues Toggle */}
          <button
            type="button"
            onClick={() => setShowOnlyIssues(v => !v)}
            className={`w-full py-1.5 text-xs rounded border transition-colors ${showOnlyIssues ? 'border-accent bg-accent/20 text-white font-medium' : 'border-[#272D38] bg-[#141820] text-sub hover:text-white'}`}
          >
            {showOnlyIssues ? '✓ Showing Only Issues' : 'Show Only Issues'}
          </button>

          {/* File Tree */}
          <div className="space-y-1 mt-1">
            {/* Root folder item */}
            <div className="flex items-center justify-between rounded px-2 py-1 text-xs font-semibold text-ink bg-[#191E27]">
              <div className="flex items-center gap-1.5">
                <ChevronDown size={14} className="text-mute" />
                <Folder size={14} className="text-accent" />
                <span>safevibe-main</span>
              </div>
              <span className="rounded bg-[#EF4444] px-1.5 py-0.2 text-[10px] font-bold text-black">
                999
              </span>
            </div>

            {/* File entries */}
            <div className="pl-3 space-y-0.5 border-l border-[#222834] ml-2">
              {visibleFiles.map(file => {
                const isSelected = file.id === activeFileId
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => {
                      setActiveFileId(file.id)
                      if (file.bugs.length > 0) {
                        setActiveBugId(file.bugs[0].id)
                      }
                    }}
                    className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-xs text-left transition-colors ${
                      isSelected
                        ? 'bg-accent/20 text-white font-medium border-l-2 border-l-accent'
                        : 'text-sub hover:bg-[#141820] hover:text-ink'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <FileCode size={13} className="text-mute shrink-0" />
                      <span className="truncate">{file.displayName}</span>
                    </div>

                    {file.issuesCount > 0 ? (
                      <span
                        className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-black shrink-0 ${
                          file.highestSeverity === 'critical'
                            ? 'bg-[#EF4444]'
                            : file.highestSeverity === 'high'
                            ? 'bg-[#F97316]'
                            : file.highestSeverity === 'medium'
                            ? 'bg-[#F59E0B]'
                            : 'bg-[#3B82F6]'
                        }`}
                      >
                        {file.issuesCount}
                      </span>
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-[#22C55E] shrink-0" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </aside>

        {/* ========================================================= */}
        {/* CENTER COLUMN: Scan Results & In-line Code Viewer (Col 4-8)*/}
        {/* ========================================================= */}
        <main className="md:col-span-9 lg:col-span-6 border-r border-[#222834] p-4 lg:p-6 overflow-y-auto max-h-[calc(100vh-98px)] space-y-5">
          {/* Top Actions Row: ZIP Upload & AI Fixes */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => toast('ZIP Upload: Select archive to analyze.')}
              className="flex items-center gap-1.5 rounded-lg border border-[#272D38] bg-[#141820] px-3.5 py-1.5 text-xs font-medium text-sub hover:text-ink hover:border-accent transition-colors"
            >
              <Upload size={13} />
              <span>ZIP Upload</span>
            </button>

            <button
              type="button"
              onClick={() => {
                toast('Navigating to AI Fix Assistant pack.')
              }}
              className="flex items-center gap-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              <Sparkles size={13} />
              <span>AI Fixes &gt;</span>
            </button>
          </div>

          {/* Scan Results Title */}
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>Scan Results</span>
              <span className="text-xs font-normal text-sub">932 unique issues (68 duplicates hidden)</span>
            </h2>
          </div>

          {/* Filter by severity pills (Matches screenshot) */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="flex items-center gap-1 text-sub">
              <Filter size={13} />
              <span>Filter by severity:</span>
            </span>

            {/* Critical */}
            <button
              type="button"
              onClick={() => setSelectedSeverity(s => s === 'critical' ? null : 'critical')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all ${
                selectedSeverity === 'critical'
                  ? 'bg-[#EF4444] text-white ring-2 ring-white/20'
                  : 'bg-[#EF4444]/20 text-[#F87171] border border-[#EF4444]/40 hover:bg-[#EF4444]/30'
              }`}
            >
              <Zap size={12} />
              <span>Critical</span>
            </button>

            {/* High */}
            <button
              type="button"
              onClick={() => setSelectedSeverity(s => s === 'high' ? null : 'high')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all ${
                selectedSeverity === 'high'
                  ? 'bg-[#F97316] text-white ring-2 ring-white/20'
                  : 'bg-[#F97316]/20 text-[#FB923C] border border-[#F97316]/40 hover:bg-[#F97316]/30'
              }`}
            >
              <AlertTriangle size={12} />
              <span>High</span>
            </button>

            {/* Medium */}
            <button
              type="button"
              onClick={() => setSelectedSeverity(s => s === 'medium' ? null : 'medium')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all ${
                selectedSeverity === 'medium'
                  ? 'bg-[#F59E0B] text-white ring-2 ring-white/20'
                  : 'bg-[#F59E0B]/20 text-[#FBBF24] border border-[#F59E0B]/40 hover:bg-[#F59E0B]/30'
              }`}
            >
              <AlertTriangle size={12} />
              <span>Medium</span>
            </button>

            {/* Low */}
            <button
              type="button"
              onClick={() => setSelectedSeverity(s => s === 'low' ? null : 'low')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all ${
                selectedSeverity === 'low'
                  ? 'bg-[#3B82F6] text-white ring-2 ring-white/20'
                  : 'bg-[#3B82F6]/20 text-[#60A5FA] border border-[#3B82F6]/40 hover:bg-[#3B82F6]/30'
              }`}
            >
              <Info size={12} />
              <span>Low</span>
            </button>

            {/* Info */}
            <button
              type="button"
              onClick={() => setSelectedSeverity(s => s === 'info' ? null : 'info')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all ${
                selectedSeverity === 'info'
                  ? 'bg-gray-600 text-white ring-2 ring-white/20'
                  : 'bg-gray-700/40 text-gray-300 border border-gray-600/40 hover:bg-gray-700/60'
              }`}
            >
              <Info size={12} />
              <span>Info</span>
            </button>

            <div className="flex items-center gap-1 text-sub pl-1">
              <button
                type="button"
                onClick={() => setSelectedSeverity(null)}
                className="hover:text-white underline cursor-pointer"
              >
                All
              </button>
              <span>|</span>
              <button
                type="button"
                onClick={() => setSelectedSeverity(null)}
                className="hover:text-white cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Hide Duplicates bar */}
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setHideDuplicates(v => !v)}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition-colors ${
                hideDuplicates ? 'bg-[#2563EB] text-white' : 'border border-[#272D38] bg-[#141820] text-sub'
              }`}
            >
              <Filter size={12} />
              <span>Hide duplicates</span>
            </button>
            <span className="text-mute">⎘ 68 duplicates hidden</span>
          </div>

          {/* ========================================================= */}
          {/* THE INTERACTIVE CODE VIEWER WITH IN-LINE BUG INSPECTION   */}
          {/* ========================================================= */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-accent flex items-center gap-1.5">
                <FileCode size={15} />
                <span>Code Viewer & In-Line Bug Annotations</span>
              </h3>
              <span className="text-xs text-sub">
                Inspecting <strong className="text-white">{activeFile.displayName}</strong>
              </span>
            </div>

            {/* Render the interactive code viewer where users open code and see bug in the line of code */}
            <InteractiveCodeViewer
              file={activeFile}
              activeBugId={activeBugId}
              onApplyFix={handleApplyFix}
            />
          </div>

          {/* Collapsible Security Categories matching screenshot */}
          <div className="rounded-xl border border-[#272D38] bg-[#141820] overflow-hidden">
            {/* Category Header */}
            <div className="flex items-center justify-between p-4 border-b border-[#222834]">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444]">
                  <ShieldAlert size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Security</h3>
                  <p className="text-xs text-sub">Vulnerabilities, secrets, and security misconfigurations</p>
                </div>
              </div>
              <span className="text-xs text-mute font-mono">(932 issues)</span>
            </div>

            {/* Sub-item: API Keys & Secrets */}
            <div className="border-b border-[#222834]">
              <button
                type="button"
                onClick={() => setExpandedCategories(prev => ({ ...prev, apiKeys: !prev.apiKeys }))}
                className="flex w-full items-center justify-between p-3.5 text-left hover:bg-[#181D27] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <ChevronRight size={15} className={`text-mute transition-transform ${expandedCategories.apiKeys ? 'rotate-90' : ''}`} />
                  <div>
                    <h4 className="text-xs font-semibold text-ink">API Keys & Secrets</h4>
                    <p className="text-[11px] text-mute">Finds exposed API keys, tokens, and credentials in your code</p>
                  </div>
                </div>
                <div className="text-xs text-sub font-mono">
                  <span className="text-ink font-semibold">11</span> unique issues <span className="text-mute">(790 total)</span>
                </div>
              </button>

              {/* Sub-issues list */}
              {expandedCategories.apiKeys && (
                <div className="bg-[#0E1217] px-4 py-2 divide-y divide-[#1F2633] text-xs">
                  <div
                    onClick={() => selectFileAndBug('app-tsx', 'bug-app-1')}
                    className="flex items-center justify-between py-2 cursor-pointer hover:text-accent transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#F97316] px-1 text-[10px] font-bold text-black">HIGH</span>
                      <span className="mono text-white">ANALYTICS_SECRET_KEY</span>
                      <span className="text-mute">in safevibe-main/App.tsx:7</span>
                    </div>
                    <span className="text-accent text-[11px] font-medium flex items-center gap-1">Open Line <ArrowRight size={12} /></span>
                  </div>

                  <div
                    onClick={() => selectFileAndBug('package-lock', 'bug-pkg-1')}
                    className="flex items-center justify-between py-2 cursor-pointer hover:text-accent transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#EF4444] px-1 text-[10px] font-bold text-black">CRITICAL</span>
                      <span className="mono text-white">twilio_key exposed</span>
                      <span className="text-mute">in package-lock.json:11</span>
                    </div>
                    <span className="text-accent text-[11px] font-medium flex items-center gap-1">Open Line <ArrowRight size={12} /></span>
                  </div>

                  <div
                    onClick={() => selectFileAndBug('bootstrap-stripe', 'bug-stripe-1')}
                    className="flex items-center justify-between py-2 cursor-pointer hover:text-accent transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#F97316] px-1 text-[10px] font-bold text-black">HIGH</span>
                      <span className="mono text-white">Stripe Secret Key</span>
                      <span className="text-mute">in bootstrapStripeLimits.ts:4</span>
                    </div>
                    <span className="text-accent text-[11px] font-medium flex items-center gap-1">Open Line <ArrowRight size={12} /></span>
                  </div>
                </div>
              )}
            </div>

            {/* Sub-item: Hardcoded Passwords */}
            <div>
              <button
                type="button"
                onClick={() => setExpandedCategories(prev => ({ ...prev, passwords: !prev.passwords }))}
                className="flex w-full items-center justify-between p-3.5 text-left hover:bg-[#181D27] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <ChevronRight size={15} className={`text-mute transition-transform ${expandedCategories.passwords ? 'rotate-90' : ''}`} />
                  <div>
                    <h4 className="text-xs font-semibold text-ink">Hardcoded Passwords</h4>
                    <p className="text-[11px] text-mute">Detects passwords and auth tokens hardcoded in source files</p>
                  </div>
                </div>
                <div className="text-xs text-sub font-mono">
                  <span className="text-ink font-semibold">39</span> unique issues <span className="text-mute">(142 total)</span>
                </div>
              </button>

              {expandedCategories.passwords && (
                <div className="bg-[#0E1217] px-4 py-2 divide-y divide-[#1F2633] text-xs">
                  <div
                    onClick={() => selectFileAndBug('queries-py', 'bug-py-1')}
                    className="flex items-center justify-between py-2 cursor-pointer hover:text-accent transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#EF4444] px-1 text-[10px] font-bold text-black">CRITICAL</span>
                      <span className="mono text-white">Master override password backdoor</span>
                      <span className="text-mute">in queries.py:13</span>
                    </div>
                    <span className="text-accent text-[11px] font-medium flex items-center gap-1">Open Line <ArrowRight size={12} /></span>
                  </div>

                  <div
                    onClick={() => selectFileAndBug('codedrawer-tsx', 'bug-drawer-1')}
                    className="flex items-center justify-between py-2 cursor-pointer hover:text-accent transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#F97316] px-1 text-[10px] font-bold text-black">HIGH</span>
                      <span className="mono text-white">Static Bearer basic_auth_secret</span>
                      <span className="text-mute">in CodeDrawer.tsx:11</span>
                    </div>
                    <span className="text-accent text-[11px] font-medium flex items-center gap-1">Open Line <ArrowRight size={12} /></span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: AI Fix Assistant (Col 9-12)                  */}
        {/* ========================================================= */}
        <aside className="md:col-span-12 lg:col-span-3.5 bg-[#0E1217] p-4 lg:p-5 flex flex-col gap-4 overflow-y-auto max-h-[calc(100vh-98px)]">
          {/* Header */}
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles size={16} className="text-accent" />
              <span>AI Fix Assistant</span>
            </h3>
            <p className="mt-1 text-xs text-sub leading-relaxed">
              AI Fixes instantly generate step-by-step code changes for every vulnerability. Upgrade to Pro for unlimited access.
            </p>
          </div>

          {/* Copy prompt box (matching screenshot) */}
          <div className="rounded-xl border border-[#272D38] bg-[#0A0D12] p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink flex items-center gap-1.5">
                <Sparkles size={12} className="text-accent" />
                <span>Copy this prompt into your IDE or AI tool for step-by-step fixes</span>
              </span>
              <label className="flex items-center gap-1 text-[11px] text-mute cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeContext}
                  onChange={e => setIncludeContext(e.target.checked)}
                  className="rounded"
                />
                <span>Context</span>
              </label>
            </div>

            {/* Prompt Code snippet area */}
            <div className="rounded bg-[#040608] p-2.5 font-mono text-[11px] text-mute max-h-36 overflow-y-auto whitespace-pre leading-relaxed select-text border border-[#1C222E]">
              {AI_FIX_PACK_SNIPPET}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={copyPromptToClipboard}
                className="text-xs text-accent hover:underline flex items-center gap-1"
              >
                {copiedPrompt ? <Check size={12} /> : <Copy size={12} />}
                <span>{copiedPrompt ? 'Copied Prompt' : 'Copy IDE prompt'}</span>
              </button>
            </div>
          </div>

          {/* 28 Fixes Ready Summary Card (matching screenshot) */}
          <div className="rounded-xl border border-[#272D38] bg-[#141820] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-[#4ADE80] flex items-center gap-1.5">
                <CheckCircle2 size={16} />
                <span>28 fixes ready</span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-sub">
              <div className="flex items-center gap-1">
                <span>⚙ 0 auto-fixable</span>
              </div>
              <div className="flex items-center gap-1">
                <span>▲ 1 complexity levels</span>
              </div>
            </div>

            {/* Big Blue Button */}
            <button
              type="button"
              onClick={copyCursorFixes}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] py-2.5 font-semibold text-white text-xs transition-colors shadow-lg cursor-pointer"
            >
              {copiedCursorFixes ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedCursorFixes ? 'Copied 28 Fixes!' : 'Copy 28 Fixes for Cursor'}</span>
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={copyPromptToClipboard}
                className="text-[11px] text-mute hover:text-ink hover:underline"
              >
                Copy IDE prompt instead
              </button>
            </div>
          </div>

          {/* High Priority Findings Queue (matching screenshot) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-[#F87171] font-semibold">
                <AlertTriangle size={13} />
                <span>High 2 findings</span>
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-warn">
                ▲ High Priority
              </span>
            </div>

            {/* Item 1: twilio_key in package-lock.json:1620 */}
            <div
              onClick={() => selectFileAndBug('package-lock', 'bug-pkg-1')}
              className="card rounded-lg border border-[#272D38] bg-[#141820] p-3 space-y-1.5 cursor-pointer hover:border-accent transition-colors"
            >
              <div className="font-mono text-xs font-bold text-white">twilio_key</div>
              <div className="text-[11px] text-mute font-mono truncate">
                safevibe-main/package-lock.json:1620
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-mute pt-1">
                <RotateCw size={11} className="animate-spin text-accent" />
                <span>Waiting for AI generation...</span>
              </div>
            </div>

            {/* Item 2: twilio_key in package-lock.json:9380 */}
            <div
              onClick={() => selectFileAndBug('package-lock', 'bug-pkg-2')}
              className="card rounded-lg border border-[#272D38] bg-[#141820] p-3 space-y-1.5 cursor-pointer hover:border-accent transition-colors"
            >
              <div className="font-mono text-xs font-bold text-white">twilio_key</div>
              <div className="text-[11px] text-mute font-mono truncate">
                safevibe-main/package-lock.json:9380
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-mute pt-1">
                <RotateCw size={11} className="animate-spin text-accent" />
                <span>Waiting for AI generation...</span>
              </div>
            </div>

            {/* Item 3: SQL Injection in queries.py */}
            <div
              onClick={() => selectFileAndBug('queries-py', 'bug-py-2')}
              className="card rounded-lg border border-[#272D38] bg-[#141820] p-3 space-y-1.5 cursor-pointer hover:border-accent transition-colors"
            >
              <div className="font-mono text-xs font-bold text-[#F87171]">SQL Injection (B608)</div>
              <div className="text-[11px] text-mute font-mono truncate">
                safevibe-main/queries.py:17
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#4ADE80] pt-1">
                <CheckCircle2 size={11} />
                <span>Fix ready to apply</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
