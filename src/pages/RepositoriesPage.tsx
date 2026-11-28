import { useState, useMemo } from 'react'
import { LayoutGrid, List, Search, Calendar, RotateCw, X, FolderGit2 } from 'lucide-react'
import { useApp } from '../state'
import type { SetupStatus, RepoCardData } from '../types'
import RepositoryCard from '../components/repositories/RepositoryCard'
import AddRepositoryBar from '../components/repositories/AddRepositoryBar'
import { useToast } from '../components/ui'

export default function RepositoriesPage() {
  const { repositories, deleteRepository, loadDemoRepositories, setRepoId } = useApp()
  const toast = useToast()

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<SetupStatus | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  const [dateRange, setDateRange] = useState('Sat 07/03 - Sun 05/04')
  const [showDatePicker, setShowDatePicker] = useState(false)

  // Filter repositories based on search and status
  const filteredRepositories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return repositories.filter((repo: RepoCardData) => {
      const matchesSearch =
        !q ||
        repo.name.toLowerCase().includes(q) ||
        repo.org.toLowerCase().includes(q) ||
        repo.lastActiveUsers.some((u: { name: string }) => u.name.toLowerCase().includes(q)) ||
        (repo.language && repo.language.toLowerCase().includes(q))

      const matchesStatus =
        selectedStatusFilter === null || repo.status === selectedStatusFilter

      return matchesSearch && matchesStatus
    })
  }, [repositories, searchQuery, selectedStatusFilter])

  const handleSync = () => {
    setIsSyncing(true)
    setTimeout(() => {
      setIsSyncing(false)
      toast('Configuration synced with CI & Claude Code agents.')
    }, 600)
  }

  const handleRepoSelect = (id: string) => {
    setRepoId(id)
    toast(`Active workspace switched to ${id}`)
  }

  return (
    <div className="mx-auto max-w-[1520px] space-y-5 pb-12">
      {/* Top Header: Repositories Overview & View Toggle */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Repositories Overview
        </h1>

        {/* View Mode Toggle: Grid / List */}
        <div className="flex items-center rounded-lg border border-[#272D38] bg-[#141820] p-1">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`rounded-md p-1.5 transition-colors ${
              viewMode === 'grid'
                ? 'bg-[#222836] text-accent'
                : 'text-mute hover:text-ink'
            }`}
            aria-label="Grid view"
            title="Grid view"
          >
            <LayoutGrid size={18} />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`rounded-md p-1.5 transition-colors ${
              viewMode === 'list'
                ? 'bg-[#222836] text-accent'
                : 'text-mute hover:text-ink'
            }`}
            aria-label="List view"
            title="List view"
          >
            <List size={18} />
          </button>
        </div>
      </div>

      {/* "Add repository section upside in repo" */}
      <AddRepositoryBar
        onSuccess={(newRepo: RepoCardData) => {
          toast(`Added repository "${newRepo.name}" upside successfully.`)
        }}
      />

      {/* Controls Row: Search & Legend on Left, Date & Sync on Right (Matches screenshot) */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pt-1">
        {/* Left Column: Framed Search Input + Status Legend */}
        <div className="w-full md:max-w-md space-y-3">
          {/* Framed Search input with floating label style */}
          <div className="relative">
            <div className="relative rounded-lg border border-[#272D38] bg-[#141820] px-3.5 pt-2 pb-2 transition-colors focus-within:border-accent">
              <label
                htmlFor="repo-search"
                className="absolute -top-2.5 left-3 bg-[#0B0D10] px-1 text-[11px] font-medium text-mute"
              >
                Search
              </label>
              <div className="flex items-center gap-2">
                <Search size={15} className="text-mute shrink-0" />
                <input
                  id="repo-search"
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search Repository"
                  className="w-full bg-transparent text-sm text-ink placeholder:text-mute/80 outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-mute hover:text-ink p-0.5"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Status Legend (Configured, Partial setup, Not configured) */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-sub pl-1">
            {/* Configured */}
            <button
              type="button"
              onClick={() =>
                setSelectedStatusFilter((curr: SetupStatus | null) =>
                  curr === 'configured' ? null : 'configured'
                )
              }
              className={`flex items-center gap-1.5 transition-opacity ${
                selectedStatusFilter && selectedStatusFilter !== 'configured'
                  ? 'opacity-40'
                  : 'opacity-100'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
              <span className={selectedStatusFilter === 'configured' ? 'font-semibold text-ink' : ''}>
                Configured
              </span>
            </button>

            {/* Partial setup */}
            <button
              type="button"
              onClick={() =>
                setSelectedStatusFilter((curr: SetupStatus | null) =>
                  curr === 'partial' ? null : 'partial'
                )
              }
              className={`flex items-center gap-1.5 transition-opacity ${
                selectedStatusFilter && selectedStatusFilter !== 'partial'
                  ? 'opacity-40'
                  : 'opacity-100'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#FBBF24]" />
              <span className={selectedStatusFilter === 'partial' ? 'font-semibold text-ink' : ''}>
                Partial setup
              </span>
            </button>

            {/* Not configured */}
            <button
              type="button"
              onClick={() =>
                setSelectedStatusFilter((curr: SetupStatus | null) =>
                  curr === 'not-configured' ? null : 'not-configured'
                )
              }
              className={`flex items-center gap-1.5 transition-opacity ${
                selectedStatusFilter && selectedStatusFilter !== 'not-configured'
                  ? 'opacity-40'
                  : 'opacity-100'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#F87171]" />
              <span className={selectedStatusFilter === 'not-configured' ? 'font-semibold text-ink' : ''}>
                Not configured
              </span>
            </button>

            {selectedStatusFilter && (
              <button
                type="button"
                onClick={() => setSelectedStatusFilter(null)}
                className="text-[11px] text-accent underline ml-1"
              >
                Clear filter
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Framed Date Picker & Sync Configuration Button */}
        <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
          {/* Framed Date Box with label */}
          <div className="relative w-full sm:w-auto">
            <div className="relative flex items-center justify-between gap-3 rounded-lg border border-[#272D38] bg-[#141820] px-3.5 pt-2 pb-2 min-w-[240px]">
              <span className="absolute -top-2.5 left-3 bg-[#0B0D10] px-1 text-[11px] font-medium text-mute">
                Date
              </span>
              <span className="text-sm text-ink">{dateRange}</span>
              <button
                type="button"
                onClick={() => setShowDatePicker(v => !v)}
                className="text-mute hover:text-ink transition-colors"
                aria-label="Select date range"
              >
                <Calendar size={16} />
              </button>
            </div>

            {showDatePicker && (
              <div className="absolute right-0 top-full z-30 mt-1.5 w-64 rounded-lg border border-[#272D38] bg-[#141820] p-3 shadow-xl">
                <div className="text-xs font-semibold text-ink mb-2">Preset ranges</div>
                <div className="space-y-1 text-xs">
                  {['Sat 07/03 - Sun 05/04', 'Last 7 Days', 'Last 30 Days', 'Year to date'].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDateRange(preset)
                        setShowDatePicker(false)
                      }}
                      className="block w-full text-left rounded px-2 py-1 text-sub hover:bg-elev hover:text-ink"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sync Configuration Button */}
          <button
            type="button"
            onClick={handleSync}
            disabled={isSyncing}
            className="flex items-center gap-2 rounded-lg border border-[#272D38] bg-[#141820] px-3.5 py-2 text-xs font-medium text-ink hover:border-accent/60 hover:bg-[#191E27] transition-colors"
          >
            <RotateCw
              size={14}
              className={`text-sub ${isSyncing ? 'animate-spin text-accent' : ''}`}
            />
            <span>Sync Configuration</span>
          </button>
        </div>
      </div>

      {/* Main Content Area: Empty State OR Populated Grid/List View */}
      {filteredRepositories.length === 0 ? (
        <div className="card rounded-2xl border border-[#272D38] bg-[#141820]/60 p-12 text-center my-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-elev text-mute mb-4">
            <FolderGit2 size={28} />
          </div>
          <h2 className="text-lg font-semibold text-ink">
            {repositories.length === 0 ? 'No repositories added yet' : 'No matching repositories found'}
          </h2>
          <p className="mt-1.5 max-w-md mx-auto text-sm text-sub">
            {repositories.length === 0
              ? 'Use the Add Repository section upside to register your codebase, or click below to load the repositories from the overview screenshot.'
              : `No repositories match the query "${searchQuery}" or selected status filter.`}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {repositories.length === 0 && (
              <button
                type="button"
                onClick={loadDemoRepositories}
                className="btn btn-primary text-xs"
              >
                Load 8 Demo Repositories (from screenshot)
              </button>
            )}
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedStatusFilter(null)
                }}
                className="btn text-xs"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* 4-Column Grid View (Matches screenshot layout) */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pt-1">
          {filteredRepositories.map((repo: RepoCardData) => (
            <RepositoryCard
              key={repo.id}
              repo={repo}
              onDelete={deleteRepository}
              onSelect={handleRepoSelect}
            />
          ))}
        </div>
      ) : (
        /* List View */
        <div className="card overflow-x-auto rounded-xl border border-[#272D38] bg-[#141820]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#272D38] text-xs text-mute bg-[#101318]">
              <tr>
                <th className="px-4 py-3 font-medium">Repository</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Claude Code</th>
                <th className="px-4 py-3 font-medium">CI Agent</th>
                <th className="px-4 py-3 font-medium">Coverage</th>
                <th className="px-4 py-3 font-medium">Active PRs</th>
                <th className="px-4 py-3 font-medium">Merged PRs</th>
                <th className="px-4 py-3 font-medium">Last Active</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232936]">
              {filteredRepositories.map((repo: RepoCardData) => (
                <tr key={repo.id} className="hover:bg-elev/70 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-ink">{repo.name}</div>
                    <div className="text-xs text-sub">{repo.org}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5 text-xs capitalize">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          repo.status === 'configured'
                            ? 'bg-[#4ADE80]'
                            : repo.status === 'partial'
                            ? 'bg-[#FBBF24]'
                            : 'bg-[#F87171]'
                        }`}
                      />
                      {repo.status.replace('-', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {repo.claudeCode.status === 'not-configured' ? (
                      <span className="text-mute">Not configured</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="font-semibold text-ink">Active</span>
                        {repo.claudeCode.badgeCount && (
                          <span className="rounded bg-[#22C55E] px-1 text-[10px] font-bold text-black">
                            {repo.claudeCode.badgeCount}
                          </span>
                        )}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {repo.ciAgent.status === 'not-configured' ? (
                      <span className="text-mute">Not configured</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="font-semibold text-ink">Active</span>
                        {repo.ciAgent.badgeCount && (
                          <span className="rounded bg-[#22C55E] px-1 text-[10px] font-bold text-black">
                            {repo.ciAgent.badgeCount}
                          </span>
                        )}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-ink">
                    {repo.coverage !== null && repo.coverage !== undefined
                      ? `${repo.coverage.toFixed(1)}%`
                      : 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink">{repo.activePrs}</td>
                  <td className="px-4 py-3 text-xs text-ink">
                    {repo.mergedPrs !== null && repo.mergedPrs !== undefined
                      ? repo.mergedPrs
                      : 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-xs text-mute">{repo.lastActiveText}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => deleteRepository(repo.id)}
                      className="text-xs text-mute hover:text-err transition-colors"
                      title="Delete repository"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
