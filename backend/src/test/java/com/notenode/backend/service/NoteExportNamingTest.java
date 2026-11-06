package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;

/*
 * P8 ROW `R8.2` HALF 3 (2026-11-06): the NAMING RULE SET of the folder export, asked directly, now that the rules live
 * in `NoteExportNaming` instead of inside the walk.
 *
 * WHERE THE FIRST FOUR ROWS OF THIS FILE CAME FROM. They are `NoteExportServiceTest`'s four naming rows, moved HERE
 * with their bodies VERBATIM and re-pointed only at the new owner of the methods (`NoteExportService.sanitizeName` ->
 * `NoteExportNaming.sanitizeName`, and the same for `noteFileNameFor` / `zipFileNameFor` / the base-name constants).
 * Not one expectation changed: what moved is the file the question is asked from, because the rule it splits on is
 * package-private and lives here now. `NoteExportServiceTest` names the same names through the zip bytes it reads back,
 * so the rules are pinned twice - once as rules, once as the bytes a download carries.
 *
 * WHAT THE NEW ROWS AT THE BOTTOM ARE. `claimAttachmentEntry` is the third caller of the same claim rule and
 * `extensionOf` is the rule that decides what suffix an attachment entry carries. Both belong to half 3 (the
 * attachments and the manifest) and both are asked here rather than through zip bytes, because both are boundary
 * rules - a suffix that is invented, a name that sanitises to nothing - of the kind this file exists to answer.
 */
class NoteExportNamingTest {

    // ---- the four rows, carried VERBATIM from NoteExportServiceTest ----

    @Test
    void eachRunOfIllegalCharactersBecomesOneDashAndNothingElseMoves() {
        assertEquals("a-b", NoteExportNaming.sanitizeName("a//b", NoteExportNaming.UNTITLED_FOLDER_BASE));
        assertEquals("a-b-c", NoteExportNaming.sanitizeName("a/:*?\"<>|b\\c", NoteExportNaming.UNTITLED_FOLDER_BASE));
        assertEquals("a-b", NoteExportNaming.sanitizeName(
                "a" + (char) 1 + (char) 2 + (char) 31 + "b", NoteExportNaming.UNTITLED_FOLDER_BASE));
        assertEquals("a b-c", NoteExportNaming.sanitizeName("a b\tc", NoteExportNaming.UNTITLED_FOLDER_BASE),
                "a tab is a control character, so half 1 turns it into a dash and not into a space");
    }

    @Test
    void leadingAndTrailingDotsAndSpacesAreDroppedAndACutThatCreatesOneDropsThemAgain() {
        assertEquals("name", NoteExportNaming.sanitizeName("..  name  ..", NoteExportNaming.UNTITLED_FOLDER_BASE));
        assertEquals("name", NoteExportNaming.sanitizeName("  name  ", NoteExportNaming.UNTITLED_FOLDER_BASE));
        // 201 characters, cut to the cap: the cut lands ON a trailing space, and the strip after the cut is what keeps
        // the name the browser asked for and the name that arrives the same thing.
        String twoHundredAndOne = "x".repeat(199) + " y";
        assertEquals(199,
                NoteExportNaming.sanitizeName(twoHundredAndOne, NoteExportNaming.UNTITLED_FOLDER_BASE).length(),
                "the cut leaves a trailing space, and the strip after the cut is what removes it");
        assertEquals("x".repeat(199),
                NoteExportNaming.sanitizeName(twoHundredAndOne, NoteExportNaming.UNTITLED_FOLDER_BASE));
    }

    @Test
    void aNameOfNothingAtAllFallsBackWhileANameOfOnlyIllegalCharactersKeepsTheDashHalfOneGivesThem() {
        // Half 1 measured this shape, not a prettier one: a RUN of illegal characters becomes one dash, and one dash
        // IS a usable file name. The fallback belongs to a title that leaves nothing at all - dots, spaces, nothing.
        assertEquals("-", NoteExportNaming.sanitizeName("///", NoteExportNaming.UNTITLED_NOTE_BASE));
        assertEquals("-.md", NoteExportNaming.noteFileNameFor("///"));
        assertEquals("note.md", NoteExportNaming.noteFileNameFor("..."));
        assertEquals("note.md", NoteExportNaming.noteFileNameFor("   "));
        assertEquals("note.md", NoteExportNaming.noteFileNameFor(""));
        assertEquals("note.md", NoteExportNaming.noteFileNameFor(null));
        assertEquals("folder.zip", NoteExportNaming.zipFileNameFor("..."));
        assertEquals("folder.zip", NoteExportNaming.zipFileNameFor(null));
    }

    @Test
    void aTitleAtTheCapKeepsItsNameAndOnePastTheCapIsCutAtTheCap() {
        assertEquals("x".repeat(200) + ".md", NoteExportNaming.noteFileNameFor("x".repeat(200)));
        assertEquals("x".repeat(200) + ".md", NoteExportNaming.noteFileNameFor("x".repeat(255)));
    }

    // ---- half 3: the third caller of the SAME claim rule ----

    @Test
    void aSecondAttachmentClaimantCarriesADashTwoAndTheSuffixStaysAtTheEndOfTheName() {
        Set<String> claimed = new HashSet<>();
        String signature = "ab".repeat(32); // the shape HexFormat produces: 64 lower-case hex characters

        String first = NoteExportNaming.claimAttachmentEntry(claimed, "ROOT/notenode-attachments", signature, ".png");
        String second = NoteExportNaming.claimAttachmentEntry(claimed, "ROOT/notenode-attachments", signature, ".png");

        assertEquals("ROOT/notenode-attachments/" + signature + ".png", first);
        assertEquals("ROOT/notenode-attachments/" + signature + ".png-2", second,
                "the same rule as a folder or a note, with the suffix kept at the END of the name and the `-2` beside it");
    }

    @Test
    void anAttachmentSignatureThatSanitisesToNothingFallsBackToTheNameThatSaysWhatItIs() {
        Set<String> claimed = new HashSet<>();

        // A signature this application produced is hex and sanitises to itself, so this fallback belongs to a value
        // that is NOT one of those - and the base name is neither `note` nor `folder`, for the reason those two are
        // different from each other: an entry that is not a note and not a folder must not be named as one of them.
        assertEquals("ROOT/notenode-attachments/attachment",
                NoteExportNaming.claimAttachmentEntry(claimed, "ROOT/notenode-attachments", "...", ""));
    }

    @Test
    void aClashOfAttachmentNamesIsClaimedCaseInsensitivelyLikeEveryOtherNameInOneExport() {
        Set<String> claimed = new HashSet<>();

        String first = NoteExportNaming.claimAttachmentEntry(claimed, "ROOT/att", "aabbccdd", ".PNG");
        String second = NoteExportNaming.claimAttachmentEntry(claimed, "ROOT/att", "aabbccdd", ".png");

        assertEquals("ROOT/att/aabbccdd.PNG", first);
        assertEquals("ROOT/att/aabbccdd.png-2", second,
                "`.PNG` and `.png` are two names a case-insensitive filesystem would fold into one path");
    }

    // ---- half 3: the suffix an entry carries, and the refusal to invent one ----

    @Test
    void theSuffixAnAttachmentEntryCarriesIsTheStoredFilesOwnAndNothingElse() {
        assertEquals(".png", NoteExportNaming.extensionOf("a.png"));
        assertEquals(".gz", NoteExportNaming.extensionOf("archive.tar.gz"),
                "the LAST suffix, because that is the one a viewer would use");
        assertEquals("", NoteExportNaming.extensionOf("no suffix"), "a name with no dot carries no suffix, and none is made up");
        assertEquals("", NoteExportNaming.extensionOf("bad."), "a trailing dot is not a suffix");
        assertEquals("", NoteExportNaming.extensionOf("toolongextension1234"),
                "a suffix longer than eight characters is not a suffix this export is willing to put in a path");
        assertEquals("", NoteExportNaming.extensionOf("photo.png\u00e9"),
                "a suffix that is not plain ASCII is not carried into a path either");
        assertEquals("", NoteExportNaming.extensionOf(null), "a row that names no name invents nothing here either");
        assertEquals(".MP4", NoteExportNaming.extensionOf("clip.MP4"), "the stored spelling is kept, not folded");
    }
}
