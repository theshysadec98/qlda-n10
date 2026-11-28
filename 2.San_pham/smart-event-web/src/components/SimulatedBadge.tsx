import { FlaskConical } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

/** Marks AI / NFC / IoT / payment features as simulated (required wherever they appear). */
export function SimulatedBadge({ className }: { className?: string }) {
  return (
    <Badge
      variant="outline"
      title="Tính năng mô phỏng phục vụ demo, chưa kết nối hệ thống thật"
      className={cn('border-amber-300 bg-amber-50 text-amber-800', className)}
    >
      <FlaskConical aria-hidden /> Mô phỏng
    </Badge>
  )
}
