<!-- Provenance: moved verbatim from README.md on 2026-12-23; original line range: README.md lines 325-542. The body below is the moved text, byte for byte, unedited. -->

# Appendix -- audit & record history (moved verbatim, not deleted)

Moved out of the operational path at the readability pass; the blocks below stand byte for byte as they were written, 0 line edited in the move (house rule: dated records are immutable).

## Start here: the opening process note (moved verbatim)

Written 26 Nov 2026 at the owner's word, verbatim: "we should have a quickstart at the beginning of the readme, the doc should be progressive". Line counts quoted below were re-taken at this stop (gotcha G40) -- and re-taken once more by `wc -l` at the public-remote review; the 26 Nov 2026 reading is in git.

## Quick start step 2: owner-input items (moved verbatim)

REM    [NEEDS OWNER INPUT -- genuinely open: 0 ruling found in the dated blocks, docs/STATE.md or the ledger
REM    (docs/STATE.md section 47's named finding carries it 0 acted; the "Pin correction, 18 Dec 2026" block in
REM    the Version audit history says "correcting the configs is the owner's door"). The choice sets the
REM    owner's native runtime config; 0 is guessed here. Two clean resolutions, each with its exact change:
REM      (A) move the native Keycloak to 8081, matching the issuer default and the container half: change
REM          http-port=8082 -> http-port=8081 in the native conf -- OUTSIDE this repository, on the dev box
REM          C:\Users\admin\Downloads\keycloak-26.8.4\conf\keycloak.conf (0 repo file carries it) -- and move
REM          scripts/stack.sh's two port reads (port_pid 8082 at :178 and :229, with the comments at :222-224,
REM          :235 and :237). Cost: 8081 is the container half's published KC_PORT, so native and container
REM          Keycloak cannot bind it at the same time (scripts/preflight.sh:344 says exactly that). The issuer
REM          default and the container half need 0 change.
REM      (B) keep the native Keycloak on 8082 and give the native backend the issuer override it already reads:
REM          set NOTENODE_KEYCLOAK_ISSUER_URI=http://localhost:8082/realms/notenode for the native run (the env
REM          name application.yaml:140 and :143 reads; the git-ignored application-dev.yaml, copied from
REM          application-dev.yaml.example:31 and :34, carries the same value as a config line).
REM          scripts/stack.sh already reads 8082 -- 0 change there; the container half keeps 8081 on the
REM          default. 0 change to the native conf.]

REM    [NEEDS OWNER INPUT -- ONE LINE, the console read: on the Keycloak instance your browser really talks to,
REM    open realm `notenode` -> client `notenode_backend` and read back BOTH lists, Valid redirect URIs and Web
REM    origins: does any redirect-URI row name 5173 (every record answers 0 today), and is the live shape the
REM    single row http://localhost:8085/* (scripts/preflight.sh:354) or also a row naming 8086 (gotcha 2's
REM    26 Nov measurement)? Enter http://localhost:5173/login/oauth2/code/keycloak only if the dev-door login
REM    is wanted AND the row is missing.]

## Quick start step 2: the REM comment moved out of the code fence (moved verbatim)

The step-2 comment as the Quick start code fence carried it, 0 line edited in the move. The two `[NEEDS OWNER INPUT]` lines inside it are pointers; their full text stands in the section above.

REM 2. identity -- Keycloak must answer BEFORE the backend boots: the backend reads the realm's discovery
REM    document at startup (application.yaml, issuer-uri). Two Keycloaks exist and they do not share a port:
REM    the container half publishes 8081 (KC_PORT, deploy/compose.yaml) and the app's issuer default names
REM    http://localhost:8081/realms/notenode; the native kc.bat answers 8082 (its own conf/keycloak.conf,
REM    http-port=8082) and starting it is the owner's act (scripts/stack.sh keeps its keycloak verbs guarded).
REM    If your Keycloak does not answer on the issuer URI, set NOTENODE_KEYCLOAK_ISSUER_URI (application-dev.yaml)
REM    to the address it really answers.
REM    [NEEDS OWNER INPUT -- the issuer-port choice (8081 vs 8082) and its two resolutions: see Appendix -- owner-input items.]
REM    Realm and client: 0 realm or client definition exists in this repository -- setup/dumps/kc-export/ is
REM    empty and setup/sql/scriptKeycloak.bat creates only the keycloak DATABASE and its role. The realm
REM    `notenode` and the client `notenode_backend` (the compose default of NOTENODE_KEYCLOAK_CLIENT_ID) are
REM    created in the Keycloak console by a human hand; their redirect URIs and web origins must name the
REM    address the browser really uses: the dev door http://localhost:5173/login/oauth2/code/keycloak, the
REM    native backend http://localhost:8085/*, the container half 8086/8087. The repo's two records of the
REM    live rows disagree (the gotcha 2 measurement of 26 Nov 2026: rows name 8085 and 8086, 0 5173;
REM    scripts/preflight.sh's later note: the single redirect_uris row is http://localhost:8085/*), and the
REM    console state is not verifiable from the repository.
REM    The two field names are NOT one field, and the records above name rows of both: a VALID REDIRECT URI is
REM    where Keycloak sends the browser back with the code -- a backend callback address WITH a path, e.g.
REM    http://localhost:8085/* (the native backend) or http://localhost:5173/login/oauth2/code/keycloak (the
REM    dev door); a WEB ORIGIN is scheme://host:port with NO path -- the browser origin allowed to talk to the
REM    realm, e.g. http://localhost:5173. 0 record in this repository names a web-origin row of the live
REM    client. And which instance the records measured: the 26 Nov measurements reached the CONTAINER door
REM    (172.28.171.126:8081 -- docs/STATE.md carries the probe rows); 0 record names the native instance's
REM    realm rows, and the two instances hold separate databases.
REM    [NEEDS OWNER INPUT -- the one-line console read of the live realm rows: see Appendix -- owner-input items.]

## Quick start step 3: the dated -o measurement (moved verbatim)

mvnw -o spring-boot:run         REM 8085. -o = offline, on purpose: scripts/stack.sh records that the bare
REM                             `mvnw spring-boot:run` hung for more than four minutes without ever answering
REM                             on 8085 (measured 2026-10-25), while the same start with -o compiled and
REM                             answered in seconds. In Git Bash the same command is `./mvnw -o spring-boot:run`.

## Gotchas 2 and 5: the dated evidence (moved verbatim)

Gotcha 2, the dated sentences moved out of the operational list:

Measured 26 Nov 2026: `5173/login/oauth2/code/keycloak` answers **302** with `location: /login?error`, and `5173/oauth2/authorization/keycloak` answers **302** -- the two dev-server doors now reach the backend (they were added to `vite.config.ts` at `2cebac9`, 25 Nov; the **400** reading in `docs/STATE.md` section 40 predates them). A bounce to `/login?error` is the backend refusing the callback, and the rows this repository records for the client name 8085 and 8086, 0 5173.

Gotcha 5, the dated clause moved out of the operational list:

The role question was drafted in `docs/DB-SECURITY-PLAN.md`, which left the tree 22 Dec 2026 (`eef38fb`, soft delete, 0 byte purged): it reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`, and the landed shape of the two roles is documented in `setup/README.md` and `setup/sql/appRole.SQL`.

## Services table and Toolchain: the dated history (moved verbatim)

The Keycloak row's "Where the default is written" cell as it stood, before the dated parentheticals left it:

the container image is `keycloak:26.8.4` (value corrected 22 Dec 2026 -- `deploy/compose.yaml:266` reads `${KC_IMAGE:-docker.io/keycloak/keycloak:26.8.4}`, commit `8eb6a31`, CVE-2026-118425 and CVE-2026-28367; 26.8.2 stood at `:256` until that commit moved the image line to `:266`); the native install on the dev box is **26.8.4** (corrected at the public-remote review -- `scripts/stack.sh`'s `KC_DIR` default reads `Downloads/keycloak-26.8.4/bin` and that folder's `version.txt` answers `Keycloak - Version 26.8.4`; this row named 26.0.7 from `docs/RUNBOOK.md`, a dated reading that file still carries). The native `kc.bat` answers **8082** (its own `conf/keycloak.conf`), the container half publishes **8081**

The Toolchain JDK parenthetical as it stood:

(label corrected 19 Dec 2026 -- `backend/pom.xml:43` reads `<java.version>21</java.version>` and `scripts/gate.sh:39` defaults `JDK_GLOB` to `jdk-21*`; both Temurin JDKs stand on this box, `jdk-17.0.14.7-hotspot` and `jdk-21.0.13.10002-hotspot`, and 0 folder is renamed)

## "What this application is not": the provenance and the dated re-takes (moved verbatim)

The section's opening paragraph:

Written 2026-11-15 at the owner's word verbatim **"ok do PB5"** (`docs/PUBLISH-PLAN.md` section 2 row **PB5** -- that file left the tree 22 Nov 2026 at `a5cb2d1` and reads whole at `git show a5cb2d1^:docs/PUBLISH-PLAN.md`). This is
not a new rule and not a warning label invented by a hand: it is the ruling that already stands in
`backend/src/main/java/com/notenode/backend/config/SecurityConfig.java:47-61` (ASK 22 option 1, 2026-11-03) and in its
neighbouring code, quoted from those lines and re-checked against the config at 15 Nov 2026 21:59.

The section's closing paragraph, as it stood before the dated list left it:

**Where the wider debt list lives:** `docs/ARCHITECTURE.md` section 10 ("what this application does not have, so nobody designs around it twice"), rewritten 22 Nov 2026 at `2129d41`, and the rulings a change must not quietly undo stand in `docs/MASTER_PLAN.md` section 4. Re-take anything you lean on (gotcha G40) -- measured at this stop: `grep -c spring-boot-starter-actuator backend/pom.xml` answers **0**, `docs/CHANGELOG.md` **does not exist** (removed 22 Nov at `ac411d6`; every tag still stands and its own annotation carries its entry), `find backend/src/test -name '*UnderTestcontainers*'` answers **2**, `docs/api/openapi.json` carries **36 paths / 27 schemas**, `frontend/notenode-app/src/api/generated/api-types.ts` is **49,041 B**, and 9 Playwright spec files stand under `frontend/notenode-app/e2e/`. One item of that section read false and was corrected on the owner's word of 22 Nov 2026 ("ok fix it"): it said "no correlation id" while `backend/src/main/java/com/notenode/backend/web/CorrelationIdFilter.java` stands **102** lines, registered by `config/CorrelationIdFilterConfig.java`, used by `config/WebConfig.java` and tested by `web/CorrelationIdFilterTest` -- that section now names the filter among what exists rather than among what is absent.

## A note on this file (moved verbatim)

This page was condensed on 2026-11-15 at the owner's word ("check the dependencies and the stale comments, update it, and remove unneeded stuff in it"), and its Docs table was re-pointed on 2026-11-22 after the docs cut that removed `docs/CHANGELOG.md` and `docs/HANDOFF.md` -- the gotchas G1-G62 those files carried are cited by number across the remaining docs and read whole in git (`git show a5cb2d1^:docs/HANDOFF.md`). What this page used to carry -- the dated snapshot blocks of 2026-11-14 and 2026-11-15 and their counts, pids and line numbers -- was removed from here, not purged: every line is readable in git (`git log --follow README.md`), and the running record of those passes lives on in `docs/DEPLOY-PLAN.md`, `docs/README.md` section 4 and `docs/RULING-LEDGER-2026-11-06.md`. Numbers that decide this project are deliberately pointed at the file that owns them rather than copied here.

## Version audit history (dated blocks -- moved, not deleted)

Moved here at the public-remote review out of the Dependencies section and out of this file's tail, byte for byte, 0 line edited in the move. These blocks are the dated record of the stops that wrote them (house rule: committed text is never rewritten); every value they name is the value of their own date, not today's. Today's values stand in "Versions at a glance" above, owned by the deciding files (gotcha G40).

**The four rows above were corrected in place on 19 Dec 2026, every number re-taken from `frontend/notenode-app/package.json` at this stop (:22-44 -- exact pins, 0 `^` and 0 `~` in that file): vue 3.5.46 -> 3.5.47 (`:27`), quasar 2.35.6 -> 2.36.0 (`:25`), vue-router 5.5.1 -> 5.7.1 (`:28`), axios 1.21.1 -> 1.22.0 (`:23`), vite 8.3.8 -> 8.4.4 (`:42`), `@vitejs/plugin-vue` 6.0.11 -> 6.1.1 (`:34`), `sass-embedded` 1.108.2 -> 1.109.0 (`:40`), vue-tsc 3.3.14 -> 3.4.2 (`:44`), vitest 5.1.1 -> 5.1.2 (`:43`), `@playwright/test` 1.65.1 -> 1.66.0 (`:31`), eslint 10.15.0 -> 10.17.0 (`:37`), eslint-plugin-vue 10.12.1 -> 10.13.0 (`:38`), prettier 3.10.1 -> 3.10.3 (`:39`). The names left standing on those four rows were re-taken as exact: `@quasar/extras 2.1.0`, pinia 4.1.0, vditor 4.0.1, `@quasar/vite-plugin 2.0.2`, `typescript 6.0.2` under its alias and `@typescript/native` on typescript 7.0.2, `@vue/eslint-config-typescript` 14.9.0, `@vue/eslint-config-prettier` 10.2.0.

**The ten frontend numbers above were corrected in place on 22 Dec 2026 (`9dd1f8c`, 10 dependency upgrades), every one re-taken from `frontend/notenode-app/package.json` at this stop (the job moved 0 line, so the 19 Dec line citations above still answer, and the pins stay exact, 0 `^` and 0 `~` in that file): vue 3.5.47 -> 3.5.48 (`:27`), quasar 2.36.0 -> 2.37.0 (`:25`), pinia 4.1.0 -> 4.1.1 (`:24`), vue-router 5.7.1 -> 5.7.6 (`:28`), `@playwright/test` 1.66.0 -> 1.66.1 (`:31`), `@typescript/native` 7.0.2 -> 7.1.2 (`:33`), `@vitejs/plugin-vue` 6.1.1 -> 6.1.2 (`:34`), eslint-plugin-vue 10.13.0 -> 10.14.0 (`:38`), vite 8.4.4 -> 8.4.5 (`:42`), vue-tsc 3.4.2 -> 3.4.4 (`:44`). The names left standing were re-taken as exact: `@quasar/extras 2.1.0`, axios 1.22.0, vditor 4.0.1, `@quasar/vite-plugin 2.0.2`, sass-embedded 1.109.0 (the job skipped its major), `typescript 6.0.2` under its alias, vitest 5.1.2, eslint 10.17.0, `@vue/eslint-config-typescript` 14.9.0, `@vue/eslint-config-prettier` 10.2.0, prettier 3.10.3.**

The rest of this line was re-taken as exact at this stop, 19 Dec 2026: `node -v` **v24.21.0**, `npm -v` **11.19.0**, `backend/.mvn/wrapper/maven-wrapper.properties` **wrapperVersion 3.3.4** on the **apache-maven-3.9.9** distribution (`distributionType=only-script`), `podman --version` **5.7.0** and `podman-compose --version` **1.5.0**, both read through `wsl.exe -d Ubuntu`.

**RE-TAKEN 26 Nov 2026 AT THE OWNER'S WORD** ("Ok do the recommended version" -- variant E of the documentation audit recorded in `docs/STATE.md` sections 45 and 46). Everything above this line stands word for word as committed; 0 line above was edited. This block says what the deciding files answer at this stop.

(Forward note added 19 Dec 2026, 0 word of the sentence above rewritten: it was true at its own commit, and two later commits edited lines above it -- `437d9b2` (19 Dec 2026) corrected the Backend `Spring Boot 4.1.2` label in place with its dated bracket beside it, and `1a426b8` (19 Dec 2026) corrected the four Frontend rows, the Toolchain `JDK Temurin 17` label and the `Still exact` row in place, each with dated text beside it, and appended its own re-take blocks.)

| Name | The value today | Where it is written |
|---|---|---|
| Spring Boot parent | **4.2.1** (value corrected 22 Dec 2026 -- 4.2.0 was this row's value at 26 Nov and stood at the 19 Dec re-take; commit `a4e22a3`) | `backend/pom.xml:36` (pointer corrected 22 Dec 2026 -- the job's 4 comment lines moved it `:32 -> :36`) |
| `tomcat.version` | **11.0.30** (value corrected 19 Dec 2026 -- the 18 Dec block item 1 named the 11.0.29 -> 11.0.30 move) -- a hand-pin **above** Boot now (Boot 4.2.0's own BOM names 11.0.27, `spring-boot-dependencies-4.2.0.pom:215`), so a later Boot patch will 0 carry it | `backend/pom.xml:50` |
| okhttp | **4.12.1** -- still the 4.x line; the 5.5.1 line stands unruled by his word | `backend/pom.xml:184` (pointer corrected 19 Dec 2026) |
| okio | **3.9.0** -- Central latest is 3.18.2; ruled "no change", because okio follows okhttp | `backend/pom.xml:190` (pointer corrected 19 Dec 2026) |
| bcprov-jdk18on | **1.87** | `backend/pom.xml:76` (pointer corrected 19 Dec 2026) |
| springdoc-openapi-starter-webmvc-ui | **3.3.0** (value corrected 19 Dec 2026 -- 3.2.1 was this row's value at 26 Nov; `backend/pom.xml:286` names the 3.2.1 -> 3.3.0 move) | `backend/pom.xml:283` (pointer corrected 19 Dec 2026) |
| jacoco-maven-plugin | **0.8.16** | `backend/pom.xml:388` (pointer corrected 19 Dec 2026) |
| vitest | **5.1.2** | `frontend/notenode-app/package.json:43` |

Still exact as written above: vue 3.5.48, quasar 2.37.0, axios 1.22.0, pinia 4.1.1, vue-router 5.7.6, vditor 4.0.1, vite 8.4.5, vue-tsc 3.4.4, `@playwright/test` 1.66.1, `io.minio:minio` 9.0.4, `java.version` 21, PostgreSQL 16, the Keycloak image 26.8.4, **0** actuator, and `dependency-check-maven` parked at `phase none` (`backend/pom.xml:450` -- pointer corrected 19 Dec 2026; `:429` was the line of the 26 Nov tree). (Eight of those values moved on 22 Dec 2026 and are corrected here in place, the 19 Dec readings standing until those commits: vue 3.5.47, quasar 2.36.0, pinia 4.1.0, vue-router 5.7.1, vite 8.4.4, vue-tsc 3.4.2 and `@playwright/test` 1.66.0 at `9dd1f8c`, the Keycloak image 26.8.2 at `8eb6a31`.) Read a number off the file that owns it, never off a doc (gotcha G40).

(Seven frontend numbers and `java.version` corrected in place on 19 Dec 2026, re-taken from `frontend/notenode-app/package.json:23,25,27,28,31,42,44` and from `backend/pom.xml:43`, which has read `<java.version>21</java.version>` since 26 Nov 2026 -- the Backend Spring Boot row above keeps its committed **17** as written and its correction stands forward in the 18 Dec block ("Pin correction, 18 Dec 2026", item 2). Re-taken as still exact at this stop: `io.minio:minio` **9.0.4** (`backend/pom.xml:164`), PostgreSQL **16** (`deploy/compose.yaml:146`), the Keycloak image **26.8.2** (`deploy/compose.yaml:256`), **0** actuator (`grep -c spring-boot-starter-actuator backend/pom.xml` answers **0**), and the `phase none` park -- the pointer above stands as committed and answers `backend/pom.xml:450` today.)

(Backend rows and the 26 Nov table re-taken 19 Dec 2026 at this stop, every number read off `backend/pom.xml` again: okhttp 4.12.0 -> 4.12.1 (`:184`), the "Boot 4.1.2 does not manage them" claim re-checked on the 4.2.0 BOM (0 okhttp / 0 okio entries), bcprov 1.86 -> 1.87 (`:76`), springdoc 3.2.0 -> 3.3.0 (`:283`), jacoco 0.8.12 -> 0.8.16 (`:388`), dependency-check 13.0.0 -> 13.1.0 (`:432`), `java.version` 17 -> 21 (`:43`), the table `tomcat.version` 11.0.29 -> 11.0.30 (`:50`), the springdoc table row 3.2.1 -> 3.3.0, the table pointers `:177 -> :184`, `:183 -> :190`, `:69 -> :76`, `:276 -> :283`, `:374 -> :388`, and the `phase none` pointer `:429 -> :450`. Re-taken as still exact: Boot 4.2.0 (`:32`), okio 3.9.0 (`:190`), `io.minio:minio` 9.0.4 (`:164`), the vitest 5.1.2 row (`frontend/notenode-app/package.json:43`), and 0 actuator (`grep -c spring-boot-starter-actuator backend/pom.xml` answers 0).)

## Pin correction, 18 Dec 2026

Appended 18 Dec 2026 at the owner's ask. Every line above this heading stands as committed; 0 line above was edited. This block says what `backend/pom.xml` answers at this stop for the two values the Backend rows (README:135) and the 26 Nov re-take table (README:161, README:169) carry stale.

1. **`tomcat.version` 11.0.29 -> 11.0.30.** README:161 names **11.0.29** beside `backend/pom.xml:50`; that pom line now reads `<tomcat.version>11.0.30</tomcat.version>`. The move is dated 16 Dec 2026 in the comment beside it (`backend/pom.xml:51`, the owner's word VERBATIM "Ok update now backend deps"). README:161's other half still holds: the pin sits **above** Boot's own number (Boot 4.2.0 names 11.0.27).
2. **`java.version` 17 -> 21.** README:135 names `java.version` **17** and README:169 lists 17 among "Still exact as written above"; `backend/pom.xml:43` now reads `<java.version>21</java.version>`. The move's own date sits in the pom's own comment on that line: MOVED 17 -> 21 on 26 Nov 2026 at the owner's word VERBATIM "commit".

The one item beside these two stays unresolved -- the owner's standing REMAINS row (a), 0 change made here: the issuer default names **8081** while the native Keycloak answers on **8082**. `backend/src/main/resources/application.yaml:140` and `:143` each carry `issuer-uri: ${NOTENODE_KEYCLOAK_ISSUER_URI:http://localhost:8081/realms/notenode}`; `scripts/stack.sh:177` reads the keycloak pid off port 8082, and `scripts/stack.sh:221-223` records that the native `kc.bat` answers on 8082 while 8081 belongs to the container half (`KC_PORT`). The README lines naming 8081 (README:80, README:148) stand as committed too; correcting the configs is the owner's door.

## Pin correction, 22 Dec 2026

Appended 22 Dec 2026 at the owner's order: forward-correct the stale version pins this file names. Every line above this heading stands as committed, save the lines carrying a "corrected 22 Dec 2026" bracket -- those were corrected in place the way the 19 Dec pass corrected them, the old value named beside the new, 0 silent edit and 0 dated sentence rewritten. Four commits of 22 Dec moved the pins: `a4e22a3` (backend dependency-update job), `8eb6a31` (Keycloak image), `9dd1f8c` (10 frontend upgrades) and `a55ecc2` (silo image). Every number below was read off the deciding file at this stop.

1. **Spring Boot 4.2.0 -> 4.2.1** (`a4e22a3`). `backend/pom.xml:36` reads `<version>4.2.1</version>`, a patch inside the same 4.2 line; the 4 comment lines the job added above moved the line `:32 -> :36`. Corrected in place at the Backend bullet and at the 26 Nov table row. The same commit also moved **okio 3.9.0 -> 3.18.2** (`backend/pom.xml:200`) and this file still names 3.9.0 at the Backend bullet, at the okio table row and in the 19 Dec re-take block: NAMED, 0 CORRECTED HERE, because the row's ruling ("no change", because okio follows okhttp) is a ruling, and the pom's own 22 Dec comment beside the pin says the move IS the dependency decision of its own that the ruling named; overtaking the ruling is the owner's word. The okhttp pin stands at 4.12.1 (`backend/pom.xml:188`), untouched.
2. **Keycloak image 26.8.2 -> 26.8.4** (`8eb6a31`, CVE-2026-118425, CVE-2026-28367). `deploy/compose.yaml:266` reads `${KC_IMAGE:-docker.io/keycloak/keycloak:26.8.4}`; the job's comment block moved the image line `:256 -> :266`. Corrected in place at the Services table row and at the `Still exact` list. The `.env` override and the container restart remain owner-hand, as that commit records. The row's native-install claim (26.0.7, citing `docs/RUNBOOK.md`) stands as written: `3931118` re-took `scripts/stack.sh`'s KC_DIR default to a 26.8.4 install on this box, which is machine state outside the three files this pass measured.
3. **10 frontend pins** (`9dd1f8c`): vue 3.5.47 -> 3.5.48, quasar 2.36.0 -> 2.37.0, pinia 4.1.0 -> 4.1.1, vue-router 5.7.1 -> 5.7.6, `@playwright/test` 1.66.0 -> 1.66.1, `@typescript/native` 7.0.2 -> 7.1.2, `@vitejs/plugin-vue` 6.1.1 -> 6.1.2, eslint-plugin-vue 10.13.0 -> 10.14.0, vite 8.4.4 -> 8.4.5, vue-tsc 3.4.2 -> 3.4.4, every one re-taken at `frontend/notenode-app/package.json:24,25,27,28,31,33,34,38,42,44`. Corrected in place at the four Frontend rows and at the `Still exact` list. `sass-embedded` 1.109.0 stands: the job skipped its major.
4. **The silo image: 0 line of this file moves.** `a55ecc2` moved the compose default `RELEASE.2026-10-26 -> RELEASE.2026-12-16` (`deploy/compose.yaml:187`, `${SILO_IMAGE:-pgsty/silo:RELEASE.2026-12-16T00-00-00Z}`), but this README names no silo image tag anywhere -- the Services table row names `pgsty/silo` without a tag -- so there is no silo pin here to correct.

What stands as written, dated and not rewritten by this pass: the 26 Nov `RE-TAKEN` paragraph and its forward note, the 19 Dec re-take blocks, and the 18 Dec block. The 19 Dec pom pointers (`java.version` `:43`, `tomcat.version` `:50`, `minio` `:164`, `okhttp` `:184`, `okio` `:190`, the `phase none` `:450` and the rest) were read exact on 19 Dec; the 10 net lines `a4e22a3` added moved them down -- `java.version` now answers `:47`, `tomcat.version` `:54`, `okio` `:200` -- named, 0 chased. Read a number off the file that owns it, never off a doc (gotcha G40).

## Readability pass: the operational-path clauses moved out (moved verbatim)

The operational-path text as the previous readability pass left it, 0 line edited in this move; the plain replacements stand in the file body above.

Gotcha 2 as the "Five things" list carried it:

2. **Keycloak must be told the address you are actually using.** Client `notenode_backend` needs its redirect URIs and its web origins to name the address the browser is really on. For the dev door that is `http://localhost:5173/login/oauth2/code/keycloak` (the dated measurement of the dev doors: Appendix). Entering the row is a human act in the Keycloak console; 0 script in this repository can do it. (Two different fields, not one: a valid redirect URI is the backend callback address Keycloak returns the browser to -- `http://localhost:8085/*` native, `http://localhost:5173/login/oauth2/code/keycloak` the dev door; a web origin is a scheme://host:port with no path. The Appendix carries the distinction in full and the one-line console read.)

Gotcha 5 as the "Five things" list carried it:

5. **5432 and 5433 are two different databases, by ruling.** The container half writes the container database (published on loopback at 5433), the native app writes the native one (5432, a Windows service on this box). The role question was drafted in `docs/DB-SECURITY-PLAN.md` (it reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`); the landed shape of the two roles is documented in `setup/README.md` and `setup/sql/appRole.SQL` (the dated provenance of the plan file: Appendix).

The reading-order table's Level 3 cell, parenthetical as it stood:

(`docs/DB-SECURITY-PLAN.md` left the tree 22 Dec 2026 at `eef38fb`; it reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`, and the database-role question now lives in `setup/README.md` and `setup/sql/appRole.SQL`)

The Quick start step 2 code-fence comment as it stood, and the paragraph after the fence as it stood:

REM    the container half publishes 8081, the native kc.bat answers 8082, and starting it is the owner's act.
REM    If your Keycloak does not answer on the issuer URI, set NOTENODE_KEYCLOAK_ISSUER_URI
REM    (application-dev.yaml) to the address it really answers. The realm `notenode` and the client
REM    `notenode_backend` are created in the Keycloak console by a human hand -- the two open owner-input
REM    items for this step stand in the Appendix, "Quick start step 2: owner-input items".

**Step 2 leaves two decisions open at the owner's hand:** the issuer-port choice (native 8082 against the issuer default 8081, with its two resolutions) and the one-line console read of the live realm rows. Both stand verbatim in the Appendix, "Quick start step 2: owner-input items".

The Prerequisites phrases as they stood: "(gotcha G11)" beside the JDK auto-detect bullet, and "Starting the native Keycloak is the owner's act: `scripts/stack.sh` keeps its `keycloak` start/stop verbs behind guards (Quick start step 2 explains the two Keycloak ports)."

The Dependencies intro's gloss as it stood: "(gotcha G40: a number in a doc is only as true as the command that took it)".

The "Versions at a glance" intro as it stood:

Every value below was re-taken from the file that owns it at the public-remote review. The dated correction history of these pins -- the frontend bullets' 19 Dec and 22 Dec brackets, the 26 Nov re-take table and its parentheticals, and the two pin-correction blocks -- moved to "Version audit history" at the end of this file; 0 line of it was edited in the move, and every value it names is the value of its own date, not today's. One value is corrected here against that history: **okio 3.9.0 -> 3.18.2**, because `backend/pom.xml:200` reads 3.18.2 and the review ordered the stale pins corrected against the pom (the 22 Dec block's "ruled no change" note stands as history in the appendix).

The Services table Keycloak row's pointer and the Toolchain JDK parenthetical, as they stood: "(The row's dated correction history: Appendix.)" and "(the label's dated correction history: Appendix)".

The Docs section's opening line as it stood: "Rows re-pointed 22 Nov 2026 after the docs cut: `docs/README.md` names every document in the tree (its own line counts are dated; re-take them), and its section 4 gives the commit that holds each removed one whole."

The "What this application is not" pointers as they stood: "(The section's ruling provenance and its dated re-takes: Appendix.)" and "(The section's dated re-take list and the 22 Nov correlation-id correction record: Appendix.)", and the closing clause "Re-take anything you lean on (gotcha G40)."

## Readability pass 2 (de-jargon): the operational clauses moved out (moved verbatim)

Moved out of the operational path at the final de-jargon pass; the blocks below stand byte for byte as the file body carried them before the move, 0 line edited (house rule: dated records are immutable).

Gotcha 1's ruling sentence, as it stood:

The ruling is `docs/MASTER_PLAN.md` section 4: "SQL by his hand".

Gotcha 2's closing pointer, as it stood:

(the one-line console read, step by step: Appendix, "Quick start step 2: owner-input items").

The Quick start step 2 block's heading and its second item, as they stood (the first item stands unchanged in the body above):

**Step 2 leaves two decisions for you, the repository's owner, and neither is made here:**

2. **A one-line read-back in the Keycloak console.** Open realm `notenode` -> client `notenode_backend` and read back its Valid redirect URIs and Web origins rows -- do they name the addresses the browser really uses? The exact steps: the same Appendix section.
