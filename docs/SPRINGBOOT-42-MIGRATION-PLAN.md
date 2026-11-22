# SPRING BOOT 4.1.2 -> 4.2.0 -- MIGRATION PLAN

Written 22 Nov 2026 23:5x at the owner's word, verbatim: **"Write a very plan for the springboot migration on file and start to work on it"**. Every number below was taken by command at this stop or is named as the stop that took it. Inherit 0 number (G40).

**THE ONE ACT THIS PLAN MOVES:** one line, `backend/pom.xml:19`, `4.1.2 -> 4.2.0`. Everything else here is what that line drags in, which tests can see it, whose hand each proof is in, and what this hand does 0 of.

---

## 1. BEFORE STATE, TAKEN AT THIS STOP

`HEAD` `f11d516` / **1,404** commits / `git status --porcelain -uall` **0** lines / tags **24**, **0** at HEAD / remotes **0** / branches **13**. Newest gate record before this plan: `logs/gate/20261122-234211`, **GATE GREEN**, 7 runs / 0 failed.

Toolchain, measured: `backend/.mvn/wrapper/maven-wrapper.properties` -> Maven **3.9.9** (`distributionType=only-script`, wrapperVersion 3.3.4); `JAVA_HOME` `jdk-17.0.14.7-hotspot`, `java -version` answers **17.0.14**; `spring-boot-starter-parent` **4.1.2 and 4.2.0 both declare `<java.version>17</java.version>` and are the same size (14,470 B each, fetched to `/c/msys64/tmp/parent-4.1.2.pom` and `parent-4.2.0.pom`)** -- 0 toolchain question is opened by this bump.

Resolved tree today (`./mvnw -o dependency:tree`, `/c/msys64/tmp/be_tree.log`): `spring-core 7.0.10`, `spring-webmvc 7.0.10`, `spring-security-core 7.1.2`, `hibernate-core 7.4.13.Final`, `tomcat-embed-core 11.0.27`, `tools.jackson.core:jackson-databind 3.1.7`, `com.fasterxml.jackson.core:jackson-databind 2.21.7`, `org.postgresql:postgresql 42.7.14`, `io.minio:minio 9.0.4`, `okhttp 4.12.0`, `okio 3.9.0`, `bcprov-jdk18on 1.86`, `springdoc-openapi-starter-webmvc-ui 3.2.0`, `testcontainers / -junit-jupiter / -postgresql 2.0.5`.

Backend shape, measured: `backend/src/main` **93** `.java`, of which **46** import `org.springframework*`, **16** import `org.springframework.security*`, **9** import `jakarta.persistence` or `org.hibernate`, **16** carry `@RestController` / `@Controller`.

## 2. WHAT 4.2.0 CHANGES, READ OFF BOOT'S OWN BOMS

`spring-boot-dependencies-4.1.2.pom` and `-4.2.0.pom` fetched to `/c/msys64/tmp/bom-4.1.2.pom` (141,480 B) and `bom-4.2.0.pom` (142,084 B):

| Boot-managed property | 4.1.2 | 4.2.0 | moves? |
|---|---|---|---|
| `spring-framework.version` | 7.0.10 | **7.1.0** | yes |
| `spring-security.version` | 7.1.2 | **7.2.0** | yes |
| `hibernate.version` | 7.4.13.Final | **7.4.15.Final** | yes |
| `jackson-bom.version` | 3.1.7 | **3.1.8** | yes -- but blocked, section 3 |
| `jackson-2-bom.version` | 2.21.7 | **2.21.8** | yes -- but blocked, section 3 |
| `junit-jupiter.version` | 6.0.3 | **6.1.3** | yes |
| `tomcat.version` | 11.0.27 | 11.0.27 | **no** |
| `testcontainers.version` | 2.0.5 | 2.0.5 | **no** |
| `postgresql.version` | 42.7.14 | 42.7.14 | **no** |
| `assertj.version` | 3.27.7 | 3.27.7 | **no** |

Central's own `<release>` for these names, read the same stop: newest `tomcat-embed-core` **11.0.29**, newest `okhttp` **5.5.1**, newest `bcprov-jdk18on` **1.87**, newest `springdoc-openapi-starter-webmvc-ui` **3.2.1**, newest `testcontainers-bom` **2.0.5**. **A Boot bump does not take those** -- it takes what its BOM names, and Boot 4.2.0 still names Tomcat 11.0.27.

## 3. THE THREE HAND-PINS, AND WHAT THE BUMP DOES TO THEM

`backend/pom.xml:37-39` hand-pins `tomcat.version 11.0.27`, `jackson-bom.version 3.1.7`, `jackson-2-bom.version 2.21.7`. The file's own correction (`:41-48`, P6 ASK 29) records that on 4.1.2 those three numbers **agree with Boot and change nothing**. Measured against 4.2.0: **tomcat still agrees** (11.0.27 = 11.0.27), and the two jackson lines **stop agreeing** -- they hold Boot's 3.1.8 and 2.21.8 back to 3.1.7 / 2.21.7.

**RULED 0 IN THIS PLAN, 0 acted:** 0 pin in `:37-39` is moved by this migration. Whether 4.2.0's jackson numbers are let in is **its own ruling, its own ask**, put after this one lands or not at all.

## 4. THE TEST SURFACE -- AND THE HOLE IN IT

Taken from `logs/gate/20261122-234211/backend-test.log` and `backend/src/test` at this stop.

- `backend/src/test`: **75** `.java`, **73** named `*Test.java`, **949** `@Test` on their own line.
- The gate ran **71** classes / **926** tests, 0 failed, 19.6 s.
- **2 classes are excluded by name shape**, surefire `<exclude>**/*UnderTestcontainersTest.java</exclude>` (`pom.xml:343-351`, ASK 172 ruled "B"): `AttachmentPairAgainstARealPostgresUnderTestcontainersTest` (**6** `@Test`) and `SetupSqlChainAgainstARealPostgresUnderTestcontainersTest` (**22** `@Test`) -- **28** tests, run only under `-Pcontainer-tests` (`pom.xml:418` onward) with podman's API reachable (`tcp://127.0.0.1:8889`).
- **THE HOLE, MEASURED AND NAMED:** annotations found at line start -- `@SpringBootTest` **0**, `@WebMvcTest` **0**, `@DataJpaTest` **2** (both inside those two excluded classes, `:86` and `:123`), `@Testcontainers(disabledWithoutDocker = true)` **2** (same two). The gate's **926** tests run `MockMvcBuilders.standaloneSetup(` at **19** sites in **18** files, plus Mockito. **The offline gate therefore boots 0 Spring context and opens 0 persistence unit** -- several test headers say exactly this. So for a Boot bump the offline gate proves: it compiles, and nothing in the shipped HTTP/security/JPA behaviour. A correction is owed here beside an older claim of this session: an earlier chat answer read "23 `@SpringBootTest` / 23 `@DataJpaTest`" -- that counted files whose **prose mentions** those words; the annotations answer **0 / 0**.
- What can therefore see the bump, in order of sharpness: **compile** (`test-compile` + `verify`) -> **the 28 container tests** (the only ones that boot a persistence unit over a database built from `setup/sql` and read a privilege) -> **the live stack + the harness** (**9** `e2e/*.spec.ts`, **27** `test(` calls) -> the offline 926 (last, because they mock the framework out).
- Tests whose own text names a version this bump moves: **4** files say `7.1.2`, **1** says `7.0.10`, **1** says `3.1.7` (`grep -rlE`, `backend/src/test`). In total **18** test files and **10** main files carry a version literal or a `javap`-measured claim -- e.g. `config/SecurityFilterChainAnswers401And403Test.java:136` ("In 7.1.2 the ..."), `config/WebConfigCorsMappingTest.java` and `config/WebConfig.java:37-38`, which read `spring-boot-servlet` / `spring-test` internals reflectively. A passing answer from those files after the bump needs a re-read, not only a green exit.
- **The contract detector:** `web/CommittedOpenApiContractStillNamesEveryOperationTheControllersDeclareTest` compares the 16 controllers by reflection against the tracked `docs/api/openapi.json` (**51,378 B** re-taken at this stop) and against `frontend/notenode-app/src/api/generated/api-types.ts` (**1,880** lines). `springdoc` 3.2.0 and 3.2.1 declare their `spring-boot-*` dependencies with **0 version of their own** (both poms read at this stop), so nothing in springdoc blocks the bump -- and 0 claim is made that behaviour is identical.
- 0 gate can fail on coverage or advisories: JaCoCo has **no** `check` goal and **0** threshold (`pom.xml:303-312`, ASK 90 ruled "(a)"); `org.owasp:dependency-check-maven 13.0.0` is parked at `<phase>none</phase>` (`pom.xml:357-372`) with `failBuildOnCVSS 7`.
- Frontend reads 0 Boot code: vitest **66** files / **1,295** tests. Baseline shelf: 0 capture names a Boot-era number except `docs/baseline/deps-osv-compare-20261017.txt` (the owner's shelf).

## 5. THE ORDER OF WORK, AND WHOSE HAND EACH STEP IS

| # | Step | Whose hand | What it writes |
|---|---|---|---|
| 1 | Fetch what the bump needs, online, and it is **not only dependencies**: Boot 4.2.0 re-pins the build plugins too. `./mvnw dependency:resolve` then `./mvnw dependency:resolve-plugins`, and the surefire provider (`surefire-junit-platform`) is fetched by one online `./mvnw test` | this hand | 0 tracked path; `~/.m2` only |
| 2 | `backend/pom.xml:19` `4.1.2 -> 4.2.0`, 0 other line | this hand | 1 tracked path |
| 3 | `bash scripts/gate.sh` -- all 7 runs, offline, never a `clean`, backend always `-o` | this hand | `logs/gate/<stamp>` (git-ignored) |
| 4 | `bash scripts/api-contract.sh check` | this hand | 0 write (its `check` verb runs the guard only) |
| 5 | Commit: `backend/pom.xml` + this plan + `docs/README.md` row + `docs/STATE.md` bullet, each staged by its own path, never `-A` | this hand | 4 paths |
| 6 | `./mvnw -o -Pcontainer-tests test` -- the 28 privilege tests | **the owner** | podman must be alive with its TCP API |
| 7 | Rebuild / restart the backend the harness talks to (`scripts/deploy.sh recreate-backend` container half, or the native 8085) | **the owner** | `podman` and `docker` are on 0 PATH this shell reaches |
| 8 | `vite` up, then the `chromium-bundled` harness half (**27** tests, ~55 s) and `scripts/shapes.sh` / `scripts/smoke.sh` if the baseline shelf is to be compared | the owner for `vite` and any browser act; this hand for the run once the door is open | 0 tracked path |
| 9 | Tag, branch, merge, push | **the owner alone** | -- |

## 6. WHAT THIS HAND DOES 0 OF, IN THIS MIGRATION

0 second dependency move (no jackson, no okhttp/okio, no springdoc, no bcprov, no jacoco). 0 write to `docs/api/openapi.json` or `api-types.ts` -- if step 4 fails, the fix is a new ask, because regenerating either file writes a tracked contract. 0 `psql`, 0 `setup/sql`, 0 live database, 0 dump. 0 container, 0 process, 0 browser, 0 login. 0 tag / branch / merge / push. 0 change to `deploy/compose.yaml` (its own open row, `:613`, stays open). 0 edit to any committed text: findings land in new blocks.

## 7. EXIT CRITERIA, AND ROLLBACK

**LANDED** means: step 3 GATE GREEN **7** runs / **0** failed, step 4 green, 0 tracked file except `backend/pom.xml` moved, this plan carrying the measured result. It does **not** yet mean the bump is proven on this machine: steps 6-8 are the proof, and they are the owner's half until podman and vite are reachable from this shell.

**Rollback, 0 tag assumed:** the pre-bump commit is named in the commit that carries the bump; `git checkout <that commit> -- backend/pom.xml` returns the file byte for byte, and `./mvnw` resolves 4.1.2 again from the warm `~/.m2`. A tag before the bump is the owner's call alone.

**STOP RULE:** if step 3 or step 4 answers red, this hand writes the failing names into section 8, leaves `backend/pom.xml` modified and **uncommitted**, and puts the red answer as the next ask. 0 silent fix, 0 widening of the plan.

## 8. STATUS LOG -- append-only

- 22 Nov 2026 23:5x -- plan written. Steps 1-5 **NOT TAKEN** as of this entry. 0 tracked path moved by the writing of this file except this file itself plus its index row and its `STATE.md` bullet.

### STEP 1 TO 4, TAKEN THE SAME STOP -- STEP 3 ANSWERED RED, AND THE LINE WAS REVERTED

- **Step 1, the fetch.** `./mvnw dependency:resolve` took **281** artifacts; `./mvnw dependency:resolve-plugins` took **566** more. Boot 4.2.0 re-pins the build plugins: `maven-compiler-plugin 3.14.0 -> 3.16.0`, `maven-surefire-plugin -> 3.6.1`, `maven-jar-plugin 3.5.1`, `maven-resources-plugin 3.5.0`. The first two gate records, `logs/gate/20261122-235725` and `logs/gate/20261122-235900`, failed on **0 test** -- they failed on resolution: `org.ow2.asm:asm:9.10.1`, `plexus-java:1.6.0`, `plexus-compiler-api/-manager/-javac:2.17.0`, then `surefire-junit-platform:3.6.1`, all absent from the warm `~/.m2` while the gate is always `-o`. In `20261122-235900` `backend:verify` answered **exit 0 (BUILD SUCCESS)** and `backend:test` answered **1**. That is why step 1 above now names plugins and the surefire provider, not only dependencies. The frontend five stayed green in all three records and dist stayed **538** of **538** with the same list hash `9b7cd552...14141a7e`.
- **Step 2 landed** (one line `4.1.2 -> 4.2.0` plus one new comment block above it, 0 other line of `backend/pom.xml`). Resolved tree measured offline afterwards (`/c/msys64/tmp/be_tree42.log`): `spring-core 7.1.0`, `spring-webmvc 7.1.0`, `spring-security-core 7.2.0`, `hibernate-core 7.4.15.Final`, `junit-jupiter 6.1.3`, `tomcat-embed-core 11.0.27` (unchanged), `postgresql 42.7.14` (unchanged), `testcontainers 2.0.5` (unchanged), `tools.jackson.core:jackson-databind 3.1.7` and `com.fasterxml.jackson.core:jackson-databind 2.21.7` -- **held back by the two hand-pins exactly as section 3 predicts**.
- **Step 3, the answer.** The suite was run online once to fetch the surefire provider (`/c/msys64/tmp/test_online42.log`): **Tests run: 926, Failures: 83, Errors: 0, Skipped: 0**. 0 failure is an exception, an error, or a compile break.
- **THE CAUSE, ONE SHAPE, MEASURED:** under Spring Framework **7.1.0** the `instance` member is **absent from the error body**. Census of the 83: **79** `java.lang.AssertionError: No value at JSON path "$.instance"`; **2** whole-body comparisons, one reading `expected: <{"detail":"title: must not be blank","instance":"/notes","status":400,"title":"Bad Request","errors":[...]}> but was: <{"detail":"title: must not be blank","status":400,...}>`; **2** `org.opentest4j.AssertionFailedError`, one of them the 405 body `expected: <{...,"instance":"/attachments/restore/...","status":405,...}> but was: <{...,"status":405,...}>`. **83 = 79 + 2 + 2.**
- **Where `instance` comes from today.** The app writes it at **2** sites: `controller/NoteAttachmentController.java:173` and `web/NotAuthorizedAccessDeniedHandler.java:96`, both `setInstance(URI.create(...))`. **13** main files touch `ProblemDetail`; every other failing body is Framework's own, and Framework 7.1.0 stops writing the member where 7.0.x wrote it. The failing test in `web/` even says it hand-builds nothing because that "would mean inventing title and instance".
- **Which tests.** **13** classes, and they are exactly the **13** that assert `$.instance`: `AuthControllerTest`, `BadIdentifierAnswersTheOneErrorShapeTest`, `EveryWriteAddressThatNeverOnceSawABadIdentifierOrAnAbsentBodyIsAskedBothQuestionsTest`, `ForeignRowAnswers403InTheOneErrorShapeTest`, `NoteAttachmentControllerTest`, `NoteControllerTest`, `NoteExportControllerTest`, `NoteNodeControllerTest`, `NoteNodeHistoryControllerTest`, `NoteNodeMoveControllerTest`, `NoteRestoreHistoryControllerTest`, `NoteVersionRestoreControllerTest`, `TheTwoTagGuardRefusalsOfTheDatabaseAnswerTheirOwnSentencesTest`.
- **What 0 depends on it.** `grep -c instance docs/api/openapi.json` answers **0**; `grep -c instance frontend/notenode-app/src/api/generated/api-types.ts` answers **0**. `instance` is **not** part of the written contract or of the generated TypeScript -- it is held by those 13 backend classes and by nothing else tracked.
- **Step 4 (0 taken).** `scripts/api-contract.sh check` runs its guard as `./mvnw -o test -Dtest=...`, and 0 guard was run against a tree this red. Steps 5, 6, 7, 8 were therefore 0 taken.
- **STATE OF THE TREE AFTER THIS ENTRY.** `backend/pom.xml` was returned with `git checkout -- backend/pom.xml`; the build is back at Boot **4.1.2** and **0 tracked path** is left dirty. The bump is re-appliable as one line plus the fetch order proven here.
- **THE THREE ROUTES, none chosen by this hand.** **(a) Hold at 4.1.2** -- 0 test moves, 0 shipped line moves, the migration ends here. **(b) Make the app write what Framework 7.1 stopped writing** -- a `src/main` change reaching the **13** ProblemDetail files (today only 2 of them set `instance`; the bodies that lost it are Framework-generated), which keeps all **83** assertions exactly as they stand. **(c) Let go of `instance`** -- 0 app change, **83** assertions rewritten across those 13 classes, and a member of the refusal shape that this suite has proven since P5 is given up. Route (b) is the only one that keeps the shape proven, and it is the only one that touches shipped code: its ruling is the owner's, and it is put as the next ask, not folded into this one.

## 9. WHAT IS STILL MISSING -- PARKED AT THE OWNER'S WORD, 22 Nov 2026

**The owner's word, verbatim: "Ok basically we are missing something, write the issue you had in the migration plan and we will that tomorrow".** This section names what this hand could **not** establish, so that tomorrow starts from measurements instead of from a red log.

**THE ISSUE IN ONE LINE.** Boot 4.2.0 with Framework 7.1.0 answers every refusal **without the `instance` member**. What this hand proved is *that* it disappears and *where it shows* (83 assertions, 13 classes). What it proved **0** of is *what inside 7.1.0 stopped writing it* -- and because 0 fix was attempted, 0 cause claim is written anywhere in this file.

**As far as the evidence goes, these are measured.**
- `javap -p` on `org.springframework.http.ProblemDetail` in `spring-web-7.0.10.jar` and `spring-web-7.1.0.jar`: the field is **the same** in both -- `private java.net.URI instance;`. This is not a signature change.
- `javap -p` on `org.springframework.http.converter.json.ProblemDetailJacksonMixin`: **byte-identical output** in both (2 methods: `setProperty`, `getProperties`). Note what that read cannot see: `javap -p` shows 0 annotations, and annotations are what tell Jackson which members to write.
- The class lists differ in **one** entry: `spring-web-7.1.0.jar` carries `org/springframework/web/method/annotation/ProblemDetailExceptionHandler.class`, which `7.0.10` does not. `javap` reads it as a **`public final class`** with `public org.springframework.web.ErrorResponse handleException(java.lang.Exception, java.util.Locale)` -- a new helper inside Framework, and it is final, so it is not a hook this application can override.
- This application's own advice sits exactly on that path: `web/ApiProblemAdvice.java:112` `public class ApiProblemAdvice extends ResponseEntityExceptionHandler`, and `:139` re-reads what came back (`if (response.getBody() instanceof ProblemDetail problem)`).
- 2 sites write the member by hand -- `controller/NoteAttachmentController.java:173`, `web/NotAuthorizedAccessDeniedHandler.java:96` -- and both lost it anyway.
- Of the 83, **79** are "no value at this JSON path" and only **4** actually read a whole body. So this suite has never once printed a 4.2.0 body and looked at it.

**THE OPEN LIST, IN THE ORDER IT SHOULD BE WORKED.**
1. **The mechanism.** Is `instance` dropped where Framework **builds** the problem (the new final helper), or where it is **written out** (the mixin's annotations), or inside `ApiProblemAdvice`'s own post-processing at `:139`? 0 of the three is proven, and the three lead to three different fixes.
2. **How wide it is.** Gone from every status, or only some -- 400 validation, 401 no credentials, 403 not yours, 405 wrong verb, 500 storage refusal? 0 answer was printed; the 83 names are all this suite has so far.
3. **Whether 7.1 offers a supported way to keep it** -- a setter, `setProperty("instance", ...)`, a `ProblemDetail` subclass hook, a Framework property. 0 read taken.
4. **What the green runs could not see even if 83 were fixed.** Boot 4.2.0 also moves Spring Security 7.1.2 -> 7.2.0 (16 main files import it), Hibernate 7.4.13 -> 7.4.15 (9 files), JUnit Jupiter 6.0.3 -> 6.1.3 (the whole suite's runner). Section 4's hole stands: the offline 926 boot **0** context and open **0** persistence unit, so the real proof is the **28** container tests and the harness -- both taken **0** times against 4.2.0.
5. **The contract.** `scripts/api-contract.sh check` was never run against 4.2.0 (its guard runs inside `./mvnw -o test -Dtest=...` and the tree was never green), so whether springdoc 3.2.0 still regenerates `docs/api/openapi.json` byte for byte is unknown.

**WHAT WAS MISSING FROM THIS PLAN WHEN IT WAS WRITTEN, AND IS NOW CORRECTED IN SECTION 5.** Step 1 named only `dependency:resolve`. Boot 4.2.0 re-pins the build plugins, and the missing `org.ow2.asm:asm:9.10.1`, `plexus-java:1.6.0`, `plexus-compiler-api/-manager/-javac:2.17.0` and `surefire-junit-platform:3.6.1` cost two gate records that looked like test failures and were resolution failures. **A Boot bump's fetch is dependencies + plugins + the surefire provider.**

**THE THREE CHEAP READS THAT CLOSE ITEMS 1 AND 2 -- about ten minutes, 0 tracked write until the answer is in hand.**
1. Re-apply the one line, then run the smallest failing class (`./mvnw test -Dtest=AuthControllerTest`) **twice**, once on 4.1.2 and once on 4.2.0, and print the four bodies side by side (400, 401, 403, 405). Know the exact member list per status instead of inferring it from 83 failures.
2. `javap -v` -- not `-p` -- on `ProblemDetail`, on `ProblemDetailJacksonMixin` in both jars, and on the new `ProblemDetailExceptionHandler`. Annotations decide which members are written, and `-p` hides them.
3. Read `web/ApiProblemAdvice.java:112-160` against that helper and see which of the bodies this application builds itself and which it only re-reads. That is the line that decides whether route **(b)** is 2 sites, 13 sites, or a design reversal.

**PARKED, at the owner's word.** Until his next session: 0 further step of this plan is taken -- 0 `src/main` line, 0 test file edit, 0 second attempt at the bump, 0 write to `docs/api/openapi.json` or `api-types.ts`, 0 container test run, 0 tag / branch / merge / push. `backend/pom.xml` stands at Boot **4.1.2**, the tree is clean, and the gate is warm for it.
