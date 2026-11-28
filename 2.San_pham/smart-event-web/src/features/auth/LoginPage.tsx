import { useLocation } from 'react-router-dom'
import { apiMode } from '@/api'
import { Brand } from '@/components/Brand'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { RoleCard } from '@/features/auth/RoleCard'
import { useDemoUsers, useLoginAs } from '@/features/auth/hooks'

/** Path the visitor was sent away from by the auth guard, if any. */
function redirectTarget(state: unknown): string | undefined {
  if (typeof state !== 'object' || state === null || !('from' in state)) return undefined
  return typeof state.from === 'string' ? state.from : undefined
}

/** Demo login: one card per role; clicking a card logs in as that role's demo user. */
export function LoginPage() {
  const location = useLocation()
  const users = useDemoUsers()
  const loginAs = useLoginAs()
  const to = redirectTarget(location.state)

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 via-slate-50 to-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-12 sm:py-16">
        <header className="flex flex-col items-center gap-4 text-center">
          <Brand />
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Đăng nhập demo</h1>
            <p className="text-muted-foreground">
              Hệ thống Quản lý Sự kiện Thông minh. Chọn một vai trò để trải nghiệm.
            </p>
          </div>
        </header>

        {users.isPending ? (
          <LoadingState />
        ) : users.isError ? (
          <ErrorState error={users.error} onRetry={() => void users.refetch()} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {users.data.map((user) => (
              <li key={user.id}>
                <RoleCard
                  user={user}
                  disabled={loginAs.isPending}
                  onSelect={() => loginAs.mutate({ userId: user.id, to })}
                />
              </li>
            ))}
          </ul>
        )}

        <p className="text-center text-xs text-muted-foreground">
          {apiMode === 'http'
            ? 'Bản demo dùng dữ liệu mẫu trên máy chủ; không cần mật khẩu.'
            : 'Bản prototype dùng dữ liệu mẫu lưu trên trình duyệt; không cần mật khẩu.'}
        </p>
      </div>
    </div>
  )
}
