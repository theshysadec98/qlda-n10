package vn.nhom10.smartevent.common.security;

import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import vn.nhom10.smartevent.common.Constants;

/**
 * Stateless JWT bearer security. Public: {@code POST /api/v1/auth/demo-login}, {@code GET /api/v1/auth/demo-users}
 * (login cards), {@code GET /actuator/health}
 * and, in the {@code dev} profile only, Swagger UI / OpenAPI docs. Everything else needs a valid token;
 * per-module rules are enforced with {@code @PreAuthorize("@perm.can(...)")}.
 *
 * <p>CSRF is disabled because the API uses bearer tokens only (no cookies, no session).
 */
@Configuration(proxyBeanMethods = false)
@EnableMethodSecurity
public class SecurityConfig {

    private static final String DEMO_LOGIN = Constants.API_PREFIX + "/auth/demo-login";
    private static final String DEMO_USERS = Constants.API_PREFIX + "/auth/demo-users";
    private static final String HEALTH = "/actuator/health";
    private static final String[] DEV_DOCS = {"/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**"};
    private static final String DEV_PROFILE = "dev";
    private static final List<String> CORS_METHODS = List.of(
            HttpMethod.GET.name(),
            HttpMethod.POST.name(),
            HttpMethod.PUT.name(),
            HttpMethod.PATCH.name(),
            HttpMethod.DELETE.name(),
            HttpMethod.OPTIONS.name());
    private static final List<String> CORS_HEADERS = List.of(HttpHeaders.AUTHORIZATION, HttpHeaders.CONTENT_TYPE);
    private static final long CORS_MAX_AGE_SECONDS = 3600;

    /**
     * Builds the filter chain.
     *
     * @param http security builder
     * @param problems 401/403 ProblemDetail writer
     * @param environment active profiles (Swagger is public only in {@code dev})
     * @return filter chain
     * @throws Exception if the configuration is invalid
     */
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http, SecurityProblemHandler problems, Environment environment) throws Exception {
        final boolean dev = environment.acceptsProfiles(Profiles.of(DEV_PROFILE));
        http.csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> {
                    auth.requestMatchers(HttpMethod.POST, DEMO_LOGIN).permitAll();
                    auth.requestMatchers(HttpMethod.GET, DEMO_USERS).permitAll();
                    auth.requestMatchers(HttpMethod.GET, HEALTH).permitAll();
                    if (dev) {
                        auth.requestMatchers(HttpMethod.GET, DEV_DOCS).permitAll();
                    }
                    auth.anyRequest().authenticated();
                })
                .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults())
                        .authenticationEntryPoint(problems)
                        .accessDeniedHandler(problems))
                .exceptionHandling(ex -> ex.authenticationEntryPoint(problems).accessDeniedHandler(problems));
        return http.build();
    }

    /**
     * CORS for the configured SPA origins; bearer header only, no credentials (cookies).
     *
     * @param props allowed origins
     * @return CORS source applied to every path
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(CorsProperties props) {
        final CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(props.allowedOrigins());
        cors.setAllowedMethods(CORS_METHODS);
        cors.setAllowedHeaders(CORS_HEADERS);
        cors.setAllowCredentials(false);
        cors.setMaxAge(CORS_MAX_AGE_SECONDS);
        final UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }
}
