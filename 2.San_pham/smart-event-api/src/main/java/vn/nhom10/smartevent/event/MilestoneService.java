package vn.nhom10.smartevent.event;

import java.util.List;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.event.dto.MilestoneMapper;
import vn.nhom10.smartevent.event.dto.MilestoneResponse;

/** Planning milestones, read-only (FE {@code api.milestones}). */
@Service
@Transactional(readOnly = true)
public class MilestoneService {

    private final MilestoneRepository milestones;

    /**
     * Creates the service.
     *
     * @param milestones milestone repository
     */
    public MilestoneService(MilestoneRepository milestones) {
        this.milestones = milestones;
    }

    /**
     * Lists milestones.
     *
     * @param eventId event filter, {@code null} for all
     * @return milestones ordered by due date, then id
     */
    public List<MilestoneResponse> list(@Nullable String eventId) {
        return milestones.findRows(eventId).stream()
                .map(MilestoneMapper::toResponse)
                .toList();
    }

    /**
     * Returns one milestone.
     *
     * @param id milestone id
     * @return the milestone
     * @throws ApiException 404 {@code "Không tìm thấy mốc tiến độ"}
     */
    public MilestoneResponse get(String id) {
        return milestones
                .findById(id)
                .map(MilestoneMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.MILESTONE));
    }
}
