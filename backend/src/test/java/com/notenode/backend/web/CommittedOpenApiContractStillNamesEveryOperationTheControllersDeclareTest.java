package com.notenode.backend.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.core.type.filter.AnnotationTypeFilter;
import org.springframework.core.type.filter.AssignableTypeFilter;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * P6.2 GUARD, LANDED 2026-11-12: THE API CONTRACT BECOMES TEST-GUARDED INSTEAD OF CARRIED.
 *
 * WHY THIS FILE EXISTS. `docs/api/openapi.json` (51,378 B, 36 paths, 39 operations, 27 schemas) and the TypeScript
 * half built from it, `frontend/notenode-app/src/api/generated/api-types.ts` (1,880 lines), were produced ONCE, on
 * 2026-11-10, from a document read off a running application behind a login. Nothing in this build has asked since
 * whether either file still describes the application: a route could be added, dropped or renamed and both files
 * would keep sitting there green. That is the failure mode `docs/MASTER_PLAN.md` sec 16 is naming when it writes
 * "API contract: implicit -> OpenAPI + generated TS types", and it is row **L3** of `docs/LEFTOVERS-PLAN.md` (`OpenAPI to a typed client`, `sec 16` / `P6` `ASK 27`) and row **P6.2**
 * of `docs/MASTER_PLAN.md` sec 10. This file is the guard that closes the drift half of it.
 *
 * THE THREE COMPARISONS, AND WHY EACH IS TAKEN THE WAY IT IS.
 *  1. THE CODE SIDE IS READ OFF THE CONTROLLERS BY REFLECTION, NOT OFF A RUNNING APPLICATION. The operations come
 *     from the mapping annotations this application actually answers with: 11 `@RestController` classes under
 *     `com.notenode.backend.controller` (measured: `grep -rl "@RestController" backend/src/main/java` answers 16
 *     files, 11 controllers plus 5 advice or exception files that match the same substring and declare 0 route),
 *     their class-level `@RequestMapping` prefixes (`/attachments`, `/notenodes`, `/tags`) and their method-level
 *     `@GetMapping` / `@PostMapping` / `@PutMapping` / `@PatchMapping` / `@DeleteMapping`. 0 method-level bare
 *     `@RequestMapping` exists in `src/main/java` (measured: `grep -rn "@RequestMapping" backend/src/main/java`
 *     answers 4 lines, 3 class prefixes and 1 comment), so every operation has exactly one verb and no verb set is
 *     guessed. `AnnotationTypeFilter(RestController.class)` does not match `@RestControllerAdvice`, so the advice
 *     files stay out without needing a filter of their own.
 *     WHY NOT A RUNNING APPLICATION: `/v3/api-docs` answers 401 to an anonymous caller -- measured at this act,
 *     `curl http://localhost:8085/v3/api-docs` answers `401` with `size 0` -- because `config/SecurityConfig.java:79`
 *     puts `.anyRequest().hasAuthority(NotAuthorizedAccessDeniedHandler.REQUIRED_AUTHORITY)` over it, and reaching it
 *     signed-in is the owner's browser. `config/SecurityFilterChainAnswers401And403Test` names the second reason an
 *     application-context slice is not available here: it would want the live DataSource and the live issuer, and
 *     both are the owner's hands.
 *  2. THE CONTRACT SIDE IS READ AS A JSON TREE, AND THAT IS A MEASURED CHOICE AND NOT A PREFERENCE. The first take
 *     of this file deserialized `docs/api/openapi.json` into `io.swagger.v3.oas.models.OpenAPI` on purpose, using
 *     the model classes springdoc itself carries (`swagger-models-jakarta 2.2.55`, measured in
 *     `C:/Users/admin/.m2/repository`). It FAILED: 3 errors, 3 tests, and the same exception in each --
 *     `com.fasterxml.jackson.databind.JsonMappingException: additionalProperties must be either a Boolean or a Schema
 *     instance`, at `line: 1198, column: 44` through `io.swagger.v3.oas.models.OpenAPI["paths"]`, thrown from
 *     `io.swagger.v3.oas.models.media.Schema.setAdditionalProperties(Schema.java:1368)`. The document is OpenAPI 3.1.0
 *     and that setter is the 3.0-shaped door, so reading this file through the model classes needs swagger-parser,
 *     which is NOT on this classpath and is a fetch of its own -- and a fetch is the owner's ask. The tree read
 *     (`ObjectMapper.readTree`) needs 0 fetch because jackson-databind is already on this test classpath, and what it
 *     compares -- path keys, verbs, `operationId` values -- is exactly what the guard needs. WHAT IS THEREFORE NOT
 *     PROVEN HERE: 0 field-level schema shape is compared; only verbs, path shapes and operation names are.
 *  3. PATH-VARIABLE NAMES ARE NORMALIZED AWAY ON BOTH SIDES. The code writes `{newParentUUID}` and the document
 *     writes the name springdoc gave the parameter, and those two are allowed to differ; what must not differ is the
 *     SHAPE, so every `{...}` becomes `{}` on both sides before the sets are compared.
 *  4. THE SCHEMA NAMES ARE TIED TO THE CLASSES THEY DESCRIBE, FIELD BY FIELD. Each of the contract's 27 schemas is
 *     looked for among the classes compiled into `target/classes` by simple name. Measured at this act: **16** carry
 *     the same member names as the class they name (the DTOs `NodeWriteRequest`, `NoteWriteRequest`, `NoteSearchResult`,
 *     `RenameRequest`, `RevisionRequest`, `TagColourRequest`, `TagDTO`, `TagNameRequest`, `TagNoteLinkDTO`,
 *     `UserIdentityResponse` and the model classes `Note`, `NoteAttachment`, `NoteHistory`, `NoteNode`,
 *     `NoteNodeHistory`, `NoteRestore`), and **11** name no class of this application: the eight `Page*` envelopes
 *     (`PageNote`, `PageNoteAttachment`, `PageNoteHistory`, `PageNoteNode`, `PageNoteNodeHistory`, `PageNoteRestore`,
 *     `PageNoteSearchResult`, `PageTagDTO`) plus `Pageable`, `PageableObject` and `SortObject`, which are Spring Data's
 *     own shapes. Together the two sets are the contract's 27 schemas (16 + 11 = 27, counted off the file). The guard
 *     asserts both halves:
 *     a schema that names a class must carry that class's exact member-name set, and a schema that names no class must
 *     be one of those Spring shapes. A DTO field renamed, added or dropped therefore moves the contract or moves this
 *     test, and a new anonymous envelope in the contract has to be named on purpose.
 *  5. THE GENERATED TS HALF IS TIED TO THE CONTRACT. `openapi-typescript` names every entry of its `operations`
 *     interface from the document's `operationId`, so the count of `operations["..."]` references in `api-types.ts`
 *     is compared against the count of operations in the JSON, and the file is required to keep saying it was
 *     auto-generated. A regenerated file that drifted, or a contract edited without regenerating, goes red here and
 *     not in a browser.
 *
 * WHAT A GREEN ANSWER MEANS, AND WHAT IT DOES NOT. It means: the committed contract names exactly the operations the
 * controllers declare, every one of them carries a non-blank `operationId`, the generated TypeScript carries the same
 * count and still declares itself generated, and each schema that names a class of this application carries that
 * class's own member names. It does NOT mean the request and response BODIES match the DTOs --
 * that half is springdoc's reading of a running application behind a login and stays the owner's act. The regeneration
 * command is `scripts/api-contract.sh` (it reads the document at the owner's hand) and `npm run gen:api` in
 * `frontend/notenode-app`.
 */
class CommittedOpenApiContractStillNamesEveryOperationTheControllersDeclareTest {

    /** The contract file, read from either working directory a run may start in (surefire runs at `backend/`). */
    private static final List<Path> CONTRACT_CANDIDATES = List.of(
            Path.of("../docs/api/openapi.json"), Path.of("docs/api/openapi.json"));

    private static final List<Path> GENERATED_TYPES_CANDIDATES = List.of(
            Path.of("../frontend/notenode-app/src/api/generated/api-types.ts"),
            Path.of("frontend/notenode-app/src/api/generated/api-types.ts"));

    /** The five verbs this application declares; `options`, `head` and `trace` are not written in `src/main/java`. */
    private static final List<String> CONTRACT_VERBS = List.of("get", "post", "put", "patch", "delete");

    private static final List<RequestMethod> CODE_VERBS = List.of(
            RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE);

    @Test
    void theCommittedContractNamesEveryOperationTheControllersDeclareAndNoOther() throws Exception {
        Set<String> fromCode = operationsDeclaredByTheControllers();
        JsonNode contract = readContract();
        Set<String> fromContract = operationsNamedByTheContract(contract);

        assertTrue(!fromCode.isEmpty(),
                "the controller scan found 0 operations, which means the scan is broken and not that the app is empty");
        assertTrue(!fromContract.isEmpty(),
                "the contract file carries 0 operations, which means it was truncated or replaced");

        Set<String> missingFromContract = new TreeSet<>(fromCode);
        missingFromContract.removeAll(fromContract);
        Set<String> notInCode = new TreeSet<>(fromContract);
        notInCode.removeAll(fromCode);

        assertEquals(fromCode, fromContract,
                "the committed contract and the controllers disagree -- the code declares " + fromCode.size()
                        + " operations and docs/api/openapi.json names " + fromContract.size()
                        + "; IN THE CODE AND NOT IN THE CONTRACT: " + missingFromContract
                        + "; IN THE CONTRACT AND NOT IN THE CODE: " + notInCode
                        + ". The repair is scripts/api-contract.sh, which re-reads the document from the running"
                        + " application at the owner's hand and regenerates the TypeScript half");
    }

    @Test
    void everyOperationOfTheContractCarriesAnOperationIdBecauseThatIsWhatTheGeneratedTypesAreNamedFrom() throws Exception {
        JsonNode paths = readContract().get("paths");
        int checked = 0;
        for (Iterator<String> it = paths.fieldNames(); it.hasNext();) {
            String path = it.next();
            JsonNode operations = paths.get(path);
            for (String verb : CONTRACT_VERBS) {
                JsonNode operation = operations.get(verb);
                if (operation == null) {
                    continue;
                }
                checked++;
                JsonNode operationId = operation.get("operationId");
                assertNotNull(operationId, verb.toUpperCase() + " " + path + " carries no operationId, so openapi-typescript cannot name it");
                assertTrue(!operationId.asText().isBlank(),
                        verb.toUpperCase() + " " + path + " carries a blank operationId");
            }
        }
        assertEquals(operationsNamedByTheContract(readContract()).size(), checked,
                "walking the contract's paths and counting its operations give different numbers");
    }

    @Test
    void theGeneratedTypeScriptHalfStillCarriesOneOperationsReferencePerContractOperation() throws Exception {
        int contractOperations = operationsNamedByTheContract(readContract()).size();

        String text = Files.readString(firstExisting(GENERATED_TYPES_CANDIDATES), StandardCharsets.UTF_8);
        int references = countOccurrences(text, "operations[\"");

        assertEquals(contractOperations, references,
                "the generated TypeScript file at " + GENERATED_TYPES_CANDIDATES.get(0) + " carries " + references
                        + " operations[\"...\"] references against " + contractOperations
                        + " operations in the contract -- regenerate it with 'npm run gen:api' in frontend/notenode-app");
        assertTrue(text.contains("auto-generated by openapi-typescript"),
                "the file at " + GENERATED_TYPES_CANDIDATES.get(0) + " no longer says it was auto-generated, which means it is being hand-edited");
    }

    // ---- the code side ------------------------------------------------------------------------------

    private Set<String> operationsDeclaredByTheControllers() throws ClassNotFoundException {
        ClassPathScanningCandidateComponentProvider scanner = new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AnnotationTypeFilter(RestController.class));

        Set<String> operations = new LinkedHashSet<>();
        for (var candidate : scanner.findCandidateComponents("com.notenode.backend")) {
            Class<?> controller = Class.forName(candidate.getBeanClassName(), false,
                    Thread.currentThread().getContextClassLoader());
            if (!isShippedMainClass(controller)) {
                continue;
            }
            String[] prefixes = prefixesOf(controller);
            for (Method method : controller.getDeclaredMethods()) {
                RequestMapping mapping = AnnotatedElementUtils.findMergedAnnotation(method, RequestMapping.class);
                if (mapping == null) {
                    continue;
                }
                List<RequestMethod> verbs = mapping.method().length == 0 ? CODE_VERBS : List.of(mapping.method());
                String[] paths = mapping.value().length == 0 ? new String[] { "" } : mapping.value();
                for (RequestMethod verb : verbs) {
                    if (!CODE_VERBS.contains(verb)) {
                        continue;
                    }
                    for (String prefix : prefixes) {
                        for (String path : paths) {
                            operations.add(verb.name() + " " + normalise(prefix + "/" + path));
                        }
                    }
                }
            }
        }
        return operations;
    }

    /**
     * WHY THIS FILTER EXISTS, AND WHAT IT MEASURED. The first take of this scan answered 50 operations against the
     * contract's 39, and the 11 extras were `GET /bare`, `GET /status`, `GET /headers`, `POST /verb` and seven more
     * like them: they are NOT routes this application ships. They are the scaffold controllers written INSIDE
     * `src/test/java/com/notenode/backend/scratch/HandlerArgsProbeTest.java` (its own `@RestController` classes at
     * lines 80 and 128, with a `@RestControllerAdvice` at 141), and the scanner sees them because
     * `target/test-classes` is on the classpath a test run uses. The guard therefore reads only the classes that
     * compiled into `target/classes` -- the shipped application -- and a test scaffold annotated with
     * `@RestController` cannot enter the comparison at all.
     */
    private boolean isShippedMainClass(Class<?> controller) {
        var codeSource = controller.getProtectionDomain().getCodeSource();
        return codeSource != null && !codeSource.getLocation().getPath().contains("test-classes");
    }

    private String[] prefixesOf(Class<?> controller) {
        RequestMapping mapping = AnnotatedElementUtils.findMergedAnnotation(controller, RequestMapping.class);
        if (mapping == null || mapping.value().length == 0) {
            return new String[] { "" };
        }
        return mapping.value();
    }

    @Test
    void everyContractSchemaThatNamesAClassOfThisApplicationCarriesThatClassOwnFieldNames() throws Exception {
        JsonNode schemas = readContract().get("components").get("schemas");
        Map<String, Class<?>> appClasses = classesOfThisApplication();

        Set<String> compared = new TreeSet<>();
        Set<String> frameworkShapes = new TreeSet<>();
        Set<String> mismatched = new TreeSet<>();

        for (Iterator<String> it = schemas.fieldNames(); it.hasNext();) {
            String schemaName = it.next();
            JsonNode schema = schemas.get(schemaName);
            Set<String> contractProps = new TreeSet<>();
            JsonNode properties = schema.get("properties");
            if (properties != null) {
                for (Iterator<String> f = properties.fieldNames(); f.hasNext();) {
                    contractProps.add(f.next());
                }
            }

            Class<?> appClass = appClasses.get(schemaName);
            if (appClass == null) {
                frameworkShapes.add(schemaName);
                continue;
            }

            Set<String> classFields = new TreeSet<>();
            for (java.lang.reflect.Field field : appClass.getDeclaredFields()) {
                if (java.lang.reflect.Modifier.isStatic(field.getModifiers()) || field.isSynthetic()) {
                    continue;
                }
                classFields.add(field.getName());
            }
            compared.add(schemaName);
            if (!contractProps.equals(classFields)) {
                mismatched.add(schemaName + ": IN THE CONTRACT AND NOT IN THE CLASS "
                        + new TreeSet<>(comparing(contractProps, classFields)) + ", IN THE CLASS AND NOT IN THE CONTRACT "
                        + new TreeSet<>(comparing(classFields, contractProps)));
            }
        }

        assertTrue(compared.size() >= 16,
                "the schema-to-class comparison found only " + compared.size() + " schemas that name a class of this"
                        + " application; the baseline measured at this act is 16 (the 15 whose fields matched and"
                        + " UserIdentityResponse, a record)");
        assertEquals(new TreeSet<>(), mismatched,
                "a schema and the class it names no longer carry the same member names -- " + mismatched);
        for (String frameworkShape : frameworkShapes) {
            assertTrue(frameworkShape.startsWith("Page") || frameworkShape.equals("Pageable")
                            || frameworkShape.equals("PageableObject") || frameworkShape.equals("SortObject"),
                    "the contract schema '" + frameworkShape + "' names no class of this application and is not one of"
                            + " the Spring page shapes the contract carries today (Page*, Pageable, PageableObject,"
                            + " SortObject) -- 11 such schemas were measured at this act, so this one is new and must"
                            + " be named on purpose");
        }
    }

    /** The application's own classes, by simple name, read from `target/classes` only (test scaffolds stay out). */
    private Map<String, Class<?>> classesOfThisApplication() throws ClassNotFoundException {
        ClassPathScanningCandidateComponentProvider scanner = new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AssignableTypeFilter(Object.class));
        Map<String, Class<?>> byName = new TreeMap<>();
        for (var candidate : scanner.findCandidateComponents("com.notenode.backend")) {
            Class<?> found = Class.forName(candidate.getBeanClassName(), false,
                    Thread.currentThread().getContextClassLoader());
            if (!isShippedMainClass(found)) {
                continue;
            }
            byName.putIfAbsent(found.getSimpleName(), found);
        }
        return byName;
    }

    private Set<String> comparing(Set<String> left, Set<String> right) {
        Set<String> difference = new TreeSet<>(left);
        difference.removeAll(right);
        return difference;
    }

    // ---- the contract side -------------------------------------------------------------------------

    private JsonNode readContract() throws Exception {
        return new ObjectMapper().readTree(Files.readAllBytes(firstExisting(CONTRACT_CANDIDATES)));
    }

    private Set<String> operationsNamedByTheContract(JsonNode contract) {
        Set<String> operations = new LinkedHashSet<>();
        JsonNode paths = contract.get("paths");
        for (Iterator<String> it = paths.fieldNames(); it.hasNext();) {
            String declaredPath = it.next();
            JsonNode operationsForPath = paths.get(declaredPath);
            String shape = normalise(declaredPath);
            for (String verb : CONTRACT_VERBS) {
                if (operationsForPath.get(verb) != null) {
                    operations.add(verb.toUpperCase() + " " + shape);
                }
            }
        }
        return operations;
    }

    // ---- the small helpers -------------------------------------------------------------------------

    /** Path-variable NAMES belong to the code and to springdoc and they are allowed to differ; their SHAPE is not. */
    private String normalise(String raw) {
        String value = ("/" + raw).replaceAll("/+", "/");
        value = value.replaceAll("\\{[^}]*\\}", "{}");
        if (value.length() > 1 && value.endsWith("/")) {
            value = value.substring(0, value.length() - 1);
        }
        return value;
    }

    private Path firstExisting(List<Path> candidates) {
        for (Path candidate : candidates) {
            if (Files.exists(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("none of " + candidates + " exists -- the file is missing from the tree");
    }

    private int countOccurrences(String haystack, String needle) {
        int count = 0;
        int at = haystack.indexOf(needle);
        while (at >= 0) {
            count++;
            at = haystack.indexOf(needle, at + needle.length());
        }
        return count;
    }
}
