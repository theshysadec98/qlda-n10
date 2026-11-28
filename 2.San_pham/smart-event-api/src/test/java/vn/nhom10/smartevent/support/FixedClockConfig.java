package vn.nhom10.smartevent.support;

import java.time.Clock;
import java.time.Instant;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import vn.nhom10.smartevent.common.time.DateRanges;

/** Replaces the business clock with a fixed one: 2027-03-05 11:00 local (Asia/Ho_Chi_Minh). */
@TestConfiguration(proxyBeanMethods = false)
public class FixedClockConfig {

    /** The instant the fixed clock always returns. */
    public static final Instant NOW = Instant.parse("2027-03-05T04:00:00Z");

    /**
     * Returns the fixed clock.
     *
     * @return clock stuck at {@link #NOW}
     */
    @Bean
    @Primary
    public Clock fixedClock() {
        return Clock.fixed(NOW, DateRanges.ZONE);
    }
}
