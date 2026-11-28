import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { Event, TaskStatus } from '@/domain'
import { useSession } from '@/stores/session'
import { toEventInput, type WizardValues } from './lib'

/** All events (same key as the top-bar switcher, so the list stays in sync). */
export function useEventList() {
  return useQuery({ queryKey: qk.events.list(), queryFn: () => api.events.list({}) })
}

export function useEvent(id: string) {
  return useQuery({ queryKey: qk.events.detail(id), queryFn: () => api.events.get(id) })
}

export function useMilestones(eventId: string) {
  const params = { eventId }
  return useQuery({ queryKey: qk.milestones.list(params), queryFn: () => api.milestones.list(params) })
}

export function useEventTasks(eventId: string) {
  const params = { eventId }
  return useQuery({ queryKey: qk.tasks.list(params), queryFn: () => api.tasks.list(params) })
}

/** Creates an event from the wizard values; the caller opens it on success. */
export function useCreateEvent() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: (values: WizardValues) => api.events.create(toEventInput(values), actorId),
    onSuccess: (event) => {
      // Add the event to the cached list right away: the top-bar switcher resets the session event when
      // the selected one is missing from its list, and the refetch below may not have landed yet.
      queryClient.setQueryData<Event[]>(qk.events.list(), (old) => (old ? [...old, event] : old))
      void queryClient.invalidateQueries({ queryKey: qk.events.all })
      toast.success(`Đã tạo sự kiện "${event.name}"`)
    },
    onError: (error) => toast.error(error.message),
  })
}

/** Moves a task to another Kanban column. */
export function useMoveTask() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => api.tasks.updateStatus(id, status, actorId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.tasks.all })
      toast.success('Đã cập nhật trạng thái công việc')
    },
    onError: (error) => toast.error(error.message),
  })
}
