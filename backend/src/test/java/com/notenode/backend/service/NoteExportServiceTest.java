package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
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
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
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
import com.notenode.backend.model.NoteAttachment;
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
 *
 * HALF 3 (2026-11-06) CHANGED TWO THINGS ABOUT THIS FILE, and neither one is a changed claim about half 2.
 *  - THE READS IT MOCKS. The two folder and note reads stay mocked exactly as they were. Added beside them: the two
 *    attachment reads, mocked the same way - while the collaborator built over those mocks is the REAL
 *    `NoteExportAttachments`, because the link shape, the entry names, the manifest text and the order the bytes go in
 *    ARE what half 3 has to be asked about, and mocking them here would only prove that a mock answers what it is told.
 *  - ONE ENTRY EVERY EXPORT NOW CARRIES: `<root>/notenode-export-manifest.txt`. Every assertion below that reads "the
 *    entries are exactly ..." moved because of that one fact, and each one says so beside its new list. Half 2's claims
 *    about folder paths, note names, the collision suffixes, the page loop and the verbatim body are unchanged.
 *  - THE FOUR NAMING ROWS THIS FILE USED TO HOLD moved VERBATIM to `NoteExportNamingTest`, together with the rules they
 *    pin, which now live in `NoteExportNaming`. The rows left here keep pinning the same names through the zip bytes.
 */
class NoteExportServiceTest {

    private static final String CALLER = "notenodeallowed";

    /** The bucket the export injects the way `NoteAttachmentController` does (`minio.bucket`, `notenodebucket`). */
    private static final String BUCKET = "notenodebucket";

    /** Two signatures in the shape `HexFormat.of().formatHex` produces: 64 lower-case hex characters. */
    private static final String SIG_A = "a".repeat(64);
    private static final String SIG_B = "b".repeat(64);

    /** The entry every export carries, whatever else it carries. */
    private static final String MANIFEST_AT_ROOT = "ROOT/notenode-export-manifest.txt";

    private static final UUID ROOT_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID CHILD_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID GRANDCHILD_ID = UUID.fromString("33333333-3333-3333-3333-333333333333");
    private static final UUID OTHER_ID = UUID.fromString("44444444-4444-4444-4444-444444444444");

    private final NoteNodeService noteNodeService = mock(NoteNodeService.class);
    private final NoteService noteService = mock(NoteService.class);
    private final NoteAttachmentService noteAttachmentService = mock(NoteAttachmentService.class);
    private final AttachmentManagerService attachmentManagerService = mock(AttachmentManagerService.class);
    private final NoteExportService service = new NoteExportService(noteNodeService, noteService,
            new NoteExportAttachments(noteAttachmentService, attachmentManagerService, BUCKET));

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

    /** One stored file row of the caller, in the shape `NoteAttachment` holds it. */
    private static NoteAttachment fileRow(String signature, String filename, long sizeBytes, String mimeType,
            boolean marked) {
        return new NoteAttachment(signature, CALLER, filename, sizeBytes, mimeType,
                OffsetDateTime.parse("2026-11-06T10:00:00Z"), marked);
    }

    /** The caller HOLDS this signature and its bytes are reachable: the row the manifest reads, and the stream the entry
     *  is written from. ONE stub per signature, because one signature is read once per export by design. */
    private void callerHoldsFile(String signature, String filename, long sizeBytes, String mimeType,
            byte[] storedBytes) throws Exception {
        when(noteAttachmentService.findOwnedBySignature(signature, CALLER))
                .thenReturn(Optional.of(fileRow(signature, filename, sizeBytes, mimeType, false)));
        when(attachmentManagerService.downloadAttachment(BUCKET, signature, CALLER))
                .thenReturn(new ByteArrayInputStream(storedBytes));
    }

    /** The caller holds NO row for that signature - what `findOwnedBySignature` answers for an absent one. */
    private void callerHoldsNoRow(String signature) {
        when(noteAttachmentService.findOwnedBySignature(signature, CALLER)).thenReturn(Optional.empty());
    }

    /** The caller holds the row and has marked it deleted. */
    private void callerHoldsMarkedFile(String signature, String filename, long sizeBytes) {
        when(noteAttachmentService.findOwnedBySignature(signature, CALLER))
                .thenReturn(Optional.of(fileRow(signature, filename, sizeBytes, "image/png", true)));
    }

    /** A link spelled the way `useAttachments.ts` writes one into a note's text. */
    private static String linkOf(String signature) {
        return "![a.png](/api/attachments/download/" + signature + ")";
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

        // HALF 3 MOVED THIS LIST, and only this list: an export now carries one more entry even when it writes nothing
        // else - the manifest. The folder entry itself, and what it means for an empty folder, are unchanged.
        assertEquals(List.of("ROOT/", MANIFEST_AT_ROOT), new ArrayList<>(entries.keySet()));
        assertEquals("", entries.get("ROOT/"));
        assertTrue(entries.get(MANIFEST_AT_ROOT).startsWith("notenode folder export - MANIFEST\n"),
                "the manifest is a plain text entry, not a second machine format");
    }

    @Test
    void everyFolderOfTheWalkedSubtreeGetsADirectoryEntryAndItsNotesSitInsideIt() throws IOException {
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "child", ROOT_ID)));
        notesOf(ROOT_ID, List.of(note("Top note", "top body", ROOT_ID)));
        notesOf(CHILD_ID, List.of(note("Deep note", "deep body", CHILD_ID)));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(List.of("ROOT/", "ROOT/Top note.md", "ROOT/child/", "ROOT/child/Deep note.md", MANIFEST_AT_ROOT),
                new ArrayList<>(entries.keySet()),
                "half 3 adds the manifest entry at the end of the order, after every folder and note of the walk");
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

        assertEquals(2 + allNotes.size(), entries.size(),
                "one more entry than half 2 wrote: the manifest every export carries");
        assertEquals("body 0", entries.get("ROOT/Note 0.md"));
        assertEquals("body 120", entries.get("ROOT/Note 120.md"));

        ArgumentCaptor<Pageable> pages = ArgumentCaptor.forClass(Pageable.class);
        verify(noteService, times(3)).getAllNotesFromParent(eq(ROOT_ID), pages.capture(), nullable(String.class));
        assertEquals(List.of(0, 1, 2), pages.getAllValues().stream().map(Pageable::getPageNumber).toList());
    }

    // ---- the naming, half 1's rules: THE FOUR ROWS OF THIS BLOCK MOVED, AND THIS SAYS WHERE ----
    //
    // They are in `NoteExportNamingTest` now, VERBATIM except for the class they are asked of: `sanitizeName`,
    // `noteFileNameFor`, `zipFileNameFor` and the base-name constants moved out of `NoteExportService` into
    // `NoteExportNaming`, which is the split `NoteExportService`'s own header named in advance. The four rows are
    // `eachRunOfIllegalCharactersBecomesOneDashAndNothingElseMoves`,
    // `leadingAndTrailingDotsAndSpacesAreDroppedAndACutThatCreatesOneDropsThemAgain`,
    // `aNameOfNothingAtAllFallsBackWhileANameOfOnlyIllegalCharactersKeepsTheDashHalfOneGivesThem` and
    // `aTitleAtTheCapKeepsItsNameAndOnePastTheCapIsCutAtTheCap`. What stays below pins the SAME names the way half 2
    // pinned them - through the bytes of a written zip - and no naming rule moved in the transfer.

    @Test
    void twoTitlesThatSanitiseToTheSameNameBothArriveAndTheSecondCarriesADashTwo() throws IOException {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("a/b", "first", ROOT_ID), note("a:b", "second", ROOT_ID)));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(List.of("ROOT/", "ROOT/a-b.md", "ROOT/a-b-2.md", MANIFEST_AT_ROOT),
                new ArrayList<>(entries.keySet()));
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

        assertEquals(List.of("ROOT/", "ROOT/rootNote.md", "ROOT/RootNote-2.md", MANIFEST_AT_ROOT),
                new ArrayList<>(entries.keySet()));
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
                "ROOT/same-2/", "ROOT/same-2/Second folder note.md", MANIFEST_AT_ROOT),
                new ArrayList<>(entries.keySet()));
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

        assertEquals(List.of("ROOT/", "ROOT/child/", MANIFEST_AT_ROOT), new ArrayList<>(entries.keySet()));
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

    // ---- half 3: the rewrite, the attachment entries and the manifest ----
    //
    // The owner's ruling these rows answer, verbatim: "I want both B and C. Do it now." B is the manifest, C is the
    // bytes inside the ZIP with the note's link rewritten to them. What these rows pin is what the export WRITES;
    // `NoteExportAttachmentsTest` asks the same half at the level of one note's text and one relative path.

    /** The manifest of an export written from a folder named ROOT, split the way it is written: one line per claim. */
    private static List<String> manifestLinesOf(Map<String, String> entries) {
        return List.of(entries.get(MANIFEST_AT_ROOT).split("\n"));
    }

    @Test
    void aLinkOfTheShapeThisApplicationWritesIsRewrittenAtTheRootOneFolderDownAndTwoDown() throws Exception {
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "child", ROOT_ID),
                folder(GRANDCHILD_ID, "grandchild", CHILD_ID)));
        notesOf(ROOT_ID, List.of(note("Root note", linkOf(SIG_A), ROOT_ID)));
        notesOf(CHILD_ID, List.of(note("Child note", linkOf(SIG_A), CHILD_ID)));
        notesOf(GRANDCHILD_ID, List.of(note("Deep note", linkOf(SIG_A), GRANDCHILD_ID)));
        callerHoldsFile(SIG_A, "photo.png", 9L, "image/png", "PNG BYTES".getBytes(StandardCharsets.UTF_8));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));
        String entryName = "ROOT/notenode-attachments/" + SIG_A + ".png";

        assertEquals(List.of("ROOT/", "ROOT/Root note.md", "ROOT/child/", "ROOT/child/Child note.md",
                "ROOT/child/grandchild/", "ROOT/child/grandchild/Deep note.md", MANIFEST_AT_ROOT, entryName),
                new ArrayList<>(entries.keySet()),
                "the manifest comes before the attachment bytes it describes, and the attachment entry is last");
        assertEquals("![a.png](notenode-attachments/" + SIG_A + ".png)", entries.get("ROOT/Root note.md"),
                "a note in the exported root carries no `../` at all");
        assertEquals("![a.png](../notenode-attachments/" + SIG_A + ".png)", entries.get("ROOT/child/Child note.md"));
        assertEquals("![a.png](../../notenode-attachments/" + SIG_A + ".png)",
                entries.get("ROOT/child/grandchild/Deep note.md"));
        assertEquals("PNG BYTES", entries.get(entryName),
                "the suffix is the stored file name's own - `.png` because the row's name ends `.png`");

        verify(noteAttachmentService, times(1)).findOwnedBySignature(SIG_A, CALLER);
        verify(attachmentManagerService, times(1)).downloadAttachment(BUCKET, SIG_A, CALLER);
    }

    @Test
    void oneSignatureNamedByTwoNotesIsONEEntryAndEachNoteGetsThePathThatFitsItsOwnDepth() throws Exception {
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "child", ROOT_ID)));
        notesOf(ROOT_ID, List.of(note("First note", linkOf(SIG_A), ROOT_ID)));
        notesOf(CHILD_ID, List.of(note("Second note", linkOf(SIG_A), CHILD_ID)));
        callerHoldsFile(SIG_A, "photo.png", 7L, "image/png", "the bytes".getBytes(StandardCharsets.UTF_8));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(1, entries.keySet().stream()
                .filter(name -> name.startsWith("ROOT/notenode-attachments/"))
                .count(), "content-addressed: the same bytes referenced twice are ONE entry, read from storage once");
        assertEquals("![a.png](notenode-attachments/" + SIG_A + ".png)", entries.get("ROOT/First note.md"));
        assertEquals("![a.png](../notenode-attachments/" + SIG_A + ".png)", entries.get("ROOT/child/Second note.md"));

        verify(noteAttachmentService, times(1)).findOwnedBySignature(SIG_A, CALLER);
        verify(attachmentManagerService, times(1)).downloadAttachment(BUCKET, SIG_A, CALLER);
        assertTrue(entries.get(MANIFEST_AT_ROOT).contains("ROOT/First note.md; ROOT/child/Second note.md"),
                "the manifest names BOTH notes that reference the one entry, by the path each of them got");
    }

    @Test
    void aMarkedFileIsNotWrittenItsNoteKeepsItsOwnLinkAndTheManifestNamesTheReason() throws Exception {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("Marked file note", linkOf(SIG_B), ROOT_ID)));
        callerHoldsMarkedFile(SIG_B, "old photo.png", 42L);

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(linkOf(SIG_B), entries.get("ROOT/Marked file note.md"),
                "the note's text travels EXACTLY as its row holds it when this export will not write the bytes");
        assertTrue(entries.keySet().stream().noneMatch(name -> name.startsWith("ROOT/notenode-attachments/")),
                "a marked file writes no entry, and no empty attachment directory is invented around it");
        assertTrue(entries.get(MANIFEST_AT_ROOT).contains("this caller holds that file and has marked it deleted"),
                "the manifest says what it refused, in the words that are true of it");
        assertTrue(entries.get(MANIFEST_AT_ROOT).contains(SIG_B));
        verify(attachmentManagerService, never())
                .downloadAttachment(nullable(String.class), nullable(String.class), nullable(String.class));
    }

    @Test
    void aSignatureThisCallerHoldsNoRowForIsUnresolvedWithItsOwnReasonAndItsNoteKeepsItsLink() throws Exception {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("Foreign or absent", linkOf(SIG_A), ROOT_ID)));
        callerHoldsNoRow(SIG_A);

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(linkOf(SIG_A), entries.get("ROOT/Foreign or absent.md"));
        assertTrue(entries.get(MANIFEST_AT_ROOT)
                .contains("no active attachment row of this caller for that signature"),
                "the manifest says what THIS caller holds, which is the only thing this export measured: whether "
                        + "somebody else holds those bytes stays inside the refusals (open ask B2)");
        verify(attachmentManagerService, never())
                .downloadAttachment(nullable(String.class), nullable(String.class), nullable(String.class));
    }

    @Test
    void aTokenInThatShapeThatIsNotASignatureIsLeftByteIdenticalAndNotCountedAtAll() throws IOException {
        String body = "![oops](/api/attachments/download/notasignature) and "
                + "![short](/api/attachments/download/abc123) and "
                + "`/api/attachments/download/zzzzzzzzzzzzzzzz`";
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("No attachment here", body, ROOT_ID)));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(body, entries.get("ROOT/No attachment here.md"),
                "not 8-to-64 lower-case hex, so it is text and not a reference: the row's text travels unchanged");
        assertTrue(entries.get(MANIFEST_AT_ROOT).contains("attachment entries planned: 0"),
                "half 3 (2026-11-07) renamed the count to what it is: a plan settled before any byte was asked of storage");
        assertTrue(entries.get(MANIFEST_AT_ROOT).contains("referenced but not written: 0"),
                "and it is not counted as a reference either: this class does not guess at a link");
        verify(noteAttachmentService, never()).findOwnedBySignature(nullable(String.class), nullable(String.class));
    }

    @Test
    void aNoteThatQuotesTheDownloadAddressInCodeExportsItsTextByteIdenticalAndWritesNoEntryForIt() throws Exception {
        // THE SHAPE IS THE POINT: every address below IS 64 lower-case hex behind the prefix this application writes, so
        // half 3 would have honoured all three of them a stop ago. They are declined because the NOTE marked them as code
        // - a fenced block and an inline span - and a sample is not a request for somebody's file: no row is read, no
        // entry is claimed, and the manifest counts nothing. (2026-11-07, the owner's word "then on the attachments".)
        String body = "```\n" + linkOf(SIG_A) + "\n```\ninline form: `" + linkOf(SIG_A) + "`\ntilde sample:\n~~~\n"
                + linkOf(SIG_A) + "\n~~~\n";
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("A note ABOUT the address", body, ROOT_ID)));
        callerHoldsFile(SIG_A, "photo.png", 9L, "image/png", "PHOTO BYTES".getBytes(StandardCharsets.UTF_8));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertEquals(body, entries.get("ROOT/A note ABOUT the address.md"),
                "the note's text travels as its row holds it, fence and all");
        assertTrue(entries.keySet().stream().noneMatch(name -> name.startsWith("ROOT/notenode-attachments/")),
                "no attachment entry is written for a sample, and no attachment directory is invented for one either");
        assertTrue(entries.get(MANIFEST_AT_ROOT).contains("attachment entries planned: 0"));
        assertTrue(entries.get(MANIFEST_AT_ROOT).contains("referenced but not written: 0"),
                "and it is not counted as a reference either: the row drew a fence, and that is enough to know a sample");
        verify(noteAttachmentService, never()).findOwnedBySignature(nullable(String.class), nullable(String.class));
        verify(attachmentManagerService, never())
                .downloadAttachment(nullable(String.class), nullable(String.class), nullable(String.class));
    }

    @Test
    void aProseLinkBesideAFencedSampleIsStillRewrittenWhileTheSampleTravels() throws Exception {
        String body = "![a.png](/api/attachments/download/" + SIG_A + ")\n\n```\n"
                + "![quoted](/api/attachments/download/" + SIG_B + ")\n```";
        treeOf(List.of(folder(ROOT_ID, "ROOT", null), folder(CHILD_ID, "child", ROOT_ID)));
        notesOf(ROOT_ID, List.of());
        notesOf(CHILD_ID, List.of(note("One of Each", body, CHILD_ID)));
        callerHoldsFile(SIG_A, "photo.png", 9L, "image/png", "PHOTO BYTES".getBytes(StandardCharsets.UTF_8));
        callerHoldsNoRow(SIG_B);

        Map<String, String> entries = readBack(exportOf(ROOT_ID));
        String entryName = "ROOT/notenode-attachments/" + SIG_A + ".png";

        assertEquals("![a.png](../notenode-attachments/" + SIG_A + ".png)\n\n```\n"
                + "![quoted](/api/attachments/download/" + SIG_B + ")\n```",
                entries.get("ROOT/child/One of Each.md"),
                "one line of prose and one fenced sample in one note: the prose moves, the sample does not");
        assertTrue(entries.containsKey(entryName), "the prose link wrote its entry");
        assertTrue(entries.get(MANIFEST_AT_ROOT).contains("attachment entries planned: 1"));
        assertTrue(entries.get(MANIFEST_AT_ROOT).contains("referenced but not written: 0"),
                "the signature inside the sample is not even a reference the export failed to honour");
        verify(noteAttachmentService, never()).findOwnedBySignature(eq(SIG_B), nullable(String.class));
    }

    @Test
    void aRealFolderNamedLikeTheExportsOwnDirectoryKeepsItsNameAndTheExportsDirectoryYields() throws Exception {
        // THE ORDER OF THE CLAIMS, measured rather than asserted from a header: every folder path of the plan is
        // claimed BEFORE the export reserves its own two names, so a folder of the caller's tree is the FIRST claimant
        // and it is the synthetic directory that carries the `-2`. `NoteExportNamingTest`
        // `aClashOfAttachmentNamesIsClaimedCaseInsensitivelyLikeEveryOtherNameInOneExport` pins the claim rule itself;
        // this row pins the ORDER the export applies it in.
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "notenode-attachments", ROOT_ID)));
        notesOf(CHILD_ID, List.of(note("A note in a folder of that name", linkOf(SIG_A), CHILD_ID)));
        notesOf(ROOT_ID, List.of());
        callerHoldsFile(SIG_A, "clip.mp4", 4L, "video/mp4", "bytes".getBytes(StandardCharsets.UTF_8));

        Map<String, String> entries = readBack(exportOf(ROOT_ID));

        assertTrue(entries.containsKey("ROOT/notenode-attachments/"),
                "the caller's own folder keeps the name its row carries");
        assertTrue(entries.containsKey("ROOT/notenode-attachments/A note in a folder of that name.md"));
        assertTrue(entries.containsKey("ROOT/notenode-attachments-2/" + SIG_A + ".mp4"),
                "the export's own attachment directory is the one that gets the suffix");
        assertEquals("![a.png](../notenode-attachments-2/" + SIG_A + ".mp4)",
                entries.get("ROOT/notenode-attachments/A note in a folder of that name.md"),
                "and the rewritten link points at the renamed directory, not at the folder the reader can see");
    }

    @Test
    void theManifestCarriesTheCountsTheExportSettledAndEveryReferenceItCouldNotWrite() throws Exception {
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "child", ROOT_ID)));
        notesOf(ROOT_ID, List.of(
                note("Written attachment", linkOf(SIG_A), ROOT_ID),
                note("Plain note", "no link here", ROOT_ID)));
        notesOf(CHILD_ID, List.of(note("Absent attachment", linkOf(SIG_B), CHILD_ID)));
        callerHoldsFile(SIG_A, "photo.png", 11L, "image/png", "eleven bytes".getBytes(StandardCharsets.UTF_8));
        callerHoldsNoRow(SIG_B);

        List<String> manifest = manifestLinesOf(readBack(exportOf(ROOT_ID)));

        assertEquals("notenode folder export - MANIFEST", manifest.get(0));
        assertEquals("exported root entry: ROOT", manifest.get(1));
        assertEquals("folders: 2", manifest.get(2));
        assertEquals("note entries: 3", manifest.get(3));
        assertEquals("attachment entries planned: 1", manifest.get(4),
                "the word the count owed after half 3: this line is written before the entry it counts exists as bytes");
        assertEquals("attachment bytes planned: 11", manifest.get(5),
                "the PLANNED sum, read off the rows the export had to read: a number a reader can see, not a limit");
        assertEquals("referenced but not written: 1", manifest.get(6));
        assertEquals("", manifest.get(7), "one blank line, then the entry list");
        assertEquals("ATTACHMENT ENTRIES THIS EXPORT PLANNED TO WRITE (signature, bytes, mime, stored file name,"
                + " entry, referenced by)", manifest.get(8),
                "the list is named for what it is, because the entries it names have not been written yet");
        assertEquals(SIG_A + "\t11\timage/png\tphoto.png\tROOT/notenode-attachments/" + SIG_A + ".png\t"
                + "ROOT/Written attachment.md", manifest.get(9));
        assertEquals("", manifest.get(10));
        assertEquals("REFERENCED, NOT WRITTEN (the note's own link was left exactly as its row holds it)",
                manifest.get(11));
        assertEquals(SIG_B + "\tno active attachment row of this caller for that signature\t"
                + "ROOT/child/Absent attachment.md", manifest.get(12));
        assertEquals("", manifest.get(13));
        assertEquals("HOW TO READ THIS FILE (the two lists above are a plan, not a description of the bytes)",
                manifest.get(14),
                "the manifest says what it is, where the reader meets it, and in the order they meet it");
        assertEquals("this entry is written before the attachment entries it names, and no directory entry is written"
                + " for the attachment folder: every attachment entry above carries its own path", manifest.get(15));
        assertEquals("an export whose stream stopped early holds fewer attachment entries than this file names, and no"
                + " byte already sent can be taken back", manifest.get(16),
                "the cost `anAttachmentThatStorageCannotHandOverIsRaisedNotSwallowedAndTheArchiveStopsWhereItStopped` "
                        + "measures is now named in the file a reader of that archive is holding");
    }

    @Test
    void anAttachmentThatStorageCannotHandOverIsRaisedNotSwallowedAndTheArchiveStopsWhereItStopped() throws Exception {
        treeOf(List.of(folder(ROOT_ID, "ROOT", null)));
        notesOf(ROOT_ID, List.of(note("Two attachments", linkOf(SIG_A) + " and " + linkOf(SIG_B), ROOT_ID)));
        callerHoldsFile(SIG_A, "first.png", 3L, "image/png", "one".getBytes(StandardCharsets.UTF_8));
        when(noteAttachmentService.findOwnedBySignature(SIG_B, CALLER))
                .thenReturn(Optional.of(fileRow(SIG_B, "second.png", 5L, "image/png", false)));
        when(attachmentManagerService.downloadAttachment(BUCKET, SIG_B, CALLER))
                .thenThrow(new IllegalStateException("Attachment not found or has been deleted"));

        NoteExportService.ExportPlan plan = service.planFolderSubtree(ROOT_ID, CALLER);
        assertNotNull(plan);
        ByteArrayOutputStream target = new ByteArrayOutputStream();

        IOException raised = assertThrows(IOException.class, () -> service.writeZip(plan, CALLER, target));

        assertTrue(raised.getMessage().contains(SIG_B),
                "the failure names the signature it could not write: " + raised.getMessage());
        assertTrue(target.size() > 0, "the bytes already sent are not taken back - they cannot be");

        Map<String, String> truncated = readBack(target.toByteArray());
        assertTrue(truncated.containsKey("ROOT/notenode-attachments/" + SIG_A + ".png"),
                "what this export already wrote is still in the archive the caller holds");
        assertFalse(truncated.containsKey("ROOT/notenode-attachments/" + SIG_B + ".png"),
                "and the entry it could not write is not there - which is exactly the cost of streaming a file that "
                        + "the manifest promised: the list was written BEFORE the bytes, and after the first byte "
                        + "there is no refusal left to answer with");
    }

    @Test
    void theCountsOneExportReportsCarryTheAttachmentNumbersTheLogAndTheManifestRead() throws Exception {
        treeOf(List.of(
                folder(ROOT_ID, "ROOT", null),
                folder(CHILD_ID, "child", ROOT_ID)));
        notesOf(ROOT_ID, List.of(note("Written", linkOf(SIG_A), ROOT_ID)));
        notesOf(CHILD_ID, List.of(note("Absent", linkOf(SIG_B), CHILD_ID)));
        callerHoldsFile(SIG_A, "photo.png", 11L, "image/png", "eleven bytes".getBytes(StandardCharsets.UTF_8));
        callerHoldsNoRow(SIG_B);

        NoteExportService.ExportPlan plan = service.planFolderSubtree(ROOT_ID, CALLER);
        assertNotNull(plan);
        ByteArrayOutputStream target = new ByteArrayOutputStream();
        NoteExportService.ExportCounts counts = service.writeZip(plan, CALLER, target);

        assertEquals(2, counts.folders());
        assertEquals(2, counts.notes());
        assertEquals(1, counts.attachmentEntries());
        assertEquals(11L, counts.attachmentBytes(), "what the export PLANNED to write, read off the rows it read");
        assertEquals(1, counts.referencedButNotWritten());
    }

    // ---- the shape of the class itself ----

    @Test
    void thisExportHoldsItsThreeCollaboratorsAndNothingElse() {
        // THE PIN THIS FILE USED TO READ "the two reads it already had". Half 3 added the third one, so the number moved
        // here as every other moved pin moves: beside the claim it replaces, with the claim's own words kept below.
        Field[] fields = NoteExportService.class.getDeclaredFields();
        List<String> instanceFields = new ArrayList<>();
        for (Field field : fields) {
            if (!java.lang.reflect.Modifier.isStatic(field.getModifiers())) {
                instanceFields.add(field.getType().getSimpleName());
            }
        }

        assertEquals(List.of("NoteNodeService", "NoteService", "NoteExportAttachments"), instanceFields,
                "no storage client, no repository, no temp file, no new mechanism: the export reuses the reads that "
                        + "already carry the owner predicate, and half 3's third field is itself made of those reads - "
                        + "it holds no Minio client and no repository either, which `NoteExportAttachmentsTest` pins");
    }
}
