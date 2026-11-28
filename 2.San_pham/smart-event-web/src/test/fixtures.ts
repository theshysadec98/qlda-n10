import type { Role, User } from '@/domain'
import { buildSeed } from '@/mocks/seed'

let users: User[] | undefined

/** The seeded demo user of `role` (one per role), for presetting the session in tests. */
export function demoUser(role: Role): User {
  users ??= buildSeed().users
  const user = users.find((u) => u.role === role)
  if (!user) throw new Error(`Seed has no demo user for role ${role}`)
  return user
}
