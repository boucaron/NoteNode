package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.exception.DuplicateNoteTitleException;
import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;
import com.notenode.backend.repository.NoteRepository;

/**
 * THE MOCKED ACCEPTANCE TEST OF docs/P5.1-PLAN.md section 0.2 item 5, stood on THE MEASURED FIXTURE (2026-11-01, P5.1
 * row 5 commit 5): user A cannot read, change or delete user B's note, and A CAN read and change its own.
 *
 * THE TWO ACCOUNTS ARE THE TWO REAL ACCOUNTS OF THIS DEPLOYMENT, not invented names: `notenodedemo` (the account this
 * phase was built against, ASK 4's `preferred_username`) and `notenodeallowed`, the second account the owner made for
 * ASK 1 on 2026-11-01. The fixture rows are the rows the database holds, read as the `notenode` role through the
 * read-only runner and kept in C:/msys64/tmp/p6_r11_out.txt, p6_r13_out.txt and p6_r30_out.txt, and in the live bodies
 * of the 20:1x reading (p6_r19_body__notes_parent_c0b38e2c...json). Their identifiers, titles, counters, active flags,
 * parents and owners are copied below as they were measured, and `p5_23`'s backfill is what gave them owners: it wrote
 * FOUR notes to `notenodeallowed` and fourteen to `notenodedemo`, and the four are the only rows in this database that
 * `notenodeallowed` owns.
 *
 * THE SHAPE OF THE FIXTURE, which is the whole reason row 6 is worth writing: `notenodeallowed` owns ONE active note
 * (`b84e27e5-5270-4020-ac8a-4c7673d631c9` "p5row8scratch", counter 8, the ONLY dateless row of this database -
 * `create_date IS NULL`, the one a live create wrote before `p5_23` landed) and THREE marked ones, and it owns NO
 * FOLDER AT ALL. Its one active note hangs inside `c0b38e2c-...` "NoteNode Documentation", the tree's only active root,
 * which belongs to `notenodedemo`. So the mixed ownership Q1(a) ruled about is not a hypothetical here: it is the shape
 * of the data, and the positive half of this file - A reading and changing its own row inside B's folder - stands on
 * that one row inside that one root.
 *
 * WHAT A MOCK CAN AND CANNOT SAY, said before any of it is read. The READ filters are simulated: the mock answers what
 * the statement answers BECAUSE the statement carries `AND n.ownerId = :caller` in both halves (commit 3), and the text
 * of that statement is pinned in `repository/OwnerPredicateRuleTest` - this file pins what such a read ANSWERS to two
 * callers, which is a claim about the mock's own arithmetic. The INHERITED `findById` carries no predicate and cannot:
 * `thenAnswer` hands back the row whoever asks, which is exactly the hole `service/OwnershipGuard` was built for, and
 * every refusal below is that guard refusing a row it was handed. No SQL runs in this file (no `@SpringBootTest`, no
 * `@DataJpaTest` anywhere in this suite), so what remains unproved is the live half: the same two accounts asked through
 * the running backend, which needs the restart docs/P5.1-PLAN.md section 0.2 item 1 keeps for the owner's word alone,
 * and the live two-account variant ASK 8 keeps as the owner's ruling because it needs credentials kept outside the
 * repository.
 */
class NoteOwnershipAcceptanceTest {

    // THE TWO ACCOUNTS, both real.
    private static final String ALLOWED = "notenodeallowed";
    private static final String DEMO = "notenodedemo";

    // THE ROOT of the tree, measured: `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` "NoteNode Documentation", parent NULL,
    // active, owner notenodedemo, and the only active root (countActiveRoots = 1).
    private static final UUID ROOT = UUID.fromString("c0b38e2c-b7fb-49f9-a55d-68e876a00d2a");

    // "test" (467e81f7-d61f-4c01-9255-7d5342fa7de9) and "deletedchild" (547107a4-fa28-4491-b684-06fcb7700158, marked):
    // two of the seven folders, both notenodedemo's, holding the three marked rows `notenodeallowed` owns.
    private static final UUID FOLDER_TEST = UUID.fromString("467e81f7-d61f-4c01-9255-7d5342fa7de9");
    private static final UUID FOLDER_MARKED = UUID.fromString("547107a4-fa28-4491-b684-06fcb7700158");

    // ALLOWED'S ONE ACTIVE NOTE: "p5row8scratch", counter 8, active, create_date NULL (the only dateless row), filed
    // in the ROOT - a row of ALLOWED inside a folder of DEMO's.
    private static final UUID ALLOWED_ACTIVE = UUID.fromString("b84e27e5-5270-4020-ac8a-4c7673d631c9");

    // ALLOWED'S THREE MARKED NOTES, measured in p6_r11_out.txt as the other three of the four scratch rows p5_23 gave
    // to notenodeallowed.
    private static final UUID ALLOWED_MARKED_ONE = UUID.fromString("55f4cdef-f693-402a-ba8c-4998f821b218");
    private static final UUID ALLOWED_MARKED_TWO = UUID.fromString("fbed9d6a-e6e1-437a-a1d1-e16c57a70113");
    private static final UUID ALLOWED_MARKED_THREE = UUID.fromString("aaa7d0bf-f9e8-41e6-b30f-224d61e97e43");

    // DEMO'S THREE ACTIVE NOTES INSIDE THE SAME ROOT - the four rows `GET /notes/parent/{ROOT}` answered live at 20:1x
    // (1495 bytes, four rows), read back out of C:/msys64/tmp/p6_r19_body__notes_parent_c0b38e2c_b7fb_49f9_a55d_68e876a00d2a_.json.
    private static final UUID DEMO_ONE = UUID.fromString("d4126ea3-bdb6-4c6f-b54b-1da18b492c42"); // "rootNote", counter 0
    private static final UUID DEMO_TWO = UUID.fromString("dba2c8c7-367e-4f2e-89e0-5cadc7988825"); // "Quick Tutorial", 4
    private static final UUID DEMO_THREE = UUID.fromString("05def414-8418-409a-b5c7-67e8a7d970ef"); // "RootNote", 0

    private static final Pageable PAGE = PageRequest.of(0, 50);

    private final NoteRepository notes = mock(NoteRepository.class);
    private final NoteNodeRepository nodes = mock(NoteNodeRepository.class);
    private final NoteAttachmentLinkService links = mock(NoteAttachmentLinkService.class);

    /** The fixture, one copy per test (G48(b): a shared fixture leaks one test's mutation into the next). */
    private Map<UUID, Note> table;

    private final NoteService service = new NoteService(notes, nodes, links);

    /** THE FOLDER SIDE OF THE SAME FIXTURE, stood on the same `nodes` mock: the seven folders are `notenodedemo`'s, and
     *  the fifth write of row 5 - the folder create - is what ruling 1 of docs/P5.1-PLAN.md section 10 just changed. */
    private final NoteNodeService folders = new NoteNodeService(nodes);

    private static Note row(UUID id, String title, String owner, UUID parent, boolean active, long revision) {
        Note note = new Note();
        note.setId(id);
        note.setTitle(title);
        note.setContent("the text this row carries");
        note.setParentNotenodeId(parent);
        note.setActive(active);
        note.setRevision(revision);
        note.setOwnerId(owner);
        return note;
    }

    @BeforeEach
    void theMeasuredFixture() {
        table = new LinkedHashMap<>();
        table.put(ALLOWED_ACTIVE, row(ALLOWED_ACTIVE, "p5row8scratch", ALLOWED, ROOT, true, 8L));
        table.put(ALLOWED_MARKED_ONE, row(ALLOWED_MARKED_ONE, "p5r310 live 20261101", ALLOWED, FOLDER_TEST, false, 2L));
        table.put(ALLOWED_MARKED_TWO, row(ALLOWED_MARKED_TWO, "p5r289 active true 20261101", ALLOWED, FOLDER_TEST,
                false, 2L));
        table.put(ALLOWED_MARKED_THREE, row(ALLOWED_MARKED_THREE, "to be delete", ALLOWED, FOLDER_MARKED, false, 0L));
        table.put(DEMO_ONE, row(DEMO_ONE, "rootNote", DEMO, ROOT, true, 0L));
        table.put(DEMO_TWO, row(DEMO_TWO, "Quick Tutorial", DEMO, ROOT, true, 4L));
        table.put(DEMO_THREE, row(DEMO_THREE, "RootNote", DEMO, ROOT, true, 0L));

        // THE DECLARED READS, simulated as the statements answer them: `AND n.ownerId = :caller` in the page half AND
        // the count half (commit 3), which is what makes an owner's panel answer its own rows to one caller and the
        // same panel answer other rows to another.
        when(notes.findAllByParentNoteNodeId(any(UUID.class), any(Pageable.class), any()))
                .thenAnswer(invocation -> panel(invocation.getArgument(0), invocation.getArgument(2),
                        invocation.getArgument(1)));
        when(notes.findTrashNotes(any(Pageable.class), any())).thenAnswer(invocation -> {
            Pageable pageable = invocation.getArgument(0);
            String caller = invocation.getArgument(1);
            List<Note> mine = new ArrayList<>();
            for (Note stored : table.values()) {
                if (!Boolean.TRUE.equals(stored.getActive()) && caller.equals(stored.getOwnerId())) {
                    mine.add(stored);
                }
            }
            return new PageImpl<>(mine, pageable, mine.size());
        });
        // THE TITLE READS, simulated the same way the panel reads are: both carry `AND n.ownerId = :caller` (commit 3),
        // which is ruling 2 of docs/P5.1-PLAN.md section 10 - "titles are unique per folder AND per owner". A mock that
        // always answered "no clash" would hide the half this file exists to pin, so the mock answers what the
        // statements answer: the rows of THE CALLER holding that title in that folder, the rename half excluding the row
        // the write is already holding.
        when(notes.findNotesHoldingTitle(any(UUID.class), anyString(), any()))
                .thenAnswer(invocation -> holdingTitle(invocation.getArgument(0), invocation.getArgument(1),
                        invocation.getArgument(2), null));
        when(notes.findNotesHoldingTitleOtherThan(any(UUID.class), anyString(), any(UUID.class), any()))
                .thenAnswer(invocation -> holdingTitle(invocation.getArgument(0), invocation.getArgument(1),
                        invocation.getArgument(3), invocation.getArgument(2)));

        // THE INHERITED READ, unfiltered by DESIGN - `findById` is a JpaRepository method no WHERE clause can sit in,
        // which is the whole reason `service/OwnershipGuard` exists. Ask for any identifier and the mock hands the row
        // back, whoever you are: what refuses a stranger is the guard, not the read.
        when(notes.findById(any(UUID.class)))
                .thenAnswer(invocation -> Optional.ofNullable(table.get((UUID) invocation.getArgument(0))));

        // THE FOLDERS OF THIS FIXTURE, all seven of which belong to notenodedemo (measured, section 0.3): the tree's
        // reads carry no owner predicate at all (commit 4), so BOTH accounts see them and neither may write them.
        when(nodes.findById(ROOT)).thenReturn(Optional.of(folder(ROOT, null, "NoteNode Documentation", true)));
        when(nodes.findById(FOLDER_TEST)).thenReturn(Optional.of(folder(FOLDER_TEST, ROOT, "test", true)));
        when(nodes.findById(FOLDER_MARKED)).thenReturn(Optional.of(folder(FOLDER_MARKED, ROOT, "deletedchild", false)));
    }

    private static NoteNode folder(UUID id, UUID parentId, String name, boolean active) {
        NoteNode folder = new NoteNode();
        folder.setId(id);
        folder.setParentId(parentId);
        folder.setName(name);
        folder.setActive(active);
        folder.setOwnerId(DEMO); // measured: all 7 folders of this database are notenodedemo's
        return folder;
    }

    /** The two title reads, answered as the two statements answer them: one folder, exact case, marked rows included,
     *  and ONE OWNER's rows - `exclude`, when the rename half is asked, is the row the write already holds. */
    private List<Note> holdingTitle(UUID parent, String title, String caller, UUID exclude) {
        List<Note> clash = new ArrayList<>();
        if (parent == null || title == null) {
            return clash;
        }
        for (Note stored : table.values()) {
            if (parent.equals(stored.getParentNotenodeId()) && title.equals(stored.getTitle())
                    && caller.equals(stored.getOwnerId())
                    && (exclude == null || !exclude.equals(stored.getId()))) {
                clash.add(stored);
            }
        }
        return clash;
    }

    private Page<Note> panel(UUID parent, String caller, Pageable pageable) {
        List<Note> mine = new ArrayList<>();
        for (Note stored : table.values()) {
            if (parent.equals(stored.getParentNotenodeId()) && Boolean.TRUE.equals(stored.getActive())
                    && caller.equals(stored.getOwnerId())) {
                mine.add(stored);
            }
        }
        return new PageImpl<>(mine, pageable, mine.size());
    }

    /** The guarded statement of a rename, answered as the real one answers it: one row, and the row carries the new
     *  title and the counter one higher. The mock simulates the SET list; the WHERE it simulates is `id = :noteId AND
     *  revision = :expected AND owner_id = :caller`, which is what the shipped statement says. */
    private void theRenameStatementWritesOneRow(UUID id, String newTitle) {
        when(notes.renameNoteTitle(eq(id), eq(newTitle), any(), any(), anyLong(), anyLong(), any()))
                .thenAnswer(invocation -> {
                    Note stored = table.get(id);
                    stored.setTitle(newTitle);
                    stored.setRevision(stored.getRevision() + 1);
                    return 1;
                });
    }

    // ---------------------------------------------------------------------------------------------
    // 1. THE READ HALF: each account sees its own rows and none of the other's.
    // ---------------------------------------------------------------------------------------------

    /**
     * THE SAME ADDRESS, TWO ANSWERS, on the fixture measured at 20:1x: `GET /notes/parent/{ROOT}` answered FOUR rows
     * (4 notes, all of them visible to whoever held the token), and the plan's own reading says it goes 4 -> 3 for
     * `notenodedemo` and 4 -> 1 for `notenodeallowed`. That is what the mock answers here, row for row.
     */
    @Test
    void theRootPanelAnswersItsOwnRowsToEachAccountAndNotTheOthers() {
        Page<Note> allowedPanel = service.getAllNotesFromParent(ROOT, PAGE, ALLOWED);
        Page<Note> demoPanel = service.getAllNotesFromParent(ROOT, PAGE, DEMO);

        assertEquals(1, allowedPanel.getNumberOfElements(),
                "notenodeallowed owns exactly one active note in this database, and it lives inside a folder of its own"
                        + " root's - the one row this account can call its own inside the tree");
        assertEquals(3, demoPanel.getNumberOfElements(), "notenodedemo owns the other three active rows of the ROOT");

        assertEquals(List.of(ALLOWED_ACTIVE), ids(allowedPanel), "and nothing of the other account travels with them");
        assertEquals(List.of(DEMO_ONE, DEMO_TWO, DEMO_THREE), ids(demoPanel));

        verify(notes).findAllByParentNoteNodeId(eq(ROOT), any(Pageable.class), eq(ALLOWED));
        verify(notes).findAllByParentNoteNodeId(eq(ROOT), any(Pageable.class), eq(DEMO));
    }

    /** THE TRASH HALF, measured as 3 marked notes for `notenodeallowed` and 0 for `notenodedemo` (the fourth marked row
     *  of that reading is a FOLDER, and folder reads carry no owner predicate). */
    @Test
    void theTrashAnswersTheMarkedRowsOfTheAccountThatOwnsThemAndNothingOfTheOther() {
        Page<Note> allowedTrash = service.getTrashNotes(PAGE, ALLOWED);
        Page<Note> demoTrash = service.getTrashNotes(PAGE, DEMO);

        assertEquals(3, allowedTrash.getNumberOfElements());
        assertEquals(List.of(ALLOWED_MARKED_ONE, ALLOWED_MARKED_TWO, ALLOWED_MARKED_THREE), ids(allowedTrash));
        assertTrue(demoTrash.getContent().isEmpty(),
                "notenodeallowed's three marked rows are not a trash panel somebody else can open and un-mark");
        verify(notes).findTrashNotes(any(Pageable.class), eq(ALLOWED));
        verify(notes).findTrashNotes(any(Pageable.class), eq(DEMO));
    }

    /** THE SEARCH READ hands the caller to the statement (commit 3, native, so `n.owner_id` in both halves), and today
     *  the pair's own `documentation` query answers 0 rows for BOTH accounts - measured, section 0.3. */
    @Test
    void theSearchReadCarriesTheCallerToTheStatementAndAnswersNobodyForEitherAccountToday() {
        when(notes.searchNote(anyString(), any(Pageable.class), any()))
                .thenAnswer(invocation -> new PageImpl<>(List.of(), invocation.getArgument(1), 0));

        assertTrue(service.searchNotes("documentation", PAGE, ALLOWED).getContent().isEmpty());
        assertTrue(service.searchNotes("documentation", PAGE, DEMO).getContent().isEmpty());

        verify(notes).searchNote(eq("documentation"), any(Pageable.class), eq(ALLOWED));
        verify(notes).searchNote(eq("documentation"), any(Pageable.class), eq(DEMO));
    }

    // ---------------------------------------------------------------------------------------------
    // 2. THE WRITE HALF: every action on a row of the other account is refused, and nothing is written.
    // ---------------------------------------------------------------------------------------------

    /**
     * A cannot change B's note, on the row where it hurts most: ALLOWED names the counter DEMO's row REALLY carries
     * (`dba2c8c7-... "Quick Tutorial"`, counter 4), so no staleness refusal is available and the only answer left is the
     * ownership one. Pinned with the action's own sentence and with the statement never running.
     */
    @Test
    void anotherAccountNoteCannotBeRenamedEvenWhenItsCounterIsNamedExactly() {
        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.renameNoteTitle(DEMO_TWO, "A Title Allowed Chose", 4L, ALLOWED));

        assertEquals("This note belongs to another account: the rename was refused.", refusal.getMessage());
        assertEquals("Quick Tutorial", table.get(DEMO_TWO).getTitle(), "the row in the table never moved");
        verify(notes, never()).renameNoteTitle(any(UUID.class), anyString(), any(), any(), anyLong(), anyLong(), any());
    }

    /** A cannot delete B's note. The mark raises the counter, so it is a write on the row and the guard is asked first. */
    @Test
    void anotherAccountNoteCannotBeDeletedAndNoRowIsMarkedInactive() {
        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.deleteNoteById(DEMO_ONE, 0L, ALLOWED));

        assertEquals("This note belongs to another account: the delete was refused.", refusal.getMessage());
        assertTrue(Boolean.TRUE.equals(table.get(DEMO_ONE).getActive()), "the row is still live");
        assertEquals(0L, table.get(DEMO_ONE).getRevision().longValue(), "and its counter is still 0");
        verify(notes, never()).markNoteInactive(any(UUID.class), any(), any(), anyLong(), anyLong(), any());
    }

    /** A cannot save over B's note - the whole-row edit the browser's Save button makes. */
    @Test
    void anotherAccountNoteCannotBeSavedOver() {
        Note incoming = row(DEMO_THREE, "Overwritten", ALLOWED, ROOT, true, 0L);

        assertThrows(ForeignRowException.class, () -> service.updateNote(DEMO_THREE, incoming, ALLOWED));

        assertEquals("RootNote", table.get(DEMO_THREE).getTitle());
        verify(notes, never()).editNoteRow(any(UUID.class), any(), any(), any(), any(), any(), any(), anyLong(),
                anyLong(), any());
    }

    /**
     * A cannot MOVE B's note, and the FOLDER it would move it into is never even named: the refusal is asked on the row,
     * and the folder read that follows it (a read, allowed by Q1(a)) is never reached.
     */
    @Test
    void anotherAccountNoteCannotBeMovedAndItsDestinationIsNeverRead() {
        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.moveNote(DEMO_ONE, FOLDER_TEST, 0L, ALLOWED));

        assertEquals("This note belongs to another account: the move was refused.", refusal.getMessage());
        assertEquals(ROOT, table.get(DEMO_ONE).getParentNotenodeId(), "the row hangs where it always hung");
        verify(nodes, never()).findById(FOLDER_TEST);
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(UUID.class), any(), any(), anyLong(), anyLong(),
                any());
    }

    /**
     * THE RULE IS NOT ONE-DIRECTIONAL. `notenodedemo` owns 14 of the 18 notes and all 7 folders of this database; the
     * other account owns four rows and no folder at all. That asymmetry changes nothing about the write rule: the
     * account that owns everything cannot save over, rename, mark or move the one active note of the account that owns
     * nothing - counters named exactly (8 is the number `b84e27e5-...` carries), so the refusal can only be the ownership
     * one. The version-restore half of the same claim is pinned in `NoteVersionRestoreServiceTest`, where this file's
     * service is not the one that writes a saved version back.
     */
    @Test
    void theAccountThatOwnsEverythingCannotWriteTheNoteOfTheAccountThatOwnsNothing() {
        assertThrows(ForeignRowException.class, () -> service.deleteNoteById(ALLOWED_ACTIVE, 8L, DEMO));
        assertThrows(ForeignRowException.class, () -> service.renameNoteTitle(ALLOWED_ACTIVE, "Taken", 8L, DEMO));
        assertThrows(ForeignRowException.class, () -> service.moveNote(ALLOWED_ACTIVE, FOLDER_TEST, 8L, DEMO));
        Note over = row(ALLOWED_ACTIVE, "Taken By Force", DEMO, ROOT, true, 8L);
        assertThrows(ForeignRowException.class, () -> service.updateNote(ALLOWED_ACTIVE, over, DEMO));

        assertEquals("p5row8scratch", table.get(ALLOWED_ACTIVE).getTitle());
        assertTrue(Boolean.TRUE.equals(table.get(ALLOWED_ACTIVE).getActive()));
        assertEquals(ROOT, table.get(ALLOWED_ACTIVE).getParentNotenodeId());
        verify(notes, never()).markNoteInactive(any(UUID.class), any(), any(), anyLong(), anyLong(), any());
        verify(notes, never()).renameNoteTitle(any(UUID.class), anyString(), any(), any(), anyLong(), anyLong(), any());
        verify(notes, never()).moveNoteToParent(any(UUID.class), any(UUID.class), any(), any(), anyLong(), anyLong(),
                any());
    }

    // ---------------------------------------------------------------------------------------------
    // 3. THE POSITIVE HALF: A reads and writes its own row, inside a folder it does not own.
    // ---------------------------------------------------------------------------------------------

    /**
     * THE ROW THE WHOLE PHASE STANDS ON, read and written by the account that owns it: ALLOWED renames "p5row8scratch"
     * inside DEMO's root, at the counter the row really carries (8 -> 9). The guarded statement carries ALLOWED twice -
     * as the name it stamps and as the name its `AND n.ownerId = :caller` is judged against - and the folder the row
     * lives in is never guarded, because Q1(a) rules a folder VISIBLE to every role holder.
     */
    @Test
    void theDatelessRowInsideAnotherAccountRootIsReadableAndWritableByTheAccountThatOwnsIt() {
        theRenameStatementWritesOneRow(ALLOWED_ACTIVE, "p5row8scratch Renamed");

        Note renamed = service.renameNoteTitle(ALLOWED_ACTIVE, "p5row8scratch Renamed", 8L, ALLOWED);

        assertNotNull(renamed);
        assertEquals("p5row8scratch Renamed", renamed.getTitle());
        assertEquals(9L, renamed.getRevision().longValue());
        assertEquals(ROOT, renamed.getParentNotenodeId(), "the row stayed inside a folder of somebody else's tree");
        assertEquals(ALLOWED, renamed.getOwnerId(), "and it is still its owner's row: no write of this application"
                + " moves an owner");

        ArgumentCaptor<String> caller = ArgumentCaptor.forClass(String.class);
        verify(notes).renameNoteTitle(eq(ALLOWED_ACTIVE), eq("p5row8scratch Renamed"), caller.capture(), any(),
                eq(8L), eq(9L), caller.capture());
        assertEquals(caller.getAllValues().get(0), caller.getAllValues().get(1),
                "the name stamped and the name the WHERE is judged against are the same reading of the same caller");
        assertEquals(ALLOWED, caller.getAllValues().get(0));
    }

    /** ALLOWED un-marks its OWN marked row, filed in DEMO's "test" folder: the parent this restore needs is a folder
     *  READ, and folder reads carry no owner predicate. */
    @Test
    void itsOwnMarkedRowInsideAnotherAccountFolderIsRestorableByItsOwner() {
        when(notes.restoreNoteRow(eq(ALLOWED_MARKED_ONE), any(), any(), any(), anyLong(), anyLong(), any()))
                .thenAnswer(invocation -> {
                    Note stored = table.get(ALLOWED_MARKED_ONE);
                    stored.setActive(Boolean.TRUE);
                    stored.setRevision(stored.getRevision() + 1);
                    return 1;
                });

        RestoreOutcome<Note> outcome = service.restoreNoteById(ALLOWED_MARKED_ONE, 2L, ALLOWED);

        assertTrue(outcome.written());
        assertTrue(Boolean.TRUE.equals(outcome.row().getActive()));
        assertEquals(3L, outcome.row().getRevision().longValue());
        assertEquals(FOLDER_TEST, outcome.row().getParentNotenodeId());
        verify(nodes).findById(FOLDER_TEST);
        verify(notes).restoreNoteRow(eq(ALLOWED_MARKED_ONE), eq(FOLDER_TEST), eq(ALLOWED), any(), eq(2L), eq(3L),
                eq(ALLOWED));
    }

    /** ALLOWED moves its OWN row from DEMO's root into another of DEMO's folders. The destination is not its own and is
     *  not refused: a folder is navigable to every role holder, and only the row being written is guarded. */
    @Test
    void itsOwnRowCanMoveIntoAFolderItDoesNotOwnBecauseAFolderIsNavigableNotOwned() {
        when(notes.moveNoteToParent(eq(ALLOWED_ACTIVE), eq(FOLDER_TEST), any(), any(), anyLong(), anyLong(), any()))
                .thenAnswer(invocation -> {
                    Note stored = table.get(ALLOWED_ACTIVE);
                    stored.setParentNotenodeId(FOLDER_TEST);
                    stored.setRevision(stored.getRevision() + 1);
                    return 1;
                });

        MoveOutcome<Note> outcome = service.moveNote(ALLOWED_ACTIVE, FOLDER_TEST, 8L, ALLOWED);

        assertTrue(outcome.written());
        assertEquals(FOLDER_TEST, table.get(ALLOWED_ACTIVE).getParentNotenodeId());
        assertEquals(ALLOWED, table.get(ALLOWED_ACTIVE).getOwnerId());
        verify(notes).moveNoteToParent(eq(ALLOWED_ACTIVE), eq(FOLDER_TEST), eq(ALLOWED), any(), eq(8L), eq(9L),
                eq(ALLOWED));
        // ...and the row DEMO owns is still where DEMO left it, in the same folder DEMO owns.
        assertEquals(ROOT, table.get(DEMO_ONE).getParentNotenodeId());
    }

    /** THE LAST POSITIVE HALF, measured at 20:1x and worth keeping in words: before the filters the ROOT panel answered
     *  four rows to whoever held a token. After them it answers one to `notenodeallowed` - and that one row IS the
     *  account's whole reach into the tree, which is the fact Q6's "a per-owner root would be a rule about a case this
     *  data does not contain" was said about. */
    @Test
    void theReachOfTheAccountThatOwnsNoFolderIsExactlyItsOwnRowsAndItStillSeesTheTreeItNeeds() {
        Page<Note> rootPanel = service.getAllNotesFromParent(ROOT, PAGE, ALLOWED);
        Page<Note> trash = service.getTrashNotes(PAGE, ALLOWED);

        assertEquals(1, rootPanel.getTotalElements());
        assertEquals(3, trash.getTotalElements());

        // The folders it has to see to reach its own rows: the root it hangs under and the folder its marked rows hang
        // under, both notenodedemo's, both readable, neither writable by it (the write half is pinned above).
        assertNotNull(nodes.findById(ROOT).orElse(null));
        assertNotNull(nodes.findById(FOLDER_TEST).orElse(null));
        assertFalse(nodes.findById(FOLDER_TEST).orElse(null).getOwnerId().equals(ALLOWED),
                "readable is not writable, and this file keeps the two words apart");
    }

    /** RULING 1, ON THE MEASURED FIXTURE (your word "Refuse"): `notenodeallowed` cannot POST a folder body naming
     *  `notenodedemo`'s `test` (467e81f7-...) and land on it. Before this ruling the write went through and the stored
     *  owner was carried forward - which is the same hole `findById` opens everywhere else in this file, and it is
     *  closed the same way: by the guard standing in front of the write. */
    @Test
    void theAccountThatOwnsNoFolderCannotWriteOverAFolderItDoesNotOwnByNamingItsIdentifier() {
        NoteNode body = new NoteNode(); // exactly what `NoteNodeController.toNoteNodeEntity` hands the service
        body.setId(FOLDER_TEST);
        body.setName("test");
        body.setParentId(ROOT);
        body.setActive(Boolean.TRUE);

        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> folders.insertNoteNode(body, ALLOWED));

        assertEquals("This folder belongs to another account: the create was refused.", refusal.getMessage(),
                "the same sentence the other writes answer, with this caller's own action in it");
        verify(nodes, never()).save(any(NoteNode.class));
        assertNull(body.getOwnerId(), "nothing was stamped, on anything");
        assertEquals(DEMO, nodes.findById(FOLDER_TEST).orElseThrow().getOwnerId(),
                "and the folder in the database is still the demo account's, unchanged");
    }

    /** THE SAME ADDRESS, THE POSITIVE HALF: naming a folder you DO own is still the update shape it always was. This is
     *  the half ruling 1 leaves standing, and it is pinned against the refusal above rather than described. */
    @Test
    void theAccountThatOwnsTheFolderCanStillWriteOverItsOwnIdentifierThroughTheSameAddress() {
        when(nodes.save(any(NoteNode.class))).thenAnswer(invocation -> invocation.getArgument(0));
        NoteNode body = new NoteNode();
        body.setId(FOLDER_TEST);
        body.setName("test renamed");
        body.setParentId(ROOT);
        body.setActive(Boolean.TRUE);

        NoteNode written = folders.insertNoteNode(body, DEMO);

        assertEquals(FOLDER_TEST, written.getId());
        assertEquals(DEMO, written.getOwnerId(), "the stored owner travelled, as the ruling requires");
        assertEquals(DEMO, written.getLastChangedBy(), "and the who-stamp names the caller, as every write of both tables does");
        verify(nodes).save(body);
    }

    /** RULING 2, PINNED AS AN ANSWER (your words "Titles are unique per folder and per owner"): `notenodedemo` holds
     *  "rootNote" in the ROOT (d4126ea3-bdb6-4c6f-b54b-1da18b492c42, measured), and `notenodeallowed` may file its own
     *  note under that same ROOT with that same title, because the clash read carries ALLOWED and DEMO's row is not
     *  ALLOWED's to clash with. This is the half a filtered read CREATES - one folder holding two notes of one exact
     *  title - and it is the half your word settles. The alternative was a 409 about a row the refused caller cannot
     *  see, rename, move or delete: a refusal with no action in it. Measured (`C:/msys64/tmp/p6_r47_out.txt` block H):
     *  this database holds no such pair today, so nothing about today's answers moves. */
    @Test
    void aTitleOfAnotherAccountInTheSameFolderIsNotAClashForTheAccountWriting() {
        Note body = new Note(); // the shape `NoteController` hands the service: a title, a folder, no owner
        body.setTitle("rootNote");
        body.setContent("the title notenodedemo speaks for in this folder, chosen by notenodeallowed");
        body.setParentNotenodeId(ROOT);
        when(notes.save(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Note created = service.createNote(body, ALLOWED);

        assertEquals("rootNote", created.getTitle(),
                "two accounts, one folder, one exact title - legal, because the rule judges one owner's rows");
        assertEquals(ALLOWED, created.getOwnerId(), "and the row it made is its own");
        verify(notes).findNotesHoldingTitle(eq(ROOT), eq("rootNote"), eq(ALLOWED));
        verify(notes).save(body);
    }

    /** THE OTHER HALF OF THE SAME TITLE, same folder, same write: for `notenodedemo` that title IS taken, by its own
     *  row. "Per owner" is not "uniqueness switched off" - a caller still clashes with the rows it owns. `RootNote`
     *  (05def414-...) sits in the same ROOT, the same words in a different capitalisation, and is NOT the clash; the
     *  case-sensitive half is pinned in `repository/TitleUniquenessRuleTest`. */
    @Test
    void aTitleTheWritingAccountAlreadySpeaksForInThatFolderIsStillRefusedForThatAccount() {
        Note body = new Note();
        body.setTitle("rootNote");
        body.setContent("the same words, the same folder, the account that already holds them");
        body.setParentNotenodeId(ROOT);

        DuplicateNoteTitleException refusal = assertThrows(DuplicateNoteTitleException.class,
                () -> service.createNote(body, DEMO));

        assertTrue(refusal.getMessage().contains("rootNote"),
                "the sentence names the title the caller typed: " + refusal.getMessage());
        assertTrue(refusal.getMessage().contains(ROOT.toString()),
                "and the folder it was judged inside: " + refusal.getMessage());
        verify(notes, never()).save(any(Note.class));
        verify(notes, never()).searchNote(anyString(), any(Pageable.class), any());
    }

    private static List<UUID> ids(Page<Note> panel) {
        List<UUID> out = new ArrayList<>();
        for (Note note : panel.getContent()) {
            out.add(note.getId());
        }
        return out;
    }
}
