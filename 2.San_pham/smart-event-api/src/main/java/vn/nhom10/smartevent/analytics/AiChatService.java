package vn.nhom10.smartevent.analytics;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.analytics.rule.ChatAnswers;
import vn.nhom10.smartevent.analytics.rule.ChatIntent;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.budget.BudgetItemRepository;
import vn.nhom10.smartevent.budget.IncomeFields;
import vn.nhom10.smartevent.budget.IncomeRepository;
import vn.nhom10.smartevent.budget.IncomeSource;
import vn.nhom10.smartevent.budget.rule.BudgetSummary;
import vn.nhom10.smartevent.checkin.CheckInRepository;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.event.Event;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.program.Room;
import vn.nhom10.smartevent.program.RoomRepository;
import vn.nhom10.smartevent.program.SessionRepository;
import vn.nhom10.smartevent.ticketing.TicketRepository;
import vn.nhom10.smartevent.ticketing.TicketStatus;

/**
 * Simulated AI assistant (FE {@code chat}): detects the intent of the question, then reads only the data that intent
 * needs and words the answer like the FE.
 */
@Service
@Transactional(readOnly = true)
public class AiChatService {

    private final EventRepository events;
    private final AttendeeRepository attendees;
    private final CheckInRepository checkIns;
    private final TicketRepository tickets;
    private final IncomeRepository incomes;
    private final BudgetItemRepository budgetItems;
    private final SessionRepository sessions;
    private final RoomRepository rooms;
    private final Clock clock;

    /**
     * Creates the service.
     *
     * @param events events
     * @param attendees attendees (people count)
     * @param checkIns check-ins
     * @param tickets tickets (issued count)
     * @param incomes incomes (revenue, budget)
     * @param budgetItems budget lines
     * @param sessions program sessions (next session)
     * @param rooms rooms (next session's room)
     * @param clock business clock ("now" of the next session)
     */
    public AiChatService(
            EventRepository events,
            AttendeeRepository attendees,
            CheckInRepository checkIns,
            TicketRepository tickets,
            IncomeRepository incomes,
            BudgetItemRepository budgetItems,
            SessionRepository sessions,
            RoomRepository rooms,
            Clock clock) {
        this.events = events;
        this.attendees = attendees;
        this.checkIns = checkIns;
        this.tickets = tickets;
        this.incomes = incomes;
        this.budgetItems = budgetItems;
        this.sessions = sessions;
        this.rooms = rooms;
        this.clock = clock;
    }

    /**
     * Answers a question about an event.
     *
     * @param eventId event id
     * @param question question as typed
     * @return Vietnamese answer; sample questions when the intent is unknown
     * @throws ApiException 404 when the event does not exist
     */
    public String answer(String eventId, String question) {
        final Event event = events.findById(eventId).orElseThrow(() -> ApiException.notFound(Constants.Labels.EVENT));
        return switch (ChatIntent.detect(question)) {
            case CHECK_IN ->
                ChatAnswers.checkIn(
                        checkIns.countByEventId(eventId),
                        tickets.countByEventIdAndStatusNot(eventId, TicketStatus.CANCELLED));
            case PEOPLE -> ChatAnswers.people(event.getName(), attendees.countByEventId(eventId));
            case REVENUE -> revenue(event);
            case BUDGET -> budget(eventId);
            case NEXT_SESSION -> nextSession(eventId);
            case UNKNOWN -> ChatAnswers.unknown();
        };
    }

    private String revenue(Event event) {
        final Map<IncomeSource, Long> bySource = incomes.findRows(event.getId(), null).stream()
                .collect(Collectors.groupingBy(
                        IncomeFields::getSource, Collectors.summingLong(IncomeFields::getAmount)));
        return ChatAnswers.revenue(
                event.getName(),
                bySource.getOrDefault(IncomeSource.TICKET, 0L),
                bySource.getOrDefault(IncomeSource.SPONSOR, 0L),
                bySource.getOrDefault(IncomeSource.OTHER, 0L));
    }

    private String budget(String eventId) {
        final List<BudgetSummary.Item> items = budgetItems.findRows(eventId).stream()
                .map(b -> new BudgetSummary.Item(b.getId(), b.getPlanned(), b.getActual()))
                .toList();
        final List<Long> amounts = incomes.findRows(eventId, null).stream()
                .map(IncomeFields::getAmount)
                .toList();
        final BudgetSummary summary = BudgetSummary.of(items, amounts);
        return ChatAnswers.budget(summary.usedPct(), summary.actual(), summary.planned());
    }

    private String nextSession(String eventId) {
        return sessions.findFirstByEventIdAndStartAtAfterOrderByStartAtAscIdAsc(eventId, clock.instant())
                .map(next -> ChatAnswers.nextSession(
                        next.getTitle(),
                        next.getStartAt(),
                        rooms.findById(next.getRoomId()).map(Room::getName).orElse(null)))
                .orElseGet(ChatAnswers::noNextSession);
    }
}
