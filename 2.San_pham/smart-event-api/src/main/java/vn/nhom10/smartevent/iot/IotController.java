package vn.nhom10.smartevent.iot;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.iot.dto.DeviceResponse;
import vn.nhom10.smartevent.iot.dto.ReadingRequest;
import vn.nhom10.smartevent.iot.dto.ReadingResponse;
import vn.nhom10.smartevent.iot.dto.ZoneResponse;

/**
 * {@code /devices}, {@code /zones}, {@code /readings}: every role that may view IoT (admin, organizer, staff), which
 * is also the set of roles whose FE runs the simulator that posts readings.
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
@PreAuthorize(Policies.IOT_VIEW)
public class IotController {

    private final IotService iotService;

    /**
     * Creates the controller.
     *
     * @param iotService devices, zones and readings
     */
    public IotController(IotService iotService) {
        this.iotService = iotService;
    }

    /**
     * {@code GET /devices?eventId=&zoneId=}.
     *
     * @param eventId optional event filter
     * @param zoneId optional zone filter
     * @return devices ordered by id
     */
    @GetMapping("/devices")
    public List<DeviceResponse> devices(
            @RequestParam(required = false) String eventId, @RequestParam(required = false) String zoneId) {
        return iotService.devices(eventId, zoneId);
    }

    /**
     * {@code GET /devices/{id}}.
     *
     * @param id device id
     * @return the device; 404 when unknown
     */
    @GetMapping("/devices/{id}")
    public DeviceResponse device(@PathVariable String id) {
        return iotService.device(id);
    }

    /**
     * {@code GET /zones?eventId=}.
     *
     * @param eventId optional event filter
     * @return zones ordered by name
     */
    @GetMapping("/zones")
    public List<ZoneResponse> zones(@RequestParam(required = false) String eventId) {
        return iotService.zones(eventId);
    }

    /**
     * {@code GET /readings?eventId=&zoneId=}.
     *
     * @param eventId event whose zones are included (required: an unbounded read would return every event)
     * @param zoneId optional zone filter
     * @return readings oldest first
     */
    @GetMapping("/readings")
    public List<ReadingResponse> readings(@RequestParam String eventId, @RequestParam(required = false) String zoneId) {
        return iotService.readings(eventId, zoneId);
    }

    /**
     * {@code POST /readings}: stores simulator readings, 204.
     *
     * @param request readings (the zone of each is derived from its device)
     */
    @PostMapping("/readings")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void ingest(
            @RequestBody
                    List<@Valid @NotNull(message = Constants.Validation.READING_REQUIRED) ReadingRequest> request) {
        iotService.ingestReadings(request);
    }
}
