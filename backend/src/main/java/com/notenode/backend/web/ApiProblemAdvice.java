package com.notenode.backend.web;

import java.net.URI;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import com.notenode.backend.exception.DuplicateNoteTitleException;
import com.notenode.backend.exception.DuplicateTagNameException;
import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.InvalidTagValueException;
import com.notenode.backend.exception.TagCapExceededException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.NoteAlreadyExistsException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.service.OwnershipGuard;

import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataIntegrityViolationException;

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
 *  ~~The hand-written 404 / 409 / 500 bodies and /check-auth's 401 Map are NOT touched here either: they are C2, on the
 *    user's B1 ruling (logs/p5_f637_answer_A2_B1_verbatim.txt), and moving /check-auth moves a recorded probe line, which is
 *    DATA and owes the pair read.~~ **BEHIND THE FACTS at commit C2 of this rung and MARKED here, not retyped (G40 / G50):
 *    C2 is exactly those lines, and the handler for {@link UnauthorizedException} now stands in this class. What still
 *    stands as written: /check-auth's recorded probe line MOVES, that move IS DATA (G27 / G55 / G56), and it is proved off
 *    SAVED BODIES and hashes - never off a probe line.**
 *
 * WHAT C2 ADDS TO THIS CLASS, and the measurement that decided its shape (not a preference): a scratch probe run with THIS
 * advice installed showed that {@code UnauthorizedException} is mapped by NOTHING - an unmapped throw of it leaves the
 * harness as {@code jakarta.servlet.ServletException: Request processing failed: ...UnauthorizedException} with NO body at
 * all (C:/msys64/tmp/p5_f658b_scratch_run2.txt, the SCRATCH D and SCRATCH E lines) - which is the measured half of why
 * ruling 4, "USE" (logs/p5_f616_answer_items2to5_verbatim.txt), needs a MAPPING and not only a call site. The same probe
 * measured the shape the shipped framework produces for a {@code ResponseStatusException} under this advice: 404 /
 * application/problem+json /
 * {@code {"detail":"Note with ID 1f5c5d2c not found or could not be updated.","instance":"/scratch/rse","status":404,"title":"Not Found"}},
 * and the same four fields at 400 / 409 / 401 / 500, with {@code title} taken from the framework's own reason phrase
 * ("Bad Request", "Conflict", "Unauthorized", "Internal Server Error") and NO {@code type} property written
 * (C:/msys64/tmp/p5_f658b_scratch_run2.txt, SCRATCH A to E). So this class does NOT hand-build a ProblemDetail for the
 * paths C2 folds: it delegates to the inherited {@code handleErrorResponseException} with a shipped
 * {@code ResponseStatusException} - javap: {@code ResponseStatusException extends
 * org.springframework.web.ErrorResponseException} (C:/msys64/tmp/p5_f657c_rse.txt, javap exit 0; {@code
 * ErrorResponseException} lives in {@code org.springframework.web} and NOT in {@code org.springframework.web.server} -
 * the first take asked the wrong package and answered "Error: class not found" on its own exit 1, kept in
 * C:/msys64/tmp/p5_f657d_eree.txt, G36 / G50) - because hand-building one would mean inventing {@code title} and
 * {@code instance}, and {@code WebRequest} in 7.0.9 writes no {@code getPath()} (javap exit 0,
 * C:/msys64/tmp/p5_f657e_webrequest.txt: the {@code getPath} pattern answers 0 on its own exit 1). The framework supplies
 * both; inventing them is not this writing's call - the same rule that left title, status and instance alone in C1.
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

    /**
     * NEW 24 Nov 2026, Boot 4.2.0 (docs/SPRINGBOOT-42-MIGRATION-PLAN.md section 11, the owner's word verbatim:
     * "fix it that it works"). THE ONE LINE THAT MAKES THE BUMP LAND, and it is a mirror, not an invention.
     *
     * WHAT MOVED. Framework 7.1.0 stopped writing {@code instance} into a refusal body. It is not a signature change
     * and it is not a Jackson change: {@code org.springframework.http.ProblemDetail} is the SAME 6198 bytes in
     * spring-web-7.0.10 and spring-web-7.1.0 (SHA-256 d8f67419973d7e9ea3f7891d6a4787b8c8ccc21adc14fe16c2f299a4baa48420
     * in both), and so is the Jackson mixin. What disappeared is one step inside the two return-value handlers:
     * {@code grep -rl 'setInstance'} answers 2 classes in spring-webmvc-7.0.10 ({@code HttpEntityMethodProcessor},
     * {@code RequestResponseBodyMethodProcessor}) and 0 in spring-webmvc-7.1.0. {@code javap -c -p} reads the 7.0.10
     * step whole, in order: {@code 136 ProblemDetail.getInstance()}, {@code 139 ifnonnull} (skip when the body already
     * carries one), {@code 147 HttpServletRequest.getRequestURI()}, {@code 152 java.net.URI.create(...)},
     * {@code 161 ProblemDetail.setInstance(...)}. This application built 0 of those bodies, so it inherited the stamp.
     *
     * WHY HERE, AT THIS METHOD. Every refusal this class answers travels through the inherited
     * {@code handleErrorResponseException -> handleExceptionInternal -> createResponseEntity} funnel (15 such
     * delegations today, plus every handler this class does NOT override - the 405, the validation 400, the 415), so
     * this one override reaches all of them and 0 other file. {@code handleExceptionInternal} is {@code protected} and
     * NOT final in 7.1.0 (javap flags {@code ACC_PROTECTED}), which is what makes it openable at all. It reaches 0
     * refusal this app writes itself: {@code NotAuthorizedAccessDeniedHandler} writes through its own converter and
     * {@code NoteAttachmentController.uploadRefusalProblem} hands over a finished {@code ProblemDetail}, and both kept
     * the member at 4.2.0 unchanged - measured, docs/SPRINGBOOT-42-MIGRATION-PLAN.md section 10.4.
     *
     * WHAT 0 OF THIS INVENTS: the value is the request URI, the write happens only when the body carries no
     * {@code instance} yet, and the guard order mirrors the deleted step byte for byte. The one carried exposure is
     * the one 7.0.10 had too: {@code URI.create} is handed the raw {@code getRequestURI()} and throws on a URI it
     * cannot parse. 0 media type, 0 status, 0 title and 0 detail is touched here.
     */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {

        ResponseEntity<Object> response = super.handleExceptionInternal(ex, body, headers, status, request);

        // response is null on the shipped path where the response is already committed - see the 7.1.0 body of
        // handleExceptionInternal, which returns aconst_null there. 0 stamp on a null body, 0 stamp on a body that
        // already names its instance.
        if (response != null && response.getBody() instanceof ProblemDetail problem && problem.getInstance() == null
                && request instanceof ServletWebRequest servletWebRequest) {
            problem.setInstance(URI.create(servletWebRequest.getRequest().getRequestURI()));
        }
        return response;
    }

    /**
     * P5.9 commit C2 - the mapping ruling item 4 asked for ("4. USE", logs/p5_f616_answer_items2to5_verbatim.txt).
     *
     * {@link UnauthorizedException} has lived in this codebase with ZERO call sites and ZERO catches since P1 (its own
     * header says so, and logs/p5_f611 sec 1 measured it: three grep hits, all of them the class itself plus one comment
     * in RootNodeUndeletableException; "new UnauthorizedException" answers 0 lines on its own exit 1). Measured with this
     * advice installed and NO mapping, a throw of it is answered by NOTHING - the harness gets
     * {@code jakarta.servlet.ServletException: Request processing failed: ...UnauthorizedException} and no body
     * (C:/msys64/tmp/p5_f658b_scratch_run2.txt, SCRATCH D). "USE" therefore needs TWO things: a call site (AuthController
     * throws it now, on the user's B1 ruling, logs/p5_f637_answer_A2_B1_verbatim.txt) and this mapping.
     *
     * WHAT THE ANSWER LOOKS LIKE, measured before it was written and pinned by AuthControllerTest afterwards: 401 /
     * application/problem+json / {@code {"detail":"User is not authenticated - no such auth","instance":"/check-auth",
     * "status":401,"title":"Unauthorized"}} - {@code detail} carrying the SAME sentence this endpoint wrote by hand for
     * the whole phase (no wording invented here: C2 folds SHAPE, it does not rewrite sentences; the two sentences C2 is
     * allowed to leave alone are named in its message), {@code instance} the refused path, {@code title} the framework's
     * own reason phrase, and no {@code type} property - byte for byte the shape SCRATCH E measured and the shape every
     * other C2 path now answers.
     *
     * THE SIGNATURE BELOW IS A MEASUREMENT AND NOT A TASTE (G36 / G50). The FIRST take of this handler carried
     * {@code HttpHeaders headers, HttpStatusCode status}, exactly like every handler of the base class, and the suite
     * answered exit 1 with TWO errors: {@code ExceptionHandlerExceptionResolver} logged "Failure in @ExceptionHandler
     * com.notenode.backend.web.ApiProblemAdvice#handleUnauthorizedRequest(UnauthorizedException, HttpHeaders,
     * HttpStatusCode, WebRequest)" / {@code IllegalStateException: Could not resolve parameter [1] ... No suitable
     * resolver}, and the throw escaped as {@code jakarta.servlet.ServletException: Request processing failed: ...
     * UnauthorizedException} with NO body at all - byte for byte what an UNMAPPED throw does (C:/msys64/tmp/
     * p5_f662c_test_run_c2_take2.txt, kept). A scratch probe then measured which side of the line that is (C:/msys64/tmp/
     * p5_f665b_scratch_c2b_run2.txt, exit 0, two tests): a handler for THIS exception WITHOUT those two parameters,
     * declared on its own {@code @RestControllerAdvice}, is invoked and answers 401 /
     * {@code application/problem+json} / 116 B /
     * {@code {"detail":"User is not authenticated - no such auth","instance":"/scratch/u401","status":401,"title":"Unauthorized"}},
     * while the SAME handler WITH them, on a class of the probe's own, fails with the very same "Could not resolve
     * parameter [1] ... No suitable resolver" (C:/msys64/tmp/p5_f665b_scratch_c2b_run2.txt line 35-36). What the
     * harness supplies to an {@code @ExceptionHandler} it reaches on its own is the exception and its causes
     * (javap over InvocableHandlerMethod, C:/msys64/tmp/p5_f664b_ihm.txt: {@code findProvidedArgument} first, then
     * {@code resolvers.supportsParameter}, and if neither matches {@code "No suitable resolver"}), and the resolvers
     * {@code ExceptionHandlerExceptionResolver.getDefaultArgumentResolvers()} builds - SessionAttribute,
     * RequestAttribute, ServletRequest, ServletResponse, RedirectAttributes, ModelMethodProcessor, custom, Principal -
     * reference {@code HttpHeaders} ZERO times in the four shipped ones (binary grep -c 0 on each extracted class,
     * C:/msys64/tmp/p5_f664x). The inherited handlers of the base class DO take those two parameters and DO run green
     * (C1's override, logs/p5_f652_gate6_c1_green.txt: "Failure in @ExceptionHandler" answers 0 on its own exit 1) - WHY
     * those two paths are treated differently is NOT determined here, and this class does not explain it (measured,
     * not explained: the same standing hole as the two container 413 shapes). What the measurements DO decide is the
     * signature: this handler keeps {@code WebRequest} - measured as RESOLVABLE, because the probe's handler declared with
     * exactly {@code (UnauthorizedException, WebRequest)} on its own annotated advice ran and answered 401 / 116 B - while
     * WHICH resolver supplies it is NOT named here and naming one would be a guess: a reading over the same extracted
     * shipped classes (logs/p5_f669f_eher_resolver_webrequest_binary_counts.txt) counts constant-pool references to
     * {@code WebRequest} across the candidate resolvers (ServletRequestMethodArgumentResolver 6,
     * ServletResponseMethodArgumentResolver 5, SessionAttributeMethodArgumentResolver 2,
     * RequestAttributeMethodArgumentResolver 2, PrincipalMethodArgumentResolver 3, RedirectAttributesMethodArgumentResolver
     * 3, ModelMethodProcessor 3, InvocableHandlerMethod 3) and every one of them answers {@code HttpHeaders} 0 - a
     * constant-pool reference is a reading and not a resolution. What is supplied by hand instead of being asked for is the
     * pair this method cannot be given: a FRESH empty {@code HttpHeaders} plus {@code HttpStatus.UNAUTHORIZED} - the two
     * arguments it cannot be given, supplied by hand instead of being asked for.
     */
    @ExceptionHandler(UnauthorizedException.class)
    protected ResponseEntity<Object> handleUnauthorizedRequest(UnauthorizedException ex, WebRequest request) {
        // The 401 half of item 4, carried by the shipped framework's own route rather than by a hand-built body: a
        // ResponseStatusException IS an ErrorResponseException in 7.0.9 (C:/msys64/tmp/p5_f657c_rse.txt), and the
        // inherited handler below is what the measured probes went through. The cause is kept, so nothing about the
        // refusal is lost between the throw site and the answer. headers / status are NOT parameters of this method -
        // see the measurement above; a fresh empty HttpHeaders changes no byte of the body the probe printed.
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.UNAUTHORIZED, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.UNAUTHORIZED, request);
    }

    /**
     * P5.9 commit C4 - the mapping that stops a storage failure being answered as absence.
     *
     * MEASURED BEFORE IT WAS WRITTEN, and it is the same measurement C2 made for {@link UnauthorizedException}: with this
     * advice installed and NO mapping for {@link StorageFailureException}, the harness answered {@code jakarta.servlet.
     * ServletException: Request processing failed: ...StorageFailureException: An error occurred while deleting note with ID
     * 66666666-...} with NO body at all (logs/p5_f692_gate6_c4_red.txt, the error line of the first run of the new pin).
     * An unmapped throw is not a 500, it is a crash with no answer.
     *
     * THE SIGNATURE IS THE ONE C2 MEASURED, not a copy of the base class's: a handler the resolver reaches on its own is
     * given the exception and its causes and NOT {@code HttpHeaders} / {@code HttpStatusCode} (C2's "Could not resolve
     * parameter [1] ... No suitable resolver" run, logs/p5_f662c_test_run_c2_take2.txt, and the probe that isolated it,
     * C:/msys64/tmp/p5_f665b_scratch_c2b_run2.txt). So those two arguments are supplied by hand here, exactly as the 401
     * handler above supplies them, and {@code WebRequest} - measured resolvable - is the only framework argument taken.
     *
     * WHAT THIS HANDLER DOES NOT DO: it does not invent a sentence. {@code detail} carries the message the throwing site
     * wrote, byte for byte, and the cause is kept in the {@code ResponseStatusException} so nothing is lost between the
     * storage and the answer. WHY 500 and not 404 is argued in StorageFailureException's own header: nothing about the
     * request was wrong, the server could not carry it out. That status is this writing's choice inside ruling A's shape
     * and it is openable by the user with one word.
     */
    @ExceptionHandler(StorageFailureException.class)
    protected ResponseEntity<Object> handleStorageFailure(StorageFailureException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.INTERNAL_SERVER_ERROR, request);
    }

    /**
     * NEW 2026-10-25 - the mapping for a create that names an identifier the database does not have, so that the refusal
     * answers 400 in this application's one error shape instead of falling through to the shape kept for failures this
     * app does not know about.
     *
     * The signature is the one the two handlers above already use for a handler this resolver reaches on its own: the
     * exception and {@code WebRequest} are taken as arguments, and the two the framework does not supply to such a
     * handler - the headers and the status - are handed over by hand. {@code detail} carries the refusing site's own
     * sentence verbatim; nothing is invented here, and the status lives on the throw site's choice, named in
     * {@link UnknownIdentifierException}.
     */
    @ExceptionHandler(UnknownIdentifierException.class)
    protected ResponseEntity<Object> handleUnknownIdentifier(UnknownIdentifierException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.BAD_REQUEST, request);
    }

    /**
     * NEW 2026-10-29 at P5.6 (docs/P5-PLAN.md item 24, your word "ii"): the mapping for a CREATE that names an
     * identifier the database already has - the half of `POST /notes` that used to be a silent overwrite and is now a
     * refusal. 409 is your choice, named in {@link NoteAlreadyExistsException}; the sentence in `detail` is the
     * refusing site's own, carried verbatim, exactly as the handler above carries the sentence of its twin.
     *
     * The signature is the same one this class already uses for a handler the resolver reaches on its own: the exception
     * and {@code WebRequest} as arguments, and the two values the framework does not hand to such a handler - the headers
     * and the status - supplied by hand. Section 3 of docs/P5-PLAN.md names why no handler of this class may ask for a
     * response header or a status code, and nothing here does.
     */
    @ExceptionHandler(NoteAlreadyExistsException.class)
    protected ResponseEntity<Object> handleNoteAlreadyExists(NoteAlreadyExistsException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.CONFLICT, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.CONFLICT, request);
    }

    /**
     * NEW 2026-10-30 at P5.7 (docs/P5-PLAN.md section 6 row 5, your word "ok" on the refusal and your answer "all of
     * them" on which writes carry it): the mapping of the second writer. A write named a counter, the counter is not the
     * one the row carries, and nothing was written. 409 is the status the piece's twin refusal already uses, and the
     * sentence in `detail` is the refusing site's own, built in one place by {@code service/RevisionGuard} - this handler
     * invents nothing, exactly as the four above it invent nothing.
     *
     * The signature is the one this class has used for a handler the resolver reaches on its own since C2: the exception
     * and {@code WebRequest} as arguments, the headers and the status supplied by hand.
     */
    @ExceptionHandler(StaleRevisionException.class)
    protected ResponseEntity<Object> handleStaleRevision(StaleRevisionException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.CONFLICT, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.CONFLICT, request);
    }

    /**
     * NEW 2026-10-30 at P5.7: the mapping of the OTHER refusal of the same piece - a guarded write that named no counter
     * at all. 400, because nothing about the data is in conflict and the request itself is the thing that cannot be
     * judged; the twin at 409 above is the one that says the data moved. The pair is spelled out on
     * {@code exception/MissingRevisionException} and on {@code service/RevisionGuard}, and this file's job is only to put
     * both in the one {@code application/problem+json} shape every failure of this application already answers with.
     */
    @ExceptionHandler(MissingRevisionException.class)
    protected ResponseEntity<Object> handleMissingRevision(MissingRevisionException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.BAD_REQUEST, request);
    }

    /**
     * NEW 2026-10-31 (your word "a" on the duplicate-title ruling of 2026-10-31, the last open ask of item 26 -
     * docs/P5-ITEM26-STOP-20261031-1755.md "WHAT REMAINS" item 1): the mapping of the title rule, for BOTH addresses
     * it lands on (`POST /notes` and `PATCH /notes/{noteId}/rename`). 409 because the request is well formed and the
     * data is what it conflicts with - the same reasoning this class already gives for the marked move destination and
     * for the second writer. The sentence in `detail` is the refusing site's own, built once in
     * {@code service/TitleGuard} and carried verbatim, exactly as the five handlers above carry theirs: this handler
     * invents nothing.
     *
     * The signature is the one this class has used for a handler the resolver reaches on its own since C2: the
     * exception and {@code WebRequest} as arguments, the headers and the status supplied by hand.
     */
    @ExceptionHandler(DuplicateNoteTitleException.class)
    protected ResponseEntity<Object> handleDuplicateNoteTitle(DuplicateNoteTitleException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.CONFLICT, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.CONFLICT, request);
    }

    /**
     * NEW 2026-11-01 at P5.1 row 5 commit 5 (docs/P5.1-PLAN.md section 3.7 Q2, your word "All recommended"): the mapping
     * of the ownership refusal - a caller reached a row that EXISTS and is not theirs. 403 is Q2's number, and the
     * reasoning it was chosen on is written on {@code exception/ForeignRowException}: item 26 spent a phase making
     * "bad identifier" and "no such row" distinguishable enough to pin in {@code p5.38badidshape} and a 404 would erase
     * that; the identifiers are uuidv4, so confirming a row exists is not a walkable oracle; and this application already
     * answers 403 at the role gate ({@code web/NotAuthorizedAccessDeniedHandler}, filter-chain half, which never reaches
     * this class). 404 stays "no such row", 409 stays "the counter moved", 409 stays "the title is spoken for", 409 stays
     * "a create names an identifier the database has" - all four unchanged by this handler, which invents nothing and
     * carries the refusing site's sentence built in one place by {@code service/OwnershipGuard}.
     *
     * THE SIGNATURE is the one every handler this resolver reaches on its own carries (the measurement on
     * {@link #handleUnauthorizedRequest} above names why {@code HttpHeaders} and {@code HttpStatusCode} are hand-built here
     * rather than asked for), and the shape is the one this class answers every failure in: {@code
     * application/problem+json}, the sentence in {@code detail}, {@code title} / {@code status} / {@code instance} left to
     * the framework.
     */
    @ExceptionHandler(ForeignRowException.class)
    protected ResponseEntity<Object> handleForeignRow(ForeignRowException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.FORBIDDEN, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.FORBIDDEN, request);
    }

    /**
     * NEW 2026-11-09 at P8 line 899 stage 1 (docs/P8-PLAN.md section 44): the tag VALUE refusal - a name that is only
     * spaces, a name longer than the column's 64, a colour given as one face and not a pair, a colour not spelled
     * {@code #} plus six hex digits. 400 because the REQUEST names a value the record cannot hold, the reasoning this
     * class already gives for {@link UnknownIdentifierException}, {@link MissingRevisionException} and the 23502 half of
     * {@link #handleDataIntegrityViolation} below. The signature is the one C2 measured and this class has used since:
     * the exception and {@code WebRequest} as arguments, the headers and the status supplied by hand. {@code detail}
     * carries the refusing site's own sentence - {@code service/TagService}, which is where the tag name rule lives -
     * verbatim, and this handler invents nothing.
     *
     * WHY IT IS WRITTEN NOW, before any address of this application can throw it: this class's own standing rule is
     * that a refusal needs a MAPPING and not only a call site (the measured half of ruling item 4, and the reason
     * {@link #handleUnauthorizedRequest} exists). {@code TagService} throws it, {@code TagServiceTest} pins it, and the
     * address that will reach it is stage 2's. An unmapped throw of it is the crash with NO body this file measured
     * twice, and a refusal that reaches a caller as a crash is the failure mode this class was built to close.
     */
    @ExceptionHandler(InvalidTagValueException.class)
    protected ResponseEntity<Object> handleInvalidTagValue(InvalidTagValueException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.BAD_REQUEST, request);
    }

    /**
     * NEW 2026-11-09 at P8 line 899 stage 1: the tag NAME CLASH - a rename onto a name this SAME ACCOUNT already
     * holds. 409 for the reasoning {@link #handleDuplicateNoteTitle} gives for its twin: the request is well formed and
     * the DATA is what conflicts, and the row in the way is one the caller can see, rename or bring back. The sentence
     * is the refusing site's own, built in one place by {@code service/TagService}, including its second half about a
     * name held by a tag the panel is hiding; this handler carries it and adds nothing.
     */
    @ExceptionHandler(DuplicateTagNameException.class)
    protected ResponseEntity<Object> handleDuplicateTagName(DuplicateTagNameException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.CONFLICT, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.CONFLICT, request);
    }

    /**
     * NEW 2026-11-09 at P8 line 899 stage 1: THE CAP REFUSAL, both caps of the owner's ruling in one mapping because
     * both are the same fact about a COUNT - "at most 5 tags on a note" and "at most 50 tag names per account" - and
     * both are 409 for the reasoning {@link #handleNoteAlreadyExists}, {@link #handleStaleRevision} and
     * {@link #handleDuplicateNoteTitle} already give. THE SENTENCE IS NOT BUILT HERE. It is read off
     * {@link TagCapExceededException}, which carries the note cap's words QUOTED OUT OF {@code p8_31}'s own trigger and
     * the account cap's words beside them, so the refusal this application makes before a write and the refusal the
     * table makes whatever any path writes are one sentence and not two - the value {@code model/Note}'s header names
     * "same protection, one voice".
     */
    @ExceptionHandler(TagCapExceededException.class)
    protected ResponseEntity<Object> handleTagCap(TagCapExceededException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.CONFLICT, ex.getMessage(), ex), new HttpHeaders(),
                HttpStatus.CONFLICT, request);
    }

    /**
     * THE SENTENCE this class writes itself - the only one of its sentences that is NOT carried from a throwing site.
     * Every mapping above hands over the words its own site built ({@code service/RevisionGuard},
     * {@code service/TitleGuard}, the storage wrapper, {@code AuthController}). Here the refusing site is PostgreSQL, whose
     * own words name a table, a column and a statement - {@code ERROR: null value in column "active" of relation "note"
     * violates not-null constraint} - and {@code detail} is ruled user-visible (logs/p5_f616_answer_items2to5_verbatim.txt
     * item 1b), so shipping that text to a caller would put this application's schema in front of them and change nothing
     * about what they can do. The database's own words stay where they already are: {@code logs/backend.log}, carried as
     * the cause this handler keeps.
     */
    private static final String MISSING_VALUE_SENTENCE =
            "This request names nothing where the record requires a value: the write was refused.";

    /** The sentence for the half of the same class NO probe measured, and the reason its status is today's: a data-integrity
     * failure this writing has never seen cannot be named with a refusal invented for it, so it keeps the status it answers
     * today (500 - the server could not carry the write out, the reasoning {@code StorageFailureException} already gives)
     * and only its SHAPE changes. */
    private static final String RECORD_REFUSED_SENTENCE = "The record refused this write: nothing was changed.";

    /**
     * THE FOREIGN-KEY SENTENCE, ruled by your word `b2` of 2026-11-01 and MEASURED LIVE BEFORE IT WAS WRITTEN
     * (C:/msys64/tmp/p5_r316_fk_probe.py, 14:46:14, on the restarted backend, its readings in
     * C:/msys64/tmp/p5_r316_fk_probe_readings.txt and its exception text in logs/backend.log lines 90-91): a save naming a
     * `parentNotenodeId` the tree does not have reached PostgreSQL, which refused it with SQLState 23503 -
     * {@code insert or update on table "note" violates foreign key constraint "note_parent_notenode_id_fkey"} - and the row
     * was UNCHANGED afterwards (snapshot diff p5_r317 / p5_r318, exit 0). Before this stop's build it answered 500 with the
     * plain sentence above; it answers 400 now, because the thing that is wrong is what the REQUEST named.
     *
     * "folder" is the accurate word and not a softening of "table": every foreign key in this schema a request body can
     * name points at {@code public.notenode} - {@code note_parent_notenode_id_fkey}, {@code notenode_parent_id_fkey},
     * {@code notenode_history_parent_id_fkey} - read off {@code pg_constraint} for all sixteen public constraints in
     * C:/msys64/tmp/p5_r315_constraints_out.txt. And this is not a new judgement in this application either:
     * {@link UnknownIdentifierException} and {@code ParentFolderMissingException} already refuse a parent the tree does not
     * have at 400, in their own words, whenever a service checks one itself. This sentence is the same judgement for the
     * time the TABLE makes it instead.
     */
    private static final String MISSING_FOLDER_SENTENCE =
            "This request names a folder the tree does not have: the write was refused.";

    /**
     * THE UNIQUE-VALUE SENTENCE, also your `b2`, at 409 - the status this class already uses when the DATA is what
     * conflicts ({@link NoteAlreadyExistsException}, {@link StaleRevisionException}, {@link DuplicateNoteTitleException})
     * rather than the request's own shape.
     *
     * ITS LIMIT IS PART OF IT, said here rather than discovered later: the live schema carries primary keys and foreign
     * keys and NO unique constraint of its own on any of the four tables
     * (C:/msys64/tmp/p5_r315_constraints_out.txt), so the ONE value PostgreSQL can answer 23505 about here is an identifier
     * a table already holds - and both Java-side paths that could reach for the same identifier are pre-checked before any
     * statement runs ({@code NoteService.createNote}'s {@code existsById} guard answering {@link NoteAlreadyExistsException},
     * {@code NoteRepository}'s guarded {@code WHERE ... AND revision = :expected}). So this refusal is a RACE refusal:
     * two writes that both passed their Java check and one of which the table then refused. **No probe has ever made one
     * happen live, and this sentence says only what the table means by the state - which value, which record - and nothing
     * about who was in the way.**
     */
    private static final String TAKEN_VALUE_SENTENCE =
            "The value this write names is one the record already holds: the write was refused.";

    /** SQL's own class-and-subclass codes, read out of the shipped driver rather than from memory: javap over the
     * postgresql 42.7.13 jar already in the local repo
     * ({@code /c/Users/admin/.m2/repository/org/postgresql/postgresql/42.7.13/postgresql-42.7.13.jar}) prints the strings
     * {@code 23502}, {@code 23503}, {@code 23505}, {@code 23514} and {@code 23P01} in {@code PSQLState}'s own constant
     * pool. They are named as constants because they are MEASURED values a driver carries, not numbers this writing
     * chose; {@code 23502} and {@code 23503} are additionally both read out of {@code logs/backend.log} of 2026-11-01
     * (13:48:55 / 13:48:58 and 14:46:14). */
    private static final String NOT_NULL_STATE = "23502";
    private static final String FOREIGN_KEY_STATE = "23503";
    private static final String UNIQUE_STATE = "23505";

    /** SQLSTATE 23514, {@code check_violation} - the code a CHECK refusal answers and the code BOTH tag guards of
     * {@code setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL} raise ON PURPOSE, which is the fact docs/P8-PLAN.md
     * section 43 recorded as "the application needs no new error path". It is named as a constant for the same reason
     * the three above are: it is a value the driver carries ({@code PSQLState.CHECK_VIOLATION} is 23514), and not a
     * number this writing chose.
     *
     * WHAT ARRIVED BEFORE THIS LINE AND WHAT DID NOT: no statement of this application could answer 23514 until the
     * owner applied {@code p8_30} and {@code p8_31} (docs/P8-PLAN.md section 44), and the grep over {@code setup/sql}
     * that re-read this stop found {@code ERRCODE = 'check_violation'} in {@code p8_31} ONLY - no other trigger of this
     * schema raises it, and no table of the four this application wrote to before P8 has a CHECK constraint. So the two
     * branches below change no answer this application gives today on any existing address; they answer a refusal that
     * cannot exist until a tag row is written, which is the hole-closed-before-anything-fell-into-it shape this class
     * already used for {@link ConcurrencyFailureException}. */
    private static final String CHECK_VIOLATION_STATE = "23514";

    /** WHICH 23514 arrived, told apart by the words the raising guard wrote. One SQLSTATE carries two refusals of two
     * different rules - a note carrying a sixth tag, and a tag sitting on another account's note - and a trigger names
     * no constraint the application could read, so the only thing that tells them apart is the message PostgreSQL
     * returns. The two strings below are the OPENING of each message, read out of the SQL file the owner ran (the
     * {@code RAISE EXCEPTION} lines of {@code refuse_sixth_tag_per_note} and {@code refuse_note_tag_across_accounts}),
     * and they are pinned against that file's own text by {@code
     * web/TheTwoTagGuardRefusalsOfTheDatabaseAnswerTheirOwnSentencesTest} so that editing the SQL cannot quietly
     * strand this mapping. THE COUPLING IS THE COST OF TELLING TWO GUARDS APART, said rather than discovered: if either
     * sentence changes in the SQL and not here, the refusal falls back to today's 500 and the plain sentence, which is
     * the shape that already exists for a data-integrity failure this writing has not named - and it is the honest
     * fallback, not a wrong one. */
    private static final String NOTE_TAG_CAP_GUARD = "A note carries at most 5 tags.";
    private static final String NOTE_TAG_ACCOUNT_GUARD = "A tag belongs to one account.";

    /**
     * NEW 2026-11-01 at item 26's stop series (docs/P5-ITEM26-STOP-20261101-1349.md "WHAT REMAINS" item 2, your word
     * `both` of 2026-11-01 - probe first, then this half): the mapping that was missing between a body the TABLE refused
     * and this application's one error shape.
     *
     * WHAT WAS MEASURED BEFORE IT WAS WRITTEN, live on the running stack for the first time (the readings are
     * C:/msys64/tmp/p5_r289b_active_null_probe_readings.txt, the exception text is `logs/backend.log` lines 83-89 and
     * 290-296, both quoted in docs/P5-ITEM26-STOP-20261101-1349.md DONE 4): a body naming {@code "active": null} at
     * {@code POST /notes} and at {@code PATCH /notes/{noteId}} - Hibernate's own nullability check does NOT stand between
     * such a body and the statement, PostgreSQL refuses it with SQLState 23502, {@code org.postgresql.util.PSQLException}
     * is translated by Spring to {@link DataIntegrityViolationException}, and this class mapped NONE of that, so the
     * caller got Boot's default {@code {"error":...,"path":...,"status":500,"timestamp":...}} - the only refusal of this
     * application that does not wear {@code detail} / {@code instance} / {@code title}.
     *
     * WHY THE STATUS IS 400 FOR THE MEASURED HALF: nothing about the stored row moved and nothing about the server failed
     * - the REQUEST names a value the record cannot hold. 400 "Bad Request" is the same reasoning this class already gives
     * for {@link UnknownIdentifierException} and {@link MissingRevisionException}. It IS a change: the same body answered
     * 500 today, and a status change is said here rather than buried in a status line. The status is this writing's choice
     * inside ruling A's shape - the openable choice {@link #handleStorageFailure} names for its 500 - and one word opens it.
     *
     * WHY THE OTHER INTEGRITY FAILURES OF THE SAME CLASS DO NOT GET THAT SENTENCE: {@link DataIntegrityViolationException}
     * is one class carrying several refusals - 23505 (a value the table already has), 23503 (a parent the table does not
     * have), 23515 (a check the row fails) and a wrapper that names no SQLState at all. NO probe has measured any of them
     * through this application, so naming a refusal for them would be invention, and a refusal invented for a failure never
     * seen is how a mapping starts lying. They keep today's status (500 - the server could not carry the write out) and
     * only their SHAPE changes, from Boot's body to this application's. Giving each of them its own sentence and its own
     * status is a standing open ask, not a finding of this commit.
     *
     * WHY THE SQL STATE IS READ OUT OF THE CAUSE CHAIN AND NOT OUT OF THE WRAPPER: {@link DataIntegrityViolationException}
     * carries no state of its own - it is a translation, and what it keeps is the exception it translated. The live chain
     * is deeper than one hop (Spring's wrapper over Jakarta Persistence's over Hibernate's
     * {@code ConstraintViolationException} over the {@code PSQLException}), so a single {@code getCause()} would miss the
     * very number this handler is about. {@link #sqlStateOf} walks it, bounded (it answers the state it found, or
     * {@code null}, so the three named refusals and the unnamed fallback are one reading rather than three searches).
     *
     * THE SIGNATURE IS THE ONE C2 MEASURED, unchanged since: the exception and {@code WebRequest} as arguments, and the two
     * values the framework does not hand to a handler it reaches on its own - the headers and the status - supplied by
     * hand. The measurement is in the javadoc of {@link #handleUnauthorizedRequest} and is not re-argued here.
     *
     * WHAT THIS HANDLER DOES NOT REACH, measured and not assumed: {@code ConcurrencyFailureException} - Spring's own
     * optimistic-lock / serialization failure - is a SIBLING under {@code DataAccessException} (javap over spring-tx 7.0.9:
     * it extends {@code TransientDataAccessException}, while {@link DataIntegrityViolationException} extends
     * {@code NonTransientDataAccessException}), so it is NOT swallowed by this mapping and stays exactly as unmapped today
     * as it was before it. Pinned by {@code NoteControllerTest}. Nothing in this application throws one: {@code
     * model/Note} carries no {@code @Version} by decision and the second writer is this app's own {@link
     * StaleRevisionException}.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    protected ResponseEntity<Object> handleDataIntegrityViolation(DataIntegrityViolationException ex, WebRequest request) {
        // The one judgement this handler makes: WHICH refusal of this one class arrived, read out of the cause chain. Your
        // word `b2` of 2026-11-01 named three of them, each with its own status and its own sentence; anything the map
        // below does not name keeps today's status and the plain sentence, because this writing does not name a refusal it
        // has never seen.
        String state = sqlStateOf(ex);
        HttpStatus status;
        String sentence;
        if (NOT_NULL_STATE.equals(state)) {
            status = HttpStatus.BAD_REQUEST;
            sentence = MISSING_VALUE_SENTENCE;
        } else if (FOREIGN_KEY_STATE.equals(state)) {
            status = HttpStatus.BAD_REQUEST;
            sentence = MISSING_FOLDER_SENTENCE;
        } else if (UNIQUE_STATE.equals(state)) {
            status = HttpStatus.CONFLICT;
            sentence = TAKEN_VALUE_SENTENCE;
        } else if (CHECK_VIOLATION_STATE.equals(state)) {
            // NEW 2026-11-09, P8 line 899 stage 1: the two guards of p8_31, told apart by the words they raise (see
            // the two constants above for why the message is what tells them apart, and for the fallback's honesty).
            // NOTHING in the three branches above moved, and nothing a caller can do today reaches this one.
            String raised = sqlMessageOf(ex);
            if (raised != null && raised.startsWith(NOTE_TAG_CAP_GUARD)) {
                status = HttpStatus.CONFLICT;
                sentence = TagCapExceededException.NOTE_CAP_SENTENCE;
            } else if (raised != null && raised.startsWith(NOTE_TAG_ACCOUNT_GUARD)) {
                // The database's own sentence here names BOTH logins. It does not go on the wire, for the reason the
                // next constant-named method gives, and the refusal answers with the SAME words the application's own
                // ownership guard writes before it writes anything - one voice, no login named, the table's words kept
                // in the log and in the cause this handler carries.
                status = HttpStatus.FORBIDDEN;
                sentence = OwnershipGuard.refusalFor("tag", "tag");
            } else {
                // A 23514 this writing has not named - one of the seven CHECKs of `public.tag`, or the third sentence of
                // `refuse_note_tag_across_accounts` about a link naming a row that is not there. It keeps today's status
                // and today's plain sentence, because naming a refusal for a failure this application has never been
                // measured answering is how a mapping starts lying, and that rule is this method's own.
                status = HttpStatus.INTERNAL_SERVER_ERROR;
                sentence = RECORD_REFUSED_SENTENCE;
            }
        } else {
            status = HttpStatus.INTERNAL_SERVER_ERROR;
            sentence = RECORD_REFUSED_SENTENCE;
        }
        // The cause is carried into the ResponseStatusException, so the database's own words - the column, the table, the
        // constraint name, the failing row PostgreSQL prints - survive the mapping where they already survive today: in the
        // log, and in the exception, not on the wire.
        return handleErrorResponseException(new ResponseStatusException(status, sentence, ex), new HttpHeaders(),
                status, request);
    }

    /** Walk the cause chain for the JDBC {@link java.sql.SQLException} that carries the state PostgreSQL answered, bounded
     * so a pathological chain cannot spin this handler: sixteen hops, more than the deepest chain the live log shows. The
     * chain is walked rather than one {@code getCause()} read because the live one is four deep - Spring's wrapper over
     * Jakarta Persistence's over Hibernate's {@code ConstraintViolationException} over the {@code PSQLException} - and a
     * single hop would miss the very number this handler is about. A {@code null} SQL state (a driver naming none, or no
     * {@code SQLException} in the chain at all) answers {@code null} here and lands in the 500 sentence. */
    /** THE MESSAGE the database wrote, read out of the same bounded walk {@link #sqlStateOf} makes, because one SQLSTATE
     * now carries two refusals and the message is the only thing that names which guard raised it. The text is READ and
     * never SHIPPED: it decides which of this class's own sentences a caller is answered with, and the database's words
     * - which for {@code refuse_note_tag_across_accounts} are a tag name, a tag owner, a note title and a note owner -
     * stay in the log and in the cause, exactly as they stay for every other table refusal this method maps. */
    private static String sqlMessageOf(Throwable thrown) {
        Throwable cursor = thrown;
        for (int hop = 0; cursor != null && hop < 16 && cursor != cursor.getCause(); hop++) {
            if (cursor instanceof java.sql.SQLException sql) {
                return sql.getMessage();
            }
            cursor = cursor.getCause();
        }
        return null;
    }

    private static String sqlStateOf(Throwable thrown) {
        Throwable cursor = thrown;
        for (int hop = 0; cursor != null && hop < 16 && cursor != cursor.getCause(); hop++) {
            if (cursor instanceof java.sql.SQLException sql && sql.getSQLState() != null) {
                return sql.getSQLState();
            }
            cursor = cursor.getCause();
        }
        return null;
    }

    /**
     * THE CONCURRENCY SENTENCE, ruled by your word `c2` of 2026-11-01. Short, because what it has to say is short: the row
     * this write was about moved under it, and the write did not go through - the same two facts {@code RevisionGuard}
     * writes for the race this application detects itself ("This note has been changed by someone else since it was last
     * seen: the save was refused."), told from the side of a framework that noticed the race instead of this application.
     */
    private static final String ROW_CHANGED_SENTENCE = "This row changed under this write: the write was refused.";

    /**
     * NEW 2026-11-01, your word `c2` - the hole closed before anything ever fell into it.
     *
     * WHY THIS CLASS NEEDED A SECOND HANDLER AT ALL, and it is a measurement and not a tidy-up: {@link
     * DataIntegrityViolationException} and {@link ConcurrencyFailureException} are SIBLINGS, not parent and child - javap
     * over the spring-tx 7.0.9 jar already in the local repo ({@code
     * /c/Users/admin/.m2/repository/org/springframework/spring-tx/7.0.9/spring-tx-7.0.9.jar}) answers {@code public class
     * org.springframework.dao.ConcurrencyFailureException extends org.springframework.dao.TransientDataAccessException}
     * against {@code public class org.springframework.dao.DataIntegrityViolationException extends
     * org.springframework.dao.NonTransientDataAccessException}. So the mapping above does NOT reach a lock or serialisation
     * failure, and before this commit such a throw was mapped by NOTHING, which is not a 500 but the crash C2 and C4
     * measured for their unmapped exceptions - in this harness {@code jakarta.servlet.ServletException: Request processing
     * failed: ...ConcurrencyFailureException} with NO body, measured again in the red run of this piece
     * (C:/msys64/tmp/p5_r323_backend_suite_red_c2.txt: two rows, both answering {@code Servlet Request processing failed:
     * org.springframework.dao.ConcurrencyFailureException / ...OptimisticLockingFailureException}).
     *
     * THE WHOLE BRANCH IS COVERED, measured rather than assumed: the same javap answers {@code OptimisticLockingFailureException
     * extends org.springframework.dao.ConcurrencyFailureException} and {@code PessimisticLockingFailureException extends
     * org.springframework.dao.ConcurrencyFailureException} - both DIRECT children. This writing's draft expected an
     * {@code OptimisticLockException} between them and javap answers {@code Error: class not found:
     * org.springframework.dao.OptimisticLockException} on its own exit 1 in 7.0.9, which is written here as the reading it
     * is rather than edited out.
     *
     * WHY 409: nothing about the request's shape is wrong and nothing about the server failed - the DATA moved under the
     * write. That is the judgement this class already makes at 409 for {@link StaleRevisionException}, at the same addresses,
     * whenever this application notices the race itself through a guarded {@code WHERE ... AND revision = :expected} that
     * answered zero rows. A refusal this application notices and a refusal the framework notices are the same fact about the
     * same row, and they now wear the same shape.
     *
     * WHAT THIS HANDLER IS NOT, said where a commit message could otherwise borrow it: **nothing in this application throws
     * one today.** {@code model/Note} carries no {@code @Version} by its own written decision (its header: "WHY THERE IS NO
     * @Version ON IT ... Same protection, one voice"), {@code model/NoteNode} the same, and the second writer is this app's
     * own {@link StaleRevisionException}. No live probe produced a concurrency failure at any stop, and none was attempted -
     * this is a hole closed on your ruling, proved in the harness, and NOT a measured refusal.
     *
     * THE SIGNATURE is the one C2 measured, unchanged: the exception and {@code WebRequest} as arguments, the headers and the
     * status supplied by hand.
     */
    @ExceptionHandler(ConcurrencyFailureException.class)
    protected ResponseEntity<Object> handleConcurrencyFailure(ConcurrencyFailureException ex, WebRequest request) {
        return handleErrorResponseException(
                new ResponseStatusException(HttpStatus.CONFLICT, ROW_CHANGED_SENTENCE, ex), new HttpHeaders(),
                HttpStatus.CONFLICT, request);
    }
}
