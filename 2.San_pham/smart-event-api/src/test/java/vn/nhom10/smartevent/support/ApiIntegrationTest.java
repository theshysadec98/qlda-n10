package vn.nhom10.smartevent.support;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Import;
import vn.nhom10.smartevent.common.time.DateRanges;
import vn.nhom10.smartevent.system.DemoDataLoader;

/**
 * Base of the REST contract tests ({@code *ApiIT}): a real server on a random port, the fixed business clock,
 * and the demo seed loaded once per test class (wiped after it). Tests in one class share that data, so each
 * test must only assert on rows no other test of the class changes in a conflicting way.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(FixedClockConfig.class)
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
public abstract class ApiIntegrationTest extends PostgresIntegrationTest {

    @Autowired
    private DemoDataLoader loader;

    @Autowired
    private TestRestTemplate rest;

    /** HTTP client logged in as demo users. */
    protected ApiTestClient api;

    @BeforeAll
    void seedOnce() {
        loader.load(DateRanges.localDate(FixedClockConfig.NOW), FixedClockConfig.NOW);
        api = new ApiTestClient(rest);
    }

    @AfterAll
    void clearSeed() {
        loader.clear();
    }
}
