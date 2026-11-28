import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Clock, Sparkles, FileCode2, Trash2 } from 'lucide-react'
import type { RepoCardData } from '../../types'

interface RepositoryCardProps {
  repo: RepoCardData
  onDelete?: (id: string) => void
  onSelect?: (id: string) => void
}

export default function RepositoryCard({ repo, onDelete, onSelect }: RepositoryCardProps) {
  const [showClaudeMenu, setShowClaudeMenu] = useState(false)
  const [showMergedPopup, setShowMergedPopup] = useState(false)
  const claudeRef = useRef<HTMLDivElement>(null)
  const mergedRef = useRef<HTMLDivElement>(null)

  // Click outside listener for popovers
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (claudeRef.current && !claudeRef.current.contains(e.target as Node)) {
        setShowClaudeMenu(false)
      }
      if (mergedRef.current && !mergedRef.current.contains(e.target as Node)) {
        setShowMergedPopup(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const claudeConfigured = repo.claudeCode.status === 'configured'
  const claudePartial = repo.claudeCode.status === 'partial'
  const ciConfigured = repo.ciAgent.status === 'configured'

  return (
    <div
      className="card group relative flex flex-col justify-between rounded-xl border border-[#272D38] bg-[#141820] p-5 transition-all duration-150 hover:border-[#3B4455] hover:shadow-lg"
      style={{ minHeight: '340px' }}
    >
      {/* Top Header: Name + Org + Delete button */}
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelect?.(repo.id)}
                className="truncate text-left text-[17px] font-semibold text-ink hover:text-accent transition-colors"
              >
                {repo.name}
              </button>
              <a
                href={repo.externalUrl || '#'}
                target="_blank"
                rel="noreferrer"
                className="text-mute hover:text-ink transition-colors inline-flex shrink-0 p-0.5"
                title="Open in GitHub"
              >
                <ArrowUpRight size={15} />
              </a>
            </div>
            <p className="text-xs text-sub mt-0.5">{repo.org}</p>
          </div>

          <div className="flex items-center gap-1">
            <Link
              to="/code-review"
              onClick={e => e.stopPropagation()}
              className="opacity-0 group-hover:opacity-100 text-[11px] text-accent hover:underline px-1.5 py-0.5 rounded hover:bg-elev transition-opacity"
              title="Open Code Review & inspect bugs"
            >
              Review Code
            </Link>
            {onDelete && (
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation()
                  onDelete(repo.id)
                }}
                className="opacity-0 group-hover:opacity-100 text-mute hover:text-err transition-opacity p-1 rounded hover:bg-elev"
                title="Delete repository"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Badges: CLAUDE CODE & e/ CI AGENT */}
        <div className="mt-4 space-y-2">
          {/* CLAUDE CODE pill */}
          <div className="relative" ref={claudeRef}>
            <button
              type="button"
              onClick={() => setShowClaudeMenu(v => !v)}
              className="inline-flex items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-[#1C222E] transition-colors cursor-pointer text-left"
            >
              <span className="text-[#FBBF24] inline-flex items-center">
                <Sparkles size={13} />
              </span>
              <span className="font-semibold tracking-wider text-[11px] text-[#E2E8F0]">
                CLAUDE CODE
              </span>

              {claudeConfigured && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#22C55E] px-1 text-[10px] font-bold text-black">
                  {repo.claudeCode.badgeCount ?? 8}
                </span>
              )}
              {claudePartial && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F59E0B] px-1 text-[10px] font-bold text-black">
                  {repo.claudeCode.badgeCount ?? 7}
                </span>
              )}
              {!claudeConfigured && !claudePartial && (
                <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
              )}
            </button>

            {/* Resources & Plugins Popover */}
            {showClaudeMenu && (
              <div className="absolute left-0 top-full z-40 mt-1.5 w-60 rounded-lg border border-[#2B3240] bg-[#12161E] p-3 shadow-2xl animate-in fade-in zoom-in-95 duration-100">
                <div className="text-[10px] font-bold uppercase tracking-wider text-mute mb-1.5">
                  Resources
                </div>
                <div className="mb-3">
                  {(repo.claudeCode.resources && repo.claudeCode.resources.length > 0) ? (
                    repo.claudeCode.resources.map(res => (
                      <div key={res} className="flex items-center gap-1.5 py-0.5 text-xs text-ink hover:text-accent cursor-pointer">
                        <FileCode2 size={12} className="text-mute" />
                        <span className="mono">{res}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-mute italic">No resources attached</div>
                  )}
                </div>

                <div className="text-[10px] font-bold uppercase tracking-wider text-mute mb-1.5">
                  Plugins
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1 pr-1 text-xs text-sub">
                  {(repo.claudeCode.plugins && repo.claudeCode.plugins.length > 0) ? (
                    repo.claudeCode.plugins.map(plugin => (
                      <div key={plugin} className="flex items-center gap-1.5 truncate py-0.5 hover:text-ink">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent/60" />
                        <span className="truncate">{plugin}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-mute italic">No plugins active</div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* e/ CI AGENT pill */}
          <div>
            <div className="inline-flex items-center gap-2 rounded px-1.5 py-1 text-xs">
              <span className="font-semibold tracking-wider text-[11px] text-[#4ADE80]">
                e/ CI AGENT
              </span>
              {ciConfigured ? (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#22C55E] px-1 text-[10px] font-bold text-black">
                  {repo.ciAgent.badgeCount ?? 8}
                </span>
              ) : (
                <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
              )}
            </div>
          </div>

          {/* Timestamp */}
          <div className="flex items-center gap-1.5 text-xs text-mute pt-1 pl-1.5">
            <Clock size={12} />
            <span>{repo.lastActiveText}</span>
          </div>
        </div>
      </div>

      {/* Metrics Row: Coverage, Active PRs, Merged PRs */}
      <div className="my-4 border-t border-[#232936] pt-4">
        <div className="grid grid-cols-3 gap-2">
          {/* Coverage */}
          <div>
            <div className="text-xs text-sub">Coverage</div>
            <div className="mt-1 text-lg font-bold text-ink">
              {repo.coverage !== null && repo.coverage !== undefined ? `${repo.coverage.toFixed(1)}%` : 'N/A'}
            </div>
            {repo.coverageDelta && (
              <div className="text-[11px] font-medium text-[#4ADE80]">{repo.coverageDelta}</div>
            )}
          </div>

          {/* Active PRs */}
          <div>
            <div className="text-xs text-sub">Active PRs</div>
            <div className="mt-1 text-lg font-bold text-ink">{repo.activePrs}</div>
          </div>

          {/* Merged PRs with Popover */}
          <div className="relative" ref={mergedRef}>
            <div className="text-xs text-sub">Merged PRs</div>
            {repo.mergedPrs !== null && repo.mergedPrs !== undefined ? (
              <button
                type="button"
                onClick={() => setShowMergedPopup(v => !v)}
                className="mt-1 text-lg font-bold text-ink hover:text-accent transition-colors cursor-pointer text-left"
              >
                {repo.mergedPrs}
              </button>
            ) : (
              <div className="mt-1 text-lg font-bold text-sub">N/A</div>
            )}

            {/* Tested Methods at Merge Popover */}
            {showMergedPopup && repo.testedMethods && (
              <div className="absolute right-0 bottom-full z-40 mb-2 w-80 rounded-lg border border-[#2B3240] bg-[#12161E] p-3.5 shadow-2xl animate-in fade-in zoom-in-95 duration-100">
                <div className="text-[10px] font-bold uppercase tracking-wider text-mute mb-2">
                  Tested Methods at Merge
                </div>
                <div className="space-y-1.5 divide-y divide-[#222834]">
                  {repo.testedMethods.map(m => (
                    <div key={m.id} className="flex items-center justify-between gap-2 pt-1.5 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="mono text-sub shrink-0">{m.prNumber}</span>
                        <span className="truncate text-ink">{m.title}</span>
                      </div>
                      <span className="text-sub font-mono font-semibold shrink-0">{m.count}</span>
                    </div>
                  ))}
                </div>
                {repo.testedMethodsUpdated && (
                  <div className="mt-3 border-t border-[#222834] pt-2 text-center text-[10px] text-mute">
                    {repo.testedMethodsUpdated}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Footer: Last Active Users */}
      <div className="flex items-center justify-between pt-1 text-xs text-sub">
        <div className="flex items-center gap-2">
          <span>last active</span>
          <div className="flex -space-x-1.5 overflow-hidden">
            {repo.lastActiveUsers.map((u, i) => (
              <div
                key={u.name + i}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#141820] bg-[#222836] text-[10px] font-medium text-ink"
                title={u.name}
              >
                {u.initials || u.name.slice(0, 2).toUpperCase()}
              </div>
            ))}
          </div>
          <span className="truncate text-[11px] text-sub max-w-[140px]">
            {repo.lastActiveUsers.map(u => u.name).join(', ')}
          </span>
        </div>
      </div>
    </div>
  )
}
