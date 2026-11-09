package com.notenode.backend.controller;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.notenode.backend.dto.TagColourRequest;
import com.notenode.backend.dto.TagDTO;
import com.notenode.backend.dto.TagNameRequest;
import com.notenode.backend.dto.TagNoteLinkDTO;
import com.notenode.backend.dto.RevisionRequest;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.Tag;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.RestoreOutcome;
import com.notenode.backend.service.TagService;
import com.notenode.backend.web.Paging;

/**
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 44's stage 1 list, which named ONE controller job - "the
 * read answering 'every note tagged X anywhere'"): the two TAG READS of this application. Two addresses, both reads, no
 * write.
 *
 * WHY NO WRITE ADDRESS IS HERE, said rather than left for a later hand to infer from a diff: the tag WRITES are the
 * rules {@code service/TagService} carries and {@code service/TagServiceTest} pins, and section 44 puts the half that
 * needs them - the chip on the note row and the picker beside the search - in stage 2, together with the eight colour
 * pairs the owner's own eye has to choose and the 4 to 6 dictionary keys the screen words need. Opening four write
 * addresses now would name an API shape (a body, a status, a request) that no ruling of section 40 gives and that stage
 * 2 will have to fit a picker. What stage 1 was named to answer is the read no existing address could answer at all,
 * and that is what is here.
 *
 * THE TWO ADDRESSES, and the one fact each is for.
 *  - {@code GET /tags} - the picker's list: the CALLER'S OWN ACTIVE tags, one page. It is what a tag control draws, and
 *    it is the read a picker needs before it can offer a name to type.
 *  - {@code GET /tags/notes?tag=URGENT} - the named read: every note of the caller's that carries that tag, ANYWHERE in
 *    the tree, one page. It is the expensive half docs/P8-PLAN.md section 40 names with the owner's own words ("Ok I
 *    agree it is mostly a backend job"), because no read of this application could answer it before {@code
 *    NoteTagRepository#findNotesOfCallerCarryingTag} existed: the app could only filter what it already held - the notes
 *    of the folder opened, or the rows a full-text query returned.
 *
 * WHAT BOTH ADDRESSES CARRY, because they carry what every list of this application carries and not a new shape:
 *  - PAGING, the ruled shape of P5.10 - {@code page} from 0, default size 50 read from {@code application.yaml}, the
 *    ceiling from the same file, and {@code sort} REFUSED by {@code Paging#orderedByTheQuery} for the reason that file
 *    spells (every list of this application already has an ORDER BY in the statement behind it, and which columns a
 *    caller may order a tag list by is a decision no phase has made). No new paging rule is invented here.
 *  - THE CALLER, read out of the credentials by the ONE reading {@code CallerLogin#loginOf} is, exactly as {@code
 *    NoteController}'s three note lists read it - and for the same reason section 3.7 Q1 gives: a body cannot name an
 *    owner and neither can a query string, so the only owner a read can be judged against is the one the credentials
 *    carry. The judgement itself lives in the two statements behind the service, not here; no controller of this
 *    application decides ownership, and this one does not.
 *  - THE ONE ERROR SHAPE. Neither address writes, so neither throws a refusal of its own; the refusals of this phase -
 *    a bad tag name on a write, a cap, a clash, the database's own two guards - are mapped in {@code
 *    web/ApiProblemAdvice}, and stage 2's write addresses will ride that mapping rather than hand-write bodies.
 *
 * WHY {@code tag} IS AN OPTIONAL QUERY PARAMETER AND NOT A PATH SEGMENT, which is a small shape decision with a real
 * consequence: {@code GET /tags/notes?tag=} is a filter ask, and a filter that is not filled answers no rows (the empty
 * page {@code TagService#findNotesCarryingTagName} answers, for the reasons its header gives) instead of answering a
 * refusal about an unfinished request. A path segment cannot be absent without changing the address, and the shape this
 * application already uses for the one filter a user types into a box is a query parameter - {@code GET
 * /notes/search?query=...}. WHAT IT DOES NOT DO: it does not accept a tag IDENTIFIER here. A tag identifier is what a
 * write addresses will name, and this read asks the question the screen asks, which is about the word.
 *
 * WHAT IS NOT LIVE YET, and no reading of this file should be allowed to claim it: the running backend (pid 8104)
 * loaded its classes before any tag class existed, and only the owner restarts it. Nothing of this act sent a request,
 * opened a browser, read a cookie or reached the database. These addresses sit behind the gate {@code
 * config/SecurityConfig} already declares - {@code .anyRequest().hasAuthority(...)}, with only {@code /login/**} open -
 * so no new permission rule was written for them and no existing one was widened, and an anonymous caller reaches them
 * the way an anonymous caller reaches every other address of this server: refused at the filter chain, before any
 * handler.
 *
 * WHAT THIS FILE GREW TWICE SINCE THAT HEADER WAS WRITTEN, said here so a reader of the file is not misled by its first
 * paragraph. The opening sentence of this header says "two addresses, both reads, no write" - that was stage 1, and it
 * stands as it was written. Stage 2 (2026-11-09) added the four tag-row and link writes plus the two chip reads, and
 * THIS act (2026-11-10, the owner's two words: "I want to see only the active tags and have a checkbox to hide/show the
 * 'deleted' ones" and "Restore yes, using the revision scheme too, uniform technique") adds two more: {@code GET
 * /tags/inactive}, the marked half of the list that was never sent to any screen, and {@code PATCH /tags/{tagId}/restore}
 * - the tag twin of {@code PATCH /notes/{noteId}/restore} and {@code PATCH /notenodes/{nodeId}/restore}. The same act puts
 * a counter into the three write bodies that already existed, because a guarded write is not uniform if only the new
 * address is guarded: the rule {@code service/RevisionGuard} states is that a write on a row that carries a counter NAMES
 * the number it writes from, and a tag row carries one now.
 */
@RestController
@RequestMapping("/tags")
public class TagController {

    private static final Logger LOGGER = LoggerFactory.getLogger(TagController.class);

    @Autowired
    private TagService tagService;

    /**
     * {@code GET /tags} - one page of the caller's own ACTIVE tags.
     *
     * @param pageable the page asked for, ordered by the query and not by the request
     * @param authentication what the filter chain put on the request, or {@code null} in a harness that runs none
     * @return one page of tags with the number of that caller's active tags beside them, and an empty page when the
     *         credentials name no user or hold no tag
     */
    @GetMapping
    public Page<TagDTO> getTagsOfCaller(@PageableDefault(size = 50) Pageable pageable, Authentication authentication) {
        LOGGER.debug("getTagsOfCaller called");
        final Pageable ordered = Paging.orderedByTheQuery(pageable);
        return tagService.findTagsOfCaller(ordered, CallerLogin.loginOf(authentication));
    }

    /**
     * {@code GET /tags/inactive} (2026-11-10) - one page of the caller's own MARKED tags, the half of the list no screen
     * could draw until now. The twin of {@code GET /notes/inactive} and {@code GET /notenodes/inactive} in name, in
     * shape and in paging, which is the point of the name: three tables, three trash reads, one shape a frontend reader
     * already knows.
     *
     * WHY IT IS AN ADDRESS OF ITS OWN AND NOT A FLAG ON {@link #getTagsOfCaller}: the picker's list is ruled
     * ACTIVE-ONLY by the applied file's own comment on the flag ("false hides the tag from the picker and from
     * filtering"), and a parameter on that read would put marked rows one query-string tweak away from the picker.
     * Turning the screen's tick off costs no request change and cannot leak a marked row into a filter control.
     *
     * @param pageable the page asked for, ordered by the query and not by the request
     * @param authentication what the filter chain put on the request, or {@code null} in a harness that runs none
     * @return one page of MARKED tags with the number of that caller's marked tags beside them, and an empty page when
     *         the credentials name no user or hold nothing marked
     */
    @GetMapping("/inactive")
    public Page<TagDTO> getInactiveTagsOfCaller(@PageableDefault(size = 50) Pageable pageable,
            Authentication authentication) {
        LOGGER.debug("getInactiveTagsOfCaller called");
        final Pageable ordered = Paging.orderedByTheQuery(pageable);
        return tagService.findInactiveTagsOfCaller(ordered, CallerLogin.loginOf(authentication));
    }

    /**
     * {@code GET /tags/notes?tag=NAME} - EVERY NOTE OF THE CALLER THAT CARRIES THAT TAG, ANYWHERE IN THE TREE, one
     * page, newest note first.
     *
     * The name is handed to the service AS TYPED and normalised there, which is what makes the filter work the way the
     * ruling expects: {@code urgent}, {@code URGENT} and {@code " Urgent "} all ask for one tag and get the same page,
     * because the column stores one spelling and {@code TagService} knows it.
     *
     * @param tag the tag name as typed, absent or blank answering an empty page
     * @param pageable the page asked for, ordered by the query and not by the request
     * @param authentication what the filter chain put on the request, or {@code null} in a harness that runs none
     * @return one page of whole {@code Note} rows - the same body shape the notes panel already reads - with the number
     *         of tagged notes beside them, and {@code []} when no note of this caller carries that tag
     */
    @GetMapping("/notes")
    public Page<Note> getNotesCarryingTag(@RequestParam(name = "tag", required = false) Optional<String> tag,
            @PageableDefault(size = 50) Pageable pageable, Authentication authentication) {
        LOGGER.debug("getNotesCarryingTag called");
        final Pageable ordered = Paging.orderedByTheQuery(pageable);
        return tagService.findNotesCarryingTagName(tag.orElse(null), ordered, CallerLogin.loginOf(authentication));
    }

    // ------------------------------------------------------------------------------------- STAGE 2, ADDED 2026-11-09

    /* A NEW BLOCK, the two above it standing exactly as they were written. The sentence in this file's own header that
     * says "Two addresses, both reads, no write" and the paragraph that explains WHY no write address is here are BOTH
     * OUT OF DATE as of this commit, and they are left where they are rather than rewritten (house rule 8: a correction
     * goes in NEW text). What the header argued - that opening write addresses now would name a body, a status and a
     * request shape no ruling gave - is exactly what stage 2 was named to decide, and the owner's word of this day,
     * verbatim "start the job", named that decision as this hand's to make and to say out loud. THE SHAPES BELOW ARE
     * THEREFORE THIS HAND'S, NOT RULINGS: a body of one `name`, a body of the whole colour pair, 200 for every write
     * that answers the row it wrote, 204 for the detach that answers nothing, and one bulk chip read. docs/P8-PLAN.md
     * section 40's rulings (caps, uppercase-per-account, open creation, notes-only, colour-as-a-stored-pair) are what
     * these addresses reach for; the SHAPE of reaching is not ruled, and a stage-3 ruling that wants a different body
     * replaces these bodies and not the rules behind them.
     *
     * WHAT THE SIX ADDRESSES ARE, and the one fact each is for:
     *  - `POST /tags` - open creation, the ruling's "type a name and the tag exists". It is the SAME service call the
     *    note attach makes, standing alone so the picker can make a tag before it has a note to put it on.
     *  - `PATCH /tags/{tagId}/name` - the rename. `PATCH` and not `PUT` because the body carries one field of the row
     *    and not the row, which is the shape `PATCH /notes/{noteId}/rename` already is.
     *  - `PATCH /tags/{tagId}/colour` - the pair, in ONE body, for the reason `dto/TagColourRequest` gives: two
     *    addresses that could write one face each are two addresses that can produce the half pair `p8_30`'s CHECK
     *    exists to refuse.
     *  - `DELETE /tags/{tagId}` - the SOFT delete. It answers the marked row rather than an empty body, so the picker
     *    can drop the chip it drew and still read the flag the row now carries. This address does not purge, and nothing
     *    in this file can: soft delete only is the house rule and `markTagInactive` is the only service it reaches for.
     *  - `POST /tags/notes/{noteId}` - the attach, with the NAME on the body and not the tag id. That is a choice with a
     *    consequence worth naming: open creation means the screen knows a WORD before it knows a row, so the attach
     *    takes the word and the service answers created / already-there / brought-back under it. The tag id is what the
     *    four tag-row writes above ask for, because those write a row the picker already drew.
     *  - `DELETE /tags/notes/{noteId}` - the detach, 204 with no body. The only write of this set that answers nothing,
     *    and it answers nothing because the fact it reports is the ABSENCE of a link: there is no row left to describe.
     *    It is idempotent for the same reason - `TagService#removeTagFromNote` returns false and writes nothing when the
     *    note carries no such tag, and a second detach of an absent link says the same 204.
     *
     * WHAT NONE OF THEM CARRIES, said rather than left to be read as an oversight: no `owner_id` anywhere (the caller is
     * the credentials, `CallerLogin`, exactly as the two reads read it); no `revision` (a tag row carries no write
     * counter - docs/P8-PLAN.md section 45's named decision, and its named cost is last-write-wins between two windows
     * renaming one tag, plus 23505 answered at 409 when two windows clash onto one name); no new refusal and no new
     * error shape (every refusal of these six is a `TagService` sentence or a database guard that `web/ApiProblemAdvice`
     * already maps: 400 a bad name or a half pair or an unknown identifier, 401 credentials that name nobody, 403 a tag
     * that is not the caller's, 409 a cap or a clash).
     *
     * WHY A BAD IDENTIFIER IS REFUSED HERE AND NOT PASSED ON: `{tagId}` and `{noteId}` are path segments a caller can
     * type anything into, and a non-UUID reaching `TagService` would answer 400 with a sentence about a TAG the request
     * never named. The `Invalid UUID format:` refusal is the one `NoteController` already answers for the same shape, so
     * a malformed identifier gets the sentence this API already uses for it and the service's sentences stay reserved
     * for facts about real rows.
     */

    /**
     * {@code GET /tags/ofNotes?notes=ID&notes=ID} - the chips of the note rows a page is holding, in ONE read.
     *
     * WHY IT IS A GET WITH A REPEATED PARAMETER and not a POST carrying a body: it reads and writes nothing, and every
     * read of this application that filters by a value the caller supplies puts that value in the query string
     * ({@code GET /notes/search?query=}, {@code GET /tags/notes?tag=}). The cost is a URL that grows with the page, and
     * it is bounded twice over: {@code TagService.MAX_NOTES_PER_CHIP_READ} refuses a list over 200 ids before any
     * statement, and the notes table's own ceiling is 200 rows, so the longest honest URL of this address is one page of
     * notes. A caller that asks for the whole tree in one URL is refused, and that refusal is the point of the number.
     *
     * @param notes the note ids of the rows on screen, repeated one per id
     * @param authentication what the filter chain put on the request, or {@code null} in a harness that runs none
     * @return one flat row per LINK that draws a chip ({@code dto/TagNoteLinkDTO}), and {@code []} when none of these
     *         rows carries a tag of this caller - no refusal for an empty ask, because a chip read is a filter
     * @throws ResponseStatusException (400) for an id that is not a UUID, or for a list the service refuses as too long
     */
    @GetMapping("/ofNotes")
    public ResponseEntity<List<TagNoteLinkDTO>> getChipsOfNotes(
            @RequestParam(name = "notes", required = false) Optional<List<String>> notes,
            Authentication authentication) {
        LOGGER.debug("getChipsOfNotes called");

        List<UUID> noteIds = new ArrayList<>();
        for (String raw : notes.orElse(List.of())) {
            noteIds.add(uuidOf(raw, "note"));
        }

        return ResponseEntity.ok(tagService.findTagLinksOfNotes(noteIds, CallerLogin.loginOf(authentication)));
    }

    /**
     * {@code POST /tags} with {@code {"name": "urgent"}} - open creation, and the answer is the tag that name means for
     * this account whether it was created, revived from a marked row or already there.
     *
     * WHY 200 AND NOT 201, which is the half of this shape most likely to be read as a mistake: this address does not
     * promise to create. Its ruling answer is "the tag this word names" ({@code TagService#createTag}'s three answers,
     * of which only one is a creation), and a 201 would claim a row was made in the two cases where none was. It is the
     * same reason {@code POST /notes} answers 200 today.
     *
     * RE-POINTED 2026-11-10 (`P8` working session 39, the owner's word, verbatim: "5. Align with notes/nodes"; docs/
     * P8-PLAN.md section 67). "Revived from a marked row" no longer describes an answer of this address, and the line
     * above stands as committed: a name the account holds as a MARKED tag is refused 409 with the taken-name sentence
     * that tells the caller to bring it back or rename it, and the way to bring it back is {@code PATCH /tags/{tagId}/
     * restore} below - the guarded one. THE 200-STANDS-AT-201 PARAGRAPH ABOVE IS UNMOVED BY THAT: this address still
     * promises no creation, because two of its answers (the stored ACTIVE row, the new row) write nothing or one row and
     * neither is promised.
     */
    @PostMapping
    public ResponseEntity<TagDTO> createTag(@RequestBody TagNameRequest body, Authentication authentication) {
        LOGGER.debug("createTag called");

        Tag created = tagService.createTag(body == null ? null : body.getName(), CallerLogin.loginOf(authentication));
        return ResponseEntity.ok(TagDTO.fromTag(created));
    }

    /**
     * {@code PATCH /tags/{tagId}/name} with {@code {"name": "LATER"}} - the rename, one field of the row.
     *
     * A rename touches NO {@code note_tag} row: every note carrying the old word keeps carrying it, because the chips
     * read the tag ROW and not the word it held ({@code TagService#renameTag} pins that with its own test rows). The
     * clash answers 409 with the service's own sentence, including the second sentence for a name a MARKED tag holds.
     */
    @PatchMapping("/{tagId}/name")
    public ResponseEntity<TagDTO> renameTag(@PathVariable String tagId, @RequestBody TagNameRequest body,
            Authentication authentication) {
        LOGGER.debug("renameTag called");

        Tag renamed = tagService.renameTag(uuidOf(tagId, "tag"), body == null ? null : body.getName(),
                body == null ? null : body.getRevision(), CallerLogin.loginOf(authentication));
        return ResponseEntity.ok(TagDTO.fromTag(renamed));
    }

    /**
     * {@code PATCH /tags/{tagId}/colour} with {@code {"colorDay": "#1E88E5", "colorNight": "#90CAF9"}} - the pair, in
     * one write. Both fields absent or both null is the CLEARING of the colour, which is the plain outlined chip of the
     * ruling; one field alone is the half pair and answers 400 before anything is written.
     */
    @PatchMapping("/{tagId}/colour")
    public ResponseEntity<TagDTO> recolourTag(@PathVariable String tagId, @RequestBody TagColourRequest body,
            Authentication authentication) {
        LOGGER.debug("recolourTag called");

        Tag recoloured = tagService.recolourTag(uuidOf(tagId, "tag"),
                body == null ? null : body.getColorDay(),
                body == null ? null : body.getColorNight(),
                body == null ? null : body.getRevision(),
                CallerLogin.loginOf(authentication));
        return ResponseEntity.ok(TagDTO.fromTag(recoloured));
    }

    /**
     * {@code DELETE /tags/{tagId}} - the SOFT delete, answering the marked row.
     *
     * WHY THE ROW AND NOT AN EMPTY BODY when a delete usually answers nothing: this delete marks a row that stays, and
     * the row staying is the fact the screen needs - the same body the four tag reads draw, with {@code active} now
     * false. It is also the honest answer to a second DELETE of the same tag: {@code TagService#markTagInactive} writes
     * nothing when the row is already marked and answers the same row, so one press and two presses say the same thing.
     */
    @DeleteMapping("/{tagId}")
    public ResponseEntity<TagDTO> markTagInactive(@PathVariable String tagId,
            @RequestBody(required = false) RevisionRequest body, Authentication authentication) {
        LOGGER.debug("markTagInactive called");

        Tag marked = tagService.markTagInactive(uuidOf(tagId, "tag"),
                body == null ? null : body.getRevision(), CallerLogin.loginOf(authentication));
        return ResponseEntity.ok(TagDTO.fromTag(marked));
    }

    /**
     * {@code PATCH /tags/{tagId}/restore} with {@code {"revision": 0}} (2026-11-10, the owner's word, verbatim "Restore
     * yes, using the revision scheme too, uniform technique") - bring one MARKED tag back, the tag twin of {@code
     * NoteController#restoreNoteById} and its folder twin, and shaped like them rather than freshly invented.
     *
     * THE FOUR ANSWERS, and they are the four the other two restores give:
     *  - 200 with the row, when this call wrote the mark-off - the row as the write left it, counter raised by one, its
     *    {@code note_tag} links exactly where they were.
     *  - 204 and no body when the tag was ALREADY ACTIVE, which is {@code RestoreOutcome#alreadyActive} and the reason
     *    that record exists: a row that is active looks identical either way, and an answer that cannot tell "I changed
     *    it" from "it already was" is the half a screen cannot act on.
     *  - 400 ("no counter named", or "an identifier the database does not have") and 403 (a tag of another account),
     *    mapped by {@code web/ApiProblemAdvice} like every other refusal of this API. No body invented here.
     *  - 409 twice over: a counter that does not match the row's, and an account that has no room left for another
     *    ACTIVE name - the 50-name cap, which a restore is not allowed to walk around.
     *
     * WHY THE BODY IS OPTIONAL ({@code required = false}) rather than mandatory, which is {@code
     * dto/RevisionRequest}'s own ruling applied here rather than re-derived: a caller that sends no body at all is then
     * answered with THIS application's sentence about the counter it did not name, which is the truth about what is
     * missing, instead of a framework error about a body it never asked for.
     *
     * AND THE OTHER ROUTE BACK IS STILL THERE, named rather than quietly duplicated: typing a marked tag's name into the
     * picker revives the same row ({@code TagService#createOrBringBack}) and asks nothing of this address, because a
     * create holds no row to name a counter of. Closing that route is the owner's word.
     *
     * AND THAT ROUTE IS NOW CLOSED, ON HIS WORD, VERBATIM (2026-11-10, `P8` working session 39: "5. Align with
     * notes/nodes"; docs/P8-PLAN.md section 67), and the paragraph above stands as it was written for the stage it
     * described. Typing a marked tag's name answers the taken-name refusal (409) - the one that says "bring it back, or
     * rename it" - on {@code POST /tags} and on {@code POST /tags/notes/{noteId}} alike, because {@code notes} and
     * {@code notenodes} never revived a marked row by its title either. THIS address is therefore the ONLY route back,
     * and it is the guarded one: a counter named, the row's own counter read first, 200 for the write it made, 204 when
     * the row was already active, 409 when the number is stale.
     */
    @PatchMapping("/{tagId}/restore")
    public ResponseEntity<TagDTO> restoreTag(@PathVariable String tagId,
            @RequestBody(required = false) RevisionRequest body, Authentication authentication) {
        LOGGER.debug("restoreTag called");

        RestoreOutcome<Tag> outcome = tagService.restoreTag(uuidOf(tagId, "tag"),
                body == null ? null : body.getRevision(), CallerLogin.loginOf(authentication));
        if (!outcome.written()) {
            LOGGER.info("Tag {} is already active: nothing was written, answered 204.", tagId);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(TagDTO.fromTag(outcome.row()));
    }

    /**
     * {@code POST /tags/notes/{noteId}} with {@code {"name": "urgent"}} - put that word on that note, creating the tag
     * under the caller first if the account does not hold it yet.
     *
     * The 5-per-note guard answers 409 with {@code p8_31}'s own sentence and, as {@code
     * service/TagServiceTest} pins, leaves NO tag row behind: a note already at five is refused before a name is
     * minted, so a refusal cannot grow the account's 50-name allowance.
     */
    @PostMapping("/notes/{noteId}")
    public ResponseEntity<TagDTO> addTagToNote(@PathVariable String noteId, @RequestBody TagNameRequest body,
            Authentication authentication) {
        LOGGER.debug("addTagToNote called");

        TagService.TagLinkOutcome outcome = tagService.addTagToNote(uuidOf(noteId, "note"),
                body == null ? null : body.getName(), CallerLogin.loginOf(authentication));
        return ResponseEntity.ok(TagDTO.fromTag(outcome.tag()));
    }

    /**
     * {@code DELETE /tags/notes/{noteId}} with {@code {"name": "urgent", "revision": 0}} - take that word off that note,
     * 204 and nothing else. The TAG ROW STAYS (soft delete only, and other notes may carry it); only the link goes.
     *
     * THE BODY NOW NAMES A COUNTER, and that is his ruling and not this act's invention (2026-11-10, `P8` STAGE D,
     * docs/P8-PLAN.md section 63; the owner's word, verbatim: "Follow recommendation" on the shape section 62 named -
     * carry the number on the chip read, guard the detach only). The number is the LINK'S counter, the one {@code
     * GET /tags/ofNotes} answered on the chip the control sits in, and {@code dto/TagNameRequest} already carries the
     * field: this address is the reason it carries it. WHAT THE TWO ANSWERS OF A REFUSAL LOOK LIKE HERE: 400 when the
     * body names no counter at all (before this handler looks at a note, a tag or a link) and 409 when the counter names
     * a link that has moved - and the 204 of the paragraph above is the answer of a detach that WROTE, which is unchanged
     * because a removed link has no row left to describe. {@code RevisionRequest} is not used here because this body
     * already carries the name the write is about, and a second body shape for one address is how two names for one fact
     * start.
     */
    @DeleteMapping("/notes/{noteId}")
    public ResponseEntity<Void> removeTagFromNote(@PathVariable String noteId, @RequestBody TagNameRequest body,
            Authentication authentication) {
        LOGGER.debug("removeTagFromNote called");

        tagService.removeTagFromNote(uuidOf(noteId, "note"), body == null ? null : body.getName(),
                body == null ? null : body.getRevision(), CallerLogin.loginOf(authentication));
        return ResponseEntity.noContent().build();
    }

    /** A path segment or a query value that is not a UUID, refused with the sentence this API already uses for it. The
     *  {@code subject} is used for the log line and NOT for the refusal: {@code NoteController}'s malformed-identifier
     *  refusal is {@code "Invalid UUID format: <value>"} today, and a second wording for the same fact in a second
     *  address is how two sentences for one fact start. */
    private static UUID uuidOf(String raw, String subject) {
        try {
            return UUID.fromString(raw);
        } catch (IllegalArgumentException ex) {
            LOGGER.warn("Refusing a {} identifier that is not a UUID: {}", subject, raw);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + raw, ex);
        }
    }
}
