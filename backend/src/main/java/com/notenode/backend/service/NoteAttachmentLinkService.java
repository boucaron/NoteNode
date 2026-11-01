package com.notenode.backend.service;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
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
 * WHY A LINK NAMING AN UNKNOWN FILE IS SKIPPED AND NOT REFUSED (the ruling, stated before it was written). Markdown
 * travels between notes, between applications and between databases by copy and paste. A note whose text carries
 * `/api/attachments/download/<64 hex>` for a file this database has never heard of is not a broken save: the text is
 * the user's and the file simply is not here. Refusing the save would make a note unsavable because of a picture, and
 * writing the link row would break the foreign key `p5_18_attachmentLinksOnNotes.SQL` puts on
 * `notenode_attachments`. So the link is passed over, LOUDLY - a warn line naming the hash and the note - and the save
 * goes through. The same rule is written in the backfill of that file as a join, so the two places agree.
 *
 * WHY NO TRANSACTION OF ITS OWN BEYOND JOINING ONE: `@Transactional` here means "join the caller's", and every caller
 * is a note write. A link set written outside the transaction that wrote its note is a set that can disagree with the
 * note it describes - a note written and links not written, or links written for a note whose guarded write refused.
 * `NoteService.createNote` and `NoteService.updateNote` are the only callers, both `@Transactional`, both calling this
 * AFTER the note row's own write has succeeded.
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
     * @param noteId  the note whose links are being rewritten - the row the caller has just written
     * @param content the content that note now carries, whole
     * @return what changed, as {@link SyncResult}
     */
    @Transactional
    public SyncResult syncNote(UUID noteId, String content) {
        int removed = linkRepository.deleteAllForNote(noteId);

        Set<String> named = signaturesOf(content);
        if (named.isEmpty()) {
            if (removed > 0) {
                LOGGER.info("Note {} no longer links any attachment; {} link row(s) removed.", noteId, removed);
            }
            return new SyncResult(removed, 0, 0);
        }

        Set<String> exists = attachmentService.findExistingSignatures(named);
        List<NoteAttachmentLink> rows = new ArrayList<>();
        for (String signature : named) {
            if (!exists.contains(signature)) {
                LOGGER.warn("Note {} links a file this database does not have: {}; the link is skipped and the note is "
                        + "saved anyway.", noteId, signature);
                continue;
            }
            rows.add(new NoteAttachmentLink(noteId, signature, OffsetDateTime.now()));
        }

        if (rows.isEmpty()) {
            return new SyncResult(removed, 0, named.size());
        }

        linkRepository.saveAll(rows);
        LOGGER.debug("Note {} links {} attachment(s); {} old link row(s) removed, {} skipped as unknown.",
                noteId, rows.size(), removed, named.size() - rows.size());

        return new SyncResult(removed, rows.size(), named.size() - rows.size());
    }
}
