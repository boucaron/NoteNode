package com.notenode.backend.service;

/**
 * ASK 8 ANSWER (c1), 2026-10-27 (docs/P5-PLAN.md item 22's ask list, logs/p25_record_20261027.md sec 13.2 item 8):
 * THE ANSWER OF ONE RESTORE CALL, said ONCE, so no caller has to re-derive it from a row that looks the same either
 * way. A restore of a row that was already active used to travel back to the controller as the row itself - the same
 * 200 with the same body as a restore that actually wrote - and Finding 3 is that lie: `active = true` is the value
 * BOTH cases answer with, so the answer could not tell them apart.
 *
 * THE TWO CASES, and the HTTP each one gets:
 *  - {@link #restored(Object)} - this call marked the row active, something was written (and one history row is
 *    written by the `after_note_update` / `after_notenode_update` triggers, which is why the distinction matters: a
 *    no-op must not look like a change). The controller answers 200 with the row.
 *  - {@link #alreadyActive(Object)} - the row was already active, NOTHING was written: no save, no trigger, no
 *    history row. The controller answers 204 with no body, which is the answer HTTP reserves for "nothing to do and
 *    nothing changed".
 *  - and the third thing a restore service still answers is plain `null` - no such row exists - which stays plain
 *    `null` and stays the controller's honest 404. Restore does not create, on the ruling of 2026-10-25.
 *
 * WHY A TYPE AND NOT A SECOND LOOK AT THE ROW: a controller that re-reads the row, or re-asks the repository whether
 * it was active, is a second account of the one rule the service owns - the same reason `getTrashNotes` adds no
 * filter of its own on top of `NoteRepository.findTrashNotes`. The service is the only place that ever compares the
 * flag; this record is how it hands the comparison over.
 *
 * ONE GENERIC, TWO TWINS: the note side ({@code NoteService#restoreNoteById}) and the folder side
 * ({@code NoteNodeService#restoreNodeById}) are twins in the code, in their javadocs and in their tests, and they are
 * re-shaped together rather than one of them drifting.
 */
public record RestoreOutcome<T>(T row, boolean written) {

    /** This call marked the row active: 200 with the row. */
    public static <T> RestoreOutcome<T> restored(T row) {
        return new RestoreOutcome<>(row, true);
    }

    /** The row was already active and this call wrote nothing: 204, no body. */
    public static <T> RestoreOutcome<T> alreadyActive(T row) {
        return new RestoreOutcome<>(row, false);
    }
}
