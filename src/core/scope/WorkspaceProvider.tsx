import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { useAuth } from '@/core/auth/AuthProvider'
import { fetchAccessibleBranches } from '@/core/data/branches'
import type { BranchWithDivision } from '@/types/domain'

const STORAGE_KEY = 'ge.activeBranchId'

type WorkspaceContextValue = {
  branches: BranchWithDivision[]
  activeBranch: BranchWithDivision | null
  loading: boolean
  error: string | null
  setActiveBranchId: (branchId: string) => void
  refreshBranches: () => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [activeBranchId, setActiveBranchIdState] = useState<string | null>(
    () => localStorage.getItem(STORAGE_KEY),
  )

  const query = useQuery({
    queryKey: ['branches', user?.id],
    queryFn: async () => {
      const result = await fetchAccessibleBranches()
      if (result.error) throw new Error(result.error)
      return result.data ?? []
    },
    enabled: Boolean(user),
  })

  const branches = useMemo(() => query.data ?? [], [query.data])

  const setActiveBranchId = useCallback((branchId: string) => {
    setActiveBranchIdState(branchId)
    localStorage.setItem(STORAGE_KEY, branchId)
    queryClient.invalidateQueries()
  }, [queryClient])

  const fallbackBranchId =
    branches.length > 0 && !branches.some((b) => b.id === activeBranchId)
      ? branches[0]!.id
      : null

  if (fallbackBranchId) {
    setActiveBranchIdState(fallbackBranchId)
  }

  useEffect(() => {
    if (activeBranchId && branches.some((b) => b.id === activeBranchId)) {
      if (localStorage.getItem(STORAGE_KEY) !== activeBranchId) {
        localStorage.setItem(STORAGE_KEY, activeBranchId)
      }
    }
  }, [branches, activeBranchId])

  const activeBranch = useMemo(() => {
    if (branches.length === 0) return null
    const match = branches.find((b) => b.id === activeBranchId)
    return match ?? branches[0] ?? null
  }, [branches, activeBranchId])

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      branches,
      activeBranch,
      loading: query.isLoading,
      error: query.error?.message ?? null,
      setActiveBranchId,
      refreshBranches: () => {
        void queryClient.invalidateQueries({ queryKey: ['branches'] })
      },
    }),
    [
      branches,
      activeBranch,
      query.isLoading,
      query.error,
      setActiveBranchId,
      queryClient,
    ],
  )

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider')
  return ctx
}