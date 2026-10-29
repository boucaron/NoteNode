package com.notenode.backend.dto;

import java.time.LocalDateTime;
import java.util.UUID;

/*
 * P5.5 (2026-10-29): one row of GET /notes/search.
 *
 * WHY A SEPARATE READ MODEL EXISTS. The answer of this address was, until today, the JPA entity itself. The entity can
 * carry only what the note table has, and a search answer now carries one thing the table does not have: a short
 * window of the note's own text around the words that were typed, built by Postgres. A value that is not a column
 * cannot ride an entity mapping, so the search read has its own shape.
 *
 * WHAT IT IS NOT: a new kind of note, a new table, a new column. The first six members are the six keys this address
 * has answered since before P1 - same names, same Java types, same JSON (the timestamp is the entity's own
 * java.time.LocalDateTime, not a new one). The seventh, snippet, is the addition, and it is the ONLY difference a
 * reader of this address sees. The other note lists of this application - /notes/parent/{id} and /notes/inactive -
 * still answer the entity and are untouched by this file. `/notes/sorted` used to be named in that pair and is gone
 * (P5.6, 2026-10-29, docs/P5-PLAN.md item 24), which is why this sentence now names two addresses and not three.
 *
 * snippet is plain data, and it contains the two markers Postgres was asked to put around each matched word. The
 * caller prints them; nothing here builds HTML and nothing here trusts them to be safe HTML, because the text between
 * them is whatever the user typed into the note editor.
 *
 * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, the ruling recorded as decision 2_7): THE EIGHTH MEMBER, and the
 * reason it is here rather than in the six note columns only. A note this application edits has to be saved with the
 * counter its row carries, and a note can reach the editor by two side doors - a search hit and a history row. The
 * search door carries a counter now, because a hit this list hands back IS a note the browser goes on to open and save,
 * and a hit that could not name its row's counter would be a note this application refuses to save. The HISTORY door
 * does not, on the same ruling: `note_history` / `notenode_history` are the saved states of a row, not the row, and
 * restoring one of them is `P5.4`, unopened - so a history row answers the eight fields it always answered and carries
 * no counter of its own.
 */
public class NoteSearchResult {

    private final UUID id;
    private final String title;
    private final String content;
    private final UUID parentNotenodeId;
    private final LocalDateTime createDate;
    private final Boolean active;
    private final Long revision; // P5.7 (2026-10-30): the eighth value, the row's own counter - see the header
    private final String snippet;

    public NoteSearchResult(UUID id,
            String title,
            String content,
            UUID parentNotenodeId,
            LocalDateTime createDate,
            Boolean active,
            Long revision,
            String snippet) {
        this.id = id;
        this.title = title;
        this.content = content;
        this.parentNotenodeId = parentNotenodeId;
        this.createDate = createDate;
        this.active = active;
        this.revision = revision;
        this.snippet = snippet;
    }

    public UUID getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public UUID getParentNotenodeId() {
        return parentNotenodeId;
    }

    public LocalDateTime getCreateDate() {
        return createDate;
    }

    public Boolean getActive() {
        return active;
    }

    public Long getRevision() {
        return revision;
    }

    public String getSnippet() {
        return snippet;
    }

}
