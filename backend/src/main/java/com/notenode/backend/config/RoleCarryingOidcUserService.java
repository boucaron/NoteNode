package com.notenode.backend.config;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/**
 * NEW 2026-10-25 - the login path must receive the Keycloak role names, not only the bearer path.
 *
 * WHY THIS CLASS EXISTS, measured rather than assumed. {@code SecurityConfig} lets a caller in two ways. The bearer
 * path runs {@link KeycloakGrantedAuthoritiesConverter}, which reads the {@code realm_access} and
 * {@code resource_access} claims of the access token and turns every role name into {@code ROLE_} plus the name in
 * capitals - that path already receives the roles. The other way is {@code oauth2Login}, the server-side session the
 * SPA uses today, and it read NO Keycloak role at all: {@code javap} over the jar this build resolves
 * ({@code spring-security-oauth2-core-7.1.1.jar}, class
 * {@code org.springframework.security.oauth2.core.oidc.user.OidcUserAuthority}) shows that the authority that path
 * grants is the constant string {@code OIDC_USER} and nothing else. A caller who signs in through the browser
 * therefore arrives with no Keycloak role, however many roles their account holds in Keycloak.
 *
 * WHAT THIS CLASS DOES: after the shipped {@link OidcUserService} has loaded the user, the role names written in the
 * ID token are read with the SAME rule the bearer path uses and added to the authorities the framework already put on
 * the user. Nothing is removed, and when the ID token carries no role names the user is handed back untouched - so
 * this class alone refuses nothing, it only makes the roles arrive.
 *
 * WHY THE CLAIM READING IS WRITTEN HERE INSTEAD OF BEING SHARED WITH THE CONVERTER: the converter is a working,
 * proven path and this phase's rule is that a fix does not travel with a refactor. The rule itself - role name,
 * capitals, {@code ROLE_} prefix - is written twice on purpose, and {@code RoleCarryingOidcUserServiceTest} pins both
 * copies to the same output so the duplication cannot drift.
 *
 * WHAT IS NOT PROVEN HERE, said so no claim can borrow it: that this Keycloak actually WRITES {@code realm_access}
 * into the token the login flow receives is a setting in your admin console, not something this file can measure. The
 * only two identities this work can read without your credentials are the service account of the
 * {@code notenode_backend} client, whose access token carries {@code default-roles-notenode}, and the account
 * {@code notenodeinvalid}, whose token carries no role at all. This client answers no {@code id_token} to a head-on
 * token request, so the claim set of a browser session is not something this writing has read.
 */
public class RoleCarryingOidcUserService extends OidcUserService {

    @Override
    public OidcUser loadUser(OidcUserRequest userRequest) throws OAuth2AuthenticationException {
        return carryingKeycloakRoles(super.loadUser(userRequest));
    }

    /**
     * The mapping seam, kept apart from the network half so it can be tested without a login and without a Keycloak.
     * The user is returned unchanged when the token carries no role names, which is the "adds nothing" case.
     */
    static OidcUser carryingKeycloakRoles(OidcUser user) {

        Set<GrantedAuthority> authorities = new LinkedHashSet<>(user.getAuthorities());
        authorities.addAll(authoritiesForToken(user.getIdToken()));

        if (authorities.size() == user.getAuthorities().size()) {
            return user;
        }

        OidcUserInfo userInfo = user.getUserInfo();
        if (userInfo == null) {
            return new DefaultOidcUser(authorities, user.getIdToken());
        }
        return new DefaultOidcUser(authorities, user.getIdToken(), userInfo);
    }

    /**
     * The same rule the bearer path uses: every role name named in {@code realm_access.roles}, and every role name
     * named under {@code resource_access} for any client, becomes {@code ROLE_} plus the name in capitals. A claim
     * that is absent, or is not the shape the token claims it is, adds nothing and throws nothing.
     */
    static Set<GrantedAuthority> authoritiesForToken(OidcIdToken idToken) {

        Set<String> roleNames = new LinkedHashSet<>();

        if (idToken == null) {
            return Set.of();
        }

        Map<String, Object> claims = idToken.getClaims();
        if (claims == null) {
            return Set.of();
        }

        Object realmAccess = claims.get("realm_access");
        if (realmAccess instanceof Map<?, ?> realmAccessMap) {
            addRoleNames(roleNames, realmAccessMap.get("roles"));
        }

        Object resourceAccess = claims.get("resource_access");
        if (resourceAccess instanceof Map<?, ?> resourceAccessMap) {
            for (Object clientAccess : resourceAccessMap.values()) {
                if (clientAccess instanceof Map<?, ?> clientAccessMap) {
                    addRoleNames(roleNames, clientAccessMap.get("roles"));
                }
            }
        }

        Set<GrantedAuthority> authorities = new LinkedHashSet<>();
        for (String roleName : roleNames) {
            authorities.add(new SimpleGrantedAuthority("ROLE_" + roleName.toUpperCase()));
        }
        return authorities;
    }

    private static void addRoleNames(Set<String> target, Object rolesClaimValue) {
        if (!(rolesClaimValue instanceof Collection<?> roles)) {
            return;
        }
        for (Object role : roles) {
            if (role instanceof String roleName && !roleName.isBlank()) {
                target.add(roleName);
            }
        }
    }
}
