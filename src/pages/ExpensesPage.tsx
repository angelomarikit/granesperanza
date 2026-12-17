import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, LoadingState } from '@/core/ui/PageStates'
import { BranchExpenseRegister } from '@/domains/pos/BranchExpenseRegister'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Link } from 'react-router-dom'
import { Button } from '@/core/ui/Button'

export function ExpensesPage() {
  const { branch, loading: branchLoading } = useActiveBranch()

  if (branchLoading) return <LoadingState />
  if (!branch) return <EmptyState title="No workspace" description="Select a branch." />

  return (
    <div className="space-y-8">
      <PageHeader
        title="Expenses"
        description={`Branch operating expenses for ${branch.name}.`}
        actions={
          <Link to="/internal/pos/expenses">
            <Button variant="secondary" type="button">
              Open in POS
            </Button>
          </Link>
        }
      />
      <BranchExpenseRegister branch={branch} variant="default" />
    </div>
  )
}