package vn.nhom10.smartevent.system;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.Test;

class DemoSeedHooksTest {

    @Test
    void startup_delegatesToReloadIfStale() {
        // Given / Arrange
        DemoDataLoader loader = mock(DemoDataLoader.class);
        DemoSeedStartup startup = new DemoSeedStartup(loader);

        // When / Act
        startup.onReady();

        // Then / Assert
        verify(loader).reloadIfStale();
    }

    @Test
    void dailyJob_reloadsTheSeedForToday() {
        // Given / Arrange
        DemoDataLoader loader = mock(DemoDataLoader.class);
        DailyReseedJob job = new DailyReseedJob(loader);

        // When / Act
        job.reseed();

        // Then / Assert
        verify(loader).reloadForToday();
    }
}
