package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.notenode.backend.dto.NoteSearchResult;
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
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;
import com.notenode.backend.repository.NoteRepository;

/*
 * P5.8 rung, commit 1 - the service slice of the harness: plain Mockito over the real service with the repositories
 * mocked (no Spring context, no database, no live stack). Nothing installed: mockito-core 5.23.0 and
 * spring-boot-starter-test were already declared dependencies with ZERO tests landing on them (docs/P5-PLAN.md
 * finding F7).
 *
 * The mocks are INSTANCE fields on purpose: JUnit builds a new test instance per test method, so every test gets a
 * fresh mock and a fresh Note (gotcha G48(b): a module-level shared fixture leaks one test's mutation into the next).
 *
 * Three rows below pin the SWALLOW-AND-RETURN shape of this service. They are not wishes: they are what the shipped
 * code does today, and they are the rows docs/MASTER_PLAN.md sec 9 item P5.9 ("delete the swallow-and-return-false
 * services") has to re-point. Pinned here so that change lands against a measured baseline, not against a guess.
 *
 * RE-POINTED 2026-10-30 by the piece "EVERY WRITE NAMES ITS CALLER" (docs/P5-PLAN.md section 2 item 28, your answer
 * "C" - both tables in one pass - and your answer 4 - every write case). EVERY note write method of this service
 * gained a last parameter, the login name `service/CallerLogin` read off the credentials the request arrived with, and
 * EVERY guarded statement of `repository/NoteRepository` gained `:changedBy` and `:changedAt` between the row it names
 * and the counter pair it guards. That changed the SHAPE of every stub and verify of those statements in this file -
 * they now carry the name and a moment, and the moment is the server's own `OffsetDateTime.now()`, which no fixture
 * can predict, so the exact-argument form of those pins became the matcher form with `eq(CALLER)` and
 * `any(OffsetDateTime.class)` in it. WHAT EACH PIN CLAIMS did not move; the rows at the end of this file are the ones
 * THIS piece owns: the name and the moment on all six writes, and the 401 refusal of each of them.
 */
class NoteServiceTest {

    private static final UUID NOTE_ID = UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");
    private static final UUID NODE_ID = UUID.fromString("cccccccc-cccc-cccc-cccc-cccccccccccc");

    /** Your word of 2026-10-31: a folder the delete has MARKED, used as a move DESTINATION. It is a second identifier
     *  and not NODE_ID on purpose - the rows that move a note under NODE_ID stay the live half of this file's move. */
    private static final UUID HIDDEN_FOLDER_ID = UUID.fromString("cccccccc-cccc-cccc-cccc-ccccccccee");

    /**
     * The caller every row of this file hands the service - the login name `CallerLogin` reads out of a token
     * (`preferred_username`), the same value the browser's own session carries. The name a write is STAMPED with is
     * what the rows at the end of this file pin, so it is written here once rather than spelled forty times.
     */
    private static final String CALLER = "notenodedemo";

    /**
     * THE OTHER REAL ACCOUNT of this deployment (docs/P5.1-PLAN.md ASK 1, answered 2026-11-01): `notenodeallowed`, owner
     * of ONE active note (`b84e27e5-5270-4020-ac8a-4c7673d631c9` "p5row8scratch", the only dateless row, filed inside
     * the ROOT that belongs to `notenodedemo`), THREE marked notes and NO folder. It is the account every ownership row
     * below writes as a stranger, and the account the acceptance test of
     * {@code NoteOwnershipAcceptanceTest} stands on.
     */
    private static final String FOREIGNER = "notenodeallowed";

    /** P5.11: a synthetic SHA-256 hex string, 64 characters, the width this application stores. */
    private static final String SHA_A =
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    /** The first page, in the shape a controller hands this service (P5.10, 2026-10-29). */
    private static final org.springframework.data.domain.Pageable PAGE =
            org.springframework.data.domain.PageRequest.of(0, 50);

    private final NoteRepository notes = mock(NoteRepository.class);
    private final NoteNodeRepository nodes = mock(NoteNodeRepository.class);
    /** P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the pairing service, mocked like the two repositories -
     *  what these rows can pin is WHICH writes ask for a pairing and which do not, and with what content. Whether a
     *  pair is really written to Postgres is not a thing a mock can say; `NoteAttachmentLinkServiceTest` pins the rule
     *  the real service applies, and the boot of the restarted backend is where the statements themselves are read. */
    private final NoteAttachmentLinkService links = mock(NoteAttachmentLinkService.class);
    private final NoteService service = new NoteService(notes, nodes, links);

    /**
     * A ROW AS THIS DATABASE READS IT (2026-11-01, P5.1 row 5 commit 5): every note this file hands the service now
     * names the caller as its owner, because `service/OwnershipGuard` judges the row a read hands it against that name
     * and refuses a row it does not match - a fixture with no owner is refused 403 before any of what these rows assert
     * is reached. The measured fixture this file stands on: `notenodedemo` owns 14 active notes and all 7 folders, so a
     * fixture of "a row of the caller's own" is a row of `notenodedemo`'s. A row of ANOTHER account is built by naming
     * the other login on the fixture, and those rows are the ownership rows of this file.
     */
    private static Note note() {
        Note note = new Note();
        note.setId(NOTE_ID);
        note.setTitle("Title");
        note.setContent("body");
        note.setActive(Boolean.TRUE);
        note.setOwnerId(CALLER);
        return note;
    }

    /**
     * The folder half, owner set for the same reason and by the same measured fact (all 7 folders of this database are
     * `notenodedemo`'s). Note that NO folder READ of `NoteService` is guarded - the parent check of a move, the parent
     * check of a restore, and Q1(a)'s ruling that a folder is VISIBLE to every role holder - so this fixture's owner is
     * realism here, not a requirement: the rows that would break without it are the folder writes of
     * `NoteNodeServiceTest` and `NoteNodeMoveServiceTest`.
     */
    private static NoteNode node() {
        NoteNode node = new NoteNode();
        node.setId(NODE_ID);
        node.setName("Folder");
        node.setActive(Boolean.TRUE);
        node.setOwnerId(CALLER);
        return node;
    }

    /**
     * RE-POINTED at P5.14 commit 2 (was saveNoteDelegatesToRepositorySave, measured red first: this is the ONE row of
     * the 38 the new rule breaks, logs/p5_f133_c2_red_first.txt - it built a note with NO parent, which is precisely
     * the shape that is no longer written through). The delegation it pinned is still pinned, on the case the rule does
     * not touch: a note that already names a parent goes straight to save and the root query is never even consulted,
     * so the new rule cannot silently re-home a note that knows where it lives.
     *
     * RE-POINTED AGAIN at P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "b"): a CREATE no longer names an
     * identifier at all - `NoteService.createNote` refuses a body that does, whether or not the row is there - so this
     * fixture carries no identifier and the `existsById` stub this row used to carry is gone. What the row claims did
     * not move.
     */
    @Test
    void createNotePassesANoteThatAlreadyNamesAParentStraightThrough() {
        Note toSave = note();
        toSave.setId(null);
        toSave.setParentNotenodeId(NODE_ID);
        Note saved = note();
        when(notes.save(toSave)).thenReturn(saved);

        assertSame(saved, service.createNote(toSave, CALLER));
        verify(notes).save(toSave);
        // P5.1 row 5 row 6 (2026-11-02): both inherited reads are named here, for the same reason
        // `createNoteAcceptsABodyThatNamesNoIdentifierWithoutAskingFirst` now names both - the claim is "this body asks
        // nothing", and it is true of neither read.
        verify(notes, never()).existsById(any());
        verify(notes, never()).findById(any());
        verify(nodes, never()).findActiveRootsByCreateDate(CALLER);
    }

    /**
     * NEW 2026-10-25, the ruling on a create that names an identifier the database does not have. The body carries an
     * identifier, no row holds it, so the write is refused BEFORE anything is written and the refusal names the
     * identifier it refused. Before this row the same call reached the framework's own "Row was already updated or
     * deleted by another transaction" failure, which nothing in this application maps, so the request answered 500 in
     * the shape kept for failures this app does not know about - and nothing was written.
     *
     * P5.1 ROW 5 ROW 6 (2026-11-02, docs/P5.1-PLAN.md section 21 item 3): the read that ANSWERS "is this row there" is
     * now `findById`, the read every other path of this service already asks, and the last line pins that the inherited
     * `existsById` is not asked on this path any more. The claim this row carries - absent row, refusal, the identifier
     * named, nothing written - did not move, and neither did the answer.
     */
    @Test
    void createNoteRefusesABodyThatNamesAnIdentifierTheDatabaseDoesNotHave() {
        Note toSave = note();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        UnknownIdentifierException refused =
                assertThrows(UnknownIdentifierException.class, () -> service.createNote(toSave, CALLER));

        assertTrue(refused.getMessage().contains(NOTE_ID.toString()), "the refusal names the identifier it refused");
        verify(notes, never()).save(any(Note.class));
        verify(nodes, never()).findActiveRootsByCreateDate(CALLER);
        // ROW 6, pinned as data: the refusal is answered by the read that hands back a row, not by one that answers a
        // yes/no about a row it then throws away.
        verify(notes, never()).existsById(any());
    }

    /** THE CASE THAT USED TO BE AN ANSWER AND IS NOW A REFUSAL (P5.6, 2026-10-29, docs/P5-PLAN.md item 24, your words
     * "b" and "ii"): a create body naming an identifier the database ALREADY has used to overwrite that row in silence -
     * it is how the browser's editor saved the note on screen. A create may not take an identifier that is spoken for,
     * so it is refused before anything is written, with the sentence your word chose and the 409 your word chose (the
     * status is mapped in web/ApiProblemAdvice, not here). The write this case used to do is pinned on the edit address
     * below, where it belongs now. */
    @Test
    void createNoteRefusesABodyThatNamesAnIdentifierTheDatabaseAlreadyHas() {
        Note toCreate = note();
        toCreate.setParentNotenodeId(NODE_ID);
        // P5.1 row 5 row 6 (2026-11-02, docs/P5.1-PLAN.md section 21 item 3): the stub now answers the READ the service
        // asks - a row, not a boolean. The row handed back is a DIFFERENT object from the body on purpose: nothing this
        // refusal may do with it is legal, and the sentence below names the identifier and nothing else.
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));

        NoteAlreadyExistsException refused =
                assertThrows(NoteAlreadyExistsException.class, () -> service.createNote(toCreate, CALLER));

        assertEquals("A create must not name an identifier the database already has: a note with ID "
                + NOTE_ID + " already exists.", refused.getMessage());
        verify(notes, never()).save(any(Note.class));
        verify(nodes, never()).findActiveRootsByCreateDate(CALLER);
        // ROW 6, pinned as data, the twin of the row above.
        verify(notes, never()).existsById(any());
    }

    /**
     * NEW at P5.6 - THE EDIT ITSELF (`PATCH /notes/{noteId}`'s service half). The row is read first, so the note that is
     * written is the note the database holds, not a detached copy of whatever the body carried: a whole-row save of
     * title, content, create date and active, exactly what the shipped editor sends.
     */
    /**
     * RE-POINTED at P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5). The write is no longer `save(the row this method
     * just loaded)` - it is ONE guarded statement, and what this row pins is now the ARGUMENTS of that statement: the
     * four values the body carried, the counter the body named, and the counter one higher the row is written with. The
     * answer handed back is a fresh read of the row rather than a copy the service mutated, and `never()).save(...)` is
     * what pins that the old shape is gone.
     *
     * The header above this test used to say what is written is "a whole-row save of title, content, create date and
     * active". RE-POINTED, because create date is not written and never was: `Note.createDate` is mapped
     * `updatable = false` and the guarded statement names the same four columns Hibernate used to write.
     */
    @Test
    void updateNoteWritesTheBodyValuesWithTheCounterItNamedRaisedByOne() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setTitle("Old title");
        stored.setRevision(7L);
        Note incoming = note();
        incoming.setId(null); // the body's own identifier is not what decides anything, and this fixture says so
        incoming.setTitle("New title");
        incoming.setContent("new body");
        incoming.setParentNotenodeId(NODE_ID);
        incoming.setRevision(7L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.editNoteRow(eq(NOTE_ID), eq("New title"), eq("new body"), eq(NODE_ID), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(7L), eq(8L), eq(CALLER))).thenReturn(1);

        Note edited = service.updateNote(NOTE_ID, incoming, CALLER);

        assertSame(stored, edited, "the answer is the row read back after the guarded write");
        verify(notes).editNoteRow(eq(NOTE_ID), eq("New title"), eq("new body"), eq(NODE_ID), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(7L), eq(8L), eq(CALLER));
        verify(notes, never()).save(any(Note.class));
        verify(notes, times(2)).findById(NOTE_ID);
    }

    /**
     * P5.7, THE REFUSAL ROW 5 OF SECTION 6 WAS WRITTEN FOR, pinned at the service half: the row moved. A second window
     * saved this note between this caller reading it and this caller saving it, the counter the body names (7) is not
     * the counter the row carries (8), and NOTHING is written - the guarded statement is never reached.
     *
     * WHAT A MOCK CANNOT CARRY, named rather than glossed: the sentence "someone else got there first" is proven here as
     * a refusal the service raises. That a real Postgres refuses the write that raced - the `WHERE ... AND revision =
     * :expected` half - cannot be read from a mocked repository at all; it is a live reading, and this piece does not
     * claim it.
     */
    @Test
    void updateNoteIsRefusedWhenTheRowCarriesADifferentCounterThanTheBodyNames() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setRevision(8L);
        Note staleBody = note();
        staleBody.setParentNotenodeId(NODE_ID);
        staleBody.setRevision(7L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.updateNote(NOTE_ID, staleBody, CALLER));

        assertEquals("This note has been changed by someone else since it was last seen: the save was refused.",
                refused.getMessage());
        verify(notes, never()).editNoteRow(any(UUID.class), any(), any(), any(), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).save(any(Note.class));
    }

    /** THE OTHER REFUSAL OF THE SAME PIECE, and the other status: a save that names NO counter cannot be judged, so it
     * is refused as a bad request rather than guessed at - and the number a server would have had to invent is exactly
     * the 0 every stored row starts at, which is the overwrite this piece exists to stop. */
    @Test
    void updateNoteIsRefusedWhenTheBodyNamesNoCounterAtAll() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        Note bodyWithoutRevision = note();
        bodyWithoutRevision.setRevision(null);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));

        MissingRevisionException refused = assertThrows(MissingRevisionException.class,
                () -> service.updateNote(NOTE_ID, bodyWithoutRevision, CALLER));

        assertEquals("A note save must name the revision it writes from: this request carries none.",
                refused.getMessage());
        // The refusal is raised before the row is even looked at: a request that cannot be judged is not worth a read.
        verify(notes, never()).findById(any(UUID.class));
        verify(notes, never()).editNoteRow(any(UUID.class), any(), any(), any(), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** THE GUARD IN THE STATEMENT ITSELF: the service's own comparison agreed a moment ago, and the UPDATE answered
     * zero rows - which on a row this method loaded can only mean the counter moved between the read and the statement.
     * Same refusal, same sentence, and no second write dressed as a success. */
    @Test
    void updateNoteIsRefusedWhenTheGuardedWriteFoundNoRowToWrite() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setRevision(4L);
        Note incoming = note();
        incoming.setParentNotenodeId(NODE_ID);
        incoming.setRevision(4L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.editNoteRow(eq(NOTE_ID), eq("Title"), eq("body"), eq(NODE_ID), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(4L), eq(5L), eq(CALLER))).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.updateNote(NOTE_ID, incoming, CALLER));

        assertTrue(refused.getMessage().contains("the save was refused"));
        verify(notes, times(1)).findById(NOTE_ID);
    }

    /** ABSENCE IS AN ANSWER, NOT A CONTRADICTION: no row, no write, and a null the controller turns into 404. */
    @Test
    void updateNoteAnswersNullAndWritesNothingWhenNoNoteCarriesThatIdentifier() {
        Note incoming = note();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertNull(service.updateNote(NOTE_ID, incoming, CALLER));
        verify(notes, never()).editNoteRow(any(UUID.class), any(), any(), any(), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).save(any(Note.class));
        verify(nodes, never()).findActiveRootsByCreateDate(CALLER);
    }

    /**
     * RULING (a) OF 2026-10-29, YOUR WORDS "it should be on the tree root" (docs/P5-PLAN.md item 24): what this build
     * had assumed instead - that an edit says nothing about the folder when the body carries no parent key and the
     * stored folder is left alone - is refused. A body with NO parent key is filed on the tree's root EVEN WHEN the
     * stored row already had a folder, which is what the old whole-row `POST` did and what this path does again: the
     * create and the edit carry one rule, `fileParentlessOnRoot`. Measured on the live database 2026-10-25 and 2026-10-26:
     * no note here is parentless, and the browser's save always carries the parent its row has, so no answer this
     * application gives today moves a note - the ruled answer is one a caller could ask for, not one it asks for.
     */
    @Test
    void updateNoteFilesTheNoteOnTheTreeRootWhenTheBodyCarriesNoFolderKey() {
        Note storedWithFolder = note();
        storedWithFolder.setParentNotenodeId(NODE_ID);
        Note bodyWithoutParent = note();
        bodyWithoutParent.setParentNotenodeId(null);
        NoteNode root = node();
        root.setParentId(null);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(storedWithFolder));
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of(root));
        when(notes.editNoteRow(eq(NOTE_ID), eq("Title"), eq("body"), eq(NODE_ID), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        service.updateNote(NOTE_ID, bodyWithoutParent, CALLER);

        // Pinned on the ARGUMENT of the guarded write, not on the row the mock answers with: the parent that reaches
        // the database is the ROOT's id, which is what the rule says and what the old whole-row POST did.
        verify(notes).editNoteRow(eq(NOTE_ID), eq("Title"), eq("body"), eq(NODE_ID), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(nodes).findActiveRootsByCreateDate(CALLER);

        Note storedWithoutFolder = note();
        storedWithoutFolder.setParentNotenodeId(null);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(storedWithoutFolder));
        when(notes.editNoteRow(eq(NOTE_ID), eq("Title"), eq("body"), eq(NODE_ID), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        service.updateNote(NOTE_ID, bodyWithoutParent, CALLER);

        verify(notes, times(2)).editNoteRow(eq(NOTE_ID), eq("Title"), eq("body"), eq(NODE_ID), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
    }

    /** THE ONE CASE AN EDIT REFUSES rather than files, the twin of the create's refusal: a body with no folder key and
     * a tree with no active root to file it on. The stored row had a folder, and that folder is NOT kept instead. */
    @Test
    void updateNoteIsRefusedWhenTheBodyCarriesNoFolderKeyAndTheTreeHasNoActiveRoot() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        Note bodyWithoutParent = note();
        bodyWithoutParent.setParentNotenodeId(null);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of());

        TreeHasNoRootException refused = assertThrows(TreeHasNoRootException.class,
                () -> service.updateNote(NOTE_ID, bodyWithoutParent, CALLER));

        assertEquals("You own no root folder to file this note under, so it cannot be created: create a folder first.",
                refused.getMessage());
        verify(notes, never()).editNoteRow(any(UUID.class), any(), any(), any(), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).save(any(Note.class));
    }

    /** A body that DOES name a folder moves the note there, which is what the shipped move address does and what an
     * editor save carrying its own folder has always done. Pinned on the parent the guarded write is handed. */
    @Test
    void updateNoteMovesTheNoteToTheFolderTheBodyNames() {
        UUID otherFolder = UUID.fromString("44444444-4444-4444-4444-444444444444");
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        Note incoming = note();
        incoming.setParentNotenodeId(otherFolder);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.editNoteRow(eq(NOTE_ID), eq("Title"), eq("body"), eq(otherFolder), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        service.updateNote(NOTE_ID, incoming, CALLER);

        verify(notes).editNoteRow(eq(NOTE_ID), eq("Title"), eq("body"), eq(otherFolder), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(nodes, never()).findActiveRootsByCreateDate(CALLER);
    }

    /** THE OTHER HONEST CASE: a body with no identifier is an insert, and the guard asks nothing of the database for it. */
    @Test
    void createNoteAcceptsABodyThatNamesNoIdentifierWithoutAskingFirst() {
        Note toSave = note();
        toSave.setId(null);
        toSave.setParentNotenodeId(NODE_ID);
        when(notes.save(toSave)).thenAnswer(invocation -> invocation.getArgument(0));

        assertNull(service.createNote(toSave, CALLER).getId());
        // P5.1 row 5 row 6 (2026-11-02): RE-POINTED, not widened. A body that names no identifier asked NOTHING of the
        // repository before and asks nothing now; what changed is which inherited read a body that DOES name one reaches
        // for, so the pin that says "this one asks neither" now names both by name.
        verify(notes, never()).existsById(any());
        verify(notes, never()).findById(any());
    }

    /**
     * P5.7 (your answer "start at zero"), the create half of the counter rule: a claim on a create is ANSWERED, not
     * judged. A new row has no earlier state to be out of date against, so there is nothing to compare the body's number
     * with, and the number the row is written with is 0 - whatever the body named, including a body that names 9. The
     * answer the client gets carries that 0, which is what lets the browser save the new row a second time without
     * refusing its own save. This is the row `NoteService#createNote` names by name.
     */
    @Test
    void createNoteIgnoresAnyRevisionTheBodyNames() {
        Note toCreate = note();
        toCreate.setId(null);
        toCreate.setParentNotenodeId(NODE_ID);
        toCreate.setRevision(9L);
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(Long.valueOf(0L), service.createNote(toCreate, CALLER).getRevision());
        assertEquals(Long.valueOf(0L), toCreate.getRevision(),
                "the claim is answered with 0 rather than judged, so the row that reaches the repository already carries it");
    }

    /**
     * NEW at P5.14 commit 2 - THE CANDIDATE D-30 CLOSED AT ITS SOURCE. A body that carried no parent used to write a
     * row no request could ever list (GET /notes/parent/{uuid} takes a uuid, so a NULL parent is unreachable).
     * It is now filed on the tree's root, and the parent that reaches the database is the ROOT's id, not null.
     */
    @Test
    void aNoteSavedWithoutAParentIsFiledOnTheActiveRoot() {
        Note toSave = note();
        toSave.setId(null);
        toSave.setParentNotenodeId(null);
        NoteNode root = node();
        root.setParentId(null);
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of(root));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Note saved = service.createNote(toSave, CALLER);

        assertEquals(NODE_ID, saved.getParentNotenodeId(),
                "the note lands on the root node, it is not written with a NULL parent");
        verify(notes).save(toSave);
    }

    /** WHICH ROOT, pinned and not argued: the list comes back oldest-first from the repository, so the pick is the
     * first row - the original top of the tree - and the second root is not the one used. */
    @Test
    void aParentlessNoteIsFiledOnTheOldestActiveRootWhenSeveralRootsExist() {
        Note toSave = note();
        toSave.setId(null); // RE-POINTED at P5.6, 2026-10-29: a create names no identifier now
        UUID secondRoot = UUID.fromString("33333333-3333-3333-3333-333333333333");
        NoteNode oldest = node();
        oldest.setParentId(null);
        NoteNode newer = node();
        newer.setId(secondRoot);
        newer.setParentId(null);
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of(oldest, newer));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(NODE_ID, service.createNote(toSave, CALLER).getParentNotenodeId());
    }

    /**
     * THE ONE CASE THIS REFUSES rather than files: no active root exists, so a parentless note has nowhere to live.
     * Writing parent NULL to make the call succeed is the defect this rung exists to close, so the answer is a
     * refusal and save is never reached. This state is what commit 1's delete guard exists to prevent.
     */
    @Test
    void aParentlessNoteIsRefusedWhenTheTreeHasNoActiveRoot() {
        Note toSave = note();
        toSave.setId(null); // RE-POINTED at P5.6, 2026-10-29: this row is about the tree, and a create names no
        // identifier at all any more - so the `existsById` stub this row used to carry is gone with the guard it answered
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of());

        TreeHasNoRootException refused = assertThrows(TreeHasNoRootException.class, () -> service.createNote(toSave, CALLER));

        assertEquals("You own no root folder to file this note under, so it cannot be created: create a folder first.",
                refused.getMessage());
        verify(notes, never()).save(any(Note.class));
    }

    /**
     * P5.1 ROW 5 COMMIT 10 (2026-11-02, docs/P5.1-PLAN.md section 20, the owner's word "Notes should always have a
     * folder"). WHICH ACCOUNT'S ROOTS THE FILING ASKS ABOUT, pinned as an argument and not as a sentence: the read is
     * made for the caller and for no other login. THE MEASUREMENT THIS ROW IS WRITTEN AGAINST is
     * `C:/msys64/tmp/p6_r133_out.txt` - FIVE notes of `notenodeallowed` filed inside folders of `notenodedemo`, two of
     * them live inside its `NoteNode Documentation` - which is what the global root list produced every time a note was
     * created with no folder chosen. WHAT A MOCK CAN SAY here is the name that is asked with; what the clause answers
     * against live rows is read off the running stack after the restart, on the grounds the header of this file states.
     */
    @Test
    void aParentlessNoteIsFiledOnTheCallersOwnRootListAndAskedOfNoOtherLogin() {
        Note toSave = note();
        toSave.setId(null);
        toSave.setParentNotenodeId(null);
        NoteNode callersRoot = node();
        callersRoot.setParentId(null);
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of(callersRoot));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(NODE_ID, service.createNote(toSave, CALLER).getParentNotenodeId());

        verify(nodes).findActiveRootsByCreateDate(CALLER);
        verify(nodes, never()).findActiveRootsByCreateDate(FOREIGNER);
    }

    /** THE REFUSAL IS THE CALLER'S OWN EMPTY TREE, not the database's. Another account has roots, this caller has none,
     *  and the answer is still a refusal with nothing written - the half the global list hid, where an account with no
     *  folder of its own was quietly given somebody else's. An account that owns no root creates a folder first, and the
     *  shipped browser can do exactly that from an empty sidebar: `notenodeallowed`'s own root `yesy`, parent_id NULL,
     *  made in the owner's tab at 2026-11-02 00:41:34 (`C:/msys64/tmp/p6_r133_out.txt`). */
    @Test
    void aParentlessNoteIsRefusedWhenTheCallerOwnsNoRootEvenThoughAnotherAccountHasRoots() {
        Note toSave = note();
        toSave.setId(null);
        toSave.setParentNotenodeId(null);
        when(nodes.findActiveRootsByCreateDate(FOREIGNER)).thenReturn(List.of());
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of(node()));

        TreeHasNoRootException refused = assertThrows(TreeHasNoRootException.class,
                () -> service.createNote(toSave, FOREIGNER));

        assertEquals("You own no root folder to file this note under, so it cannot be created: create a folder first.",
                refused.getMessage());
        verify(nodes).findActiveRootsByCreateDate(FOREIGNER);
        verify(nodes, never()).findActiveRootsByCreateDate(CALLER);
        verify(notes, never()).save(any(Note.class));
    }

    @Test
    void renameNoteTitleReturnsNullWhenTheRowIsMissing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertNull(service.renameNoteTitle(NOTE_ID, "New", 0L, CALLER));
        verify(notes, never()).renameNoteTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /**
     * RE-POINTED at P5.7: zero rows is no longer a null. The method loaded this row a moment ago and its counter matched,
     * so "the statement wrote nothing" has one meaning left - the row moved between the read and the statement - and it is
     * refused with 409 rather than answered "not found or could not be updated". The ambiguity this re-points is the one
     * section 2 item 7 names, and this piece narrows it on this path without closing it.
     */
    @Test
    void renameNoteTitleRefusesWhenTheGuardedStatementWroteNothing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(notes.renameNoteTitle(eq(NOTE_ID), eq("New"), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.renameNoteTitle(NOTE_ID, "New", 0L, CALLER));

        assertEquals("This note has been changed by someone else since it was last seen: the rename was refused.",
                refused.getMessage());
    }

    /** P5.7, the note rename: a counter that does not match the row's is a refusal, and the statement is never reached. */
    @Test
    void renameNoteTitleIsRefusedWhenTheRowCarriesADifferentCounter() {
        Note stored = note();
        stored.setRevision(3L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));

        assertThrows(StaleRevisionException.class, () -> service.renameNoteTitle(NOTE_ID, "New", 2L, CALLER));

        verify(notes, never()).renameNoteTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** P5.7, and the refusal is raised BEFORE the row is read: a rename naming no counter cannot be judged at all. */
    @Test
    void renameNoteTitleIsRefusedWhenTheBodyNamesNoCounter() {
        assertThrows(MissingRevisionException.class, () -> service.renameNoteTitle(NOTE_ID, "New", null, CALLER));

        verify(notes, never()).findById(any(UUID.class));
        verify(notes, never()).renameNoteTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** THE SERVICE HALF OF THE 2026-10-31 RENAME DEFECT (docs/P5-PLAN.md section 5). This row pins the ORDER - the answer
     *  is what the SECOND findById returns, not the row the method started with - and a mock cannot pin more than that:
     *  against a real persistence context the second findById handed back the SAME stale instance until
     *  `NoteRepository#renameNoteTitle` gained `clearAutomatically`. The annotation is pinned in
     *  `GuardedWriteClearingTest`; the answer on the wire is a live reading, named in section 0. */
    @Test
    void renameNoteTitleRereadsTheRowAfterASuccessfulUpdate() {
        Note afterUpdate = note();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()), Optional.of(afterUpdate));
        when(notes.renameNoteTitle(eq(NOTE_ID), eq("New"), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        assertSame(afterUpdate, service.renameNoteTitle(NOTE_ID, "New", 0L, CALLER));
        verify(notes, times(2)).findById(NOTE_ID);
    }

    /** SHIPPED SHAPE PIN, owed to P5.9: a repository failure becomes a null, not an error. RE-POINTED at P5.7 only in
     *  its call - the swallow itself is still pinned as shipped, still open as section 2 item 7. */
    @Test
    void renameNoteTitleSwallowsARepositoryFailureAndReturnsNull() {
        when(notes.findById(NOTE_ID)).thenThrow(new IllegalStateException("repository said no"));

        assertNull(service.renameNoteTitle(NOTE_ID, "New", 0L, CALLER));
    }

    /**
     * RE-POINTED 2026-10-25, name included (was deleteNoteByIdDeletesAndReportsTrue, which pinned the call to
     * deleteById). The ruling this branch carries is that a delete MARKS: the row keeps its identifier, its title, its
     * content and its parent, and only the active flag changes. The true return and the honest 404 behind the false are
     * untouched by the change - only what "deleted" means moved.
     */
    @Test
    void deleteNoteByIdMarksTheRowInactiveAndReportsTrue() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(notes.markNoteInactive(eq(NOTE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        assertTrue(service.deleteNoteById(NOTE_ID, 0L, CALLER));

        // RE-POINTED at P5.7: the flag is still the only thing a delete changes, and it is no longer changed by writing
        // an entity back. It is one guarded statement - the mark, the counter, and the counter the caller named in the
        // WHERE - and pinning its arguments is what pins both halves.
        verify(notes).markNoteInactive(eq(NOTE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(notes, never()).save(any(Note.class));
        verify(notes, never()).deleteById(NOTE_ID);
    }

    /** P5.7: a delete asked from a window whose view of the row is old is refused, and the mark never happens. */
    @Test
    void deleteNoteByIdIsRefusedWhenTheRowCarriesADifferentCounter() {
        Note stored = note();
        stored.setRevision(5L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.deleteNoteById(NOTE_ID, 4L, CALLER));

        assertEquals("This note has been changed by someone else since it was last seen: the delete was refused.",
                refused.getMessage());
        verify(notes, never()).markNoteInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).save(any(Note.class));
    }

    @Test
    void deleteNoteByIdReportsFalseWhenTheRowIsMissing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertFalse(service.deleteNoteById(NOTE_ID, 0L, CALLER));
        verify(notes, never()).deleteById(NOTE_ID);
        verify(notes, never()).markNoteInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).save(any(Note.class));
    }

    /**
     * NEW 2026-10-25, the restore half of the same ruling: a marked row comes back by an ordinary update of a row the
     * database has. No insert, no identifier named, nothing else on the row touched.
     */
    @Test
    void restoreNoteByIdMarksAMarkedNoteActiveAgainAndTouchesNothingElse() {
        Note marked = note();
        marked.setParentNotenodeId(NODE_ID);
        marked.setActive(Boolean.FALSE);
        Note restoredRow = note();
        restoredRow.setParentNotenodeId(NODE_ID);
        NoteNode parent = node();
        // RE-POINTED at P5.7: the row is read twice on this path now - once to judge it, once to answer the caller -
        // and the write is one guarded statement rather than an entity written back.
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked), Optional.of(restoredRow));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(parent));
        when(notes.restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        RestoreOutcome<Note> outcome = service.restoreNoteById(NOTE_ID, 0L, CALLER);
        Note restored = outcome.row();

        assertTrue(outcome.written(), "ask 8 (c1): a note this call marked active is the WRITTEN case, 200");
        assertEquals(Boolean.TRUE, restored.getActive());
        assertEquals(NODE_ID, restored.getParentNotenodeId(), "restore does not move the note");
        assertEquals("Title", restored.getTitle(), "restore does not rewrite the title");
        verify(notes).restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(notes, never()).save(any(Note.class));
    }

    /**
     * ANOTHER RESTORE OF THE SAME ROW writes nothing, and since ask 8 answer (c1), 2026-10-27, it says so: the row is
     * handed back unchanged AND the outcome is `alreadyActive`, which is the case the controller answers 204.
     */
    @Test
    void restoreNoteByIdReportsAlreadyActiveWhenTheNoteIsAlreadyActive() {
        Note live = note();
        live.setParentNotenodeId(NODE_ID);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(live));

        RestoreOutcome<Note> outcome = service.restoreNoteById(NOTE_ID, 0L, CALLER);

        assertSame(live, outcome.row());
        assertFalse(outcome.written(), "nothing was written, so the answer must not claim it was");

        verify(notes, never()).restoreNoteRow(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).save(any(Note.class));
        verify(nodes, never()).findById(any(UUID.class));
    }

    /** A ROW THAT IS NOT THERE answers null, which the controller answers with its honest 404. Restore does not create. */
    @Test
    void restoreNoteByIdReportsNullWhenTheRowIsAbsent() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertNull(service.restoreNoteById(NOTE_ID, 0L, CALLER));

        verify(notes, never()).restoreNoteRow(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).save(any(Note.class));
    }

    /**
     * THE ORDER IS TOP DOWN. A note whose folder is absent, or still marked inactive, is refused: marking the note
     * active inside a hidden folder would put it where no request can reach it, because the folder walk keeps active
     * rows only. The refusal names the folder that has to come back first.
     */
    @Test
    void restoreNoteByIdRefusesWhileTheFolderItHungUnderIsStillInactive() {
        Note marked = note();
        marked.setParentNotenodeId(NODE_ID);
        marked.setActive(Boolean.FALSE);
        NoteNode hiddenParent = node();
        hiddenParent.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(hiddenParent));

        ParentFolderMissingException refused = assertThrows(ParentFolderMissingException.class,
                () -> service.restoreNoteById(NOTE_ID, 0L, CALLER));

        assertTrue(refused.getMessage().contains(NODE_ID.toString()), "the refusal names the folder it waits on");
        verify(notes, never()).save(any(Note.class));
    }

    /** THE SAME REFUSAL when the folder row itself is gone, not merely marked. */
    @Test
    void restoreNoteByIdRefusesWhenTheFolderItHungUnderIsAbsent() {
        Note marked = note();
        marked.setParentNotenodeId(NODE_ID);
        marked.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());

        assertThrows(ParentFolderMissingException.class, () -> service.restoreNoteById(NOTE_ID, 0L, CALLER));

        verify(notes, never()).save(any(Note.class));
    }

    /**
     * A NOTE THAT CARRIES NO FOLDER AT ALL is filed on the oldest active root, which is the ruling this application
     * already applies when it writes a note with no parent. Measured 2026-10-25: no note in this database carries a null
     * parent today, so this half is pinned by test and not walked live.
     */
    /**
     * RE-POINTED at P5.7: the parent a parentless restore is filed under is no longer set on a loaded entity and written
     * back with `save`; it is decided here and carried as an ARGUMENT of one guarded statement, which is what makes
     * "restore never moves a note that had a folder" readable instead of hoped for. The row is read twice on this path
     * now - once to judge the claim, once to answer the caller.
     */
    @Test
    void restoreNoteByIdFilesAParentlessMarkedNoteOnTheOldestActiveRoot() {
        Note marked = note();
        marked.setActive(Boolean.FALSE);
        Note readBack = note();
        readBack.setParentNotenodeId(NODE_ID);
        NoteNode olderRoot = node();
        NoteNode newerRoot = node();
        newerRoot.setId(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd"));
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked), Optional.of(readBack));
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of(olderRoot, newerRoot));
        when(notes.restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        RestoreOutcome<Note> outcome = service.restoreNoteById(NOTE_ID, 0L, CALLER);

        assertEquals(olderRoot.getId(), outcome.row().getParentNotenodeId(), "the same root the write path would pick");
        assertEquals(Boolean.TRUE, outcome.row().getActive());
        assertTrue(outcome.written(), "a parentless note filed on a root IS a write");
        verify(notes).restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(notes, never()).save(any(Note.class));
    }

    /** AND THE SAME REFUSAL AS THE WRITE PATH when there is no root to file it on. */
    @Test
    void restoreNoteByIdRefusesAParentlessNoteWhenTheTreeHasNoActiveRoot() {
        Note marked = note();
        marked.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked));
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of());

        assertThrows(TreeHasNoRootException.class, () -> service.restoreNoteById(NOTE_ID, 0L, CALLER));

        verify(notes, never()).save(any(Note.class));
        verify(notes, never()).restoreNoteRow(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** P5.7: a restore asked from a window whose view of the row is old is refused, and the mark never happens. */
    @Test
    void restoreNoteByIdIsRefusedWhenTheRowCarriesADifferentCounter() {
        Note marked = note();
        marked.setActive(Boolean.FALSE);
        marked.setParentNotenodeId(NODE_ID);
        marked.setRevision(6L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked));

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.restoreNoteById(NOTE_ID, 5L, CALLER));

        assertEquals("This note has been changed by someone else since it was last seen: the restore was refused.",
                refused.getMessage());
        verify(notes, never()).restoreNoteRow(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).save(any(Note.class));
    }

    /** P5.7: the refusal is raised before the row is read - a restore naming no counter cannot be judged at all. */
    @Test
    void restoreNoteByIdIsRefusedWhenTheRequestNamesNoCounter() {
        assertThrows(MissingRevisionException.class, () -> service.restoreNoteById(NOTE_ID, null, CALLER));

        verify(notes, never()).findById(any(UUID.class));
        verify(notes, never()).restoreNoteRow(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** P5.7, the guard inside the statement: the comparison agreed, the UPDATE found the row had moved. */
    @Test
    void restoreNoteByIdIsRefusedWhenTheGuardedWriteFoundNoRowToWrite() {
        Note marked = note();
        marked.setActive(Boolean.FALSE);
        marked.setParentNotenodeId(NODE_ID);
        NoteNode parent = node();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(parent));
        when(notes.restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.restoreNoteById(NOTE_ID, 0L, CALLER));

        assertTrue(refused.getMessage().contains("the restore was refused"));
        verify(notes, times(1)).findById(NOTE_ID);
    }

    /**
     * THE ORDER THE GUARD JUDGES IN, pinned because the order is a ruling and not an accident: staleness is judged
     * BEFORE the "already active, nothing to do" answer. A row that is active AND has moved since the caller read it is a
     * caller looking at an old screen, and telling them that is truer than answering 204 about a state they never saw.
     */
    @Test
    void restoreNoteByIdRefusesAnAlreadyActiveRowThatHasMovedInsteadOfAnswering204() {
        Note liveButMoved = note();
        liveButMoved.setParentNotenodeId(NODE_ID);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveButMoved));

        assertThrows(StaleRevisionException.class, () -> service.restoreNoteById(NOTE_ID, 1L, CALLER));

        verify(notes, never()).restoreNoteRow(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /**
     * RE-POINTED at P5.9 commit C4, name included (was deleteNoteByIdSwallowsAFailureAndReportsFalse, which pinned the
     * swallow itself: a repository failure became {@code false}, and the controller turned that {@code false} into 404
     * "Note with ID ... not found." for a row the database HAS). That pin was owed to P5.9 by this file's own header since
     * 11b8532 and it is re-pointed here rather than deleted.
     *
     * WHAT IS STILL PINNED GREEN AND UNTOUCHED, because C4 does not change it: the honest half. The row test above
     * (deleteNoteByIdReportsFalseWhenTheRowIsMissing) still answers false for a row that is genuinely absent - a false now
     * means ONE thing instead of two, which is the whole point of the commit.
     *
     * WHAT THIS PIN DOES NOT DECIDE: the rename swallow (renameNoteTitleSwallowsARepositoryFailureAndReturnsNull, still
     * green, still a lie about the same shape) is NOT one of the three paths the user ruled in logs/p5_f627 item 3 and is
     * named as left undone, not fixed on the way.
     */
    @Test
    void deleteNoteByIdLetsARepositoryFailureEscapeInsteadOfReportingFalse() {
        when(notes.findById(NOTE_ID)).thenThrow(new IllegalStateException("repository said no"));

        StorageFailureException thrown = assertThrows(StorageFailureException.class,
                () -> service.deleteNoteById(NOTE_ID, 0L, CALLER));
        // The cause is kept and the sentence is the one the service already wrote to the server log - C4 changes WHO is
        // told, not WHAT is said.
        assertTrue(thrown.getMessage().contains("repository said no"));
        assertInstanceOf(IllegalStateException.class, thrown.getCause());
    }

    /** THE ORDER OF THE TWO GUARDS on the move, pinned as shipped: the two identifiers are checked first, because a
     * request that names no row is not a request a counter could judge. P5.7 added the claim to the call, not to this order. */
    @Test
    void moveNoteRejectsANullIdBeforeTouchingTheRepository() {
        assertThrows(NullPointerException.class, () -> service.moveNote(null, NODE_ID, 0L, CALLER));
        assertThrows(NullPointerException.class, () -> service.moveNote(NOTE_ID, null, 0L, CALLER));
        verify(notes, never()).findById(any(UUID.class));
    }

    @Test
    void moveNoteReturnsNullWhenTheNoteOrTheNewParentIsMissing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());
        assertNull(service.moveNote(NOTE_ID, NODE_ID, 0L, CALLER));

        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());
        assertNull(service.moveNote(NOTE_ID, NODE_ID, 0L, CALLER));
        verify(notes, never()).saveAndFlush(any(Note.class));
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /**
     * RE-POINTED at P5.7, name included (was moveNoteSetsTheParentAndFlushes, which pinned `saveAndFlush` - the one
     * write on this table that went through an entity rather than a statement). What the move is now: one guarded
     * statement carrying the new parent, the counter the caller named and the counter one higher, and an answer that is
     * a fresh read of the row rather than the copy the service mutated.
     */
    @Test
    void moveNoteWritesTheNewParentWithTheCounterTheBodyNamedRaisedByOne() {
        Note stored = note();
        stored.setRevision(3L);
        Note readBack = note();
        readBack.setParentNotenodeId(NODE_ID);
        readBack.setRevision(4L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored), Optional.of(readBack));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node()));
        when(notes.moveNoteToParent(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(3L), eq(4L), eq(CALLER))).thenReturn(1);

        MoveOutcome<Note> outcome = service.moveNote(NOTE_ID, NODE_ID, 3L, CALLER);

        assertTrue(outcome.written(), "a move that re-hung the note IS the written half of the answer");
        assertSame(readBack, outcome.row(), "the answer is the row read back after the guarded write");
        verify(notes).moveNoteToParent(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(3L), eq(4L), eq(CALLER));
        verify(notes, never()).saveAndFlush(any(Note.class));
        verify(notes, never()).save(any(Note.class));
    }

    /** P5.7: a move asked from a window whose view of the note is old is refused, and the new parent is never written. */
    @Test
    void moveNoteIsRefusedWhenTheRowCarriesADifferentCounter() {
        Note stored = note();
        stored.setRevision(2L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.moveNote(NOTE_ID, NODE_ID, 9L, CALLER));

        assertEquals("This note has been changed by someone else since it was last seen: the move was refused.",
                refused.getMessage());
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).saveAndFlush(any(Note.class));
    }

    /** P5.7: a move that names no counter is refused with this application's own sentence, after the identifiers. */
    @Test
    void moveNoteIsRefusedWhenTheRequestNamesNoCounter() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node()));

        MissingRevisionException refused = assertThrows(MissingRevisionException.class,
                () -> service.moveNote(NOTE_ID, NODE_ID, null, CALLER));

        assertEquals("A note move must name the revision it writes from: this request carries none.",
                refused.getMessage());
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** P5.7, the guard inside the statement: the comparison agreed, the UPDATE found the row had moved. */
    @Test
    void moveNoteIsRefusedWhenTheGuardedWriteFoundNoRowToWrite() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node()));
        when(notes.moveNoteToParent(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.moveNote(NOTE_ID, NODE_ID, 0L, CALLER));

        assertTrue(refused.getMessage().contains("the move was refused"));
        verify(notes, times(1)).findById(NOTE_ID);
    }

    /* ---------------------------------------------------------------------------------------------
     * THE SAME JOB ON THE NOTE TWIN (your word of 2026-10-31: item 26's answer (b), given to the FOLDER move on
     * 2026-10-30 and then - "Yes same job" - to this one). A note move that names the folder the note ALREADY hangs under has nothing to
     * do. Running the guarded statement anyway spent the note's counter, stamped who-and-when nobody changed and left a
     * row in the note history table from the trigger for a change that never happened - and a counter spent by a click is
     * a counter that then refuses somebody else's REAL write on this note.
     * --------------------------------------------------------------------------------------------- */

    @Test
    void moveNoteWritesNothingWhenTheNoteAlreadyHangsUnderTheFolderNamedAndAnswersTheNothingWrittenOutcome() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setRevision(3L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node()));

        MoveOutcome<Note> outcome = service.moveNote(NOTE_ID, NODE_ID, 3L, CALLER);

        assertNotNull(outcome);
        assertFalse(outcome.written());
        // The row as it already stands: same parent, the counter IT held - not one higher - because nothing was written,
        // and nobody's stamp, because nobody wrote. A caller that adopts this row's number can still write it again.
        assertSame(stored, outcome.row(), "the row as it already stands, not a re-read of a row nothing wrote");
        assertEquals(NODE_ID, outcome.row().getParentNotenodeId());
        assertEquals(3L, outcome.row().getRevision());
        assertNull(outcome.row().getLastChangedBy());

        verify(notes, never()).moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).save(any(Note.class));
        verify(notes, never()).saveAndFlush(any(Note.class));
        // No write means no read back after a write: the note was read ONCE, on the way in.
        verify(notes, times(1)).findById(NOTE_ID);
    }

    /** And the claim FIRST, the order the folder twin and both restore twins keep: a caller looking at an old screen is
     *  refused, not comforted with a 204 about a move it could not have made anyway. */
    @Test
    void moveNoteRefusesAStaleClaimOnANoOpMoveBeforeItCouldAnswer204() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setRevision(5L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.moveNote(NOTE_ID, NODE_ID, 3L, CALLER));

        assertEquals("This note has been changed by someone else since it was last seen: the move was refused.",
                refused.getMessage());
        // The claim is judged before the new parent is even read - the order this path has always had - so the
        // nothing-written answer never gets the chance to answer a stale window, and no folder read happens for it.
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(nodes, never()).findById(any(UUID.class));
    }

    /* ---------------------------------------------------------------------------------------------
     * THE TWO MARKED REFUSALS ON THE NOTE MOVE (your word of 2026-10-31, given in two parts to the question
     * docs/P5-ITEM26-STOP-20261031-0015.md item 2 left open: "same story, the node is deleted you cannot move the note",
     * then "A deleted note should not be movable, you should restore it first just like for the node"). The FOLDER move
     * has refused both sides since your answers 5 and 6 of 2026-10-30; this path had NEITHER. What the destination half
     * lacked is what no browser can be trusted to cover: `useBrowseTreeWiring#onMoveNoteSelect` refuses a click on a row
     * the delete has marked, but a folder that was live when it was clicked and marked before this request arrived
     * re-hung a live note under a hidden folder - and the folder walk keeps only active rows, so that note left every
     * reading of the tree while still carrying active = TRUE. What the moved-note half lacks is the same argument on the
     * other table: a hidden note re-hung under a live folder is a row neither the tree nor the trash offers, moved by a
     * click nobody can make again. Only the service can refuse either, and since this ruling it does.
     * --------------------------------------------------------------------------------------------- */

    @Test
    void moveNoteRefusesAFolderTheDeleteHasMarkedAsTheDestinationAndWritesNothingAnywhere() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID); // a live note under a live folder: the ordinary case
        stored.setRevision(3L);
        NoteNode hidden = node();
        hidden.setId(HIDDEN_FOLDER_ID);
        hidden.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(nodes.findById(HIDDEN_FOLDER_ID)).thenReturn(Optional.of(hidden));

        MarkedFolderMoveRefusalException refused = assertThrows(MarkedFolderMoveRefusalException.class,
                () -> service.moveNote(NOTE_ID, HIDDEN_FOLDER_ID, 3L, CALLER));

        // The sentence names the FOLDER that blocks the move and says what to do about it - the shape the folder move's
        // own marked-destination refusal carries, because it is the same fact.
        assertEquals("This note cannot be moved into a deleted folder (folder ID " + HIDDEN_FOLDER_ID
                + "): restore that folder first, or choose another one.", refused.getMessage());
        // Nothing is written on either table: no guarded note statement, no entity write, and the folder row is only ever
        // READ - this path never marks, restores or re-hangs a folder.
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(notes, never()).save(any(Note.class));
        verify(notes, never()).saveAndFlush(any(Note.class));
        verify(notes, times(1)).findById(NOTE_ID);
    }

    /** THE ORDER, pinned because it is a choice: the refusal is asked BEFORE the nothing-written answer. A note that
     *  already hangs under a folder the delete has marked - the shape a soft delete of that folder actually leaves behind
     *  - naming that folder again is therefore refused 409, and not answered 204 for a move this application would not
     *  let it keep. The counter claim stays where it always was on this path, above both. */
    @Test
    void moveNoteRefusesAHiddenDestinationBeforeItsNothingWrittenAnswerCouldBeAsked() {
        Note stored = note();
        stored.setParentNotenodeId(HIDDEN_FOLDER_ID); // already under the hidden folder, and still active itself
        stored.setRevision(3L);
        NoteNode hidden = node();
        hidden.setId(HIDDEN_FOLDER_ID);
        hidden.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(nodes.findById(HIDDEN_FOLDER_ID)).thenReturn(Optional.of(hidden));

        MarkedFolderMoveRefusalException refused = assertThrows(MarkedFolderMoveRefusalException.class,
                () -> service.moveNote(NOTE_ID, HIDDEN_FOLDER_ID, 3L, CALLER));

        assertEquals("This note cannot be moved into a deleted folder (folder ID " + HIDDEN_FOLDER_ID
                + "): restore that folder first, or choose another one.", refused.getMessage());
        // No 204, so no MoveOutcome at all and no row handed back for a caller to adopt.
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(notes, never()).save(any(Note.class));
        verify(notes, never()).saveAndFlush(any(Note.class));
    }

    /** THE OTHER SIDE OF THE SAME RULING (your word of 2026-10-31: "A deleted note should not be movable, you should
     *  restore it first just like for the node"). THE ORDER IS WHAT THIS ROW PINS: the note's own mark is judged BEFORE
     *  the counter claim - the request below names a number the row does NOT carry, and the answer is still the note's
     *  own sentence and not "changed by someone else", which is what a row this path has always claimed first would have
     *  answered. It is also judged before the destination is read at all: no folder read happens for it. */
    @Test
    void moveNoteRefusesANoteTheDeleteHasMarkedBeforeItsCounterIsEvenJudged() {
        Note hidden = note();
        hidden.setActive(Boolean.FALSE); // the shape the delete leaves behind: the row stays, marked
        hidden.setRevision(5L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(hidden));

        MarkedNoteMoveRefusalException refused = assertThrows(MarkedNoteMoveRefusalException.class,
                () -> service.moveNote(NOTE_ID, NODE_ID, 3L, CALLER)); // a stale claim too, and it is not the answer

        assertEquals("This note is deleted and cannot be moved: restore it first (note ID " + NOTE_ID + ").",
                refused.getMessage());
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(notes, never()).save(any(Note.class));
        verify(notes, never()).saveAndFlush(any(Note.class));
        // Refused before the counter claim and before the destination: the folder is never asked for.
        verify(nodes, never()).findById(any(UUID.class));
        verify(notes, times(1)).findById(NOTE_ID);
    }

    /** BOTH SIDES MARKED at once, pinned because which refusal a caller actually reads is a choice this service makes:
     *  the note it is holding is named first, the way the folder twin tells a root that is also marked that it is
     *  DELETED first - the older ruling answers first, and "restore the note you are holding" is the instruction that
     *  can actually be followed from a screen showing that note. */
    @Test
    void moveNoteThatIsItselfMarkedUnderAMarkedFolderIsToldItIsDeletedFirst() {
        Note hidden = note();
        hidden.setActive(Boolean.FALSE);
        hidden.setParentNotenodeId(HIDDEN_FOLDER_ID);
        hidden.setRevision(3L);
        NoteNode markedFolder = node();
        markedFolder.setId(HIDDEN_FOLDER_ID);
        markedFolder.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(hidden));
        when(nodes.findById(HIDDEN_FOLDER_ID)).thenReturn(Optional.of(markedFolder));

        MarkedNoteMoveRefusalException refused = assertThrows(MarkedNoteMoveRefusalException.class,
                () -> service.moveNote(NOTE_ID, HIDDEN_FOLDER_ID, 3L, CALLER));

        assertEquals("This note is deleted and cannot be moved: restore it first (note ID " + NOTE_ID + ").",
                refused.getMessage());
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(notes, never()).save(any(Note.class));
        verify(notes, never()).saveAndFlush(any(Note.class));
    }

    /**
     * NEW 2026-10-26 (docs/P5-PLAN.md item 21, ruling (c)1): the trash list of notes hands through exactly what the
     * repository answers, and asks for nothing else. Pinned because which rows a trash is lives in ONE query in
     * NoteRepository.findTrashNotes, and a service that filtered a second time here would be a second account of the
     * same rule - and because since 2026-10-27 (ask 5 answer (b)) that query answers only rows the delete marked, so a
     * filter here would have nothing left to filter. What the query returns from the live database is proven on the
     * running stack, not here: this harness mocks the repository, so no SQL runs in this file.
     */
    @Test
    void getTrashNotesHandsThroughExactlyWhatTheTrashQueryAnswers() {
        Note marked = note();
        marked.setActive(Boolean.FALSE);
        Note secondMarked = note();
        secondMarked.setId(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd"));
        secondMarked.setActive(Boolean.FALSE);
        org.springframework.data.domain.Pageable oneRowPerPage = org.springframework.data.domain.PageRequest.of(0, 1);
        org.springframework.data.domain.Page<Note> rows = new org.springframework.data.domain.PageImpl<>(
                List.of(marked, secondMarked), org.springframework.data.domain.PageRequest.of(0, 2), 2);
        when(notes.findTrashNotes(any(), eq(CALLER))).thenReturn(rows);

        assertSame(rows, service.getTrashNotes(oneRowPerPage, CALLER));
        verify(notes).findTrashNotes(oneRowPerPage, CALLER);
        verify(notes, never()).findAllByParentNoteNodeId(any(), any(), any());
        verify(notes, never()).findAll();
    }

    /**
     * P5.10 (2026-10-29): the note lists this service answers are pages, and the page the controller asked for is the
     * page the query is asked for - no default of its own, no re-paging, no order added on the way through. What a page
     * of notes really holds is a reading of the running stack, not of this file: no SQL runs here.
     *
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "drop"): this test used to carry TWO lists, and the half
     * about `getAllNotesSortedByParent` went with that method and with `GET /notes/sorted`. What the test claims is not
     * a claim about a particular list - it is "the Pageable handed in is the Pageable handed on" - and one list proves
     * that as well as two did. Nothing else in this file changed, and no assertion was softened.
     */
    @Test
    void theNoteListHandsThePageItWasGivenStraightToItsQuery() {
        // A FULL page: one row asked for, one row answered, and a count that says more exist behind it. A short page
        // would be its own proof that there is nothing behind it, and Spring Data 4.1.1 reads the content before it reads
        // the number - measured 2026-10-29, recorded in this piece's record file - so a fixture that hands a number its
        // own rows contradict gets corrected, and a test built that way would be arguing with the framework.
        org.springframework.data.domain.Pageable oneRowPerPage =
                org.springframework.data.domain.PageRequest.of(0, 1);
        when(notes.findAllByParentNoteNodeId(any(), any(), eq(CALLER))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(note()), oneRowPerPage, 4));

        org.springframework.data.domain.Page<Note> underFolder = service.getAllNotesFromParent(NODE_ID, oneRowPerPage, CALLER);

        assertEquals(4, underFolder.getTotalElements());
        verify(notes).findAllByParentNoteNodeId(NODE_ID, oneRowPerPage, CALLER);
    }

    /*
     * P5.5 (2026-10-29, docs/P5-PLAN.md section 6 row 2): the four tests below are the search read. They mock the
     * repository, so no SQL runs in this file - which says plainly what these tests can and cannot carry. What they
     * carry is the Java half of the fix: the typed text reaching the repository untouched, the eight slots of the row
     * (P5.7: `revision` at index 6, the snippet pushed to index 7) landing in the right member of the answer, the database's order surviving the trip, and the timestamp arriving as
     * the same Java type the note entity carries. What they cannot carry is that Postgres now reads the typed text as
     * text instead of as its own query language - that is proven against the running database (the record names the
     * readings), not here.
     */

    /**
     * The gate of P5.5, from the Java side: four strings that used to fail, and a two-word phrase, each handed to the
     * repository byte for byte as it was typed. Nothing in the service screens them, because a screen here would be a
     * second account of what Postgres counts as an operator.
     */
    @Test
    void searchNotesHandsTheTypedTextToTheRepositoryUntouched() {
        when(notes.searchNote(any(), any(), eq(CALLER))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.<Object[]>of(), PAGE, 0));

        List<String> typed = List.of("&", "!", "(", "a AND b", "quick tutorial", "a | b", "50%", "");

        for (String query : typed) {
            service.searchNotes(query, PAGE, CALLER);
        }

        ArgumentCaptor<String> sent = ArgumentCaptor.forClass(String.class);
        verify(notes, times(typed.size())).searchNote(sent.capture(), any(), eq(CALLER));
        assertEquals(typed, sent.getAllValues());
    }

    /** One row of the read, in the order the query names its columns, landing in the right member of the answer. */
    @Test
    void searchNotesMapsOneRowIntoTheAnswerShape() {
        LocalDateTime when = LocalDateTime.of(2026, 10, 28, 22, 44, 24);
        when(notes.searchNote(any(), any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.<Object[]>of(new Object[] {
                        NOTE_ID, "Quick Tutorial", "# NoteNode Tutorial", NODE_ID, when, Boolean.TRUE, 5L,
                        "<b>Quick</b> <b>Tutorial</b> # NoteNode <b>Tutorial</b>" }),
                PAGE, 1));

        org.springframework.data.domain.Page<NoteSearchResult> result = service.searchNotes("tutorial", PAGE, CALLER);

        assertEquals(1, result.getContent().size());
        assertEquals(1, result.getTotalElements());
        NoteSearchResult row = result.getContent().get(0);
        assertEquals(NOTE_ID, row.getId());
        assertEquals("Quick Tutorial", row.getTitle());
        assertEquals("# NoteNode Tutorial", row.getContent());
        assertEquals(NODE_ID, row.getParentNotenodeId());
        assertEquals(when, row.getCreateDate());
        assertEquals(Boolean.TRUE, row.getActive());
        assertEquals(Long.valueOf(5L), row.getRevision(), "P5.7: the counter travels, so a hit can be opened and saved");
        assertEquals("<b>Quick</b> <b>Tutorial</b> # NoteNode <b>Tutorial</b>", row.getSnippet());
    }

    /**
     * The timestamp column, in each of the three Java spellings a native read can hand back. The answer must be the
     * SAME type the note entity carries, because this address prints its timestamps the way every other note answer
     * prints them.
     */
    @Test
    void searchNotesAcceptsAnyTimestampShapeTheReadHandsBack() {
        LocalDateTime when = LocalDateTime.of(2026, 10, 28, 22, 44, 24, 887887000);

        java.sql.Timestamp asStamp = java.sql.Timestamp.valueOf(when);
        OffsetDateTime asOffset = when.atOffset(ZoneOffset.UTC);

        when(notes.searchNote(any(), any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.<Object[]>of(
                        new Object[] { NOTE_ID, "t", "c", null, asStamp, Boolean.TRUE, 0L, "s" },
                        new Object[] { NOTE_ID, "t", "c", null, when, Boolean.TRUE, 1L, "s" },
                        new Object[] { NOTE_ID, "t", "c", null, asOffset, Boolean.TRUE, 2L, "s" }),
                PAGE, 3));

        org.springframework.data.domain.Page<NoteSearchResult> result = service.searchNotes("t", PAGE, CALLER);

        assertEquals(3, result.getContent().size());
        assertEquals(when, result.getContent().get(0).getCreateDate());
        assertEquals(when, result.getContent().get(1).getCreateDate());
        assertEquals(when, result.getContent().get(2).getCreateDate());
    }

    /** A note with no folder of its own, and a snippet the database did not build, are both answerable. */
    @Test
    void searchNotesAnswersAnEmptySnippetAndANullParentInsteadOfFailing() {
        when(notes.searchNote(any(), any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.<Object[]>of(new Object[] {
                        NOTE_ID, "Orphan", "body", null, LocalDateTime.now(), Boolean.TRUE, 0L, null }),
                PAGE, 1));

        NoteSearchResult row = service.searchNotes("orphan", PAGE, CALLER).getContent().get(0);

        assertNull(row.getParentNotenodeId());
        assertEquals("", row.getSnippet());
    }

    /** The order of the answer is the database's (relevance, then newest, then the row identifier). The service does not
     *  re-sort it, and it does not re-page it: the page it is given is the page it asks the query for. */
    @Test
    void searchNotesKeepsTheOrderTheDatabaseAnswered() {
        when(notes.searchNote(any(), any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.<Object[]>of(
                        new Object[] { NOTE_ID, "Hardest match", "c", null, LocalDateTime.now(), Boolean.TRUE, 0L, "s" },
                        new Object[] { NODE_ID, "Weaker match", "c", null, LocalDateTime.now(), Boolean.TRUE, 1L, "s" }),
                PAGE, 2));

        org.springframework.data.domain.Page<NoteSearchResult> result = service.searchNotes("match", PAGE, CALLER);

        assertEquals(List.of(NOTE_ID, NODE_ID), result.getContent().stream().map(r -> r.getId()).toList());
        verify(notes).searchNote("match", PAGE, CALLER);
    }

    /* ==========================================================================================
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the pairing of a note with the files its OWN text names.
     *
     * What these rows can pin and what they cannot. A mocked `NoteAttachmentLinkService` says which note writes ask for
     * a pairing, which ones do not, and which content the pairing is built from. It says nothing about pairs existing
     * in a database - `NoteAttachmentLinkServiceTest` pins the rule the real service applies to a note's text, and the
     * boot is where the table, its two foreign keys and its statements are read (row 7 needs the SQL file applied by
     * your hand and a restart, and this suite claims neither).
     *
     * Why the two writes that carry content pair, and the four that do not pair nothing: `createNote` and `updateNote`
     * are the only paths in this class that write `note.content`. Rename changes a title, delete changes a flag,
     * restore changes a flag and a parent, move changes a parent - none of them changes which files the text names, and
     * your answer 3 (a) is that a marked note KEEPS its links. A pairing call on those four would be this application
     * rewriting a note's links from a content it never wrote.
     * ========================================================================================== */

    /** A NEW note created from pasted markdown is paired at the moment it is created, from the content the created row
     *  carries, with no second request from the browser: the pairing runs after the row exists, because
     *  `note_attachment.note_id` carries a foreign key to it. */
    @Test
    void createNotePairsTheNewNoteWithTheContentTheCreatedRowCarries() {
        Note toSave = note();
        toSave.setId(null);
        toSave.setParentNotenodeId(NODE_ID);
        toSave.setContent("![a](/api/attachments/download/" + SHA_A + ")");
        Note created = note();
        created.setContent("![a](/api/attachments/download/" + SHA_A + ")");
        when(notes.save(toSave)).thenReturn(created);

        service.createNote(toSave, CALLER);

        verify(links).syncNote(NOTE_ID, "![a](/api/attachments/download/" + SHA_A + ")", CALLER);
    }

    /** THE ORDER THE PAIRING RUNS IN, pinned where it matters: a create that is refused pairs nothing, because the row
     *  it would have paired was never written. */
    @Test
    void aRefusedCreatePairsNothing() {
        Note toCreate = note();
        toCreate.setParentNotenodeId(NODE_ID);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));

        assertThrows(NoteAlreadyExistsException.class, () -> service.createNote(toCreate, CALLER));

        verifyNoInteractions(links);
    }

    /** THE EDIT. The content the pairing is built from is the content the ROW handed back after the guarded write - the
     *  same read the ANSWER is built from - and not the content the body carried, so the pairing and the answer the
     *  caller gets cannot disagree. (What the mock answers here is a row whose content differs from the body's on
     *  purpose; which content the guarded statement was asked to write is pinned by the arguments of `editNoteRow` in
     *  the row named `updateNoteWritesTheBodyValuesWithTheCounterItNamedRaisedByOne` above.) */
    @Test
    void updateNotePairsTheNoteWithTheContentTheRowHandedBackAndNotWithTheContentTheBodyCarried() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setContent("the content the row carries");
        stored.setRevision(3L);
        Note incoming = note();
        incoming.setId(null);
        incoming.setContent("the content the body carried");
        incoming.setParentNotenodeId(NODE_ID);
        incoming.setRevision(3L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.editNoteRow(eq(NOTE_ID), eq("Title"), eq("the content the body carried"), eq(NODE_ID), eq(Boolean.TRUE), eq(CALLER), any(OffsetDateTime.class), eq(3L), eq(4L), eq(CALLER)))
                .thenReturn(1);

        service.updateNote(NOTE_ID, incoming, CALLER);

        verify(links).syncNote(NOTE_ID, "the content the row carries", CALLER);
        verify(links, never()).syncNote(NOTE_ID, "the content the body carried", CALLER);
    }

    /** A save that REFUSED writes no link row either - the 409 of a row that moved and the 400 of a body that named no
     *  counter. This is the whole design of row 7 in one row of tests: the pairing hangs off a write that already
     *  passed its guard, so a refusal changes nothing, links included. */
    @Test
    void aRefusedEditPairsNothing() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setRevision(9L);
        Note incoming = note();
        incoming.setParentNotenodeId(NODE_ID);
        incoming.setRevision(8L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));

        assertThrows(StaleRevisionException.class, () -> service.updateNote(NOTE_ID, incoming, CALLER));

        verifyNoInteractions(links);
    }

    @Test
    void anEditThatNamedNoCounterPairsNothing() {
        Note incoming = note();
        incoming.setParentNotenodeId(NODE_ID);
        incoming.setRevision(null);

        assertThrows(MissingRevisionException.class, () -> service.updateNote(NOTE_ID, incoming, CALLER));

        verifyNoInteractions(links);
    }

    /** THE FOUR WRITES THAT CARRY NO CONTENT PAIR NOTHING - rename (a title), delete (a flag), restore (a flag and a
     *  parent), move (a parent). A marked note keeps its link rows on your word of 2026-10-30, and these four paths
     *  are where that word would have been broken if the pairing had been hung off a delete. */
    @Test
    void theRenameTheDeleteTheRestoreAndTheMovePairNothing() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.renameNoteTitle(eq(NOTE_ID), eq("New title"), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);
        service.renameNoteTitle(NOTE_ID, "New title", 0L, CALLER);

        when(notes.markNoteInactive(eq(NOTE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);
        service.deleteNoteById(NOTE_ID, 0L, CALLER);

        Note marked = note();
        marked.setParentNotenodeId(NODE_ID);
        marked.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked), Optional.of(stored));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node()));
        when(notes.restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);
        service.restoreNoteById(NOTE_ID, 0L, CALLER);

        // THE MOVE HALF, re-hung at this stop. The note this row moves already hangs under NODE_ID, and a move to the
        // folder a row already hangs under is the nothing-written answer since your word of 2026-10-31 ("Yes same job"),
        // which would have left this row pinning NOTHING about the move. So the folder it moves into is a second one.
        UUID otherFolder = UUID.fromString("cccccccc-cccc-cccc-cccc-ccccccccccdd");
        NoteNode otherNode = node();
        otherNode.setId(otherFolder);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(nodes.findById(otherFolder)).thenReturn(Optional.of(otherNode));
        when(notes.moveNoteToParent(eq(NOTE_ID), eq(otherFolder), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);
        service.moveNote(NOTE_ID, otherFolder, 0L, CALLER);

        verifyNoInteractions(links);
    }

    /*
     * ==========================================================================================
     * P5.4 follow-up (2026-10-30, docs/P5-PLAN.md section 2 item 28 - your answer "C", BOTH TABLES in one pass, your
     * answer 2, the LOGIN NAME, your answer 4, EVERY WRITE CASE): EVERY WRITE OF THIS TABLE NAMES ITS CALLER.
     *
     * WHAT THE TWELVE ROWS BELOW PIN, and what they cannot, in the words this file already uses for every row of it:
     * the repositories are MOCKED, so no SQL runs here. They pin WHICH values this service hands WHICH statement - the
     * name it was given and the moment it stamped - and that a request whose credentials name no user is refused. They
     * do NOT pin that `note.last_changed_by` and `note.last_changed_at` exist in the database (that is
     * `setup/sql/p5_19_restoreVersionWhoAndWhen.SQL`, and `p5_20_everyWriteNamesItsCaller.SQL` for the folder table,
     * both applied by your hand), nor that a row carries the name after the statement ran, nor what the running
     * backend answers. No mock can say any of that.
     *
     * THE ORDER, which is the ruling and not an accident: every refusal below is raised BEFORE
     * `RevisionGuard.required` runs, because `CallerLogin.requireName` is the first line of every write method of this
     * class. Each refusal row therefore hands the write a name of nothing AND a counter of nothing, and the answer must
     * be the WHO sentence. Had the counter been judged first, all six would read "must name the revision it writes
     * from" instead - which is the whole difference between a 401 and a 400 on these six addresses.
     *
     * WHY THE NAME IS A CONSTANT HERE AND NOT AN ARGUMENT: `service/CallerLogin` reads one name out of one request, and
     * these rows ask what the service DOES with the name it is handed. The name arriving is pinned one layer up, in
     * `CallerLoginTest` and in `NoteControllerTest` / `NoteNodeControllerTest`.
     * ==========================================================================================
     */

    /**
     * "The server's own moment", pinned as a window rather than as a date a fixture invented: `OffsetDateTime.now()` is
     * called inside the service, so the only honest claim available is that the stamp landed between the instant read
     * just before the call and the instant read just after it.
     */
    private static void assertStampedNow(OffsetDateTime stamped, OffsetDateTime notBefore, OffsetDateTime notAfter) {
        assertNotNull(stamped, "no moment on the statement means nothing was stamped");
        assertFalse(stamped.isBefore(notBefore), "a moment taken from before the write: " + stamped);
        assertFalse(stamped.isAfter(notAfter), "a moment taken from after the write: " + stamped);
    }

    // ---- 1. THE NAME AND THE MOMENT, on all six writes of the note table. --------------------

    @Test
    void createNoteStampsTheCallerAndTheServersOwnMomentOnTheRowItInserts() {
        Note toCreate = note();
        toCreate.setId(null);
        toCreate.setParentNotenodeId(NODE_ID);
        toCreate.setCreateDate(LocalDateTime.of(2026, 10, 30, 12, 0, 0));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OffsetDateTime before = OffsetDateTime.now();
        Note created = service.createNote(toCreate, CALLER);
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<Note> saved = ArgumentCaptor.forClass(Note.class);
        verify(notes).save(saved.capture());
        assertEquals(CALLER, saved.getValue().getLastChangedBy(),
                "a create is a write, so the row that reaches the repository already names its caller");
        assertStampedNow(saved.getValue().getLastChangedAt(), before, after);
        assertEquals(LocalDateTime.of(2026, 10, 30, 12, 0, 0), created.getCreateDate(),
                "the who-stamp is not the creation date: item 28's creation-date half stays open, and this piece does "
                        + "not close it by writing one moment under two names");
    }

    /**
     * THE OWNER, on the one write of this table that MAKES a row (2026-11-01, P5.1 row 5's first commit, your word
     * "Go !" on docs/P5.1-PLAN.md section 3.7 Q7). `setup/sql/p5_23_ownerIsTheLogin.SQL` put `owner_id` on the table with
     * no DEFAULT and no `SET NOT NULL`, so a note can only be owned if a write path says so - and this method is the
     * only place a note row is made. The body cannot name an owner at all (measured: `dto/NoteWriteRequest` carries id,
     * title, content, parentNotenodeId, createDate, active and revision, and no owner), so the caller the credentials
     * named is the only source this column can get. This row says which of the two stamps the create writes.
     */
    @Test
    void createNoteOwnsTheRowItInsertsForTheCallerWhoMadeIt() {
        Note toCreate = note();
        toCreate.setId(null);
        toCreate.setParentNotenodeId(NODE_ID);
        // THE OWNER HALF OF THIS FIXTURE, named rather than assumed: the file-wide helper now names an owner, because
        // every other row of this file is a row a read handed to a GUARDED write and no guard refuses a create - there
        // is no stored row yet to own. This row is the one place the fixture must arrive owning nobody, which is what
        // the assertion underneath is for.
        toCreate.setOwnerId(null);
        assertNull(toCreate.getOwnerId(), "the entity arrives with no owner, because no body key can give it one");
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Note created = service.createNote(toCreate, CALLER);

        ArgumentCaptor<Note> saved = ArgumentCaptor.forClass(Note.class);
        verify(notes).save(saved.capture());
        assertEquals(CALLER, saved.getValue().getOwnerId(),
                "a row is given its owner where it is made: the same login CallerLogin read for the who-stamp");
        assertEquals(CALLER, created.getOwnerId(), "and the answer the caller gets carries it back");
        assertEquals(CALLER, saved.getValue().getLastChangedBy(),
                "who wrote and who own are separate columns, both answered, neither replacing the other");
    }

    @Test
    void saveStampsTheCallerAndTheServersOwnMomentInsideItsGuardedStatement() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setRevision(2L);
        Note incoming = note();
        incoming.setParentNotenodeId(NODE_ID);
        incoming.setRevision(2L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.editNoteRow(any(UUID.class), any(), any(), any(), any(), any(), any(OffsetDateTime.class),
                anyLong(), anyLong(), eq(CALLER))).thenReturn(1);

        OffsetDateTime before = OffsetDateTime.now();
        service.updateNote(NOTE_ID, incoming, CALLER);
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<OffsetDateTime> stamped = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(notes).editNoteRow(eq(NOTE_ID), eq("Title"), eq("body"), eq(NODE_ID), eq(Boolean.TRUE),
                who.capture(), stamped.capture(), eq(2L), eq(3L), eq(CALLER));
        assertEquals(CALLER, who.getValue(), "the name travels IN the statement that writes the row, not beside it");
        assertStampedNow(stamped.getValue(), before, after);
    }

    @Test
    void renameStampsTheCallerAndTheServersOwnMomentInsideItsGuardedStatement() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.renameNoteTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);

        OffsetDateTime before = OffsetDateTime.now();
        service.renameNoteTitle(NOTE_ID, "Renamed", 0L, CALLER);
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<OffsetDateTime> stamped = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(notes).renameNoteTitle(eq(NOTE_ID), eq("Renamed"), who.capture(), stamped.capture(), eq(0L), eq(1L), eq(CALLER));
        assertEquals(CALLER, who.getValue(), "a title change is a write on the row, and a write names its caller");
        assertStampedNow(stamped.getValue(), before, after);
    }

    @Test
    void markingDeleteStampsTheCallerAndTheServersOwnMomentInsideItsGuardedStatement() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(notes.markNoteInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);

        OffsetDateTime before = OffsetDateTime.now();
        assertTrue(service.deleteNoteById(NOTE_ID, 0L, CALLER));
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<OffsetDateTime> stamped = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(notes).markNoteInactive(eq(NOTE_ID), who.capture(), stamped.capture(), eq(0L), eq(1L), eq(CALLER));
        assertEquals(CALLER, who.getValue(), "hiding a row is a write on it, so it names who hid it");
        assertStampedNow(stamped.getValue(), before, after);
    }

    @Test
    void unMarkingRestoreStampsTheCallerAndTheServersOwnMomentInsideItsGuardedStatement() {
        Note marked = note();
        marked.setParentNotenodeId(NODE_ID);
        marked.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked), Optional.of(note()));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node()));
        when(notes.restoreNoteRow(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);

        OffsetDateTime before = OffsetDateTime.now();
        service.restoreNoteById(NOTE_ID, 0L, CALLER);
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<OffsetDateTime> stamped = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(notes).restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), who.capture(), stamped.capture(), eq(0L), eq(1L), eq(CALLER));
        assertEquals(CALLER, who.getValue(), "bringing a row back is a write on it, so it names who brought it back");
        assertStampedNow(stamped.getValue(), before, after);
    }

    @Test
    void moveStampsTheCallerAndTheServersOwnMomentInsideItsGuardedStatement() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()), Optional.of(note()));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node()));
        when(notes.moveNoteToParent(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);

        OffsetDateTime before = OffsetDateTime.now();
        service.moveNote(NOTE_ID, NODE_ID, 0L, CALLER);
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<OffsetDateTime> stamped = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(notes).moveNoteToParent(eq(NOTE_ID), eq(NODE_ID), who.capture(), stamped.capture(), eq(0L), eq(1L), eq(CALLER));
        assertEquals(CALLER, who.getValue(), "a move is a write on the moved row, so it names who moved it");
        assertStampedNow(stamped.getValue(), before, after);
    }

    // ---- 2. THE REFUSAL OF A WRITE THAT CANNOT NAME ITS CALLER, one per write. ---------------

    @Test
    void createNoteWithNoNameToRecordIsRefusedWithItsOwnSentenceBeforeTheCounterOrTheBodyIsJudged() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.createNote(note(), null));

        assertEquals("A note create records who made it: the credentials this request arrived with name no "
                + "user.", refusal.getMessage());
        verifyNoInteractions(notes, nodes, links);
    }

    @Test
    void saveWithNoNameToRecordIsRefusedWithItsOwnSentenceNotWithTheMissingCounterSentence() {
        Note bodyNamingNoCounter = note();
        bodyNamingNoCounter.setRevision(null);

        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.updateNote(NOTE_ID, bodyNamingNoCounter, null));

        assertEquals("A note save records who made it: the credentials this request arrived with name no "
                + "user.", refusal.getMessage());
        verifyNoInteractions(notes, nodes, links);
    }

    @Test
    void renameWithNoNameToRecordIsRefusedWithItsOwnSentenceNotWithTheMissingCounterSentence() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.renameNoteTitle(NOTE_ID, "Renamed", null, null));

        assertEquals("A note rename records who made it: the credentials this request arrived with name no "
                + "user.", refusal.getMessage());
        verifyNoInteractions(notes, nodes, links);
    }

    @Test
    void markingDeleteWithNoNameToRecordIsRefusedWithItsOwnSentenceNotWithTheMissingCounterSentence() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.deleteNoteById(NOTE_ID, null, null));

        assertEquals("A note delete records who made it: the credentials this request arrived with name no "
                + "user.", refusal.getMessage());
        verifyNoInteractions(notes, nodes, links);
    }

    @Test
    void unMarkingRestoreWithNoNameToRecordIsRefusedWithItsOwnSentenceNotWithTheMissingCounterSentence() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.restoreNoteById(NOTE_ID, null, null));

        assertEquals("A note restore records who made it: the credentials this request arrived with name no "
                + "user.", refusal.getMessage());
        verifyNoInteractions(notes, nodes, links);
    }

    @Test
    void moveWithNoNameToRecordIsRefusedWithItsOwnSentenceNotWithTheMissingCounterSentence() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.moveNote(NOTE_ID, NODE_ID, null, null));

        assertEquals("A note move records who made it: the credentials this request arrived with name no "
                + "user.", refusal.getMessage());
        verifyNoInteractions(notes, nodes, links);
    }

    /*
     * NEW 2026-10-31, THE TITLE RULE (your word "a" on the duplicate-title ruling, and your three answers to its
     * prerequisites: PER FOLDER, CASE-SENSITIVE, a MARKED-DELETED ROW'S TITLE COUNTS - docs/P5-ITEM26-STOP-20261031-1755.md
     * "WHAT REMAINS" item 1). What a mock can pin here and what it cannot, kept apart:
     *
     *   WHAT THESE ROWS PIN - that both write paths ask the question, WHICH rows they ask about (the target folder, the
     *   exact title, the row being renamed excluded by identifier), the ORDER the refusals come back in, that a refused
     *   write writes nothing, and the exact wording the client reads. That last one matters because the sentence is
     *   built once, in service/TitleGuard, and the 409 body the browser shows is that sentence verbatim.
     *
     *   WHAT NO ROW OF THIS FILE CAN PIN - that the folder is decided by `parent_notenode_id = ?` and nothing else,
     *   that no `lower(...)` hides in the statement, that the statement carries no `active` filter, and that the
     *   statements PARSE AT ALL: the repositories here are mocked and a declared query is read when the application
     *   boots, not when a test runs (the header of repository/NoteRepository names this). The boot of the restarted
     *   backend and the live proof are where those four are answered, and they are named as owed rather than assumed.
     */

    /** The create half of the refusal, with its sentence pinned exactly - the wording is what the browser's `Refused`
     *  card prints, verbatim, off the 409 body. */
    @Test
    void createNoteRefusesATitleTheFolderAlreadyHoldsAndSaysSo() {
        Note toCreate = note();
        toCreate.setId(null);
        toCreate.setParentNotenodeId(NODE_ID);
        toCreate.setTitle("Quarterly Report");
        Note alreadyThere = note();
        alreadyThere.setId(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd"));
        alreadyThere.setParentNotenodeId(NODE_ID);
        alreadyThere.setTitle("Quarterly Report");
        when(notes.findNotesHoldingTitle(NODE_ID, "Quarterly Report", CALLER)).thenReturn(List.of(alreadyThere));

        DuplicateNoteTitleException refusal = assertThrows(DuplicateNoteTitleException.class,
                () -> service.createNote(toCreate, CALLER));

        assertEquals("A note titled \"Quarterly Report\" is already in this folder (folder ID " + NODE_ID
                + ", capitalisation counts): the create was refused.", refusal.getMessage());
        verify(notes, never()).save(any(Note.class));
        verifyNoInteractions(links);
    }

    /** THE THIRD ANSWER MADE VISIBLE (a marked-deleted row's title counts). The refusal is about a row the notes panel
     *  hides unless the Show-deleted tick is on, so the sentence names it - the alternative is a refusal whose reason
     *  the screen keeps to itself. */
    @Test
    void createNoteNamesTheMarkedRowHoldingTheTitleInsteadOfLeavingTheReasonHidden() {
        Note toCreate = note();
        toCreate.setId(null);
        toCreate.setParentNotenodeId(NODE_ID);
        toCreate.setTitle("to be delete");
        Note markedRow = note();
        markedRow.setId(UUID.fromString("eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee"));
        markedRow.setParentNotenodeId(NODE_ID);
        markedRow.setTitle("to be delete");
        markedRow.setActive(Boolean.FALSE);
        when(notes.findNotesHoldingTitle(NODE_ID, "to be delete", CALLER)).thenReturn(List.of(markedRow));

        DuplicateNoteTitleException refusal = assertThrows(DuplicateNoteTitleException.class,
                () -> service.createNote(toCreate, CALLER));

        assertEquals("A note titled \"to be delete\" is already in this folder (folder ID " + NODE_ID
                + ", capitalisation counts): the create was refused. The note that already holds this title is marked "
                + "deleted here: restore it, or rename it, before writing another one with that title.",
                refusal.getMessage());
        verify(notes, never()).save(any(Note.class));
    }

    /** THE FOLDER JUDGED ON A CREATE IS THE FOLDER THE ROW LANDS IN. For a body that named no parent that is the root it
     *  was just filed on, so the order is not cosmetic: judging before the filing would ask the question about a parent
     *  that is about to be filled in. */
    @Test
    void createNoteJudgesAParentlessBodyAgainstTheRootItWasFiledOnAndNotAgainstNothing() {
        Note toCreate = note();
        toCreate.setId(null);
        toCreate.setParentNotenodeId(null);
        toCreate.setTitle("rootNote");
        when(nodes.findActiveRootsByCreateDate(CALLER)).thenReturn(List.of(node()));
        Note alreadyThere = note();
        alreadyThere.setId(UUID.fromString("ffffffff-ffff-ffff-ffff-ffffffffffff"));
        alreadyThere.setParentNotenodeId(NODE_ID);
        alreadyThere.setTitle("rootNote");
        when(notes.findNotesHoldingTitle(NODE_ID, "rootNote", CALLER)).thenReturn(List.of(alreadyThere));

        assertThrows(DuplicateNoteTitleException.class, () -> service.createNote(toCreate, CALLER));

        verify(nodes).findActiveRootsByCreateDate(CALLER);
        verify(notes).findNotesHoldingTitle(NODE_ID, "rootNote", CALLER);
        verify(notes, never()).findNotesHoldingTitle(eq(null), any(), any());
        verify(notes, never()).save(any(Note.class));
    }

    /** THE FIRST AND SECOND ANSWERS, pinned as ARGUMENTS: the read is made for this folder and for this title spelled as
     *  the body spelled it - no folder-wide read standing behind a per-folder rule, and no lower-cased copy standing
     *  behind a case-sensitive one. `rootNote` and `RootNote` in one folder stay two titles, which is what handing the
     *  title untouched guarantees. */
    @Test
    void createNoteAsksAboutThisFolderAndThisExactTitleAndWritesWhenNothingMatches() {
        Note toCreate = note();
        toCreate.setId(null);
        toCreate.setParentNotenodeId(NODE_ID);
        toCreate.setTitle("RootNote");
        when(notes.findNotesHoldingTitle(NODE_ID, "RootNote", CALLER)).thenReturn(List.of());
        // The stub supplies the identifier the way a real insert does, because the pairing below is made against it - a
        // mock that hands back the argument untouched would pair a note whose identifier is null.
        when(notes.save(any(Note.class))).thenAnswer(invocation -> {
            Note inserted = invocation.getArgument(0);
            inserted.setId(NOTE_ID);
            return inserted;
        });

        service.createNote(toCreate, CALLER);

        verify(notes).findNotesHoldingTitle(NODE_ID, "RootNote", CALLER);
        verify(notes).save(any(Note.class));
        verify(links).syncNote(NOTE_ID, "body", CALLER);
    }

    /** THE RENAME HALF. A rename writes a title and no folder, so the folder judged is the one the row already has - and
     *  the refusal comes back as its own sentence instead of being caught by this method's swallow and dressed as a 404
     *  about a row the database has. */
    @Test
    void renameNoteRefusesATitleTheSameFolderAlreadyHoldsBeforeWritingAnything() {
        Note row = note();
        row.setParentNotenodeId(NODE_ID);
        row.setRevision(0L);
        Note alreadyThere = note();
        alreadyThere.setId(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd"));
        alreadyThere.setParentNotenodeId(NODE_ID);
        alreadyThere.setTitle("Quarterly Report");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(row));
        when(notes.findNotesHoldingTitleOtherThan(NODE_ID, "Quarterly Report", NOTE_ID, CALLER))
                .thenReturn(List.of(alreadyThere));

        DuplicateNoteTitleException refusal = assertThrows(DuplicateNoteTitleException.class,
                () -> service.renameNoteTitle(NOTE_ID, "Quarterly Report", 0L, CALLER));

        assertEquals("A note titled \"Quarterly Report\" is already in this folder (folder ID " + NODE_ID
                + ", capitalisation counts): the rename was refused.", refusal.getMessage());
        verify(notes, never()).renameNoteTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
    }

    /** THE ONE CASE A NAIVE GUARD BREAKS: a rename that keeps the title it already has. The row being renamed is
     *  excluded BY IDENTIFIER in the read, and the exclusion is pinned here as an argument, because "it worked" is not
     *  the same fact as "it asked the right question". */
    @Test
    void renameNoteExcludesItsOwnRowSoARenameOntoItsOwnTitleIsAllowed() {
        Note row = note();
        row.setParentNotenodeId(NODE_ID);
        row.setRevision(0L);
        Note asWritten = note();
        asWritten.setParentNotenodeId(NODE_ID);
        asWritten.setRevision(1L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(row), Optional.of(asWritten));
        when(notes.findNotesHoldingTitleOtherThan(NODE_ID, "Title", NOTE_ID, CALLER)).thenReturn(List.of());
        when(notes.renameNoteTitle(eq(NOTE_ID), eq("Title"), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER)))
                .thenReturn(1);

        assertSame(asWritten, service.renameNoteTitle(NOTE_ID, "Title", 0L, CALLER));

        verify(notes).findNotesHoldingTitleOtherThan(NODE_ID, "Title", NOTE_ID, CALLER);
        verify(notes).renameNoteTitle(eq(NOTE_ID), eq("Title"), eq(CALLER), any(OffsetDateTime.class), eq(0L),
                eq(1L), eq(CALLER));
    }

    /** THE ORDER OF THE TWO REFUSALS OF ONE RENAME: a window holding an old counter is told its view is out of date, not
     *  that its title is taken, and the title read is never made on that path. */
    @Test
    void renameNoteIsRefusedForItsStaleCounterBeforeItsClashingTitleIsEvenLookedAt() {
        Note row = note();
        row.setParentNotenodeId(NODE_ID);
        row.setRevision(0L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(row));

        assertThrows(StaleRevisionException.class,
                () -> service.renameNoteTitle(NOTE_ID, "Quarterly Report", 2L, CALLER));

        verify(notes, never()).findNotesHoldingTitleOtherThan(any(UUID.class), any(), any(UUID.class), any());
    }

    /** THE HOLE THE RULE LEAVES, named rather than discovered: a row with NO folder of its own has no folder to be unique
     *  inside, and the rule is per folder. Nothing of this application can create such a row since P5.14 commit 2 and
     *  none exists in this database today (measured 2026-10-31: all 14 note rows name a parent), so this row pins the
     *  shape and not a live case. */
    @Test
    void renameNoteOfARowWithNoFolderOfItsOwnIsNotJudgedByAPerFolderRule() {
        Note row = note();
        row.setParentNotenodeId(null);
        row.setRevision(0L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(row));
        when(notes.renameNoteTitle(eq(NOTE_ID), eq("Title"), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER)))
                .thenReturn(1);

        service.renameNoteTitle(NOTE_ID, "Title", 0L, CALLER);

        verify(notes, never()).findNotesHoldingTitleOtherThan(any(UUID.class), any(), any(UUID.class), any());
    }

    /*
     * THE SAME RULE ON THE THREE PATHS THE RULING DID NOT NAME, which your word "do all of it" of 2026-10-31 put in
     * (item 16 of the older opens of docs/P5-ITEM26-STOP-20261031-1755.md): the editor's SAVE (`PATCH /notes/{noteId}`,
     * whose guarded statement writes a title AND a folder), the MOVE (`PATCH /notes/{noteId}/move/{parent}`, which
     * carries a title across a folder boundary without typing one) and the VERSION RESTORE, in
     * `NoteVersionRestoreServiceTest`. A rule on create and rename only is a rule these three walk around, and the
     * loophole is not theoretical: a Save can move a note into a folder that already holds its title.
     */

    /** The Save half, the plain case: the folder does not change and the typed title is already there. */
    @Test
    void saveNoteRefusesATitleTheFolderAlreadyHoldsAndWritesNothing() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setTitle("Old title");
        stored.setRevision(7L);
        Note incoming = note();
        incoming.setId(null);
        incoming.setTitle("Quarterly Report");
        incoming.setParentNotenodeId(NODE_ID);
        incoming.setRevision(7L);
        Note alreadyThere = note();
        alreadyThere.setId(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd"));
        alreadyThere.setParentNotenodeId(NODE_ID);
        alreadyThere.setTitle("Quarterly Report");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.findNotesHoldingTitleOtherThan(NODE_ID, "Quarterly Report", NOTE_ID, CALLER))
                .thenReturn(List.of(alreadyThere));

        DuplicateNoteTitleException refusal = assertThrows(DuplicateNoteTitleException.class,
                () -> service.updateNote(NOTE_ID, incoming, CALLER));

        assertEquals("A note titled \"Quarterly Report\" is already in this folder (folder ID " + NODE_ID
                + ", capitalisation counts): the save was refused.", refusal.getMessage());
        verify(notes, never()).editNoteRow(any(UUID.class), any(), any(), any(UUID.class), any(), any(),
                any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verifyNoInteractions(links);
    }

    /** THE HALF THAT MAKES THIS PATH DANGEROUS: a Save names a FOLDER as well as a title, so the folder judged is the
     *  one the note LANDS IN. Pinning which folder the read asked about is the whole point of the row - a guard written
     *  against the folder the note came from would pass this case and let the duplicate through. */
    @Test
    void saveNoteJudgesTheFolderItIsMovingIntoAndNotTheOneTheNoteCameFrom() {
        UUID fromFolder = UUID.fromString("cccccccc-cccc-cccc-cccc-ccccccccccff");
        Note stored = note();
        stored.setParentNotenodeId(fromFolder);
        stored.setTitle("Quarterly Report");
        stored.setRevision(7L);
        Note incoming = note();
        incoming.setId(null);
        incoming.setTitle("Quarterly Report");
        incoming.setParentNotenodeId(NODE_ID);
        incoming.setRevision(7L);
        Note alreadyThere = note();
        alreadyThere.setId(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd"));
        alreadyThere.setParentNotenodeId(NODE_ID);
        alreadyThere.setTitle("Quarterly Report");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.findNotesHoldingTitleOtherThan(NODE_ID, "Quarterly Report", NOTE_ID, CALLER))
                .thenReturn(List.of(alreadyThere));

        assertThrows(DuplicateNoteTitleException.class, () -> service.updateNote(NOTE_ID, incoming, CALLER));

        verify(notes).findNotesHoldingTitleOtherThan(NODE_ID, "Quarterly Report", NOTE_ID, CALLER);
        verify(notes, never()).findNotesHoldingTitleOtherThan(eq(fromFolder), any(), any(UUID.class), any());
        verify(notes, never()).editNoteRow(any(UUID.class), any(), any(), any(UUID.class), any(), any(),
                any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** A Save that keeps its own title in its own folder is the ORDINARY save, and a naive guard would break it. */
    @Test
    void saveNoteKeepingItsOwnTitleIsAllowedBecauseItsOwnRowIsExcluded() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setTitle("Title");
        stored.setRevision(7L);
        Note incoming = note();
        incoming.setId(null);
        incoming.setTitle("Title");
        incoming.setContent("edited body");
        incoming.setParentNotenodeId(NODE_ID);
        incoming.setRevision(7L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.findNotesHoldingTitleOtherThan(NODE_ID, "Title", NOTE_ID, CALLER)).thenReturn(List.of());
        when(notes.editNoteRow(eq(NOTE_ID), eq("Title"), eq("edited body"), eq(NODE_ID), eq(Boolean.TRUE), eq(CALLER),
                any(OffsetDateTime.class), eq(7L), eq(8L), eq(CALLER))).thenReturn(1);

        service.updateNote(NOTE_ID, incoming, CALLER);

        verify(notes).findNotesHoldingTitleOtherThan(NODE_ID, "Title", NOTE_ID, CALLER);
        verify(notes).editNoteRow(eq(NOTE_ID), eq("Title"), eq("edited body"), eq(NODE_ID), eq(Boolean.TRUE),
                eq(CALLER), any(OffsetDateTime.class), eq(7L), eq(8L), eq(CALLER));
    }

    /** The Move half: no title is typed, and one is carried into a folder that already has it.
     *
     *  THE FIXTURE MOVED UNDER THIS ROW at P5.1 row 5 commit 11 (2026-11-02, docs/P5.1-PLAN.md section 20, the owner's
     *  word "Notes should always have a folder"), and it moved because the CODE moved, not because this claim did: the
     *  destination used to be deliberately unguarded - Q1(a)'s consequence, spelled in `NoteService#moveNote` - so a
     *  hand-built `NoteNode` with NO owner was enough to reach the title rule. The destination is guarded now, and an
     *  ownerless fixture folder is refused 403 by `OwnershipGuard` (section 10 ruling 3: an ownerless row is refused)
     *  before the title question is ever asked - measured red first at `C:/msys64/tmp/p6_r145_backend_gate.txt`, which
     *  read `expected: DuplicateNoteTitleException but was: ForeignRowException`. So the destination names its owner,
     *  the way every other folder fixture of this file does. WHAT THIS ROW CLAIMS is unchanged: a move that carries a
     *  title into a folder that already speaks it is refused and writes nothing. The moved claim - a destination of
     *  ANOTHER account is refused outright - is pinned in `NoteOwnershipAcceptanceTest` as
     *  `itsOwnRowCanNoLongerMoveIntoAFolderItDoesNotOwn`. */
    @Test
    void moveNoteRefusesADestinationFolderThatAlreadyHoldsItsTitleAndWritesNothing() {
        UUID fromFolder = UUID.fromString("cccccccc-cccc-cccc-cccc-ccccccccccff");
        UUID destination = UUID.fromString("cccccccc-cccc-cccc-cccc-ccccccccccdd");
        Note stored = note();
        stored.setParentNotenodeId(fromFolder);
        stored.setTitle("Quarterly Report");
        stored.setRevision(3L);
        NoteNode target = new NoteNode();
        target.setId(destination);
        target.setName("Reports");
        target.setActive(Boolean.TRUE);
        target.setOwnerId(CALLER); // the caller's OWN folder, because the destination is judged now (commit 11)
        Note alreadyThere = note();
        alreadyThere.setId(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd"));
        alreadyThere.setParentNotenodeId(destination);
        alreadyThere.setTitle("Quarterly Report");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(nodes.findById(destination)).thenReturn(Optional.of(target));
        when(notes.findNotesHoldingTitleOtherThan(destination, "Quarterly Report", NOTE_ID, CALLER))
                .thenReturn(List.of(alreadyThere));

        DuplicateNoteTitleException refusal = assertThrows(DuplicateNoteTitleException.class,
                () -> service.moveNote(NOTE_ID, destination, 3L, CALLER));

        assertEquals("A note titled \"Quarterly Report\" is already in this folder (folder ID " + destination
                + ", capitalisation counts): the move was refused.", refusal.getMessage());
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(UUID.class), any(), any(OffsetDateTime.class),
                anyLong(), anyLong(), any());
    }

    /** THE ORDER ON THE MOVE PATH, pinned because it is a decision and not a side effect: a move that names the folder
     *  the note already hangs under writes NOTHING, so it cannot create a duplicate - and it must keep answering the
     *  nothing-written 204 even in a folder that already holds a clash. The title read is never made on that path. */
    @Test
    void moveNoteToTheFolderItAlreadyHangsUnderStaysTheNothingWrittenAnswerEvenWithAClashThere() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setTitle("Quarterly Report");
        stored.setRevision(3L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node()));

        MoveOutcome<Note> outcome = service.moveNote(NOTE_ID, NODE_ID, 3L, CALLER);

        assertFalse(outcome.written(), "the nothing-written half keeps its answer, clash or no clash");
        verify(notes, never()).findNotesHoldingTitleOtherThan(any(UUID.class), any(), any(UUID.class), any());
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(UUID.class), any(), any(OffsetDateTime.class),
                anyLong(), anyLong(), any());
    }

    /*
     * ==============================================================================================
     * WHO MAY WRITE WHICH ROW (2026-11-01, P5.1 row 5 commit 5, docs/P5.1-PLAN.md section 3.7 Q1,
     * Q2, Q3 and Q7 - your words "All recommended"). Five guarded note writes: save, rename, delete,
     * restore, move. Each one loads its row through the INHERITED `findById` - a method no WHERE
     * clause can sit in - and each one is judged by `service/OwnershipGuard` against the login the
     * credentials carried, BEFORE its counter, before its title rule, before its marked refusal and
     * before the folder read beneath it.
     *
     * THE ORDER IS THE DECISION, and these rows exist to pin it. A stranger who is refused 403 learns
     * nothing about the row: not that its counter is out of date, not that it is marked, not that a
     * title it names is already spoken for, not which folder it hangs in. Judged the other way round,
     * the same stranger is handed a probe - a 409 that says "that row is there, and its number is not
     * the one you named".
     *
     * THE POSITIVE HALF NEEDS NO NEW ROW HERE: every other row of this file - all eighty-eight of
     * them - already writes through these five paths and reads through the ones beside them, and since
     * this commit every fixture they load names CALLER as its owner (`note()` and `node()` above). The
     * measured fact behind that is docs/P5.1-PLAN.md section 0.3's reading: `notenodedemo` owns 14
     * active notes and all 7 folders of this database, so "a row of the caller's own" is what this file
     * has been standing on all along. The two-account half - A refused on B's row, A allowed on its own
     * row inside B's folder - is pinned in one file, `NoteOwnershipAcceptanceTest`.
     *
     * WHAT NONE OF THESE ROWS PROVES: the refusal a client SEES (403, application/problem+json, the
     * sentence in `detail`) - pinned in `controller/ForeignRowAnswers403InTheOneErrorShapeTest`; and
     * the SQL half, the `AND n.ownerId = :caller` of the guarded statements - pinned as TEXT in
     * `repository/OwnerPredicateRuleTest` and answered only on the running stack.
     * ==============================================================================================
     */

    /** A row of the other account, at a counter this file names. */
    private Note foreignNote(long revision) {
        Note foreign = note();
        foreign.setOwnerId(FOREIGNER);
        foreign.setRevision(revision);
        return foreign;
    }

    @Test
    void aSaveOntoAnotherAccountNoteIsRefusedBeforeItsCounterAndNothingIsAskedOfTheData() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(foreignNote(7L)));
        Note incoming = note();
        incoming.setRevision(99L); // a number that cannot match: no 409 is reachable on this path any more

        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.updateNote(NOTE_ID, incoming, CALLER));

        assertEquals("This note belongs to another account: the save was refused.", refusal.getMessage());
        verify(notes, never()).editNoteRow(any(UUID.class), any(), any(), any(), any(), any(),
                any(OffsetDateTime.class), anyLong(), anyLong(), any());
        // Neither the root-filing rule nor the title rule is reached: a stranger is not told what folder a row of
        // another account hangs in, nor whether a title it names is spoken for there.
        verify(notes, never()).findNotesHoldingTitleOtherThan(any(UUID.class), any(), any(UUID.class), any());
        verifyNoInteractions(nodes);
        verifyNoInteractions(links);
    }

    @Test
    void aRenameOfAnotherAccountNoteIsRefusedAndItsTitleRuleNeverRuns() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(foreignNote(4L)));

        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.renameNoteTitle(NOTE_ID, "A Title Of Somebody Else's", 4L, CALLER));

        assertEquals("This note belongs to another account: the rename was refused.", refusal.getMessage());
        verify(notes, never()).renameNoteTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(notes, never()).findNotesHoldingTitle(any(UUID.class), any(), any());
        verify(notes, never()).findNotesHoldingTitleOtherThan(any(UUID.class), any(), any(UUID.class), any());
    }

    @Test
    void aDeleteOfAnotherAccountNoteIsRefusedAndNoRowIsMarkedInactive() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(foreignNote(0L)));

        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.deleteNoteById(NOTE_ID, 0L, CALLER));

        assertEquals("This note belongs to another account: the delete was refused.", refusal.getMessage());
        verify(notes, never()).markNoteInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verifyNoInteractions(links);
    }

    @Test
    void aRestoreOfAnotherAccountNoteIsRefusedBeforeTheAlreadyActiveAnswerAndItsFolderIsNeverNamed() {
        Note foreignMarked = foreignNote(3L);
        foreignMarked.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(foreignMarked));

        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.restoreNoteById(NOTE_ID, 3L, CALLER));

        assertEquals("This note belongs to another account: the restore was refused.", refusal.getMessage());
        verify(notes, never()).restoreNoteRow(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        // The un-marking path files a parentless row back on a root and asks the tree for one. A stranger is refused
        // before that question is asked, so the ROOT of another account is never even read here.
        verifyNoInteractions(nodes);
    }

    @Test
    void aMoveOfAnotherAccountNoteIsRefusedAboveItsOwnMarkedRefusalAndItsDestinationIsNeverRead() {
        Note foreignMarked = foreignNote(2L);
        foreignMarked.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(foreignMarked));

        // Without the ownership half this path answers MarkedNoteMoveRefusalException (your word of 2026-10-31: a
        // deleted note is not movable). With it, a caller who does not own the row is refused the OLDER fact first and
        // is never told the row is deleted at all.
        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.moveNote(NOTE_ID, UUID.fromString("cccccccc-cccc-cccc-cccc-ccccccccccdd"), 2L, CALLER));

        assertEquals("This note belongs to another account: the move was refused.", refusal.getMessage());
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(UUID.class), any(), any(OffsetDateTime.class),
                anyLong(), anyLong(), any());
        verifyNoInteractions(nodes);
    }

    /**
     * THE ORDER, on all five writes at once, in its strongest form: the caller names THE NUMBER THE ROW REALLY CARRIES,
     * so no counter refusal is available to anybody, and every one of the five answers the ownership sentence. Pinned
     * this way because the claim is exactly "a foreign caller is never told whether the counter matched", and a row
     * whose counter matches is the only row on which that claim could still be false.
     */
    @Test
    void everyWriteRefusesAForeignCallerEvenWhenTheCounterTheyNamedIsTheOneTheRowCarries() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(foreignNote(5L)));
        Note incoming = note();
        incoming.setRevision(5L);
        UUID destination = UUID.fromString("cccccccc-cccc-cccc-cccc-ccccccccccdd");

        assertThrows(ForeignRowException.class, () -> service.updateNote(NOTE_ID, incoming, CALLER));
        assertThrows(ForeignRowException.class, () -> service.renameNoteTitle(NOTE_ID, "Any Title", 5L, CALLER));
        assertThrows(ForeignRowException.class, () -> service.deleteNoteById(NOTE_ID, 5L, CALLER));
        assertThrows(ForeignRowException.class, () -> service.restoreNoteById(NOTE_ID, 5L, CALLER));
        assertThrows(ForeignRowException.class, () -> service.moveNote(NOTE_ID, destination, 5L, CALLER));

        verify(notes, never()).editNoteRow(any(UUID.class), any(), any(), any(), any(), any(),
                any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(notes, never()).renameNoteTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(notes, never()).markNoteInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(notes, never()).restoreNoteRow(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(UUID.class), any(), any(OffsetDateTime.class),
                anyLong(), anyLong(), any());
    }

    /**
     * 404 AND 403 KEEP THEIR OWN ANSWERS (Q2's "404 stays no-such-row", 409 stays wrong-counter), and the row between
     * them is the one this phase refuses rather than claims: an identifier the database does not have still answers
     * null / false, and an identifier the database HAS and nobody owns answers the refusal.
     */
    @Test
    void aRowTheDatabaseDoesNotHaveKeepsItsAnswerAndARowItHasWithNoOwnerKeepsTheRefusal() {
        Note incoming = note();
        incoming.setRevision(0L);

        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());
        assertNull(service.updateNote(NOTE_ID, incoming, CALLER), "no such row is still no such row (404)");
        assertFalse(service.deleteNoteById(NOTE_ID, 0L, CALLER), "and the delete half answers its own absence");
        assertNull(service.moveNote(NOTE_ID, NODE_ID, 0L, CALLER), "and the move half answers its own absence");

        Note ownerless = note();
        ownerless.setOwnerId(null);
        ownerless.setRevision(0L);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(ownerless));

        assertThrows(ForeignRowException.class, () -> service.deleteNoteById(NOTE_ID, 0L, CALLER));
        verify(notes, never()).markNoteInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
    }
}
