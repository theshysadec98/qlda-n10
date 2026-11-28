type Params = Record<string, unknown>

const group = <N extends string>(name: N) => ({
  all: [name] as const,
  list: (params: Params = {}) => [name, 'list', params] as const,
  detail: (id: string) => [name, 'detail', id] as const,
})

const extra =
  <N extends string, S extends string>(name: N, sub: S) =>
  (params: Params = {}) =>
    [name, sub, params] as const

/** TanStack Query key factories, one per API group. Invalidate `qk.x.all` after a mutation on x. */
export const qk = {
  events: group('events'),
  milestones: group('milestones'),
  tasks: group('tasks'),
  program: { ...group('program'), rooms: extra('program', 'rooms'), speakers: () => ['program', 'speakers'] as const },
  attendees: group('attendees'),
  tickets: { ...group('tickets'), ticketTypes: extra('tickets', 'ticketTypes'), discountCodes: extra('tickets', 'discountCodes') },
  orders: group('orders'),
  checkins: group('checkins'),
  staff: { ...group('staff'), shifts: extra('staff', 'shifts') },
  vendors: { ...group('vendors'), contracts: extra('vendors', 'contracts'), deliveries: extra('vendors', 'deliveries') },
  sponsors: {
    ...group('sponsors'),
    sponsorships: extra('sponsors', 'sponsorships'),
    benefits: extra('sponsors', 'benefits'),
    boothVisits: extra('sponsors', 'boothVisits'),
  },
  budget: { ...group('budget'), incomes: extra('budget', 'incomes') },
  feedback: group('feedback'),
  iot: { ...group('iot'), zones: extra('iot', 'zones'), readings: extra('iot', 'readings') },
  ai: {
    all: ['ai'] as const,
    forecast: (eventId: string) => ['ai', 'forecast', eventId] as const,
    recommend: (attendeeId: string, limit?: number) => ['ai', 'recommend', attendeeId, limit] as const,
    staffing: (eventId: string) => ['ai', 'staffing', eventId] as const,
    feedbackSummary: (eventId: string) => ['ai', 'feedbackSummary', eventId] as const,
    chat: (eventId: string, question: string) => ['ai', 'chat', eventId, question] as const,
  },
  users: group('users'),
  audit: group('audit'),
} as const
