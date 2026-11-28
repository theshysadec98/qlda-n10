import type { Api } from '../types'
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

/** In-memory implementation of {@link Api}, persisted to localStorage. */
export const mockApi: Api = {
  events, milestones, tasks, program, attendees, tickets, orders, checkins,
  staff, vendors, sponsors, budget, feedback, iot, ai, users, audit,
}
