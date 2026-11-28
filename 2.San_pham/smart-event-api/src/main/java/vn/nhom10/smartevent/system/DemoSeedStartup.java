package vn.nhom10.smartevent.system;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Profile;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Loads the demo seed on startup when the data is missing or anchored to another day. */
@Component
@Profile({"dev", "demo"})
public class DemoSeedStartup {

    private final DemoDataLoader loader;

    /**
     * Creates the startup hook.
     *
     * @param loader loader that re-anchors the seed
     */
    public DemoSeedStartup(DemoDataLoader loader) {
        this.loader = loader;
    }

    /** Reloads the seed if {@code seeded_on} differs from today. */
    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        loader.reloadIfStale();
    }
}
