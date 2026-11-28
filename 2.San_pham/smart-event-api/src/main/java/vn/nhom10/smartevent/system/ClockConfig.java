package vn.nhom10.smartevent.system;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import vn.nhom10.smartevent.common.time.DateRanges;

/** Provides the business-time {@link Clock} so time-dependent beans stay testable. */
@Configuration(proxyBeanMethods = false)
public class ClockConfig {

    /**
     * Returns the system clock in the business time zone.
     *
     * @return clock for {@code Asia/Ho_Chi_Minh}
     */
    @Bean
    public Clock businessClock() {
        return Clock.system(DateRanges.ZONE);
    }
}
