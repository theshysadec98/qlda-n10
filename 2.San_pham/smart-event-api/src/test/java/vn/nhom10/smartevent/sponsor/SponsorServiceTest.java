package vn.nhom10.smartevent.sponsor;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.sponsor.dto.SponsorBenefitResponse;
import vn.nhom10.smartevent.sponsor.dto.SponsorshipResponse;

@ExtendWith(MockitoExtension.class)
class SponsorServiceTest {

    private static final String ACTOR = "u-organizer";

    @Mock
    private SponsorRepository sponsors;

    @Mock
    private SponsorshipRepository sponsorships;

    @Mock
    private SponsorBenefitRepository benefits;

    @Mock
    private BoothVisitRepository boothVisits;

    @Mock
    private AuditService audit;

    private SponsorService service;

    @BeforeEach
    void setUp() {
        service = new SponsorService(sponsors, sponsorships, benefits, boothVisits, audit);
    }

    @Test
    void updateStage_unknownSponsorship_throwsNotFoundAndAuditsNothing() {
        // Given / Arrange
        when(sponsorships.findById("nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex =
                assertThrows(ApiException.class, () -> service.updateStage("nope", SponsorStage.PAID, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy gói tài trợ", ex.getDetail());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void updateStage_existingSponsorship_changesStageAndAuditsId() {
        // Given / Arrange
        final Sponsorship sponsorship =
                new Sponsorship("ssp-1", "e1", "spn-01", SponsorTier.GOLD, 1L, SponsorStage.LEAD);
        when(sponsorships.findById("ssp-1")).thenReturn(Optional.of(sponsorship));

        // When / Act
        final SponsorshipResponse updated = service.updateStage("ssp-1", SponsorStage.SIGNED, ACTOR);

        // Then / Assert
        assertEquals(SponsorStage.SIGNED, updated.stage());
        assertEquals(SponsorStage.SIGNED, sponsorship.getStage());
        verify(audit).record(ACTOR, AuditActions.SPONSOR_STAGE, "ssp-1");
    }

    @Test
    void updateBenefit_unknownBenefit_throwsNotFoundAndAuditsNothing() {
        // Given / Arrange
        when(benefits.findById("nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.updateBenefit("nope", true, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy quyền lợi", ex.getDetail());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void updateBenefit_existingBenefit_setsDoneAndAuditsId() {
        // Given / Arrange
        final SponsorBenefit benefit = new SponsorBenefit("sb-1", "ssp-1", "Logo", true);
        when(benefits.findById("sb-1")).thenReturn(Optional.of(benefit));

        // When / Act
        final SponsorBenefitResponse updated = service.updateBenefit("sb-1", false, ACTOR);

        // Then / Assert
        assertFalse(updated.done());
        assertFalse(benefit.isDone());
        verify(audit).record(ACTOR, AuditActions.SPONSOR_BENEFIT, "sb-1");
    }

    @Test
    void get_sponsorAskingForAnotherSponsor_throwsNotFoundWithoutLoadingIt() {
        // Given / Arrange
        final String foreign = "spn-02";

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.get(foreign, "spn-01"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy nhà tài trợ", ex.getDetail());
        verify(sponsors, never()).findById(anyString());
    }
}
