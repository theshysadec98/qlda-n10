import { toast } from 'sonner'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { apiMode, auth, configureHttpAuth } from '@/api'
import { userSchema, type User } from '@/domain'

/** Event selected for a fresh session: the ongoing demo event. */
export const DEFAULT_EVENT_ID = 'e1'

/** Toast shown when the backend rejects the token (expired or invalid). */
export const SESSION_EXPIRED_MESSAGE = 'Phiên đăng nhập đã hết hạn'

export interface SessionState {
  /** Logged-in demo user, `null` when logged out. */
  user: User | null
  /** Bearer token from the backend (http mode); always `null` in mock mode. */
  token: string | null
  /** Event every page is scoped to (chosen in the top bar). */
  eventId: string
  /** Logs in as the user with `userId`; rejects when the user does not exist. */
  login: (userId: string) => Promise<void>
  logout: () => void
  setEvent: (eventId: string) => void
}

/** Keeps a rehydrated `user` only when it passes `userSchema` (stale/hand-edited storage → null). */
function validUser(value: unknown): User | null {
  const parsed = userSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

function validToken(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

/**
 * Demo login session, persisted in localStorage under `smartevent.session`. In http mode a user is only kept
 * together with its token (a user restored without one is logged out).
 */
export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      eventId: DEFAULT_EVENT_ID,
      login: async (userId) => {
        const { user, token } = await auth.login(userId)
        set({ user, token })
      },
      logout: () => set({ user: null, token: null }),
      setEvent: (eventId) => set({ eventId }),
    }),
    {
      name: 'smartevent.session',
      version: 1,
      partialize: ({ user, token, eventId }) => ({ user, token, eventId }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Pick<SessionState, 'user' | 'token' | 'eventId'>>
        const token = validToken(saved.token)
        const user = apiMode === 'http' && !token ? null : validUser(saved.user)
        return {
          ...current,
          user,
          token: user ? token : null,
          eventId: typeof saved.eventId === 'string' && saved.eventId ? saved.eventId : current.eventId,
        }
      },
    },
  ),
)

/**
 * 401 from the backend: drop the session (the auth guard then sends the visitor to `/login`) and say why, once
 * even when several requests fail together.
 */
export function handleUnauthorized(): void {
  if (!useSession.getState().user) return
  useSession.getState().logout()
  toast.error(SESSION_EXPIRED_MESSAGE)
}

configureHttpAuth({ getToken: () => useSession.getState().token, onUnauthorized: handleUnauthorized })
