import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { auth, type DemoUser } from '@/api'
import { ROLES } from '@/domain'
import { useSession } from '@/stores/session'

/** First user of each role, in {@link ROLES} order. */
function onePerRole(users: DemoUser[]): DemoUser[] {
  return ROLES.flatMap((role) => users.filter((u) => u.role === role).slice(0, 1))
}

/** The demo user of each role (the seed has exactly one per role), from the public login-card list. */
export function useDemoUsers() {
  return useQuery({
    queryKey: ['auth', 'demoUsers'],
    queryFn: () => auth.demoUsers(),
    select: onePerRole,
  })
}

/** Logs in as another demo user, then opens `to` (default: the dashboard). */
export function useLoginAs() {
  const login = useSession((s) => s.login)
  const navigate = useNavigate()
  return useMutation({
    mutationFn: ({ userId }: { userId: string; to?: string }) => login(userId),
    onSuccess: (_, { to = '/dashboard' }) => navigate(to, { replace: true }),
    onError: (error) => toast.error(error.message),
  })
}
