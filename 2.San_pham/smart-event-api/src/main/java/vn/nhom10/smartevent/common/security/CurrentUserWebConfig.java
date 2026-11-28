package vn.nhom10.smartevent.common.security;

import java.util.List;
import org.springdoc.core.utils.SpringDocUtils;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Registers {@link CurrentUserResolver} and hides {@link CurrentUser} parameters from the OpenAPI docs. */
@Configuration(proxyBeanMethods = false)
public class CurrentUserWebConfig implements WebMvcConfigurer {

    static {
        SpringDocUtils.getConfig().addRequestWrapperToIgnore(CurrentUser.class);
    }

    private final CurrentUserResolver resolver;

    /**
     * Creates the configuration.
     *
     * @param resolver current-user argument resolver
     */
    public CurrentUserWebConfig(CurrentUserResolver resolver) {
        this.resolver = resolver;
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(resolver);
    }
}
