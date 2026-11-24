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

---

## 10. SECTION 9'S THREE CHEAP READS, TAKEN 24 Nov 2026 -- THE MECHANISM IS CLOSED, THE RULING IS STILL THE OWNER'S

**The order, verbatim from the owner's paste:** "re-apply backend/pom.xml:19 4.1.2 -> 4.2.0, run ./mvnw -o test -Dtest=AuthControllerTest twice (4.1.2 and 4.2.0) and print the full 400 / 401 / 403 / 405 refusal bodies side by side; then javap -v on ProblemDetail and ProblemDetailJacksonMixin in spring-web-7.0.10 and -7.1.0 plus the 7.1.0-only public final ProblemDetailExceptionHandler; then read web/ApiProblemAdvice.java:112-160 against it."

**0 line of sections 1 to 9 is rewritten by this section**, including section 9's PARKED paragraph and its line 112 -- they stand exactly as committed, and what follows supersedes them as a new block (house rule).

### 10.1 THE RUNS, FOUR OF THEM, ALL OFFLINE, ALL `-o`

`JAVA_HOME` exported the way `scripts/gate.sh` does it: `/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot`. The selector is `AuthControllerTest` **plus one scratch class**, because a green test prints nothing and the ask was the BODIES: `-Dtest=AuthControllerTest,ZzBoot42InstanceProbeTest`. Four logs, outside the repository: `/c/msys64/tmp/probe412.log`, `probe420.log`, `probe412b.log`, `probe420b.log`.

| Run | Boot | Framework | Selector | Tests | Failed | Exit |
|---|---|---|---|---|---|---|
| `probe412` | 4.1.2 | 7.0.10 | AuthControllerTest + probe | **15** | **0** | 0 |
| `probe420` | 4.2.0 | 7.1.0 | same, 0 change to either file | **15** | **3** | 1 |
| `probe420b` | 4.2.0 | 7.1.0 | NotAuthorizedAccessDeniedHandlerTest + NoteAttachmentControllerTest | **34** | **6** | 1 |
| `probe412b` | 4.1.2 | 7.0.10 | same control, 0 change | **34** | **0** | 0 |

**0 re-take of the 926 / 83 census in this act** -- that pair stands as the record `b9f6c7a` wrote on 22 Nov. What this act re-took is **9 failures**, all of them the same member, all at 4.2.0.

**The scratch file, named and removed:** `backend/src/test/java/com/notenode/backend/scratch/ZzBoot42InstanceProbeTest.java` (5 tests; it printed status + content type + byte count + the raw body off the response object before any assertion; its line count is 0 re-taken here because the file is gone by the time this line was written). It sits in a git-ignored folder (`.gitignore:60 scratch/`), 0 tracked path was ever dirty because of it, 0 test file of this repository was edited by it, and it was `rm`'d at the end of the act: `ls` of that folder now answers `HandlerArgsProbeTest.java` only -- the file `git ls-files` names there.

### 10.2 THE FOUR BODIES SIDE BY SIDE -- ITEM 2 CLOSED

Same scratch file, same harness, 0 line changed between the two columns.

```
STATUS 400  GET /notesHistory/not-a-uuid
  4.1.2 (7.0.10)  117 B  {"detail":"Invalid UUID format: not-a-uuid","instance":"/notesHistory/not-a-uuid","status":400,"title":"Bad Request"}
  4.2.0 (7.1.0)   79 B   {"detail":"Invalid UUID format: not-a-uuid","status":400,"title":"Bad Request"}

STATUS 401  GET /check-auth, no principal
  4.1.2 (7.0.10)   99 B  {"detail":"User is not authenticated","instance":"/check-auth","status":401,"title":"Unauthorized"}
  4.2.0 (7.1.0)    74 B  {"detail":"User is not authenticated","status":401,"title":"Unauthorized"}

STATUS 401  GET /check-auth, authenticated-but-not-OAuth2 principal (the Bearer branch)
  4.1.2 (7.0.10)  114 B  {"detail":"User is not authenticated - no such auth","instance":"/check-auth","status":401,"title":"Unauthorized"}
  4.2.0 (7.1.0)    89 B  {"detail":"User is not authenticated - no such auth","status":401,"title":"Unauthorized"}

STATUS 403  DELETE /notes/11111111-1111-1111-1111-111111111111 (ForeignRowException from the mocked service)
  4.1.2 (7.0.10)  164 B  {"detail":"This note belongs to another account: the delete was refused.","instance":"/notes/11111111-1111-1111-1111-111111111111","status":403,"title":"Forbidden"}
  4.2.0 (7.1.0)   107 B  {"detail":"This note belongs to another account: the delete was refused.","status":403,"title":"Forbidden"}

STATUS 405  POST /notes/parent/11111111-...-111111111111 (the address is GET-only)
  4.1.2 (7.0.10)  150 B  {"detail":"Method 'POST' is not supported.","instance":"/notes/parent/11111111-1111-1111-1111-111111111111","status":405,"title":"Method Not Allowed"}
  4.2.0 (7.1.0)    86 B  {"detail":"Method 'POST' is not supported.","status":405,"title":"Method Not Allowed"}
```

- **How wide it is (open item 2):** every one of the four, and the `/auth/user` 401 too (`98 B -> 74 B`). `detail`, `status`, `title` identical in both columns; the byte delta each time is exactly the deleted member `,"instance":"<path>"` -- 38, 25, 25, 57, 64. **0 other member moved, 0 member added.**
- **What did NOT move:** every success shape this pair printed is byte-identical across the two Boot versions -- `200 / 30 B`, `302 / 0 B`, `200 / 96 B`, `200 / 117 B`, `200 / 84 B`, `200 / 52 B`. The loss is inside the refusal bodies only.
- The three reds in `AuthControllerTest` are `:117`, `:157`, `:359` -- all `No value at JSON path "$.instance"`. Its whole-body pin at `:160-161` **never ran**: the `$.instance` assertion at `:157` fails first, which is why section 8's "2 whole-body comparisons" reading never printed a body either. This act is the first time a 4.2.0 refusal body was printed and looked at.
- The six reds in `NoteAttachmentControllerTest`: `:292` (405, whole-body), `:924` (401), `:1004` (500, whole-body, `{"detail":"Upload failed: boom",...}` -> the key gone), `:1083` (404), `:1126` (403), `:1240` (500).

### 10.3 `javap -v`, AND THE CLASS THAT STOPPED WRITING THE MEMBER -- ITEM 1 CLOSED

- `javap -v` (not `-p`) on `org.springframework.http.ProblemDetail` in `spring-web-7.0.10.jar` and `spring-web-7.1.0.jar`: **911 lines each, identical except the classfile header line**, and the jars themselves carry the same class -- `size 6198 bytes` and `SHA-256 d8f67419973d7e9ea3f7891d6a4787b8c8ccc21adc14fe16c2f299a4baa48420` in **both**. `instance` is declared, `setInstance` / `getInstance` are there, nothing about the member changed.
- `javap -v` on `org.springframework.http.converter.json.ProblemDetailJacksonMixin`: **72 lines each, identical**, same `SHA-256 840d972a9b1c5b9e4681f7ae157b3909209b5dca0daacde7454c1b41c8060e8b`. What the annotations are, now that `-v` shows them: `@JsonAnySetter` on `setProperty`, `@JsonAnyGetter` on `getProperties`, and class-level `@JsonInclude(NON_EMPTY)`. **`instance` is named 0 times in the mixin** -- the mixin was never what wrote it, so section 9's suspicion ("annotations are what tell Jackson which members to write") points at the wrong layer.
- `javap -v` on the 7.1.0-only `org.springframework.web.method.annotation.ProblemDetailExceptionHandler` (417 lines): `public final class`, `public org.springframework.web.ErrorResponse handleException(java.lang.Exception, java.util.Locale)`, a `MessageSource` constructor, a `ProblemDetail.forStatus(...)` call, an `ErrorResponse$Builder` in the constant pool -- and **0 reference to `setInstance`**. It is a new helper, it is final, and it does not write the member.
- **The reading that closes item 1 is a name search over the four jars** (`grep -rl 'setInstance'` over the extracted class sets, `/c/msys64/tmp/jx/`): `spring-web` answers **5** referencing classes in **both** 7.0.10 and 7.1.0 (`ProblemDetail`, `ErrorResponseException`, `DefaultErrorResponseBuilder`, `SimpleClientHttpRequestFactory`, `AbstractHttpServiceRegistrar`). `spring-webmvc` answers **2** in 7.0.10 and **0** in 7.1.0. The two: `org.springframework.web.servlet.mvc.method.annotation.HttpEntityMethodProcessor` and `...RequestResponseBodyMethodProcessor` -- the return-value handlers that write out the `ResponseEntity` this application's advice hands back.
- `javap -c -p` inside `HttpEntityMethodProcessor` **7.0.10** reads the whole line, in order: `136: ProblemDetail.getInstance()`, `147: HttpServletRequest.getRequestURI()`, `152: java.net.URI.create(...)`, `161: ProblemDetail.setInstance(...)`. That is a "stamp the request path into the body when the body carries no instance" step, and **7.1.0 removed it from both processors**. No MVC class in `spring-webmvc-7.1.0` references `setInstance` at all (grep answers **0**).
- Both versions of `ResponseEntityExceptionHandler` keep the same funnel -- `handleErrorResponseException(...)` -> `handleExceptionInternal(Exception, Object, HttpHeaders, HttpStatusCode, WebRequest)`, and in 7.1.0 `handleExceptionInternal` is `ACC_PROTECTED`, **not final** (so it is openable by `ApiProblemAdvice`). Its 7.1.0 body opens with `instanceof org.springframework.web.context.request.ServletWebRequest`.

### 10.4 A CORRECTION TO SECTION 9, LINE 112, AND TO SECTION 8'S "THE APP WRITES IT AT 2 SITES"

Section 9 line 112 reads "2 sites write the member by hand ... and both lost it anyway". **That is wrong, and `probe420b` is the control that says so**: at 4.2.0 `NotAuthorizedAccessDeniedHandlerTest` answers **6 run / 0 failed**, and that file's own pins are the strictest in the suite -- `:115` `assertThat(fieldOrder).containsExactly("detail", "instance", "status", "title")` and `:117` a whole body carrying `"instance":"/notenodes/active"`. At the same Boot version `NoteAttachmentControllerTest` answers 28 / 6, and the passing 22 include the four upload refusals the controller **builds itself** (`:577`, `:610`, `:636`, `:700`, all `jsonPath("$.instance").value(UPLOAD_URI)` on `uploadRefusalProblem(...)`, `NoteAttachmentController.java:170-175`).

**The split is therefore not per file and not per status. It is per BUILDER:** a `ProblemDetail` the application hands over already built keeps `instance` in 7.1.0 (both `setInstance` sites pass); a `ProblemDetail` Framework builds from an exception loses it, because the stamping step that used to add the path at write-out is gone. Every red of the 83 is on the Framework-built side of that line.

### 10.5 `web/ApiProblemAdvice.java:112-160`, READ AGAINST IT

- `:112` `public class ApiProblemAdvice extends ResponseEntityExceptionHandler`. Its one `@Override` sits at `:133`, its handler at `:134-158` (`handleMethodArgumentNotValid`): it calls `super.handleMethodArgumentNotValid(...)` at `:137`, re-reads what came back at `:139` (`if (response.getBody() instanceof ProblemDetail problem)`), and then writes **only** `detail` (`:153`) and the open content property `errors` (`:155`). **0 line of `:112-160` ever set `instance`** -- and the class's own javadoc at `:125` says so out loud: "title, status and instance stay whatever the shipped framework produced". That is exactly the framework-produced value 7.1.0 stopped producing.
- Wider shape of the class, re-taken: **18** `@ExceptionHandler`, **15** delegations to the inherited `handleErrorResponseException`, **1** `super.handle...` re-read, **700** lines. `grep -rl ProblemDetail src/main/java` answers **13** files; `grep -rl ResponseEntityExceptionHandler src/main/java` answers **2** (`ApiProblemAdvice`, and `NotAuthorizedAccessDeniedHandler`, which never runs through MVC -- it writes the body itself through its own converter (`:89` `JacksonJsonHttpMessageConverter`, `:104` `problemWriter.write(...)`), which is exactly why it kept the member).
- Consequence for the three routes, priced on measurements, 0 of them chosen here: route **(b)** is **not** 13 files and **not** 2 sites. Its cheapest measured shape is **one `@Override` of `handleExceptionInternal` in `web/ApiProblemAdvice.java`** -- the single funnel every handler of this class already lands on, `WebRequest` in its signature, `WebRequest` already taken by all 15 delegating handlers -- plus 0 change to any test file: all **83** assertions then stand byte for byte. The Framework's own alternative hook, `WebMvcConfigurer#addErrorResponseInterceptors(List<ErrorResponse.Interceptor>)`, is present in **both** versions (`WebMvcConfigurer` row 21 in 7.0.10, row 22 in 7.1.0; the interceptor call itself is still made by the same three processors in 7.1.0), but `standaloneSetup(` stands at **19** sites in **18** test files and installs no `WebMvc` configuration -- so that route would have to be installed per harness, which is the expensive one.

### 10.6 WHAT 7.1 OFFERS (open item 3), AND WHAT 0 OF THIS PROVES

- `org.springframework.web.ErrorResponse$Interceptor` is **identical in both jars**: `handleError(ProblemDetail, ErrorResponse)` plus a default `handleError(ProblemDetail, ErrorResponse, HttpRequest)`. Nothing about it moved.
- New in `spring-webmvc-7.1.0`, 0 of it in 7.0.10: `org.springframework.web.servlet.config.annotation.ProblemDetailsConfigurer` (`renderUnhandledExceptions(boolean)`, `viewResolver(ErrorResponseViewResolver)`), `WebMvcConfigurer#configureProblemDetails(ProblemDetailsConfigurer)`, and `org.springframework.web.servlet.ErrorResponseViewResolver` -- the error-response write-out moved from the two message processors into a view resolver. **0 of those three calls `setInstance`**, and `grep -rn 'addErrorResponseInterceptors|configureProblemDetails' backend/src/main/java` answers **0**: this application registers neither today.
- **What 0 of this proves:** it is a MockMvc reading, 0 live HTTP probe, 0 container test, 0 `psql`, 0 restart. Whether the running 8085 backend answers the same way after a restart is 0 measure taken here -- that half is `scripts/stack.sh` / `scripts/deploy.sh`, the owner's hand. And 0 fix was written: 0 `src/main` line, 0 test file edit, 0 write to `docs/api/openapi.json` or `api-types.ts`.

### 10.7 STATE OF THE TREE AT THE END OF THIS ACT, TAKEN BY COMMAND

`backend/pom.xml` returned with `git checkout -- backend/pom.xml`, `:19` reads `<version>4.1.2</version>` again; `git status --porcelain -uall` answers **0** lines; the scratch probe is deleted; **0** gate run taken (a `docs/` path owes none: `grep -c 'docs' scripts/gate.sh` answers **0**), 0 Playwright run, 0 browser act, 0 SQL, 0 container touched, 0 purge, 0 `git rm`, 0 tag / branch / merge / push. Gate records still **163**. **The (a) hold / (b) write it app-side / (c) rewrite the 83 ruling stands with the owner, and section 10 changes 0 bit of it** -- what it changes is the price tag on (b).

---

## 11. ROUTE (b) TAKEN, THE BUMP LANDED -- 24 Nov 2026

**The owner's word, verbatim: "fix it that it works".** Read as route **(b)** of section 8 -- stamp `instance` app-side so all 83 assertions stand -- and 0 of the other two routes was taken. Sections 8, 9 and 10 stand exactly as written.

### 11.1 THE TWO TRACKED PATHS THAT MOVED

| Path | What moved | Lines |
|---|---|---|
| `backend/pom.xml` | `<version>4.2.0</version>`, now at `:32` (the new comment block beside the old one pushed it off the `:19` this plan named); 0 committed comment rewritten | 439 -> **452** (14 added, 1 removed) |
| `backend/src/main/java/com/notenode/backend/web/ApiProblemAdvice.java` | 2 imports (`java.net.URI`, `org.springframework.web.context.request.ServletWebRequest`) + **one new method**: `@Override protected ResponseEntity<Object> handleExceptionInternal(...)` at `:191-205`, with its own comment block at `:163-190` | 700 -> **747** (47 added, 0 removed) |

**The method, and the rule it mirrors.** `super.handleExceptionInternal(...)` first; then 0 write unless the body is a `ProblemDetail` **and** `getInstance() == null` **and** the request is a `ServletWebRequest`; then `problem.setInstance(URI.create(servletWebRequest.getRequest().getRequestURI()))`. That guard order is the deleted Framework step read off `javap -c -p` of `HttpEntityMethodProcessor` 7.0.10 (`136 getInstance()` / `139 ifnonnull` / `147 getRequestURI()` / `152 URI.create` / `161 setInstance`): 0 title, 0 status, 0 detail, 0 media type and 0 `type` is touched, and a body that already names its instance is left alone. `response != null` is a guard, not decoration -- `handleExceptionInternal` answers `aconst_null` on the committed-response path (javap, both versions). The one exposure this carries is named in the file's own comment: `URI.create` is handed the raw `getRequestURI()`, exactly as 7.0.10 handed it, and throws on a URI it cannot parse.

**Why one method reaches everything:** every refusal this class answers lands on `handleErrorResponseException -> handleExceptionInternal -> createResponseEntity` (15 delegations today), and every handler this class does **not** override (the 405, the validation 400, the 415 ...) lands there too. It reaches 0 refusal this app builds itself -- `NotAuthorizedAccessDeniedHandler` writes through its own converter and `NoteAttachmentController.uploadRefusalProblem` hands over a finished `ProblemDetail` -- and both kept the member at 4.2.0 untouched (section 10.4).

### 11.2 THE PROOF, TAKEN AT THIS STOP

| Run | Boot | Advice | Selector | Tests | Failed |
|---|---|---|---|---|---|
| `probe420fix` | **4.2.0** | with the stamp | `AuthControllerTest,ZzBoot42InstanceProbeTest` | 15 | **0** |
| `probe412fix`, the control | 4.1.2 | with the stamp | same two files | 15 | **0** |
| `probe412` and `probe420` (section 10) | 4.1.2 / 4.2.0 | without | same probe, 0 change | 15 | 0 / 3 |
| `logs/gate/20261124-184423` | **4.2.0** | with the stamp | `bash scripts/gate.sh`, 7 runs, backend always `-o`, 0 `clean` | **926 backend, 1,295 vitest** | **0 of 7** |
| `scripts/api-contract.sh check` | **4.2.0** | with the stamp | the contract guard class | **4** | **0** |

- **The five bodies are byte-identical across three columns** -- 4.1.2 unfixed (`probe412.log`), 4.2.0 with the stamp (`probe420fix.log`) and 4.1.2 with the stamp (`probe412fix.log`): `diff` of the sorted `PROBE42` lines answers **0 differing lines**. 117 B at the 400, 99 B and 114 B at the two 401 branches, 164 B at the 403, 150 B at the 405, every one carrying `"instance":"<the address the caller was standing on>"`.
- **The control matters on its own**: with the stamp in place and the pom returned to 4.1.2 (`git stash push -- backend/pom.xml`, then `pop`), the same 15 tests answer 0 failed and the bodies stay identical -- the new method adds **0 byte and 0 behaviour** on the older Framework, and a rollback is therefore 1 path (`pom.xml`), not 2.
- Gate: **GATE GREEN** at `logs/gate/20261124-184423`, **7 runs taken / 0 failed** -- `backend:test` **926 / 0 / 0 / 0** with `BUILD SUCCESS`, `backend:verify` 0, vitest **1,295**, dist **538 of 538** OK with the same list hash `9b7cd552...14141a7e` the 22 Nov records carry (0 drift). Gate records now **164**.
- Contract: `CommittedOpenApiContractStillNamesEveryOperationTheControllersDeclareTest` answers **4 / 0** at 4.2.0, so `docs/api/openapi.json` and `src/api/generated/api-types.ts` stand byte for byte and 0 write was made to either -- their write stays the owner's door.
- Scratch half, named and undone: `backend/src/test/java/com/notenode/backend/scratch/ZzBoot42InstanceProbeTest.java` was re-written for this act, sat in the git-ignored folder (`.gitignore:60 scratch/`), left 0 tracked path dirty, and is deleted -- `ls` there answers `HandlerArgsProbeTest.java` only.

### 11.3 WHAT LANDED THAT THE OFFLINE 926 CANNOT SEE (named, 0 chased)

The shipped build now carries **Spring Framework 7.1.0, Spring Security 7.2.0, Hibernate 7.4.15.Final and JUnit Jupiter 6.1.3**. Section 4's hole is unchanged by this landing: the offline 926 boot **0** Spring context and open **0** persistence unit, so the security filter chain (the tests that name 401 / 403 mock their way around it), the Hibernate half and the **28** `UnderTestcontainersTest` privilege tests stand unproven against 4.2.0. **0 of that is taken by this hand:** `-Pcontainer-tests` needs podman's API reachable, the backend restart is `scripts/stack.sh` / `scripts/deploy.sh`, and vite at 5173 answers **0 listener**, so the `chromium-bundled` harness half owed since `f11d516` is **still owed and untaken**. Whether the running 8085 backend answers a refusal carrying `instance` is 0 measure taken -- the stamp is proven in the harness, not on the wire.

**Two rows this landing moves from question to fact, with 0 decision taken here:** section 3's two jackson hand-pins (`pom.xml`, `3.1.7` / `2.21.7`) were a question while the tree sat on 4.1.2 and are now a live override that holds 4.2.0's `3.1.8` / `2.21.8` back; and the four bumps priced on 22 Nov (`springdoc 3.2.1`, `bcprov 1.87`, `jacoco 0.8.16`, the `okhttp` / `okio` pair) stand untouched.

**Rollback, 0 tag assumed:** `git checkout 5ff7f20 -- backend/pom.xml` returns Boot 4.1.2 byte for byte with the stamp still standing in `ApiProblemAdvice.java` -- measured green above, 15 / 0 and the bodies identical. Adding `backend/src/main/java/com/notenode/backend/web/ApiProblemAdvice.java` to the same command returns the pre-bump advice too.

---

## 12. THE FOUR BUMPS PRICED ON 22 Nov, RULED 24 Nov 2026 -- THREE TAKEN, ONE LEFT ALONE

**The owner's word, verbatim: "Yes, follow recommendation"** -- that recommendation was: take `springdoc 3.2.1`, take `bcprov 1.87`, take `jacoco 0.8.16`, LEAVE the `okhttp / okio` pair. 0 of it was re-decided by this hand.

**Central re-taken at this stop** (`curl` on each `maven-metadata.xml`, all three answering 200): `org/springdoc/springdoc-openapi-starter-webmvc-ui` `<latest>` and `<release>` = **3.2.1**; `org/bouncycastle/bcprov-jdk18on` = **1.87**; `org/jacoco/jacoco-maven-plugin` = **0.8.16**. `okhttp 5.5.1` stands as the 22 Nov reading and 0 byte of it was taken.

**What moved, one tracked path.** `backend/pom.xml` **452 -> 484** lines (35 added, 3 removed -- the three version values, 0 committed comment rewritten): `<bouncycastle.version>1.87` at `:53`, `<version>3.2.1</version>` (springdoc) at `:260`, `<version>0.8.16</version>` (jacoco plugin) at `:358`. `okhttp 4.12.0` at `:161` and `okio 3.9.0` at `:167` stand untouched, with a new comment block above them (`:143-149`) recording the ruling and its reason. Three new comment blocks beside the three values carry the Central reading and what each move can and cannot prove.

**Fetch taken first, so the gate stayed offline-able:** `./mvnw dependency:resolve` (exit 0, **27** artifacts downloaded) then `./mvnw dependency:resolve-plugins` (exit 0, **12** more) -- 0 tracked path written by either, `~/.m2` only. Logs: `/c/msys64/tmp/resolve_deps.log`, `resolve_plugins.log`, `be_tree_pins.log`, `apicontract_pins.log`, `gate_console_pins.log`.

**Proof, all against Boot 4.2.0 with the section 11 stamp in place.** `bash scripts/gate.sh` **GATE GREEN** at `logs/gate/20261124-201103`: **7 runs / 0 failed**, `backend:test` **926 / 0 / 0 / 0**, `backend:verify` 0, vitest 1,295, dist **538 of 538** with the same list hash `9b7cd552...14141a7e` (0 drift; **two** gate records were taken today, `184423` then `201103`, newest of **165**). `scripts/api-contract.sh check` **4 / 0** -- `docs/api/openapi.json` and `api-types.ts` still byte-for-byte, 0 write made to either. `./mvnw -o dependency:tree` names `bcprov-jdk18on:1.87`, the `springdoc ... :3.2.1` chain (starter-webmvc-ui / -webmvc-api / -common), and `okhttp:4.12.0` / `okio:3.9.0` unchanged. `logs/gate/20261124-201103/backend-verify.log` shows `jacoco:0.8.16:prepare-agent` and `jacoco:0.8.16:report` running with the agent read out of `C:/Users/admin/.m2/.../org.jacoco.agent/0.8.16/`.

**What 0 of this proves, said in the pom's own new comments too.** `grep -rln "org.bouncycastle"` over this repository answers **0 files** -- no `src/main` or `src/test` import -- so `bcprov 1.87` is proven only as "it resolves, 926 pass, the tree names it". JaCoCo carries **no `check` goal and no threshold** (ASK 90 ruled "(a)"), so its bump moves 0 gate outcome. And the `okhttp / okio` pair stays exactly where the 3 Nov measurement put it, because the calls MinIO really makes are exercised only by the two `UnderTestcontainersTest` classes the offline gate excludes (ASK 172, ruled "B") -- 0 test here would see that stack break.

**The row this leaves next, with 0 decision taken:** `backend/pom.xml:51-52`, the two jackson hand-pins `3.1.7` / `2.21.7`, are now a live override holding Boot 4.2.0's `3.1.8` / `2.21.8` back. Section 3 named it a question when the tree sat on 4.1.2; it is a fact now, and it is the owner's ruling, not this hand's.

## 13. THE TWO JACKSON HAND-PINS DROPPED AND THE TREE ALIGNED TO BOOT 4.2.0'S OWN PAIR -- 24 Nov 2026, a new block (sections 2, 3 and 12 stand exactly as written)

- **The owner's word, verbatim: "Align it with spring boot 4.2.0 requirements"**, answering the three-way ASK put beside section 12's last line (A leave the pins / B drop the two lines / C write Boot's two numbers in their place). Alignment was taken as **B**: the two `<jackson...>` property lines were **dropped**, so Boot 4.2.0 owns its own numbers and 0 override stands between the tree and its BOM. C would have equalled Boot and changed 0 byte -- this file's own section 3 records that an override equal to Boot "changes nothing" -- and an override equal today drifts out of alignment at the next Boot bump, which is exactly what these two did at this one. Reversing this row is 2 lines.
- **One tracked path moved.** `backend/pom.xml` **484 -> 500** lines (`git diff --numstat`: 18 added, 2 removed): the jackson pair every note in this repository cites at **`:51-52`** is 0 longer there, an 18-line comment block was written in its place (`:51`-`:68`) carrying the ruling and the measurements, and `tomcat.version 11.0.27` (`:50`) and `bouncycastle.version 1.87` (`:69`) stand untouched -- Boot 4.2.0 names tomcat 11.0.27 (section 2's table, so that pin changes 0 byte) and manages bouncycastle 0 at all. The committed comments above and below the new block are 0 rewritten.
- **Boot's own numbers, read off the BOM, 0 hand-named:** `spring-boot-dependencies-4.2.0.pom:82-83` carry `<jackson-2-bom.version>2.21.8</jackson-2-bom.version>` and `<jackson-bom.version>3.1.8</jackson-bom.version>`. `pom.xml` carries 0 dependency block naming a jackson version and its `<parent>` row `4.2.0` (`:32`) is unchanged. `jackson-annotations` resolves at **2.21**, which is Boot's own choice and 0 line here touches.
- **The tree, re-taken offline after the change** (`./mvnw -o dependency:tree`, `/c/msys64/tmp/tree_after.json`): `tools.jackson.core:jackson-core 3.1.8`, `tools.jackson.core:jackson-databind 3.1.8`, `tools.jackson.dataformat:jackson-dataformat-yaml 3.1.8`, `com.fasterxml.jackson.core:jackson-core 2.21.8`, `com.fasterxml.jackson.core:jackson-databind 2.21.8`, `com.fasterxml.jackson.core:jackson-annotations 2.21` -- **0 WARNING**. The control, taken on the standing pom before the edit with the same goal: 3.1.7 / 3.1.7 / 3.1.7 / 2.21.7 / 2.21.7 / 2.21, also 0 WARNING. A second control was taken before the edit with Boot's two numbers put on the **command line** (0 file written, `/c/msys64/tmp/tree_let_in.txt`): it answered **3 WARNING** -- the POMs of `jackson-core:2.21.8`, `jackson-databind:2.21.8` and `jackson-dataformat-yaml:3.1.8` stood 0 in `C:/Users/admin/.m2` -- which is what priced the one network act below.
- **The one network act this needed, named as such.** After the edit, ONE online pass filled the local repository (`./mvnw -DskipTests package`, `/c/msys64/tmp/pom_align_fetch2.log`, **BUILD SUCCESS**, 11.2 s). Measured afterwards by file timestamps under the two jackson groups: **4 jars and 7 poms** landed -- `jackson-core 2.21.8`, `jackson-databind 2.21.8`, `jackson-base 2.21.8` (pom), `jackson-dataformat-yaml 3.1.8`, `jackson-dataformats-text 3.1.8` (pom), plus the 3.1.7 dataformat pair the control run pulled. Central only, 0 credential touched, 0 private repository, 0 landed jar opened or read. `scripts/gate.sh` then ran fully offline again, as its `:18` requires.
- **Gate owed and taken:** `bash scripts/gate.sh` **GATE GREEN** at `logs/gate/20261124-202941` (records now **166**), **7 runs / 0 failed** -- `backend:test` **926 / 0 / 0 / 0**, `backend:verify` 0, vitest, and **dist 538 of 538** with the same list hash `9b7cd552...14141a7e` the 22 Nov and 24 Nov records carry, so this jackson change moved 0 frontend byte. `scripts/api-contract.sh check` answers **4 / 0** with 0 write to `docs/api/openapi.json` or `src/api/generated/api-types.ts` (`git status --porcelain=v1` named 1 path after the run: `backend/pom.xml`). 0 test file was edited for this ruling: `grep` for `3.1.7`, `2.21.7` or `jackson-bom` over `backend/src`, `frontend/notenode-app/src` and `frontend/notenode-app/e2e` answers **0 hits**, so nothing asserts either old number. 0 `clean` run, 0 `psql`, 0 container verb, 0 browser.
- **What this closes.** `docs/STATE.md` section 12's open row (4) and this file's section 3 question: the shipped tree no longer holds Boot 4.2.0's own jackson pair back, and 0 jackson number is pinned in this repository any more. **What it leaves open.** The **28** `UnderTestcontainersTest` privilege tests, the backend restart and a live reading on 8085 / 8087 are still 0 taken (his half), so what the new pair does against a real Postgres and a real Keycloak is unread here. `tomcat.version 11.0.27` is now the last Boot-managed hand-pin left in `pom.xml` and dropping it is 0 decided here. The `okhttp 4.12.0` / `okio 3.9.0` pair stays left alone exactly as section 12 rules. A fresh OSV read (`scripts/osv-scan.py`, a network act) has 0 been run against 3.1.8 / 2.21.8: the last jackson reading this repository carries is `docs/baseline/deps-osv-20261017-boot4.1.1-p1-patched-tomcat-jackson.txt`, which names 0 finding at 2.21.7 / 3.1.7 and whose 3 blocking HIGH/CRITICAL rows are all `bcprov-jdk18on:1.81` (bcprov stands at `1.87`, `pom.xml:69`).
- **Numbers this moved, named and 0 chased:** in `backend/pom.xml` the rows `docs/STATE.md` section 12 cites at `:53` (bcprov), `:161` (okhttp), `:167` (okio), `:260` (springdoc) and `:358` (jacoco) now read at **`:69`, `:177`, `:183`, `:276`, `:374`**; `:32` (Boot `4.2.0`) and `:50` (tomcat) still read true, and section 10.3's method row `:191-205` of `web/ApiProblemAdvice.java` moved 0 line. Every older citation of `3.1.7` / `2.21.7` in `docs/` and in `docs/baseline/` stands exactly as written and is 0 rewritten: those files record what was true at the stop each was written.
