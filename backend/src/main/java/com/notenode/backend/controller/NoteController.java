package com.notenode.backend.controller;


import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.notenode.backend.dto.NoteSearchResult;
import com.notenode.backend.dto.NoteWriteRequest;
import com.notenode.backend.dto.RenameRequest;
import com.notenode.backend.dto.RevisionRequest;
import com.notenode.backend.exception.MarkedFolderMoveRefusalException;
import com.notenode.backend.exception.MarkedNoteMoveRefusalException;
import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.TreeHasNoRootException;
import com.notenode.backend.model.Note;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.MoveOutcome;
import com.notenode.backend.service.NoteService;
import com.notenode.backend.service.RestoreOutcome;
import com.notenode.backend.web.Paging;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;

@RestController
public class NoteController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteController.class);


    @Autowired
    private NoteService noteService;

    /**
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "drop"): `GET /notes/sorted` WAS this method, and it is
     * gone - address, `NoteService.getAllNotesSortedByParent` and `NoteRepository.findAllSortedByParentNotenodeId`
     * together with it. It answered every note of every folder, a page at a time, and nothing in this application ever
     * asked it: measured 2026-10-29 by name in `src/api/endpoints/noteService.ts`,
     * `src/api/endpoints/nodeService.ts` and `src/api/endpoints/attachmentService.ts`, and its only reader was the
     * probe lists of `scripts/shapes.sh` and `scripts/smoke.sh`, which lost their line for it at the same time. What
     * asks for notes is `GET /notes/parent/{id}` (the notes panel), `GET /notes/inactive` (the trash), and
     * `GET /notes/search`. Dropping this one moves no other answer and changes no body: the address is simply no
     * longer answered, and a caller that still asks GET is answered 405 "Method 'GET' is not supported." - MEASURED on
     * the live backend 2026-10-29, because `PATCH /notes/{noteId}` now maps that very path, so the path exists for a
     * verb and not for GET. An unmapped path is answered otherwise: the probe's own `/this-route-does-not-exist` answers
     * 404 in the same shape.
     */

    /**
     * Fetch the notes of one parent node, ONE PAGE OF THEM (P5.10, 2026-10-29: `page` from 0, default size 50, the cap
     * from `application.yaml`, `sort` refused - see {@link Paging#orderedByTheQuery}).
     *
     * P5.1 row 5 commit 3 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1 and Q3): `Authentication` arrives as a parameter
     * and the ONE reading of it ({@code CallerLogin.loginOf}) is handed to the service, which hands it to the statement.
     * This is not an ownership check and it is not the refusal - Q3 puts both in the declared query and rules that no
     * controller decides ownership; what this layer carries is a NAME, the same name the write paths below already take
     * from the same one reading. If the credentials name nothing, the read answers no rows rather than every row: the
     * predicate is `owner_id = ` a value nothing matches, which is fail-closed. Measured, not assumed, that a real request
     * can reach that case at all: {@code config/SecurityConfig} gates every path of this server except `/login/**`, and
     * the saved smoke pair records an anonymous request answered 401 at the filter chain - and this harness runs no
     * filter chain, which is why its rows now name the caller they hand over.
     *
     * @param parentNoteNodeId the parent node ID as a string
     * @param pageable the page asked for, ordered by the query and not by the request
     * @param authentication what the filter chain put on the request, or {@code null} in a harness that runs none
     * @return one page of notes with the total number of notes under that parent beside them
     */
    @GetMapping("/notes/parent/{parentNoteNodeId}")
    public Page<Note> getAllNotesFromParent(@PathVariable String parentNoteNodeId,
            @PageableDefault(size = 50) Pageable pageable, Authentication authentication) {
        // Read BEFORE the identifier is parsed, so a refusal about a page can never be reported as "Invalid UUID format".
        final Pageable ordered = Paging.orderedByTheQuery(pageable);
        try {
            UUID parentNoteNodeUUID = UUID.fromString(parentNoteNodeId); // Convert String to UUID
            return noteService.getAllNotesFromParent(parentNoteNodeUUID, ordered,
                    CallerLogin.loginOf(authentication));
        } catch (IllegalArgumentException notAnIdentifier) {
            // THE FOLD OF CANDIDATE 4 (docs/P5-PLAN.md section 5, closed on the owner's word of 2026-11-01). This read
            // re-threw an ordinary IllegalArgumentException, which nothing maps, and was measured live on 2026-11-01 15:59
            // local answering 500 with the framework's own body - the same half of candidate 4 the note-history twin was
            // named for, found here by re-probing the address rather than by trusting the entry's own list. It now answers
            // the way every other read of this server answers a bad identifier: 400, the sentence this server already
            // writes, in the one error shape. **A status change, said rather than buried: 500 before, 400 now.**
            LOGGER.error("Invalid UUID format: {}", parentNoteNodeId, notAnIdentifier);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + parentNoteNodeId,
                    notAnIdentifier);
        }
    }

    /**
     * Full-text search over the NOTES of this app (`GET /notes/search?query=...`).
     *
     * P5.5 (2026-10-29): the shape of the answer gained one key and lost no key. Before, this method answered the note
     * entity; now it answers `NoteSearchResult`, which is the same six keys plus `snippet`. The text a caller typed is
     * passed to the service exactly as it arrived - this layer screens nothing, because the fix for the old 500s is the
     * parser the database reads the text with (see `NoteRepository.searchNote`), not a filter written here. An empty
     * query is not special either: it is a search with no word in it. It answered `[]` until P5.10 (2026-10-29) made
     * this read paged; it now answers an empty page - `content` empty, `totalElements` 0 - which is the same fact about
     * the data.
     *
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): `page` from 0, default size 50, the cap from
     * `application.yaml`, `sort` refused for the reason in {@link Paging#orderedByTheQuery}. A search that matches more
     * than one page is now answered a page at a time, hardest-matching first, and `totalElements` says how many matches
     * exist - which is the thing a bare list could not say.
     */
    @GetMapping("/notes/search")
    public Page<NoteSearchResult> searchNotes(@RequestParam String query,
            @PageableDefault(size = 50) Pageable pageable, Authentication authentication) {
        return noteService.searchNotes(query, Paging.orderedByTheQuery(pageable), CallerLogin.loginOf(authentication));
    }

    /**
     * NEW 2026-10-26, THE TRASH LIST OF NOTES (`GET /notes/inactive`), the inactive twin of the note list the browser's
     * notes panel reads, for the rows a delete took out of sight (docs/P5-PLAN.md item 21, ruling (c)1, the user's word).
     *
     * THE NAME SAYS `inactive` AND THE ANSWER NOW MEETS IT (2026-10-27, ask 5 answer (b), logs/p25_record_20261027.md
     * sec 13.2): every row this path answers carries `active = false`, because the query in
     * NoteRepository.findTrashNotes asks for nothing else. A reader used to the 2026-10-26 wording - which put a still
     * ACTIVE note on this list when the folder above it was marked or gone, on ruling (d)1 - should read that ruling's
     * record in the repository: the browser already discarded those rows, and such a note is still answered live by
     * `GET /notes/parent/{id}` when its marked folder is selected. The flag stays a key of every note body this
     * controller answers, so no new field is invented here and no shipped answer changes shape. (P5.10, 2026-10-29, is
     * the change that paragraph cannot speak for: this answer became a page, see the block below.)
     *
     * ITS ANSWERS: 200 with a list of whole `Note` rows, newest first, `[]` when nothing is in the trash - a PAGE since
     * P5.10 (2026-10-29), so an empty trash is an empty `content` with `totalElements` 0. Re-measured
     * 2026-10-27 read-only, because the 2026-10-26 sentence below this line had gone stale on the live data: the
     * database holds 11 notes, 1 of them marked (`to be delete`), so today's honest answer is a ONE-row list, not `[]`.
     * It is a read, so it has no refusal of its own and writes nothing - the restore is what writes, and it is a
     * different address.
     */
    /**
     * P5.10 (2026-10-29): paged the way every list this controller answers is paged - `page` from 0, default size 50,
     * the cap from `application.yaml`, `sort` refused.
     *
     * P5.1 row 5 commit 3 (docs/P5.1-PLAN.md section 3.7 Q5): the trash takes the tree's rule - "delete" here means
     * mark-inactive, so a trash list of another account's marked rows is the same hole with a Restore button on it. The
     * caller's name is carried the same way the note list above carries it, and the judgement is in
     * `NoteRepository.findTrashNotes`, in both of its halves. WHAT THIS ANSWERS DIFFERENTLY TODAY, measured before the
     * filter (docs/P5.1-PLAN.md section 3.8, `C:/msys64/tmp/p6_r30_out.txt`): 3 marked notes exist, all of them
     * `notenodeallowed`'s, so this address goes from 3 rows for a signed-in caller who owns none of them to 3 rows for
     * their owner and 0 for `notenodedemo`.
     */
    @GetMapping("/notes/inactive")
    public Page<Note> getTrashNotes(@PageableDefault(size = 50) Pageable pageable, Authentication authentication) {
        // Hot path: the trash panel asks for this list every time it opens and after every restore.
        LOGGER.debug("getTrashNotes called");
        return noteService.getTrashNotes(Paging.orderedByTheQuery(pageable), CallerLogin.loginOf(authentication));
    }

     /**
     * Save a new note in the system.
     *
     * P5.8 commit 4 (THE FIX ALONE): this path now carries @Valid, and the @NotBlank @Size(max = 255) written on
     * NoteWriteRequest.title is why a blank or oversized title answers 400 instead of being saved. Commit 3 moved the
     * body off the Note entity and left it unannotated ON PURPOSE; the annotations and this @Valid are this commit,
     * alone (D18). Earlier revisions of this comment said the annotation was "the NEXT commit" - re-pointed here so no
     * comment lies about the code it describes (G36 / G50). The shipped process no longer runs the pre-fix classes:
     * backend 14844 was stopped and 31612 started on the user's word at the end of rung P5.8 (docs/P5-LOG.md sec 1's
     * restart row), and javap over the compiled DTO plus the running process' own classpath proved the annotations are
     * carried (logs/p5_f91_javap_notewriterequest.txt, logs/p5_f85_start_backend.txt). What is STILL not witnessed in
     * the browser is the BODY a real rejected request answers - items 10 and 11 of logs/p5_f38_browser_ask_p58.txt,
     * walkable since that restart and answerable only by the user (G46).
     *
     * @param body the note body to be saved
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your words "b" and "ii"): this path CREATES now. The half that used to
     * overwrite the note a body named is off this path: a body naming an identifier the database already has is refused
     * 409 with "A create must not name an identifier the database already has: a note with ID &lt;id&gt; already
     * exists.", and an edit of an existing note goes to `PATCH /notes/{noteId}` below. What is NOT here is the refusal of
     * a second writer over the same note - that is section 6 row 5 (`P5.7`), it needs a column this database does not
     * have, and your word of 2026-10-29 left it in its own row.
     *
     * @return 200 with the saved note (its parent filled by NoteService if the body carried none), or 409 ~~with this
     *         path's String body~~ when the tree has no active root to file a parentless note under
     *         **BEHIND THE FACTS at P5.9 commit C2 and MARKED here, not retyped (G40 / G50): the 409 is
     *         now THROWN and {@code ApiProblemAdvice} answers it as the one RFC-9457 ProblemDetail this rung installs,
     *         with {@code detail} carrying this method's own sentence verbatim. C2 folds SHAPE and rewrites no
     *         sentence (ruling A, logs/p5_f614_answer_item1_A_verbatim.txt; the fold of THIS path is item 1's "on every
     *         moved path").**
     */
    @PostMapping("/notes")
    public ResponseEntity<?> createNote(@Valid @RequestBody NoteWriteRequest body, Authentication authentication) {
        LOGGER.info("Creating a new note with title: {}", body.getTitle());
        try {
            // WHO MADE IT, read here and handed down (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer 2 -
            // the login name - and your answer 4 - every write case): the name comes out of the credentials this
            // request arrived with (`CallerLogin`, the one place it is read) and never out of the body, so a caller
            // cannot stamp its own choice of who it was. The service refuses with 401 when the name is absent.
            return ResponseEntity.ok(noteService.createNote(toNoteEntity(body), CallerLogin.loginOf(authentication)));
        } catch (TreeHasNoRootException e) {
            // P5.14 commit 2: the tree has no active root to file a parentless note on, so the note is refused with
            // 409 rather than written with parent NULL. The request body itself is still valid: a body with no parent
            // key is accepted today and stays accepted, which NoteControllerTest pins.
            // ~~An explicit body is written here instead of a ResponseStatusException because Boot's default error
            // rendering does not carry the reason at all, and a refusal that says nothing is not a refusal. P5.9
            // (ruling D3 = B) replaces this with the one ProblemDetail every error answer shares.~~
            // **BEHIND THE FACTS at P5.9 commit C2 and MARKED here, not retyped (G40 / G50): that promise is now the
            // code. The advice EXISTS (C1, web/ApiProblemAdvice.java) and this refusal now rides it: the throw is a
            // ResponseStatusException whose reason is its own argument and whose CAUSE is kept, and the advice answers
            // it as application/problem+json with that same sentence in detail. The 409 and the sentence are untouched
            // - C2 changes SHAPE only. The LOGGER.warn stays: the warning is for the server log and detail is for the
            // client, and one does not replace the other.**
            LOGGER.warn("Refusing to create a note: {}", e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (ParentFolderMissingException e) {
            // P5.1 ROW 5 COMMIT 11 (docs/P5.1-PLAN.md section 20, the owner's word "Notes should always have a folder").
            // A create that names a folder the delete has marked is refused 409 with the service's own sentence, in the
            // shape the restore path of this controller already gives that exception. Measured before it was written:
            // `C:/msys64/tmp/p6_r141_out.txt` answers 200 and a written row for exactly this request on the stack that
            // predates the change - a note filed inside `deletedchild`, which no read of the tree or of the trash offers.
            LOGGER.warn("Refusing to create a note in an unusable folder: {}", e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        }
    }

    /**
     * EDIT ONE NOTE (`PATCH /notes/{noteId}`) - the other half of the pair your word "b" of 2026-10-29 split out of
     * `POST /notes` (docs/P5-PLAN.md item 24). Until this path existed, the editor's Save went to `POST /notes` whether
     * the note was new or already stored, and the stored one was replaced in silence.
     *
     * WHAT IT TAKES: the same body the create takes (`NoteWriteRequest` - title, content, parent, create date, active),
     * which is what the browser already builds for a save (`savePayloadFor` in
     * `frontend/notenode-app/src/features/editor/useMarkdownEditor.ts`). `PATCH` and not `PUT` because `PUT` means
     * "replace the whole document, absent fields mean absent" and nothing here asks for that; rename, move and restore
     * are already PATCH, so this application now has one spelling for an update.
     *
     * WHICH NOTE: the one in the path. The `id` key inside the body is not consulted - `NoteService.updateNote` writes
     * that choice down, including the fact that a path and a body naming different notes is answered by the path.
     *
     * ITS REFUSALS, each in the one error shape this app uses for every failure: 404 "Note with ID &lt;path&gt; not
     * found." when no note carries that identifier - the sentence the move and restore paths of this controller write,
     * chosen over rename's "not found or could not be updated." because this service half answers absence honestly
     * (it looks the row up and returns null only when the row is not there); and 400 "Invalid UUID format: &lt;path&gt;"
     * for a path that is not an identifier, the same pair rename answers. A tree with no active root answers 409 here
     * through the parent-filing rule, exactly as it does on the create.
     *
     * THE PARENT, ruled 2026-10-29 (item 24's ruling (a), your words "it should be on the tree root"): the folder the
     * body names wins, and a body that names NO folder files the note on the tree's root - the old whole-row `POST`'s
     * rule, kept rather than softened. See `NoteService#updateNote`, which carries it.
     */
    @PatchMapping("/notes/{noteId}")
    public ResponseEntity<?> updateNote(@PathVariable String noteId, @Valid @RequestBody NoteWriteRequest body,
            Authentication authentication) {
        LOGGER.debug("Editing note with ID: {} to content of {} characters", noteId,
                body.getContent() == null ? 0 : body.getContent().length());
        try {
            UUID noteUUID = UUID.fromString(noteId);
            Note edited = noteService.updateNote(noteUUID, toNoteEntity(body), CallerLogin.loginOf(authentication));

            if (edited == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Note with ID " + noteId + " not found.");
            }
            return ResponseEntity.ok(edited);
        } catch (ResponseStatusException e) {
            // A refusal this method raised itself is not a UUID failure: re-raised exactly as raised.
            throw e;
        } catch (ParentFolderMissingException e) {
            // Row 5 commit 11, the save half of the same rule as the create above: the editor's Save writes the FOLDER as
            // well as the title, so it is the address a note can be filed into a hidden or foreign folder through with no
            // verb other than Save asked for. 409, the service's sentence, unchanged on the way through.
            LOGGER.warn("Refusing to edit a note into an unusable folder: {}", e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", noteId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + noteId, e);
        }
    }

    /**
     * The one place the request shape becomes an entity, spelled out rather than hidden: every field is copied,
     * including the ones that are null because the body did not carry them. Copying active unconditionally is what
     * keeps the three shipped cases (key absent -> true, false -> false, explicit null -> null) identical to
     * binding into the entity directly - see NoteWriteRequest's header.
     */
    private static Note toNoteEntity(NoteWriteRequest body) {
        Note note = new Note();
        note.setId(body.getId());
        note.setTitle(body.getTitle());
        note.setContent(body.getContent());
        note.setParentNotenodeId(body.getParentNotenodeId());
        note.setCreateDate(body.getCreateDate());
        note.setActive(body.getActive());
        // P5.7 (2026-10-30): the counter travels with the rest of the body, copied unconditionally like every other key
        // - including the null the DTO carries when the body named nothing, which is the fact the edit path needs to see
        // in order to refuse with its own sentence rather than guess a number.
        note.setRevision(body.getRevision());
        return note;
    }

    /**
     * P5.9 commit C2: both refusals of this path are now THROWN instead of hand-written - the null-result 404 keeps the
     * sentence it always wrote and the bad-UUID 400 keeps "Invalid UUID format: " plus the value the client sent, and
     * {@code ApiProblemAdvice} answers each as the one RFC-9457 ProblemDetail (detail = that sentence verbatim, instance
     * = the refused path, title = the framework's own reason phrase, no type property written). Measured before it was
     * written and pinned afterwards by the two rename tests in NoteControllerTest, both RE-POINTED and neither deleted.
     *
     * THE ORDER OF THE TWO CATCHES IS NOT COSMETICS: the 404 this method now raises is a refusal about DATA, the 400 is
     * about a malformed path variable, and a refusal raised by this method must never fall into the UUID catch - so the
     * ResponseStatusException is re-raised untouched first. What is NOT touched here: nothing. Both halves of this path
     * move and no sentence on it changes.
     */
    @PatchMapping("/notes/{noteId}/rename")
    public ResponseEntity<?> renameNoteTitle(@PathVariable String noteId, @Valid @RequestBody RenameRequest body,
            Authentication authentication) {
        LOGGER.debug("Renaming note with ID: {} to new title: {}", noteId, body.getNewTitle());
        try {
            UUID noteUUID = UUID.fromString(noteId);
            Note updatedNote = noteService.renameNoteTitle(noteUUID, body.getNewTitle(), body.getRevision(),
                    CallerLogin.loginOf(authentication));

            if (updatedNote == null) {
                // C2: thrown, not returned. The sentence is the one this path has always written, verbatim, now in
                // detail. The service returning null for a row it may or may not have is the swallow question C4 owns
                // (ruling 5, "several") - this commit folds SHAPE only, it does not decide that.
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Note with ID " + noteId + " not found or could not be updated.");
            }
            return ResponseEntity.ok(updatedNote);

        } catch (ResponseStatusException e) {
            // A refusal this method raised itself is not a UUID failure: re-raised exactly as raised.
            throw e;
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", noteId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + noteId, e);
        }
    }


    /**
     * P5.9 commit C4 - THE 404 ON THIS PATH IS NOW HONEST, AND IT IS THROWN RATHER THAN WRITTEN.
     *
     * ~~LEFT EXACTLY AS IT IS by C2, on purpose and named: this 404 says "not found" about a row the database may well
     * have - NoteService.deleteNoteById swallows the false at :146 and :154 - and that is the lying 404 C4 fixes in its own
     * commit. Only the 400 half of this path moves in C2.~~ **BEHIND THE FACTS at commit C4 and MARKED here, not retyped
     * (G40 / G50): C4 is that commit. The service no longer converts a storage failure into a false (it throws
     * StorageFailureException, which ApiProblemAdvice answers as 500 - a failure is no longer reported as absence), so the
     * false this method still turns into 404 now means ONE thing: the row is absent. The sentence is kept verbatim and only
     * its SHAPE moves, as on every other C2/C4 path.**
     *
     * WHAT IS NOT touched here: the 200 body ("... deleted successfully.") is a SUCCESS body and this rung folds refusals,
     * and the 400 half stayed folded from C2.
     */
    @DeleteMapping("/notes/{noteId}")
    public ResponseEntity<?> deleteNoteById(@PathVariable String noteId,
            @RequestBody(required = false) RevisionRequest body,
            Authentication authentication) {
        LOGGER.info("Request received to delete note with ID: {}", noteId);
        try {
            UUID noteUUID = UUID.fromString(noteId);
            // P5.7 (2026-10-30, your answer "all of them"): a delete is a write on the note row, and the counter it has
            // to name travels in the body this address used not to have. `required = false` is not slack: a caller that
            // sends no body at all lands on this application's own sentence about the counter it did not name, rather
            // than on a framework complaint about a body it never asked for.
            boolean isDeleted = noteService.deleteNoteById(noteUUID, body == null ? null : body.getRevision(),
                    CallerLogin.loginOf(authentication));

            if (isDeleted) {
                return ResponseEntity.ok("Note with ID " + noteId + " deleted successfully.");
            } else {
                // C4: thrown, not written. "not found" is now a statement this method can back up, because the other way
                // this call can fail is a throw, not a false.
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Note with ID " + noteId + " not found.");
            }
        } catch (ResponseStatusException e) {
            // Same rule as the rename and move paths: a refusal this method raised is not a UUID failure.
            throw e;
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", noteId);
            // C2: the same fold as the rename path's 400 - same sentence, now carried in detail by the advice.
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + noteId, e);
        }
    }

    /**
     * NEW 2026-10-25, the restore half of the ruling that deleting marks a row inactive instead of removing it.
     * `PATCH /notes/{noteId}/restore` brings one marked note back, and it is an update of a row the database has -
     * never an insert, and never a create naming an identifier, which this application refuses by ruling.
     *
     * ITS FIVE ANSWERS, each in the one error shape this application already shares except the 200 and the 204:
     *  - 200 with the restored note, keys alphabetical like every other body of this controller - and ONLY for a note
     *    this call actually marked active.
     *  - 204 with NO body for a note that was already active (ask 8 answer (c1), 2026-10-27). It used to be answered
     *    200 with the whole row, which made "something changed" and "nothing was written" the same answer; the service
     *    now hands the distinction over as RestoreOutcome and this path says it out loud. Nothing is written behind a
     *    204: no save, no trigger, no history row.
     *  - 404 with this path's own sentence, "Note with ID ... not found.", when no such row exists. Restore does not
     *    create, so a row that is physically gone cannot be brought back here - the gap this ruling closes by making
     *    sure no row ever becomes physically gone.
     *  - 409 with the sentence the service wrote, when the folder the note hung under is absent or still marked
     *    inactive. The folder above comes back first, and the refusal names it.
     *  - 400 "Invalid UUID format: ..." for a path that is not an identifier, same as its neighbours.
     */
    @PatchMapping("/notes/{noteId}/restore")
    public ResponseEntity<?> restoreNoteById(@PathVariable String noteId,
            @RequestBody(required = false) RevisionRequest body,
            Authentication authentication) {
        LOGGER.info("Request received to restore note with ID: {}", noteId);
        try {
            UUID noteUUID = UUID.fromString(noteId);
            // P5.7 (2026-10-30): the restore names the state it writes from, for the same reason the delete above does,
            // and with the same optional body. A restore that writes nothing - the row already active, answered 204 -
            // still had to name a counter to get to that answer, and a row that moved since the caller read it is refused.
            RestoreOutcome<Note> outcome = noteService.restoreNoteById(noteUUID,
                    body == null ? null : body.getRevision(), CallerLogin.loginOf(authentication));
            if (outcome == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Note with ID " + noteId + " not found.");
            }
            if (!outcome.written()) {
                LOGGER.info("Note with ID {} is already active: nothing written, answered 204.", noteId);
                return ResponseEntity.noContent().build();
            }
            return ResponseEntity.ok(outcome.row());
        } catch (ResponseStatusException e) {
            // A refusal this method raised is not a UUID failure and must not be re-described by one.
            throw e;
        } catch (ParentFolderMissingException e) {
            LOGGER.warn("Restore refused for note {}: {}", noteId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (TreeHasNoRootException e) {
            LOGGER.warn("Restore refused for note {} with no folder of its own: {}", noteId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", noteId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + noteId, e);
        }
    }

    @PatchMapping("/notes/{noteId}/move/{newParentUUID}")
     public ResponseEntity<?> moveNote( 
        @PathVariable("noteId") UUID noteId,
        @PathVariable("newParentUUID") UUID newParentUUID,
        @RequestBody(required = false) RevisionRequest body,
        Authentication authentication) {
        LOGGER.debug("Move note with ID: {} to new parent: {}", noteId, newParentUUID);
        try {

            // P5.7 (2026-10-30): the move is a write on the NOTE row, so the note row's counter guards it. The folder it
            // moves into is not written by this path and is not claimed here. The folder move this address is the twin of
            // is docs/P5-PLAN.md item 26, opened and ruled on 2026-10-30 - see `NoteNodeMoveController`. Since your two
            // words of 2026-10-31 ("same story, the node is deleted you cannot move the note", then "A deleted note should
            // not be movable, you should restore it first just like for the node") it is the twin of TWO of that
            // controller's refusals: a destination the delete has marked, and the note being moved itself, are both refused
            // 409 with the service's own sentence - which is the whole of what this address adds.
            MoveOutcome<Note> outcome = noteService.moveNote(noteId, newParentUUID,
                    body == null ? null : body.getRevision(), CallerLogin.loginOf(authentication));
            if (outcome == null) {
                // C2: thrown with this path's OWN sentence, unchanged - it names BOTH ids, which is the honest thing
                // this particular 404 does and the reason the sentence is not simplified on the way through.
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Note with ID " + noteId + " not found or parent not found " + newParentUUID + ".");
            }
            if (!outcome.written()) {
                // Your word of 2026-10-31, "Yes same job": the note move answers the nothing-written case the folder move
                // and both restore addresses answer - 204, NO body, nothing saved, no counter moved, nobody stamped, no
                // history row. The counter claim was judged before it, so a caller holding an out-of-date number was
                // refused 409 a moment ago rather than answered 204 here.
                LOGGER.info("Note with ID {} already hangs under {}: nothing written, answered 204.", noteId,
                        newParentUUID);
                return ResponseEntity.noContent().build();
            }
            return ResponseEntity.ok(outcome.row());

        } catch (ResponseStatusException e) {
            // Same rule as the rename path: a refusal about data is not a UUID failure.
            throw e;
        } catch (MarkedFolderMoveRefusalException | MarkedNoteMoveRefusalException e) {
            // Your word of 2026-10-31, both halves ("same story, the node is deleted you cannot move the note", then "A
            // deleted note should not be movable, you should restore it first just like for the node"). 409 and not 400,
            // for the reason the folder move's own marked refusals give: the request is well formed and names rows the
            // database has, and it conflicts with the state of the tree or of the row. The sentence is the service's,
            // character for character - this address invents nothing.
            LOGGER.warn("Move refused for note {}: {}", noteId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: noteId = {}, newParentUUID = {}", noteId, newParentUUID);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Invalid noteId UUID format: " + noteId + " newParentUUID format: " + newParentUUID, e);
        }
    }
}