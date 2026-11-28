package vn.nhom10.smartevent.ticketing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.common.id.IdGenerator;

@ExtendWith(MockitoExtension.class)
class TicketIssuerTest {

    @Mock
    private TicketRepository tickets;

    @Mock
    private IdGenerator ids;

    private TicketIssuer issuer;

    @BeforeEach
    void setUp() {
        issuer = new TicketIssuer(tickets, ids);
        when(ids.next("tk")).thenReturn("tk-a", "tk-b", "tk-c");
        when(tickets.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void issue_eventWithVtsCodes_continuesTheSequenceAcrossLinesUnderTheLock() {
        // Given / Arrange
        when(tickets.findCodePrefix("e1")).thenReturn(Optional.of("VTS"));
        when(tickets.findMaxCodeSequence("VTS")).thenReturn(299);
        final List<TicketIssuer.Line> lines =
                List.of(new TicketIssuer.Line("tt-std", 2), new TicketIssuer.Line("tt-vip", 1));

        // When / Act
        final List<Ticket> issued = issuer.issue("e1", "att-demo", "ord-1", lines);

        // Then / Assert
        assertEquals(
                List.of("VTS-0300", "VTS-0301", "VTS-0302"),
                issued.stream().map(Ticket::getCode).toList());
        assertEquals(
                List.of("tt-std", "tt-std", "tt-vip"),
                issued.stream().map(Ticket::getTicketTypeId).toList());
        issued.forEach(t -> {
            assertEquals(TicketStatus.VALID, t.getStatus());
            assertEquals("ord-1", t.getOrderId());
            assertEquals("att-demo", t.getAttendeeId());
        });
        verify(tickets).lockCodeSequence("ticket-code:VTS");
    }

    @Test
    void issue_eventWithoutTickets_usesDefaultPrefixFromOne() {
        // Given / Arrange
        when(tickets.findCodePrefix("e-new")).thenReturn(Optional.empty());
        when(tickets.findMaxCodeSequence("VTS")).thenReturn(0);
        final List<TicketIssuer.Line> lines = List.of(new TicketIssuer.Line("tt-1", 1));

        // When / Act
        final List<Ticket> issued = issuer.issue("e-new", "att-1", "ord-1", lines);

        // Then / Assert
        assertEquals("VTS-0001", issued.get(0).getCode());
    }
}
