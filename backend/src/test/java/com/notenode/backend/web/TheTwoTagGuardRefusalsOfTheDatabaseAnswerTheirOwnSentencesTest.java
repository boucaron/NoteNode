package com.notenode.backend.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;

import com.notenode.backend.HarnessPageable;
import com.notenode.backend.controller.TagController;
import com.notenode.backend.exception.DuplicateTagNameException;
import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.InvalidTagValueException;
import com.notenode.backend.exception.TagCapExceededException;
import com.notenode.backend.model.Tag;
import com.notenode.backend.service.OwnershipGuard;
import com.notenode.backend.service.TagService;

/*
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 45's fourth owed test path): SQLSTATE 23514 -
 * {@code check_violation} - WHICH IS NOW POSSIBLE in this application, because the owner applied
 * {@code setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL} by his own hand (docs/P8-PLAN.md section 44) and both
 * of its guards raise that code ON PURPOSE. One SQLSTATE carries TWO refusals of two different rules, a note carrying a
 * sixth tag and a tag sitting on another account's note, and a trigger names no constraint the application could read:
 * the only thing that tells them apart is the MESSAGE each guard writes. This file is the pin that the mapping tells
 * them apart correctly, that the database's own words do not go on the wire, and that the three neighbours of the new
 * branch are not swallowed by it.
 *
 * WHY THE CAUSE CHAINS ARE HAND-BUILT, in the idiom {@code TheCauseWalkOfTheErrorAdviceAndARefusalThatNamedNoFieldAre
 * WalkedOnceTest} uses for its own rows (that file already drives {@code handleDataIntegrityViolation} directly with a
 * hand-built chain): this suite has NO {@code PSQLException} fixture and reaches no database - 0 {@code @SpringBootTest},
 * 0 {@code @DataJpaTest}, 0 {@code jdbc:} in {@code backend/src/test} - so the only way to hand the handler a 23514 at
 * all is to build one, and a {@code java.sql.SQLException} carrying a SQL state is exactly what the shipped walk reads.
 * The chain shape is the measured live one (Spring's wrapper over Jakarta Persistence's over Hibernate's over the
 * driver's exception), so a single {@code getCause()} would have missed the number, which is why {@code sqlStateOf} and
 * the new {@code sqlMessageOf} walk.
 *
 * THE COUPLING, SAID RATHER THAN LEFT TO BE DISCOVERED (it is docs/P8-PLAN.md section 45's decision (8), written out
 * loud because it is a COST): {@code web/ApiProblemAdvice} matches the two refusals on the OPENING of the sentence each
 * guard raises. If the wording of {@code p8_31} ever moves and this mapping does not, the refusal does not answer the
 * wrong thing - it falls back to today's 500 and the plain sentence, which is the honest shape that already exists for a
 * data-integrity failure this writing has not named. That fallback is asserted below as well as the named refusals, so
 * the coupling is a tested fact and not a promise in a comment. And the strings themselves are compared against the text
 * of the applied file in the last row of this file, which is the half that makes the coupling checkable at all.
 *
 * ONE HONEST LIMIT ON THE THREE HANDLER ROWS. No address of this application can throw a tag refusal YET: stage 1 opened
 * TWO READS and no write (docs/P8-PLAN.md section 45 decision (5), counted in {@code
 * controller/TagControllerTest#theTagControllerCarriesTwoReadAddressesAndNoWriteAddressOfAnyKind}). The three new
 * mappings are therefore driven through the REAL tag READ addresses with the service mocked to throw - the same
 * stand-alone-MockMvc harness every controller test of this repository uses - which proves the mapping, the status and
 * the {@code application/problem+json} shape, and proves NOTHING about a write body, which stage 2 has to name. Writing
 * them as a direct handler call would prove the status and the sentence and leave the content type unproven, and this
 * repository has measured twice that a refusal reaching a caller with no body is the failure mode this advice class was
 * built to close.
 *
 * WHAT THIS FILE CANNOT PROVE, said before any row below is read (G46): it never reaches the database, so it cannot
 * prove that {@code refuse_sixth_tag_per_note} or {@code refuse_note_tag_across_accounts} RAISES anything - that is a
 * fact of the owner's applied run, quoted in docs/P8-PLAN.md section 44 from his own pasted output, and this hand has no
 * {@code psql} on its PATH and has taken no connection. It also does not prove the driver's exact message text for a
 * formatted {@code RAISE EXCEPTION '... % ...'}: it proves that a message BEGINNING with the guard's opening is mapped
 * to the right status and the right sentence, which is the mapping's own claim.
 */
class TheTwoTagGuardRefusalsOfTheDatabaseAnswerTheirOwnSentencesTest {

    /** The four sentences this class writes itself, spelled out rather than reached for through reflection: a change to
     *  one of them is a change a reader should have to notice. */
    private static final String RECORD_REFUSED_SENTENCE = "The record refused this write: nothing was changed.";
    private static final String MISSING_VALUE_SENTENCE =
            "This request names nothing where the record requires a value: the write was refused.";
    private static final String MISSING_FOLDER_SENTENCE =
            "This request names a folder the tree does not have: the write was refused.";
    private static final String TAKEN_VALUE_SENTENCE =
            "The value this write names is one the record already holds: the write was refused.";

    /** THE GUARD'S SENTENCE, reached through the shipped guard rather than typed a third time: the point of
     *  {@code OwnershipGuard#refusalFor} is that the application's pre-write refusal and the TABLE's refusal are ONE
     *  voice, and the only honest way to assert that is to ask both of them. */
    private static final String GUARD_SENTENCE_FOR_A_FOREIGN_TAG = OwnershipGuard.refusalFor("tag", "tag");

    private static WebRequest requestFor(String path) {
        return new ServletWebRequest(new MockHttpServletRequest("POST", path));
    }

    /** The chain a live write actually carries: Spring's translation over the driver's exception, built by hand because
     *  this suite has no driver to hand one. */
    private static DataIntegrityViolationException raisedBy(String message, String sqlState) {
        return new DataIntegrityViolationException("the wrapper Spring builds over what Hibernate reported",
                new SQLException(message, sqlState));
    }

    private static ResponseEntity<Object> adviceHandles(String message, String sqlState) {
        return new ApiProblemAdvice().handleDataIntegrityViolation(raisedBy(message, sqlState),
                requestFor("/tags/notes"));
    }

    private static String detailOf(ResponseEntity<Object> response) {
        return assertInstanceOf(ProblemDetail.class, response.getBody()).getDetail();
    }

    // ------------------------------------------------------------------ the two guards of p8_31, told apart

    /** THE CAP GUARD, {@code refuse_sixth_tag_per_note}. Its raised text is quoted BYTE FOR BYTE into
     *  {@code TagCapExceededException.NOTE_CAP_SENTENCE}, which is the value the Java-side guard refuses with BEFORE a
     *  write - section 40's item 8, "the cap needs guarding in both the database and the screen, which is two refusals
     *  and two sentences", made testable: two windows read ONE sentence for one fact. */
    @Test
    void theCapGuardOfTheDatabaseIsAnsweredWithTheSameSentenceThisApplicationRefusesWithBeforeAWrite() {
        ResponseEntity<Object> response = adviceHandles(TagCapExceededException.NOTE_CAP_SENTENCE, "23514");

        assertEquals(409, response.getStatusCode().value(), "the DATA is what is full, which is the status this class"
                + " already uses for a duplicate title, an existing identifier and a stale counter - and a caller"
                + " refused at a cap has an action: remove a tag");
        assertEquals(TagCapExceededException.NOTE_CAP_SENTENCE, detailOf(response),
                "the trigger's own words, carried - not the generic 500 sentence this class falls back to for a state"
                        + " it has not named");
    }

    /** THE CAP GUARD AGAIN, through the message PostgreSQL actually raises: a cap of five named in a sentence this
     *  writing has not quoted, but which BEGINS with the quoted opening. This is the row that pins the STARTS-WITH
     *  choice, which is what makes the mapping survive Postgres' own additions to the text. */
    @Test
    void theCapRefusalIsMatchedByTheOpeningOfTheSentenceSoTheDatabasesOwnAdditionsDoNotBreakIt() {
        ResponseEntity<Object> response = adviceHandles(
                TagCapExceededException.NOTE_CAP_SENTENCE + " Detail: 5 links were found for note c07a0002.", "23514");

        assertEquals(409, response.getStatusCode().value());
        assertEquals(TagCapExceededException.NOTE_CAP_SENTENCE, detailOf(response),
                "the extra words the database added stay off the wire and the caller is answered with this"
                        + " application's sentence - the mapping reads the OPENING because a trigger's message is the"
                        + " database's to format");
    }

    /** THE ACCOUNT GUARD, {@code refuse_note_tag_across_accounts}. Its own sentence names FOUR stored values - the tag
     *  name, the tag's owner, the note's title and the note's owner - and this application's standing rule is that a
     *  refusal never names a stored owner, because a refusal must not be a way to read somebody's login out of a row.
     *  The caller is answered with the guard's OWN pre-write sentence and the database's words stay where they already
     *  stay for every other table refusal this class maps: in the log, and in the cause this handler carries. */
    @Test
    void theCrossAccountGuardIsAnsweredWithTheGuardsOwnSentenceAndNotWithTheLoginTheDatabaseNamed() {
        String raisedByTheTable = "A tag belongs to one account. URGENT belongs to alice and My private note belongs"
                + " to bob";

        ResponseEntity<Object> response = adviceHandles(raisedByTheTable, "23514");

        assertEquals(403, response.getStatusCode().value(), "the same status the application's own ownership guard"
                + " answers (OwnershipGuard -> ForeignRowException -> 403), so a table's refusal and a service's refusal"
                + " are not two different answers to one fact");
        assertEquals(GUARD_SENTENCE_FOR_A_FOREIGN_TAG, detailOf(response));

        assertFalse(detailOf(response).contains("alice"), "the tag owner stays off the wire");
        assertFalse(detailOf(response).contains("bob"), "and so does the note owner");
        assertFalse(detailOf(response).contains("My private note"), "and so does the note's TITLE, which the database's"
                + " sentence names and which a caller could read as somebody else's document");
        assertFalse(detailOf(response).contains("URGENT"), "the tag name stays too: the refusal says what was refused"
                + " and not what it found");

        // THE HAND-BUILT CHAIN KEEPS THE DATABASE'S WORDS WHERE THEY ALREADY ARE, which this row checks rather than
        // asserts in a comment: the cause the handler carries is the SQLException with the full text on it.
        assertInstanceOf(SQLException.class, raisedBy(raisedByTheTable, "23514").getCause());
        assertTrue(raisedBy(raisedByTheTable, "23514").getCause().getMessage().contains("alice"),
                "the words are NOT destroyed - they are in the exception the log already keeps, exactly as they are for"
                        + " every other table refusal this method maps; what is refused is putting them on the response");
    }

    /** THE GUARD AND THE TABLE ANSWER THE SAME WORDS, measured from both sides in one row. The left half asks the shipped
     *  guard to refuse a foreign tag row; the right half asks the advice to answer the table's refusal of the same fact.
     *  If either moves, this row goes red - which is the only way "one voice, not two sentences" (the claim
     *  {@code OwnershipGuard}'s own javadoc makes) is more than a claim. */
    @Test
    void theApplicationsOwnGuardAndTheDatabasesGuardRefuseATagInTheSameWords() {
        Tag foreign = new Tag();
        foreign.setOwnerId("someone-else");
        foreign.setName("URGENT");
        foreign.setActive(Boolean.TRUE);

        ForeignRowException guardRefusal = org.junit.jupiter.api.Assertions.assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredTag(foreign, "notenodedemo", "tag"));

        assertEquals("This tag belongs to another account: the tag was refused.", guardRefusal.getMessage());
        assertEquals(OwnershipGuard.refusalFor("tag", "tag"), guardRefusal.getMessage(),
                "refusalFor exposes the sentence the guard already builds; it does not build a second one");
        assertEquals(GUARD_SENTENCE_FOR_A_FOREIGN_TAG,
                detailOf(adviceHandles("A tag belongs to one account. URGENT belongs to alice and A note belongs to bob",
                        "23514")),
                "and the advice answers the table's refusal with THAT sentence - one voice for one fact, which is what"
                        + " this file's name is about");
    }

    /** A 23514 this writing has NOT named - the third sentence of {@code refuse_note_tag_across_accounts} about a link
     *  naming a row that is not there, or one of the seven CHECKs of {@code public.tag} - keeps today's status and the
     *  plain sentence. Pinned because naming a refusal for a failure this application has never been measured answering
     *  is how a mapping starts lying, and that rule is {@code handleDataIntegrityViolation}'s own. */
    @Test
    void aCheckRefusalThisWritingHasNotNamedKeepsTodaysStatusAndThePlainSentence() {
        ResponseEntity<Object> linkNamesNothing = adviceHandles(
                "A tag link names a row that does not exist: tag 00000000-0000-0000-0000-000000000000 on note"
                        + " 00000000-0000-0000-0000-000000000000", "23514");
        assertEquals(500, linkNamesNothing.getStatusCode().value());
        assertEquals(RECORD_REFUSED_SENTENCE, detailOf(linkNamesNothing),
                "the named branch did not swallow a neighbour of its own state - which is the difference between a"
                        + " mapping and a guess");

        ResponseEntity<Object> aCheckOfTheTable = adviceHandles(
                "new row for relation \"tag\" violates check constraint \"ck_tag_name_is_uppercase\"", "23514");
        assertEquals(500, aCheckOfTheTable.getStatusCode().value());
        assertEquals(RECORD_REFUSED_SENTENCE, detailOf(aCheckOfTheTable), "and a CHECK the application is expected to"
                + " refuse earlier is answered the same honest way: this writing does not name a refusal it has never"
                + " measured this application producing");

        ResponseEntity<Object> noMessageAtAll = adviceHandles("", "23514");
        assertEquals(500, noMessageAtAll.getStatusCode().value(), "a driver that named no words lands in the same"
                + " fallback - the walk reads a message and does not invent one");
    }

    /** THE THREE NEIGHBOURS ARE UNMOVED. The new branch sits beside 23502, 23503 and 23505 in one method, and the risk
     *  of adding a branch to a cause walk is the neighbour swallowed. Each is run here, beside the new one, with the
     *  status and the sentence it has carried since the `b2` ruling of 2026-11-01. */
    @Test
    void theThreeNamedStatesKeepTheirOwnStatusAndTheirOwnSentenceBesideTheNewBranch() {
        ResponseEntity<Object> notNull = adviceHandles(
                "null value in column \"name\" of relation \"tag\" violates not-null constraint", "23502");
        assertEquals(400, notNull.getStatusCode().value());
        assertEquals(MISSING_VALUE_SENTENCE, detailOf(notNull));

        ResponseEntity<Object> foreignKey = adviceHandles(
                "insert or update on table \"note_tag\" violates foreign key constraint \"fk_note_tag_note\"", "23503");
        assertEquals(400, foreignKey.getStatusCode().value());
        assertEquals(MISSING_FOLDER_SENTENCE, detailOf(foreignKey), "the sentence names a FOLDER because every foreign"
                + " key a request body can name in this schema points at public.notenode - which is what the `b2`"
                + " reading measured, and the mapping keeps it rather than generalising it");

        ResponseEntity<Object> unique = adviceHandles(
                "duplicate key value violates unique constraint \"uq_tag_owner_name\"", "23505");
        assertEquals(409, unique.getStatusCode().value(), "and this one matters twice over for tags: the race this"
                + " application can actually produce is two windows renaming two tags onto one name, and TagRepository's"
                + " own header says the table refuses the second with 23505 - which lands here, at the sentence for a"
                + " value the record already holds");
        assertEquals(TAKEN_VALUE_SENTENCE, detailOf(unique));

        ResponseEntity<Object> cap = adviceHandles(TagCapExceededException.NOTE_CAP_SENTENCE, "23514");
        assertEquals(409, cap.getStatusCode().value());
        assertEquals(TagCapExceededException.NOTE_CAP_SENTENCE, detailOf(cap));
    }

    // ------------------------------------------------- the three new mappings, at the shape they will be reached in

    /** THE TAG VALUE REFUSAL (400), THE NAME CLASH (409) AND THE CAP (409), each in the one
     *  {@code application/problem+json} shape this application answers every refusal in. Driven through the REAL
     *  {@code TagController} with its service mocked to throw, which is how every refusal of this repository is tested -
     *  and named as such, because the write addresses that will really throw these three do not exist yet (stage 2's
     *  picker). What is proven is the mapping, the status and the body shape; what is NOT proven is a write body, which
     *  no ruling of section 40 names. */
    @Test
    void eachNewTagMappingAnswersItsOwnStatusAndCarriesTheRefusingSitesOwnSentenceInOneBody() throws Exception {
        org.springframework.test.web.servlet.MvcResult badValue = refusalThroughAnAddress(new InvalidTagValueException(
                "A tag name is at most 64 characters: this one is 65 and was not shortened - the tag was refused."));
        assertEquals(400, badValue.getResponse().getStatus(), "the REQUEST names a value the record cannot hold - the"
                + " reasoning this class already gives for an unknown identifier, a missing counter and the 23502 half"
                + " of handleDataIntegrityViolation");

        org.springframework.test.web.servlet.MvcResult clash = refusalThroughAnAddress(new DuplicateTagNameException(
                "This account already has a tag called LATER: the rename was refused."));
        assertEquals(409, clash.getResponse().getStatus(), "well-formed request, conflicting DATA, and the row in the"
                + " way is one the caller can see, rename or bring back");

        org.springframework.test.web.servlet.MvcResult nameCap = refusalThroughAnAddress(new TagCapExceededException(
                TagCapExceededException.NAME_CAP_SENTENCE));
        assertEquals(409, nameCap.getResponse().getStatus(), "both caps of the owner's ruling ride one mapping because"
                + " both are a fact about a COUNT");

        assertProblemShapeOf(badValue, 400, "A tag name is at most 64 characters: this one is 65 and was not shortened"
                + " - the tag was refused.");
        assertProblemShapeOf(clash, 409, "This account already has a tag called LATER: the rename was refused.");
        assertProblemShapeOf(nameCap, 409, TagCapExceededException.NAME_CAP_SENTENCE);
    }

    /** THE ONE ERROR SHAPE, checked on the body as the caller receives it: RFC-9457 ProblemDetail with {@code detail}
     *  carrying the refusing site's own sentence VERBATIM, plus {@code title}, {@code status} and {@code instance}. Read
     *  off the written-out JSON rather than off a ProblemDetail object, because the JSON is what a caller parses. */
    private static void assertProblemShapeOf(org.springframework.test.web.servlet.MvcResult result, int expectedStatus,
            String expectedDetail) throws Exception {
        com.fasterxml.jackson.databind.JsonNode body = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(result.getResponse().getContentAsString());

        assertEquals(expectedStatus, body.get("status").asInt());
        assertEquals(expectedDetail, body.get("detail").asText(),
                "the sentence the refusing site built - TagService for a bad value or a clash, TagCapExceededException"
                        + " for a cap - carried verbatim and invented by nobody");
        assertTrue(body.hasNonNull("title"), "the framework's own title, which this class deliberately does not write");
        assertTrue(body.hasNonNull("instance"), "the path the request came to, which this class deliberately does not"
                + " invent either (its own header: hand-building a ProblemDetail would mean inventing title and"
                        + " instance, and this application does not)");
        assertEquals(expectedStatus, result.getResponse().getStatus(), "the HTTP status of the response and the status"
                + " inside its body agree, which is the pair a caller reads");
    }

    /** The harness the row above needs: the real shipped controller, its service mocked to throw the refusal under test,
     *  the advice installed by hand (standaloneSetup does not pick a {@code @RestControllerAdvice} up on its own -
     *  measured at P5.9 commit C1) and the page resolver put in by hand. NO security filter chain, NO database, NO live
     *  stack, and nothing left this suite: no request was sent anywhere outside this JVM. */
    private static org.springframework.test.web.servlet.MvcResult refusalThroughAnAddress(RuntimeException refusal)
            throws Exception {
        TagService service = mock(TagService.class);
        when(service.findTagsOfCaller(any(), any())).thenThrow(refusal);

        TagController controller = new TagController();
        ReflectionTestUtils.setField(controller, "tagService", service);

        MockMvc mvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                .setCustomArgumentResolvers(HarnessPageable.resolver())
                .build();

        return mvc.perform(get("/tags"))
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andReturn();
    }

    // ---------------------------------------------------- the two guard openings, against the applied file itself

    /** THE STRINGS THE MAPPING MATCHES ON ARE READ OUT OF THE FILE THE OWNER RAN, in its own text and with its own
     *  {@code ERRCODE} line, so that editing the SQL cannot quietly strand the mapping. This is the coupling stated as a
     *  test rather than left in a comment - and it is the only reading available to this hand: NO connection, NO query,
     *  NO {@code psql} (docs/P8-PLAN.md section 44: the live tables, constraints, functions and triggers are known to
     *  this repository ONLY through that section and the owner's own pasted output). The applied script is read as TEXT,
     *  the committed file, by walking up from the directory the build runs in - the same reading {@code
     *  model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest} takes. */
    @Test
    void theTwoGuardOpeningsThisClassMatchesOnAreInTheSqlFileTheOwnerRanAndBothRaiseTheStateThisClassMaps() {
        String applied = read("setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL");

        assertTrue(applied.contains("RAISE EXCEPTION '" + TagCapExceededException.NOTE_CAP_SENTENCE + "'"),
                "the cap guard raises the sentence this application refuses with, byte for byte - one protection, one"
                        + " voice");
        assertTrue(applied.contains("'A tag belongs to one account."),
                "the account guard's opening, which is the string ApiProblemAdvice matches on. The file formats it with"
                        + " '% belongs to % and % belongs to %' and the mapping does NOT try to match that half - it"
                        + " matches the opening, which is the part that is fixed text");
        long checkViolations = applied.lines().filter(line -> line.contains("USING ERRCODE = 'check_violation'"))
                .count();
        assertEquals(3, checkViolations, "THREE raises answer 23514 in the applied file, not two: the cap guard, the"
                + " account guard's owner-mismatch half, and the same function's 'a tag link names a row that does not"
                + " exist' half - which is why the unnamed 23514 fallback above is not dead code, it is the mapped"
                        + " answer to the third of them");

        assertFalse(applied.contains("RAISE EXCEPTION 'A tag belongs to one account. "
                + "This tag belongs to another account"), "the database's words and this application's words are two"
                + " different sentences on purpose, and the mapping's job is to answer with the second - so a SQL edit"
                + " that pasted this application's sentence into the trigger would be caught here as the thing it is"
                        + ": a collapse of two deliberately different voices");
    }

    /** THE COUPLING'S HONEST FALLBACK, pinned as a behaviour and not as a promise: if the SQL wording moves and this
     *  mapping does not, a caller is answered the plain 500 sentence rather than a wrong refusal. That is the cost of
     *  telling two guards apart by their words, and docs/P8-PLAN.md section 45 writes it down rather than leaving it to
     *  be discovered - this row is the same fact measured. */
    @Test
    void ifTheSqlSentenceEverMovesAndThisMappingDoesNotTheAnswerFallsBackRatherThanLying() {
        ResponseEntity<Object> movedWording = adviceHandles(
                "Six tags is more than the allowance for one note.", "23514");

        assertEquals(500, movedWording.getStatusCode().value());
        assertEquals(RECORD_REFUSED_SENTENCE, detailOf(movedWording),
                "the refusal a caller would have got before this mapping existed, and the shape this class keeps for a"
                        + " data-integrity failure it has not named - the drift would be visible as a 500, which is an"
                        + " honest failure, and not as a 409 with somebody else's sentence in it");
    }

    // --------------------------------------------------------------------------------------------- the helper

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
        throw new AssertionError(relative + " was not found by walking up from " + start + " - this row compares the"
                + " shipped mapping against the applied script and refuses to guess what the script says");
    }
}
