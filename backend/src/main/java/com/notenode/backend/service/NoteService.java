package com.notenode.backend.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import com.notenode.backend.exception.NoteAlreadyExistsException;
import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.TreeHasNoRootException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.dto.NoteSearchResult;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;
import com.notenode.backend.repository.NoteRepository;

@Service
public class NoteService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteService.class);


    private final NoteRepository noteRepository;
    private final NoteNodeRepository noteNodeRepository;

    public NoteService(NoteRepository noteRepository,
        NoteNodeRepository noteNodeRepository
    ) {
        this.noteRepository = noteRepository;
        this.noteNodeRepository = noteNodeRepository;
    }

    /**
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "drop"): the method that used to sit under this comment -
     * `getAllNotesSortedByParent`, the service half of `GET /notes/sorted` - is gone with the address it served and
     * with its repository query. Nothing else called it: grep over backend/src/main/java and backend/src/test/java for
     * `getAllNotesSortedByParent` and for `findAllSortedByParentNotenodeId` answered only these three places before
     * they were removed.
     */

    /**
     * P5.10 (2026-10-29): a PAGE of the notes under one folder - the list the notes panel of the browser reads.
     */
    public Page<Note> getAllNotesFromParent(UUID parentNoteNode, Pageable pageable) {
        return noteRepository.findAllByParentNoteNodeId(parentNoteNode, pageable);
    }

    /**
     * P5.5 (2026-10-29). The full-text search read, and the ONLY place that turns the rows `NoteRepository.searchNote`
     * answers into the shape this address sends.
     *
     * WHAT TRAVELS UNTOUCHED, and that is the point of the fix rather than a side effect of it: the text the caller
     * typed. It goes to the repository exactly as it arrived - not split, not quoted, not escaped, not screened for
     * characters here. The old failure came from the DATABASE being asked to read that text as an expression of its own
     * query language, and the fix is the parser the repository asks that language with, not a filter written in Java:
     * a filter here would be a second place that has to know what Postgres counts as an operator, and a second place
     * that can be forgotten.
     *
     * WHAT THIS METHOD DOES NOT DO: it does not sort (the order is the database's, hardest-matching first, then newest,
     * then the row identifier) and it adds no row of its own. Since P5.10 (2026-10-29) one honest exception has to be
     * named out loud: the answer is a PAGE, so the rows past the page this request asks for are not in this answer -
     * `totalElements` says how many there are, and the next page is the same request with `page` one higher. The one
     * other exception is unchanged: a row whose snippet came back NULL is answered as an empty string, so the caller
     * always gets a string it can print.
     */
    public Page<NoteSearchResult> searchNotes(String query, Pageable pageable) {
        final Page<Object[]> rows = noteRepository.searchNote(query, pageable);

        return rows.map(NoteService::toSearchResult);
    }

    /**
     * P5.10 (2026-10-29): the row-to-shape hand-off that used to sit inside `searchNotes` is its own method now, because
     * the page maps each of its rows through it. It says the same thing it said before this piece: the seven slots the
     * native read answers, in the order the query names them, and an empty string when the snippet came back NULL so the
     * caller always gets a string it can print.
     */
    private static NoteSearchResult toSearchResult(Object[] row) {
        return new NoteSearchResult(
                (UUID) row[0],
                (String) row[1],
                (String) row[2],
                (UUID) row[3],
                asLocalDateTime(row[4]),
                (Boolean) row[5],
                row[6] == null ? "" : (String) row[6]);
    }

    /**
     * The one column of the search read that is not a plain Java type. `note.create_date` is `timestamp without time
     * zone`, and what a native read hands back for it depends on the driver and the Hibernate version, not on this
     * file. The entity path never had to look at it because JPA mapped it into the entity's own field. Here it is read
     * by hand, so the three spellings this stack can produce are named, and the value that comes out is the SAME Java
     * type the entity carries - the answer of this address therefore prints its timestamps the way every other note
     * answer prints them.
     */
    private static LocalDateTime asLocalDateTime(Object value) {
        if (value instanceof LocalDateTime when) {
            return when;
        }

        if (value instanceof java.sql.Timestamp stamp) {
            return stamp.toLocalDateTime();
        }

        if (value instanceof java.time.OffsetDateTime offset) {
            return offset.toLocalDateTime();
        }

        return null;
    }

    /**
     * NEW 2026-10-26, THE TRASH LIST OF NOTES (docs/P5-PLAN.md item 21, ruling (c)1): the notes a delete took out of
     * sight, newest first. It is one repository read and this method adds no filter of its own, so the ONE kind this
     * list answers - a note the delete marked - is spelled once, in the query, and not again here. The second kind
     * ruling (d)1 used to name (a note still active under a folder that is marked or gone) was dropped from that query
     * on 2026-10-27, ask 5 answer (b); NoteRepository.findTrashNotes carries the record, including what such a note
     * still gets from GET /notes/parent/{id}.
     *
     * What it is NOT: a list of everything ever deleted. The rows that exist only in history (5 notes and 3 folders,
     * item 18 of the plan) came from hard deletes the old code did and no address of this application can bring them
     * back, so this list cannot name them. There is no purge and no delete-for-good path, on the ruling of 2026-10-25.
     */
    public Page<Note> getTrashNotes(Pageable pageable) {
        return noteRepository.findTrashNotes(pageable);
    }

    
    /**
     * Saves a note.
     *
     * P5.14 commit 2 (THE NOTE HALF OF THE PROTECTED ROOT, logs/p5_f112_answer_d30_ruling.txt, the user's own ruling
     * "we force always to have a least a root" ... "Ok let's do this then right now"). A note whose body carried no
     * parent is FILED ON THE TREE'S ROOT instead of being written with a NULL parent. That is the whole candidate:
     * D-30 was found because a live note with parent_notenode_id NULL could not be listed by any request the shipped
     * app makes - GET /notes/parent/{uuid} takes a uuid, so a NULL parent is unreachable - and the fix that does not
     * rot is the one that makes the unreachable row impossible to create.
     *
     * WHY HERE AND NOT IN THE CONTROLLER: this is the one method every note write goes through (the editor save and
     * the new-note dialog both land here), so the rule is written once. The request shape is NOT changed by it - a
     * body with no parent key is still accepted with 200, which is what NoteControllerTest pins - so nothing the SPA
     * sends today starts failing.
     *
     * WHICH ROOT, spelled so it is not a guess: the ACTIVE root with the EARLIEST create_date
     * (NoteNodeRepository.findActiveRootsByCreateDate). Deterministic when several roots exist, and data-driven like
     * the node guard - when P5.1 adds owner_id, "the owner's oldest root" is the same query with one more predicate.
     *
     * THE ONE CASE THIS CANNOT FILE: a tree with NO active root. It is the state the delete guard at commit 1 exists
     * to prevent, it is not reachable through the shipped endpoints today, and it is answered as a refusal rather
     * than a silent orphan - writing parent NULL again is exactly the defect this rung closes.
     *
     * WHAT THIS METHOD STILL DOES NOT DO, recorded rather than assumed: it does not check that a parent the caller
     * DID name exists. A body carrying parentNotenodeId of a node that is not in the database still writes a dangling
     * row (measured today: ZERO dangling notes and ZERO dangling nodes, logs/p5_f123_data_before_notes.tsv and
     * logs/p5_f122_data_before_nodes.tsv). Closing that is a second behaviour and its own commit, not a passenger on
     * this one (D18).
     *
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your answers "b" and "ii"): what used to sit under this comment was
     * ONE method, `saveNote`, doing two jobs - it inserted when the body carried no identifier and it OVERWROTE the row
     * it found when the body carried one, which is how the browser's editor saved the note already on screen. The two
     * jobs are `createNote` and `updateNote` now, one per verb, and the overwrite half of the create is a refusal.
     * Everything above this paragraph describes the parent-filing rule, and both methods below carry it unchanged.
     *
     * @param toCreate the note to create. A body that names an identifier is refused: no such row is
     *                 {@link UnknownIdentifierException} (400), a row already there is
     *                 {@link NoteAlreadyExistsException} (409, your word "ii").
     * @return the created note, its parent filed on the tree's root when the body carried none
     * @throws TreeHasNoRootException if a parentless note cannot be filed because no active root exists
     * @throws UnknownIdentifierException if the body names a note identifier the database does not have
     * @throws NoteAlreadyExistsException if the body names a note identifier the database already has
     */
    @Transactional
    public Note createNote(Note toCreate) {
        // A create body has three honest outcomes and one dishonest one, and the dishonest one is what used to be the
        // answer. A body naming no identifier inserts a row and this write path supplies the identifier. A body naming
        // an identifier the database does not have used to let the framework fail with its own stale-state error - 500,
        // nothing written - and is refused since 2026-10-25. A body naming an identifier the database ALREADY has used
        // to overwrite that row in silence; since your word "b" it is refused, and the refusal's own sentence is below.
        if (toCreate.getId() != null) {
            if (noteRepository.existsById(toCreate.getId())) {
                LOGGER.warn("Refusing to create a note: the body names identifier {} and a note with that identifier "
                        + "already exists.", toCreate.getId());
                throw new NoteAlreadyExistsException("A create must not name an identifier the database already has: "
                        + "a note with ID " + toCreate.getId() + " already exists.");
            }
            LOGGER.warn("Refusing to create a note: the body names identifier {} and no note with that identifier exists.",
                    toCreate.getId());
            throw new UnknownIdentifierException(
                    "A create must not name an identifier the database does not have: no note with ID "
                            + toCreate.getId());
        }

        fileParentlessOnRoot(toCreate);
        return noteRepository.save(toCreate);
    }

    /**
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24): the edit half, the service side of `PATCH /notes/{noteId}`.
     *
     * WHICH NOTE IS MEANT: the one in the path. The body this address takes is the same shape the create takes - the
     * SPA sends the row it has on screen, `savePayloadFor` in `src/features/editor/useMarkdownEditor.ts` - and the
     * `id` key inside that body is NOT consulted here. A path and a body that name different notes is the caller
     * contradicting itself, and the answer this application gives is the path, because the address is what the client
     * chose. That is a choice, and it is named: the alternative was a refusal, and no ruling asks for one.
     *
     * WHAT AN ABSENT KEY MEANS, ruled 2026-10-29 (docs/P5-PLAN.md item 24's ruling (a), your words "it should be on the
     * tree root"): this path files a note on the tree's root when the body carries no `parentNotenodeId`, EXACTLY as the
     * old whole-row `POST` did - including the case the build initially changed, where the stored row already had a
     * folder and the body said nothing about one. That case moved the note to the top of the tree before, it moves the
     * note to the top of the tree now, and the edit carries the same rule as the create: `fileParentlessOnRoot`, one
     * rule written once, and a tree with no active root refuses rather than writing a parent-NULL row.
     *
     * WHAT THAT MEANS FOR A CALLER, kept in view: an edit whose body happens to omit the folder key files the note on
     * the root. Measured on the live database 2026-10-25 and again 2026-10-26, no note in this database is parentless,
     * and the browser's editor save always carries the parent its row has (`savePayloadFor` copies it whenever the row
     * has one), so no answer this application gives today moves a note - the ruled answer is the one a caller could ask
     * for, not one it asks for.
     *
     * `title`, `content`, `createDate` and `active` are written from the body as they were before - a whole-row save,
     * not a field-by-field merge - because that is what the shipped editor sends and what the shipped answer carried.
     *
     * WHAT IT ANSWERS WHEN THERE IS NO SUCH NOTE: `null`, which its controller answers 404 with the same sentence the
     * rename and move paths use. The create's two refusals are exceptions; this one is a value, because "no note with
     * that identifier" is not a contradiction in the request - it is the ordinary answer of a read for an absent row,
     * and `PATCH /notes/{noteId}/rename` has always answered it that way.
     *
     * @param noteId   the identifier from the path - the note this edit is about
     * @param incoming what the body carries
     * @return the saved note, or null when no note carries that identifier
     */
    @Transactional
    public Note updateNote(UUID noteId, Note incoming) {
        Note stored = noteRepository.findById(noteId).orElse(null);
        if (stored == null) {
            LOGGER.warn("Refusing to edit a note: no note with identifier {}.", noteId);
            return null;
        }

        stored.setTitle(incoming.getTitle());
        stored.setContent(incoming.getContent());
        stored.setCreateDate(incoming.getCreateDate());
        stored.setActive(incoming.getActive());
        stored.setParentNotenodeId(incoming.getParentNotenodeId());
        // Ruling (a) of 2026-10-29: the parent the body names, or the tree's root when it names none - the old POST's
        // rule, kept, not softened. `fileParentlessOnRoot` answers 409 through TreeHasNoRootException when the tree has
        // no active root to file it under.
        fileParentlessOnRoot(stored);

        return noteRepository.save(stored);
    }

    /**
     * The parent-filing rule both note writes share, written once: a note with no parent is filed on the oldest active
     * root, and a tree with no active root is a refusal rather than a row with a NULL parent.
     */
    private void fileParentlessOnRoot(Note note) {
        if (note.getParentNotenodeId() != null) {
            return;
        }
        List<NoteNode> roots = noteNodeRepository.findActiveRootsByCreateDate();
        if (roots.isEmpty()) {
            LOGGER.warn("Note has no parent and the tree has no active root. Refusing to write an orphan.");
            throw new TreeHasNoRootException(
                    "No active root node exists to file this note under, so it cannot be created.");
        }
        NoteNode root = roots.get(0);
        LOGGER.debug("Note has no parent: filing it on root node {}", root.getId());
        note.setParentNotenodeId(root.getId());
    }

    /**
     * Renames the title of a note.
     *
     * @param noteId   the ID of the note to rename
     * @param newTitle the new title for the note
     * @return the updated Note object if successful, or null if the note was not found or an error occurred
     */
    @Transactional
    public Note renameNoteTitle(UUID noteId, String newTitle) {
        try {
            // Fetch the existing note
            Optional<Note> existingNote = noteRepository.findById(noteId);
            if (existingNote.isEmpty()) {
                LOGGER.warn("Note with ID {} not found. Cannot rename title.", noteId);
                return null;
            }

            // Update the note title
            int updatedRows = noteRepository.renameNoteTitle(noteId, newTitle);
            if (updatedRows > 0) {
                LOGGER.debug("Successfully renamed note title for ID {}: {}", noteId, newTitle);
                return noteRepository.findById(noteId).orElse(null); // Return the updated Note
            } else {
                LOGGER.warn("Failed to update note title for ID {}. No rows affected.", noteId);
                return null;
            }
        } catch (Exception e) {
            LOGGER.error("An error occurred while renaming the note title for ID {}: {}", noteId, e.getMessage());
            return null;
        }
    }


     /**
     * Deletes a note by its ID - and since 2026-10-25 "delete" means MARK, not REMOVE.
     *
     * THE RULING THIS CARRIES (the owner's, 2026-10-25, answering the open question about writing a deleted row back
     * with the identifier it used to have): deleting marks the row inactive. The row stays in the table with its
     * identifier, its title, its content and its parent intact, and only the active flag changes. Nothing here removes
     * a row any more, so nothing later has to put one back: the restore path writes an ordinary update of a row the
     * database has, which is the case the create rule already says must keep working. It also stops the cascades from
     * firing - `note.parent_notenode_id` and `notenode.parent_id` both carry ON DELETE CASCADE, and a cascade only
     * travels on a real delete, so marking a folder inactive no longer destroys the notes and folders beneath it.
     *
     * ONE HONEST CONSEQUENCE, stated rather than discovered later: the history row this write leaves behind says
     * UPDATE, not DELETE. The six history triggers fire on what happens to the row, and what happens now is an update
     * of the flag. Nothing is lost - the title, the content and the parent are all in the row and in the history row -
     * but the history no longer carries a word that says "this one was deleted", because no delete happens.
     *
     * P5.9 commit C4 - THE SWALLOW IS GONE ON THIS PATH (ruling 5 "several", logs/p5_f616_answer_items2to5_verbatim.txt,
     * and item 3 of the `ok` in logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt, which named THIS path as one of the
     * three lying 404s this rung fixes).
     *
     * WHAT CHANGED: the catch no longer converts a failure into {@code false}. It keeps the log line it always wrote, then
     * throws {@link StorageFailureException} with its own sentence and the cause intact. Before this commit the client got
     * 404 "Note with ID ... not found." for a row the database had, because a boolean cannot tell "absent" from "the
     * storage said no" - the information was destroyed at :154 and no controller downstream could recover it.
     *
     * WHAT DID NOT CHANGE, and it is the half that keeps the method honest: {@code false} still means ONE thing, the row is
     * genuinely absent, and that is still an honest 404 in NoteController. A refusal about the STATE of the data is not this
     * method's business either (RootNodeUndeletableException / TreeHasNoRootException are node-side and stay node-side).
     *
     * THE NEIGHBOURING SWALLOW IS NAMED AND NOT FIXED: renameNoteTitle directly above catches the same way and answers
     * null, and its 404 therefore lies in the same shape. It is NOT one of the three paths the user ruled, and a fix nobody
     * asked for is not this commit's to make (docs/P5-LOG.md carries it as a leftover of this rung).
     *
     * @param noteId the ID of the note to delete
     * @return true if the note was marked inactive, false ONLY when the row is absent
     * @throws StorageFailureException if the row was there and the storage could not mark it (NOT a false return:
     *         a failure must not reach the controller dressed as absence)
     */
    @Transactional
    public boolean deleteNoteById(UUID noteId) {
        try {
            Optional<Note> existingNote = noteRepository.findById(noteId);
            if (existingNote.isEmpty()) {
                LOGGER.warn("Note with ID {} not found. Deletion aborted.", noteId);
                return false;
            }

            Note marked = existingNote.get();
            marked.setActive(Boolean.FALSE);
            noteRepository.save(marked);
            LOGGER.debug("Note with ID {} marked inactive.", noteId);
            return true;
        } catch (StorageFailureException e) {
            // Deliberately re-raised, not re-wrapped: this method raises the failure itself below, and a failure must not
            // fall into the catch underneath it and be described a second time.
            throw e;
        } catch (Exception e) {
            LOGGER.error("An error occurred while deleting note with ID {}: {}", noteId, e.getMessage());
            // C4: the sentence this method has always written to the server log is now ALSO the client's, carried by
            // ApiProblemAdvice as the one ProblemDetail. C4 changes WHO is told, not WHAT is said - no new wording is
            // invented here (the ruling on wording, item 2 "REWRITE" of logs/p5_f616, belongs to the upload sentences).
            throw new StorageFailureException("An error occurred while deleting note with ID " + noteId
                    + ": " + e.getMessage(), e);
        }
    }

    /**
     * Brings a marked note back: the other half of the ruling that deleting marks instead of removing.
     *
     * WHAT IT DOES to a row the database has and that is marked inactive: it sets the active flag back to true and
     * writes that one update. It does not insert, it does not name an identifier the database does not have, and it
     * does not restore the title, the content or the parent - a delete never changed those, so a restore has nothing
     * to put back.
     *
     * THE THREE OTHER ANSWERS, each with its own meaning and none of them an invention:
     *  - a row that is not in the database at all answers null, which the controller answers with its existing honest
     *    404. A restore cannot create, and it does not pretend to: creating a row under an identifier the database
     *    does not have is the thing this application refuses by ruling.
     *  - a row that is already active answers {@link RestoreOutcome#alreadyActive(Object)} - the row itself, unchanged,
     *    with NOTHING written: no save, no trigger, no history row - and the controller turns that into 204 with no
     *    body (ask 8 answer (c1), 2026-10-27: it used to be answered 200 with the body, indistinguishable from a real
     *    restore). Restoring twice is not a second change and must not leave a second history row behind.
     *  - a marked row whose folder is gone - absent, or still marked inactive - is refused with
     *    {@link ParentFolderMissingException}. Marking the note active inside a hidden folder would put it back where
     *    no request can reach it, because the folder walk keeps only active rows. The folder above comes back first.
     *  - a marked row that carries no folder at all is filed on the oldest active root, which is the ruling this
     *    application already applies when a note is written with no parent, and if the tree has no active root it is
     *    refused with {@link TreeHasNoRootException} for the same reason saveNote refuses it. Measured 2026-10-25:
     *    no note in this database carries a null parent today, so this half is pinned by test and not walked live.
     *
     * @param noteId the ID of the note to bring back
     * @return {@link RestoreOutcome#restored(Object)} for a note this call marked active,
     *         {@link RestoreOutcome#alreadyActive(Object)} for one that was already active and was written nothing, or
     *         null when no such row exists
     * @throws ParentFolderMissingException if the folder this note hung under is absent or still marked inactive
     * @throws TreeHasNoRootException if the note carries no folder and the tree has no active root to take it
     * @throws StorageFailureException if the row was there and the storage could not write the mark back
     */
    @Transactional
    public RestoreOutcome<Note> restoreNoteById(UUID noteId) {
        try {
            Optional<Note> existingNote = noteRepository.findById(noteId);
            if (existingNote.isEmpty()) {
                LOGGER.warn("Note with ID {} not found. Restore aborted.", noteId);
                return null;
            }

            Note toRestore = existingNote.get();
            if (Boolean.TRUE.equals(toRestore.getActive())) {
                LOGGER.debug("Note with ID {} is already active. Nothing written.", noteId);
                return RestoreOutcome.alreadyActive(toRestore);
            }

            UUID parentId = toRestore.getParentNotenodeId();
            if (parentId == null) {
                List<NoteNode> roots = noteNodeRepository.findActiveRootsByCreateDate();
                if (roots.isEmpty()) {
                    LOGGER.warn("Note {} has no folder of its own and the tree has no active root. Restore refused.",
                            noteId);
                    throw new TreeHasNoRootException(
                            "No active root node exists to bring this note back under, so it cannot be restored.");
                }
                toRestore.setParentNotenodeId(roots.get(0).getId());
            } else {
                Optional<NoteNode> parent = noteNodeRepository.findById(parentId);
                if (parent.isEmpty() || !Boolean.TRUE.equals(parent.get().getActive())) {
                    LOGGER.warn("Restore refused for note {}: the folder {} it hung under is absent or still inactive.",
                            noteId, parentId);
                    // ASK 7 ANSWER (b), 2026-10-27: the sentence used to say "is gone", which is false half the time -
                    // the common case is a folder that is only MARKED and can be restored, as the owner's own proof
                    // showed (logs/backend.log:812 refused a note over folder 547107a4-... at 21:35:12, and restored
                    // that folder at 21:35:22). "deleted or missing" is the two branches this check actually covers,
                    // and "deleted" is the word the application prints on such a folder in the browser.
                    // ASK 21 (2026-10-28, your word "reword it"): the sentence used to ORDER the caller - "restore the
                    // folder with ID ... before restoring the note" - and in the missing branch nothing in this
                    // application can obey it, because a folder that is not in the tree cannot be picked and no
                    // address of this application restores a row that is gone. It now says what was refused, names
                    // the folder that blocks it, and stops there. The two branches it covers are unchanged:
                    // `parent.isEmpty()` and a parent still marked inactive.
                    throw new ParentFolderMissingException("This note cannot be restored: the folder it hung under is"
                            + " deleted or missing (folder ID " + parentId + ").");
                }
            }

            toRestore.setActive(Boolean.TRUE);
            Note restored = noteRepository.save(toRestore);
            LOGGER.debug("Note with ID {} marked active again.", noteId);
            return RestoreOutcome.restored(restored);
        } catch (ParentFolderMissingException | TreeHasNoRootException | StorageFailureException e) {
            // Refusals about the state of the data are the answer, not an error, and they must not fall into the catch
            // underneath and be re-described as a storage failure. Same rule as deleteNodeById's root refusal.
            throw e;
        } catch (Exception e) {
            LOGGER.error("An error occurred while restoring note with ID {}: {}", noteId, e.getMessage());
            throw new StorageFailureException("An error occurred while restoring note with ID " + noteId
                    + ": " + e.getMessage(), e);
        }
    }

    /**
     * 
     * @param noteUUID the ID of the note to be moved
     * @param newParentUUID the ID of the notenode where the note is moved
     * @return updated Node or null in case of failure
     */
    @Transactional
    public Note moveNote(UUID noteUUID, UUID newParentUUID ) {

        Objects.requireNonNull(noteUUID);
        Objects.requireNonNull(newParentUUID);

        Optional<Note> existingNote = noteRepository.findById(noteUUID);
        if (existingNote.isEmpty()) {
            LOGGER.warn("Note with ID {} not found. Cannot move it.", noteUUID);
            return null;
        }
        Optional<NoteNode> newParent = noteNodeRepository.findById(newParentUUID);
        if (newParent.isEmpty()) {
            LOGGER.warn("Node with ID {} not found. Cannot move it.", newParentUUID);
            return null;
        } 

        Note toUpdate = existingNote.get();
        NoteNode newP = newParent.get();

        toUpdate.setParentNotenodeId(newP.getId());
        Note updated = this.noteRepository.saveAndFlush(toUpdate);
        LOGGER.debug("Successfully moved note with ID {} to Node with ID = {}", noteUUID, newParentUUID);
        return updated;
    }


    
}
