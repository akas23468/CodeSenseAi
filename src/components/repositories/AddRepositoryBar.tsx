import { useState } from 'react'
import { Plus, Sparkles, FolderPlus, Check, ChevronDown, ChevronUp } from 'lucide-react'
import { useApp } from '../../state'
import type { SetupStatus, RepoCardData } from '../../types'

interface AddRepositoryBarProps {
  onSuccess?: (repo: RepoCardData) => void
}

export default function AddRepositoryBar({ onSuccess }: AddRepositoryBarProps) {
  const { addRepository, clearAllRepositories, loadDemoRepositories, repositories } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const [org, setOrg] = useState('@earlyai')
  const [status, setStatus] = useState<SetupStatus>('configured')
  const [coverage, setCoverage] = useState('65.0')
  const [activePrs, setActivePrs] = useState('12')
  const [mergedPrs, setMergedPrs] = useState('8')
  const [language, setLanguage] = useState('TypeScript')
  const [developerName, setDeveloperName] = useState('sharonyb')
  const [error, setError] = useState('')

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Please provide a repository name.')
      return
    }

    const cleanCoverage = parseFloat(coverage)
    const validCoverage = isNaN(cleanCoverage) ? null : Math.min(100, Math.max(0, cleanCoverage))
    const validActivePrs = parseInt(activePrs, 10) || 0
    const validMergedPrs = status === 'not-configured' ? null : (parseInt(mergedPrs, 10) || 0)

    const devInitials = (developerName || 'Dev')
      .split(' ')
      .map(s => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()

    const created = addRepository({
      name: trimmedName,
      org: org.startsWith('@') ? org : `@${org}`,
      status,
      coverage: validCoverage,
      coverageDelta: validCoverage ? '+1.5%' : undefined,
      activePrs: validActivePrs,
      mergedPrs: validMergedPrs,
      language,
      lastActiveText: 'Just now',
      lastActiveUsers: [{ name: developerName || 'developer', initials: devInitials }],
      claudeCode: {
        status,
        badgeCount: status === 'not-configured' ? undefined : (status === 'partial' ? 7 : 8),
        resources: ['CLAUDE.md'],
        plugins: status === 'not-configured' ? [] : ['earlyai-plugins', 'early-regression-guard', 'code-review', 'security-guidance'],
      },
      ciAgent: {
        status: status === 'not-configured' ? 'not-configured' : 'configured',
        badgeCount: status === 'not-configured' ? undefined : 4,
      },
      testedMethods: validMergedPrs ? [
        { id: '1', prNumber: '#101', title: `feat: initial pipeline integration for ${trimmedName}`, count: 8 },
        { id: '2', prNumber: '#102', title: 'fix: optimize test runner configurations', count: 3 },
      ] : undefined,
      testedMethodsUpdated: 'Just now',
    })

    setName('')
    setError('')
    onSuccess?.(created)
  }

  const handleTemplateAdd = (templateType: 'full' | 'partial' | 'unconfigured') => {
    const randomSuffix = Math.floor(100 + Math.random() * 900)
    let repoName = `service-${randomSuffix}`
    let presetStatus: SetupStatus = 'configured'
    let presetCov = 78.5
    let presetActive = 15
    let presetMerged: number | null = 10

    if (templateType === 'partial') {
      repoName = `data-pipeline-${randomSuffix}`
      presetStatus = 'partial'
      presetCov = 42.0
      presetActive = 8
      presetMerged = 2
    } else if (templateType === 'unconfigured') {
      repoName = `sandbox-app-${randomSuffix}`
      presetStatus = 'not-configured'
      presetCov = 15.0
      presetActive = 4
      presetMerged = null
    }

    const created = addRepository({
      name: repoName,
      org: '@earlyai',
      status: presetStatus,
      coverage: presetCov,
      coverageDelta: presetStatus === 'configured' ? '+3.2%' : undefined,
      activePrs: presetActive,
      mergedPrs: presetMerged,
      language: 'TypeScript',
      lastActiveText: 'Just now',
      lastActiveUsers: [{ name: 'sharonyb', initials: 'SB' }, { name: 'itay', initials: 'IT' }],
      claudeCode: {
        status: presetStatus,
        badgeCount: presetStatus === 'not-configured' ? undefined : (presetStatus === 'partial' ? 7 : 8),
        resources: ['CLAUDE.md'],
        plugins: presetStatus === 'not-configured' ? [] : ['earlyai-plugins', 'code-review', 'security-scanning'],
      },
      ciAgent: {
        status: presetStatus === 'not-configured' ? 'not-configured' : 'configured',
        badgeCount: presetStatus === 'not-configured' ? undefined : 5,
      },
      testedMethods: presetMerged ? [
        { id: '1', prNumber: '#201', title: `feat: add CI test runner for ${repoName}`, count: 12 },
      ] : undefined,
      testedMethodsUpdated: 'Just now',
    })

    onSuccess?.(created)
  }

  return (
    <div className="rounded-xl border border-[#272D38] bg-[#141820]/90 backdrop-blur-sm shadow-md transition-all">
      {/* Top Header / Toggle Bar upside in repo */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#222834]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <Plus size={16} />
          </div>
          <div>
            <span className="font-semibold text-ink text-sm">Add Repository</span>
            <span className="ml-2 text-xs text-sub hidden sm:inline">
              Configure code intelligence, Claude Code plugins, and CI test pipelines
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Preset Buttons */}
          <button
            type="button"
            onClick={() => handleTemplateAdd('full')}
            className="btn !py-1 text-xs hover:border-accent/60"
            title="Instantly add a fully configured repository"
          >
            <Sparkles size={12} className="text-[#FBBF24]" />
            <span className="hidden md:inline">Quick Add:</span> Full Setup
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(v => !v)}
            className="btn btn-primary !py-1 text-xs"
          >
            <FolderPlus size={13} />
            <span>{isOpen ? 'Close Form' : 'New Custom Repo'}</span>
            {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>

          {/* Helper buttons for user testing empty vs filled state */}
          <div className="h-4 w-px bg-line mx-1" />
          {repositories.length > 0 ? (
            <button
              type="button"
              onClick={clearAllRepositories}
              className="text-xs text-mute hover:text-err px-2 py-1 transition-colors"
              title="Clear all repositories to preview empty state"
            >
              Empty state
            </button>
          ) : (
            <button
              type="button"
              onClick={loadDemoRepositories}
              className="text-xs text-accent hover:underline px-2 py-1 transition-colors"
              title="Restore the 8 demo repositories from screenshot"
            >
              Load Demo Repos
            </button>
          )}
        </div>
      </div>

      {/* Expandable / Collapsible Form */}
      {isOpen && (
        <form onSubmit={handleAdd} className="p-5 space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Repository Name */}
            <div>
              <label htmlFor="repo-name" className="block text-xs font-medium text-sub mb-1">
                Repository Name <span className="text-err">*</span>
              </label>
              <input
                id="repo-name"
                type="text"
                value={name}
                onChange={e => {
                  setName(e.target.value)
                  if (error) setError('')
                }}
                placeholder="e.g. auth-service"
                className="w-full rounded-md border border-[#2B3240] bg-[#0E1217] px-3 py-1.5 text-sm text-ink placeholder:text-mute focus:border-accent outline-none"
              />
              {error && <p className="text-xs text-err mt-1">{error}</p>}
            </div>

            {/* Organization */}
            <div>
              <label htmlFor="repo-org" className="block text-xs font-medium text-sub mb-1">
                Organization / Owner
              </label>
              <input
                id="repo-org"
                type="text"
                value={org}
                onChange={e => setOrg(e.target.value)}
                placeholder="@earlyai"
                className="w-full rounded-md border border-[#2B3240] bg-[#0E1217] px-3 py-1.5 text-sm text-ink placeholder:text-mute focus:border-accent outline-none"
              />
            </div>

            {/* Configuration Status */}
            <div>
              <label htmlFor="repo-status" className="block text-xs font-medium text-sub mb-1">
                Setup Status
              </label>
              <select
                id="repo-status"
                value={status}
                onChange={e => setStatus(e.target.value as SetupStatus)}
                className="w-full rounded-md border border-[#2B3240] bg-[#0E1217] px-3 py-1.5 text-sm text-ink focus:border-accent outline-none"
              >
                <option value="configured">🟢 Configured (Claude Code + CI)</option>
                <option value="partial">🟡 Partial setup</option>
                <option value="not-configured">🔴 Not configured</option>
              </select>
            </div>

            {/* Language */}
            <div>
              <label htmlFor="repo-lang" className="block text-xs font-medium text-sub mb-1">
                Primary Language
              </label>
              <select
                id="repo-lang"
                value={language}
                onChange={e => setLanguage(e.target.value)}
                className="w-full rounded-md border border-[#2B3240] bg-[#0E1217] px-3 py-1.5 text-sm text-ink focus:border-accent outline-none"
              >
                <option value="TypeScript">TypeScript</option>
                <option value="Python">Python</option>
                <option value="Go">Go</option>
                <option value="JavaScript">JavaScript</option>
                <option value="Rust">Rust</option>
              </select>
            </div>

            {/* Coverage % */}
            <div>
              <label htmlFor="repo-cov" className="block text-xs font-medium text-sub mb-1">
                Test Coverage (%)
              </label>
              <input
                id="repo-cov"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={coverage}
                onChange={e => setCoverage(e.target.value)}
                placeholder="65.0"
                className="w-full rounded-md border border-[#2B3240] bg-[#0E1217] px-3 py-1.5 text-sm text-ink focus:border-accent outline-none"
              />
            </div>

            {/* Active PRs */}
            <div>
              <label htmlFor="repo-prs" className="block text-xs font-medium text-sub mb-1">
                Active PRs
              </label>
              <input
                id="repo-prs"
                type="number"
                min="0"
                value={activePrs}
                onChange={e => setActivePrs(e.target.value)}
                placeholder="12"
                className="w-full rounded-md border border-[#2B3240] bg-[#0E1217] px-3 py-1.5 text-sm text-ink focus:border-accent outline-none"
              />
            </div>

            {/* Merged PRs */}
            <div>
              <label htmlFor="repo-merged" className="block text-xs font-medium text-sub mb-1">
                Merged PRs
              </label>
              <input
                id="repo-merged"
                type="number"
                min="0"
                value={mergedPrs}
                onChange={e => setMergedPrs(e.target.value)}
                disabled={status === 'not-configured'}
                placeholder={status === 'not-configured' ? 'N/A' : '8'}
                className="w-full rounded-md border border-[#2B3240] bg-[#0E1217] px-3 py-1.5 text-sm text-ink focus:border-accent outline-none disabled:opacity-50"
              />
            </div>

            {/* Developer */}
            <div>
              <label htmlFor="repo-dev" className="block text-xs font-medium text-sub mb-1">
                Active Developer
              </label>
              <input
                id="repo-dev"
                type="text"
                value={developerName}
                onChange={e => setDeveloperName(e.target.value)}
                placeholder="sharonyb"
                className="w-full rounded-md border border-[#2B3240] bg-[#0E1217] px-3 py-1.5 text-sm text-ink focus:border-accent outline-none"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#222834]">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="btn !py-1.5 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary !py-1.5 text-xs"
            >
              <Check size={14} />
              Add Repository
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
