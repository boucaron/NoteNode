package com.notenode.backend.config;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

import com.fasterxml.jackson.databind.ObjectMapper;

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
 * WHAT THIS CLASS DOES: after the shipped {@link OidcUserService} has loaded the user, the role names are read from
 * both tokens the login exchange hands this server - the ID token claims, and the payload of the access token Keycloak
 * itself returned during the login - with the SAME rule the bearer path uses, and added to the authorities the framework
 * already put on the user. Nothing is removed, and when neither token names a role the user is handed back untouched -
 * so this class alone refuses nothing, it only makes the roles arrive.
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

    private static final Logger LOGGER = LoggerFactory.getLogger(RoleCarryingOidcUserService.class);

    /** Reads one compact token payload. Built once; it never touches the network. */
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Override
    public OidcUser loadUser(OidcUserRequest userRequest) throws OAuth2AuthenticationException {

        OidcUser user = super.loadUser(userRequest);

        Set<GrantedAuthority> authorities = new LinkedHashSet<>(user.getAuthorities());
        authorities.addAll(authoritiesForToken(user.getIdToken()));
        authorities.addAll(authoritiesForCompactToken(
                userRequest.getAccessToken() == null ? null : userRequest.getAccessToken().getTokenValue()));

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

        if (idToken == null) {
            return Set.of();
        }
        return authoritiesFromClaims(idToken.getClaims());
    }

    /**
     * 2026-10-25, the second source - and the one a measurement says this realm actually fills. The ID token is not the
     * only token the login exchange hands this server: {@code OidcUserRequest} extends {@code OAuth2UserRequest}, so the
     * access token Keycloak returned to THIS server during the login is in hand too (measured with javap over
     * spring-security-oauth2-client-7.1.1.jar). And measured live on this realm: the user account {@code notenodedemo},
     * asked through the direct grant, answers with an ACCESS TOKEN whose {@code realm_access} claim names
     * {@code offline_access}, {@code uma_authorization} and {@code default-roles-notenode}, while the same answer carries
     * no {@code id_token} at all. So reading only the ID token would read nothing on this realm until a Keycloak mapper
     * is changed; reading the access token the login itself delivered works as it stands.
     *
     * WHY THE PAYLOAD IS SPLIT APART HERE INSTEAD OF BEING VERIFIED: this value is the token Keycloak sent to this
     * server in its own answer during the login exchange - not a token a caller presented in a request header. It is
     * read for role names and for nothing else, and it is never accepted as credentials here: the session is built by
     * the login flow, which verified the tokens with Keycloak before this method is ever called. A value that is not a
     * compact token, or whose payload is not a JSON object, adds nothing and throws nothing - a login is never broken
     * by a claim this class cannot read.
     */
    static Set<GrantedAuthority> authoritiesForCompactToken(String compactToken) {

        if (compactToken == null || compactToken.isBlank()) {
            return Set.of();
        }

        String[] parts = compactToken.split("\\.");
        if (parts.length < 2) {
            return Set.of();
        }

        try {
            String payload = new String(java.util.Base64.getUrlDecoder().decode(pad(parts[1])));
            Map<?, ?> claims = MAPPER.readValue(payload, Map.class);
            return authoritiesFromClaims(claims);
        } catch (Exception notACompactToken) {
            LOGGER.debug("The login did not deliver a readable access token payload; no role names added: {}",
                    notACompactToken.getMessage());
            return Set.of();
        }
    }

    /** Base64url without padding is what a compact token carries; the decoder wants lengths of a multiple of four. */
    private static String pad(String base64Url) {
        int missing = base64Url.length() % 4;
        if (missing == 0) {
            return base64Url;
        }
        return base64Url + "=".repeat(4 - missing);
    }

    /**
     * The rule, written once inside this class: every role name named in {@code realm_access.roles}, and every role
     * name named under {@code resource_access} for any client, becomes {@code ROLE_} plus the name in capitals. A claim
     * that is absent, or is not the shape the token claims it is, adds nothing and throws nothing. The bearer path
     * carries its own copy in {@link KeycloakGrantedAuthoritiesConverter}, and a test compares the two outputs so the
     * copies cannot drift.
     */
    static Set<GrantedAuthority> authoritiesFromClaims(Map<?, ?> claims) {

        Set<String> roleNames = new LinkedHashSet<>();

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
