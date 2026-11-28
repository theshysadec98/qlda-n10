package vn.nhom10.smartevent.common.security;

import org.springframework.core.MethodParameter;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

/**
 * Injects the {@link CurrentUser} of the validated JWT into any controller parameter of that type; this is
 * the single way controllers learn who is calling.
 */
@Component
public class CurrentUserResolver implements HandlerMethodArgumentResolver {

    private static final String NO_JWT = "No JWT authentication in the security context";

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return CurrentUser.class.equals(parameter.getParameterType());
    }

    /**
     * Resolves the caller.
     *
     * @throws AuthenticationCredentialsNotFoundException if the request is not JWT-authenticated (rendered 401)
     */
    @Override
    public CurrentUser resolveArgument(
            MethodParameter parameter,
            ModelAndViewContainer mavContainer,
            NativeWebRequest webRequest,
            WebDataBinderFactory binderFactory) {
        final Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken token)) {
            throw new AuthenticationCredentialsNotFoundException(NO_JWT);
        }
        return CurrentUser.fromJwt(token.getToken());
    }
}
