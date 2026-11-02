package com.notenode.backend.service;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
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


import com.notenode.backend.exception.DuplicateNoteTitleException;
import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.MarkedFolderMoveRefusalException;
import com.notenode.backend.exception.MarkedNoteMoveRefusalException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.NoteAlreadyExistsException;
import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.StaleRevisionException;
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
    /**
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 2): the note's OWN text is what says which files
     * belong to it, and this is the one moment that text is known to the server for every note - so this is where the
     * pairing happens. `NoteAttachmentLinkService`'s own header carries the three measured facts that made the choice
     * (the editor's upload names no note, a new note has no row at upload time, and a link is text the user can copy);
     * what belongs here is only why it hangs off THESE two methods and no others: `createNote` and `updateNote` are the
     * two writes that carry content, and the four other writes of this class - rename, delete, restore, move - change
     * no content, so they change no link set and do not call it.
     */
    private final NoteAttachmentLinkService attachmentLinkService;

    public NoteService(NoteRepository noteRepository,
        NoteNodeRepository noteNodeRepository,
        NoteAttachmentLinkService attachmentLinkService
    ) {
        this.noteRepository = noteRepository;
        this.noteNodeRepository = noteNodeRepository;
        this.attachmentLinkService = attachmentLinkService;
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
     *
     * P5.1 row 5 commit 3 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1): the caller's login travels to the read now, as
     * the value the owner predicate is judged against. THIS METHOD DOES NOT JUDGE OWNERSHIP - it carries one name from
     * the credentials to the statement that does the judging, which is what Q3 rules for every refusal of these two
     * tables ("no ownership check in a controller", and the predicate in the declared thing). The name is read in
     * {@code controller/NoteController} by {@code CallerLogin.loginOf}, the same one reading the six writes of this
     * service already write their who from: no address takes an owner from a body, a query string or a path.
     */
    public Page<Note> getAllNotesFromParent(UUID parentNoteNode, Pageable pageable, String callerLogin) {
        return noteRepository.findAllByParentNoteNodeId(parentNoteNode, pageable, callerLogin);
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
    public Page<NoteSearchResult> searchNotes(String query, Pageable pageable, String callerLogin) {
        final Page<Object[]> rows = noteRepository.searchNote(query, pageable, callerLogin);

        return rows.map(NoteService::toSearchResult);
    }

    /**
     * P5.10 (2026-10-29): the row-to-shape hand-off that used to sit inside `searchNotes` is its own method now, because
     * the page maps each of its rows through it. It says the same thing it said before this piece: the seven slots the
     * native read answers, in the order the query names them, and an empty string when the snippet came back NULL so the
     * caller always gets a string it can print.
     */
    private static NoteSearchResult toSearchResult(Object[] row) {
        // P5.7 (2026-10-30): the native read answers EIGHT slots now, not seven - `n.revision` was put between the six
        // note columns and the snippet, so the order here is the order the query names them, and the snippet moved from
        // index 6 to index 7. `NoteSearchResult` carries the eighth value so a note opened from a search hit can be
        // saved: a hit that could not name its row's counter would be a note this application refuses to edit.
        return new NoteSearchResult(
                (UUID) row[0],
                (String) row[1],
                (String) row[2],
                (UUID) row[3],
                asLocalDateTime(row[4]),
                (Boolean) row[5],
                (Long) row[6],
                row[7] == null ? "" : (String) row[7]);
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
    public Page<Note> getTrashNotes(Pageable pageable, String callerLogin) {
        return noteRepository.findTrashNotes(pageable, callerLogin);
    }

    /**
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 5 as recommended): does a note with this
     * identifier exist. It exists so that `GET /attachments/list?noteId=...` can say "no such note" instead of answering
     * an empty page about a note the caller asked for by name - an absent note is stated, and this application has
     * never been read as answering "nothing here" when what it means is "nothing with that identifier exists".
     *
     * A plain existence read, on a row no caller is writing, so it names no counter and guards nothing: the question is
     * whether a row exists, not whether this caller is allowed to overwrite it. Marked notes INCLUDED, deliberately -
     * a marked note exists, it keeps its links (your answer 3 (a)), and its attachments list is exactly what a user
     * looking at that note wants to see before restoring it.
     *
     * P5.1 ASK 10 COMMIT 2 (2026-11-02, ruling A6, the owner's word "a"): IT NOW ASKS FOR ONE CALLER, AND IT IS THE
     * LAST `existsById` IN THIS FILE. The question "does this note exist" stopped being a question about the database
     * and became a question about the caller's reach: `countNotesOfCaller` carries `AND n.ownerId = :caller`, a note of
     * another account answers `false`, and the address answers its 404 with the sentence an absent note gets - which is
     * ruling A6's "naming a note that is not yours answers 404 (the existence check becomes caller-scoped)". Why a
     * declared statement and not the inherited read: an inherited `existsById` cannot be handed a predicate, which is
     * the fact `service/OwnershipGuard` exists for, and a guard cannot judge a row this read never loads - it is asked
     * only of rows that exist, which `OwnershipGuardTest` pins.
     *
     * THE CONSEQUENCE, said where the answer changes: a `noteId` of another account and a `noteId` nobody has now sound
     * identical to the caller. Ruling A6 was taken with that named; it closes half of the 403-versus-404 existence
     * oracle open ask B2 of docs/P5.1-PLAN.md section 23 carries, and leaves the other half (a foreign note ROW answered
     * 403 where an absent one answers 404, on the five note write addresses) where it stands.
     *
     * @param noteId     the identifier the caller named
     * @param callerLogin the login {@code CallerLogin} read out of the credentials, which may be null - and null matches
     *                    no row, which is the answer this phase rules for a caller with no name
     * @return true when the CALLER has a note with that identifier, marked or not
     */
    public boolean noteExists(UUID noteId, String callerLogin) {
        return noteRepository.countNotesOfCaller(noteId, callerLogin) > 0;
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
     * @throws DuplicateNoteTitleException if another note of the folder this one would be written into already carries
     *         this exact title (your word "a" of 2026-10-31; the folder judged is the one named AFTER
     *         {@code fileParentlessOnRoot} has run, because for a body that named no parent the folder the row really
     *         lands in is the root it was just filed on)
     */
    @Transactional
    public Note createNote(Note toCreate, String callerLogin) {
        // P5.4 follow-up (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer "every write case"): a create is a
        // write, so it names its caller before anything about the body is judged - the order the version restore states
        // and every write of both tables now keeps. A create whose credentials name no user is refused 401 with the
        // sentence `CallerLogin.requireName` builds, and nothing is inserted.
        CallerLogin.requireName(callerLogin, "note", "create");

        // A create body has three honest outcomes and one dishonest one, and the dishonest one is what used to be the
        // answer. A body naming no identifier inserts a row and this write path supplies the identifier. A body naming
        // an identifier the database does not have used to let the framework fail with its own stale-state error - 500,
        // nothing written - and is refused since 2026-10-25. A body naming an identifier the database ALREADY has used
        // to overwrite that row in silence; since your word "b" it is refused, and the refusal's own sentence is below.
        if (toCreate.getId() != null) {
            // P5.1 ROW 5 ROW 6 (2026-11-02, docs/P5.1-PLAN.md section 21 item 3): the read that answers "is this row
            // there" on this path is `findById`, the read every other path of this service already asks, and not the
            // inherited `existsById`. Nothing about the ANSWER moved - the same two refusals, in the same order, with the
            // same two sentences and the same statuses - and this commit adds NO guard: a body naming an identifier is
            // refused for the identifier, whichever account owns the row on the other side of it, which is the ruling of
            // 2026-10-25 and of your word "b" ("ii"), and `NoteServiceTest` pins both halves. What moved is which of the
            // two inherited reads of `NoteRepository` a note CREATE reaches for, and 3.7's count of them (the inherited
            // reads a declared predicate cannot reach) goes down by one on the write path: `findById` hands back a row,
            // and a row is something this application has one place to judge (`service/OwnershipGuard`), while a boolean
            // is something it can only react to. The row read here is read and thrown away on purpose: a create that is
            // refused may not copy, describe or reveal anything about the row it collided with, so the sentence below
            // names the identifier the body carried and nothing the stored row holds.
            Optional<Note> storedRowTheIdentifierNames = noteRepository.findById(toCreate.getId());
            if (storedRowTheIdentifierNames.isPresent()) {
                // THE 250-251 SENTENCE, travelling with the read it now sits beside rather than staying where the
                // boolean answer put it: the warn names the fact the read just established.
                LOGGER.warn("Refusing to create a note: the body names identifier {} and a note with that identifier "
                        + "already exists.", toCreate.getId());
                throw new NoteAlreadyExistsException("A create must not name an identifier the database already has: "
                        + "a note with ID " + toCreate.getId() + " already exists.");
            }
            LOGGER.warn("Refusing to create a note: the body names identifier {} and no note with that identifier exists.",
                    toCreate.getId());
            throw new UnknownIdentifierException(
                    "A create must not name an identifier the database does not have: no note with ID "
                            + toCreate.getId() + ".");
        }

        UUID folderTheBodyNamed = toCreate.getParentNotenodeId();
        fileParentlessOnRoot(toCreate, callerLogin);
        // THE FOLDER THE BODY NAMED IS JUDGED BEFORE THIS WRITE FILES ANYTHING INTO IT (2026-11-02, P5.1 row 5 commit
        // 11, docs/P5.1-PLAN.md section 20, the owner's word "Notes should always have a folder" and then "Fix the data,
        // and check the schema to enforce that, and also we need to update the backend and the frontend to prevent it.
        // So everything is aligned"). THE COMMENT WRITTEN AT P5.14 COMMIT 2, saying this method "does not check that a
        // parent the caller DID name exists", is left where it was written and is no longer true of this file: measured
        // live at `C:/msys64/tmp/p6_r141_out.txt`, a `POST /notes` naming a folder the delete had already marked answered
        // **200 with a row written** (`id 67401239-b298-4cc8-9e4f-ebdb47d77e3f`, `parentNotenodeId
        // 547107a4-…` = `deletedchild`) - a note created into a place no read of the tree and no read of the trash will
        // ever offer, which is what "has a folder" means when the folder is a hole. The half this commit does NOT change
        // is also measured in the same run: a body naming a folder the database does not have answers **400 "This request
        // names a folder the tree does not have: the write was refused."** today, through `web/ApiProblemAdvice` and the
        // foreign key `note_parent_notenode_id_fkey`, and that answer stays exactly as it is - see the helper below.
        if (folderTheBodyNamed != null) {
            requireUsableParentFolder(folderTheBodyNamed, callerLogin, "create");
        }
        // THE TITLE RULE (your word "a" of 2026-10-31, docs/P5-ITEM26-STOP-20261031-1755.md "WHAT REMAINS" item 1, read
        // (a): a duplicate title under the same folder is refused, on BOTH write paths or the second one is a loophole).
        // It is judged HERE, after the parent is settled and before anything is written: a create that is refused must
        // write nothing, no row and no history row, and the identifier refusals above keep their place in the order -
        // a body naming a stolen identifier is refused for the identifier it stole, not for its title.
        TitleGuard.refuseIfClashing(
                noteRepository.findNotesHoldingTitle(toCreate.getParentNotenodeId(), toCreate.getTitle(),
                        callerLogin),
                "note", "create", toCreate.getTitle(), toCreate.getParentNotenodeId());
        // P5.7 (2026-10-30, your answer "start at zero"): a new row's first counter is 0, whatever the body named. A
        // create has nothing to conflict with - there is no earlier state of this row to be out of date against - so a
        // claim on a create is not judged, it is answered: the row starts at 0 and the answer the client gets carries 0.
        // Ignoring it rather than refusing it is a choice, and `createNoteIgnoresAnyRevisionTheBodyNames` pins it.
        toCreate.setRevision(0L);
        // WHO WROTE THIS ROW, stored on the row itself (item 28, your answer 4): the name read out of the credentials
        // by `CallerLogin` in the controller, and the server's own moment. `create_date` is a different fact - the
        // moment the row was made - and this stamp does not touch it. **RE-TYPED 2026-11-01, because your word "(b)" on
        // item 28's open half made the sentence here wrong: it used to read "supplied by the body today".** It is not
        // supplied by the body any more: `model/Note` maps the column `insertable = false`, the INSERT omits it, the
        // column's own `DEFAULT CURRENT_TIMESTAMP` answers it on the database's clock, and
        // `@Generated(event = INSERT)` reads that stored value back before this method hands the row to its caller - so
        // the `createDate` in a create ANSWER is now the stored one, whatever the body named. A body still BINDS a
        // `createDate` (the DTO is untouched and `NoteControllerTest` pins the binding); the value simply never reaches
        // the statement. `NoteService.createNote` itself writes no date and never did.
        toCreate.setLastChangedBy(callerLogin);
        toCreate.setLastChangedAt(OffsetDateTime.now());
        // WHO THE ROW BELONGS TO, from its first moment (2026-11-01, P5.1, docs/P5.1-PLAN.md section 3.7 Q7 - the
        // recommendation you took, which puts the write paths BEFORE the read filters for exactly this reason).
        // A create is the only place a note row is MADE, so a create is the only place it can be given an owner, and
        // `setup/sql/p5_23_ownerIsTheLogin.SQL` wrote the column with NO DEFAULT so this line could not be papered over
        // by the schema: a row born with no owner is a row no filter of row 5 can show to anybody. The value is the
        // login `CallerLogin` already read for the who-stamp above - one reading of a caller, folded into one helper in
        // the commit before this one (section 3.7 Q9). A body cannot name an owner at all: `dto/NoteWriteRequest`
        // carries no such field (measured: id, title, content, parentNotenodeId, createDate, active, revision), so the
        // caller is the only source. And no write below this line ever MOVES an owner - a rename, a save, a move, a
        // mark, a restore and a version restore all leave a note owned by whoever owns it.
        toCreate.setOwnerId(callerLogin);
        Note created = noteRepository.save(toCreate);

        // P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the pairing is written AFTER the note row exists, not
        // before. `note_attachment.note_id` carries a foreign key to this row, so a link written first would be a link
        // naming a note the database does not have; and the row this create supplies its own identifier for, so the
        // identifier a link can point at only exists after this save. Same transaction, one call, and the create's
        // content is exactly what a save carries - which is why a note created from pasted markdown is paired at the
        // moment it is created, with no second request from the browser.
        // P5.1 ASK 10 COMMIT 5 (2026-11-02, your ruling "It should be I have this file"): the pairing is asked FOR THE
        // CALLER, out of the same login `requireName` just cleared and this row was written with - not read back out of
        // the row, which would be a second source of one fact.
        attachmentLinkService.syncNote(created.getId(), created.getContent(), callerLogin);

        return created;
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
     * `title`, `content`, `parentNotenodeId` and `active` are written from the body as they were before - a whole-row
     * write, not a field-by-field merge - because that is what the shipped editor sends and what the shipped answer
     * carried. WHAT IS NOT WRITTEN, and was not written before this piece either: `createDate`. The entity maps it
     * `updatable = false`, Hibernate leaves a non-updatable column out of the UPDATE its `save` used to issue, and the
     * guarded statement `editNoteRow` names the same four columns and no date - so an edit has never moved a note's
     * creation date, whatever the body named, and it still does not. `revision` is the fifth column this write sets.
     *
     * WHAT IT ANSWERS WHEN THERE IS NO SUCH NOTE: `null`, which its controller answers 404 with the same sentence the
     * rename and move paths use. The create's two refusals are exceptions; this one is a value, because "no note with
     * that identifier" is not a contradiction in the request - it is the ordinary answer of a read for an absent row,
     * and `PATCH /notes/{noteId}/rename` has always answered it that way.
     *
     * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your answers "all of them" and "json"): THE BODY NOW NAMES THE
     * COUNTER IT EDITED FROM, and this method is what judges it. The claimed number arrives on the entity the
     * controller built from the body (`NoteWriteRequest.revision`, copied by `NoteController#toNoteEntity` like every
     * other key of that body), it is compared with the number the stored row carries, and one of three things happens:
     * the request named nothing -> 400 through `RevisionGuard`; the number does not match -> 409, nothing written; the
     * number matches -> the write goes through `NoteRepository#editNoteRow`, which names the same number in its own
     * WHERE and answers zero rows - the same 409 - if a concurrent writer moved the row between this read and that
     * statement. A successful edit comes back with the counter one higher than the caller named.
     *
     * WHY THE ROW IS NO LONGER LOADED, MUTATED AND SAVED: `save(stored)` writes what is in memory, which is the state
     * THIS transaction read a moment ago. The guarded statement writes what the database has now, and refuses if that
     * has moved. Same fields, same rule about the parent, and the race closes in the database instead of being hoped
     * away by a comparison.
     *
     * @param noteId   the identifier from the path - the note this edit is about
     * @param incoming what the body carries, including the counter the caller read the row at
     * @return the saved note with its counter raised by one, or null when no note carries that identifier
     * @throws MissingRevisionException if the body named no counter at all (400)
     * @throws StaleRevisionException if the counter the body names is not the one the row carries (409), or if a
     *         concurrent write moved the row between this method's read and its own guarded statement
     * @throws DuplicateNoteTitleException if the folder the row LANDS IN already carries the title the body names (409)
     *         - a save writes a title AND a folder, so it can put a note beside another one of the same title without a
     *         rename ever being asked for
     */
    @Transactional
    public Note updateNote(UUID noteId, Note incoming, String callerLogin) {
        // The who is judged first, on the order `NoteVersionRestoreService` states and every write of both tables now
        // keeps: a write that cannot name its caller is refused before it is asked whether the row is stale.
        CallerLogin.requireName(callerLogin, "note", "save");

        long expected = RevisionGuard.required(incoming.getRevision(), "note", "save");

        Note stored = noteRepository.findById(noteId).orElse(null);
        if (stored == null) {
            LOGGER.warn("Refusing to edit a note: no note with identifier {}.", noteId);
            return null;
        }

        // WHO MAY WRITE THIS ROW (2026-11-01, P5.1 row 5 commit 5, docs/P5.1-PLAN.md section 3.7 Q2 and Q3): the row this
        // method already loaded, judged against the login the credentials carried, BEFORE the counter is judged - the
        // order is the decision, and it is stated on `service/OwnershipGuard`: a caller who does not own the row is
        // refused 403 and learns nothing about its state, where judging the counter first would answer 409 to the same
        // stranger and tell them the counter they named was wrong. This is the half the SQL cannot reach - `findById` is
        // an inherited method with no WHERE a predicate could sit in - and the guarded statement below keeps its own
        // `AND n.ownerId = :caller` as the second line whatever this one answers.
        OwnershipGuard.requiredNote(stored, callerLogin, "save");

        // Staleness is judged before anything else on this path is judged, including the parent-filing rule: a caller
        // looking at an old view of the row is not in a position to ask anything else of it.
        RevisionGuard.matches(expected, stored.getRevision(), "note", "save");

        // Ruling (a) of 2026-10-29: the parent the body names, or the tree's root when it names none - the old POST's
        // rule, kept, not softened. It runs on the DETACHED row the body made, never on the managed row the guard just
        // read, so nothing here leaves a dirty entity for the transaction to flush behind the guarded statement's back.
        UUID folderTheBodyNamed = incoming.getParentNotenodeId();
        fileParentlessOnRoot(incoming, callerLogin);

        // THE FOLDER THE BODY NAMED IS JUDGED, on the same rule the create now carries (row 5 commit 11, docs/P5.1-PLAN.md
        // section 20). This path writes the FOLDER as well as the title, so an editor Save could move a note into a
        // folder its owner does not own, or into one the delete has hidden, with no verb other than Save asked for.
        if (folderTheBodyNamed != null) {
            requireUsableParentFolder(folderTheBodyNamed, callerLogin, "save");
        }

        // THE TITLE RULE, on the path the ruling of 2026-10-31 did not name (your word "do all of it", item 16 of the
        // older opens in docs/P5-ITEM26-STOP-20261031-1755.md). A rule written on create and rename only is a rule the
        // editor's Save walks straight around: `editNoteRow` writes `title`, and it writes the FOLDER too, so one Save
        // can move a note into a folder that already carries its title, or type a title that folder already has. The
        // judgement is made against the folder the row LANDS IN - after `fileParentlessOnRoot`, for the same reason the
        // create half judges after it - with this row excluded, because a save that keeps the title it already has is
        // the ordinary case of a save and must stay allowed.
        TitleGuard.refuseIfClashing(
                noteRepository.findNotesHoldingTitleOtherThan(incoming.getParentNotenodeId(), incoming.getTitle(),
                        noteId, callerLogin),
                "note", "save", incoming.getTitle(), incoming.getParentNotenodeId());

        int written = noteRepository.editNoteRow(noteId, incoming.getTitle(), incoming.getContent(),
                incoming.getParentNotenodeId(), incoming.getActive(), callerLogin, OffsetDateTime.now(),
                expected, expected + 1, callerLogin);
        if (written == 0) {
            throw RevisionGuard.wroteNothing("note", "save");
        }

        LOGGER.debug("Edited note {} with the counter it named ({}) - the row now carries {}.", noteId, expected,
                expected + 1);

        Note writtenRow = readBackAfterGuardedWrite(noteId, "save");

        // P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 2 and your word on the full re-sync): the
        // link set of this note is rewritten from the content this save wrote. It runs AFTER the guarded statement has
        // answered one row written, and that ordering is the whole design: a save that refused (400 for naming no
        // counter, 409 for a row that moved) changes no link row either, because this line is never reached. The
        // content read here is the content the row now carries, read back from the row rather than taken on trust from
        // the body - the same read the ANSWER is built from, so the pairing and the answer cannot disagree.
        // P5.1 ASK 10 COMMIT 5, the same caller this write required before it touched the row: a link this save writes is
        // now only written for a file row THIS account holds a row for.
        attachmentLinkService.syncNote(noteId, writtenRow.getContent(), callerLogin);

        return writtenRow;
    }

    /**
     * P5.7 (2026-10-30): the row a guarded write just wrote, read back so the ANSWER can carry the counter the row now
     * carries - which is what lets the browser save the same note twice without refusing its own second save.
     *
     * WHY A FAILURE AND NOT A `null`: a guarded statement has just confirmed it wrote this very row, so a read that
     * answers nothing is a contradiction in the storage rather than an honest answer about the data. Returning null
     * here would reach a controller that answers 404 "Note with ID ... not found." about a row the database has -
     * exactly the lying 404 P5.9 commit C4 removed from the delete path, and this piece does not put one back. So it is
     * {@link StorageFailureException}, 500, in the shape C4 established: the row was there and the storage could not
     * carry the request out.
     */
    private Note readBackAfterGuardedWrite(UUID noteId, String action) {
        Note written = noteRepository.findById(noteId).orElse(null);
        if (written == null) {
            LOGGER.error("Note with ID {} was written by the {} guard and could not be read back.", noteId, action);
            throw new StorageFailureException("Note with ID " + noteId + " was written and could not be read back.",
                    new IllegalStateException("the guarded " + action + " write on note " + noteId
                            + " reported one row written and the read back of that same id answered nothing"));
        }
        return written;
    }

    /**
     * THE FOLDER A NOTE WRITE IS ABOUT TO FILE THE NOTE INTO, JUDGED BEFORE THE WRITE (NEW at P5.1 row 5 commit 11,
     * 2026-11-02, docs/P5.1-PLAN.md section 20 - the owner's word "Notes should always have a folder", and then "Fix the
     * data, and check the schema to enforce that, and also we need to update the backend and the frontend to prevent it.
     * So everything is aligned").
     *
     * WHY IT EXISTS. "Always has a folder" is only a rule about the note if the folder is one the note's owner can stand
     * in. Two answers were measured and neither was refused: `C:/msys64/tmp/p6_r141_out.txt` reads a create naming a
     * MARKED folder answering 200 and writing the row, and the shipped text of `moveNote` and `NoteNodeMoveService`
     * spells out, in the open, that the destination folder "is deliberately NOT guarded" - 3.7 Q1(a)'s consequence, with
     * `notenodeallowed` free to file its own note inside `notenodedemo`'s tree where `notenodedemo` cannot see it. After
     * row 5 commit 9 hid a foreign tree from its viewer, that half was still WRITING into it.
     *
     * WHAT IT REFUSES, in the order the refusals of this application already keep: ownership first, because a caller who
     * does not own the folder must not be told whether that folder is deleted, hidden or standing (`OwnershipGuard`'s
     * own stated order, and `ForeignRowException` 403); then a folder the delete has marked, in the type and the sentence
     * the restore path already uses for the same fact - `ParentFolderMissingException`, "the folder it hung under is
     * deleted or missing", 409 through the controller that carries it.
     *
     * WHAT IT DOES NOT CHANGE, named because "check the schema" tempts a second answer. A folder the database does not
     * HAVE is not refused here: the row the write reaches hits the foreign key `note_parent_notenode_id_fkey` (measured
     * real, `C:/msys64/tmp/p6_r139_out.txt`) and `web/ApiProblemAdvice` already answers that 400 with its own
     * folder-shaped sentence - measured live at `p6_r141_out.txt` probe A. Reaching for that honest 400 from here would
     * replace a sentence this application already writes with one that says less. The move path is the same case: a
     * destination that is not there keeps answering its own 404 naming BOTH identifiers, pinned in `moveNote`'s own text.
     *
     * WHERE IT IS NOT CALLED, and why: a note filed by `fileParentlessOnRoot` is filed on one of THE CALLER'S OWN active
     * roots (row 5 commit 10 made that list the caller's), so the folder that filing produces is usable by construction
     * and needs no read to prove it. `NoteVersionRestoreService` writes a saved content and a title claim and never a
     * parent, so there is no filing on that path to judge.
     */
    private void requireUsableParentFolder(UUID parentId, String callerLogin, String action) {
        Optional<NoteNode> folder = noteNodeRepository.findById(parentId);
        if (folder.isEmpty()) {
            // Left to the answer it already has: the foreign key and `web/ApiProblemAdvice`, 400, in the one error shape.
            return;
        }
        OwnershipGuard.requiredFolder(folder.get(), callerLogin, action);
        if (!Boolean.TRUE.equals(folder.get().getActive())) {
            LOGGER.warn("Refusing a note {} write into folder {}: the folder is marked inactive.", action, parentId);
            throw new ParentFolderMissingException("This note cannot be written: the folder it would hang under is"
                    + " deleted or missing (folder ID " + parentId + ").");
        }
    }

    /**
     * The parent-filing rule both note writes share, written once: a note with no parent is filed on the oldest active
     * root, and a tree with no active root is a refusal rather than a row with a NULL parent.
     *
     * THE ROOT IS NOW THE CALLER'S OWN, since P5.1 row 5 commit 10 (2026-11-02, docs/P5.1-PLAN.md section 20, the
     * owner's word "Notes should always have a folder"), and the sentence above is left as it was written because it is
     * true of the commit that wrote it. What changed is WHICH oldest root: while `findActiveRootsByCreateDate` was
     * global this method filed a note of one account into a folder of another one - measured, not feared,
     * `C:/msys64/tmp/p6_r133_out.txt`, five notes of `notenodeallowed` hanging inside folders of `notenodedemo`, two of
     * them live inside its `NoteNode Documentation`. Filing on the caller's own oldest root is the half that makes
     * "always has a folder" mean a folder the owner can reach; the refusal below is the half that refuses to invent one
     * for somebody the caller is not, and an account that owns no root is answered by that refusal and by nothing else:
     * it creates a folder first, which the shipped browser can do from an empty sidebar (`notenodeallowed`'s own root
     * `yesy`, parent_id NULL, made in the owner's tab at 00:41:34 - `C:/msys64/tmp/p6_r133_out.txt`).
     */
    private void fileParentlessOnRoot(Note note, String callerLogin) {
        if (note.getParentNotenodeId() != null) {
            return;
        }
        List<NoteNode> roots = noteNodeRepository.findActiveRootsByCreateDate(callerLogin);
        if (roots.isEmpty()) {
            LOGGER.warn("Note has no parent and the caller owns no active root. Refusing to write an orphan.");
            throw new TreeHasNoRootException(
                    "You own no root folder to file this note under, so it cannot be created: create a folder first.");
        }
        NoteNode root = roots.get(0);
        LOGGER.debug("Note has no parent: filing it on the caller's root node {}", root.getId());
        note.setParentNotenodeId(root.getId());
    }

    /**
     * Renames the title of a note.
     *
     * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your answer "all of them"): a rename is a write like any other
     * and it is guarded like any other. The caller names the counter its row carried, and a rename from a window holding
     * an old view of the note is refused 409 instead of overwriting a title someone else wrote after that window read the
     * row. The counter travels in the body this address already had (`RenameRequest`), because your answer to how the
     * number travels was "json" and there was already a body to put it in.
     *
     * WHAT IS NOT FIXED HERE, and is named rather than slipped in: section 2 item 7 of the plan - this method catches
     * everything and answers `null`, so its 404 sentence "not found or could not be updated" covers every failure at
     * once. That swallow is open and it stays open; what this commit does is keep THIS piece's two refusals out of it.
     *
     * ONE LATENT LIE THIS COMMIT ENDS, on the same path: the read that follows a successful rename used to hand back the
     * copy this transaction loaded BEFORE its own bulk statement, so the 200 body of a rename carried the title the
     * rename had just replaced - invisible only because the browser patches its own row with its own text. The guarded
     * query's `clearAutomatically` is what makes the answer carry the title that is in the row now.
     *
     * @param noteId   the ID of the note to rename
     * @param newTitle the new title for the note
     * @param claimedRevision the counter the caller read this row at, or null when the request named none
     * @return the updated Note object if successful, or null if the note was not found or an error occurred
     * @throws MissingRevisionException if the body named no counter at all (400)
     * @throws StaleRevisionException if the counter named is not the one the row carries (409), including the case the
     *         guarded query answered zero rows because the row moved between this method's read and that statement
     * @throws DuplicateNoteTitleException if another note of the folder this row hangs under already carries the title
     *         the body names (your word "a" of 2026-10-31; the row being renamed is excluded from the read, so a rename
     *         onto its own title stays allowed)
     */
    @Transactional
    public Note renameNoteTitle(UUID noteId, String newTitle, Long claimedRevision, String callerLogin) {
        // Named BEFORE the try, for the same reason the counter is named there: the catch below answers everything it
        // catches with `null`, and "your credentials name no user" is a refusal with its own sentence, not a failure.
        CallerLogin.requireName(callerLogin, "note", "rename");

        // Named before the try, on purpose: a request that named no counter is refused with its own sentence, and the
        // catch below answers everything it catches with `null` - which is item 7's swallow, named above.
        long expected = RevisionGuard.required(claimedRevision, "note", "rename");
        try {
            // Fetch the existing note
            Optional<Note> existingNote = noteRepository.findById(noteId);
            if (existingNote.isEmpty()) {
                LOGGER.warn("Note with ID {} not found. Cannot rename title.", noteId);
                return null;
            }

            // Ownership before staleness, on the grounds `OwnershipGuard` states: a caller who does not own this note is
            // refused 403 and is not told whether the counter they named matches it.
            OwnershipGuard.requiredNote(existingNote.get(), callerLogin, "rename");

            RevisionGuard.matches(expected, existingNote.get().getRevision(), "note", "rename");

            // THE TITLE RULE (your word "a" of 2026-10-31, read (b): the rename half, because a rule written only on
            // the create would be a rule the rename walks around). The folder judged is the one the row already has,
            // because a rename does not move a note - `NoteRepository.renameNoteTitle` writes a title and nothing else.
            // The row being renamed is EXCLUDED from the read, so a rename that keeps the title it already has cannot
            // clash with itself. The order is a decision and is pinned in NoteServiceTest: a window holding an old
            // counter is refused for its counter FIRST, so a stale rename is not told about a title before it is told
            // that its view of the row is out of date.
            UUID folderOfTheRow = existingNote.get().getParentNotenodeId();
            if (folderOfTheRow != null) {
                TitleGuard.refuseIfClashing(
                        noteRepository.findNotesHoldingTitleOtherThan(folderOfTheRow, newTitle, noteId, callerLogin),
                        "note", "rename", newTitle, folderOfTheRow);
            }
            // A row with NO folder of its own has no folder to be unique inside, and the rule is per folder, so it is
            // not judged here. Nothing of this application can create such a row since P5.14 commit 2 (a parentless
            // body is filed on the tree's root) and none exists today (measured again for this ruling: all 14 note
            // rows of this database name a parent). Named rather than left to fall through silently.

            // Update the note title, guarded: the row is written only if it still carries the number named here,
            // and the number written is the one the caller saw, raised by one.
            int updatedRows = noteRepository.renameNoteTitle(noteId, newTitle, callerLogin, OffsetDateTime.now(),
                    expected, expected + 1, callerLogin);
            if (updatedRows > 0) {
                LOGGER.debug("Successfully renamed note title for ID {}: {}", noteId, newTitle);
                return noteRepository.findById(noteId).orElse(null); // Return the updated Note
            } else {
                // Zero rows on a row this method loaded a moment ago with its counter matching has ONE meaning: the row
                // moved between that read and this statement. It is not "no rows affected" dressed up as a 404.
                throw RevisionGuard.wroteNothing("note", "rename");
            }
        } catch (MissingRevisionException | StaleRevisionException | DuplicateNoteTitleException | ForeignRowException e) {
            // The refusals of this piece are answers, not errors, and the catch underneath would dress them as
            // "could not be updated". That is section 2 item 7's swallow, and this commit does not extend it - which is
            // why the title refusal joins the two counter refusals here instead of being caught below and turned into a
            // 404 about a row the database has.
            throw e;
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
     * @param claimedRevision the counter the caller read this row at, or null when the request named none (P5.7)
     * @return true if the note was marked inactive, false ONLY when the row is absent
     * @throws StorageFailureException if the row was there and the storage could not mark it (NOT a false return:
     *         a failure must not reach the controller dressed as absence)
     */
    @Transactional
    public boolean deleteNoteById(UUID noteId, Long claimedRevision, String callerLogin) {
        // Named before the try, like the counter below it: a marking delete IS a write on the row (it raises the
        // counter), so it names its caller - and a refusal about a missing name must not be caught below and answered
        // as a storage failure.
        CallerLogin.requireName(callerLogin, "note", "delete");

        // P5.7 (2026-10-30, your answer "all of them"): a delete is a write, so it names the state it is writing from.
        // Named before the try for the same reason the rename names it there: this catch answers everything it catches
        // with a failure, and "you named no counter" is not a failure, it is the refusal.
        long expected = RevisionGuard.required(claimedRevision, "note", "delete");
        try {
            Optional<Note> existingNote = noteRepository.findById(noteId);
            if (existingNote.isEmpty()) {
                LOGGER.warn("Note with ID {} not found. Deletion aborted.", noteId);
                return false;
            }

            // A delete is a WRITE on this row - it raises the counter - so it is judged against the row's owner before
            // anything else about it is judged (section 3.7 Q1 and Q2, and `OwnershipGuard` for the order).
            OwnershipGuard.requiredNote(existingNote.get(), callerLogin, "delete");

            // Staleness first, before the mark is decided: a window looking at an old view of this row is refused, and
            // nothing in the database changes. What a matching counter means is the rest of this method, unchanged.
            RevisionGuard.matches(expected, existingNote.get().getRevision(), "note", "delete");

            int written = noteRepository.markNoteInactive(noteId, callerLogin, OffsetDateTime.now(),
                    expected, expected + 1, callerLogin);
            if (written == 0) {
                throw RevisionGuard.wroteNothing("note", "delete");
            }
            LOGGER.debug("Note with ID {} marked inactive, its counter moved {} -> {}.", noteId, expected, expected + 1);
            return true;
        } catch (MissingRevisionException | StaleRevisionException | ForeignRowException e) {
            // Refusals of this piece, re-raised as themselves rather than dressed as a storage failure below.
            throw e;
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
     * @param claimedRevision the counter the caller read this row at, or null when the request named none (P5.7,
     *        2026-10-30: a restore is a write like any other on this table, so it names the state it writes from and a
     *        restore asked from an old view of the row is refused 409 with this piece's own sentence)
     * @return {@link RestoreOutcome#restored(Object)} for a note this call marked active,
     *         {@link RestoreOutcome#alreadyActive(Object)} for one that was already active and was written nothing, or
     *         null when no such row exists
     * @throws ParentFolderMissingException if the folder this note hung under is absent or still marked inactive
     * @throws TreeHasNoRootException if the note carries no folder and the tree has no active root to take it
     * @throws StorageFailureException if the row was there and the storage could not write the mark back
     */
    @Transactional
    public RestoreOutcome<Note> restoreNoteById(UUID noteId, Long claimedRevision, String callerLogin) {
        // The who first, as on every other write of both tables: an un-marking restore is a write on the row - it
        // raises the counter and it changes the flag - so it records who did it, or it is refused.
        CallerLogin.requireName(callerLogin, "note", "restore");

        // P5.7: named before the try, as on the delete above - a request that named no counter is a refusal with its own
        // sentence, not something the catch underneath should turn into a storage failure.
        long expected = RevisionGuard.required(claimedRevision, "note", "restore");
        try {
            Optional<Note> existingNote = noteRepository.findById(noteId);
            if (existingNote.isEmpty()) {
                LOGGER.warn("Note with ID {} not found. Restore aborted.", noteId);
                return null;
            }

            // An un-marking restore is a write on the row, so it is judged against the row's owner before the counter is
            // judged and before the already-active answer is given (section 3.7 Q2: reading, changing or deleting a row
            // that exists and is not yours is 403 - and the trash list a Restore button sits on is filtered by owner too,
            // since commit 3).
            OwnershipGuard.requiredNote(existingNote.get(), callerLogin, "restore");

            Note toRestore = existingNote.get();

            // The staleness judgement comes before the already-active answer, on purpose. A row that is active AND has
            // moved since the caller read it is a row whose caller is looking at an old screen, and telling them that
            // is more true than answering 204 "nothing to do" about a state they never saw.
            RevisionGuard.matches(expected, toRestore.getRevision(), "note", "restore");

            if (Boolean.TRUE.equals(toRestore.getActive())) {
                LOGGER.debug("Note with ID {} is already active. Nothing written.", noteId);
                return RestoreOutcome.alreadyActive(toRestore);
            }

            // WHICH PARENT THE WRITE CARRIES, spelled out rather than set on a loaded entity (which is what the old
            // save did): a marked note that HAS a folder is written with the folder it already has - a restore never
            // moves a note - and a marked note that carries no folder at all is filed on the oldest active root, the
            // ruling `fileParentlessOnRoot` carries. The value is decided here and the guarded statement writes it.
            UUID parentId = toRestore.getParentNotenodeId();
            UUID parentToWrite = parentId;
            if (parentId == null) {
                List<NoteNode> roots = noteNodeRepository.findActiveRootsByCreateDate(callerLogin);
                if (roots.isEmpty()) {
                    LOGGER.warn("Note {} has no folder of its own and the caller owns no active root. Restore refused.",
                            noteId);
                    throw new TreeHasNoRootException(
                            "You own no root folder to bring this note back under, so it cannot be restored: create a "
                                    + "folder first.");
                }
                parentToWrite = roots.get(0).getId();
            } else {
                Optional<NoteNode> parent = noteNodeRepository.findById(parentId);
                if (parent.isEmpty()) {
                    LOGGER.warn("Restore refused for note {}: the folder {} it hung under is absent.", noteId, parentId);
                    throw new ParentFolderMissingException("This note cannot be restored: the folder it hung under is"
                            + " deleted or missing (folder ID " + parentId + ").");
                }
                // THE FOLDER IT WOULD COME BACK INTO IS GUARDED (row 5 commit 11, docs/P5.1-PLAN.md section 20) before
                // anything is said about it: a legacy row can still hang in a folder its owner does not own (measured:
                // five of them, `C:/msys64/tmp/p6_r133_out.txt`), and bringing it back into somebody else's tree is the
                // state the schema half of this ruling is written to make impossible. A foreign caller is refused 403
                // here and is not told whether the folder is marked, which is the order `OwnershipGuard` states.
                OwnershipGuard.requiredFolder(parent.get(), callerLogin, "restore");
                if (!Boolean.TRUE.equals(parent.get().getActive())) {
                    LOGGER.warn("Restore refused for note {}: the folder {} it hung under is still inactive.",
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

            int written = noteRepository.restoreNoteRow(noteId, parentToWrite, callerLogin, OffsetDateTime.now(),
                    expected, expected + 1, callerLogin);
            if (written == 0) {
                throw RevisionGuard.wroteNothing("note", "restore");
            }
            LOGGER.debug("Note with ID {} marked active again, its counter moved {} -> {}.", noteId, expected,
                    expected + 1);
            Note restored = readBackAfterGuardedWrite(noteId, "restore");
            return RestoreOutcome.restored(restored);
        } catch (MissingRevisionException | StaleRevisionException | ParentFolderMissingException
                | TreeHasNoRootException | StorageFailureException | ForeignRowException e) {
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
     * @param noteUUID the ID of the note to be moved
     * @param newParentUUID the ID of the notenode where the note is moved
     * @param claimedRevision the counter the caller read this row at, or null when the request named none (P5.7,
     *        2026-10-30 - your answer "all of them": the move is a write on the note row, so the note row's counter
     *        guards it. The FOLDER it moves into is not written by this path and carries no counter claim here.)
     * @return {@link MoveOutcome#moved(Object)} for a note this call re-hung under a different folder (the controller's
     *         200 with the row read back), {@link MoveOutcome#alreadyUnderParent(Object)} for a note that already hung
     *         under the folder named and was written nothing (the controller's 204 with no body), or null when either
     *         identifier names no row (the controller's honest 404 naming BOTH)
     * @throws MarkedNoteMoveRefusalException if the NOTE being moved is marked inactive (409) - your word of 2026-10-31,
     *         "A deleted note should not be movable, you should restore it first just like for the node". Asked after the
     *         row is read and BEFORE the counter claim below, the order `NoteNodeMoveService` gives its own marked refusal.
     * @throws MarkedFolderMoveRefusalException if the folder the note is being moved INTO is marked inactive (409) -
     *         your word of 2026-10-31, "same story, the node is deleted you cannot move the note": the note move now
     *         refuses a deleted destination the way the folder move has refused one since your answers 5 and 6 of
     *         2026-10-30. Asked BEFORE the nothing-written answer below, so a no-op move onto a hidden folder is a
     *         refusal and not a 204 about a change nobody could keep.
     * @throws MissingRevisionException if the request named no counter at all (400)
     * @throws StaleRevisionException if the counter named is not the one the row carries (409)
     */
    @Transactional
    public MoveOutcome<Note> moveNote(UUID noteUUID, UUID newParentUUID, Long claimedRevision, String callerLogin) {
        // The who first, on the order every write of both tables keeps now (item 28, your answer 4).
        CallerLogin.requireName(callerLogin, "note", "move");

        Objects.requireNonNull(noteUUID);
        Objects.requireNonNull(newParentUUID);

        long expected = RevisionGuard.required(claimedRevision, "note", "move");

        Optional<Note> existingNote = noteRepository.findById(noteUUID);
        if (existingNote.isEmpty()) {
            LOGGER.warn("Note with ID {} not found. Cannot move it.", noteUUID);
            return null;
        }

        // Ownership first, above even the marked-row refusal below: a caller who does not own this note is refused 403
        // and is not told that the row is marked, or whether its counter matches. The FOLDER the note would land in is
        // deliberately NOT guarded - Q1(a) says a folder is visible to every role holder, and section 3.7 spells the
        // consequence out: `notenodeallowed` may move its own note into a folder it does not own, and `notenodedemo`
        // never sees it there.
        OwnershipGuard.requiredNote(existingNote.get(), callerLogin, "move");

        // YOUR WORD OF 2026-10-31, the second half of the same ruling: "A deleted note should not be movable, you should
        // restore it first just like for the node." The folder move has refused its own marked row since your answer 5 of
        // 2026-10-30; this path had NEITHER marked refusal until this batch. Asked here - the row is already in hand, and
        // a refusal that needs no extra statement asks for none - and ABOVE the counter claim, the order the folder twin
        // states and the reason it states it: the older refusal is about the shape of the row, and a caller whose number
        // is out of date is refused a moment later. What this refusal also stops is the shape a soft delete leaves
        // behind: a hidden note re-hung under a live folder is a row no read of the tree or of the trash offers, moved
        // by a click nobody can make again.
        if (!Boolean.TRUE.equals(existingNote.get().getActive())) {
            LOGGER.warn("Move refused: note {} is marked inactive.", noteUUID);
            throw new MarkedNoteMoveRefusalException("This note is deleted and cannot be moved: restore it first (note"
                    + " ID " + noteUUID + ").");
        }

        RevisionGuard.matches(expected, existingNote.get().getRevision(), "note", "move");

        Optional<NoteNode> newParent = noteNodeRepository.findById(newParentUUID);
        if (newParent.isEmpty()) {
            LOGGER.warn("Node with ID {} not found. Cannot move it.", newParentUUID);
            return null;
        } 

        NoteNode newP = newParent.get();

        // THE DESTINATION IS GUARDED (2026-11-02, P5.1 row 5 commit 11, docs/P5.1-PLAN.md section 20). THE COMMENT BELOW
        // THIS LINE, written at row 5 commit 5, says the destination "is deliberately NOT guarded" and names the
        // consequence in the open - `notenodeallowed` may move its own note into a folder it does not own and
        // `notenodedemo` never sees it there. It stands as the ruling that commit shipped, and it is no longer the
        // ruling this file carries: the owner closed Q1(a) on their own tab ("it should not display at all the Tree Nodes
        // from notenodedemo, fix that!"), closed the read half at commit 9, and closed the write half with the word
        // "Notes should always have a folder". A note moved into a folder its owner cannot see is a note that has a
        // folder in the column and no folder in the tree. JUDGED HERE, after the note's own guard and the absent-folder
        // 404 and BEFORE the marked refusal below, on `OwnershipGuard`'s stated order: a caller who does not own the
        // destination is refused 403 and is not told whether it is deleted, hidden or standing.
        OwnershipGuard.requiredFolder(newP, callerLogin, "move");

        // YOUR WORD OF 2026-10-31, "same story, the node is deleted you cannot move the note": the note move gets the
        // marked-DESTINATION refusal the folder move has had since your answers 5 and 6 of 2026-10-30. What this path
        // lacked was the half the browser cannot see: the tree's own pick refusal (`useBrowseTreeWiring#onMoveNoteSelect`)
        // refuses a click on a row the delete has marked, but a folder that was live at the pick and deleted before this
        // request arrived re-hung a live note under a hidden folder - and the folder walk keeps only active rows, so that
        // note and everything under it dropped out of every read of the tree while still carrying active = TRUE. Same
        // sentence shape the folder move's second marked refusal carries, one type for one fact (see
        // {@link MarkedFolderMoveRefusalException}), and 409 for the same reason: nothing about the request is malformed,
        // it conflicts with the state of the tree.
        if (!Boolean.TRUE.equals(newP.getActive())) {
            LOGGER.warn("Move refused: target folder {} is marked inactive.", newParentUUID);
            throw new MarkedFolderMoveRefusalException("This note cannot be moved into a deleted folder (folder ID "
                    + newParentUUID + "): restore that folder first, or choose another one.");
        }

        // THE SAME JOB, on your word of 2026-10-31: item 26's answer (b) of its last open question, given to the FOLDER
        // move on 2026-10-30 and then - "Yes same job" - to this one. A note move that names the folder the note
        // ALREADY hangs under has nothing to do, and running the guarded statement anyway spent the note's counter,
        // stamped who-and-when nobody changed and left a row in the note history table for a change that never happened -
        // and a counter spent by a click is a counter that then refuses somebody else's REAL write on this note. So:
        // no statement, no counter moved, no stamp, no trigger, no history row, and the answer is 204 with no body. The
        // claim above it is judged first, the way both restore twins and the folder twin judge it - a caller looking at
        // an old screen is refused, not told there is nothing to do.
        if (newP.getId().equals(existingNote.get().getParentNotenodeId())) {
            LOGGER.debug("Note {} already hangs under {}: nothing written.", noteUUID, newParentUUID);
            return MoveOutcome.alreadyUnderParent(existingNote.get());
        }

        // THE TITLE RULE, on its third path (your word "do all of it", item 16 named above): a MOVE does not type a
        // title, it carries one across a folder boundary - so the destination folder is what is judged, and the note
        // that already lives under a title in the folder it left is not the problem. The read excludes the row itself
        // for the same reason the rename and save halves do.
        // It runs AFTER the `alreadyUnderParent` answer above, which is deliberate: a move that names the folder the
        // note already hangs under writes nothing, so it cannot create a duplicate and must keep answering 204.
        TitleGuard.refuseIfClashing(
                noteRepository.findNotesHoldingTitleOtherThan(newP.getId(), existingNote.get().getTitle(), noteUUID,
                        callerLogin),
                "note", "move", existingNote.get().getTitle(), newP.getId());

        int written = noteRepository.moveNoteToParent(noteUUID, newP.getId(), callerLogin, OffsetDateTime.now(),
                expected, expected + 1, callerLogin);
        if (written == 0) {
            throw RevisionGuard.wroteNothing("note", "move");
        }
        LOGGER.debug("Successfully moved note with ID {} to Node with ID = {}", noteUUID, newParentUUID);
        return MoveOutcome.moved(readBackAfterGuardedWrite(noteUUID, "move"));
    }


    
}
