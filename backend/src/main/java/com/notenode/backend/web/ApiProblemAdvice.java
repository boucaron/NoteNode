package com.notenode.backend.web;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * P5.9 commit C1 - THE ONE ERROR SHAPE, as a class (ruling A, asked in logs/p5_f612_ask_p59_opening_error_contract.txt and
 * answered VERBATIM in logs/p5_f614_answer_item1_A_verbatim.txt: ONE RFC-9457 ProblemDetail with the standard fields,
 * {@code detail} user-visible, REPLACING the hand-written bodies on every path the rung moves).
 *
 * WHY THIS CLASS EXTENDS ResponseEntityExceptionHandler AND ADDS NOTHING YET (measured, not preferred):
 * the shipped spring-webmvc 7.0.9 already carries, on that base class, {@code @ExceptionHandler}-annotated
 * {@code handleMethodArgumentNotValid}, {@code handleMaxUploadSizeExceededException}, {@code handleErrorResponseException}
 * and {@code createProblemDetail} - measured with javap over the jar already in the local repo
 * (logs/p5_f622_recommendations_to_speed_up_p59.txt sec A measurement 4, raw reading
 * C:/msys64/tmp/p5_f622c_reeh.txt / p5_f622d_reeh_v.txt). That base class is NOT itself annotated as an advice in this
 * version (the same constant pool answers 0 for ControllerAdvice / RestControllerAdvice, its own exit 1), so the annotation
 * belongs here, on this subclass. One class instead of a hand-built resolver chain.
 *
 * WHY THERE ARE NO SELECTORS ON THE ANNOTATION - and this is the measurement that killed the alternative in rung P5.12:
 * ExceptionHandlerExceptionResolver looks up a controller-local @ExceptionHandler THROUGH the handler, and for a container
 * multipart refusal there IS no handler yet (DispatcherServlet.doDispatch runs checkMultipart at bytecode offset 22 and the
 * handler lookup at offset 40 - rung P5.12's measurement, re-read in logs/p5_f634 section 3b). With a null handler type,
 * HandlerTypePredicate.test returns TRUE IMMEDIATELY when the advice declares no selectors and never looks at the type at all
 * (javap, C:/msys64/tmp/p5_f622f_htp_c.txt), while a selector-bearing advice takes the failing path on a null type
 * (C:/msys64/tmp/p5_f622f_eher_c.txt, offsets 257-259). So a SCOPED advice was measured dead for exactly the case this
 * rung is about, and an UNSCOPED one is the shape the measurements allow. Adding a selector here would re-open a question
 * this phase already measured an answer to.
 *
 * WHY IT CAN REACH WHAT THE OLD HAND-WRITING COULD NOT (measured in logs/p5_f634 section 3c): WebMvcConfigurationSupport
 * builds the resolver chain in the order ExceptionHandlerExceptionResolver, then ResponseStatusExceptionResolver, then
 * DefaultHandlerExceptionResolver (javap offsets 1 / 151-166 / 179-183, C:/msys64/tmp/p5_f631a_wmcs.txt) - so the resolver
 * this advice rides is asked FIRST, while the one that answers today (DefaultHandlerExceptionResolver, whose
 * handleErrorResponse ends in {@code HttpServletResponse.sendError}) is asked LAST. Today a validation 400 answers with NO
 * content type and a 0-byte body and the reason stays in the server log (11 of the 16 probes in
 * logs/p5_f33_probe_400_shapes.txt); that is what this commit changes, and the reason is ruled client-visible
 * (logs/p5_f616_answer_items2to5_verbatim.txt, item 1b).
 *
 * WHAT THIS CLASS DOES NOT CLAIM, said here so no commit message can borrow it:
 *  - The container half is NOT proven and NOT claimed. Whether an advice is reached for the two container 413 shapes - the
 *    1100MB+ refusal that answered 413 with NO content type and 0 bytes, and the 1105MB envelope refusal that answered with
 *    Tomcat's own 447 B HTML page - is a BYTECODE result plus a log reading, not a live measurement
 *    (logs/p5_f634 section 2 and 3c). Proving it needs a shipped advice, ONE restart and the two oversize probes, and the
 *    restart and the uploads are the user's word alone. Nothing is live on the running process (3736 serves the classes it
 *    loaded at 14:17:31, before this class existed).
 *  - No number is available from the framework: Spring builds MaxUploadSizeExceededException with the long argument -1 when
 *    it converts a container parse failure (StandardMultipartHttpServletRequest.handleParseFailure, javap offsets 91-99,
 *    C:/msys64/tmp/p5_f632a_smhr.txt, and the word test that gates it at offsets 19-88). Any sentence naming a limit can
 *    only come from this app's own configuration.
 *  - The upload wordings are NOT changed by this commit. They move in commit C3 to the ruled S1 / T1 sentences
 *    (logs/p5_f620_answer_pair_S1_T1_verbatim.txt), together with the title ruled in logs/p5_f637 ("Upload refused").
 *  - The hand-written 404 / 409 / 500 bodies and /check-auth's 401 Map are NOT touched here either: they are C2, on the
 *    user's B1 ruling (logs/p5_f637_answer_A2_B1_verbatim.txt), and moving /check-auth moves a recorded probe line, which is
 *    DATA and owes the pair read.
 */
@RestControllerAdvice
public class ApiProblemAdvice extends ResponseEntityExceptionHandler {

    /**
     * P5.9 commit C1, the half the base class does NOT give this app (measured, not assumed): a scratch probe run against the
     * REAL NoteController with this advice installed by StandaloneMockMvcBuilder.setControllerAdvice answered 400 /
     * application/problem+json / {"detail":"Invalid request content.","instance":"/notes","status":400,"title":"Bad Request"}
     * - a standard shape whose detail says NOTHING about WHY (logs/p5_f645_scratch_probe.txt, its SCRATCH lines, the raw run
     * in the same file). The ruled requirement is the opposite: the validation REASON goes INTO the body the client sees
     * (logs/p5_f616_answer_items2to5_verbatim.txt, item 1b), because today 11 of the 16 harness probes answer 400 with no
     * content type and 0 bytes while the reason sits only in the server log (logs/p5_f33_probe_400_shapes.txt).
     *
     * So this override does exactly two things and nothing else: it puts the field reasons into {@code detail} (ruled
     * user-visible), and it adds the RFC-9457 open content property {@code errors} with the same reasons structured per field.
     * It is an OVERRIDE of the inherited handler, not a replacement of it: title, status and instance stay whatever the
     * shipped framework produced, because no ruling was given about them and inventing them is not this writing's call.
     *
     * WHAT IT DOES NOT DO: it does not touch the upload refusals (they move in C3 to the ruled S1 / T1 sentences), it does
     * not touch the hand-written 404 / 409 / 500 bodies or /check-auth (C2), and it changes nothing about a container-side
     * refusal, which this harness cannot even reproduce (StandaloneMockMvcBuilder answers ZERO for "multipart",
     * C:/msys64/tmp/p5_f622b_standalone.txt).
     */
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {

        ResponseEntity<Object> response = super.handleMethodArgumentNotValid(ex, headers, status, request);

        if (response.getBody() instanceof ProblemDetail problem) {
            List<Map<String, Object>> errors = new ArrayList<>();
            List<String> reasons = new ArrayList<>();
            for (FieldError error : ex.getBindingResult().getFieldErrors()) {
                // Insertion-ordered on purpose: a stable body is a testable body, and a client that shows this sentence
                // should see the fields in the order they were refused, not a hash order that changes between runs.
                Map<String, Object> entry = new LinkedHashMap<>();
                entry.put("field", error.getField());
                entry.put("rejected", error.getRejectedValue());
                entry.put("reason", error.getDefaultMessage());
                errors.add(entry);
                reasons.add(error.getField() + ": " + error.getDefaultMessage());
            }
            if (!reasons.isEmpty()) {
                problem.setDetail(String.join("; ", reasons));
            }
            problem.setProperty("errors", errors);
        }
        return response;
    }
}
