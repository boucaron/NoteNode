package com.notenode.backend.dto;

/**
 * Who the signed-in caller is, as this application reads it out of the credentials the caller already arrived with.
 *
 * WHY THIS SHAPE: the four names are the four the browser already has a home for. {@code src/stores/userStore.ts}
 * holds exactly {@code login}, {@code email}, {@code firstname}, {@code lastname}, and
 * {@code src/features/browse/useBrowseModel.ts} renders the About dialog's one user line out of three of them, so no
 * new name is invented here and no store field is left without a source.
 *
 * WHERE THE VALUES COME FROM - a claim this provider names, or an empty string. Nothing is guessed, derived, split,
 * looked up in a database, or copied from another claim:
 *  - {@code login}     the token's {@code preferred_username}, falling back to its {@code sub} when the token names
 *                      no preferred username (Keycloak writes preferred_username for a user and for a client's service
 *                      account; {@code sub} is the identifier every token carries);
 *  - {@code email}     the token's {@code email};
 *  - {@code firstname} the token's {@code given_name};
 *  - {@code lastname}  the token's {@code family_name}.
 *
 * WHAT WAS MEASURED, and what was not (measured 2026-10-25 on the live Keycloak, read-only, with the machine identity
 * the shape and smoke scripts use, no secret printed): the access token this realm hands that identity carries
 * {@code preferred_username}, {@code sub}, {@code email_verified}, {@code realm_access}, {@code resource_access},
 * {@code iss}, {@code aud}, {@code azp}, {@code exp}, {@code iat}, {@code jti}, {@code typ}, {@code scope},
 * {@code acr} - and it carries NO {@code given_name}, NO {@code family_name}, NO {@code name} and NO {@code email}.
 * That identity has no profile, so it proves the token shape and nothing about a person: what a hand-made account
 * like {@code notenodedemo} carries is not readable without the Keycloak admin credentials this work does not hold.
 * The honest reading is that a name-less account answers empty strings, and the About line then names the caller by
 * the identifier alone.
 *
 * WHAT THIS IS NOT: it is not an owner, not a permission, not a role list and not a claim about which notes or folders
 * belong to someone. The owner column on the note and folder tables is the separate piece row 10 of docs/P5-PLAN.md
 * section 6 names, and nothing here opens it.
 */
public record UserIdentityResponse(String login, String email, String firstname, String lastname) {
}
