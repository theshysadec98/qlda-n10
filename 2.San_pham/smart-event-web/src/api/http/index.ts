import type { Api } from '../types'
import { createHttpClient } from './client'
import { ai } from './resources/ai'
import { attendees } from './resources/attendees'
import { audit } from './resources/audit'
import { budget } from './resources/budget'
import { checkins } from './resources/checkins'
import { events } from './resources/events'
import { feedback } from './resources/feedback'
import { iot } from './resources/iot'
import { milestones } from './resources/milestones'
import { orders } from './resources/orders'
import { program } from './resources/program'
import { sponsors } from './resources/sponsors'
import { staff } from './resources/staff'
import { tasks } from './resources/tasks'
import { tickets } from './resources/tickets'
import { users } from './resources/users'
import { vendors } from './resources/vendors'

/**
 * {@link Api} over the Spring Boot REST API at `baseUrl` (e.g. `http://localhost:8080/api/v1`). The acting user is
 * the token's subject, so the trailing `actorId` arguments are ignored, and scoped roles (vendor, sponsor, attendee,
 * staff) get their own data whatever ids they pass. `onUnauthorized` runs on every 401.
 */
export function createHttpApi(baseUrl: string, getToken: () => string | null, onUnauthorized: () => void): Api {
  const http = createHttpClient({ baseUrl, getToken, onUnauthorized })
  return {
    events: events(http), milestones: milestones(http), tasks: tasks(http), program: program(http),
    attendees: attendees(http), tickets: tickets(http), orders: orders(http), checkins: checkins(http),
    staff: staff(http), vendors: vendors(http), sponsors: sponsors(http), budget: budget(http),
    feedback: feedback(http), iot: iot(http), ai: ai(http), users: users(http), audit: audit(http),
  }
}
