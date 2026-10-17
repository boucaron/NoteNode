package com.notenode.backend.exception;

/**
 * Currently NOT thrown anywhere (kept, not deleted, on purpose).
 *
 * P1 (docs/MASTER_PLAN.md §5.3) found this class unreferenced. It is kept until P5 wires it into a
 * {@code @RestControllerAdvice} that renders RFC 9457 {@code ProblemDetail} responses
 * (docs/MASTER_PLAN.md §10 / P5.13); deleting it here would only hide the decision.
 */
public class UnauthorizedException extends RuntimeException {

    public UnauthorizedException(String message) {
        super(message);
    }

}
