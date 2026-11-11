package com.notenode.backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Modifying;

/*
 * WHY THIS FILE EXISTS (2026-10-31, docs/P5-PLAN.md section 5, "A successful note rename ANSWERS with the row as it was
 * BEFORE that rename", your word "i" for the smallest fix). Every guarded write of this application's tables is ONE bulk
 * statement - `@Modifying` over an `@Query("UPDATE …")` - and every one of them LOADS the row first, to read the counter
 * `RevisionGuard` compares. After a bulk statement Hibernate leaves that loaded instance alone: it is a copy of the past.
 * Without `clearAutomatically` the `findById` that follows a successful write hands back that old copy, so the 200 body
 * carries the title the write had just replaced, the counter from before it and the previous write's stamps. That is not
 * a cosmetic answer: the browser read it three times on 2026-10-31 and read its consequence once - the application's own
 * NEXT write on that row claimed the stale counter the answer had left in the model and was refused 409 by the write it
 * had just done.
 *
 * THE FACT THAT MADE THIS A ONE-LINE FIX AND NOT A DESIGN: `NoteRepository`'s own comment on `editNoteRow` already names
 * both the quirk and the cure - "after a bulk statement the loaded instance is a copy of the PAST: without clearing, the
 * `findById` that follows a successful write hands back that old copy … and clearing is what removes it here" - and
 * every guarded statement of both tables carried both flags EXCEPT `NoteRepository#renameNoteTitle`, which carried a bare
 * `@Modifying` while its own twin `NoteNodeRepository#renameNodeTitle` had the cure. This repository believed the quirk
 * was gone. It was not, on one statement, and no mocked row could see it: every repository in `src/test` is a MOCK (the
 * header of `NativeReadProjectionTest` says so, and there is no `@SpringBootTest` or `@DataJpaTest` anywhere in this
 * suite), so a mock answers whatever the second `findById` is stubbed to answer and never touches a persistence context.
 * This file is the guard that would have caught the shape, in the same idiom `NativeReadProjectionTest` uses for a
 * projection: read the fact out of the shipped code, and refuse a drift.
 *
 * WHAT THIS CAN PROVE: that every `@Modifying` statement this application declares names both
 * `flushAutomatically = true` and `clearAutomatically = true`, read off the annotation the framework itself acts on -
 * and that the family is ELEVEN statements wide today, so a twelfth cannot be added without moving a number on purpose.
 * WHAT IT CANNOT PROVE: that the answer body a caller then receives describes the row the statement wrote. That is a
 * fact about Hibernate and a live stack, and it is read live - `C:/msys64/tmp/p5_r118_renameanswer.py`, reported in
 * section 0 of docs/P5-PLAN.md. A green row here plus a stale answer on the wire would mean the guard is reading the
 * wrong thing, and the live reading is what would say so.
 *
 * WHAT MOVED IN THIS FILE ON THE ACT OF 2026-11-11 (WP-DB-2 of docs/DB-SECURITY-PLAN.md, the owner's word `T1` and his
 * count ruling TWELVE), said in NEW text while every sentence above stands as the claim of the stage it was written in.
 * `NoteAttachmentLinkRepository` no longer declares the one bulk DELETE this file counted for it: the marked form of
 * `public.note_attachment` marks the note's links instead of removing them, so that statement left and TWO bulk UPDATEs
 * arrived (`deactivateAllForNote`, `reactivateNamedForNote`), both carrying both flags, and the family of guarded writes
 * became TWELVE. The width this header pins at ELEVEN is therefore the width of 2026-10-31, and the constant below
 * carries the day it was re-read - which is the mechanism this file was written for: a wider family has to move a named
 * number on purpose, and it did. The row named `theGuardedWriteFamilyIsElevenStatementsWide` KEEPS its name for the same
 * reason `repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest` keeps its own row names: the row still
 * pins the width, only the width moved. And this number lives in TWO files - one as a value, once as TEXT in that other
 * file's row - so the act that moves it moves both, which is said here because a hand that moves one and not the other
 * reads a red row about tags and finds a changed link repository.
 */
class GuardedWriteClearingTest {

    /**
     * THE FAMILY, read out rather than assumed. SEVEN repository interfaces exist in this package; three of them declare
     * a guarded bulk write (`NoteRepository` 6 - rename, whole-row edit, version restore, marking delete, un-marking
     * restore, parent move; `NoteNodeRepository` 4 - rename, marking delete, un-marking restore, parent move;
     * `NoteAttachmentLinkRepository` 1 - the link wipe a note's own save does). The other four declare none.
     *
     * WHAT THAT COUNT BECAME ON 2026-11-11, in NEW text while the numbers above stand as the claim of their own stage:
     * the link repository declares TWO guarded statements since the marked sync of docs/DB-SECURITY-PLAN.md - the blanket
     * mark of one note's whole link set, and the revive of the pairs its text still names - so its 1 became 2 and the
     * family became TWELVE. "SEVEN repository interfaces exist in this package" is still exactly true of the SEVEN named
     * below and stale about the package, which has held NINE since the two tag repositories joined it on 2026-11-09; that
     * is recorded in the sibling file's own words and this file has never counted them, so the two families stay apart.
     */
    private static final Class<?>[] REPOSITORIES = {
        NoteRepository.class,
        NoteNodeRepository.class,
        NoteAttachmentLinkRepository.class,
        NoteAttachmentRepository.class,
        NoteHistoryRepository.class,
        NoteNodeHistoryRepository.class,
        NoteRestoreRepository.class,
    };

    /**
     * THE WIDTH, AND THE DAY IT WAS READ. It read `GUARDED_WRITES_MEASURED_2026_10_31 = 11` until 2026-11-11 and the
     * name carried its own measurement date on purpose: a guard's number is a dated reading, not a taste, so the honest
     * move when the reading changes is a NEW name with a NEW date and the arithmetic written where a later hand cannot
     * miss it. This act made it: 11 - 1 (the link repository's one bulk DELETE left) + 2 (the mark and the revive
     * arrived) = 12, and the insert stayed `saveAll` over a computed remainder, which adds no guarded statement at all.
     * The sibling row in `repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest` reads THIS line as
     * text and moved in the same act, on the owner's word.
     */
    private static final int GUARDED_WRITES_MEASURED_2026_11_11 = 12;

    private static List<Method> modifyingMethods() {
        List<Method> found = new ArrayList<>();
        for (Class<?> repository : REPOSITORIES) {
            for (Method method : repository.getMethods()) {
                if (method.isAnnotationPresent(Modifying.class)) {
                    found.add(method);
                }
            }
        }
        return found;
    }

    /** THE PIN THAT WOULD HAVE CAUGHT THE DEFECT: no guarded write of this application may leave its own loaded copy in
     *  the persistence context. One offender and this row names it by name. */
    @Test
    void everyGuardedBulkWriteClearsAndFlushesAroundItself() {
        List<String> offenders = new ArrayList<>();
        for (Method method : modifyingMethods()) {
            Modifying modifying = method.getAnnotation(Modifying.class);
            if (!modifying.clearAutomatically() || !modifying.flushAutomatically()) {
                offenders.add(method.getDeclaringClass().getSimpleName() + "#" + method.getName()
                        + "(flushAutomatically=" + modifying.flushAutomatically()
                        + ", clearAutomatically=" + modifying.clearAutomatically() + ")");
            }
        }

        assertTrue(offenders.isEmpty(),
                "a guarded bulk write that does not clear what it loaded answers the row as it was BEFORE the write: "
                        + offenders);
    }

    /** THE WIDTH, pinned so that the family cannot grow sideways. A twelfth guarded write must move this number on
     *  purpose, and moving it means reading what the new statement does to the row it writes. SINCE 2026-11-11 the
     *  twelfth HAS moved it, and what this row now refuses is a THIRTEENTH statement arriving unnamed: the width it
     *  answers against is the dated constant above, and this row's name keeps the ELEVEN of the stage that wrote it. */
    @Test
    void theGuardedWriteFamilyIsElevenStatementsWide() {
        assertEquals(GUARDED_WRITES_MEASURED_2026_11_11, modifyingMethods().size(),
                "the family of @Modifying statements moved - re-read what each one loads before it writes, and read the"
                        + " dated constant above (TWELVE since 2026-11-11, ELEVEN before it)");
    }

    /** THE STATEMENT THIS FIX REACHED, named and not inferred. `renameNoteTitle` is the note rename whose 200 the
     *  browser read three times carrying the pre-rename title, counter and stamps; it is the one statement of the two
     *  table repositories that carried a bare `@Modifying` until 2026-10-31. */
    @Test
    void theNoteRenameIsInsideTheRuleItWasMissingFrom() throws NoSuchMethodException {
        Method rename = NoteRepository.class.getMethod("renameNoteTitle", java.util.UUID.class, String.class,
                String.class, java.time.OffsetDateTime.class, long.class, long.class, String.class);
        Modifying modifying = rename.getAnnotation(Modifying.class);

        assertTrue(modifying.clearAutomatically(),
                "the note rename must clear the copy it loaded, or its answer names the title it just replaced");
        assertTrue(modifying.flushAutomatically(),
                "and it must flush what is pending before the guarded statement runs");
    }
}
