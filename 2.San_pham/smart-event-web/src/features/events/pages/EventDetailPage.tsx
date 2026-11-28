import { ArrowLeft } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDate } from '@/lib/domain/format'
import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { GanttChart } from '../components/GanttChart'
import { MilestoneList } from '../components/MilestoneList'
import { OverviewTab } from '../components/OverviewTab'
import { TaskBoard } from '../components/TaskBoard'
import { useEvent, useEventTasks, useMilestones, useMoveTask } from '../hooks'
import { EVENT_STATUS } from '../statusMaps'

const TABS = [
  { value: 'overview', label: 'Tổng quan' },
  { value: 'milestones', label: 'Mốc' },
  { value: 'tasks', label: 'Công việc' },
  { value: 'timeline', label: 'Timeline' },
] as const

/** Event detail with tabs: overview, milestones, Kanban tasks and Gantt timeline. */
export function EventDetailPage() {
  const { eventId = '' } = useParams()
  const [search, setSearch] = useSearchParams()
  const role = useSession((s) => s.user?.role)
  const canManage = role !== undefined && can(role, 'events', 'manage')
  const event = useEvent(eventId)
  const milestones = useMilestones(eventId)
  const tasks = useEventTasks(eventId)
  const move = useMoveTask()
  const tab = TABS.find((t) => t.value === search.get('tab'))?.value ?? 'overview'

  if (event.isError) return <ErrorState error={event.error} onRetry={() => void event.refetch()} />
  if (!event.data || !milestones.data || !tasks.data) {
    return milestones.isError || tasks.isError ? (
      <ErrorState error={milestones.error ?? tasks.error} onRetry={() => { void milestones.refetch(); void tasks.refetch() }} />
    ) : (
      <LoadingState />
    )
  }
  const { data: e } = event

  return (
    <>
      <PageHeader
        title={e.name}
        description={`${formatDate(e.startAt)} – ${formatDate(e.endAt)} · ${e.venue}`}
        actions={
          <>
            <StatusBadge status={e.status} map={EVENT_STATUS} />
            <Button asChild variant="outline"><Link to="/events"><ArrowLeft /> Danh sách</Link></Button>
          </>
        }
      />
      <Tabs value={tab} onValueChange={(value) => setSearch({ tab: value }, { replace: true })}>
        <div className="max-w-full overflow-x-auto overflow-y-hidden">
          <TabsList>
            {TABS.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}
          </TabsList>
        </div>
        <TabsContent value="overview"><OverviewTab event={e} milestones={milestones.data} tasks={tasks.data} /></TabsContent>
        <TabsContent value="milestones"><MilestoneList milestones={milestones.data} /></TabsContent>
        <TabsContent value="tasks">
          <TaskBoard tasks={tasks.data} canManage={canManage} onMove={(task, status) => move.mutate({ id: task.id, status })} />
        </TabsContent>
        <TabsContent value="timeline"><GanttChart tasks={tasks.data} /></TabsContent>
      </Tabs>
    </>
  )
}

