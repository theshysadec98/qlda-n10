package vn.nhom10.smartevent.common.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * Bean {@code perm} used in method-security expressions, e.g.
 * {@code @PreAuthorize("@perm.can(authentication, 'budget', 'manage')")}.
 */
@Component("perm")
public class PermissionChecker {

    /**
     * Checks the caller's role against {@link Permissions}.
     *
     * @param authentication current authentication
     * @param module module code as written in the expression
     * @param action {@code "view"} or {@code "manage"}
     * @return true when the role is granted the action; false for non-JWT callers or unknown roles
     * @throws IllegalArgumentException if {@code module} or {@code action} is not a known code (expression typo)
     */
    public boolean can(Authentication authentication, String module, String action) {
        final ModuleKey moduleKey = ModuleKey.fromCode(module);
        final Action requested = Action.fromCode(action);
        if (!(authentication instanceof JwtAuthenticationToken token)) {
            return false;
        }
        return Role.tryFromCode(token.getToken().getClaimAsString(TokenClaims.ROLE))
                .map(role -> Permissions.can(role, moduleKey, requested))
                .orElse(false);
    }

    /**
     * Whether the caller has exactly {@code role} (for endpoints a role reaches through ownership rather than a
     * module grant, e.g. an attendee buying its own ticket).
     *
     * @param authentication current authentication
     * @param role role code as written in the expression, e.g. {@code "attendee"}
     * @return true when the token role equals {@code role}; false for non-JWT callers or unknown token roles
     * @throws IllegalArgumentException if {@code role} is not a known code (expression typo)
     */
    public boolean hasRole(Authentication authentication, String role) {
        final Role wanted = Role.fromCode(role);
        if (!(authentication instanceof JwtAuthenticationToken token)) {
            return false;
        }
        return Role.tryFromCode(token.getToken().getClaimAsString(TokenClaims.ROLE))
                .map(actual -> actual == wanted)
                .orElse(false);
    }
}
