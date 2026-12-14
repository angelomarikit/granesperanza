import type { Database } from '@/types/database.types'

export type Branch = Database['public']['Tables']['branches']['Row']
export type Profile = Database['public']['Tables']['profiles']['Row']

export type BusinessDivision =
  Database['public']['Tables']['businesses']['Row']['division']

export type BranchWithDivision = Branch & {
  division: BusinessDivision
}