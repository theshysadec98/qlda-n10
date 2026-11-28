import { MapPinOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'

/** Shown for any unknown URL. */
export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <EmptyState
        icon={MapPinOff}
        title="Không tìm thấy trang"
        description="Đường dẫn không tồn tại hoặc đã được thay đổi."
        action={
          <Button asChild>
            <Link to="/dashboard">Về trang tổng quan</Link>
          </Button>
        }
      />
    </div>
  )
}
