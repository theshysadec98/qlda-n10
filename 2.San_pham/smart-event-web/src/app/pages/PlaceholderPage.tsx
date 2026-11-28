import { Construction } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { MODULE_META, type ModuleKey } from '@/lib/permissions'

/** Stand-in page for a module whose feature is not built yet (replaced by the feature's routes). */
export function PlaceholderPage({ module }: { module: ModuleKey }) {
  return (
    <>
      <PageHeader title={MODULE_META[module].label} />
      <EmptyState
        icon={Construction}
        title="Đang phát triển"
        description="Phân hệ này đang được xây dựng và sẽ có trong bản demo tiếp theo."
      />
    </>
  )
}
