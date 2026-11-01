package com.notenode.backend.scratch;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.lang.reflect.Method;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.mvc.method.annotation.ExceptionHandlerExceptionResolver;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import org.springframework.web.bind.MissingServletRequestParameterException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/*
 * SCRATCH PROBE - not a pin, not a claim, deleted or kept on the user's word. Written 2026-10-25 to answer one open
 * question of this phase: an @ExceptionHandler method of THIS app that declares the response headers and the status
 * code as parameters fails with "Could not resolve parameter [N] ... No suitable resolver", while the handlers this app
 * INHERITS from ResponseEntityExceptionHandler declare those very parameters and run. Nobody has explained the
 * difference. This probe measures it, in the same harness the phase uses (MockMvcBuilders.standaloneSetup with
 * setControllerAdvice, which is the only way an advice is seen in this harness).
 *
 * WHAT IS MEASURED, in order:
 *   A  which parameter types an @ExceptionHandler method can be given at all, printed from the shipped framework's own
 *      list of argument resolvers, read by reflection over the shipped class (no Spring container started);
 *   B  handler signatures declared by this probe, one advice per signature, from the bare exception up to the full
 *      inherited shape, each reported as either an answer with a status and a body, or an escaped failure;
 *   C  the control that decides the question: the SAME full shape declared by this probe on a class that extends
 *      ResponseEntityExceptionHandler, and then the inherited handler for an unsupported HTTP verb running untouched.
 *
 * Read-only probe: no database, no file, no network, no port 8085.
 */
class HandlerArgsProbeTest {

    static final String MARKER = "PROBE-RESULT ";

    static class ScratchEx extends RuntimeException {
        ScratchEx(String message) {
            super(message);
        }
    }

    // ------------------------------------------------------------------
    // A: what the shipped resolver list offers to an @ExceptionHandler method
    // ------------------------------------------------------------------

    @Test
    @SuppressWarnings("unchecked")
    void shippedExceptionHandlerArgumentResolvers() throws Exception {
        Method m = ExceptionHandlerExceptionResolver.class.getDeclaredMethod("getDefaultArgumentResolvers");
        m.setAccessible(true);
        List<HandlerMethodArgumentResolver> resolvers = (List<HandlerMethodArgumentResolver>) m.invoke(
                new ExceptionHandlerExceptionResolver());
        System.out.println(MARKER + "A resolver list for @ExceptionHandler methods:");
        for (HandlerMethodArgumentResolver resolver : resolvers) {
            System.out.println(MARKER + "A   " + resolver.getClass().getName());
        }
    }

    // ------------------------------------------------------------------
    // B: one advice per signature
    // ------------------------------------------------------------------

    @RestController
    static class Throwing {
        @GetMapping("/bare")
        String bare() {
            throw new ScratchEx("bare");
        }

        @GetMapping("/webrequest")
        String webrequest() {
            throw new ScratchEx("webrequest");
        }

        @GetMapping("/headers")
        String headers() {
            throw new ScratchEx("headers");
        }

        @GetMapping("/status")
        String status() {
            throw new ScratchEx("status");
        }

        @GetMapping("/headersstatus")
        String headersStatus() {
            throw new ScratchEx("headers+status");
        }

        @GetMapping("/fullshape")
        String fullShape() {
            throw new ScratchEx("headers+status+webrequest");
        }

        @GetMapping("/servletrequest")
        String servletRequest() {
            throw new ScratchEx("servletrequest");
        }

        @GetMapping("/servletresponse")
        String servletResponse() {
            throw new ScratchEx("servletresponse");
        }

        @GetMapping("/causes")
        String causes() {
            throw new ScratchEx("causes");
        }
    }

    @RestController
    static class VerbProbe {
        @PostMapping("/verb")
        String postOnly() {
            return "never reached by a GET";
        }

        @GetMapping("/missing")
        String missing(@RequestParam(value = "q", required = true) String q) {
            return "never reached without q: " + q;
        }
    }

    @RestControllerAdvice
    static class AdviceBare {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceWebRequest {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex, WebRequest request) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceHeaders {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex, HttpHeaders headers) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceStatus {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex, HttpStatusCode status) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceHeadersStatus {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex, HttpHeaders headers, HttpStatusCode status) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceFullShape {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceServletRequest {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex, HttpServletRequest request) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceServletResponse {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex, HttpServletResponse response) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage());
        }
    }

    /** A handler that asks for the exception TWICE, to show what the framework supplies by type. */
    @RestControllerAdvice
    static class AdviceCauses {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex, ScratchEx again) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage() + " / second=" + again.getMessage());
        }
    }

    /** The control: the full inherited shape declared by THIS probe on a class that extends the shipped base class. */
    @RestControllerAdvice
    static class AdviceExtendingBase extends ResponseEntityExceptionHandler {
        @ExceptionHandler(ScratchEx.class)
        ResponseEntity<Object> handle(ScratchEx ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
            return ResponseEntity.status(418).body("answered: " + ex.getMessage());
        }
    }

    /** The control with NO handler of its own: the inherited handler for an unsupported verb, untouched. */
    @RestControllerAdvice
    static class AdviceInheritedOnly extends ResponseEntityExceptionHandler {
    }

    // ------------------------------------------------------------------
    // D: is an advice consulted AT ALL for a framework exception, and can its parameters be resolved?
    // ------------------------------------------------------------------

    @RestControllerAdvice
    static class AdviceMissingBare {
        @ExceptionHandler(MissingServletRequestParameterException.class)
        ResponseEntity<Object> handle(MissingServletRequestParameterException ex) {
            return ResponseEntity.status(418).body("D1 answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceMissingFull {
        @ExceptionHandler(MissingServletRequestParameterException.class)
        ResponseEntity<Object> handle(MissingServletRequestParameterException ex, HttpHeaders headers,
                HttpStatusCode status, WebRequest request) {
            return ResponseEntity.status(418).body("D2 answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceVerbBare {
        @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
        ResponseEntity<Object> handle(HttpRequestMethodNotSupportedException ex) {
            return ResponseEntity.status(418).body("D3 answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceVerbFull {
        @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
        ResponseEntity<Object> handle(HttpRequestMethodNotSupportedException ex, HttpHeaders headers,
                HttpStatusCode status, WebRequest request) {
            return ResponseEntity.status(418).body("D4 answered: " + ex.getMessage());
        }
    }

    // ------------------------------------------------------------------
    // E: an OVERRIDE of a shipped handler, with and without its own @ExceptionHandler annotation. The app's own
    // override of handleMethodArgumentNotValid carries only @Override, so E1 copies that and E2 does not.
    // ------------------------------------------------------------------

    @RestControllerAdvice
    static class AdviceOverrideNoAnnotation extends ResponseEntityExceptionHandler {
        @Override
        protected ResponseEntity<Object> handleHttpRequestMethodNotSupported(HttpRequestMethodNotSupportedException ex,
                HttpHeaders headers, HttpStatusCode status, WebRequest request) {
            return ResponseEntity.status(418).body("E1 answered: " + ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class AdviceOverrideWithAnnotation extends ResponseEntityExceptionHandler {
        @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
        @Override
        protected ResponseEntity<Object> handleHttpRequestMethodNotSupported(HttpRequestMethodNotSupportedException ex,
                HttpHeaders headers, HttpStatusCode status, WebRequest request) {
            return ResponseEntity.status(418).body("E2 answered: " + ex.getMessage());
        }
    }

    /** Same shape the app uses for its own exceptions, on a class that extends the shipped base class. */
    @RestControllerAdvice
    static class AdviceWebRequestExtendsBase extends ResponseEntityExceptionHandler {
        @ExceptionHandler(ScratchEx.class)
        protected ResponseEntity<Object> handle(ScratchEx ex, WebRequest request) {
            return ResponseEntity.status(418).body("G3 answered: " + ex.getMessage());
        }
    }

    private void run(String label, Object advice, String path, boolean postInsteadOfGet) {
        System.out.println(MARKER + label);
        try {
            MockMvc mvc = (advice == null
                    ? MockMvcBuilders.standaloneSetup(new Throwing(), new VerbProbe())
                    : MockMvcBuilders.standaloneSetup(new Throwing(), new VerbProbe()).setControllerAdvice(advice))
                            .build();
            var result = postInsteadOfGet
                    ? mvc.perform(post(path)).andReturn()
                    : mvc.perform(get(path)).andReturn();
            int code = result.getResponse().getStatus();
            String body = result.getResponse().getContentAsString();
            String type = result.getResponse().getContentType();
            System.out.println(MARKER + label + "   ANSWERED status=" + code + " contentType=" + type
                    + " bodyBytes=" + (body == null ? 0 : body.getBytes().length)
                    + " body=" + body);
        } catch (Exception e) {
            Throwable t = e;
            StringBuilder chain = new StringBuilder();
            int depth = 0;
            while (t != null && depth < 4) {
                chain.append(" | ").append(t.getClass().getName()).append(": ").append(t.getMessage());
                t = t.getCause();
                depth++;
            }
            System.out.println(MARKER + label + "   ESCAPED" + chain);
        }
    }

    @Test
    void everySignature() {
        run("B1 (exception)", new AdviceBare(), "/bare", false);
        run("B2 (exception, WebRequest)", new AdviceWebRequest(), "/webrequest", false);
        run("B3 (exception, HttpHeaders)", new AdviceHeaders(), "/headers", false);
        run("B4 (exception, HttpStatusCode)", new AdviceStatus(), "/status", false);
        run("B5 (exception, HttpHeaders, HttpStatusCode)", new AdviceHeadersStatus(), "/headersstatus", false);
        run("B6 (exception, HttpHeaders, HttpStatusCode, WebRequest)", new AdviceFullShape(), "/fullshape", false);
        run("B7 (exception, HttpServletRequest)", new AdviceServletRequest(), "/servletrequest", false);
        run("B8 (exception, HttpServletResponse)", new AdviceServletResponse(), "/servletresponse", false);
        run("B9 (exception, same exception again)", new AdviceCauses(), "/causes", false);
        run("C1 full shape, advice EXTENDS ResponseEntityExceptionHandler", new AdviceExtendingBase(), "/fullshape",
                false);
        run("C2 inherited handler untouched: GET on a POST-only mapping", new AdviceInheritedOnly(), "/verb", false);
        run("D1 framework exception, handler WITHOUT framework arguments", new AdviceMissingBare(), "/missing", false);
        run("D2 framework exception, handler WITH headers+status+webrequest", new AdviceMissingFull(), "/missing",
                false);
        run("D3 unsupported verb, handler WITHOUT framework arguments", new AdviceVerbBare(), "/verb", false);
        run("D4 unsupported verb, handler WITH headers+status+webrequest", new AdviceVerbFull(), "/verb", false);
        run("E1 override of a shipped handler, no own ExceptionHandler annotation", new AdviceOverrideNoAnnotation(),
                "/verb", false);
        run("E2 override of a shipped handler, with its own ExceptionHandler annotation",
                new AdviceOverrideWithAnnotation(), "/verb", false);
        run("G1 no advice at all: GET on a POST-only mapping", null, "/verb", false);
        run("G2 no advice at all: GET with a required parameter missing", null, "/missing", false);
        run("G3 advice extends the shipped base, own handler for the app's own exception, WebRequest only",
                new AdviceWebRequestExtendsBase(), "/webrequest", false);
    }
}
