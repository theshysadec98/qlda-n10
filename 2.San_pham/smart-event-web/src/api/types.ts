import type {
  Attendee, AuditLog, BudgetItem, CheckIn, CheckInMethod, DeliveryStatus, Device, DiscountCode, Event,
  EventStatus, Feedback, Income, Milestone, Order, PlanTask, Reading, Room, Segment, Session, Shift,
  Speaker, Sponsor, SponsorBenefit, SponsorStage, Sponsorship, Staff, Ticket, TicketStatus, TicketType,
  TaskStatus, User, Vendor, VendorContract, VendorDelivery, BoothVisit, Zone,
} from '@/domain'
import type { CheckInResult } from '@/lib/domain/checkin'
import type { FeedbackSummary, ForecastPoint, SessionRecommendation, StaffingSuggestion } from '@/simulators/ai'

/**
 * Data-access contract the UI talks to (through TanStack Query). The mock implements it in memory;
 * a Spring Boot client will implement the same shape. Mutations take an optional trailing `actorId`
 * (the acting user) which is recorded in the audit log. Failures reject with an `Error` whose message
 * is Vietnamese.
 */
export interface EventScope {
  eventId?: string
}

export type EventCreateInput = Pick<Event, 'name' | 'venue' | 'startAt' | 'endAt' | 'capacity'> &
  Partial<Pick<Event, 'status' | 'coverUrl'>>

export interface PurchaseInput {
  eventId: string
  attendeeId: string
  items: { ticketTypeId: string; qty: number }[]
  discountCode?: string
}

export interface CheckInInput {
  code: string
  eventId: string
  method: CheckInMethod
  gate: string
  staffId: string
}

/** One row of a bulk attendee import; `phone` defaults to "" and `segment` to `standard`. */
export type AttendeeImportRow = Pick<Attendee, 'fullName' | 'email'> & Partial<Pick<Attendee, 'phone' | 'company' | 'segment'>>

export type FeedbackInput = Omit<Feedback, 'id' | 'createdAt'>
/** Without `id` the item is created; with `id` it replaces the existing one. */
export type BudgetItemInput = Omit<BudgetItem, 'id'> & { id?: string }
/** A shift to create: the staff member is posted to a zone for a time range. */
export type ShiftInput = Pick<Shift, 'staffId' | 'zoneId' | 'startAt' | 'endAt'>
export interface IncidentInput {
  eventId: string
  zoneId: string
  description: string
}
export type SessionInput = Omit<Session, 'id'> & { id?: string }

export interface Api {
  events: {
    list(params: { status?: EventStatus }): Promise<Event[]>
    get(id: string): Promise<Event>
    create(input: EventCreateInput, actorId?: string): Promise<Event>
  }
  milestones: {
    list(params: EventScope): Promise<Milestone[]>
    get(id: string): Promise<Milestone>
  }
  tasks: {
    list(params: EventScope & { assigneeStaffId?: string; status?: TaskStatus }): Promise<PlanTask[]>
    get(id: string): Promise<PlanTask>
    updateStatus(id: string, status: TaskStatus, actorId?: string): Promise<PlanTask>
  }
  program: {
    /** Sessions of an event. */
    list(params: EventScope & { roomId?: string }): Promise<Session[]>
    get(id: string): Promise<Session>
    rooms(params: EventScope): Promise<Room[]>
    speakers(): Promise<Speaker[]>
    upsertSession(input: SessionInput, actorId?: string): Promise<Session>
  }
  attendees: {
    list(params: EventScope & { segment?: Segment }): Promise<Attendee[]>
    get(id: string): Promise<Attendee>
    toggleSchedule(attendeeId: string, sessionId: string, actorId?: string): Promise<Attendee>
    /** Adds all rows or none (a bad row rejects with `Dòng N: …`); returns the created attendees. */
    importMany(eventId: string, rows: AttendeeImportRow[], actorId?: string): Promise<Attendee[]>
  }
  tickets: {
    list(params: EventScope & { attendeeId?: string; status?: TicketStatus }): Promise<Ticket[]>
    get(id: string): Promise<Ticket>
    ticketTypes(params: EventScope): Promise<TicketType[]>
    discountCodes(params: EventScope): Promise<DiscountCode[]>
  }
  orders: {
    list(params: EventScope & { attendeeId?: string }): Promise<Order[]>
    get(id: string): Promise<Order>
    purchase(input: PurchaseInput, actorId?: string): Promise<{ order: Order; tickets: Ticket[] }>
  }
  checkins: {
    list(params: EventScope & { staffId?: string }): Promise<CheckIn[]>
    get(id: string): Promise<CheckIn>
    /** A failed validation resolves with `ok: false`; it never rejects. */
    checkIn(input: CheckInInput, actorId?: string): Promise<CheckInResult & { checkIn?: CheckIn }>
  }
  staff: {
    list(params: EventScope): Promise<Staff[]>
    get(id: string): Promise<Staff>
    shifts(params: { staffId?: string; zoneId?: string }): Promise<Shift[]>
    /** Creates an unattended shift; rejects on unknown staff/zone or when the end is not after the start. Overlaps are allowed. */
    assignShift(input: ShiftInput, actorId?: string): Promise<Shift>
    /** Records an incident in the audit log (action `incident.report`) and returns that entry. */
    reportIncident(input: IncidentInput, actorId: string): Promise<AuditLog>
  }
  vendors: {
    list(params: { vendorId?: string }): Promise<Vendor[]>
    get(id: string): Promise<Vendor>
    contracts(params: EventScope & { vendorId?: string }): Promise<VendorContract[]>
    deliveries(params: EventScope & { vendorId?: string; contractId?: string }): Promise<VendorDelivery[]>
    updateDelivery(id: string, status: DeliveryStatus, actorId?: string): Promise<VendorDelivery>
  }
  sponsors: {
    list(params: { sponsorId?: string }): Promise<Sponsor[]>
    get(id: string): Promise<Sponsor>
    sponsorships(params: EventScope & { sponsorId?: string }): Promise<Sponsorship[]>
    benefits(params: { sponsorshipId?: string; sponsorId?: string }): Promise<SponsorBenefit[]>
    boothVisits(params: { sponsorId?: string }): Promise<BoothVisit[]>
    /** `id` is the sponsorship id. */
    updateStage(id: string, stage: SponsorStage, actorId?: string): Promise<Sponsorship>
    /** Marks a benefit delivered or not (recorded in the audit log). */
    toggleBenefit(benefitId: string, done: boolean, actorId?: string): Promise<SponsorBenefit>
  }
  budget: {
    list(params: EventScope): Promise<BudgetItem[]>
    get(id: string): Promise<BudgetItem>
    incomes(params: EventScope): Promise<Income[]>
    upsertItem(input: BudgetItemInput, actorId?: string): Promise<BudgetItem>
  }
  feedback: {
    list(params: EventScope & { attendeeId?: string }): Promise<Feedback[]>
    get(id: string): Promise<Feedback>
    submit(input: FeedbackInput, actorId?: string): Promise<Feedback>
  }
  iot: {
    /** Devices of an event. */
    list(params: EventScope & { zoneId?: string }): Promise<Device[]>
    get(id: string): Promise<Device>
    zones(params: EventScope): Promise<Zone[]>
    /** Stored readings of the zones of `eventId` (required: the server rejects an unscoped query). */
    readings(params: { eventId: string; zoneId?: string }): Promise<Reading[]>
    /**
     * Stores simulator readings: appends them, refreshes each reporting device (lastSeen; an offline device
     * comes back online) and keeps only the latest readings per device. Not audited.
     */
    ingestReadings(readings: Reading[]): Promise<void>
  }
  /** Rule-based, deterministic stand-ins for AI features (shown as "Mô phỏng" in the UI). */
  ai: {
    forecastAttendance(eventId: string): Promise<ForecastPoint[]>
    recommendSessions(attendeeId: string, limit?: number): Promise<SessionRecommendation[]>
    /** Uses the latest reading per zone in the db. */
    suggestStaffing(eventId: string): Promise<StaffingSuggestion[]>
    summarizeFeedback(eventId: string): Promise<FeedbackSummary>
    chat(eventId: string, question: string): Promise<string>
  }
  users: {
    list(params: { role?: User['role'] }): Promise<User[]>
    get(id: string): Promise<User>
  }
  audit: {
    /** Newest first. */
    list(params: { userId?: string; limit?: number }): Promise<AuditLog[]>
    get(id: string): Promise<AuditLog>
  }
}
