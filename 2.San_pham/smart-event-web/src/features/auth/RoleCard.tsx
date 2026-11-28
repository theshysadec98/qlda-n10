import { ArrowRight } from 'lucide-react'
import type { DemoUser } from '@/api'
import { ROLE_META } from '@/features/auth/roleMeta'
import { ROLE_LABEL } from '@/lib/permissions'

interface RoleCardProps {
  user: DemoUser
  disabled?: boolean
  onSelect: () => void
}

/** Clickable login card for one role's demo user. */
export function RoleCard({ user, disabled, onSelect }: RoleCardProps) {
  const { icon: Icon, description } = ROLE_META[user.role]
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className="group flex h-full w-full flex-col gap-4 rounded-xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-indigo-200 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
    >
      <div className="flex items-center justify-between">
        <div className="flex size-11 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
          <Icon className="size-5" aria-hidden />
        </div>
        <ArrowRight
          className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-600"
          aria-hidden
        />
      </div>
      <div className="space-y-1">
        <h2 className="font-semibold text-slate-900">{ROLE_LABEL[user.role]}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <p className="mt-auto border-t pt-3 text-xs text-slate-500">
        Đăng nhập với <span className="font-medium text-slate-700">{user.name}</span>
      </p>
    </button>
  )
}
