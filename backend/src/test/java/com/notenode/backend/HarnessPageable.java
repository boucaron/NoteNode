package com.notenode.backend;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the paged-request half of the mocked test harness.
 *
 * WHY THIS EXISTS. The controller tests in this repository run MockMvcBuilders.standaloneSetup - no application
 * context, no Boot auto-configuration. Spring Data's resolver that turns `page` and `size` in a URL into a `Pageable`
 * argument is installed by Boot's own auto-configuration (the one that also reads `spring.data.web.pageable.*` from
 * `application.yaml`), so a standalone harness does NOT have it. Left out, a handler that asks for a `Pageable` is handed
 * nothing and every paged path answers 500 for a reason that has nothing to do with the code under test. The resolver is
 * therefore put in by hand, here, once.
 *
 * WHY THE NUMBERS ARE READ OUT OF THE SHIPPED CONFIG FILE AND NOT WRITTEN HERE. The default page size and the cap are
 * one decision written in `backend/src/main/resources/application.yaml`. If a test hard-coded 50 and 200, the test would
 * keep passing after somebody changed the file, which is the kind of green that lies. These two constants read the two
 * lines out of the same file the running application reads, and PagedListsWiringTest asserts what they must say (50 and
 * 200). What still is NOT proven here, and is named where it is named: the running application resolves a request the
 * same way this harness does - that half belongs to the live probe of this piece.
 */
public final class HarnessPageable {

    /** The shipped default: the size a list answer has when the caller asks for none. */
    public static final int SHIPPED_DEFAULT_PAGE_SIZE = readNumber("default-page-size");

    /** The shipped ceiling: the most rows one response may carry, whatever a caller asks for. */
    public static final int SHIPPED_MAX_PAGE_SIZE = readNumber("max-page-size");

    private HarnessPageable() {
    }

    /**
     * The resolver a paged handler needs, configured with the shipped numbers.
     */
    public static PageableHandlerMethodArgumentResolver resolver() {
        PageableHandlerMethodArgumentResolver resolver = new PageableHandlerMethodArgumentResolver();
        resolver.setFallbackPageable(PageRequest.of(0, SHIPPED_DEFAULT_PAGE_SIZE));
        resolver.setMaxPageSize(SHIPPED_MAX_PAGE_SIZE);
        resolver.setOneIndexedParameters(false);
        return resolver;
    }

    /**
     * A page in the shape a repository read answers, built the way Spring Data JPA itself builds one.
     *
     * WHY NOT `new PageImpl<>(rows, pageable, total)`, and why not an assertion that pretends otherwise - both measured
     * on 2026-10-29 with a scratch probe over this stack's own Spring Data 4.1.1 (the readings are in this piece's record
     * file, and they surprised the person who wrote them):
     *
     *  - A page built with the THREE-argument constructor does not keep the total it was handed when its content says
     *    something else. One row asked for at page 2 of size 5 with a handed total of 9 answers totalElements 11 - the
     *    offset plus the rows that are really there. A page of two rows under a request of size 50 with a handed total of
     *    7 answers 2. The framework reads the content, not the number.
     *  - A page built with the ONE-argument constructor - no page request at all - cannot be written out by this
     *    application: the answer is 500 with "Failed to write request", the cause being
     *    HttpMessageNotWritableException caused by java.lang.UnsupportedOperationException. That fixture is therefore not
     *    usable here at all, and the empty answers this application really has to keep answering (`[]` today on
     *    `GET /notenodesHistory/{an id with no rows}`, a trash panel with nothing in it) are answered by the two shapes
     *    below, both measured 200.
     *
     * So a fixture here is shaped like a real page: when it carries as many rows as the page asked for, the count travels
     * with it (measured: five rows under `page 0 size 5` with a count of 9 answers totalElements 9, totalPages 2, last
     * false); when it carries FEWER rows than the page asked for, that content is itself proof there is no next page, and
     * the count is not consulted at all (measured: four rows under `page 1 size 5` answers last true). A test that hands
     * a number the content contradicts gets the content's answer, which is the right behaviour to know about rather than
     * to argue with.
     */
    public static <T> org.springframework.data.domain.Page<T> measuredPage(List<T> rows, int pageNumber, int pageSize,
            long totalRows) {
        return org.springframework.data.support.PageableExecutionUtils
                .getPage(rows, PageRequest.of(pageNumber, pageSize), () -> totalRows);
    }

    /** An empty page in the shape a read answers it: content with nothing in it, and the count that says why. */
    public static <T> org.springframework.data.domain.Page<T> measuredEmptyPage(int pageNumber, int pageSize, long totalRows) {
        return measuredPage(List.<T>of(), pageNumber, pageSize, totalRows);
    }

    /*
     * THE FIVE HARNESSSES THE PAGING TESTS USE, each the one its controller's own test file builds - the real controller,
     * its service mocked and injected through the field the shipped class declares, ApiProblemAdvice installed (which
     * standaloneSetup does not do on its own), and the paged-request resolver above. They live here so five test files do
     * not each re-write the same four lines and drift.
     */

    public static MockMvc noteMvc(com.notenode.backend.service.NoteService service) {
        com.notenode.backend.controller.NoteController controller = new com.notenode.backend.controller.NoteController();
        ReflectionTestUtils.setField(controller, "noteService", service);
        return mvcOf(controller);
    }

    public static MockMvc nodeMvc(com.notenode.backend.service.NoteNodeService service) {
        com.notenode.backend.controller.NoteNodeController controller = new com.notenode.backend.controller.NoteNodeController();
        ReflectionTestUtils.setField(controller, "noteNodeService", service);
        return mvcOf(controller);
    }

    public static MockMvc noteHistoryMvc(com.notenode.backend.service.NoteHistoryService service) {
        com.notenode.backend.controller.NoteHistoryController controller = new com.notenode.backend.controller.NoteHistoryController();
        ReflectionTestUtils.setField(controller, "noteHistoryService", service);
        return mvcOf(controller);
    }

    public static MockMvc nodeHistoryMvc(com.notenode.backend.service.NoteNodeHistoryService service) {
        com.notenode.backend.controller.NoteNodeHistoryController controller =
                new com.notenode.backend.controller.NoteNodeHistoryController();
        ReflectionTestUtils.setField(controller, "noteNodeHistoryService", service);
        return mvcOf(controller);
    }

    /**
     * The attachment controller as the LIST path needs it: only the note-attachment service is filled, because
     * `GET /attachments/list` reads nothing else. The upload paths of the same class keep their own harness in
     * NoteAttachmentControllerTest, where the storage mock, the bucket and the byte cap all have to travel in.
     */
    public static MockMvc attachmentMvc(com.notenode.backend.service.NoteAttachmentService service) {
        com.notenode.backend.controller.NoteAttachmentController controller =
                new com.notenode.backend.controller.NoteAttachmentController();
        ReflectionTestUtils.setField(controller, "noteAttachmentService", service);
        return mvcOf(controller);
    }

    private static MockMvc mvcOf(Object controller) {
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new com.notenode.backend.web.ApiProblemAdvice())
                .setCustomArgumentResolvers(resolver())
                .build();
    }

    private static int readNumber(String key) {
        try (InputStream in = HarnessPageable.class.getClassLoader().getResourceAsStream("application.yaml")) {
            if (in == null) {
                throw new IllegalStateException("application.yaml is not on the test classpath");
            }

            for (String line : new String(in.readAllBytes(), StandardCharsets.UTF_8).split("\n")) {
                String trimmed = line.trim();
                if (trimmed.startsWith(key + ":")) {
                    return Integer.parseInt(trimmed.substring(key.length() + 1).trim());
                }
            }
        } catch (IOException notReadable) {
            throw new IllegalStateException("application.yaml could not be read", notReadable);
        }

        throw new IllegalStateException("application.yaml carries no '" + key + "' line");
    }
}
