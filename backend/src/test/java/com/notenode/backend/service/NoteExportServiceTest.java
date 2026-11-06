package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;

/*
 * P8 ROW `R8.2` HALF 2 (2026-11-06): the export of one folder's subtree as a streamed ZIP, asked its questions with
 * MOCKED copies of the two reads it reuses. Like every other service test of this repository, nothing here runs a
 * statement, opens a connection or touches storage: what this file pins is the WALK, the NAMING, the ORDER, the
 * VERBATIM body, the PAGE LOOP and what a failure does - the parts this row wrote. What the two reused reads do with
 * the caller's name inside their own `owner_id` predicate is pinned where those statements are written
 * (`repository/OwnerPredicateRuleTest`), not here, and this file re-pins only that the name is handed over unchanged.
 *
 * WHAT "streamed" means for a test. The bytes are written into an `OutputStream` this file supplies, and read back with
 * an ordinary `java.util.zip.ZipInputStream` - the same library the export writes with and the same shape an ordinary
 * unzipper reads. No temp file exists in either half, so there is nothing on disk to check.
 */
class NoteExportServiceTest {

    private static final String CALLER = "notenodeallowed";

    private static final UUID ROOT_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID CHILD_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID GRANDCHILD_ID = UUID.fromString("33333333-3333-3333-3333-333333333333");
    private static final UUID OTHER_ID = UUID.fromString("44444444-4444-4444-4444-444444444444");

    private final NoteNodeService noteNodeService = mock(NoteNodeService.class);
    private final NoteService noteService = mock(NoteService.class);
    private final NoteExportService service = new NoteExportService(noteNodeService, noteService);

    // ---- the builders every test below reads ----

    private static NoteNode folder(UUID id, String name, UUID parentId) {
        NoteNode node = new NoteNode();
        node.setId(id);
        node.setName(name);
        node.setParentId(parentId);
        node.setActive(true);
        return node;
    }

    private static Note note(String title, String content, UUID parentFolderId) {
        Note row = new Note();
        row.setId(UUID.randomUUID());
        row.setTitle(title);
        row.setContent(content);
        row.setParentNotenodeId(parentFolderId);
        row.setActive(true);
        return row;
    }

    /** One folder tree, answered the way a paged read answers it: the slice the page asked for, and the total. */
    private void treeOf(List<NoteNode> folders) {
        when(noteNodeService.getAllActiveNodesSortedByCreateDate(any(Pageable.class), nullable(String.class)))
                .thenAnswer(call -> sliceOf(folders, call.getArgument(0)));
    }

    /** The notes of one folder, answered the same way. */
    private void notesOf(UUID folderId, List<Note> rows) {
        when(noteService.getAllNotesFromParent(eq(folderId), any(Pageable.class), nullable(String.class)))
                .thenAnswer(call -> sliceOfNotes(rows, call.getArgument(1)));
    }

    private static Page<NoteNode> sliceOf(List<NoteNode> all, Pageable pageable) {
        int from = (int) Math.min(pageable.getOffset(), all.size());
        int to = Math.min(from + pageable.getPageSize(), all.size());
        return new PageImpl<>(all.subList(from, to), pageable, all.size());
    }

    private static Page<Note> sliceOfNotes(List<Note> all, Pageable pageable) {
        int from = (int) Math.min(pageable.getOffset(), all.size());
        int to = Math.min(from + pageable.getPageSize(), all.size());
        return new PageImpl<>(all.subList(from, to), pageable, all.size());
    }

    /** The entries an export wrote, in the order they were written, each with the bytes it carries. */
    private static Map<String, String> readBack(byte[] zipBytes) throws IOException {
        Map<String, String> entries = new LinkedHashMap<>();

        try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(zipBytes), StandardCharsets.UTF_8)) {
            ZipEntry entry;
            while ((entry = in.getNextEntry()) != null) {
                StringBuilder body = new StringBuilder();
                byte[] buffer = new byte[4096];
                int read;
                while ((read = in.read(buffer)) > 0) {
                    body.append(new String(buffer, 0, read, StandardCharsets.UTF_8));
                }
                entries.put(entry.getName(), body.toString());
            }
        }

        return entries;
    }

    private byte[] exportOf(UUID folderId) throws IOException {
        NoteExportService.ExportPlan plan = service.planFolderSubtree(folderId, CALLER);
        assertNotNull(plan, "the plan is what every test below writes from");

        ByteArrayOutputStream target = new ByteArrayOutputStream();
        service.writeZip(plan, CALLER, target);
        return target.toByteArray();
    }

    // ---- the pre-flight: what is settled BEFORE a byte is written ----

    @Test
    void thePlanAnswersNullForAFolderThisCallerCannotReachAndAsksForNoNote() {
        treeOf(List.of(folder(OTHER_ID, "Somebody elses folder", null)));

        NoteExportService.ExportPlan plan = service.planFolderSubtree(ROOT_ID, CALLER);

        assertNull(plan);
        verify(noteService, never()).getAllNotesFromParent(any(), any(Pageable.class), nullable(String.class));
    }

    @Test
    void thePlanCarriesTheAskedFolderFirstAndItsDescendantsAfterIt() {
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "child", ROOT_ID),
                folder(GRANDCHILD_ID, "grandchild", CHILD_ID),
                folder(OTHER_ID, "elsewhere", null)));

        NoteExportService.ExportPlan plan = service.planFolderSubtree(ROOT_ID, CALLER);

        assertNotNull(plan);
        assertEquals(ROOT_ID, plan.root().node().getId());
        assertEquals(List.of(ROOT_ID, CHILD_ID, GRANDCHILD_ID),
                plan.foldersInOrder().stream().map(f -> f.node().getId()).toList());
        assertEquals(List.of("ROOT", "ROOT/child", "ROOT/child/grandchild"),
                plan.foldersInOrder().stream().map(NoteExportService.ExportFolder::entryPath).toList());
    }

    @Test
    void aFolderUnderTheAskedFolderIsNotPlannedThroughItsOwnParentChainWhenTheAskedFolderIsTheMiddleOne() {
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "child", ROOT_ID),
                folder(GRANDCHILD_ID, "grandchild", CHILD_ID)));

        NoteExportService.ExportPlan plan = service.planFolderSubtree(CHILD_ID, CALLER);

        assertNotNull(plan);
        assertEquals(List.of("child", "child/grandchild"),
                plan.foldersInOrder().stream().map(NoteExportService.ExportFolder::entryPath).toList());
    }

    @Test
    void everyPageOfTheCallersTreeIsReadBeforeTheExportIsPlanned() {
        List<NoteNode> folders = new ArrayList<>();
        folders.add(folder(ROOT_ID, "ROOT", null));
        for (int i = 0; i < 119; i++) {
            folders.add(folder(UUID.randomUUID(), "folder " + i, ROOT_ID));
        }
        folders.set(folders.size() - 1, folder(CHILD_ID, "the last page folder", ROOT_ID));
        treeOf(folders); // 120 folders, so three pages of the shipped size

        NoteExportService.ExportPlan plan = service.planFolderSubtree(ROOT_ID, CALLER);

        assertNotNull(plan);
        assertEquals(folders.size(), plan.foldersInOrder().size());
        assertTrue(plan.foldersInOrder().stream()
                .anyMatch(f -> CHILD_ID.equals(f.node().getId())), "the last page is part of the tree");

        ArgumentCaptor<Pageable> pages = ArgumentCaptor.forClass(Pageable.class);
        verify(noteNodeService, times(3)).getAllActiveNodesSortedByCreateDate(pages.capture(), nullable(String.class));
        assertEquals(List.of(0, 1, 2), pages.getAllValues().stream().map(Pageable::getPageNumber).toList());
        assertEquals(List.of(50, 50, 50), pages.getAllValues().stream().map(Pageable::getPageSize).toList());
        assertTrue(pages.getAllValues().stream().allMatch(p -> !p.getSort().isSorted()),
                "no ordering of its own is added to a read that already has one");
    }

    @Test
    void theCallersNameIsHandedToBothReadsUnchangedAndANullOneIsNotReplacedByADefaultName() throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("One note", "body", ROOT_ID)));

        assertTrue(exportOf(ROOT_ID).length > 0);
        assertNotNull(service.planFolderSubtree(ROOT_ID, null));

        ArgumentCaptor<String> treeCallers = ArgumentCaptor.forClass(String.class);
        verify(noteNodeService, times(2)).getAllActiveNodesSortedByCreateDate(any(Pageable.class), treeCallers.capture());
        assertEquals(java.util.Arrays.asList(CALLER, null), treeCallers.getAllValues());

        ArgumentCaptor<String> noteCallers = ArgumentCaptor.forClass(String.class);
        verify(noteService).getAllNotesFromParent(any(), any(Pageable.class), noteCallers.capture());
        assertEquals(List.of(CALLER), noteCallers.getAllValues());

        // WHAT THIS SUITE CANNOT PROVE, said rather than implied: a mocked read answers rows whoever the name is, so
        // what is pinned here is that the export hands the name over UNCHANGED - including a null, which it neither
        // defaults nor refuses. That a null matches `owner_id = ` nothing in the real statement is pinned where the
        // statements are written, in `repository/OwnerPredicateRuleTest`.
    }

    // ---- the hierarchy and the bodies ----

    @Test
    void anEmptyFolderStillGetsItsOwnEntrySoTheHierarchySurvivesAnExport() throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of());

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(Map.of("ROOT/", ""), entries);
    }

    @Test
    void everyFolderOfTheWalkedSubtreeGetsADirectoryEntryAndItsNotesSitInsideIt() throws IOException {
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "child", ROOT_ID)));
        notesOf(ROOT_ID, List.of(note("Top note", "top body", ROOT_ID)));
        notesOf(CHILD_ID, List.of(note("Deep note", "deep body", CHILD_ID)));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(List.of("ROOT/", "ROOT/Top note.md", "ROOT/child/", "ROOT/child/Deep note.md"),
                new ArrayList<>(entries.keySet()));
        assertEquals("top body", entries.get("ROOT/Top note.md"));
        assertEquals("deep body", entries.get("ROOT/child/Deep note.md"));
    }

    @Test
    void aNoteBodyIsTheRowTextVerbatimWithNoHeadingNoFrontMatterAndNoAddedNewline() throws IOException {
        String body = "# a heading the row already has\n\ntwo paragraphs\n";
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("Verbatim", body, ROOT_ID)));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(body, entries.get("ROOT/Verbatim.md"));
        assertArrayEquals(body.getBytes(StandardCharsets.UTF_8),
                entries.get("ROOT/Verbatim.md").getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void anEmptyNoteWritesAnEmptyEntryAndANullContentWritesOneTooBecauseNeitherIsInvented() throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("Empty note", "", ROOT_ID), note("Null content", null, ROOT_ID)));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals("", entries.get("ROOT/Empty note.md"));
        assertEquals("", entries.get("ROOT/Null content.md"));
    }

    @Test
    void notesPastOnePageOfOneFolderAreAllWrittenAndEachPageIsAskedForInOrder() throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));

        List<Note> allNotes = new ArrayList<>();
        for (int i = 0; i < 121; i++) {
            allNotes.add(note("Note " + i, "body " + i, ROOT_ID));
        }
        notesOf(ROOT_ID, allNotes); // 121 notes, so three pages of the shipped size

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(1 + allNotes.size(), entries.size());
        assertEquals("body 0", entries.get("ROOT/Note 0.md"));
        assertEquals("body 120", entries.get("ROOT/Note 120.md"));

        ArgumentCaptor<Pageable> pages = ArgumentCaptor.forClass(Pageable.class);
        verify(noteService, times(3)).getAllNotesFromParent(eq(ROOT_ID), pages.capture(), nullable(String.class));
        assertEquals(List.of(0, 1, 2), pages.getAllValues().stream().map(Pageable::getPageNumber).toList());
    }

    // ---- the naming, half 1's rules ----

    @Test
    void eachRunOfIllegalCharactersBecomesOneDashAndNothingElseMoves() {
        assertEquals("a-b", NoteExportService.sanitizeName("a//b", NoteExportService.UNTITLED_FOLDER_BASE));
        assertEquals("a-b-c", NoteExportService.sanitizeName("a/:*?\"<>|b\\c", NoteExportService.UNTITLED_FOLDER_BASE));
        assertEquals("a-b", NoteExportService.sanitizeName(
                "a" + (char) 1 + (char) 2 + (char) 31 + "b", NoteExportService.UNTITLED_FOLDER_BASE));
        assertEquals("a b-c", NoteExportService.sanitizeName("a b\tc", NoteExportService.UNTITLED_FOLDER_BASE),
                "a tab is a control character, so half 1 turns it into a dash and not into a space");
    }

    @Test
    void leadingAndTrailingDotsAndSpacesAreDroppedAndACutThatCreatesOneDropsThemAgain() {
        assertEquals("name", NoteExportService.sanitizeName("..  name  ..", NoteExportService.UNTITLED_FOLDER_BASE));
        assertEquals("name", NoteExportService.sanitizeName("  name  ", NoteExportService.UNTITLED_FOLDER_BASE));
        // 201 characters, cut to the cap: the cut lands ON a trailing space, and the strip after the cut is what keeps
        // the name the browser asked for and the name that arrives the same thing.
        String twoHundredAndOne = "x".repeat(199) + " y";
        assertEquals(199, NoteExportService.sanitizeName(twoHundredAndOne, NoteExportService.UNTITLED_FOLDER_BASE).length(),
                "the cut leaves a trailing space, and the strip after the cut is what removes it");
        assertEquals("x".repeat(199), NoteExportService.sanitizeName(twoHundredAndOne, NoteExportService.UNTITLED_FOLDER_BASE));
    }

    @Test
    void aNameOfNothingAtAllFallsBackWhileANameOfOnlyIllegalCharactersKeepsTheDashHalfOneGivesThem() {
        // Half 1 measured this shape, not a prettier one: a RUN of illegal characters becomes one dash, and one dash
        // IS a usable file name. The fallback belongs to a title that leaves nothing at all - dots, spaces, nothing.
        assertEquals("-", NoteExportService.sanitizeName("///", NoteExportService.UNTITLED_NOTE_BASE));
        assertEquals("-.md", NoteExportService.noteFileNameFor("///"));
        assertEquals("note.md", NoteExportService.noteFileNameFor("..."));
        assertEquals("note.md", NoteExportService.noteFileNameFor("   "));
        assertEquals("note.md", NoteExportService.noteFileNameFor(""));
        assertEquals("note.md", NoteExportService.noteFileNameFor(null));
        assertEquals("folder.zip", NoteExportService.zipFileNameFor("..."));
        assertEquals("folder.zip", NoteExportService.zipFileNameFor(null));
    }

    @Test
    void aTitleAtTheCapKeepsItsNameAndOnePastTheCapIsCutAtTheCap() {
        assertEquals("x".repeat(200) + ".md", NoteExportService.noteFileNameFor("x".repeat(200)));
        assertEquals("x".repeat(200) + ".md", NoteExportService.noteFileNameFor("x".repeat(255)));
    }

    @Test
    void twoTitlesThatSanitiseToTheSameNameBothArriveAndTheSecondCarriesADashTwo() throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("a/b", "first", ROOT_ID), note("a:b", "second", ROOT_ID)));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(List.of("ROOT/", "ROOT/a-b.md", "ROOT/a-b-2.md"), new ArrayList<>(entries.keySet()));
        assertEquals("first", entries.get("ROOT/a-b.md"));
        assertEquals("second", entries.get("ROOT/a-b-2.md"));
    }

    @Test
    void twoTitlesDifferingOnlyByCaseDoNotShareOneEntryBecauseAFileSystemClaimsNamesCaseInsensitively()
            throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        // Ruling 2 of the title rule: `rootNote` and `RootNote` are two titles, and this database holds both today
        // (TitleGuard names them). In one zip folder they would be one path on Windows.
        notesOf(ROOT_ID, List.of(note("rootNote", "one", ROOT_ID), note("RootNote", "two", ROOT_ID)));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(List.of("ROOT/", "ROOT/rootNote.md", "ROOT/RootNote-2.md"), new ArrayList<>(entries.keySet()));
    }

    @Test
    void twoFoldersNamedTheSameInsideOneExportGetTwoPaths() throws IOException {
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "same", ROOT_ID),
                folder(GRANDCHILD_ID, "same", ROOT_ID)));
        notesOf(CHILD_ID, List.of(note("First folder note", "one", CHILD_ID)));
        notesOf(GRANDCHILD_ID, List.of(note("Second folder note", "two", GRANDCHILD_ID)));
        notesOf(ROOT_ID, List.of());

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(List.of("ROOT/", "ROOT/same/", "ROOT/same/First folder note.md",
                "ROOT/same-2/", "ROOT/same-2/Second folder note.md"), new ArrayList<>(entries.keySet()));
    }

    // ---- the walk's own guards ----

    @Test
    void aParentCycleIsNotWalkedForEverAndEachFolderIsWrittenOnce() throws IOException {
        // Data this application did not write: the move paths refuse a folder under its own descendant
        // (`FolderMoveLoopException`, and the guard statement in `NoteNodeRepository`). A walk that trusted it
        // would never end, so the visited set is what answers, and it is tested rather than asserted.
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", CHILD_ID),
                folder(CHILD_ID, "child", ROOT_ID)));
        notesOf(ROOT_ID, List.of());
        notesOf(CHILD_ID, List.of());

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(List.of("ROOT/", "ROOT/child/"), new ArrayList<>(entries.keySet()));
    }

    @Test
    void aTreeFourHundredFoldersDeepIsWalkedWithoutRecursion() throws IOException {
        List<NoteNode> chain = new ArrayList<>();
        UUID parent = null;
        UUID deepest = null;
        for (int depth = 0; depth < 400; depth++) {
            UUID id = UUID.randomUUID();
            chain.add(folder(id, "level " + depth, parent));
            parent = id;
            deepest = id;
        }
        treeOf(chain);
        // Every folder of the chain is asked for its notes; only the deepest one has any. An unstubbed mock answers
        // null, which is not a thing a repository ever answers - so the answer this test needs is written, here.
        when(noteService.getAllNotesFromParent(any(), any(Pageable.class), nullable(String.class)))
                .thenAnswer(call -> sliceOfNotes(List.of(), call.getArgument(1)));
        notesOf(deepest, List.of(note("Bottom note", "bottom body", deepest)));

        NoteExportService.ExportPlan plan = service.planFolderSubtree(chain.get(0).getId(), CALLER);
        assertNotNull(plan);
        assertEquals(400, plan.foldersInOrder().size());

        ByteArrayOutputStream target = new ByteArrayOutputStream();
        service.writeZip(plan, CALLER, target);
        Map<String, String> entries = readBack(target.toByteArray());

        String deepestPath = plan.foldersInOrder().get(399).entryPath();
        assertEquals("bottom body", entries.get(deepestPath + "/Bottom note.md"));
    }

    @Test
    void aPageThatSaysItIsNotTheLastOneButCarriesNoRowsStopsTheWalkInsteadOfSpinning() {
        // The defensive half of the page loop, asked directly. A paged read that answers an empty page while claiming
        // another one exists is a contradiction, and the walk is the thing that has to survive it rather than ask for
        // page 2, 3, 4 for ever.
        List<NoteNode> firstPage = new ArrayList<>();
        firstPage.add(folder(ROOT_ID, "ROOT", null));
        for (int i = 0; i < 49; i++) {
            firstPage.add(folder(UUID.randomUUID(), "folder " + i, ROOT_ID));
        }

        when(noteNodeService.getAllActiveNodesSortedByCreateDate(any(Pageable.class), nullable(String.class)))
                .thenAnswer(call -> {
                    Pageable asked = call.getArgument(0);
                    if (asked.getPageNumber() == 0) {
                        return new PageImpl<>(firstPage, asked, 200); // claims four pages of rows exist
                    }
                    return new PageImpl<>(List.of(), asked, 200); // and answers no row of the next one
                });

        NoteExportService.ExportPlan plan = service.planFolderSubtree(ROOT_ID, CALLER);

        assertNotNull(plan);
        assertEquals(50, plan.foldersInOrder().size());
        verify(noteNodeService, times(2))
                .getAllActiveNodesSortedByCreateDate(any(Pageable.class), nullable(String.class));
    }

    // ---- what a stream that fails does, and does not do ----

    /** A stream that refuses its writes from the nth call on, and buffers the ones it accepted. */
    private static final class FailingStream extends OutputStream {
        private final ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        private int writes = 0;
        private final int failFromWrite;
        private final boolean closeFails;

        FailingStream(int failFromWrite, boolean closeFails) {
            this.failFromWrite = failFromWrite;
            this.closeFails = closeFails;
        }

        @Override
        public void write(byte[] bytes, int offset, int length) throws IOException {
            writes++;
            if (writes >= failFromWrite) {
                throw new IOException("stream write failure #" + writes);
            }
            buffer.write(bytes, offset, length);
        }

        @Override
        public void write(int b) throws IOException {
            write(new byte[] { (byte) b }, 0, 1);
        }

        @Override
        public void close() throws IOException {
            if (closeFails) {
                throw new IOException("stream close failure");
            }
            buffer.close();
        }

        int bytesAccepted() {
            return buffer.size();
        }
    }

    @Test
    void aStreamThatFailsHalfWayIsRaisedNotSwallowedAndTheBytesSentSoFarStaySent() throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("First note", "a".repeat(4096), ROOT_ID),
                note("Second note", "b".repeat(4096), ROOT_ID)));

        NoteExportService.ExportPlan plan = service.planFolderSubtree(ROOT_ID, CALLER);
        assertNotNull(plan);

        FailingStream target = new FailingStream(3, false);
        IOException raised = assertThrows(IOException.class, () -> service.writeZip(plan, CALLER, target));

        assertTrue(raised.getMessage().startsWith("stream write failure"),
                "the failure reached the caller as the failure it was: " + raised.getMessage());
        assertTrue(target.bytesAccepted() > 0, "bytes already written are not taken back - they cannot be");
    }

    @Test
    void theCloseOfAnExportThatAlreadyFailedDoesNotSpeakOverTheFailureItFollowed() throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("First note", "a".repeat(4096), ROOT_ID),
                note("Second note", "b".repeat(4096), ROOT_ID)));

        NoteExportService.ExportPlan plan = service.planFolderSubtree(ROOT_ID, CALLER);
        assertNotNull(plan);

        FailingStream target = new FailingStream(3, true);
        IOException raised = assertThrows(IOException.class, () -> service.writeZip(plan, CALLER, target));

        assertTrue(raised.getMessage().startsWith("stream write failure"),
                "what the caller hears is the write failure, not the closing of a stream that was already broken: "
                        + raised.getMessage());
    }

    @Test
    void aCloseThatFailsOnAnExportThatWroteEverythingIsNotSwallowedBecauseTheFileWouldBeTruncated()
            throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("One note", "one body", ROOT_ID)));

        NoteExportService.ExportPlan plan = service.planFolderSubtree(ROOT_ID, CALLER);
        assertNotNull(plan);

        FailingStream target = new FailingStream(Integer.MAX_VALUE, true);
        IOException raised = assertThrows(IOException.class, () -> service.writeZip(plan, CALLER, target));

        assertEquals("stream close failure", raised.getMessage());
    }

    // ---- the shape of the class itself ----

    @Test
    void thisExportHoldsTheTwoReadsItAlreadyHadAndNothingElse() {
        Field[] fields = NoteExportService.class.getDeclaredFields();
        List<String> instanceFields = new ArrayList<>();
        for (Field field : fields) {
            if (!java.lang.reflect.Modifier.isStatic(field.getModifiers())) {
                instanceFields.add(field.getType().getSimpleName());
            }
        }

        assertEquals(List.of("NoteNodeService", "NoteService"), instanceFields,
                "no storage client, no repository, no temp file, no new mechanism: the export reuses the reads that "
                        + "already carry the owner predicate");
    }
}
