import { useWorkspace } from '@/core/scope/WorkspaceProvider'

export function useActiveBranch() {
  const { activeBranch, loading, error } = useWorkspace()
  return { branch: activeBranch, loading, error }
}