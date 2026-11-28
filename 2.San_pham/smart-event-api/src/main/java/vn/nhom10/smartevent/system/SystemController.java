package vn.nhom10.smartevent.system;

import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;

/**
 * System maintenance endpoints (dev/demo only). Reset is limited to admin and organizer: the expression grants
 * {@code admin:manage} (admin) or {@code events:manage} (organizer), so the organizer can reset during a demo.
 */
@RestController
@Profile({"dev", "demo"})
@RequestMapping(Constants.API_PREFIX + "/system")
public class SystemController {

    private final DemoDataLoader loader;

    /**
     * Creates the controller.
     *
     * @param loader demo data loader
     */
    public SystemController(DemoDataLoader loader) {
        this.loader = loader;
    }

    /** Resets all data to the demo seed anchored to today. */
    @PostMapping("/reset")
    @PreAuthorize("@perm.can(authentication, 'admin', 'manage') or @perm.can(authentication, 'events', 'manage')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset() {
        loader.reloadForToday();
    }
}
