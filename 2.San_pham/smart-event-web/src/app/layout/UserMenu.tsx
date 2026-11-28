import { LogOut, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiMode, type ApiMode } from '@/api'
import { useResetDemoData } from '@/app/layout/hooks'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Role } from '@/domain'
import { ROLE_LABEL, can } from '@/lib/permissions'
import { initials } from '@/lib/text'
import { useSession } from '@/stores/session'

/**
 * Whether the menu offers "Đặt lại dữ liệu demo": always in mock mode (the data lives in the browser); in http mode
 * only for roles the backend lets call `POST /system/reset` (events or admin managers).
 */
export function canResetDemoData(role: Role, mode: ApiMode = apiMode): boolean {
  return mode === 'mock' || can(role, 'events', 'manage') || can(role, 'admin', 'manage')
}

/** Avatar menu: who is logged in, reset demo data (see {@link canResetDemoData}), log out. */
export function UserMenu() {
  const user = useSession((s) => s.user)
  const logout = useSession((s) => s.logout)
  const navigate = useNavigate()
  const resetDemoData = useResetDemoData()
  const [confirmReset, setConfirmReset] = useState(false)
  if (!user) return null

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-10 gap-2 px-2" aria-label="Tài khoản">
            <Avatar className="size-8">
              <AvatarFallback className="bg-indigo-100 text-xs font-semibold text-indigo-700">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-sm font-medium">{user.name}</span>
              <span className="block text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="font-normal">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {canResetDemoData(user.role) && (
            <DropdownMenuItem onSelect={() => setConfirmReset(true)}>
              <RotateCcw /> Đặt lại dữ liệu demo
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={handleLogout}>
            <LogOut /> Đăng xuất
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Đặt lại dữ liệu demo?"
        description="Mọi thay đổi đã thực hiện (vé đã mua, check-in, chỉnh sửa…) sẽ bị xóa và dữ liệu mẫu ban đầu được khôi phục."
        confirmLabel="Đặt lại"
        destructive
        onConfirm={resetDemoData}
      />
    </>
  )
}
