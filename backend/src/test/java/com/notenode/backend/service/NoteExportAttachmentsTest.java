package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.zip.ZipOutputStream;

import org.junit.jupiter.api.Test;

import com.notenode.backend.model.NoteAttachment;

/*
 * P8 ROW `R8.2` HALF 3 (2026-11-06): the ATTACHMENTS and the MANIFEST, asked one note's text and one relative path at a
 * time - the level `NoteExportServiceTest` cannot reach, because that file asks the export through the bytes of a
 * written zip.
 *
 * WHAT THIS FILE ASKS AND WHAT IT DOES NOT. The link shape, the relative path a note must carry, the per-export state,
 * the byte sum and the manifest's own lines. What it does NOT ask is whether the archive the controller answers carries
 * those entries in that order - that is `NoteExportServiceTest` and, for the HTTP shape, `NoteExportControllerTest`.
 * Nothing here runs a statement, opens a connection or touches storage: the two attachment reads are mocked, and the
 * bucket name is the injected `minio.bucket` value the shipped `application.yaml` carries (`notenodebucket`).
 *
 * WHY A `Run` IS PART OF EVERY ROW BELOW. `NoteExportAttachments` is a singleton bean, so an export cannot keep its plan
 * in a field: one `Run` per export carries the plan, the unresolved list and the two reserved names. Half of what this
 * file pins is that fact - a second export through the same instance starts with nothing planned.
 */
class NoteExportAttachmentsTest {

    private static final String CALLER = "notenodeallowed";
    private static final String BUCKET = "notenodebucket";

    private static final String SIG_LONG = "a".repeat(64); // the shape HexFormat.of().formatHex produces
    private static final String SIG_OTHER = "b".repeat(64);
    private static final String SIG_SHORT = "0123456789abcdef"; // 16 hex: inside the 8-to-64 rule

    private final NoteAttachmentService attachmentService = mock(NoteAttachmentService.class);
    private final AttachmentManagerService attachmentManagerService = mock(AttachmentManagerService.class);
    private final NoteExportAttachments attachments =
            new NoteExportAttachments(attachmentService, attachmentManagerService, BUCKET);

    // ---- the builders ----

    private static NoteAttachment rowOf(String signature, String filename, long sizeBytes, String mimeType,
            boolean marked) {
        return new NoteAttachment(signature, CALLER, filename, sizeBytes, mimeType,
                OffsetDateTime.parse("2026-11-06T10:00:00Z"), marked);
    }

    private void callerHolds(String signature, String filename, long sizeBytes, String mimeType) {
        when(attachmentService.findOwnedBySignature(signature, CALLER))
                .thenReturn(Optional.of(rowOf(signature, filename, sizeBytes, mimeType, false)));
    }

    /** One export's state, with its two reserved names claimed against an otherwise empty claim set. */
    private NoteExportAttachments.Run runClaimedAt(String root, Set<String> claimed) {
        NoteExportAttachments.Run run = attachments.newRun(CALLER);
        attachments.reserveNames(run, claimed, root);
        return run;
    }

    // ---- the relative path a note must carry ----

    @Test
    void aNoteInTheExportedRootNeedsNoUpAtAllAndOneFolderDownNeedsExactlyOne() {
        assertEquals("notenode-attachments/x.png",
                NoteExportAttachments.relativeLink("ROOT/n.md", "ROOT/notenode-attachments/x.png"));
        assertEquals("../notenode-attachments/x.png",
                NoteExportAttachments.relativeLink("ROOT/a/n.md", "ROOT/notenode-attachments/x.png"));
        assertEquals("../../notenode-attachments/x.png",
                NoteExportAttachments.relativeLink("ROOT/a/b/n.md", "ROOT/notenode-attachments/x.png"));
    }

    @Test
    void aFolderNameThatCarriesADotIsStillOnePathSegmentAndMovesTheDepthByOneNotByTwo() {
        // A dot inside a NAME is not a step up. The walk splits on '/', so `v1.2` is one folder and the note under it
        // is one level deep - which is what a Markdown reader resolves.
        assertEquals("../notenode-attachments/x.png",
                NoteExportAttachments.relativeLink("ROOT/v1.2/n.md", "ROOT/notenode-attachments/x.png"));
        assertEquals("../../notenode-attachments/x.png",
                NoteExportAttachments.relativeLink("ROOT/v1.2/v2.3/n.md", "ROOT/notenode-attachments/x.png"));
    }

    @Test
    void aDownloadAddressQuotedInsideAFencedSampleTravelsByteIdenticalAndIsNotCountedAsAReference() {
        // THE ROW THAT USED TO PIN THE OTHER ANSWER, kept where it belongs with its old claim quoted inside it: this
        // file's named cost was "aQuotedDownloadAddressInsideACodeSampleIsRewrittenTooBecauseNoFenceParserExistsHere -
        // ... honouring fences is a rule to be asked for, not one to be assumed". It was asked for, on the owner's word
        // at the stop that opened the live check, and the answer now is the one below: a sample is the row's own text.
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "```\n![x](/api/attachments/download/" + SIG_LONG + ")\n```";
        String rewritten = attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed);

        assertSame(content, rewritten,
                "not one byte moved, and not even a new String: the sample travels as the note holds it");
        assertTrue(run.plannedAttachments().isEmpty(),
                "and it is NOT a reference: no entry is planned for a sample, so no bytes of anyone's file travel for it");
        assertTrue(run.unresolvedReferences().isEmpty(), "nor is it counted as a reference the export could not honour");
        verify(attachmentService, never()).findOwnedBySignature(SIG_LONG, CALLER);
        assertEquals(2, claimed.size(), "the export still claims only its own two reserved names");
    }

    @Test
    void aTildeFenceMarksItsSampleAsCodeTheSameWayABacktickFenceDoes() {
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "~~~\n![x](/api/attachments/download/" + SIG_LONG + ")\n~~~";

        assertSame(content, attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed));
        assertTrue(run.plannedAttachments().isEmpty());
        verify(attachmentService, never()).findOwnedBySignature(SIG_LONG, CALLER);
    }

    @Test
    void anInlineSpanCarryingTheAddressTravelsWhileTheSameAddressInProseIsRewrittenAndReadOnce() {
        callerHolds(SIG_LONG, "a.png", 1L, "image/png");
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "the path is `/api/attachments/download/" + SIG_LONG + "` and the file is "
                + "![a.png](/api/attachments/download/" + SIG_LONG + ")";
        String rewritten = attachments.rewriteNoteBody(run, content, "ROOT/a/n.md", claimed);

        assertEquals("the path is `/api/attachments/download/" + SIG_LONG + "` and the file is "
                + "![a.png](../notenode-attachments/" + SIG_LONG + ".png)", rewritten,
                "one line, two spellings of one address: the span travels, the prose link moves");
        assertEquals(1, run.plannedAttachments().size());
        assertEquals(List.of("ROOT/a/n.md"), run.plannedAttachments().get(0).referencedBy());
        verify(attachmentService, times(1)).findOwnedBySignature(SIG_LONG, CALLER);
    }

    @Test
    void aFenceLineOfTheOtherMarkerCharacterDoesNotCloseTheSampleItWasAskedToClose() {
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "```\n~~~\n![a](/api/attachments/download/" + SIG_LONG + ")";

        assertSame(content, attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed),
                "a tilde line does not close a backtick sample: the tilde line is part of the sample");
        assertTrue(run.plannedAttachments().isEmpty());
    }

    @Test
    void aClosingRunShorterThanTheOpeningRunDoesNotCloseTheSample() {
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "````\n```\n![a](/api/attachments/download/" + SIG_LONG + ")";

        assertSame(content, attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed),
                "four backticks opened the sample and three cannot close it - the note's own marker decides");
        assertTrue(run.plannedAttachments().isEmpty());
    }

    @Test
    void aFenceNeverClosedCarriesTheRestOfTheNoteAsCodeBecauseThatIsWhatAnUnfinishedSampleIs() {
        callerHolds(SIG_LONG, "a.png", 1L, "image/png");
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "![a](/api/attachments/download/" + SIG_LONG + ")\n```\n"
                + "![b](/api/attachments/download/" + SIG_OTHER + ")";
        String rewritten = attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed);

        assertEquals("![a](notenode-attachments/" + SIG_LONG + ".png)\n```\n"
                + "![b](/api/attachments/download/" + SIG_OTHER + ")", rewritten,
                "the prose before the fence is prose; the fence opens on a line of its own and everything after it is "
                        + "the sample this note never closed");
        assertEquals(1, run.plannedAttachments().size());
        assertEquals(SIG_LONG, run.plannedAttachments().get(0).signature());
    }

    @Test
    void aRunOfBackticksNothingClosesIsTheRowsOwnTextAndNotAWindowIntoCode() {
        callerHolds(SIG_LONG, "a.png", 1L, "image/png");
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "a stray ``` pair: ` and ![a](/api/attachments/download/" + SIG_LONG + ")";
        String rewritten = attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed);

        assertEquals("a stray ``` pair: ` and ![a](notenode-attachments/" + SIG_LONG + ".png)", rewritten,
                "an unclosed INLINE run is text, not a code region - only a FENCE that is never closed carries a line");
        assertEquals(1, run.plannedAttachments().size());
    }

    @Test
    void aNoteUnderAFolderThatTookTheAttachmentNameStillFindsTheRenamedDirectory() {
        // The claim rule moved the export's own directory, not the reader's folder - so the link has to leave the
        // folder it lives in and step sideways into the suffixed one.
        assertEquals("../notenode-attachments-2/x.png",
                NoteExportAttachments.relativeLink("ROOT/notenode-attachments/n.md",
                        "ROOT/notenode-attachments-2/x.png"));
    }

    @Test
    void theDepthWalkStopsAtTheFirstSegmentThatDiffersAndWritesTheWholeEntryPathAfterIt() {
        // A PAIR THIS EXPORT CANNOT BUILD, asked on purpose: every entry of one export lives under one exported root, so
        // the two paths always share their first segment and the walk's OTHER answer is never reached in an archive.
        // It is asked at the level of one path pair so the answer is a measured fact and not an assumption - and the
        // branch that carries it is then covered instead of being left open in a coverage run.
        assertEquals("../../ROOT/notenode-attachments/x.png",
                NoteExportAttachments.relativeLink("OTHER/a/n.md", "ROOT/notenode-attachments/x.png"));
    }

    // ---- the rewrite, over the two spellings this application writes ----

    @Test
    void anImageLinkIsReplacedAndEveryOtherCharacterOfTheRowTravelsAsItWas() {
        callerHolds(SIG_LONG, "a.png", 3L, "image/png");
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "before ![a.png](/api/attachments/download/" + SIG_LONG + ") after";
        String rewritten = attachments.rewriteNoteBody(run, content, "ROOT/child/n.md", claimed);

        assertEquals("before ![a.png](../notenode-attachments/" + SIG_LONG + ".png) after", rewritten);
        assertEquals("ROOT/notenode-attachments/" + SIG_LONG + ".png",
                run.plannedAttachments().get(0).entryPath());
    }

    @Test
    void aLinkWithATitleKeepsItsTitleBecauseTheTokenEndsWhereTheSignatureEnds() {
        callerHolds(SIG_OTHER, "a.pdf", 4L, "application/pdf");
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "[a.pdf](/api/attachments/download/" + SIG_OTHER + " \"the title\")";
        String rewritten = attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed);

        assertEquals("[a.pdf](notenode-attachments/" + SIG_OTHER + ".pdf \"the title\")", rewritten,
                "the rule acts on the prefix and the hex, and stops there: a title is not part of a signature");
    }

    @Test
    void twoLinksInOneNoteAreBothRewrittenAndTheDeeperOfThemCarriesItsOwnUpCount() {
        callerHolds(SIG_LONG, "a.png", 1L, "image/png");
        callerHolds(SIG_OTHER, "b.png", 1L, "image/png");
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "![a](/api/attachments/download/" + SIG_LONG + ") then "
                + "![b](/api/attachments/download/" + SIG_OTHER + ")";
        String rewritten = attachments.rewriteNoteBody(run, content, "ROOT/a/b/n.md", claimed);

        assertEquals("![a](../../notenode-attachments/" + SIG_LONG + ".png) then "
                + "![b](../../notenode-attachments/" + SIG_OTHER + ".png)", rewritten);
        assertEquals(2, run.plannedAttachments().size());
    }

    @Test
    void aNoteWithNothingHonourableInItComesBackAsTheSameStringObjectItWentInWith() {
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "a short token /api/attachments/download/abc123, a non-hex one "
                + "/api/attachments/download/zzzzzzzzzzzz and a link https://example.com/a.png";
        String rewritten = attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed);

        assertSame(content, rewritten,
                "not a rewrite at all, so not even a new String: the row's own text, the same object");
        assertTrue(run.plannedAttachments().isEmpty());
        assertTrue(run.unresolvedReferences().isEmpty(),
                "a shape this class does not recognise is not a reference, so it is not counted as one either");
    }

    @Test
    void anEmptyOrNullBodyComesBackAsItWasAndIsNotCountedAsAnExportOfAnything() {
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        assertSame("", attachments.rewriteNoteBody(run, "", "ROOT/n.md", claimed));
        assertNull(attachments.rewriteNoteBody(run, null, "ROOT/n.md", claimed));
        assertTrue(run.plannedAttachments().isEmpty());
    }

    // THE ROW THAT PINNED THE OLD ANSWER - `aQuotedDownloadAddressInsideACodeSampleIsRewrittenTooBecauseNoFenceParser
    // ExistsHere`, with its claim "honouring fences is a rule to be asked for, not one to be assumed" - was ASKED FOR on
    // the owner's word at the stop that opened the live check (2026-11-07). It is not carried here any more: the behavior
    // it pinned is gone, and its claim lives on inside
    // `aDownloadAddressQuotedInsideAFencedSampleTravelsByteIdenticalAndIsNotCountedAsAReference` above.

    // ---- the per-export state, which is what keeps a singleton bean safe ----

    @Test
    void twoExportsThroughOneBeanInstanceShareNoPlanNoClaimAndNoReservedName() {
        callerHolds(SIG_LONG, "a.png", 5L, "image/png");

        Set<String> claimedOne = new HashSet<>();
        NoteExportAttachments.Run first = runClaimedAt("ROOT", claimedOne);
        attachments.rewriteNoteBody(first, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/one.md",
                claimedOne);

        Set<String> claimedTwo = new HashSet<>();
        NoteExportAttachments.Run second = runClaimedAt("OTHER", claimedTwo);

        assertTrue(second.plannedAttachments().isEmpty(),
                "the second export starts empty: this class is a singleton bean and an export's plan is not a field");
        assertEquals("OTHER/notenode-attachments", second.attachmentsDir(),
                "and it reserves its own names under its own root");

        attachments.rewriteNoteBody(second, "![a](/api/attachments/download/" + SIG_LONG + ")", "OTHER/two.md",
                claimedTwo);

        assertEquals(List.of("ROOT/one.md"), first.plannedAttachments().get(0).referencedBy());
        assertEquals(List.of("OTHER/two.md"), second.plannedAttachments().get(0).referencedBy());
        assertNotSame(first.plannedAttachments().get(0).entryPath(), second.plannedAttachments().get(0).entryPath());
        assertEquals("ROOT/notenode-attachments/" + SIG_LONG + ".png",
                first.plannedAttachments().get(0).entryPath());
        assertEquals("OTHER/notenode-attachments/" + SIG_LONG + ".png",
                second.plannedAttachments().get(0).entryPath());
    }

    @Test
    void theSameSignatureNamedTwiceInOneNoteIsOnePlanThatNamesThatNoteOnce() {
        callerHolds(SIG_SHORT, "a.png", 2L, "image/png");
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "![a](/api/attachments/download/" + SIG_SHORT + ") twice "
                + "![a again](/api/attachments/download/" + SIG_SHORT + ")";
        attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed);

        assertEquals(1, run.plannedAttachments().size());
        assertEquals(List.of("ROOT/n.md"), run.plannedAttachments().get(0).referencedBy(),
                "one entry, one mention of the note that names it - a list of references is not a count of links");
    }

    @Test
    void thePlannedByteSumAddsTheRowsItReadAndNothingElse() {
        callerHolds(SIG_LONG, "a.png", 11L, "image/png");
        callerHolds(SIG_OTHER, "b.pdf", 30L, "application/pdf");
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        attachments.rewriteNoteBody(run,
                "![a](/api/attachments/download/" + SIG_LONG + ") ![b](/api/attachments/download/" + SIG_OTHER + ")",
                "ROOT/n.md", claimed);

        assertEquals(41L, run.plannedAttachmentBytes(),
                "the sum the plan asked for as a pre-flight number, read off the rows this export had to read anyway - "
                        + "a number a reader can see, not a limit the server imposes");
    }

    @Test
    void aSignatureWithNoRowOfThisCallerIsHeldAsUnresolvedWithItsReasonAndNoEntryClaimed() {
        when(attachmentService.findOwnedBySignature(SIG_LONG, CALLER)).thenReturn(Optional.empty());
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        String content = "![a](/api/attachments/download/" + SIG_LONG + ")";
        String rewritten = attachments.rewriteNoteBody(run, content, "ROOT/n.md", claimed);

        assertEquals(content, rewritten, "the note keeps the link the live app resolves, because nothing was written");
        assertTrue(run.plannedAttachments().isEmpty());
        assertEquals(1, run.unresolvedReferences().size());
        assertEquals("no active attachment row of this caller for that signature",
                run.unresolvedReferences().get(0).reason());
        assertEquals(0L, run.plannedAttachmentBytes());
        assertEquals(2, claimed.size(),
                "the only names claimed are the two this export reserves for itself - a reference it could not honour "
                        + "claims no path");
    }

    @Test
    void aMarkedRowOfThisCallerIsUnresolvedWithTheReasonThatNamesItAsDeleted() {
        when(attachmentService.findOwnedBySignature(SIG_LONG, CALLER))
                .thenReturn(Optional.of(rowOf(SIG_LONG, "gone.png", 9L, "image/png", true)));
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        attachments.rewriteNoteBody(run, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/n.md", claimed);

        assertEquals("this caller holds that file and has marked it deleted",
                run.unresolvedReferences().get(0).reason());
        assertEquals(0L, run.plannedAttachmentBytes(), "a file the caller marked deleted contributes no planned bytes");
    }

    @Test
    void theSameAbsentSignatureNamedByTwoNotesIsONEUnresolvedLineNamingBothNotes() {
        when(attachmentService.findOwnedBySignature(SIG_LONG, CALLER)).thenReturn(Optional.empty());
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        attachments.rewriteNoteBody(run, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/one.md", claimed);
        attachments.rewriteNoteBody(run, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/a/two.md", claimed);

        assertEquals(1, run.unresolvedReferences().size(),
                "the row is read ONCE per signature even when two notes ask for it");
        assertEquals(List.of("ROOT/one.md", "ROOT/a/two.md"), run.unresolvedReferences().get(0).referencedBy());
    }

    @Test
    void aRowThatCarriesNoSizeContributesNoPlannedBytesBecauseNothingIsInvented() {
        when(attachmentService.findOwnedBySignature(SIG_LONG, CALLER)).thenReturn(Optional.of(
                new NoteAttachment(SIG_LONG, CALLER, "a.png", null, "image/png",
                        OffsetDateTime.parse("2026-11-06T10:00:00Z"), false)));
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        attachments.rewriteNoteBody(run, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/n.md", claimed);

        assertEquals(0L, run.plannedAttachmentBytes(), "a row that answers no size is summed as nothing, not as a guess");
        assertEquals(1, run.plannedAttachments().size(), "and the entry is still planned - the bytes are its own question");
    }

    @Test
    void aRowThatNamesNoFileOrNoTypeIsWrittenAsADashAndNotAsAWordThisExportMadeUp() throws Exception {
        when(attachmentService.findOwnedBySignature(SIG_LONG, CALLER)).thenReturn(Optional.of(
                new NoteAttachment(SIG_LONG, CALLER, "", 4L, null,
                        OffsetDateTime.parse("2026-11-06T10:00:00Z"), false)));
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);
        attachments.rewriteNoteBody(run, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/n.md", claimed);

        ByteArrayOutputStream sink = new ByteArrayOutputStream();
        attachments.writeManifest(run, new OutputStreamWriter(sink, StandardCharsets.UTF_8), "ROOT", 1, 1);

        List<String> lines = List.of(sink.toString(StandardCharsets.UTF_8).split("\n"));
        assertEquals(SIG_LONG + "\t4\t-\t-\tROOT/notenode-attachments/" + SIG_LONG + "\tROOT/n.md", lines.get(9),
                "no mime, no stored name, no suffix invented: two dashes and a name carried as the row holds it");
    }

    @Test
    void aRowThatCarriesANullNameAndAnEmptyTypeIsWrittenAsADashTooBecauseNeitherHalfIsGuessedAt() throws Exception {
        when(attachmentService.findOwnedBySignature(SIG_LONG, CALLER)).thenReturn(Optional.of(
                new NoteAttachment(SIG_LONG, CALLER, null, 4L, "",
                        OffsetDateTime.parse("2026-11-06T10:00:00Z"), false)));
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);
        attachments.rewriteNoteBody(run, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/n.md", claimed);

        ByteArrayOutputStream sink = new ByteArrayOutputStream();
        attachments.writeManifest(run, new OutputStreamWriter(sink, StandardCharsets.UTF_8), "ROOT", 1, 1);

        List<String> lines = List.of(sink.toString(StandardCharsets.UTF_8).split("\n"));
        assertEquals(SIG_LONG + "\t4\t-\t-\tROOT/notenode-attachments/" + SIG_LONG + "\tROOT/n.md", lines.get(9),
                "a null name and an empty type are two more ways a row can answer nothing, and both become the same dash");
        assertEquals(1, run.plannedAttachments().size());
    }

    @Test
    void anOutputStreamThatRefusesTheAttachmentBytesIsRaisedUntouchedAfterNamingTheSignature() throws Exception {
        callerHolds(SIG_LONG, "a.png", 3L, "image/png");
        when(attachmentManagerService.downloadAttachment(BUCKET, SIG_LONG, CALLER))
                .thenReturn(new java.io.ByteArrayInputStream("the".getBytes(StandardCharsets.UTF_8)));
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);
        attachments.rewriteNoteBody(run, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/n.md", claimed);

        IOException raised = assertThrows(IOException.class,
                () -> attachments.streamAttachments(run, new ZipOutputStream(new RefusingStream(),
                        StandardCharsets.UTF_8)));

        assertTrue(raised.getMessage().startsWith("stream write failure"),
                "the failure the stream answered is what the caller hears, unwrapped and un-renamed: "
                        + raised.getMessage());
    }

    /** An output stream that refuses every write it is asked to make. */
    private static final class RefusingStream extends OutputStream {
        private int writes = 0;

        @Override
        public void write(byte[] bytes, int offset, int length) throws IOException {
            writes++;
            throw new IOException("stream write failure #" + writes);
        }

        @Override
        public void write(int b) throws IOException {
            write(new byte[] { (byte) b }, 0, 1);
        }
    }

    // ---- the manifest, line by line ----

    @Test
    void theManifestIsPlainTextInTheOrderAPersonReadsItIn() throws Exception {
        callerHolds(SIG_LONG, "photo.png", 11L, "image/png");
        when(attachmentService.findOwnedBySignature(SIG_OTHER, CALLER)).thenReturn(Optional.empty());
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);

        attachments.rewriteNoteBody(run, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/n.md", claimed);
        attachments.rewriteNoteBody(run, "![b](/api/attachments/download/" + SIG_OTHER + ")", "ROOT/a/deep.md",
                claimed);

        ByteArrayOutputStream sink = new ByteArrayOutputStream();
        OutputStreamWriter writer = new OutputStreamWriter(sink, StandardCharsets.UTF_8);
        attachments.writeManifest(run, writer, "ROOT", 2, 2);

        List<String> lines = List.of(sink.toString(StandardCharsets.UTF_8).split("\n"));

        assertEquals("notenode folder export - MANIFEST", lines.get(0));
        assertEquals("exported root entry: ROOT", lines.get(1));
        assertEquals("folders: 2", lines.get(2));
        assertEquals("note entries: 2", lines.get(3));
        assertEquals("attachment entries planned: 1", lines.get(4));
        assertEquals("attachment bytes planned: 11", lines.get(5));
        assertEquals("referenced but not written: 1", lines.get(6));
        assertEquals(SIG_LONG + "\t11\timage/png\tphoto.png\tROOT/notenode-attachments/" + SIG_LONG + ".png\t"
                + "ROOT/n.md", lines.get(9));
        assertEquals(SIG_OTHER + "\tno active attachment row of this caller for that signature\tROOT/a/deep.md",
                lines.get(12));
        assertEquals("", lines.get(13));
        assertEquals("HOW TO READ THIS FILE (the two lists above are a plan, not a description of the bytes)",
                lines.get(14));
        assertEquals(3, lines.subList(14, 17).size(),
                "the closing block is three lines: what this entry is, where it sits, and what a truncated archive "
                        + "means - said in the file, not only in this repository's comments");
        assertEquals("this entry is written before the attachment entries it names, and no directory entry is written"
                + " for the attachment folder: every attachment entry above carries its own path", lines.get(15));
        assertEquals("an export whose stream stopped early holds fewer attachment entries than this file names, and no"
                + " byte already sent can be taken back", lines.get(16));
        assertEquals(17, lines.size(), "the manifest ends at its own closing block: no trailing list, no blank section");
        assertEquals("ROOT/notenode-attachments", run.attachmentsDir());
        assertEquals("ROOT/notenode-export-manifest.txt", run.manifestPath());
    }

    @Test
    void aStoredFileNameThatCarriesATabOrANewlineIsFoldedIntoTheOneLineItsRowBelongsTo() throws Exception {
        when(attachmentService.findOwnedBySignature(SIG_LONG, CALLER)).thenReturn(Optional.of(
                rowOf(SIG_LONG, "two\tlines\nname.png", 4L, "image/png", false)));
        Set<String> claimed = new HashSet<>();
        NoteExportAttachments.Run run = runClaimedAt("ROOT", claimed);
        attachments.rewriteNoteBody(run, "![a](/api/attachments/download/" + SIG_LONG + ")", "ROOT/n.md", claimed);

        ByteArrayOutputStream sink = new ByteArrayOutputStream();
        attachments.writeManifest(run, new OutputStreamWriter(sink, StandardCharsets.UTF_8), "ROOT", 1, 1);

        List<String> lines = List.of(sink.toString(StandardCharsets.UTF_8).split("\n"));
        assertEquals(SIG_LONG + "\t4\timage/png\ttwo lines name.png\tROOT/notenode-attachments/" + SIG_LONG
                + ".png\tROOT/n.md", lines.get(9),
                "a 255-character name may hold whitespace; the manifest's row shape is not allowed to break because of it");
    }
}
