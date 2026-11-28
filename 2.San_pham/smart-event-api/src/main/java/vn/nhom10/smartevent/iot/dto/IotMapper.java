package vn.nhom10.smartevent.iot.dto;

import vn.nhom10.smartevent.iot.DeviceFields;
import vn.nhom10.smartevent.iot.ReadingRepository.ReadingRow;
import vn.nhom10.smartevent.iot.ZoneFields;

/** Maps IoT entities / projection rows to their FE-shaped responses. */
public final class IotMapper {

    private IotMapper() {}

    /**
     * Maps a device.
     *
     * @param device entity or projection row
     * @return response
     */
    public static DeviceResponse toResponse(DeviceFields device) {
        return new DeviceResponse(
                device.getId(),
                device.getEventId(),
                device.getZoneId(),
                device.getKind(),
                device.getStatus(),
                device.getLastSeen());
    }

    /**
     * Maps a zone.
     *
     * @param zone entity or projection row
     * @return response
     */
    public static ZoneResponse toResponse(ZoneFields zone) {
        return new ZoneResponse(
                zone.getId(),
                zone.getEventId(),
                zone.getName(),
                zone.getCapacity(),
                zone.getX(),
                zone.getY(),
                zone.getW(),
                zone.getH());
    }

    /**
     * Maps a reading row.
     *
     * @param reading projection row
     * @return response
     */
    public static ReadingResponse toResponse(ReadingRow reading) {
        return new ReadingResponse(
                reading.getDeviceId(),
                reading.getZoneId(),
                reading.getAt(),
                reading.getPeople(),
                reading.getTemperature());
    }
}
