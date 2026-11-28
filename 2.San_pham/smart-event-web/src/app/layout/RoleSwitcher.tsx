import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useDemoUsers, useLoginAs } from '@/features/auth/hooks'
import { ROLE_META } from '@/features/auth/roleMeta'
import { ROLE_LABEL } from '@/lib/permissions'
import { useSession } from '@/stores/session'

/** Switches the session to the demo user of another role, then opens that role's dashboard. */
export function RoleSwitcher() {
  const user = useSession((s) => s.user)
  const users = useDemoUsers()
  const loginAs = useLoginAs()
  if (!user) return null
  const CurrentIcon = ROLE_META[user.role].icon

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label="Chuyển vai trò demo"
          disabled={loginAs.isPending}
        >
          <CurrentIcon className="text-indigo-600" aria-hidden />
          <span className="hidden lg:inline">{ROLE_LABEL[user.role]}</span>
          <ChevronDown className="opacity-60" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Chuyển vai trò demo</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={user.id}
          onValueChange={(userId) => loginAs.mutate({ userId })}
        >
          {users.data?.map((demo) => {
            const Icon = ROLE_META[demo.role].icon
            return (
              <DropdownMenuRadioItem key={demo.id} value={demo.id}>
                <Icon aria-hidden />
                <div className="flex flex-col">
                  <span>{ROLE_LABEL[demo.role]}</span>
                  <span className="text-xs text-muted-foreground">{demo.name}</span>
                </div>
              </DropdownMenuRadioItem>
            )
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
