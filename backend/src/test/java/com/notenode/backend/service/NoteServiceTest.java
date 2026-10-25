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

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;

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
     * the shape that is no longer written through). The delegation it pinned is still pinned, on the case the rule
     * does not touch: a note that already names a parent goes straight to save and the root query is never even
     * consulted, so the new rule cannot silently re-home a note that knows where it lives.
     */
    @Test
    void saveNotePassesANoteThatAlreadyNamesAParentStraightThrough() {
        Note toSave = note();
        toSave.setParentNotenodeId(NODE_ID);
        Note saved = note();
        // RE-POINTED 2026-10-25: the guard that refuses a body naming an identifier the database does not have asks
        // before it writes, so this harness now has to say the row is there. That is the case the browser's editor
        // sends when it saves the note already on screen, and it is ruled to keep working.
        when(notes.existsById(NOTE_ID)).thenReturn(true);
        when(notes.save(toSave)).thenReturn(saved);

        assertSame(saved, service.saveNote(toSave));
        verify(notes).save(toSave);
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
    void saveNoteRefusesABodyThatNamesAnIdentifierTheDatabaseDoesNotHave() {
        Note toSave = note();
        when(notes.existsById(NOTE_ID)).thenReturn(false);

        UnknownIdentifierException refused = assertThrows(UnknownIdentifierException.class, () -> service.saveNote(toSave));

        assertTrue(refused.getMessage().contains(NOTE_ID.toString()), "the refusal names the identifier it refused");
        verify(notes, never()).save(any(Note.class));
        verify(nodes, never()).findActiveRootsByCreateDate();
    }

    /** THE CASE THE BROWSER SENDS TODAY, pinned so the refusal above cannot swallow it: the editor posts the note it
     * already has on screen, identifier included, and the row is there. That write updates the row and keeps working -
     * only an identifier the database does not have is refused. */
    @Test
    void saveNoteWritesTheRowTheBodyNamesWhenTheDatabaseHasIt() {
        Note toSave = note();
        toSave.setParentNotenodeId(NODE_ID);
        Note stored = note();
        when(notes.existsById(NOTE_ID)).thenReturn(true);
        when(notes.save(toSave)).thenReturn(stored);

        assertSame(stored, service.saveNote(toSave));
        verify(notes).save(toSave);
    }

    /** THE OTHER HONEST CASE: a body with no identifier is an insert, and the guard asks nothing of the database for it. */
    @Test
    void saveNoteAcceptsABodyThatNamesNoIdentifierWithoutAskingFirst() {
        Note toSave = note();
        toSave.setId(null);
        toSave.setParentNotenodeId(NODE_ID);
        when(notes.save(toSave)).thenAnswer(invocation -> invocation.getArgument(0));

        assertNull(service.saveNote(toSave).getId());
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
        toSave.setParentNotenodeId(null);
        NoteNode root = node();
        root.setParentId(null);
        when(notes.existsById(NOTE_ID)).thenReturn(true); // RE-POINTED 2026-10-25, same reason as the row above
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of(root));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Note saved = service.saveNote(toSave);

        assertEquals(NODE_ID, saved.getParentNotenodeId(),
                "the note lands on the root node, it is not written with a NULL parent");
        verify(notes).save(toSave);
    }

    /** WHICH ROOT, pinned and not argued: the list comes back oldest-first from the repository, so the pick is the
     * first row - the original top of the tree - and the second root is not the one used. */
    @Test
    void aParentlessNoteIsFiledOnTheOldestActiveRootWhenSeveralRootsExist() {
        Note toSave = note();
        UUID secondRoot = UUID.fromString("33333333-3333-3333-3333-333333333333");
        NoteNode oldest = node();
        oldest.setParentId(null);
        NoteNode newer = node();
        newer.setId(secondRoot);
        newer.setParentId(null);
        when(notes.existsById(NOTE_ID)).thenReturn(true); // RE-POINTED 2026-10-25, same reason as the row above
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of(oldest, newer));
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(NODE_ID, service.saveNote(toSave).getParentNotenodeId());
    }

    /**
     * THE ONE CASE THIS REFUSES rather than files: no active root exists, so a parentless note has nowhere to live.
     * Writing parent NULL to make the call succeed is the defect this rung exists to close, so the answer is a
     * refusal and save is never reached. This state is what commit 1's delete guard exists to prevent.
     */
    @Test
    void aParentlessNoteIsRefusedWhenTheTreeHasNoActiveRoot() {
        Note toSave = note();
        when(notes.existsById(NOTE_ID)).thenReturn(true); // RE-POINTED 2026-10-25: this row is about the tree, so the
        // identifier guard has to be answered before it - the row it refuses is refused for having no root, not for its id
        when(nodes.findActiveRootsByCreateDate()).thenReturn(List.of());

        TreeHasNoRootException refused = assertThrows(TreeHasNoRootException.class, () -> service.saveNote(toSave));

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

    @Test
    void deleteNoteByIdDeletesAndReportsTrue() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));

        assertTrue(service.deleteNoteById(NOTE_ID));
        verify(notes).deleteById(NOTE_ID);
    }

    @Test
    void deleteNoteByIdReportsFalseWhenTheRowIsMissing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertFalse(service.deleteNoteById(NOTE_ID));
        verify(notes, never()).deleteById(NOTE_ID);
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
}
