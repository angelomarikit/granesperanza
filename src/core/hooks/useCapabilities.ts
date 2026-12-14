import { useQuery } from '@tanstack/react-query'

import { getSupabase } from '@/core/supabase/client'

export function useCapabilities() {
  const query = useQuery({
    queryKey: ['my-capabilities'],
    queryFn: async () => {
      const supabase = getSupabase()
      if (!supabase) return [] as string[]
      const { data, error } = await supabase.rpc('my_capabilities')
      if (error) throw new Error(error.message)
      return (data ?? []) as string[]
    },
  })

  const caps = query.data ?? []

  return {
    capabilities: caps,
    loading: query.isLoading,
    has: (code: string) => caps.includes(code),
    canBranchReports: caps.some((c) =>
      ['reports.branch', 'reports.owner_consolidated', 'reports.owner_profit'].includes(c),
    ),
    canOwnerConsolidated: caps.includes('reports.owner_consolidated'),
    canOwnerProfit: caps.includes('reports.owner_profit'),
  }
}