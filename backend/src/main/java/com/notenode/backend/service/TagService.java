package com.notenode.backend.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.notenode.backend.dto.TagDTO;
import com.notenode.backend.dto.TagNoteLinkDTO;
import com.notenode.backend.exception.DuplicateTagNameException;
import com.notenode.backend.exception.InvalidTagValueException;
import com.notenode.backend.exception.TagCapExceededException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteTag;
import com.notenode.backend.model.NoteTagKey;
import com.notenode.backend.model.Tag;
import com.notenode.backend.repository.NoteRepository;
import com.notenode.backend.repository.NoteTagRepository;
import com.notenode.backend.repository.TagRepository;

/**
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 40's six rulings, section 43's two SQL files, section 44's
 * landing order): the ONE place in this application that decides what a tag is - how its NAME is spelled, how many of
 * them exist, what a rename and a recolour do to a row that already exists, and which notes carry it.
 *
 * WHY THE SQL CAME FIRST and this file second, in one line each from docs/P8-PLAN.md section 43: {@code ddl-auto:
 * validate} over the live {@code jdbc:postgresql://localhost:5432/notenode} means a mapped table that is not there
 * stops the boot, and {@code ./mvnw -o test} never opens a persistence unit - so code and unit tests COULD have landed
 * first and gone green while the running application was broken. The owner applied {@code p8_30} and {@code p8_31} by
 * his own hand (section 44); this half is what the applied tables were made for, and it is not deployed until HE
 * restarts backend 8104.
 *
 * WHAT THIS CLASS OWNS THAT THE DATABASE DOES NOT, the split section 43 wrote into the SQL file's own header, honoured
 * here rather than rediscovered:
 *  - THE UPPERCASE-AND-TRIM CONVERSION ITSELF. {@code ck_tag_name_is_uppercase} and {@code ck_tag_name_is_trimmed}
 *    REFUSE a name that arrives wrongly spelled; they do not fix one. The conversion is this application's act on the
 *    way in ({@link #requireName}), and it is the only writer of {@code Tag.name} this application has.
 *  - THE 50-NAME CAP. It is nowhere in the database - "about" cannot become a constraint - so 50 is a number of the
 *    application, and {@link #NAME_CAP} is the only place it is written in Java.
 *  - THE COLOR PAIRS THAT ARE ALLOWED. Which eight pairs are offered is stage 2 of section 44's list, "chosen by his
 *    eye and pinned in a test", because nothing in the gate can tell whether a colour READS (0 visual tests in this
 *    repository). This file therefore holds NO pair list, validates only the SPELLING and the WHOLENESS of a pair, and
 *    writes whatever whole spelled pair it is handed. That is said here because the alternative - inventing eight pairs
 *    to look like progress - would be this act making a ruling it was not given.
 *
 * WHAT THE DATABASE DECIDES AND THIS CLASS ONLY MAPS: the same-account rule ({@code refuse_note_tag_across_accounts})
 * and the 5-per-note cap ({@code refuse_sixth_tag_per_note}), both raising SQLSTATE 23514, and the seven CHECKs of
 * {@code public.tag}. This class asks the same questions BEFORE it writes, because section 40's item 8 rules two
 * guards and two sentences - and because a refusal made before a write writes nothing, which is what lets a full note
 * avoid gaining a tag row it cannot use.
 *
 * WHY TAG WRITES ARE {@code save()} OF A LOADED AND GUARDED ROW and not bulk {@code @Modifying} statements with the
 * counter in their WHERE, like every write of {@code NoteRepository}: a tag row carries no write counter, because no
 * ruling named one. The gap is named instead of papered over - two windows renaming one tag answer last-write-wins, and
 * two windows renaming two tags onto one name end with {@code UNIQUE (owner_id, name)} refusing the second at SQLSTATE
 * 23505, which {@code web/ApiProblemAdvice} already answers with the sentence for a value the record already holds.
 * Giving a tag a revision counter is a ruling, not a detail of this file.
 *
 * WHY THE OWNERSHIP GUARD IS ASKED OF EVERY LOADED TAG AND OF THE NOTE A LINK IS MADE ONTO. A tag identifier is a
 * uuidv4 a caller can name, so "which row" is not a permission test; {@code service/OwnershipGuard} is, and it is asked
 * after the load and before any write, which is the order row 5 commit 5 chose for every table it guards - a caller who
 * does not own a row must not be told anything about what that row holds. A foreign TAG answers 403 with the guard's
 * own sentence ("This tag belongs to another account..."), and a foreign NOTE answers the same, with the subject the
 * guard names. The database's own cross-account refusal - the only one this class cannot always reach first, because a
 * race is not a sequence - arrives as 23514 and is answered with the SAME sentence, in {@code web/ApiProblemAdvice}.
 *
 * WHY ONE REFUSAL MAKES NO WRITE. Every refusal here is raised before a save or a delete runs: a blank name, a 65-
 * character name, a half colour pair, a colour spelled wrong, a note that is not the caller's, a note already carrying
 * five tags, an account already holding fifty names, a rename onto a name this account holds. The tests of
 * {@code service/TagServiceTest} pin the write side of that with {@code never()}, because "refused" that wrote
 * something anyway is how a rule becomes a lie.
 *
 * WHAT IS NOT HERE, said so stage 2 is not guessed at: NO HTTP ADDRESS of its own (the reads land on {@code
 * controller/TagController}; the write addresses are the picker's half of section 44's stage 2 and are not built by
 * this act), NO saved filter (deferred by the owner's word, "For filters we can see after i think no ?"), NO icon
 * (ruled NOT DOING in the first version), NO export of tags into the {@code R8.2} ZIP (section 40's open item 6), and
 * NO statement that touches {@code notenode} - "Tags on notes only".
 */
@Service
public class TagService {

    private static final Logger LOGGER = LoggerFactory.getLogger(TagService.class);

    /** {@code public.tag.name} is {@code varchar(64)} and a name longer than that is refused rather than shortened -
     *  the same choice {@code service/CallerLogin} makes about its 255, for the same reason: shortening invents a
     *  word the user never typed. Measured AFTER the uppercasing, because uppercasing can LENGTHEN a name (see {@link
     *  #requireName}). */
    static final int MAX_TAG_NAME_LENGTH = 64;

    /** The owner's ruled cap, and the number {@code p8_31}'s trigger counts to. Named here so the Java guard and the
     *  trigger can be pinned against one number and against the SQL text that holds the other copy. */
    static final int MAX_TAGS_PER_NOTE = 5;

    /** The owner's ruled name cap, "about 50 distinct tag names per user", the "about" dropped because a refusal has to
     *  name a number. Not a database rule (docs/P8-PLAN.md section 43), and this is its only Java home. */
    static final int MAX_TAG_NAMES_PER_ACCOUNT = 50;

    /** How many NOTE rows one chip read may name at once. The number bounds a REQUEST; it is not a ruling about tags.
     *  One page of the notes table is 50 by default and 200 at the ceiling ({@code application.yaml}, pinned by
     *  {@code HarnessPageable}), and this read exists to feed the chips of one such page - so 200 is the largest list an
     *  honest caller of it can need. The cost of naming a number instead of letting a URL grow: a caller asking for more
     *  is answered with this sentence at 400, rather than with a request the server refuses at its own header limit
     *  before any handler of this application sees it. */
    static final int MAX_NOTES_PER_CHIP_READ = 200;

    /** The spelling {@code ck_tag_colour_day_spelling} and {@code ck_tag_colour_night_spelling} accept: {@code #} and
     *  exactly six hex digits. Written here to MATCH the applied file, and pinned against that file's own text so a
     *  drift between the two is caught offline instead of at a boot. It is a spelling and not a pair list: which pairs
     *  are OFFERED is stage 2's ruling. */
    private static final Pattern COLOUR_SPELLING = Pattern.compile("^#[0-9A-Fa-f]{6}$");

    private final TagRepository tags;
    private final NoteTagRepository tagLinks;
    private final NoteRepository notes;

    public TagService(TagRepository tags, NoteTagRepository tagLinks, NoteRepository notes) {
        this.tags = tags;
        this.tagLinks = tagLinks;
        this.notes = notes;
    }

    /** What one attempt to put a tag on a note did, as facts a test can read instead of a database it does not have -
     *  the shape {@code NoteAttachmentLinkService.SyncResult} and {@code MoveOutcome} use. */
    public record TagLinkOutcome(Tag tag, NoteTag link, boolean alreadyCarried, boolean tagBroughtBack) {
    }

    // --------------------------------------------------------------------------------------------- THE NAME RULE

    /**
     * THE NAME, as this application stores it: outer whitespace gone, letters uppercased, nothing else touched.
     *
     * WHY {@code strip()} AND NOT {@code trim()}: {@code trim()} removes what is below U+0020 and leaves everything
     * else, including the non-ASCII spaces a tag typed in another script can carry; {@code strip()} removes what Java
     * calls whitespace. Either way the applied CHECK is satisfied, because {@code trim(name)} in Postgres removes
     * spaces and a name with NO outer whitespace at all has none for it to remove - the Java rule is the stricter of
     * the two, and being the stricter one is what makes the CHECK a backstop instead of a daily refusal.
     *
     * WHY {@code Locale.ROOT} AND NOT the default locale, which is the part of "uppercase" that is a decision and not
     * a detail: {@code String.toUpperCase()} without a locale asks the JVM's default, and in a Turkish default that
     * turns an ASCII {@code i} into a dotted {@code I} while in an Azerbaijani default it turns an {@code i} into an
     * {@code i-with-dot-below}. A tag name would then mean two different things on two machines running the same jar,
     * and the unique-per-account rule would be judging different strings. {@code Locale.ROOT} is the one answer that
     * does not depend on where the server was installed. WHAT IS NOT CLAIMED: that ROOT's mapping is identical to
     * Postgres' {@code upper()}. It is not needed - the CHECK compares the stored value with {@code upper} OF THAT SAME
     * value, so what matters is that the value this class produces is stable under {@code upper}, and the case this
     * act measured as worth naming is that Java's uppercasing EXPANDS some characters (German sharp s becomes two
     * letters), which is why the 64-character limit is measured after the conversion and not before it.
     *
     * WHY SCRIPTS THAT HAVE NO CASE pass through untouched, which the owner's ruling and the SQL file both say out
     * loud: {@code upper} of a Cyrillic, Japanese, Korean or Chinese name is that name, and this class does not
     * substitute, transliterate or fold anything. Accents stay allowed by the UTF-8 ruling of docs/P8-PLAN.md section
     * 19. A tag is user data and is never translated, in any of the nine locales.
     *
     * WHY NOTHING INSIDE THE NAME IS TOUCHED, and what that leaves open: the ruling is uppercase, trimmed, non-blank
     * and at most 64. No ruling covers a name whose INSIDE carries a newline, a tab or two spaces, and the applied
     * CHECKs allow them. This class does not refuse what no rule refuses and does not rewrite what no rule rewrites.
     * A chip that cannot draw an inner newline is a stage-2 measurement, and docs/P8-PLAN.md section 40's open item 3
     * (row space, measured on real widths) is where it belongs.
     *
     * @param rawName the text as the caller spelled it, quoted in a refusal sentence as it came
     * @param action  "create", "rename" or "tag" - the write being refused, in the voice {@code RevisionGuard} and
     *                {@code TitleGuard} use
     * @return the name in the spelling the column stores
     * @throws InvalidTagValueException (400) when the name is absent, blank, or longer than the column after the
     *         conversion
     */
    static String requireName(String rawName, String action) {
        if (rawName == null || rawName.isBlank()) {
            throw new InvalidTagValueException("A tag must carry a name: the " + action + " was refused.");
        }

        String name = rawName.strip().toUpperCase(Locale.ROOT);

        if (name.isEmpty()) {
            throw new InvalidTagValueException("A tag name must be more than spaces: the " + action + " was refused.");
        }

        if (name.length() > MAX_TAG_NAME_LENGTH) {
            throw new InvalidTagValueException("A tag name is at most " + MAX_TAG_NAME_LENGTH + " characters: this one"
                    + " is " + name.length() + " and was not shortened - the " + action + " was refused.");
        }

        return name;
    }

    /**
     * THE SAME NAME RULE, ASKED OF A READ, which is where the two paths part and the reason is worth stating.
     *
     * A read that was handed an unusable name answers NOTHING rather than refusing: {@code GET /tags/notes?tag=} is
     * the same shape this application already answers for a full-text search whose text holds no searchable word - 200
     * with an empty page, because a predicate on a value nothing matches is the fail-closed answer every read of this
     * application gives that case ({@code NoteRepository#countNotesOfCaller}'s header spells it). A read has written
     * nothing, so there is nothing to refuse a caller about; a WRITE has the same input and does owe them a sentence,
     * and it is {@link #requireName} that gives it. The two wrappers call the same conversion, so they cannot drift.
     */
    private static String nameOrNull(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            return null;
        }

        String name = rawName.strip().toUpperCase(Locale.ROOT);
        if (name.isEmpty() || name.length() > MAX_TAG_NAME_LENGTH) {
            return null;
        }
        return name;
    }

    // ------------------------------------------------------------------------------------------ THE COLOUR RULE

    /**
     * A COLOUR PAIR, whole or absent, and nothing in between.
     *
     * WHY A PAIR IS ONE ARGUMENT PAIR AND NOT TWO WRITES: the ruling is that the two faces are stored on the row
     * together (docs/P8-PLAN.md section 40, "we will have to store in the tag both colors directly") and the failure
     * storing two colours opened is a row carrying one. {@code ck_tag_colour_pair_is_whole} is the table's answer; this
     * is the application's, and it runs before any save - so a half pair never reaches a statement.
     *
     * WHY BOTH NULL MEANS "no colour chosen" and is allowed: the ruling's own words - "a tag with no colour chosen is
     * a plain outlined chip" - and the table's, which makes each face nullable and defaults a new tag to no pair.
     * Clearing a colour is therefore a whole decision, and it is the same write as setting one.
     *
     * WHY THE SPELLING IS CHECKED HERE AT ALL when the table CHECKs it: so the caller gets this application's sentence
     * instead of the generic one {@code web/ApiProblemAdvice} has to write for a database refusal, and so the value
     * stored is one spelling. Faces are uppercased for that second reason only - {@code #aabbcc} and {@code #AABBCC}
     * are the same colour and a chip must be able to compare them - and no ruling was needed to say so because the
     * CHECKs accept both spellings and this file chooses one. WHICH PAIRS ARE OFFERED is not decided here: no pair list
     * is held, for the reason this file's header names.
     *
     * @return the pair, with either face {@code null} (which means: no colour, and the other face is null too)
     * @throws InvalidTagValueException (400) for a half pair or a face spelled wrong
     */
    private static TagColours requireColourPair(String rawDay, String rawNight, String action) {
        String day = rawDay == null ? null : rawDay.strip();
        String night = rawNight == null ? null : rawNight.strip();

        boolean dayPresent = day != null && !day.isEmpty();
        boolean nightPresent = night != null && !night.isEmpty();

        if (dayPresent != nightPresent) {
            throw new InvalidTagValueException("A tag colour is a pair - the day face and the night face together: this"
                    + " write names one and not the other, and the " + action + " was refused.");
        }

        if (!dayPresent) {
            return new TagColours(null, null);
        }

        if (!COLOUR_SPELLING.matcher(day).matches() || !COLOUR_SPELLING.matcher(night).matches()) {
            throw new InvalidTagValueException("A tag colour is spelled # plus six hex digits: the " + action
                    + " was refused.");
        }

        return new TagColours(day.toUpperCase(Locale.ROOT), night.toUpperCase(Locale.ROOT));
    }

    /** The pair, as one decision about one tag row. A type of this file and not of the model: the model maps two
     *  columns and this names the ruling that they travel together. */
    private record TagColours(String day, String night) {
    }

    // ------------------------------------------------------------------------------------------------ THE WRITES

    /**
     * OPEN CREATION, the owner's ruling in his words: type a name on the spot and the tag exists; no curated list.
     *
     * THE THREE ANSWERS ONE NAME CAN GET, and each one is a ruling rather than a branch:
     *  1. the account already holds that name, ACTIVE -> the stored row is answered and NOTHING is written. Typing a tag
     *     you already have costs no write and no counter and no row.
     *  2. the account holds that name, MARKED INACTIVE -> the SAME ROW IS BROUGHT BACK to {@code active = true}, with
     *     its colour faces exactly as they were stored and its identifier unchanged. This is the answer {@code
     *     setup/sql/p8_30_tagsAndTheirLinks.SQL} writes into its own header instead of leaving to be discovered: a
     *     soft-deleted tag keeps its name, {@code UNIQUE (owner_id, name)} therefore refuses a second row of it, and the
     *     honest answer is the old row back - "the user gets their name back, the colour faces they set come back with
     *     it, and the history of what was labelled with it stays readable". No second tag is invented and no link is
     *     rewritten.
     *  3. the account holds no such name -> a new row: this caller as owner, the normalised name, NO colour pair (the
     *     ruling's plain outlined chip), {@code active = true}, and a creation date the DATABASE records.
     *
     * THE CAP IS JUDGED ON BOTH NAME-CREATING ANSWERS, the new row and the bring-back, because both put a name back in
     * front of the picker. It is judged on the ACTIVE rows ({@code TagRepository#countActiveTagsOfCaller} carries the
     * reasoning and the cost of that choice), and it refuses before any save.
     *
     * @param rawName the name as typed
     * @param caller  the login {@code CallerLogin} read out of the credentials
     * @return the tag this name means for this account - created, revived, or already there
     * @throws com.notenode.backend.exception.UnauthorizedException (401) when the credentials name no caller, which the
     *         house rule for every write of this application already gives
     * @throws InvalidTagValueException (400) / TagCapExceededException (409) as above
     */
    @Transactional
    public Tag createTag(String rawName, String caller) {
        String name = requireName(rawName, "create");
        CallerLogin.requireName(caller, "tag", "create");
        return createOrBringBack(name, caller);
    }

    /**
     * THE RENAME: the row is renamed, the tag is not re-made.
     *
     * WHAT IS THE SAME ROW AFTER IT: the identifier, the owner, both colour faces, {@code active}, {@code create_date},
     * and every {@code note_tag} link pointing at it - so "every note tagged X" changes the name it answers under and
     * not the notes it finds, which is the fact a rename is for. WHAT MOVES IS THE NAME AND NOTHING ELSE, which is why
     * this is a save of the loaded row and not a delete-and-create pair.
     *
     * THE FOUR ANSWERS: the name as typed is normalised first (so {@code urgent} renames a tag to {@code URGENT}, which
     * is the same name it already carried); a rename onto the name the row itself carries writes NOTHING and refuses
     * nothing; a rename onto a name THIS ACCOUNT already holds on ANOTHER row is refused (409, {@link
     * DuplicateTagNameException}), the clash read filtered by owner so it can never clash with a name of somebody
     * else's; and a tag identifier the database does not have, or a tag that is not this caller's, is refused before
     * the clash is even looked at - 400 and 403 in that order, the same order {@code service/OwnershipGuard} spells for
     * every table it guards.
     *
     * THE SENTENCE TELLS THE CALLER WHAT THEY CAN ACT ON, including the case the panel is hiding: a clash with a MARKED
     * tag gets a second sentence saying so, the way {@code service/TitleGuard} says it for a note title held by a marked
     * row. That half is not a courtesy - the name is spoken for by a row the screen does not draw, and without the
     * sentence the refusal looks arbitrary.
     *
     * WHY NO WRITE COUNTER, and the named cost: see this file's header. Two windows renaming one tag answer
     * last-write-wins.
     */
    @Transactional
    public Tag renameTag(UUID tagId, String rawNewName, String caller) {
        String name = requireName(rawNewName, "rename");
        CallerLogin.requireName(caller, "tag", "rename");

        Tag row = requireTagOfCaller(tagId, caller, "rename");

        if (name.equals(row.getName())) {
            LOGGER.debug("Renaming tag {} to the name it already carries: nothing was written.", tagId);
            return row;
        }

        Optional<Tag> clash = tags.findTagOfCallerNamed(caller, name).filter(other -> !other.getId().equals(row.getId()));
        if (clash.isPresent()) {
            throw refusalForTakenName(name, clash.get(), "rename");
        }

        row.setName(name);
        return tags.save(row);
    }

    /**
     * THE RECOLOUR: both faces, in one act, or nothing.
     *
     * WHY ONE WRITE AND NOT TWO: the pair is one decision ({@link #requireColourPair} carries the ruling and the table's
     * own CHECK says the same), and two saves could leave a row holding one face between them - which is the state the
     * pair rule exists to make impossible. Whether the pair changed or not is answered before the save, so a recolour
     * to the colour a tag already wears writes nothing.
     *
     * WHAT A RECOLOUR DOES NOT TOUCH: the name, the identifier, the owner, the flag, the creation date, and every note
     * that carries the tag. WHAT IT MAY DO TO A MARKED TAG, and it is a choice named rather than a finding: it writes
     * it. No ruling says a marked tag may be renamed, recoloured or not, and refusing would be inventing a rule; the
     * picker cannot reach a marked tag today because its read filters the flag, so this path is reachable only by
     * naming an identifier. His word opens it.
     */
    @Transactional
    public Tag recolourTag(UUID tagId, String rawColorDay, String rawColorNight, String caller) {
        CallerLogin.requireName(caller, "tag", "recolour");

        TagColours pair = requireColourPair(rawColorDay, rawColorNight, "recolour");
        Tag row = requireTagOfCaller(tagId, caller, "recolour");

        if (java.util.Objects.equals(pair.day(), row.getColorDay())
                && java.util.Objects.equals(pair.night(), row.getColorNight())) {
            LOGGER.debug("Recolouring tag {} to the pair it already carries: nothing was written.", tagId);
            return row;
        }

        row.setColorDay(pair.day());
        row.setColorNight(pair.night());
        return tags.save(row);
    }

    /**
     * THE SOFT DELETE of a tag: the flag, and nothing else.
     *
     * WHAT IT DOES NOT DO, all three named because each one is a rule someone could expect: it DELETES NO LINK (a
     * marked tag keeps its links - {@code p8_30}'s own column comment, and a bring-back finds what was labelled where
     * it was left); IT DELETES NO ROW (soft delete only, never purge, house rule - and the row keeps its NAME, which is
     * the fact the bring-back path exists to serve); and IT WRITES NOTHING when the tag is already marked.
     *
     * THE COST OF KEEPING THE LINKS, said rather than found later: a marked tag still counts against the 5-per-note cap
     * of a note whose visible tags are fewer than five, because {@code NoteTagRepository#countTagsOnNote} counts LINKS.
     * Ruling that away is his word; this act does not quietly decide it in a query.
     */
    @Transactional
    public Tag markTagInactive(UUID tagId, String caller) {
        CallerLogin.requireName(caller, "tag", "delete");

        Tag row = requireTagOfCaller(tagId, caller, "delete");

        if (!Boolean.TRUE.equals(row.getActive())) {
            LOGGER.debug("Marking tag {} inactive again: nothing was written.", tagId);
            return row;
        }

        row.setActive(false);
        return tags.save(row);
    }

    /**
     * PUT A TAG ON A NOTE - and the order of this method IS its ruling, because every step before a write exists to
     * keep a refused write from leaving a row behind.
     *
     * 1. THE NAME, as always on the way in.
     * 2. THE CALLER, from the credentials: a write of this application records who made it and refuses when no name is
     *    readable ({@code CallerLogin#requireName}, 401).
     * 3. THE NOTE - loaded, then judged by {@code OwnershipGuard#requiredNote} with the action named "tag". A note the
     *    database does not have is refused 400 in the words this application already uses for a body naming an
     *    identifier it does not have; a note that exists and is not the caller's is refused 403, and this happens
     *    BEFORE any tag lookup or creation so a stranger learns nothing about the caller's tags and costs the caller
     *    nothing. {@code OwnershipGuard}'s header carries why ownership comes before any other judgement; the same rule
     *    decides this order.
     * 4. THE TAG, found under the caller's own name - so a foreign tag cannot be reached by name at all - and created
     *    or brought back ONLY IF THE NOTE HAS ROOM for the link (step 5). The consequence is the point: a note already
     *    carrying five tags does not gain a tag row on the way to being refused. That is why the cap is judged before
     *    the creation here and not after it.
     * 5. THE ROOM, the Java half of the cap of five ({@code NoteTagRepository#countTagsOnNote}), asked AFTER the
     *    already-carries check below and for the reason that check exists: re-choosing a tag this note already carries
     *    writes nothing, and {@code p8_31}'s trigger counts the note's OTHER links so it agrees. A full note is refused
     *    with the trigger's own sentence, and nothing was written.
     * 6. THE LINK, one row of {@code note_tag}, keyed by the pair.
     *
     * WHY THE DATABASE'S OWN GUARD IS NOT ENOUGH, though it holds whatever this method and every other path writes:
     * section 40's item 8 rules two guards and two sentences, and the pre-check is what makes a refusal leave nothing
     * behind instead of leaving a tag row that no note carries.
     */
    @Transactional
    public TagLinkOutcome addTagToNote(UUID noteId, String rawName, String caller) {
        String name = requireName(rawName, "tag");
        CallerLogin.requireName(caller, "note", "tag");

        Note note = notes.findById(noteId)
                .orElseThrow(() -> new UnknownIdentifierException("This request names a note the database does not"
                        + " have: the tag was refused."));
        OwnershipGuard.requiredNote(note, caller, "tag");

        Optional<Tag> held = tags.findTagOfCallerNamed(caller, name);

        if (held.isPresent()) {
            Tag tag = held.get();

            if (tagLinks.countLinkOfNoteAndTag(noteId, tag.getId()) > 0) {
                LOGGER.debug("Tag {} already sits on note {}: nothing was written.", tag.getId(), noteId);
                return new TagLinkOutcome(tag, new NoteTag(noteId, tag.getId()), true, false);
            }

            requireRoomForAnotherTagOn(noteId);

            boolean broughtBack = !Boolean.TRUE.equals(tag.getActive());
            if (broughtBack) {
                requireRoomForAnotherTagName(caller);
                tag = bringBack(tag, caller);
            }

            return new TagLinkOutcome(tag, tagLinks.save(new NoteTag(noteId, tag.getId())), false, broughtBack);
        }

        requireRoomForAnotherTagOn(noteId);
        requireRoomForAnotherTagName(caller);

        Tag fresh = new Tag();
        fresh.setOwnerId(caller);
        fresh.setName(name);
        fresh.setActive(true);
        Tag created = tags.save(fresh);

        return new TagLinkOutcome(created, tagLinks.save(new NoteTag(noteId, created.getId())), false, false);
    }

    /**
     * TAKE ONE TAG OFF ONE NOTE: the link goes and the tag stays.
     *
     * WHY THE TAG ROW IS NEVER DELETED BY A REMOVAL: tags are shared by every note of their owner that carries them -
     * {@code p8_30}'s own column comment on {@code note_tag.tag_id} says it - so removing one link is removing one use
     * of a word and not the word. The tag keeps its name, its pair and its creation date for the next note, and the
     * soft delete of the tag itself is its own act ({@link #markTagInactive}).
     *
     * WHY THE CALLER'S OWN NAME AND NOT A TAG IDENTIFIER, and the consequence a caller can act on: this is the removal
     * of what the screen knows as a chip, and a chip carries a name. A name this account holds no tag under answers
     * NOTHING and no write - the same fail-closed shape {@code NoteRepository#countNotesOfCaller} gives a note
     * identifier nothing matches - and a name another account holds is not visible to this one at all, because the read
     * that found it filters on {@code owner_id}. The note is judged by the ownership guard first, as in {@link
     * #addTagToNote}: a caller who does not own the note is refused before the tag is looked at.
     */
    @Transactional
    public boolean removeTagFromNote(UUID noteId, String rawName, String caller) {
        String name = requireName(rawName, "untag");
        CallerLogin.requireName(caller, "note", "untag");

        Note note = notes.findById(noteId)
                .orElseThrow(() -> new UnknownIdentifierException("This request names a note the database does not"
                        + " have: the tag was refused."));
        OwnershipGuard.requiredNote(note, caller, "untag");

        Optional<Tag> held = tags.findTagOfCallerNamed(caller, name);
        if (held.isEmpty()) {
            LOGGER.debug("Note {} carries no tag named {} for this account: nothing was written.", noteId, name);
            return false;
        }

        Tag tag = held.get();
        if (tagLinks.countLinkOfNoteAndTag(noteId, tag.getId()) == 0) {
            LOGGER.debug("Tag {} does not sit on note {}: nothing was written.", tag.getId(), noteId);
            return false;
        }

        tagLinks.deleteById(new NoteTagKey(noteId, tag.getId()));
        return true;
    }

    // ------------------------------------------------------------------------------------------------- THE READS

    /**
     * THE PICKER'S LIST: this caller's ACTIVE tags, one page, in the order {@code TagRepository} spells and names.
     *
     * WHY AN EMPTY PAGE AND NOT A REFUSAL when the credentials name nobody: this is the shape row 5 commit 3 established
     * for every list read of this application - a caller is carried into the statement, and a caller that is nothing is
     * a value no row matches. {@code TagController} reads the name out of the credentials the same way
     * {@code NoteController} reads it for the note list; the difference here is one statement saved, not a rule
     * changed, and it is written down rather than left to be read as an inconsistency.
     */
    public Page<TagDTO> findTagsOfCaller(Pageable pageable, String caller) {
        if (caller == null || caller.isBlank()) {
            LOGGER.warn("Answering the tag list with no rows: the credentials this request arrived with name no user.");
            return Page.empty(pageable);
        }

        return tags.findActiveTagsOfCaller(caller, pageable).map(TagDTO::fromTag);
    }

    /**
     * EVERY NOTE THIS CALLER CARRIES THIS TAG ON, ANYWHERE - the read docs/P8-PLAN.md section 40 named as the expensive
     * half and section 44 named as the last thing stage 1 owed.
     *
     * THE THREE ANSWERS, in the order they are decided:
     *  1. a name that is absent, blank or unusable, or a caller the credentials do not name -> an EMPTY page, asked and
     *     answered without a statement. {@link #nameOrNull} carries why a read answers nothing where a write refuses.
     *  2. a name this account holds no ACTIVE tag under -> an EMPTY page, and this is the half a reader may expect to
     *     be a 404. It is not, for two reasons that are both rulings. A filter is a read of a set and not an ask for a
     *     row: the ask is "which notes", and the honest answer to a tag no note carries is no notes. And a MARKED tag
     *     hides from filtering by the ruling of {@code p8_30}'s own comment on the flag - so a name whose tag was
     *     marked inactive answers no notes, which is the same answer an absent name gives and is the correct one: the
     *     read must not resurrect a tag the screen agreed to hide, and bringing it back is its own act ({@link
     *     #createTag} on that same name). A 404 would also announce that this name means something under somebody
     *     else's account, which is the leak {@code OwnershipGuard}'s sentences are written to avoid.
     *  3. a name this account holds an active tag under -> the page of that account's ACTIVE notes that carry it,
     *     newest first, from {@code NoteTagRepository#findNotesOfCallerCarryingTag}, which is the statement the
     *     {@code idx_note_tag_tag_id} index of {@code p8_30} was created for. Marked notes are filtered out - a marked
     *     row is invisible to every list of this application except the trash one, and this is a list; its links stay
     *     where they are for the restore that may bring it back.
     *
     * WHY THE NAME IS NORMALISED BEFORE THE LOOKUP AND NOT LEFT AS TYPED, which is the half that makes filtering work
     * at all: the column stores the normalised spelling, so {@code urgent}, {@code URGENT} and {@code Urgent} all reach
     * the same tag row and the same notes. Typing a tag name in the picker is not a case-matching exercise.
     */
    public Page<Note> findNotesCarryingTagName(String rawName, Pageable pageable, String caller) {
        String name = nameOrNull(rawName);
        if (name == null || caller == null || caller.isBlank()) {
            LOGGER.debug("Answering the tagged-note read with no rows: {} was named and the credentials name {}.",
                    rawName == null ? "no tag name" : "a tag name that cannot be used",
                    caller == null ? "no user" : "a user");
            return Page.empty(pageable);
        }

        Optional<Tag> held = tags.findTagOfCallerNamed(caller, name);
        if (held.isEmpty() || !Boolean.TRUE.equals(held.get().getActive())) {
            return Page.empty(pageable);
        }

        return tagLinks.findNotesOfCallerCarryingTag(held.get().getId(), pageable, caller);
    }

    /**
     * P8 STAGE 2 (2026-11-09): THE CHIPS OF A PAGE OF NOTE ROWS, asked in ONE read - the link pairs the notes table needs
     * for the rows it is already holding, in {@code dto/TagNoteLinkDTO}'s flat shape.
     *
     * THE FOUR ANSWERS, in the order they are decided, and the FIRST TWO ASK NO STATEMENT AT ALL:
     *  1. no caller, or an empty list of note ids -> an empty list, without reaching either repository. A read that asks
     *     nothing gets nothing, and this one then never depends on how a given Hibernate renders {@code IN} over an
     *     empty collection - a shape that has changed across major versions and that no test of this suite can read.
     *  2. more ids than {@link #MAX_NOTES_PER_CHIP_READ} -> {@code InvalidTagValueException} (400), the refusal asked
     *     BEFORE either repository is reached, for the reason that constant's header gives.
     *  3. links that exist but no ACTIVE tag of THIS caller among them -> an empty list. This is the cross-account half
     *     and the marked-tag half answering together: {@code findActiveTagsOfCallerWithIds} filters both, so a link to a
     *     stranger's tag and a link to a tag this account marked both draw no chip. {@code
     *     repository/NoteTagRepository#findLinksOfNotes}'s header names why the OWNER filter living on the tag side is
     *     enough, and {@code p8_31}'s trigger is what guarantees it in the data.
     *  4. links and tags that both answer -> one row per LINK, in the order {@code
     *     NoteTagRepository#findLinksOfNotes} spells it ({@code noteId, tagId} - the table's own primary-key order),
     *     which is a STABLE order and not a ruled one: WHICH ORDER A NOTE'S CHIPS ARE DRAWN IN stays docs/P8-PLAN.md
     *     section 40's open item 2, unwritten and the owner's to rule. Two notes carrying the same tag draw the same TAG
     *     row, so they draw the same word and the same colour pair.
     *
     * WHY TWO STATEMENTS AND NOT ONE JOIN: {@code NoteTag} is an {@code @IdClass} row of two ids with NO mapped relation
     * to {@code Tag} - the mapping {@code model/NoteTagKey} pins - and an entity join across an unmapped pair is a shape
     * this repository has never needed and no test here can prove offline, because {@code backend/src/test} reaches no
     * database. Two statements over two mapped entities are provable the way every other read of this class is provable,
     * and the second one is bounded by the distinct tag ids the first one produced (at most 5 per note, the ruled cap).
     * The cost is named plainly: one extra round trip per notes page, and a second statement whose IN list is bounded by
     * {@code MAX_TAGS_PER_NOTE} times the note ids asked for.
     *
     * WHAT THIS READ DOES NOT DO: it does not refuse a note id that is not the caller's, and it does not answer one. A
     * link to a note this caller does not own can only join a tag this caller does not own - which answer 3 already
     * drops - so there is nothing here for a 403 to say. Soft deleted NOTE rows keep their links (the ruling
     * {@code findNotesCarryingTagName}'s header names for the same shape), so a trash row still carries its chips.
     */
    public List<TagNoteLinkDTO> findTagLinksOfNotes(List<UUID> noteIds, String caller) {
        if (caller == null || caller.isBlank() || noteIds == null || noteIds.isEmpty()) {
            LOGGER.debug("Answering the chip read with no rows: {} note ids named and the credentials name {}.",
                    noteIds == null ? "no list" : Integer.toString(noteIds.size()),
                    caller == null ? "no user" : "a user");
            return List.of();
        }

        if (noteIds.size() > MAX_NOTES_PER_CHIP_READ) {
            throw new InvalidTagValueException("The tag read covers at most " + MAX_NOTES_PER_CHIP_READ
                    + " note rows at a time: this request names " + noteIds.size() + " and was refused.");
        }

        List<NoteTag> links = tagLinks.findLinksOfNotes(noteIds);
        if (links.isEmpty()) {
            return List.of();
        }

        Set<UUID> tagIds = new LinkedHashSet<>();
        for (NoteTag link : links) {
            tagIds.add(link.getTagId());
        }

        Map<UUID, Tag> heldByCaller = new LinkedHashMap<>();
        for (Tag tag : tags.findActiveTagsOfCallerWithIds(caller, tagIds)) {
            heldByCaller.put(tag.getId(), tag);
        }

        List<TagNoteLinkDTO> answer = new ArrayList<>();
        for (NoteTag link : links) {
            Tag tag = heldByCaller.get(link.getTagId());
            if (tag != null) {
                answer.add(TagNoteLinkDTO.fromLink(link, tag));
            }
        }

        return answer;
    }

    // -------------------------------------------------------------------------------------------- THE SHARED BITS

    /** The tag this caller may write, or the refusal that says they may not - 400 for an identifier the database does
     *  not have, 403 for a tag that exists and is not theirs, in that order and for the reason {@code
     *  OwnershipGuard}'s header gives: a stranger is refused and learns nothing about the row. */
    private Tag requireTagOfCaller(UUID tagId, String caller, String action) {
        Tag row = tags.findById(tagId)
                .orElseThrow(() -> new UnknownIdentifierException("This request names a tag the database does not have:"
                        + " the " + action + " was refused."));
        return OwnershipGuard.requiredTag(row, caller, action);
    }

    /** The 5-per-note guard, in the trigger's OWN sentence - one voice for the refusal this application makes before a
     *  write and the refusal {@code p8_31}'s trigger makes whatever any path writes. Asked of
     *  {@code NoteTagRepository#countTagsOnNote}, which counts LINKS for the reason its own header names. */
    private void requireRoomForAnotherTagOn(UUID noteId) {
        long carried = tagLinks.countTagsOnNote(noteId);
        if (carried >= MAX_TAGS_PER_NOTE) {
            throw new TagCapExceededException(TagCapExceededException.NOTE_CAP_SENTENCE);
        }
    }

    /** The 50-name guard, the cap that is nowhere in the database (docs/P8-PLAN.md section 43) and so is judged on the
     *  caller's ACTIVE tag rows. */
    private void requireRoomForAnotherTagName(String caller) {
        long held = tags.countActiveTagsOfCaller(caller);
        if (held >= MAX_TAG_NAMES_PER_ACCOUNT) {
            throw new TagCapExceededException(TagCapExceededException.NAME_CAP_SENTENCE);
        }
    }

    private Tag createOrBringBack(String name, String caller) {
        Optional<Tag> held = tags.findTagOfCallerNamed(caller, name);

        if (held.isEmpty()) {
            requireRoomForAnotherTagName(caller);

            Tag fresh = new Tag();
            fresh.setOwnerId(caller);
            fresh.setName(name);
            fresh.setActive(true);
            return tags.save(fresh);
        }

        Tag row = held.get();
        if (Boolean.TRUE.equals(row.getActive())) {
            return row;
        }

        requireRoomForAnotherTagName(caller);
        return bringBack(row, caller);
    }

    private Tag bringBack(Tag row, String caller) {
        row.setActive(true);
        LOGGER.info("Bringing tag {} (name {}) back for account {}: a soft-deleted tag keeps its name, and this"
                + " application brings the row back rather than invent a second one.", row.getId(), row.getName(),
                caller);
        return tags.save(row);
    }

    /** The clash sentence, built in one place for the two sites that can clash: a rename, and a stage-2 write that
     *  names a name. The second sentence names the row the panel is hiding, in the voice {@code TitleGuard} uses. */
    private static DuplicateTagNameException refusalForTakenName(String name, Tag clashRow, String action) {
        StringBuilder sentence = new StringBuilder("This account already has a tag called ").append(name)
                .append(": the ").append(action).append(" was refused.");
        if (!Boolean.TRUE.equals(clashRow.getActive())) {
            sentence.append(" The tag that already holds this name is marked deleted: bring it back, or rename it,")
                    .append(" before writing another one with that name.");
        }
        return new DuplicateTagNameException(sentence.toString());
    }
}
