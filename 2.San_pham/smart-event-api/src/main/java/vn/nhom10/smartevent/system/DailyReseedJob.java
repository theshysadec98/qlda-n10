package vn.nhom10.smartevent.system;

import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import vn.nhom10.smartevent.common.Constants;

/** Reloads the demo seed shortly after local midnight so its dates track "today". */
@Component
@Profile({"dev", "demo"})
public class DailyReseedJob {

    private final DemoDataLoader loader;

    /**
     * Creates the job.
     *
     * @param loader loader that re-anchors the seed
     */
    public DailyReseedJob(DemoDataLoader loader) {
        this.loader = loader;
    }

    /** Runs at 00:05 in the business time zone every day. */
    @Scheduled(cron = "0 5 0 * * *", zone = Constants.ZONE_ID)
    public void reseed() {
        loader.reloadForToday();
    }
}
