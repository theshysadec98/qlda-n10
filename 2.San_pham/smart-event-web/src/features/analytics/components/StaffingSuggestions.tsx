import { UserCheck } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { QueryGate } from '@/components/QueryGate'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { useSession } from '@/stores/session'
import { useStaffingSuggestions } from '../hooks'
import { ChartCard } from './ChartCard'

/** AI staffing suggestions per zone; refreshes with every IoT tick. */
export function StaffingSuggestions() {
  const eventId = useSession((s) => s.eventId)
  const state = useStaffingSuggestions(eventId)
  return (
    <ChartCard
      title="AI gợi ý phân bổ nhân sự"
      description="Đề xuất số nhân sự mỗi khu vực dựa trên mật độ người mới nhất."
      aside={<SimulatedBadge />}
    >
      <QueryGate state={state}>
        {({ suggestions, zones }) => {
          const names = new Map(zones.map((z) => [z.id, z.name]))
          return suggestions.length === 0 ? (
            <EmptyState icon={UserCheck} title="Nhân sự đang đủ" description="Chưa có khu vực nào cần bổ sung nhân sự." />
          ) : (
            <ul aria-label="Gợi ý nhân sự" className="space-y-3">
              {suggestions.map((s) => (
                <li key={s.zoneId} className="rounded-lg border p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="font-medium">{names.get(s.zoneId) ?? s.zoneId}</p>
                    <p className="text-sm">
                      Hiện có {s.current} → đề xuất <strong className="text-indigo-700">{s.suggested}</strong> nhân sự
                    </p>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{s.reason}</p>
                </li>
              ))}
            </ul>
          )
        }}
      </QueryGate>
    </ChartCard>
  )
}
