package com.notenode.backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.notenode.backend.model.NoteTag;

/*
 * P8 line 899 STAGE B (2026-11-10, docs/P8-PLAN.md section 60; the owner's word, verbatim: "Restore yes, using the
 * revision scheme too, uniform technique"): THE FOUR GUARDED TAG WRITES, read out of the shipped statements and pinned -
 * the same idiom {@code repository/GuardedWriteClearingTest} uses for the eleven note and folder writes and
 * {@code repository/TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest} uses for the tag reads, applied to the four
 * statements {@code TagRepository} gained in this act.
 *
 * WHY A FILE OF ITS OWN AND NOT A ROW IN {@code GuardedWriteClearingTest}. That file is the guard for the family of
 * ELEVEN statements its own {@code REPOSITORIES} list names, and that list - seven interfaces - names NEITHER tag
 * repository: {@code TagRepository} and {@code NoteTagRepository} arrived after it (stage 1, 2026-11-09), so its number
 * has never counted a tag write and the row that pins it ("the family is eleven statements wide") is a committed claim
 * about the note and folder tables. Folding four tag statements into it would mean moving that committed number by
 * four, which is a ruling about the FAMILY and not a fact about the tag table, and it is not this act's ruling to make.
 * So the tag writes travel in new text in a new file, the way every new claim of this phase has travelled, and the row
 * {@code theNoteAndFolderFamilyStaysElevenWideAndNeitherTagRepositoryIsInsideIt} is the drift guard that keeps the two
 * families from drifting into each other quietly from either side.
 *
 * WHAT THIS CAN PROVE, and it is the half that can be read at all: the WHERE of each shipped statement carries the
 * counter the caller named, the caller, and the identifier; the SET list of each is the ruling and nothing wider; a
 * raised counter is written by the statement and not left to a trigger; every one of the four carries both
 * {@code flushAutomatically} and {@code clearAutomatically}; no tag write deletes a row or a link; and the expected and
 * next numbers arrive as Java {@code long}s, which is what pins "the next number is computed in the service, where a
 * test can read it" instead of leaving it to a database expression.
 *
 * WHAT IT CANNOT PROVE, said before any row below is read (G46): that any of these statements PARSES, that
 * {@code public.tag.revision} exists in the live table, or what any of them ANSWERS for a row that moved mid-write. A
 * declared JPQL statement is parsed when the application boots, and the column behind it is read by {@code ddl-auto:
 * validate} in the same pass - both are the owner's restart of backend 21140 and no mock reaches either. The refusal a
 * zero-row answer produces is {@code service/RevisionGuard#wroteNothing}'s reading and is pinned in
 * {@code service/TagServiceTest}; what the four statements do inside Postgres when two windows write one tag is a live
 * reading on a restarted backend, which is the owner's hand alone.
 *
 * WHAT MOVED IN THIS FILE ON THE ACT AFTER IT (`P8` STAGE D, 2026-11-10, docs/P8-PLAN.md section 63; the owner's words,
 * verbatim: "Follow recommendation" on the shape section 62 named - carry the number on the chip read, guard the detach
 * only). Two claims of the header above were true of the stage they were written in and are named here rather than
 * edited in place: "no tag write deletes a row or a link" (the detach of a LINK is now a guarded bulk statement of this
 * package - and it is still not a purge of a tag row, which is the half of that claim the ruling never touched), and the
 * count of FOUR tag-side guarded statements, which is now FIVE. The four UPDATE statements this file was written for are
 * read exactly as they were: this act added one DELETE to the LINK repository and moved none of theirs.
 *
 * WHAT MOVED IN THIS FILE A SECOND TIME, IN THE SAME DAY AND ON A DIFFERENT RULING (`P8` STAGE E, 2026-11-10, the
 * owner's word, verbatim: "4. Align with notes/nodes" of docs/P8-PLAN.md section 67, landed at the database by his own
 * hand on `setup/sql/p8_34_activeFlagOnTagLinks.SQL`). The link stopped being a row a detach removes: `public.note_tag`
 * gained its `active` flag and the detach became a MARK - an UPDATE that sets the flag FALSE and raises the counter in
 * the same statement - so the two pins this file was written for on that write ("a DELETE and not an UPDATE" and "no SET
 * list") now measure their opposite. THE ATTACH GAINED ITS HALF TOO: a pair this note detached before is a MARKED row
 * and not an absent one, so `NoteTagRepository` now declares a SECOND guarded statement, `reviveLinkOfNoteAndTag`, and
 * it is the twin of `TagRepository#restoreTag`. THE FOUR TAG-ROW WRITES THIS FILE WAS WRITTEN FOR ARE READ EXACTLY AS
 * THEY WERE BOTH TIMES, and the count this file keeps of the two families moved from 11 + 5 to 11 + 6 for that one new
 * statement - no more, no less.
 */
class TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest {

    private static final UUID TAG_ID = UUID.fromString("c07a0009-0000-4000-8000-000000000009");

    /** One shipped statement, read off the annotation the framework itself acts on. */
    private static String valueOf(String methodName) {
        for (Method method : TagRepository.class.getMethods()) {
            if (method.getName().equals(methodName)) {
                Query query = method.getAnnotation(Query.class);
                assertTrue(query != null, methodName + " is expected to be a declared @Query");
                return query.value();
            }
        }
        throw new AssertionError(methodName + " is not a declared method of TagRepository - this row reads the shipped"
                + " statement and refuses to guess its text");
    }

    private static Modifying modifyingOf(String methodName) {
        for (Method method : TagRepository.class.getMethods()) {
            if (method.getName().equals(methodName)) {
                Modifying modifying = method.getAnnotation(Modifying.class);
                assertTrue(modifying != null, methodName + " is a write and must be declared @Modifying, the way every"
                        + " guarded write of this application is: " + methodName);
                return modifying;
            }
        }
        throw new AssertionError(methodName + " is not a declared method of TagRepository");
    }

    /** THE FAMILY THIS FILE OWNS, taken rather than inherited. Four statements, one per tag-ROW write, and no fifth
     *  that a later hand can add without moving a number on purpose - the same reason {@code GuardedWriteClearingTest}
     *  pins its own eleven. THE FIFTH GUARDED TAG-SIDE WRITE lives in {@code NoteTagRepository} and is pinned in
     *  {@code theLinkTableCarriesACounterNow...} below, not here: this list is the tag-ROW writes and stays four, because
     *  a link is not a tag row and a row of {@code public.note_tag} is guarded by the repository that owns it. */
    @Test
    void tagRepositoryCarriesExactlyFourGuardedWritesAndTheyAreTheFourTagRowWrites() {
        List<String> found = new ArrayList<>();
        for (Method method : TagRepository.class.getMethods()) {
            if (method.isAnnotationPresent(Modifying.class)) {
                found.add(method.getName());
            }
        }
        java.util.Collections.sort(found);

        assertEquals(List.of("markTagInactive", "recolourTagPair", "renameTagName", "restoreTag"), found,
                "the rename, the recolour, the mark and the restore - and NO delete statement of any kind, because this"
                        + " repository soft-deletes a tag and never purges one");
        for (String name : found) {
            assertTrue(valueOf(name).toUpperCase().startsWith("UPDATE"),
                    name + " is an UPDATE over the mapped Tag, the shape every guarded write of this application uses: "
                            + valueOf(name));
        }
    }

    /** THE GUARD, IN THE WHERE OF EVERY ONE OF THE FOUR, spelled the same way in all four rather than four ways. This
     *  is the half a `save(...)` could not carry and the reason this act moved the writes at all: the number the caller
     *  named travels into the statement's own predicate, so Postgres re-checks it after waiting for a concurrent
     *  writer's lock and the write that raced answers ZERO rows. */
    @Test
    void everyGuardedTagWriteCarriesTheCounterItClaimsTheIdentifierAndTheCallerIntoItsWhere() {
        for (String name : List.of("renameTagName", "recolourTagPair", "markTagInactive", "restoreTag")) {
            String statement = valueOf(name);

            assertTrue(statement.contains("t.id = :tagId"), name + " writes one named row: " + statement);
            assertTrue(statement.contains("t.revision = :expected"), name + " refuses itself when the row moved: "
                    + statement);
            assertTrue(statement.contains("t.ownerId = :caller"), name
                    + " cannot write a tag of another account, so an out-of-scope write is refused by the statement"
                    + " answering zero rows and not by a filter a caller could forget: " + statement);
            assertTrue(statement.contains("t.revision = :next"), name
                    + " raises the counter in the same statement that writes the value, so no write of this table can"
                            + " land a change without moving the number the next write has to name: " + statement);
        }
    }

    /** THE SET LISTS, one per write, because a guarded statement is not bound by a mapping's `updatable = false` and a
     *  column left IN a SET list is an ability a later hand added by accident. A rename moves the word and the counter
     *  and nothing else; a recolour moves BOTH faces as one decision, which is the state
     *  `ck_tag_colour_pair_is_whole` exists to make impossible; the mark moves the flag and the counter and NO LINK and
     *  no row; the restore moves the flag back and the counter and creates nothing. NO statement names
     *  {@code create_date}, which is the shipped behaviour kept rather than an ability gained, for the reason
     *  {@code NoteRepository#editNoteRow} gives. */
    @Test
    void eachGuardedTagWritesSetsTheRulingAndNothingWiderAndNoneOfThemTouchesTheCreationDateOrALink() {
        String rename = valueOf("renameTagName");
        assertTrue(rename.contains("SET t.name = :newName, t.revision = :next"),
                "a rename moves the word and raises the counter, which is the whole of what a rename is for: " + rename);
        assertFalse(rename.contains("colorDay") || rename.contains("colorNight") || rename.contains("t.active"),
                "a rename does not recolour a tag and does not un-mark it: " + rename);

        String recolour = valueOf("recolourTagPair");
        assertTrue(recolour.contains("SET t.colorDay = :colorDay, t.colorNight = :colorNight, t.revision = :next"),
                "both faces in ONE statement, because two statements could leave a row holding one face between them -"
                        + " the half-pair the table's own CHECK refuses, and a pair of writes is the one way this"
                        + " application could still produce it: " + recolour);
        assertFalse(recolour.contains("t.name") || recolour.contains("t.active"),
                "a recolour does not rename a tag and does not mark it: " + recolour);

        String mark = valueOf("markTagInactive");
        assertTrue(mark.contains("SET t.active = FALSE, t.revision = :next"),
                "the mark is the flag, and the app's own word for it is DELETE while the address keeps that word: "
                        + mark);

        String restore = valueOf("restoreTag");
        assertTrue(restore.contains("SET t.active = TRUE, t.revision = :next"),
                "the twin of PATCH /notes/{noteId}/restore and PATCH /notenodes/{nodeId}/restore, and the address the"
                        + " owner's word of 2026-11-10 named: " + restore);

        for (String statement : List.of(rename, recolour, mark, restore)) {
            String upper = statement.toUpperCase();
            assertFalse(upper.contains("DELETE"), "no tag write of this application removes a row: " + statement);
            assertFalse(upper.contains("NOTE_TAG") || upper.contains("NOTE"),
                    "no tag-row write touches a link table, which is the fact a marked tag keeps its chips on its notes"
                            + " through: " + statement);
            assertFalse(statement.contains("createDate"), "the creation date is out of every SET list - the column is"
                    + " marked updatable = false in the mapping and a bulk statement is not bound by that flag, so"
                    + " leaving it out is what keeps the shipped behaviour instead of quietly adding the ability to"
                    + " rewrite a stored date: " + statement);
        }

        assertTrue(mark.contains("t.active = FALSE") && restore.contains("t.active = TRUE"),
                "the two flag halves are two statements and not one statement with a boolean parameter, which is the"
                        + " same split the read side keeps between the picker's list and the marked list");
    }

    /** THE FLAGS THAT KEEP THE ANSWER HONEST, asked of all four and not of one. Every guarded write of this application
     *  LOADS its row first - ownership is judged on the loaded row and the stored counter is read from it - and after a
     *  bulk statement the instance in the persistence context is a copy of the PAST. Without clearing, the read-back
     *  that follows a successful write hands back the tag with the name it used to have and the counter it used to
     *  have, and the screen paints that answer and then names that stale counter on its next write. That is
     *  {@code GuardedWriteClearingTest}'s whole reason for existing, measured here for the four statements that join
     *  the guarded family in this act. */
    @Test
    void everyGuardedTagWriteFlushesAndClearsAroundItself() {
        List<String> offenders = new ArrayList<>();
        for (Method method : TagRepository.class.getMethods()) {
            if (!method.isAnnotationPresent(Modifying.class)) {
                continue;
            }
            Modifying modifying = method.getAnnotation(Modifying.class);
            if (!modifying.clearAutomatically() || !modifying.flushAutomatically()) {
                offenders.add(method.getName() + "(flushAutomatically=" + modifying.flushAutomatically()
                        + ", clearAutomatically=" + modifying.clearAutomatically() + ")");
            }
        }

        assertTrue(offenders.isEmpty(),
                "a guarded bulk write that does not clear what it loaded answers the row as it was BEFORE the write: "
                        + offenders);
        for (String name : List.of("renameTagName", "recolourTagPair", "markTagInactive", "restoreTag")) {
            assertTrue(modifyingOf(name).clearAutomatically(), name + " must clear the copy it loaded");
            assertTrue(modifyingOf(name).flushAutomatically(), name + " must flush what is pending before it runs");
        }
    }

    /** THE TWO NUMBERS ARRIVE AS JAVA NUMBERS. `expected` and `next` are `long` and not read out of the database, which
     *  is what pins this act's stated choice - `TagService` computes `expected + 1` and hands both halves to the
     *  statement - so a test can read the exact number a write will store (service/TagServiceTest pins those VALUES)
     *  and so the counter means the same thing on this table as on `note` and `notenode`. */
    @Test
    void theCounterTravelsAsTwoLongNumbersAndNoStatementInventsTheNextOneItself() throws NoSuchMethodException {
        Method rename = TagRepository.class.getMethod("renameTagName", UUID.class, String.class, long.class,
                long.class, String.class);
        Method recolour = TagRepository.class.getMethod("recolourTagPair", UUID.class, String.class, String.class,
                long.class, long.class, String.class);
        Method mark = TagRepository.class.getMethod("markTagInactive", UUID.class, long.class, long.class,
                String.class);
        Method restore = TagRepository.class.getMethod("restoreTag", UUID.class, long.class, long.class,
                String.class);

        for (Method method : List.of(rename, recolour, mark, restore)) {
            Class<?>[] parameters = method.getParameterTypes();
            int longs = 0;
            for (Class<?> parameter : parameters) {
                if (parameter == long.class) {
                    longs++;
                }
            }
            assertEquals(2, longs, method.getName() + " takes the number it expects and the number it writes, both as"
                    + " a Java long: " + java.util.Arrays.toString(parameters));
            assertEquals(int.class, method.getReturnType(), method.getName()
                    + " answers the ROW COUNT and not the row, which is the only honest thing a bulk statement can"
                            + " answer - zero rows is the refusal, and service/RevisionGuard#wroteNothing is what turns"
                            + " it into this application's 409");
        }

        for (String name : List.of("renameTagName", "recolourTagPair", "markTagInactive", "restoreTag")) {
            String statement = valueOf(name);
            assertFalse(statement.contains("revision + 1") || statement.contains("revision+1"), name
                    + " does not do its own arithmetic in SQL; the next number arrives named from Java: " + statement);
            assertTrue(statement.contains(":next") && statement.contains(":expected"), name
                    + " names both halves of the guard: " + statement);
        }
    }

    /** THE TWO FAMILIES, kept apart by measurement and not by silence. {@code GuardedWriteClearingTest} is re-read as
     *  TEXT (the reading {@code controller/TagControllerTest} and this phase's SQL file test both use, because a rule
     *  copied into a second test is the drift the test exists to catch): it still counts ELEVEN statements over its own
     *  SEVEN named repositories, and it names neither tag repository. If a later hand folds the tag writes into that
     *  file, THIS row goes red and the number has to move on purpose, with the reason written down - which is the whole
     *  of what this row is for.
     *
     *  WHAT THE SAME READING ALSO FOUND, said rather than quietly fixed: that file's committed header says "SEVEN
     *  repository interfaces exist in this package". As of this stop the package holds NINE - the two tag repositories
     *  joined it in stage 1 (2026-11-09) and its list never counted them - so the header is stale about the package
     *  while remaining exact about the eleven statements it guards. It is recorded here and not edited there, because
     *  committed text is not rewritten and that file's rows are green and true as they stand.
     *
     *  WHAT THE SAME READING FOUND A SECOND TIME, on 2026-11-11 and in this file's own red when the marked sync landed:
     *  the width that row pins is pinned TWICE, once as a value in the file that owns it and once HERE as TEXT, and
     *  WP-DB-2 of docs/DB-SECURITY-PLAN.md moved it - `NoteAttachmentLinkRepository` swapped its one bulk DELETE for two
     *  bulk UPDATEs, so the note and folder family moved ELEVEN -> TWELVE (`11 - 1 + 2 = 12`) and the tag side moved by
     *  none of it. The row below therefore KEEPS its name, on the owner's ruling of 2026-11-11 verbatim "1 i" and in the
     *  same idiom this file used for its own stale rows, while its literal moves to the dated constant: a name kept over
     *  a changed number is honest only when the number is re-read out loud instead of quietly widened. */
    @Test
    void theNoteAndFolderFamilyStaysElevenWideAndNeitherTagRepositoryIsInsideIt() {
        String guardFile = read("backend/src/test/java/com/notenode/backend/repository/GuardedWriteClearingTest.java");

        assertTrue(guardFile.contains("GUARDED_WRITES_MEASURED_2026_11_11 = 12"),
                "the committed width of the note and folder family stands unchanged at eleven - this act added four"
                        + " guarded writes and moved that number by none of them. WHAT FOLLOWS IS THE MEASURED MOVEMENT"
                        + " OF 2026-11-11, said here rather than left in a diff: the constant this row reads is now dated"
                        + " 2026-11-11 and answers TWELVE, because the marked sync replaced that repository's one bulk"
                        + " DELETE with two bulk UPDATEs (`11 - 1 + 2 = 12`) in the file that owns the number, and this"
                        + " row moved with it in the same act or the suite would have gone red for a reason that has"
                        + " nothing to do with tags");
        assertFalse(guardFile.contains("TagRepository.class"),
                "the tag writes are NOT inside that family's list, which is why its count did not move and why the four"
                        + " statements of this act are guarded by this file instead");
        assertTrue(guardFile.contains("NoteRepository.class") && guardFile.contains("NoteNodeRepository.class"),
                "and that family still guards the two tables it was written for");

        List<Class<?>> repositories = new ArrayList<>();
        repositories.add(NoteRepository.class);
        repositories.add(NoteNodeRepository.class);
        repositories.add(NoteAttachmentLinkRepository.class);
        repositories.add(NoteAttachmentRepository.class);
        repositories.add(NoteHistoryRepository.class);
        repositories.add(NoteNodeHistoryRepository.class);
        repositories.add(NoteRestoreRepository.class);
        repositories.add(TagRepository.class);
        repositories.add(NoteTagRepository.class);

        int bulkWritesInPackages = 0;
        for (Class<?> repository : repositories) {
            for (Method method : repository.getMethods()) {
                if (method.isAnnotationPresent(Modifying.class)) {
                    bulkWritesInPackages++;
                }
            }
        }
        assertEquals(12 + 6, bulkWritesInPackages, "eleven note and folder writes, SIX tag-side writes (four over"
                + " public.tag, two over public.note_tag), NINE repository interfaces in this package and SEVENTEEN"
                + " guarded bulk statements across them - read off the shipped annotations, so neither family can gain a"
                + " statement in the other's file unnoticed. RE-POINTED 2026-11-10 (`P8` STAGE D): the tag side moved from"
                + " four to five when the guarded detach of docs/P8-PLAN.md section 63 landed, and the note and folder"
                + " side did not move at all. RE-POINTED AGAIN THE SAME DAY (`P8` STAGE E, the owner's word verbatim:"
                + " \"4. Align with notes/nodes\"): the link repository gained its SECOND guarded statement"
                + " `reviveLinkOfNoteAndTag`, so the tag side moved from five to six and the eleven of the note and"
                + " folder family moved by none of it - which is the whole reason this row exists and reads the"
                + " annotations instead of trusting either family's header. RE-POINTED A THIRD TIME ON 2026-11-11 (WP-DB-2"
                + " of docs/DB-SECURITY-PLAN.md, the owner's count ruling TWELVE): the ELEVEN of the note and folder family"
                + " moved at last, to TWELVE, because the marked form of `public.note_attachment` swapped that repository's"
                + " one bulk DELETE for two bulk UPDATEs - the blanket mark of a note's whole link set and the revive of"
                + " the pairs its text still names - while the SIX tag-side writes stood exactly where stage E left them."
                + " TWELVE + SIX = EIGHTEEN guarded bulk statements over NINE repositories, and the split this row exists"
                + " to guard held: the tag writes are still not inside the other file's list");
    }

    /** THE LINK TABLE CARRIES ITS COUNTER NOW, AND ITS DETACH IS GUARDED WHILE ITS ATTACH IS NOT (RE-POINTED 2026-11-10
     *  BY `P8` STAGE D; the row that stood here read "THE LINK WRITE IS STILL UNGUARDED, pinned as an open question", and
     *  every sentence of it was true of the stage it was written in - {@code p8_32} really did add its column to
     *  {@code public.tag} and to no other table, and {@code NoteTagRepository} really did declare no {@code @Modifying}
     *  statement. The owner's word of 2026-11-10 on the note_tag counter, then "Follow recommendation" on the shape
     *  docs/P8-PLAN.md section 62 named, closed the half that row named as open. WHAT IS PINNED BELOW is the shipped
     *  shape read off annotations and out of the applied texts, and WHAT IS NOT is said after it: the attach is still a
     *  {@code save}, because a row that does not exist has no counter to name, and that asymmetry is the ruling and not an
     *  omission waiting to be fixed.)
     *
     *  THE NAME OF THIS ROW STANDS AS IT WAS COMMITTED, AND THE HALF ITS TITLE CLAIMS IS STILL TRUE OF THE CASE IT WAS
     *  WRITTEN FOR: an attach of a pair nobody has EVER attached is still a `save`, because a row that does not exist
     *  has no counter for anybody to name. WHAT JOINED IT (`P8` STAGE E) is the other case - a pair this note detached
     *  before is a MARKED row, and a marked row has a counter - and that attach is now guarded by `reviveLinkOfNoteAndTag`.
     *  So the row's title reads as the ruling on the FIRST attach and its body now pins TWO statements, and the name was
     *  kept rather than re-cut because the asymmetry it names (create vs. restore) is still the shipped shape. THE TWO
     *  PINS THAT NAMED THE DETACH A DELETE are re-pointed below and the sentences they carried stand beside them as the
     *  record of the stage they were true in.) */
    @Test
    void theLinkTableCarriesACounterNowAndItsDetachIsGuardedWhileItsAttachIsNot() throws NoSuchMethodException, NoSuchFieldException {
        List<String> linkColumns = new ArrayList<>();
        for (java.lang.reflect.Field field : NoteTag.class.getDeclaredFields()) {
            if (!field.isSynthetic() && !java.lang.reflect.Modifier.isStatic(field.getModifiers())) {
                linkColumns.add(field.getName());
            }
        }
        assertEquals(List.of("noteId", "tagId", "revision", "active"), linkColumns,
                "the pair IS the row and the counter is the field a write names - which is why GET /tags/ofNotes answers"
                        + " a number a screen can name back and why a detach can be refused for its view of the link."
                        + " RE-POINTED 2026-11-10 (`P8` STAGE E): the list gained a FOURTH field, the flag the same"
                        + " ruling gave the other four tables of this application - and it is the FOURTH field of the"
                        + " row and NOT half of its identity, which `model/TagNoteTagAndTheirKeyAreEqual...` pins on the"
                        + " other side of this suite and this row pins by ORDER: " + linkColumns);

        List<String> linkBulkWrites = new ArrayList<>();
        for (Method method : NoteTagRepository.class.getMethods()) {
            if (method.isAnnotationPresent(Modifying.class)) {
                linkBulkWrites.add(method.getName());
            }
        }
        // THE SORT IS NEW BECAUSE THE LIST IS: one element sorted itself by accident, two do not, and an order this row
        // did not ask for is an order a later hand could change without moving a number.
        java.util.Collections.sort(linkBulkWrites);
        assertEquals(List.of("detachLinkOfNoteAndTag", "reviveLinkOfNoteAndTag"), linkBulkWrites,
                "ONE guarded statement, and it is the detach: the link write that has a row in front of it. The attach"
                        + " is still a save, and the repository declares no second statement for it -- THE SENTENCE"
                        + " ABOVE STANDS AS THE RECORD OF THE STAGE IT WAS WRITTEN IN (`P8` STAGE D). STAGE E ADDED THE"
                        + " SECOND STATEMENT THIS SENTENCE SAID WOULD NOT BE THERE: a MARKED link is a row in front of"
                        + " an attach, and `reviveLinkOfNoteAndTag` is that attach's guarded write, so this list is TWO"
                        + " and the attach of a pair nobody ever attached is still the half that stays a save: "
                        + linkBulkWrites);

        String detach = null;
        for (Method method : NoteTagRepository.class.getMethods()) {
            if (method.getName().equals("detachLinkOfNoteAndTag")) {
                Query query = method.getAnnotation(Query.class);
                assertTrue(query != null, "the detach must be a declared @Query, the way every guarded write of this"
                        + " application is");
                detach = query.value();
            }
        }
        assertNotNull(detach, "the guarded detach is not a declared method of NoteTagRepository");
        // THE SENTENCE THIS PIN CARRIED, KEPT HERE AS THE RECORD OF ITS STAGE and no longer asserted: "a DELETE and not
        // an UPDATE - the only guarded write of this application that removes a row, because a link row is not
        // soft-deleted, it is undone". It was true of the statement `P8` STAGE D shipped, and the owner's word "4. Align
        // with notes/nodes" is what closed the difference it named.
        assertTrue(detach.toUpperCase(Locale.ROOT).startsWith("UPDATE"),
                "an UPDATE and not a DELETE, which makes this the FIFTH guarded write of this application and the twin"
                        + " of `NoteRepository#markNoteInactive` and `TagRepository#markTagInactive` rather than the odd"
                        + " one out: a detach is the soft delete of a link now, and the row it marks is the row a later"
                        + " attach has to revive: " + detach);
        assertTrue(detach.contains("nt.noteId = :noteId") && detach.contains("nt.tagId = :tagId"),
                "both halves of the pair in its WHERE, because the pair is the primary key the row is reached by: "
                        + detach);
        assertTrue(detach.contains("nt.revision = :expected"),
                "and the counter the caller named, spelled the same way `TagRepository`'s four and `NoteRepository`'s"
                        + " eleven spell it: " + detach);
        // THE SENTENCE THIS PIN CARRIED, KEPT HERE AS THE RECORD OF ITS STAGE and no longer asserted: "no SET list,
        // which is the difference from every other guarded write here and the reason a link's counter cannot outlive
        // its row". That difference was the finding docs/P8-PLAN.md sections 63 and 66 named, and `model/NoteTag`'s
        // paragraph "WHAT THIS COUNTER CANNOT DO" spelled the hole it left. Stage E gave this write a row to stamp.
        assertTrue(detach.contains("SET nt.active = FALSE, nt.revision = :next"),
                "the flag to FALSE AND the counter raised in the SAME statement, spelled the way `markTagInactive` and"
                        + " `markNoteInactive` spell it - which is the half that lets a detached pair KEEP the number its"
                        + " next write has to name, instead of losing it with the row: " + detach);
        assertTrue(detach.contains("nt.active = TRUE"),
                "AND the link is still live, so a link somebody else marked first is answered ZERO rows and refused as"
                        + " stale rather than answered a second \"written\" for a link somebody else already took off: "
                        + detach);
        assertFalse(detach.contains(":caller"),
                "no owner predicate, and that is the shipped ruling rather than a gap: a `note_tag` row carries no"
                        + " owner_id, so the ownership of a detach is judged in the service from the note and the tag it"
                        + " joins, exactly as `findLinksOfNotes` judges a chip read from the tag side");

        Modifying flags = null;
        for (Method method : NoteTagRepository.class.getMethods()) {
            if (method.getName().equals("detachLinkOfNoteAndTag")) {
                flags = method.getAnnotation(Modifying.class);
            }
        }
        assertNotNull(flags, "the detach is a write and must be declared @Modifying");
        assertTrue(flags.flushAutomatically(), "flushAutomatically, the standing ruling on every @Modifying statement of"
                + " this application since 2026-10-31, which GuardedWriteClearingTest pins for eleven and this row pins"
                + " for this one");
        assertTrue(flags.clearAutomatically(), "clearAutomatically, so no stale managed copy of a removed link survives"
                + " the write - the reason an attach afterwards can hand back a freshly built NoteTag");

        // THE REVIVE GETS ITS OWN PINS, because a second guarded statement that is not pinned is exactly the drift this
        // file was written to catch (2026-11-10, `P8` STAGE E).
        String revive = null;
        Method reviveMethod = null;
        for (Method method : NoteTagRepository.class.getMethods()) {
            if (method.getName().equals("reviveLinkOfNoteAndTag")) {
                Query query = method.getAnnotation(Query.class);
                assertTrue(query != null, "the revive must be a declared @Query, the way every guarded write of this"
                        + " application is");
                revive = query.value();
                reviveMethod = method;
            }
        }
        assertNotNull(revive, "the guarded revive is not a declared method of NoteTagRepository");
        assertTrue(revive.toUpperCase(Locale.ROOT).startsWith("UPDATE"),
                "a REVIVE IS A RESTORE AND NOT AN INSERT: the twin of `TagRepository#restoreTag` and of"
                        + " `NoteRepository#restoreNoteRow`, which is what his word \"4. Align with notes/nodes\" asked"
                        + " for and what closes the finding section 66 named - a re-attached pair keeps the counter it"
                        + " raised when it was detached: " + revive);
        assertTrue(revive.contains("SET nt.active = TRUE, nt.revision = :next"),
                "BOTH halves travel in the SET list: the flag is what draws the chip again and the counter is what makes"
                        + " the next detach name a number this write produced - the same pairing `restoreTag` spells for"
                        + " a tag row: " + revive);
        assertTrue(revive.contains("nt.noteId = :noteId") && revive.contains("nt.tagId = :tagId"),
                "the pair in its WHERE, reached by the identity the table owns: " + revive);
        assertTrue(revive.contains("nt.revision = :expected"),
                "and the counter the SERVICE read a moment ago - not one the caller supplied, because an attach is a"
                        + " create ask and `dto/TagNameRequest` names no number: " + revive);
        assertTrue(revive.contains("nt.active = FALSE"),
                "AND the link is MARKED, which is what keeps this statement and the detach above from being made to do"
                        + " each other's work: a revive asked of a live link answers ZERO rows instead of stamping a"
                        + " second counter onto a row nobody hid: " + revive);
        assertFalse(revive.contains(":caller"),
                "no owner predicate, the same shipped ruling the detach above carries: a `note_tag` row carries no"
                        + " owner_id, and the ownership of a revive is judged in the service from the note and the tag it"
                        + " joins: " + revive);
        assertFalse(revive.contains("revision + 1") || revive.contains("revision+1"),
                "no SQL-side arithmetic: the next number arrives named from Java, `TagService#addTagToNote` computing"
                        + " `expected + 1` where a test can read it: " + revive);

        assertEquals(int.class, reviveMethod.getReturnType(),
                "it answers the ROW COUNT and not the row, which is the only honest thing a bulk statement can answer -"
                        + " zero rows is `RevisionGuard#wroteNothing`, and `service/TagServiceTest` pins the refusal"
                        + " that reads it");
        Class<?>[] reviveParameters = reviveMethod.getParameterTypes();
        int reviveLongs = 0;
        for (Class<?> parameter : reviveParameters) {
            if (parameter == long.class) {
                reviveLongs++;
            }
        }
        assertEquals(2, reviveLongs,
                "the number it expects and the number it writes, both as Java longs, the same shape as the detach above"
                        + " and the four tag-row writes this file was written for: "
                        + java.util.Arrays.toString(reviveParameters));
        assertNotNull(reviveMethod.getAnnotation(Modifying.class),
                "the revive is a write and must be declared @Modifying");
        assertTrue(reviveMethod.getAnnotation(Modifying.class).flushAutomatically(),
                "flushAutomatically, the standing ruling on every @Modifying statement of this application since"
                        + " 2026-10-31, now pinned for SIX tag-side statements and not for five");
        assertTrue(reviveMethod.getAnnotation(Modifying.class).clearAutomatically(),
                "clearAutomatically, so the read-back that follows a successful revive cannot answer the marked row as"
                        + " it was BEFORE the write");

        String tagCounter = read("setup/sql/p8_32_revisionOnTags.SQL");
        assertTrue(tagCounter.contains("ALTER TABLE IF EXISTS public.tag")
                        && tagCounter.contains("ADD COLUMN IF NOT EXISTS revision"),
                "the third applied file gives the counter to the tag table");
        String linkCounter = read("setup/sql/p8_33_revisionOnNoteTag.SQL");
        assertTrue(linkCounter.contains("ALTER TABLE IF EXISTS public.note_tag")
                        && linkCounter.contains("ADD COLUMN IF NOT EXISTS revision"),
                "and the fourth gives it to the link table, which is the applied fact this row used to name as missing"
                        + " (docs/P8-PLAN.md section 62, the owner's own verification answering 3 link rows at 0)");
        assertNotNull(valueOf("restoreTag"), "and the tag restore that counter makes possible is still the statement this"
                + " file was written for - TAG_ID " + TAG_ID + " is a fixture identifier of this suite and no real row");
    }

    /** A shipped file, read as TEXT by walking up from the directory the build runs in - the same reading
     *  {@code model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest} and {@code controller/TagControllerTest}
     *  take. A copy of another file's rule typed into this one is the drift this row exists to catch. */
    private static String read(String relative) {
        Path target = Path.of(relative);
        Path start = Path.of(System.getProperty("user.dir")).toAbsolutePath();
        for (Path directory = start; directory != null; directory = directory.getParent()) {
            Path candidate = directory.resolve(target);
            if (Files.isRegularFile(candidate)) {
                try {
                    return Files.readString(candidate, StandardCharsets.UTF_8);
                } catch (IOException unreadable) {
                    throw new AssertionError(relative + " could not be read at " + candidate, unreadable);
                }
            }
        }
        throw new AssertionError(relative + " was not found by walking up from " + start
                + " - this row reads the shipped file and refuses to guess what it says");
    }
}
