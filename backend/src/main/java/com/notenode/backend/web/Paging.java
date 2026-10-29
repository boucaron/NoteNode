package com.notenode.backend.web;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;

/**
 * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the one rule every paged list of this application shares, said
 * once instead of nine times.
 *
 * WHAT IT DOES. It takes the `page` and `size` the caller asked for and returns them with NO ordering attached, so the
 * order of a list stays the order written in the query behind it.
 *
 * WHY SORTING IS DROPPED AND NOT HONOURED. Spring Data's paged requests accept a `sort=` parameter as well, and a sort
 * arriving that way is APPENDED to the statement the repository already carries. Every list address of this application
 * already has an ORDER BY in its query - the tree walk orders by create date then identifier, the note lists by their
 * own date and identifier, the search by rank - and a second ordering written after the first is at best a contradiction
 * the database has to resolve and at worst a statement it cannot parse. Which columns a caller may order a note list by
 * is also a decision this phase has not made: `create_date` of a note, a title, a parent folder id - each is a rule
 * about what a list means, and a rule of that size belongs in a ruling, not in a query parameter. So `page` and `size`
 * are honoured here and `sort` is refused here, in the open, in one place that says so.
 *
 * WHAT IT DOES NOT DO. It does not cap the size: that cap is a configuration number in `application.yaml`
 * (`spring.data.web.pageable.max-page-size`), read by the framework before a handler is reached, so a request for ten
 * thousand rows is answered with the cap and not with an error. It does not count rows, and it does not decide the
 * default size - `@PageableDefault(size = 50)` on each handler says that, and `application.yaml` says the same number.
 */
public final class Paging {

    private Paging() {
    }

    /**
     * The page and the size the caller asked for, ordered by nothing but the query that answers it.
     */
    public static Pageable orderedByTheQuery(Pageable requested) {
        return PageRequest.of(requested.getPageNumber(), requested.getPageSize());
    }
}
