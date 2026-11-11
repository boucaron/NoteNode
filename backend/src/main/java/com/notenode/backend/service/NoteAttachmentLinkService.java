package com.notenode.backend.service;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.notenode.backend.model.NoteAttachmentLink;
import com.notenode.backend.repository.NoteAttachmentLinkRepository;

/**
 * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the ONE place in this application that decides which file
 * belongs to which note, and therefore the only writer of `public.note_attachment`.
 *
 * WHY THE SERVER AND WHY THE NOTE SAVE, which is the answer to question 2 of the six this row asked for and which the
 * code forced rather than chose. Three measured facts about this stack, read out of these files on 2026-10-30:
 *  1. The editor's upload is NOT a request this application composes. `frontend/notenode-app/src/features/editor/
 *     vditorConfig.ts` hands Vditor `UPLOAD_URL = '/api/attachments/upload'` and Vditor posts it itself, one field
 *     named `file`, with NO note identifier in the request and no note identifier available to put in one. A link
 *     written "at upload" would be a link written about a note the upload cannot name.
 *  2. For a NEW note there is no note row yet at upload time: the row is created by `POST /notes` at the Save
 *     (`NoteService.createNote`), and only after that answer does the editor use `PATCH /notes/{id}`. The upload
 *     therefore happens before the thing it would have to point at.
 *  3. The link is TEXT. Both insert paths - `uploadSuccess` inserting `markdownLinkFor(...)` and
 *     `useAttachments.insertDialogAttachment` writing the same literal - put `![name](/api/attachments/download/<sha>)`
 *     into the editor, and the editor's content is what every save carries whole (`NoteWriteRequest.content`,
 *     `NoteService.updateNote` writing title, content, parent and active in one guarded statement). Text can be
 *     copied, pasted, cut, duplicated and moved between notes - your own note on this: "of course this is not that
 *     simple, because the user can copy/paste the markdown".
 * So the only moment the pair is knowable is the note save, and the only party that can know it for every note is the
 * server reading the text it is being given. The browser is not asked to declare links and no new request is added for
 * it: a save already carries everything the pair needs.
 *
 * WHY A FULL RE-SYNC AND NOT AN ADD-ONLY LIST (the ruling this method exists on). A note's link set is rewritten from
 * its content at every save: links present are written, links the text no longer carries are removed, and no file row
 * is touched. An add-only list would leave a link naming a note that stopped mentioning the file, which is a lie about
 * data the user can see on their own screen - and a lie of exactly the kind the list filter would then answer. The
 * file itself is never touched by any of this: your answer 3 was (a), "the link is still available because it can be
 * reused in other notes", and item 22's measured fact still stands - marking a note or a folder marks NOTHING ELSE.
 *
 * WHY A LINK NAMING A FILE ITS OWN ACCOUNT CANNOT SEE IS SKIPPED AND NOT REFUSED (the ruling, stated before it was
 * written, and carried through ASK 10 commit 5 rather than changed by it). Markdown travels between notes, between
 * applications and between databases by copy and paste. A note whose text carries `/api/attachments/download/<64 hex>` for
 * a file this database has never heard of is not a broken save: the text is the user's and the file simply is not here.
 * Since commit 5 the same is true of a file ANOTHER ACCOUNT holds - the pairing read asks "I have this file", so a hash
 * the note's own owner has no row for lands in the same bucket. Refusing the save would make a note unsavable because of
 * a picture, and writing the link row would name a file the link's own owner cannot see (and, before ruling A10 dropped
 * `fk_note_attachment_signature`, would have been stopped by the foreign key `p5_18_attachmentLinksOnNotes.SQL` puts on
 * `notenode_attachments` - the named loss of that ruling, said again in `repository/NoteAttachmentRepository`). So the link
 * is passed over, LOUDLY - a warn line naming the hash and the note - and the save goes through. The same rule is written
 * in the backfill of that file as a join, so the two places agree.
 *
 * WHY NO TRANSACTION OF ITS OWN BEYOND JOINING ONE: `@Transactional` here means "join the caller's", and every caller
 * is a note write. A link set written outside the transaction that wrote its note is a set that can disagree with the
 * note it describes - a note written and links not written, or links written for a note whose guarded write refused.
 * THE THREE CALLERS, named because this commit changed all three and an older sentence in this header said there were
 * two: ~~`NoteService.createNote` and `NoteService.updateNote` are the only callers~~ - `NoteVersionRestoreService
 * #restoreVersion` has been a third since its own rung, and it re-pairs on the text the ROW carries. All three are
 * `@Transactional`, all three call this AFTER the note row's own write has succeeded, and all three now hand in the
 * login they had already required for that write.
 */
@Service
public class NoteAttachmentLinkService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteAttachmentLinkService.class);

    /**
     * THE LINK SPELLING, one pattern and no guessing.
     *
     * `(?<![0-9A-Za-z._/-])` in front of it - the slash has to be the START of a path and not the middle of one. This
     * rule was written after a red, not before it: the first version of this pattern matched
     * `](./attachments/download/<64 hex>)` and `https://example.com/attachments/download/<64 hex>` as links of this
     * application, and neither is. A leading slash that follows a letter, a digit, a dot, an underscore or another slash
     * is a path inside somebody else's URL or a relative path of the page's own - and this application pairs its notes
     * with the files ITS download path serves, which is what a leading slash at the root means. The real spellings this
     * application writes - `](/api/attachments/download/<sha>)` from `markdownLinkFor` and `insertDialogAttachment`, and
     * the 7 links read out of the live note rows on 2026-10-30 - all follow `]`, `(` or a space, and none of them is
     * refused by this lookbehind.
     *
     * `(?:api/)?` - the proxy prefix is OPTIONAL. It is in the stored text because that text is a path the BROWSER will
     * later request through Vite, not a path this application requests (gotcha G44: `scripts/shapes.sh` never sees
     * `/api/...`), and a hand-written `/attachments/download/<sha>` names the same file. Both spellings mean one link.
     *
     * `{64}` with the `(?![0-9a-fA-F])` behind it - EXACTLY 64 hex characters, and a run of 65 is not a link of 64 plus
     * one stray character. 64 is the width `notenode_attachments.sha256_signature` has and the width
     * `HexFormat.of().formatHex(...)` of a SHA-256 produces, in `NoteAttachmentController`.
     *
     * `toLowerCase()` afterwards, because the hash the database stores is lower-case hex and `sha256_signature` is a
     * plain varchar: a comparison against an upper-cased copy of the same hash finds nothing, and a link row written
     * with one would name a file the foreign key cannot find.
     *
     * Everything else is left exactly as the text it is - external URLs, relative paths, bare filenames, a markdown
     * image whose target is not this application's download path. Nothing in this method rewrites note content, ever;
     * it only reads it.
     */
    private static final Pattern LINK_PATTERN = Pattern.compile(
            "(?<![0-9A-Za-z._/-])/(?:api/)?attachments/download/([0-9a-fA-F]{64})(?![0-9a-fA-F])");

    private final NoteAttachmentLinkRepository linkRepository;
    private final NoteAttachmentService attachmentService;

    public NoteAttachmentLinkService(NoteAttachmentLinkRepository linkRepository,
            NoteAttachmentService attachmentService) {
        this.linkRepository = linkRepository;
        this.attachmentService = attachmentService;
    }

    /** What one sync did, as three numbers a test can read instead of a database the test does not have. */
    public record SyncResult(int removed, int written, int skipped) {

        /** The one result a note with no attachment link in its text produces. */
        public static SyncResult nothing() {
            return new SyncResult(0, 0, 0);
        }
    }

    /**
     * The file hashes one note's text names, lower-cased, de-duplicated, in the order they first appear.
     *
     * A note that mentions the same file twice gets ONE pair, because the primary key of `note_attachment` is the pair
     * and a second row of it is the same fact written twice. The order is kept because the warn line below names the
     * hashes it skipped, and a reader of a log line should meet them in the order they met the user.
     *
     * A null content - which `NoteWriteRequest` allows, since `content` carries no annotation of its own - answers the
     * empty set rather than throwing.
     */
    public static Set<String> signaturesOf(String content) {
        Set<String> signatures = new LinkedHashSet<>();
        if (content == null) {
            return signatures;
        }

        Matcher matcher = LINK_PATTERN.matcher(content);
        while (matcher.find()) {
            signatures.add(matcher.group(1).toLowerCase());
        }

        return signatures;
    }

    /**
     * Rewrite one note's link set from the text that note now carries.
     *
     * P5.1 ASK 10 COMMIT 5 (2026-11-02, docs/P5.1-PLAN.md section 24 item 3, your ruling "It should be I have this
     * file"): THE PAIRING IS NOW MADE FOR AN ACCOUNT. The caller travels to `NoteAttachmentService#findExistingSignatures`,
     * which asks the file table "does THIS account hold a row for these bytes" instead of "does ANY account hold them",
     * and the consequence is the one ruling A3 opens: a link naming a hash the CALLER has no row for - another account's
     * file, or nobody's - is skipped and logged, and the save still goes through. THAT IS NOT A NEW RULE, which is why it
     * is stated before the sentence changes: row 7's ruling already refuses to refuse a save because of a picture, and a
     * file another account holds is simply a file THIS note's owner cannot use - it would be a link row pointing at a file
     * row the link's own owner cannot see, which is what the list filter would answer as no rows and the download as 403.
     * THE WARN SENTENCE MOVED WITH IT, named as a reversal rather than slipped: it used to say the database "does not
     * have" that file, which stopped being true the moment the read became scoped - another account CAN hold those bytes
     * and this note is still not allowed to pair with them.
     *
     * WHY THE CALLER TRAVELS IN AND IS NOT READ FROM THE NOTE ROW: the three callers of this method each already hold the
     * login the credentials named - `NoteService#createNote` and `NoteService#updateNote` after their own
     * `CallerLogin.requireName`, `NoteVersionRestoreService#restoreVersion` after its own - and the row this method pairs
     * was just written with that login as its owner. Reading the owner back out of the row would be a second source of the
     * same fact, and a note whose owner column disagrees with the credentials that wrote it is a bug this method would
     * then hide rather than show.
     *
     * WHAT THE MARKED SYNC OF 2026-11-11 CHANGED HERE, and WHAT IT DID NOT, said in new text while every sentence above
     * stands as the claim of the stage it was written in. The shipped sync was TWO statements -- `deleteAllForNote` here,
     * then `saveAll` over everything the text names. It is now THREE: read the note's own row set, mark all of it, then
     * revive the pairs the text still names and insert only the pairs that are new. The owner's ruling it implements is
     * `T1` (a pairing that stops is MARKED and KEPT, never removed) and the count ruling is TWELVE (two bulk UPDATEs
     * arrive, the one bulk DELETE leaves, the insert stays `saveAll` over a computed remainder and adds no `@Modifying`
     * statement). WHAT DID NOT MOVE: the order of this method inside the note's write, the warn-and-skip behaviour for a
     * hash the caller's own account cannot name, the "note saved anyway" promise, and both bulk flags on both statements.
     *
     * THE THREE NUMBERS OF `SyncResult` KEEP THEIR NAMES AND CHANGE THEIR MEANING, which is said here because a name that
     * survives a redefinition is how a later hand is misled. `removed` is now the links this note WAS carrying actively and
     * is not any more -- computed from the read of the note's own rows, not taken from a statement's row count. `written`
     * is the pairs the table had to CHANGE to make this note's text true: newly written pairs PLUS pairs REVIVED from a
     * mark -- and a pair that was already active and stays active counts as neither, because "written" that counts
     * unchanged rows is a number no test can use. `skipped` is unchanged. WHY `removed` COULD BE A STATEMENT'S COUNT
     * BEFORE AND CANNOT BE NOW: with 0 marked rows in the table, "delete this note's links" reported exactly the links it
     * took off; under `T1` the table keeps marked rows forever, so a blanket mark reports rows it TOUCHED -- old marks
     * included -- and a count of touched rows would tell a caller that this save removed links it removed three saves ago.
     * The honest number comes from what the note actually held and which of those rows were active when this method began.
     *
     * @param noteId  the note whose links are being rewritten - the row the caller has just written
     * @param content the content that note now carries, whole
     * @param caller  the login the credentials named, the same one the note row was written with
     * @return what changed, as {@link SyncResult}
     */
    @Transactional
    public SyncResult syncNote(UUID noteId, String content, String caller) {
        // 1. WHAT THIS NOTE'S ROW SET ALREADY HOLDS, and which half of it is live. Read ONCE, BEFORE any bulk statement,
        //    and held as plain Java values rather than as entities: both UPDATEs below carry `clearAutomatically`, which
        //    empties the persistence context, and a `List<NoteAttachmentLink>` kept past that point is exactly the copy of
        //    the past `repository/NoteAttachmentLinkRepository` warns about. Signatures and booleans survive a clear.
        Map<String, Boolean> held = new HashMap<>();
        for (NoteAttachmentLink link : linkRepository.findByNoteId(noteId)) {
            held.put(link.getSha256Signature(), link.isActive());
        }
        int heldActive = 0;
        for (Boolean active : held.values()) {
            if (active) {
                heldActive++;
            }
        }

        // 2. MARK EVERY LINK OF THIS NOTE. The marked twin of the DELETE this act replaces -- it KEEPS every row.
        int marked = linkRepository.deactivateAllForNote(noteId);

        Set<String> named = signaturesOf(content);
        if (named.isEmpty()) {
            if (heldActive > 0) {
                LOGGER.info("Note {} no longer links any attachment; {} link row(s) taken off ({} row(s) marked in total, "
                        + "the rest already inactive).", noteId, heldActive, marked);
            }
            return new SyncResult(heldActive, 0, 0);
        }

        // 3. SPLIT THE NAMED SET: a pair the table already has goes to REVIVE, a pair it has never had goes to WRITE. A
        //    pair the table HAS cannot be inserted again -- `PRIMARY KEY (note_id, sha256_signature)` (`p5_18:91`) already
        //    names it -- which is the fact the shipped sync never had to face, because it removed every row of this note
        //    first. The warn-and-skip half is untouched: a hash the caller's own account holds no row for is skipped,
        //    counted, and the note is saved anyway.
        Set<String> exists = attachmentService.findExistingSignatures(named, caller);
        Set<String> revive = new LinkedHashSet<>();
        List<NoteAttachmentLink> fresh = new ArrayList<>();
        int skipped = 0;
        for (String signature : named) {
            if (!exists.contains(signature)) {
                LOGGER.warn("Note {} links a file its own account holds no row for: {}; the link is skipped and the note "
                        + "is saved anyway.", noteId, signature);
                skipped++;
                continue;
            }
            if (held.containsKey(signature)) {
                revive.add(signature);
            } else {
                fresh.add(new NoteAttachmentLink(noteId, signature, OffsetDateTime.now()));
            }
        }

        // 4. REVIVE, THEN WRITE. The order is the ruling of the two statements and not a preference: the re-activation
        //    answers "this pairing is still used", and only then does a new pair arrive.
        int reactivated = revive.isEmpty() ? 0 : linkRepository.reactivateNamedForNote(noteId, revive);
        if (!fresh.isEmpty()) {
            linkRepository.saveAll(fresh);
        }

        // 5. THE THREE NUMBERS. `stayingActive` names the pairs this note held actively AND still names -- the ones that
        //    changed nothing, and therefore count as neither removed nor written. Everything it held actively and does not
        //    name any more is what this save took off.
        int stayingActive = 0;
        for (String signature : revive) {
            if (Boolean.TRUE.equals(held.get(signature))) {
                stayingActive++;
            }
        }
        int removed = heldActive - stayingActive;
        int written = reactivated - stayingActive + fresh.size();

        LOGGER.debug("Note {} links {} attachment(s); {} revived from a mark, {} written new, {} taken off, {} row(s) "
                        + "marked, {} skipped as unknown.",
                noteId, named.size() - skipped, reactivated, fresh.size(), removed, marked, skipped);

        return new SyncResult(removed, written, skipped);
    }
}
