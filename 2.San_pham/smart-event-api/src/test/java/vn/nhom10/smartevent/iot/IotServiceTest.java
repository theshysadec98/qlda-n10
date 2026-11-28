package vn.nhom10.smartevent.iot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.iot.dto.ReadingRequest;

@ExtendWith(MockitoExtension.class)
class IotServiceTest {

    private static final Instant NOW = Instant.parse("2027-03-05T04:00:10Z");
    private static final Instant T1 = Instant.parse("2027-03-05T04:00:00Z");
    private static final Instant T2 = Instant.parse("2027-03-05T04:00:03Z");

    @Mock
    private DeviceRepository devices;

    @Mock
    private ZoneRepository zones;

    @Mock
    private ReadingRepository readings;

    @Mock
    private ReadingBatchWriter writer;

    private IotService service;

    @BeforeEach
    void setUp() {
        service = new IotService(devices, zones, readings, writer, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private void assertNothingWritten() {
        verify(writer, never()).insertIgnoringDuplicates(any());
        verify(writer, never()).refreshDevices(any());
        verify(writer, never()).trimToLatest(any(), anyInt());
    }

    @Test
    void ingestReadings_unknownDevice_rejectsTheWholeBatchBeforeWriting() {
        // Given / Arrange
        final DeviceRepository.DeviceRow known = mock(DeviceRepository.DeviceRow.class);
        when(known.getId()).thenReturn("dev-1");
        when(known.getZoneId()).thenReturn("z-1");
        when(devices.findRowsByIds(any(Collection.class))).thenReturn(List.of(known));
        final List<ReadingRequest> batch =
                List.of(new ReadingRequest("dev-1", T1, 5, null), new ReadingRequest("dev-x", T1, 5, null));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.ingestReadings(batch));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Thiết bị không tồn tại", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void ingestReadings_tooManyReadings_isRejected() {
        // Given / Arrange
        final List<ReadingRequest> batch = IntStream.range(0, 501)
                .mapToObj(i -> new ReadingRequest("dev-1", T1.plusSeconds(i), 1, null))
                .toList();

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.ingestReadings(batch));

        // Then / Assert
        assertEquals("Mỗi lần gửi tối đa 500 bản ghi", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void ingestReadings_emptyBatch_doesNothing() {
        // Given / Arrange
        final List<ReadingRequest> batch = List.of();

        // When / Act
        service.ingestReadings(batch);

        // Then / Assert
        assertNothingWritten();
    }

    @Test
    void ingestReadings_valid_derivesZoneFromDeviceAndRefreshesWithTheLatestTime() {
        // Given / Arrange
        final DeviceRepository.DeviceRow device = mock(DeviceRepository.DeviceRow.class);
        when(device.getId()).thenReturn("dev-1");
        when(device.getZoneId()).thenReturn("z-1");
        when(devices.findRowsByIds(any(Collection.class))).thenReturn(List.of(device));
        final List<ReadingRequest> batch =
                List.of(new ReadingRequest("dev-1", T2, 7, null), new ReadingRequest("dev-1", T1, 6, null));

        // When / Act
        service.ingestReadings(batch);

        // Then / Assert
        final ArgumentCaptor<List<ReadingBatchWriter.Row>> rows = ArgumentCaptor.forClass(List.class);
        verify(writer).insertIgnoringDuplicates(rows.capture());
        assertEquals("z-1", rows.getValue().get(0).zoneId());
        verify(writer).refreshDevices(Map.of("dev-1", T2));
        verify(writer, times(1)).trimToLatest(any(Collection.class), eq(60));
    }

    @Test
    void ingestReadings_manyDevices_trimsAllOfThemWithASingleCall() {
        // Given / Arrange
        final DeviceRepository.DeviceRow d1 = mock(DeviceRepository.DeviceRow.class);
        final DeviceRepository.DeviceRow d2 = mock(DeviceRepository.DeviceRow.class);
        when(d1.getId()).thenReturn("dev-2");
        when(d1.getZoneId()).thenReturn("z-1");
        when(d2.getId()).thenReturn("dev-1");
        when(d2.getZoneId()).thenReturn("z-1");
        when(devices.findRowsByIds(any(Collection.class))).thenReturn(List.of(d1, d2));
        final List<ReadingRequest> batch =
                List.of(new ReadingRequest("dev-2", T1, 1, null), new ReadingRequest("dev-1", T2, 2, null));

        // When / Act
        service.ingestReadings(batch);

        // Then / Assert
        verify(writer, times(1)).trimToLatest(Set.of("dev-1", "dev-2"), 60);
        verify(writer).refreshDevices(Map.of("dev-1", T2, "dev-2", T1));
    }

    @Test
    void ingestReadings_readingMoreThanFiveMinutesAhead_isRejectedBeforeWriting() {
        // Given / Arrange
        final DeviceRepository.DeviceRow device = mock(DeviceRepository.DeviceRow.class);
        when(device.getId()).thenReturn("dev-1");
        when(device.getZoneId()).thenReturn("z-1");
        when(devices.findRowsByIds(any(Collection.class))).thenReturn(List.of(device));
        final List<ReadingRequest> batch = List.of(new ReadingRequest("dev-1", NOW.plusSeconds(301), 1, null));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.ingestReadings(batch));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Thời điểm đo không được ở tương lai", ex.getDetail());
        assertNothingWritten();
    }
}
