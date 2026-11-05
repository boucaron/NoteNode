package com.notenode.backend.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.ProblemDetail;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;

import com.notenode.backend.model.Note;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group G's first slice - the four branch halves of `web/ApiProblemAdvice` that no test of this repository
 * ever took.
 *
 * THE HALVES, from `C:/msys64/tmp/p7_r138_gap_per_line.txt`:
 *  - **135** `1 of 2` - the FALSE half of `response.getBody() instanceof ProblemDetail problem`.
 *  - **148** `1 of 2` - the `reasons.isEmpty()` half: a validation refusal that named NO field error.
 *  - **513** `2 of 6` - two halves of the bounded cause walk: the `hop < 16` half (a chain deeper than the bound) and
 *    the `cursor != cursor.getCause()` half (a cause that names ITSELF, which would otherwise spin the loop forever).
 *  - **514** `1 of 4` - a `java.sql.SQLException` in the chain that names NO SQL state.
 *
 * HOW THEY ARE DRIVEN, and why this file calls the handlers instead of riding a MockMvc request: the two halves about
 * the cause walk are about a CAUSE CHAIN no controller of this application can produce offline - a 17-deep wrapper
 * stack and a self-causing exception are not things this backend's code throws, and fabricating a controller to throw
 * them would be a second fabrication. `ApiProblemAdvice`'s own handlers are the shipped entry points (they are
 * `@ExceptionHandler`s; the framework calls them with the exception and a `WebRequest`, and this file supplies the two
 * values the framework does not hand a handler it reaches on its own - headers and status - exactly as the committed
 * rows of `NoteControllerTest` do). Everything here is a HAND-BUILT cause chain, named as such at each row.
 *
 * WHAT THIS FILE COULD NOT REACH, measured and named (the row for it below is the evidence, and the remainder is
 * written into `docs/LEFTOVERS-PLAN.md` section 14): the FALSE half of line **135**. `super.handleMethodArgumentNotValid`
 * in the shipped spring-webmvc builds a `ProblemDetail` and nothing else, so a `ResponseEntity` coming back from that
 * call always carries one - no input this class controls makes the `instanceof` answer false. The half stays open, and
 * the honest way to say that is a row that measures what the inherited call answers rather than a row that pretends
 * otherwise.
 */
class TheCauseWalkOfTheErrorAdviceAndARefusalThatNamedNoFieldAreWalkedOnceTest {

    private static final String RECORD_REFUSED_SENTENCE = "The record refused this write: nothing was changed.";

    private static WebRequest requestFor(String path) {
        return new ServletWebRequest(new MockHttpServletRequest("POST", path));
    }

    /** The four values the inherited handler wants; the shipped `@ExceptionHandler` supplies only two of them itself. */
    private static ResponseEntity<Object> handleValidation(ApiProblemAdvice advice,
            MethodArgumentNotValidException ex, HttpStatusCode status) {
        return advice.handleMethodArgumentNotValid(ex, new HttpHeaders(), status, requestFor("/notes"));
    }

    private static MethodArgumentNotValidException refusedWithoutNamingAField() throws Exception {
        Method writeMethod = RefusedShape.class.getDeclaredMethod("write", Note.class);
        BindingResult bindingResult = new BeanPropertyBindingResult(new Note(), "note");
        return new MethodArgumentNotValidException(new MethodParameter(writeMethod, 0), bindingResult);
    }

    @SuppressWarnings("unused")
    public static class RefusedShape {
        public static void write(Note note) {
            // A shape to hang a MethodParameter on. Never called.
        }
    }

    private static List<?> errorsOf(ProblemDetail problem) {
        Object errors = problem.getProperties().get("errors");
        assertInstanceOf(List.class, errors, "the open content property `errors` is a list on every refusal of this kind");
        return (List<?>) errors;
    }

    /**
     * LINE 148, THE EMPTY HALF: a `MethodArgumentNotValidException` whose binding result names NO field error. Every
     * committed row of this shape in `NoteControllerTest` refuses a blank or missing TITLE, so `reasons` was never
     * empty and `problem.setDetail(...)` on line 149 was the only answer ever taken. Here the refusal still carries
     * the framework's own `detail` - it is NOT overwritten with an empty string - and `errors` is an EMPTY list, which
     * is the shape this application sends when the request was refused for a reason no single field owns.
     */
    @Test
    void aValidationRefusalThatNamedNoFieldKeepsTheFrameworksOwnDetailAndCarriesAnEmptyErrorsList() throws Exception {
        ResponseEntity<Object> response = handleValidation(new ApiProblemAdvice(),
                refusedWithoutNamingAField(), HttpStatus.BAD_REQUEST);

        assertEquals(400, response.getStatusCode().value());
        ProblemDetail problem = assertInstanceOf(ProblemDetail.class, response.getBody());
        assertEquals(0, errorsOf(problem).size(), "no field was refused, so `errors` is empty and not absent");
        assertNotNull(problem.getDetail(),
                "line 148 answered TRUE for the empty list, so line 149 never ran and the detail is still the"
                        + " framework's own sentence");
        assertTrue(problem.getDetail().startsWith("Invalid"), "measured: the inherited handler's own detail is \""
                + problem.getDetail() + "\" - the framework's wording, not one this application wrote");
    }

    /**
     * LINE 135, THE HALF THIS FILE COULD NOT REACH, MEASURED. The inherited call is asked what it returns and it
     * answers a `ProblemDetail` - always - so the `instanceof` on line 135 cannot answer false for any input this
     * class controls. That is stated as a remainder in plan section 14, and this row is the measurement that says so.
     */
    @Test
    void theInheritedValidationHandlerAlwaysHandsBackAProblemDetailWhichIsWhyTheFalseHalfOfLine135StaysOpen()
            throws Exception {
        ResponseEntity<Object> response = handleValidation(new ApiProblemAdvice(),
                refusedWithoutNamingAField(), HttpStatus.BAD_REQUEST);

        assertInstanceOf(ProblemDetail.class, response.getBody(),
                "REMAINDER, MEASURED: line 135's false half needs a body that is NOT a ProblemDetail, and the shipped"
                        + " spring-webmvc handler this class calls builds a ProblemDetail for every input it accepts"
                        + " - so this writing leaves the half open and names it instead of inventing a way round it");
    }

    /**
     * LINE 513, THE `hop < 16` HALF. A chain SEVENTEEN links deep with the `SQLException` at the very end of it: the
     * walk stops at the bound (sixteen hops, the comment on line 506 names why) and never reaches the state, so the
     * handler answers its unnamed fallback - 500 and "The record refused this write: nothing was changed." A chain
     * this deep is not something this backend produces; it is built here to prove the bound is real and that hitting
     * it answers safely rather than spinning.
     */
    @Test
    void aCauseChainDeeperThanTheBoundIsStoppedAtTheBoundAndAnswersTheUnnamedFallback() {
        java.sql.SQLException buried = new java.sql.SQLException("buried below the bound", "23505");
        Throwable chain = buried;
        for (int layer = 0; layer < 17; layer++) {
            final Throwable inner = chain;
            chain = new RuntimeException("wrapper layer " + layer, inner);
        }

        ResponseEntity<Object> response = new ApiProblemAdvice()
                .handleDataIntegrityViolation(
                        new org.springframework.dao.DataIntegrityViolationException("wrapper", chain),
                        requestFor("/notes"));

        assertEquals(500, response.getStatusCode().value(),
                "the state was never reached, so this handler answers the one sentence it uses for a refusal it has"
                        + " never seen");
        ProblemDetail problem = assertInstanceOf(ProblemDetail.class, response.getBody());
        assertEquals(RECORD_REFUSED_SENTENCE, problem.getDetail());
    }

    /**
     * LINE 513, THE `cursor != cursor.getCause()` HALF. An exception whose cause is ITSELF. Java's own
     * `initCause` refuses self-causation (`"A Throwable cannot cause itself"` - measured in the first draft of this
     * row, which called `initCause(this)` and the run answered `IllegalArgumentException: Self-causation not
     * permitted`), so the loop's own guard exists for a chain that can only be built by overriding `getCause()` -
     * which is what this row does, and which a driver or a badly written wrapper could produce where this test cannot.
     * The shipped guard stops the walk at the first hop instead of spinning forever, and the answer is the same
     * unnamed fallback.
     */
    @Test
    void aCauseThatNamesItselfStopsTheWalkAtOnceInsteadOfSpinningIt() {
        SelfCausing selfCausing = new SelfCausing();

        ResponseEntity<Object> response = new ApiProblemAdvice()
                .handleDataIntegrityViolation(
                        new org.springframework.dao.DataIntegrityViolationException("wrapper", selfCausing),
                        requestFor("/notes"));

        assertEquals(500, response.getStatusCode().value());
        ProblemDetail problem = assertInstanceOf(ProblemDetail.class, response.getBody());
        assertEquals(RECORD_REFUSED_SENTENCE, problem.getDetail(),
                "no state was found - the walk refused to follow a cause that was the cursor itself");
    }

    /** A cause that is its own cause. Built by overriding `getCause`, because `initCause(this)` is refused. */
    private static final class SelfCausing extends RuntimeException {
        SelfCausing() {
            super("an exception that names itself as its cause");
        }

        @Override
        public synchronized Throwable getCause() {
            return this;
        }
    }

    /**
     * LINE 514, THE `getSQLState() == null` HALF. A real `java.sql.SQLException` in the chain that names NO state -
     * the shape the comment on line 509-510 calls out ("A `null` SQL state (a driver naming none ...) answers `null`
     * here and lands in the 500 sentence"). The contrast is pinned in the same row: a state of `23505` in the same
     * position answers 409 with the unique-value sentence, so what differs is the STATE and not the depth of the chain.
     */
    @Test
    void aStatelessSQLExceptionInTheChainAnswersTheFallbackWhileAStateNamedOneIsRefusedWithItsOwnSentence() {
        java.sql.SQLException noState = new java.sql.SQLException("a driver that named no state");
        noState.setNextException(new java.sql.SQLException("next in the chain", "23505"));

        ResponseEntity<Object> unnamed = new ApiProblemAdvice().handleDataIntegrityViolation(
                new org.springframework.dao.DataIntegrityViolationException("wrapper", noState), requestFor("/notes"));
        assertEquals(500, unnamed.getStatusCode().value());
        assertEquals(RECORD_REFUSED_SENTENCE,
                assertInstanceOf(ProblemDetail.class, unnamed.getBody()).getDetail());

        java.sql.SQLException withState = new java.sql.SQLException("a value this table already holds", "23505");
        ResponseEntity<Object> taken = new ApiProblemAdvice().handleDataIntegrityViolation(
                new org.springframework.dao.DataIntegrityViolationException("wrapper", withState), requestFor("/notes"));
        assertEquals(409, taken.getStatusCode().value(),
                "the same walk, one hop shorter, with a state it could read - the refusal the map names");
        assertEquals("The value this write names is one the record already holds: the write was refused.",
                assertInstanceOf(ProblemDetail.class, taken.getBody()).getDetail(),
                "the sentence line 415-416's constant builds; spelled here so a change to it is a change someone"
                        + " notices");
    }

    /** The walk is a static helper of this class; the handlers above are its only shipped callers, so the row uses them. */
    @Test
    void anEmptyCauseChainIsWalkedOnceAndAnswersNothing() {
        List<String> states = new ArrayList<>();
        for (Throwable plain : List.of(new RuntimeException("no cause at all"))) {
            ResponseEntity<Object> response = new ApiProblemAdvice().handleDataIntegrityViolation(
                    new org.springframework.dao.DataIntegrityViolationException("wrapper", plain), requestFor("/notes"));
            states.add(assertInstanceOf(ProblemDetail.class, response.getBody()).getDetail());
        }
        assertEquals(List.of(RECORD_REFUSED_SENTENCE), states,
                "a chain of one, naming no SQLException, is the plainest version of the same fallback");
    }
}
