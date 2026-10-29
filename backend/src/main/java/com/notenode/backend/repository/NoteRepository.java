package com.notenode.backend.repository;


import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.Note;

@Repository
public interface NoteRepository extends JpaRepository<Note, UUID> {

    /**
     * THE NOTE LIST THE BROWSER'S NOTES PANEL READS (`GET /notes/parent/{id}`), one page of it.
     *
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "drop"): this is the only whole-table note read this file
     * answers now. `GET /notes/sorted` - the read that asked for every note of every folder, a page at a time - is
     * gone, address and service method and query together, because nothing of this application ever asked it: measured
     * 2026-10-29 by name in the three endpoint files of the browser, and it survived only as a line of the two probe
     * lists. The two rules below were written about that read first and about this one since, and they are kept here
     * because both queries carried them.
     *
     * THE SECOND ORDER BY KEY. Paging means the database is asked for rows 0-49 once and rows 50-99 next time. An ORDER BY
     * that is not a total order - here, create date alone - leaves the database free to answer rows of one folder in any
     * order it likes from one request to the next, so a note can appear on both pages or on neither. The row identifier
     * makes the order total, which is the same tie-break the folder-history read already uses and names arbitrary.
     *
     * THE countQuery. A paged read needs two statements: the page of rows, and the number of rows behind it. Left to
     * itself the framework rewrites the first into the second, and an explicit count over the same filter is what this
     * file would rather be read for - the total is then a sentence about the data, not a side effect of a rewrite.
     *
     * THE ACTIVE FILTER, and where its 2026-10-25 story lives now. That ruling - a marked row is invisible to every list
     * except the trash one - was written into this file as a filter on the sorted read and on the search read, because
     * every other note query already filtered; the sentence that named the sorted read names this one now. Measured
     * 2026-10-25 before any of those filters went in: every note and every folder in this database is active, so a
     * filter of that kind changes no answer this application gives today - only answers a delete would otherwise have
     * created. The search read further down this file still carries the same filter.
     */
    @Query(value = "SELECT n FROM Note n WHERE n.parentNotenodeId = :parentNoteNode and n.active = true "
            + "ORDER BY n.createDate DESC, n.id",
            countQuery = "SELECT count(n) FROM Note n WHERE n.parentNotenodeId = :parentNoteNode and n.active = true")
    Page<Note> findAllByParentNoteNodeId(@Param("parentNoteNode") UUID parentNoteNode, Pageable pageable);

    /**
     * NEW 2026-10-26, THE TRASH LIST OF NOTES (docs/P5-PLAN.md item 21, ruling (c)1); READ 2026-10-27 to answer ONE
     * kind of row, on the user's word "b" to ask 5 of logs/p25_record_20261027.md sec 13.2. Every list of this
     * application - the active ones and this inactive one alike - now answers rows whose OWN flag says what it is:
     * a note this delete marked (active = FALSE), newest first, and nothing else.
     *
     * WHAT CHANGED ON 2026-10-27 22:28, and what was overruled. Until today this query also answered a note that was
     * still active and still whole but hung under a folder that is marked inactive or gone - the second kind ruling
     * (d)1 named on 2026-10-26, because no active tree list could reach it. The user's ruling of 2026-10-27 taken in
     * sec 12.9 of the record had already decided the other half: those rows are NOT deleted, the row's own flag decides,
     * and the browser filter in
     * src/features/trash/useTrashPanel.ts (noteRows: !row.active && row.parentNotenodeId === key) threw every one of
     * them away before drawing. So the answer carried rows no view of this application could ever show. The filter is
     * now active = FALSE alone, which says the same thing the browser already said.
     *
     * WHAT A LIVE NOTE UNDER A MARKED FOLDER STILL GETS. It is not deleted, not restored, not hidden by this change:
     * GET /notes/parent/{id} (findAllByParentNoteNodeId, active rows only, no check on the parent's flag) answers it as
     * the live row it is when its marked folder is selected in a tree that shows deleted folders, and GET /notes/search
     * answers it too. What it no longer gets is a place on the TRASH list of some other selection
     * - a list it was reading and then discarding.
     *
     * MEASURED 2026-10-27 on the live database, read-only (C:/msys64/tmp/p24_psql.sh, no write): 11 notes, 1 marked,
     * 0 live notes under a marked or missing folder - so the OLD query answered 1 row and this one answers 1 row. No
     * answer this application gives today changes; only an answer a delete could have created. No note row and no
     * history row is written by this change, and a note with no folder of its own is still not included here (measured
     * 2026-10-26: zero notes are parentless today).
     */
    /**
     * P5.10: paged, with the identifier tie-break and the explicit count described on
     * {@link #findAllByParentNoteNodeId} above.
     */
    @Query(value = "SELECT n FROM Note n WHERE n.active = FALSE ORDER BY n.createDate DESC, n.id",
            countQuery = "SELECT count(n) FROM Note n WHERE n.active = FALSE")
    Page<Note> findTrashNotes(Pageable pageable);


    @Modifying   
    @Query("UPDATE Note n SET n.title = :newTitle WHERE n.id = :noteId")
    int renameNoteTitle(UUID noteId, String newTitle);

    /**
     * FULL TEXT SEARCH (`GET /notes/search`), active rows only, for the same reason as the list above.
     *
     * P5.5 (2026-10-29, docs/P5-PLAN.md section 6 row 2): this query used to hand the typed text straight to the
     * Postgres query parser. That parser reads `&`, `!`, `(`, `|`, `AND`, `OR`, `<>` and `<->` as ITS OWN operators,
     * so anything typed into the search box that is not a well-formed expression of that language failed. Measured
     * read-only against this database before the change (`C:/msys64/tmp/p24_psql.sh`, no write): the four strings the
     * gate names - `&`, `!`, `(`, `a AND b` - answer `ERROR: syntax error in tsquery` / `ERROR: no operand in tsquery`,
     * and so does a plain two-word phrase like `quick tutorial`, because a space is not an operator in that language
     * either. An error inside a repository read is what the user saw as a 500.
     *
     * WHAT IT DOES NOW. `websearch_to_tsquery` is Postgres' own "this is text a human typed" parser: it never raises
     * for junk, it treats an unquoted run of words as words to find, and it keeps the quoted-phrase and the OR and NOT
     * conveniences a search box can use. Same measured set, same read-only runner: `&`, `!`, `(` answer an EMPTY query
     * (no lexeme, so no row, so a 200 with `[]` instead of a 500), `a AND b` and `a b` answer `'b'` because `a` is a
     * stop word of the english configuration, `"quick brown"` answers `'quick' <-> 'brown'`, and `quick tutorial`
     * answers the row titled "Quick Tutorial". Measured 2026-10-29, in this file's own words.
     *
     * THE TWO THINGS THAT CAME WITH IT, both named rather than slipped in.
     *  1. ORDER BY relevance. `ts_rank` puts the row that matches hardest first, then the newest first for a tie.
     *     Before this there was NO ORDER BY at all, so the answer came back in whatever order the scan produced.
     *     P5.10 (2026-10-29) added a third key, `n.id`: a paged read asks for rows 0-49 and then 50-99, and an order
     *     that is not total lets the database put the same row on both pages or on neither.
     *  2. A SNIPPET. `ts_headline` returns a short window of `title || ' ' || content` around the match with the matched
     *     words wrapped in `<b>` / `</b>`. The window is data for the caller to PRINT, never to inject: the frontend
     *     splits on those two markers and renders plain text, so a note whose own content contains markup cannot put
     *     markup into the page. One fragment only (`MaxFragments=1`), 25 words, at least 3.
     *
     * WHY THIS METHOD ANSWERS ROWS INSTEAD OF NOTES. The snippet is not a column of `note`, and an entity mapping
     * cannot carry a value that is not a column. The columns are therefore named one by one - `id`, `title`,
     * `content`, `parent_notenode_id`, `create_date`, `active`, then the snippet - in that order, and
     * `NoteService.searchNotes` is the one place that reads those seven slots and hands them to
     * `com.notenode.backend.dto.NoteSearchResult`. The first six are the six keys this address has answered since
     * before P1; the seventh is new. Nothing about the six changed.
     *
     * RE-POINTED AT P5.10 (2026-10-29), because P5-PLAN section 3 says a written reading that a measurement disproves is
     * corrected as you go. The sentence that used to sit at the end of the paragraph above claimed the saved shape pair
     * for `/notes/search?query=documentation` - 2 bytes, `[]` - does not move. It moved: this read is paged, so the body
     * is a page object whose `content` is `[]` and whose `totalElements` is 0, and the pair the next comparison starts
     * from is the one that piece took.
     *
     * WHAT `lang` MEANS HERE. It is a column, not a constant: every row of this database carries `english`, and the
     * same configuration is what the `notes_search_update` trigger used to build `search_vector`. A row whose `lang`
     * were NULL would answer nothing here, exactly as it did before this change.
     */
    @Query(value = "SELECT n.id, n.title, n.content, n.parent_notenode_id, n.create_date, n.active, "
            + "ts_headline(n.lang, n.title || ' ' || n.content, websearch_to_tsquery(n.lang, :query), "
            + "'StartSel=<b>,StopSel=</b>,MaxWords=25,MinWords=3,MaxFragments=1') "
            + "FROM note n "
            + "WHERE n.search_vector @@ websearch_to_tsquery(n.lang, :query) AND n.active = TRUE "
            + "ORDER BY ts_rank(n.search_vector, websearch_to_tsquery(n.lang, :query)) DESC, n.create_date DESC, n.id",
            countQuery = "SELECT count(*) FROM note n "
            + "WHERE n.search_vector @@ websearch_to_tsquery(n.lang, :query) AND n.active = TRUE",
            nativeQuery = true)
    Page<Object[]> searchNote(@Param("query") String query, Pageable pageable);

}
