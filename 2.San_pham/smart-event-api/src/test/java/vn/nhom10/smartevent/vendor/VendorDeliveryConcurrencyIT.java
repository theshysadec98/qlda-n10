package vn.nhom10.smartevent.vendor;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;

/**
 * Two requests advance the same delivery at the same time. The {@code PESSIMISTIC_WRITE} lock on the delivery row
 * serializes them: the first moves {@code scheduled -> in_transit}, the second then sees {@code in_transit} and is
 * rejected with 409; exactly one audit entry is written.
 */
class VendorDeliveryConcurrencyIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String DELIVERY = "dl-e1-10-1";
    private static final long WAIT_SECONDS = 30;

    @Autowired
    private JdbcTemplate jdbc;

    private ExecutorService executor;

    @BeforeEach
    void setUp() {
        executor = Executors.newFixedThreadPool(2);
    }

    @AfterEach
    void tearDown() throws InterruptedException {
        executor.shutdown();
        assertTrue(executor.awaitTermination(WAIT_SECONDS, TimeUnit.SECONDS));
    }

    @Test
    void updateStatus_twoSimultaneousAdvances_exactlyOneSucceedsAndOneIs409() throws Exception {
        // Given / Arrange
        api.token(ORGANIZER);
        final CountDownLatch start = new CountDownLatch(1);
        final List<Future<ResponseEntity<JsonNode>>> calls =
                List.of(executor.submit(() -> advanceAfter(start)), executor.submit(() -> advanceAfter(start)));

        // When / Act
        start.countDown();

        // Then / Assert
        final List<HttpStatus> statuses = List.of(
                HttpStatus.valueOf(calls.get(0)
                        .get(WAIT_SECONDS, TimeUnit.SECONDS)
                        .getStatusCode()
                        .value()),
                HttpStatus.valueOf(calls.get(1)
                        .get(WAIT_SECONDS, TimeUnit.SECONDS)
                        .getStatusCode()
                        .value()));
        assertEquals(1, statuses.stream().filter(s -> s == HttpStatus.OK).count(), statuses.toString());
        assertEquals(1, statuses.stream().filter(s -> s == HttpStatus.CONFLICT).count(), statuses.toString());
        assertEquals(
                "in_transit",
                jdbc.queryForObject("select status from vendor_delivery where id = ?", String.class, DELIVERY));
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from audit_log where action = 'Cập nhật trạng thái giao hàng' and target = ?",
                        Integer.class,
                        DELIVERY));
    }

    private ResponseEntity<JsonNode> advanceAfter(CountDownLatch start) throws InterruptedException {
        start.await();
        return api.send(
                ORGANIZER,
                HttpMethod.PATCH,
                "/vendor-deliveries/" + DELIVERY + "/status",
                Map.of("status", "in_transit"));
    }
}
