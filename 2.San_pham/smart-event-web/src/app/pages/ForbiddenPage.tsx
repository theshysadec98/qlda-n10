import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'

/** Shown at `/403` when the current role may not open the requested module. */
export function ForbiddenPage() {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <EmptyState
        icon={ShieldAlert}
        title="Không có quyền truy cập"
        description="Vai trò hiện tại không được phép xem trang này. Hãy quay về trang tổng quan hoặc đổi vai trò demo ở thanh trên cùng."
        action={
          <Button asChild>
            <Link to="/dashboard">Về trang tổng quan</Link>
          </Button>
        }
      />
    </div>
  )
}
