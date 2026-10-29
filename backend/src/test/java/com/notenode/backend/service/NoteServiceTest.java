package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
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
import com.notenode.backend.exception.NoteAlreadyExistsException;
import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.TreeHasNoRootException;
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
 */
class NoteServiceTest {

    private static final UUID NOTE_ID = UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");
    private static final UUID NODE_ID = UUID.fromString("cccccccc-cccc-cccc-cccc-cccccccccccc");

    /** The first page, in the shape a controller hands this service (P5.10, 2026-10-29). */
    private static final org.springframework.data.domain.Pageable PAGE =
            org.springframework.data.domain.PageRequest.of(0, 50);

    private final NoteRepository notes = mock(NoteRepository.class);
    private final NoteNodeRepository nodes = mock(NoteNodeRepository.class);
    private final NoteService service = new NoteService(notes, nodes);

    private static Note note() {
        Note note = new Note();
        note.setId(NOTE_ID);
        note.setTitle("Title");
        note.setContent("body");
        note.setActive(Boolean.TRUE);
        return note;
    }

    private static NoteNode node() {
        NoteNode node = new NoteNode();
        node.setId(NODE_ID);
        node.setName("Folder");
        node.setActive(Boolean.TRUE);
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

        assertSame(saved, service.createNote(toSave));
        verify(notes).save(toSave);
        verify(notes, never()).existsById(any());
        verify(nodes, never()).findActiveRootsByCreateDate();
    }

    /**
     * NEW 2026-10-25, the ruling on a create that names an identifier the database does not have. The body carries an
     * identifier, no row holds it, so the write is refused BEFORE anything is written and the refusal names the
     * identifier it refused. Before this row the same call reached the framework's own "Row was already updated or
     * deleted by another transaction" failure, which nothing in this application maps, so the request answered 500 in
     * the shape kept for failures this app does not know about - and nothing was written.
     */
    @Test
    void createNoteRefusesABodyThatNamesAnIdentifierTheDatabaseDoesNotHave() {
        Note toSave = note();
        when(notes.existsById(NOTE_ID)).thenReturn(false);

        UnknownIdentifierException refused =
                assertThrows(UnknownIdentifierException.class, () -> service.createNote(toSave));

        assertTrue(refused.getMessage().contains(NOTE_ID.toString()), "the refusal names the identifier it refused");
        verify(notes, never()).save(any(Note.class));
        verify(nodes, never()).findActiveRootsByCreateDate();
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
        when(notes.existsById(NOTE_ID)).thenReturn(true);

        NoteAlreadyExistsException refused =
                assertThrows(NoteAlreadyExistsException.class, () -> service.createNote(toCreate));

        assertEquals("A create must not name an identifier the database already has: a note with ID "
                + NOTE_ID + " already exists.", refused.getMessage());
        verify(notes, never()).save(any(Note.class));
        verify(nodes, never()).findActiveRootsByCreateDate();
    }

    /**
     * NEW at P5.6 - THE EDIT ITSELF (`PATCH /notes/{noteId}`'s service half). The row is read first, so the note that is
     * written is the note the database holds, not a detached copy of whatever the body carried: a whole-row save of
     * title, content, create date and active, exactly what the shipped editor sends.
     */
    @Test
    void updateNoteWritesTheRowThePathNamesOntoTheRowTheDatabaseHolds() {
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        stored.setTitle("Old title");
        Note incoming = note();
        incoming.setId(null); // the body's own identifier is not what decides anything, and this fixture says so
        incoming.setTitle("New title");
        incoming.setContent("new body");
        incoming.setParentNotenodeId(NODE_ID);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Note edited = service.updateNote(NOTE_ID, incoming);

        assertEquals("New title", edited.getTitle());
        assertEquals("new body", edited.getContent());
        assertSame(stored, edited, "the row the database held is the row that was written");
        verify(notes).save(stored);
    }

    /** ABSENCE IS AN ANSWER, NOT A CONTRADICTION: no row, no write, and a null the controller turns into 404. */
    @Test
    void updateNoteAnswersNullAndWritesNothingWhenNoNoteCarriesThatIdentifier() {
        Note incoming = note();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertNull(service.updateNote(NOTE_ID, incoming));
        verify(notes, never()).save(any(Note.class));
        verify(nodes, never()).findActiveRootsByCreateDate();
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
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of(root));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(NODE_ID, service.updateNote(NOTE_ID, bodyWithoutParent).getParentNotenodeId(),
                "an edit whose body names no folder files the note on the root, as the old POST did");
        verify(nodes).findActiveRootsByCreateDate();

        Note storedWithoutFolder = note();
        storedWithoutFolder.setParentNotenodeId(null);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(storedWithoutFolder));

        assertEquals(NODE_ID, service.updateNote(NOTE_ID, bodyWithoutParent).getParentNotenodeId(),
                "a row with no folder and a body with no folder are filed on the root, as a create files them");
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
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of());

        TreeHasNoRootException refused = assertThrows(TreeHasNoRootException.class,
                () -> service.updateNote(NOTE_ID, bodyWithoutParent));

        assertEquals("No active root node exists to file this note under, so it cannot be created.",
                refused.getMessage());
        verify(notes, never()).save(any(Note.class));
    }

    /** A body that DOES name a folder moves the note there, which is what the shipped move address does and what an
     * editor save carrying its own folder has always done. */
    @Test
    void updateNoteMovesTheNoteToTheFolderTheBodyNames() {
        UUID otherFolder = UUID.fromString("44444444-4444-4444-4444-444444444444");
        Note stored = note();
        stored.setParentNotenodeId(NODE_ID);
        Note incoming = note();
        incoming.setParentNotenodeId(otherFolder);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(otherFolder, service.updateNote(NOTE_ID, incoming).getParentNotenodeId());
    }

    /** THE OTHER HONEST CASE: a body with no identifier is an insert, and the guard asks nothing of the database for it. */
    @Test
    void createNoteAcceptsABodyThatNamesNoIdentifierWithoutAskingFirst() {
        Note toSave = note();
        toSave.setId(null);
        toSave.setParentNotenodeId(NODE_ID);
        when(notes.save(toSave)).thenAnswer(invocation -> invocation.getArgument(0));

        assertNull(service.createNote(toSave).getId());
        verify(notes, never()).existsById(any());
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
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of(root));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Note saved = service.createNote(toSave);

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
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of(oldest, newer));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(NODE_ID, service.createNote(toSave).getParentNotenodeId());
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
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of());

        TreeHasNoRootException refused = assertThrows(TreeHasNoRootException.class, () -> service.createNote(toSave));

        assertEquals("No active root node exists to file this note under, so it cannot be created.",
                refused.getMessage());
        verify(notes, never()).save(any(Note.class));
    }

    @Test
    void renameNoteTitleReturnsNullWhenTheRowIsMissing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertNull(service.renameNoteTitle(NOTE_ID, "New"));
        verify(notes, never()).renameNoteTitle(any(UUID.class), any());
    }

    @Test
    void renameNoteTitleReturnsNullWhenNoRowIsAffected() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(notes.renameNoteTitle(NOTE_ID, "New")).thenReturn(0);

        assertNull(service.renameNoteTitle(NOTE_ID, "New"));
    }

    @Test
    void renameNoteTitleRereadsTheRowAfterASuccessfulUpdate() {
        Note afterUpdate = note();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()), Optional.of(afterUpdate));
        when(notes.renameNoteTitle(NOTE_ID, "New")).thenReturn(1);

        assertSame(afterUpdate, service.renameNoteTitle(NOTE_ID, "New"));
        verify(notes, times(2)).findById(NOTE_ID);
    }

    /** SHIPPED SHAPE PIN, owed to P5.9: a repository failure becomes a null, not an error. */
    @Test
    void renameNoteTitleSwallowsARepositoryFailureAndReturnsNull() {
        when(notes.findById(NOTE_ID)).thenThrow(new IllegalStateException("repository said no"));

        assertNull(service.renameNoteTitle(NOTE_ID, "New"));
    }

    /**
     * RE-POINTED 2026-10-25, name included (was deleteNoteByIdDeletesAndReportsTrue, which pinned the call to
     * deleteById). The ruling this branch carries is that a delete MARKS: the row keeps its identifier, its title, its
     * content and its parent, and only the active flag changes. The true return and the honest 404 behind the false are
     * untouched by the change - only what "deleted" means moved.
     */
    @Test
    void deleteNoteByIdMarksTheRowInactiveAndReportsTrue() {
        Note stored = note();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored));

        assertTrue(service.deleteNoteById(NOTE_ID));

        assertEquals(Boolean.FALSE, stored.getActive(), "the flag is what a delete changes");
        verify(notes).save(stored);
        verify(notes, never()).deleteById(NOTE_ID);
    }

    @Test
    void deleteNoteByIdReportsFalseWhenTheRowIsMissing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertFalse(service.deleteNoteById(NOTE_ID));
        verify(notes, never()).deleteById(NOTE_ID);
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
        NoteNode parent = node();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(parent));
        when(notes.save(marked)).thenReturn(marked);

        RestoreOutcome<Note> outcome = service.restoreNoteById(NOTE_ID);
        Note restored = outcome.row();

        assertTrue(outcome.written(), "ask 8 (c1): a note this call marked active is the WRITTEN case, 200");
        assertEquals(Boolean.TRUE, restored.getActive());
        assertEquals(NODE_ID, restored.getParentNotenodeId(), "restore does not move the note");
        assertEquals("Title", restored.getTitle(), "restore does not rewrite the title");
        verify(notes).save(marked);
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

        RestoreOutcome<Note> outcome = service.restoreNoteById(NOTE_ID);

        assertSame(live, outcome.row());
        assertFalse(outcome.written(), "nothing was written, so the answer must not claim it was");

        verify(notes, never()).save(any(Note.class));
        verify(nodes, never()).findById(any(UUID.class));
    }

    /** A ROW THAT IS NOT THERE answers null, which the controller answers with its honest 404. Restore does not create. */
    @Test
    void restoreNoteByIdReportsNullWhenTheRowIsAbsent() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertNull(service.restoreNoteById(NOTE_ID));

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
                () -> service.restoreNoteById(NOTE_ID));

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

        assertThrows(ParentFolderMissingException.class, () -> service.restoreNoteById(NOTE_ID));

        verify(notes, never()).save(any(Note.class));
    }

    /**
     * A NOTE THAT CARRIES NO FOLDER AT ALL is filed on the oldest active root, which is the ruling this application
     * already applies when it writes a note with no parent. Measured 2026-10-25: no note in this database carries a null
     * parent today, so this half is pinned by test and not walked live.
     */
    @Test
    void restoreNoteByIdFilesAParentlessMarkedNoteOnTheOldestActiveRoot() {
        Note marked = note();
        marked.setActive(Boolean.FALSE);
        NoteNode olderRoot = node();
        NoteNode newerRoot = node();
        newerRoot.setId(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd"));
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked));
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of(olderRoot, newerRoot));
        when(notes.save(marked)).thenReturn(marked);

        RestoreOutcome<Note> outcome = service.restoreNoteById(NOTE_ID);

        assertEquals(olderRoot.getId(), outcome.row().getParentNotenodeId(), "the same root the write path would pick");
        assertEquals(Boolean.TRUE, outcome.row().getActive());
        assertTrue(outcome.written(), "a parentless note filed on a root IS a write");
    }

    /** AND THE SAME REFUSAL AS THE WRITE PATH when there is no root to file it on. */
    @Test
    void restoreNoteByIdRefusesAParentlessNoteWhenTheTreeHasNoActiveRoot() {
        Note marked = note();
        marked.setActive(Boolean.FALSE);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(marked));
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of());

        assertThrows(TreeHasNoRootException.class, () -> service.restoreNoteById(NOTE_ID));

        verify(notes, never()).save(any(Note.class));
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
                () -> service.deleteNoteById(NOTE_ID));
        // The cause is kept and the sentence is the one the service already wrote to the server log - C4 changes WHO is
        // told, not WHAT is said.
        assertTrue(thrown.getMessage().contains("repository said no"));
        assertInstanceOf(IllegalStateException.class, thrown.getCause());
    }

    @Test
    void moveNoteRejectsANullIdBeforeTouchingTheRepository() {
        assertThrows(NullPointerException.class, () -> service.moveNote(null, NODE_ID));
        assertThrows(NullPointerException.class, () -> service.moveNote(NOTE_ID, null));
        verify(notes, never()).findById(any(UUID.class));
    }

    @Test
    void moveNoteReturnsNullWhenTheNoteOrTheNewParentIsMissing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());
        assertNull(service.moveNote(NOTE_ID, NODE_ID));

        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());
        assertNull(service.moveNote(NOTE_ID, NODE_ID));
        verify(notes, never()).saveAndFlush(any(Note.class));
    }

    @Test
    void moveNoteSetsTheParentAndFlushes() {
        Note moved = note();
        moved.setParentNotenodeId(NODE_ID);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node()));
        when(notes.saveAndFlush(any(Note.class))).thenReturn(moved);

        Note result = service.moveNote(NOTE_ID, NODE_ID);

        assertSame(moved, result);
        verify(notes).saveAndFlush(any(Note.class));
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
        when(notes.findTrashNotes(any())).thenReturn(rows);

        assertSame(rows, service.getTrashNotes(oneRowPerPage));
        verify(notes).findTrashNotes(oneRowPerPage);
        verify(notes, never()).findAllByParentNoteNodeId(any(), any());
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
        when(notes.findAllByParentNoteNodeId(any(), any())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(note()), oneRowPerPage, 4));

        org.springframework.data.domain.Page<Note> underFolder = service.getAllNotesFromParent(NODE_ID, oneRowPerPage);

        assertEquals(4, underFolder.getTotalElements());
        verify(notes).findAllByParentNoteNodeId(NODE_ID, oneRowPerPage);
    }

    /*
     * P5.5 (2026-10-29, docs/P5-PLAN.md section 6 row 2): the four tests below are the search read. They mock the
     * repository, so no SQL runs in this file - which says plainly what these tests can and cannot carry. What they
     * carry is the Java half of the fix: the typed text reaching the repository untouched, the seven slots of the row
     * landing in the right member of the answer, the database's order surviving the trip, and the timestamp arriving as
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
        when(notes.searchNote(any(), any())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.<Object[]>of(), PAGE, 0));

        List<String> typed = List.of("&", "!", "(", "a AND b", "quick tutorial", "a | b", "50%", "");

        for (String query : typed) {
            service.searchNotes(query, PAGE);
        }

        ArgumentCaptor<String> sent = ArgumentCaptor.forClass(String.class);
        verify(notes, times(typed.size())).searchNote(sent.capture(), any());
        assertEquals(typed, sent.getAllValues());
    }

    /** One row of the read, in the order the query names its columns, landing in the right member of the answer. */
    @Test
    void searchNotesMapsOneRowIntoTheAnswerShape() {
        LocalDateTime when = LocalDateTime.of(2026, 10, 28, 22, 44, 24);
        when(notes.searchNote(any(), any())).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.<Object[]>of(new Object[] {
                        NOTE_ID, "Quick Tutorial", "# NoteNode Tutorial", NODE_ID, when, Boolean.TRUE,
                        "<b>Quick</b> <b>Tutorial</b> # NoteNode <b>Tutorial</b>" }),
                PAGE, 1));

        org.springframework.data.domain.Page<NoteSearchResult> result = service.searchNotes("tutorial", PAGE);

        assertEquals(1, result.getContent().size());
        assertEquals(1, result.getTotalElements());
        NoteSearchResult row = result.getContent().get(0);
        assertEquals(NOTE_ID, row.getId());
        assertEquals("Quick Tutorial", row.getTitle());
        assertEquals("# NoteNode Tutorial", row.getContent());
        assertEquals(NODE_ID, row.getParentNotenodeId());
        assertEquals(when, row.getCreateDate());
        assertEquals(Boolean.TRUE, row.getActive());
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

        when(notes.searchNote(any(), any())).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.<Object[]>of(
                        new Object[] { NOTE_ID, "t", "c", null, asStamp, Boolean.TRUE, "s" },
                        new Object[] { NOTE_ID, "t", "c", null, when, Boolean.TRUE, "s" },
                        new Object[] { NOTE_ID, "t", "c", null, asOffset, Boolean.TRUE, "s" }),
                PAGE, 3));

        org.springframework.data.domain.Page<NoteSearchResult> result = service.searchNotes("t", PAGE);

        assertEquals(3, result.getContent().size());
        assertEquals(when, result.getContent().get(0).getCreateDate());
        assertEquals(when, result.getContent().get(1).getCreateDate());
        assertEquals(when, result.getContent().get(2).getCreateDate());
    }

    /** A note with no folder of its own, and a snippet the database did not build, are both answerable. */
    @Test
    void searchNotesAnswersAnEmptySnippetAndANullParentInsteadOfFailing() {
        when(notes.searchNote(any(), any())).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.<Object[]>of(new Object[] {
                        NOTE_ID, "Orphan", "body", null, LocalDateTime.now(), Boolean.TRUE, null }),
                PAGE, 1));

        NoteSearchResult row = service.searchNotes("orphan", PAGE).getContent().get(0);

        assertNull(row.getParentNotenodeId());
        assertEquals("", row.getSnippet());
    }

    /** The order of the answer is the database's (relevance, then newest, then the row identifier). The service does not
     *  re-sort it, and it does not re-page it: the page it is given is the page it asks the query for. */
    @Test
    void searchNotesKeepsTheOrderTheDatabaseAnswered() {
        when(notes.searchNote(any(), any())).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.<Object[]>of(
                        new Object[] { NOTE_ID, "Hardest match", "c", null, LocalDateTime.now(), Boolean.TRUE, "s" },
                        new Object[] { NODE_ID, "Weaker match", "c", null, LocalDateTime.now(), Boolean.TRUE, "s" }),
                PAGE, 2));

        org.springframework.data.domain.Page<NoteSearchResult> result = service.searchNotes("match", PAGE);

        assertEquals(List.of(NOTE_ID, NODE_ID), result.getContent().stream().map(r -> r.getId()).toList());
        verify(notes).searchNote("match", PAGE);
    }
}
