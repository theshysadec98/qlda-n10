import { Bell, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useOverloadedZones } from '@/features/iot/hooks'
import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'

/**
 * Bell with the number of overloaded zones (latest IoT reading ≥ 90% capacity) in the current event.
 * Only shown to roles that may view the IoT module.
 */
export function IotAlertBell() {
  const role = useSession((s) => s.user?.role)
  const eventId = useSession((s) => s.eventId)
  const allowed = role !== undefined && can(role, 'iot')
  const zones = useOverloadedZones(eventId, allowed)
  if (!allowed) return null

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Cảnh báo IoT: ${zones.length} khu vực quá tải`}
        >
          <Bell />
          {zones.length > 0 && (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-4 font-semibold text-white">
              {zones.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">Cảnh báo quá tải</p>
          <SimulatedBadge />
        </div>
        {zones.length === 0 ? (
          <p className="text-sm text-muted-foreground">Không có khu vực nào quá tải.</p>
        ) : (
          <ul className="space-y-2">
            {zones.map((zone) => (
              <li key={zone.id} className="flex items-center gap-2 text-sm">
                <TriangleAlert className="size-4 shrink-0 text-red-600" aria-hidden />
                {zone.name}
              </li>
            ))}
          </ul>
        )}
        <Button asChild variant="link" size="sm" className="mt-2 px-0">
          <Link to="/iot">Xem bản đồ IoT</Link>
        </Button>
      </PopoverContent>
    </Popover>
  )
}
