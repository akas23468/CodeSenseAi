import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { repos as initialLegacyRepos } from './data/demoData'
import { INITIAL_REPOSITORIES } from './data/screenshotRepositories'
import type { RepoCardData } from './types'

interface Ctx {
  repoId: string; setRepoId: (id: string) => void
  findingId: string | null; openFinding: (id: string | null, repoId?: string) => void
  searchOpen: boolean; setSearchOpen: (b: boolean) => void
  analyseOpen: boolean; setAnalyseOpen: (b: boolean) => void
  repositories: RepoCardData[]
  addRepository: (repo: Partial<RepoCardData> & { name: string }) => RepoCardData
  deleteRepository: (id: string) => void
  clearAllRepositories: () => void
  loadDemoRepositories: () => void
  addRepoModalOpen: boolean
  setAddRepoModalOpen: (b: boolean) => void
}

const AppCtx = createContext<Ctx | null>(null)
export const useApp = () => {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp outside provider')
  return c
}

const STORAGE_KEY = 'codesense_repositories_v1'

export function AppProvider({ children }: { children: ReactNode }) {
  const [repoId, setRepoId] = useState(initialLegacyRepos[0]?.id || 'early-web')
  const [findingId, setFindingId] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [analyseOpen, setAnalyseOpen] = useState(false)
  const [addRepoModalOpen, setAddRepoModalOpen] = useState(false)

  const [repositories, setRepositories] = useState<RepoCardData[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored !== null) {
        return JSON.parse(stored)
      }
    } catch {
      // fallback
    }
    return INITIAL_REPOSITORIES
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(repositories))
    } catch {
      // ignore storage errors
    }
  }, [repositories])

  const openFinding = (id: string | null, r?: string) => {
    if (r) setRepoId(r)
    setFindingId(id)
  }

  const addRepository = (newRepoData: Partial<RepoCardData> & { name: string }): RepoCardData => {
    const cleanId = (newRepoData.id || newRepoData.name).toLowerCase().replace(/[^a-z0-9-_]/g, '-')
    const finalRepo: RepoCardData = {
      id: cleanId,
      name: newRepoData.name,
      org: newRepoData.org || '@earlyai',
      externalUrl: newRepoData.externalUrl || `https://github.com/${(newRepoData.org || 'earlyai').replace('@', '')}/${newRepoData.name}`,
      status: newRepoData.status || 'configured',
      claudeCode: newRepoData.claudeCode || {
        status: newRepoData.status === 'not-configured' ? 'not-configured' : 'configured',
        badgeCount: newRepoData.status === 'not-configured' ? undefined : 8,
        resources: ['CLAUDE.md'],
        plugins: ['earlyai-plugins', 'early-regression-guard', 'code-review', 'security-scanning'],
      },
      ciAgent: newRepoData.ciAgent || {
        status: newRepoData.status === 'not-configured' ? 'not-configured' : 'configured',
        badgeCount: newRepoData.status === 'not-configured' ? undefined : 3,
      },
      lastActiveText: newRepoData.lastActiveText || 'Just now',
      coverage: newRepoData.coverage !== undefined ? newRepoData.coverage : 50.0,
      coverageDelta: newRepoData.coverageDelta || '+1.5%',
      activePrs: newRepoData.activePrs ?? 1,
      mergedPrs: newRepoData.mergedPrs ?? (newRepoData.status === 'not-configured' ? null : 5),
      lastActiveUsers: newRepoData.lastActiveUsers || [{ name: 'you', initials: 'ME' }],
      testedMethods: newRepoData.testedMethods || [
        { id: '1', prNumber: '#101', title: 'feat: add repository configuration', count: 12 },
      ],
      testedMethodsUpdated: 'Just now',
      language: newRepoData.language || 'TypeScript',
      branch: newRepoData.branch || 'main',
    }

    setRepositories(prev => [finalRepo, ...prev.filter(r => r.id !== finalRepo.id)])
    return finalRepo
  }

  const deleteRepository = (id: string) => {
    setRepositories(prev => prev.filter(r => r.id !== id))
  }

  const clearAllRepositories = () => {
    setRepositories([])
  }

  const loadDemoRepositories = () => {
    setRepositories(INITIAL_REPOSITORIES)
  }

  return (
    <AppCtx.Provider
      value={{
        repoId,
        setRepoId,
        findingId,
        openFinding,
        searchOpen,
        setSearchOpen,
        analyseOpen,
        setAnalyseOpen,
        repositories,
        addRepository,
        deleteRepository,
        clearAllRepositories,
        loadDemoRepositories,
        addRepoModalOpen,
        setAddRepoModalOpen,
      }}
    >
      {children}
    </AppCtx.Provider>
  )
}
