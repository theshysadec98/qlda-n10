package vn.nhom10.smartevent.system;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Turns on {@code @Scheduled} support, only where the demo seed is kept fresh (dev / demo). */
@Configuration(proxyBeanMethods = false)
@Profile({"dev", "demo"})
@EnableScheduling
public class DemoSeedScheduling {}
