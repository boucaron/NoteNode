package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.MediaType;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.notenode.backend.HarnessPageable;
import com.notenode.backend.dto.TagDTO;
import com.notenode.backend.dto.TagNoteLinkDTO;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteTag;
import com.notenode.backend.model.Tag;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.RestoreOutcome;
import com.notenode.backend.service.RevisionGuard;
import com.notenode.backend.service.TagService;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 45's third owed test path): the two TAG READS at the MVC
 * layer - {@code GET /tags} (the picker's list) and {@code GET /tags/notes?tag=NAME} (the named read: every note of the
 * caller that carries that tag, ANYWHERE in the tree). The real {@code TagController}, its service mocked, the shipped
 * advice installed by hand and the page resolver put in by hand, in the harness every other list address of this
 * application is tested with.
 *
 * WHAT THIS FILE PINS, one line each:
 *  - PAGING, the ruled shape of P5.10 and nothing new: the default 50 and the ceiling 200 READ OUT OF the shipped
 *    {@code application.yaml} through {@code HarnessPageable} rather than written down a second time here, and
 *    {@code sort} refused - because every list of this application already carries an ORDER BY in the statement behind
 *    it and {@code web/Paging#orderedByTheQuery} is the one place that says so.
 *  - THE CALLER, read out of the credentials by {@code CallerLogin#loginOf} and handed to the service. Neither a body
 *    nor a query string can name an owner, which is the standing ruling of docs/P5.1-PLAN.md section 3.7 Q1; this row
 *    proves the tag reads obey it by naming a {@code caller=} query parameter and showing it changes nothing.
 *  - THE TAG NAME IS PASSED TO THE SERVICE AS TYPED, spaces and case included, and normalised there. That split is what
 *    makes {@code urgent}, {@code URGENT} and {@code " Urgent "} one filter, and the place it is decided is
 *    {@code TagService}, not the controller.
 *  - THE EMPTY ANSWER: {@code []} with {@code totalElements 0}, including for credentials that authenticate somebody and
 *    name nobody, and for a {@code tag} parameter that was not filled.
 *  - NO WRITE ADDRESS EXISTS YET, which is docs/P8-PLAN.md section 45's decision (5) and is counted here rather than
 *    left to be inferred from a diff. What it costs is written beside it: {@code TagService}'s rules have unit tests and
 *    no address, so the body / status / request shape of a tag write is stage 2's to name along with the picker.
 *  - NO NEW PERMISSION RULE was written for these two addresses and no existing one was widened: {@code
 *    config/SecurityConfig} still carries one {@code .anyRequest().hasAuthority(...)} rule and names no {@code /tags}
 *    matcher of its own.
 *
 * WHAT THIS FILE CANNOT PROVE, said before any row below is read (G46):
 *  - NO DATABASE, NO PERSISTENCE UNIT, NO SECURITY FILTER CHAIN. {@code MockMvcBuilders.standaloneSetup} runs no
 *    {@code @SpringBootTest} (0 in this suite, 0 {@code @DataJpaTest}, 0 {@code jdbc:}), so the page/size resolver is
 *    installed by hand here where Boot installs it in the shipped application, and the gate in front of these addresses
 *    is NOT exercised by this file - its own behaviour is {@code config/SecurityFilterChainAnswers401And403Test}'s
 *    reading, and whether an anonymous caller reaches {@code /tags} is a live reading on a restarted backend, which is
 *    the owner's hand alone.
 *  - THE STATEMENT BEHIND THE NAMED READ IS NEVER PARSED HERE. {@code NoteTagRepository#findNotesOfCallerCarryingTag} is
 *    a JPQL statement with a subselect over an entity no association maps; nothing of this suite parses it. If its
 *    grammar or the column behind it is wrong, the answer is a boot failure and not a red test (the standing limit
 *    {@code repository/TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest} and {@code model/
 *    TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest} both state, and docs/P8-PLAN.md section 45 names the owner's
 *    first boot as the reading that closes it).
 *  - Nothing was live at this stop: no request left this suite, no cookie was read, no login was entered, no browser was
 *    opened and backend 8104 was not touched.
 */
class TagControllerTest {

    /** A real account of this deployment, the one {@code NoteAttachmentListFilterTest} and
     *  {@code NoteOwnershipAcceptanceTest} name - because these rows are about WHICH ACCOUNT a list answers, and a name
     *  invented here would pin a shape the shipping code never meets. */
    private static final String CALLER = "notenodeallowed";

    private static final int DEFAULT_SIZE = HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE;
    private static final int CEILING = HarnessPageable.SHIPPED_MAX_PAGE_SIZE;

    private static final UUID TAG_ID = UUID.fromString("c07a0001-0000-4000-8000-000000000001");
    private static final UUID NOTE_ID = UUID.fromString("c07a0002-0000-4000-8000-000000000002");
    private static final UUID FOLDER_ID = UUID.fromString("c07a0003-0000-4000-8000-000000000003");

    private final TagService service = mock(TagService.class);

    // --------------------------------------------------------------------------------------------- the harness

    private MockMvc mvc() {
        TagController controller = new TagController();
        ReflectionTestUtils.setField(controller, "tagService", service);

        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                .setCustomArgumentResolvers(HarnessPageable.resolver())
                .build();
    }

    /** A bearer principal, the shape {@code NoteControllerTest} and {@code NoteAttachmentListFilterTest} build: a
     *  {@code JwtAuthenticationToken} whose principal IS the {@code Jwt}, which is the half docs/P6 measured for every
     *  {@code JwtAuthenticationToken} this application can hold. */
    private static JwtAuthenticationToken caller(String preferredUsername) {
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            claims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-11-09T07:00:00Z"), Instant.parse("2026-11-09T08:00:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), claims), List.of());
    }

    /** Credentials that authenticate somebody and name nobody - what {@code CallerLogin} answers {@code null} for, and
     *  what every read of this application answers with no rows. */
    private static TestingAuthenticationToken noNameAtAll() {
        return new TestingAuthenticationToken("no-claims-principal", "credentials-not-used", List.of());
    }

    private static Tag tag() {
        Tag tag = new Tag();
        tag.setId(TAG_ID);
        tag.setOwnerId(CALLER);
        tag.setName("URGENT");
        tag.setColorDay("#AABBCC");
        tag.setColorNight("#1d1d1d");
        tag.setActive(Boolean.TRUE);
        tag.setCreateDate(LocalDateTime.of(2026, 11, 9, 8, 30, 0, 0));
        return tag;
    }

    private static Note note() {
        Note note = new Note();
        note.setId(NOTE_ID);
        note.setTitle("a note carrying a tag");
        note.setContent("its body");
        note.setParentNotenodeId(FOLDER_ID);
        note.setOwnerId(CALLER);
        note.setActive(Boolean.TRUE);
        note.setRevision(0L);
        return note;
    }

    // ------------------------------------------------------------------------------------------------- paging

    /** THE DEFAULT, read out of the file the running application reads. {@code HarnessPageable} exists because a
     *  standalone harness does not run Boot's own auto-configuration, and 50 / 200 are read from the shipped
     *  {@code application.yaml} so a change to that file cannot leave this row green while the application moved. */
    @Test
    void theShippedDefaultPageSizeAndCeilingAreWhatApplicationYamlSaysAndBothAddressesUseThem() throws Exception {
        assertEquals(50, DEFAULT_SIZE, "read out of application.yaml, not written down a second time here");
        assertEquals(200, CEILING);

        when(service.findTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(TagDTO.fromTag(tag())), 0, DEFAULT_SIZE, 1));
        when(service.findNotesCarryingTagName(any(), any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(note()), 0, DEFAULT_SIZE, 1));

        mvc().perform(get("/tags").principal(caller(CALLER))).andExpect(status().isOk());
        mvc().perform(get("/tags/notes").param("tag", "URGENT").principal(caller(CALLER))).andExpect(status().isOk());

        ArgumentCaptor<Pageable> tags = ArgumentCaptor.forClass(Pageable.class);
        verify(service).findTagsOfCaller(tags.capture(), eq(CALLER));
        assertEquals(DEFAULT_SIZE, tags.getValue().getPageSize());
        assertEquals(0, tags.getValue().getPageNumber(), "page 0, the first page, which is what every list of this"
                + " application answers when the caller asks for none");

        ArgumentCaptor<Pageable> notes = ArgumentCaptor.forClass(Pageable.class);
        verify(service).findNotesCarryingTagName(any(), notes.capture(), eq(CALLER));
        assertEquals(DEFAULT_SIZE, notes.getValue().getPageSize());
        assertEquals(0, notes.getValue().getPageNumber());
    }

    /** THE CEILING, honoured and not answered with an error: a caller who asks for ten thousand rows is answered at the
     *  shipped cap, which is the standing P5.10 shape and not a new rule. */
    @Test
    void aRequestForMoreRowsThanTheCeilingIsAnsweredAtTheCeiling() throws Exception {
        when(service.findTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(TagDTO.fromTag(tag())), 0, CEILING, 900));

        mvc().perform(get("/tags").param("size", "10000").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(CEILING));

        ArgumentCaptor<Pageable> captured = ArgumentCaptor.forClass(Pageable.class);
        verify(service).findTagsOfCaller(captured.capture(), eq(CALLER));
        assertEquals(CEILING, captured.getValue().getPageSize(), "the cap is applied before the handler reaches the"
                + " service, so the size a page of this application can carry has one ceiling for every list of it");
    }

    /** SORT IS REFUSED, and the refusal is the shipped one: {@code web/Paging#orderedByTheQuery} drops the ordering a
     *  caller asked for, because every list of this application already has an ORDER BY in the statement behind it and
     *  which columns a caller may re-order a tag list by is a decision no phase has made. Pinned on BOTH addresses. */
    @Test
    void aSortAskedForIsDroppedBecauseEveryTagListAlreadyCarriesItsOwnOrder() throws Exception {
        when(service.findTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, 50, 0));
        when(service.findNotesCarryingTagName(any(), any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, 50, 0));

        mvc().perform(get("/tags").param("sort", "name").principal(caller(CALLER))).andExpect(status().isOk());
        mvc().perform(get("/tags/notes").param("tag", "URGENT").param("sort", "createDate,desc")
                .principal(caller(CALLER))).andExpect(status().isOk());

        ArgumentCaptor<Pageable> tags = ArgumentCaptor.forClass(Pageable.class);
        verify(service).findTagsOfCaller(tags.capture(), eq(CALLER));
        assertTrue(tags.getValue().getSort().isUnsorted(), "the tag list's order is the one TagRepository writes"
                + " (create_date DESC, then the identifier) - and a sort appended after that ORDER BY is at best a"
                + " contradiction the database has to resolve and at worst a statement it cannot parse");

        ArgumentCaptor<Pageable> notes = ArgumentCaptor.forClass(Pageable.class);
        verify(service).findNotesCarryingTagName(any(), notes.capture(), eq(CALLER));
        assertTrue(notes.getValue().getSort().isUnsorted(), "and the tagged-note list is newest note first for the same"
                + " reason; whether a screen sorts its own chips another way is docs/P8-PLAN.md section 40 open item 2,"
                + " which this read does not decide for it");
    }

    /** A page number IS honoured, which is what a paged list owes and what the refusal of {@code sort} does not extend
     *  to: {@code page} and {@code size} are respected and only the ordering is dropped. */
    @Test
    void aPageNumberIsHonouredAndCarriesNoOrderWithIt() throws Exception {
        when(service.findTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(3, 20, 60));

        mvc().perform(get("/tags").param("page", "3").param("size", "20").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.number").value(3))
                .andExpect(jsonPath("$.size").value(20));

        ArgumentCaptor<Pageable> captured = ArgumentCaptor.forClass(Pageable.class);
        verify(service).findTagsOfCaller(captured.capture(), eq(CALLER));
        assertEquals(3, captured.getValue().getPageNumber());
        assertEquals(20, captured.getValue().getPageSize());
        assertEquals(PageRequest.of(3, 20), captured.getValue(), "the page handed to the repository is the page asked"
                + " for, ordered by the query and nothing else");
    }

    // ------------------------------------------------------------------------------------------------- caller

    /** THE CALLER comes from the credentials and from nowhere else. A {@code caller=} query parameter is named here on
     *  purpose and shown to change nothing - the standing ruling of docs/P5.1-PLAN.md section 3.7 Q1 is that neither a
     *  body nor a query string can name an owner, and the judgement itself lives in the statements behind the service. */
    @Test
    void theCallerIsReadOutOfTheCredentialsAndAQueryParameterNamingOneChangesNothing() throws Exception {
        when(service.findTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, 50, 0));

        mvc().perform(get("/tags").param("caller", "someone-else").principal(caller(CALLER)))
                .andExpect(status().isOk());

        verify(service).findTagsOfCaller(any(), eq(CALLER));
    }

    /** Credentials that name nobody are handed to the service as {@code null}, and the service answers them an empty
     *  page - the shape every list read of this application has carried since P5.10, pinned here for the two new
     *  addresses rather than assumed to carry over. */
    @Test
    void credentialsThatNameNobodyAreHandedOnAsNothingAndAnswerAnEmptyPage() throws Exception {
        when(service.findTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, 50, 0));
        when(service.findNotesCarryingTagName(any(), any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, 50, 0));

        mvc().perform(get("/tags").principal(noNameAtAll()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0));

        mvc().perform(get("/tags/notes").param("tag", "URGENT").principal(noNameAtAll()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        // Credentials that name nobody reach the service as a null caller, which is what the two reads
        // answer with no rows and no statement (service/TagServiceTest pins that half).
        verify(service).findTagsOfCaller(any(), isNull());
        verify(service).findNotesCarryingTagName(eq("URGENT"), any(), isNull());
    }

    // ------------------------------------------------------------------------------------------------ the body

    /** THE TAG BODY carries the six values a chip and a picker need and NO owner column, and the page around it carries
     *  the eleven keys every page answer of this application carries. Both lists are pinned by name so the next change
     *  to a list answer is seen as a change (the same reading PagedListsWiringTest pins for the note lists). */
    @Test
    void aTagPageAnswersTheElevenPageKeysAndSevenTagFieldsAndNoOwnerColumn() throws Exception {
        when(service.findTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(TagDTO.fromTag(tag())), 0, 1, 7));

        MvcResult result = mvc().perform(get("/tags").param("size", "1").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(7))
                .andExpect(jsonPath("$.totalPages").value(7))
                .andExpect(jsonPath("$.content[0].id").value(TAG_ID.toString()))
                .andExpect(jsonPath("$.content[0].name").value("URGENT"))
                .andExpect(jsonPath("$.content[0].active").value(true))
                .andExpect(jsonPath("$.content[0].colorDay").value("#AABBCC"))
                .andExpect(jsonPath("$.content[0].colorNight").value("#1d1d1d"))
                .andReturn();

        String body = result.getResponse().getContentAsString();
        TreeSet<String> pageKeys = new TreeSet<>();
        TreeSet<String> tagKeys = new TreeSet<>();
        var root = new ObjectMapper().readTree(body);
        root.fieldNames().forEachRemaining(pageKeys::add);
        root.get("content").get(0).fieldNames().forEachRemaining(tagKeys::add);

        assertEquals(new TreeSet<>(List.of("content", "empty", "first", "last", "number", "numberOfElements",
                "pageable", "size", "sort", "totalElements", "totalPages")), pageKeys,
                "the page shape P5.10 measured and PagedListsWiringTest pins - the tag list joins it and does not invent"
                        + " a shape of its own");
        assertEquals(new TreeSet<>(List.of("active", "colorDay", "colorNight", "createDate", "id", "name", "revision")),
                tagKeys,
                "SEVEN values and no owner: the caller already named themselves and the filter that answered this page"
                        + " filtered on owner_id (dto/TagDTO's own header - and NOT a rule that no body of this API"
                        + " names an owner, because Note bodies do and keep doing it). The seventh joined 2026-11-10"
                        + " with the write counter: a counter the server keeps and never answers is a counter the screen"
                        + " cannot name back on its next write, which is the whole of the guarded-write technique and"
                        + " the reason the note and folder bodies already answer their counters");
    }

    /** The tag list is the DTO and the tagged-note list is the ENTITY, on purpose, and the difference is said rather
     *  than left to look like an inconsistency: {@code GET /notes/parent/{id}} answers whole Note rows today and a
     *  picker that filters notes needs those same rows. Pinned so the second list is not later "fixed" into a DTO
     *  without a word. */
    @Test
    void theTaggedNoteReadAnswersWholeNoteRowsInTheShapeEveryNoteListOfThisApplicationAlreadyAnswers()
            throws Exception {
        when(service.findNotesCarryingTagName(any(), any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(note()), 0, 1, 3));

        MvcResult result = mvc().perform(get("/tags/notes").param("tag", "URGENT").param("size", "1")
                .principal(caller(CALLER))).andExpect(status().isOk()).andReturn();

        TreeSet<String> noteKeys = new TreeSet<>();
        new ObjectMapper().readTree(result.getResponse().getContentAsString()).get("content").get(0)
                .fieldNames().forEachRemaining(noteKeys::add);

        assertEquals(new TreeSet<>(List.of("active", "content", "createDate", "id", "lastChangedAt", "lastChangedBy",
                "ownerId", "parentNotenodeId", "revision", "title")), noteKeys,
                "the same body shape the notes panel already reads (model/Note as it maps), which is why the picker can"
                        + " reuse what it already draws - and ownerId IS in this one, which is dto/TagDTO's paragraph"
                        + " about the shape of THIS answer and not a rule about every answer");
    }

    /** THE NAME IS PASSED AS TYPED. Outer spaces, case, everything: the controller normalises nothing, because the one
     *  place the name rule lives is {@code TagService#requireName} / {@code nameOrNull} and two places holding one rule
     *  is how a rule drifts. */
    @Test
    void theTagNameReachesTheServiceExactlyAsTheCallerTypedIt() throws Exception {
        when(service.findNotesCarryingTagName(any(), any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, 50, 0));

        mvc().perform(get("/tags/notes").param("tag", "  Urgent ").principal(caller(CALLER)))
                .andExpect(status().isOk());
        mvc().perform(get("/tags/notes").param("tag", "").principal(caller(CALLER)))
                .andExpect(status().isOk());
        mvc().perform(get("/tags/notes").principal(caller(CALLER)))
                .andExpect(status().isOk());

        verify(service).findNotesCarryingTagName(eq("  Urgent "), any(), eq(CALLER));
        verify(service).findNotesCarryingTagName(eq(""), any(), eq(CALLER));
        // An absent `tag` parameter is not a refusal: it is the filter that was not filled, and the service answers it
        // an empty page without asking any statement (TagService's own reading, pinned in service/TagServiceTest).
        verify(service).findNotesCarryingTagName(eq(null), any(), eq(CALLER));
    }

    /** An UNFILLED filter is answered, not refused - 200 and an empty page, in the shape a search of this application
     *  already answers for text with no searchable word. */
    @Test
    void aTagFilterThatWasNotFilledIsAnsweredAnEmptyPageAndNotARefusal() throws Exception {
        when(service.findNotesCarryingTagName(any(), any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, 50, 0));

        mvc().perform(get("/tags/notes").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.totalPages").value(0))
                .andExpect(jsonPath("$.last").value(true));
    }

    // ------------------------------------------------------------------------------ the address count

    /* RE-POINTED 2026-11-09 BY `P8` STAGE 2 (the owner's word, verbatim: "start the job"). The row that stood here was
     * `theTagControllerCarriesTwoReadAddressesAndNoWriteAddressOfAnyKind`, and it asserted 2 reads and 0 writes with the
     * reason docs/P8-PLAN.md section 45's decision (5) gave - that a body, a status and a request shape belong to stage
     * 2's picker. Stage 2 IS that picker's backend half, so the count moved 2 -> 3 reads and 0 -> 6 writes. The OLD
     * ASSERTION IS NOT DELETED WITH ITS REASON: the reason it gave is the reason this act had to decide a shape rather
     * than inherit one, and that fact now stands in `TagController`'s own new block beside the six addresses. */
    /** THE COUNT, taken rather than inferred from a diff: THREE reads and SIX writes, and every one of the nine named
     *  below. Counting it here is what keeps "the tag writes are here now" a measured statement instead of a claim a
     *  header makes about itself. */
    @Test
    void theTagControllerCarriesFourReadAddressesAndSevenWriteAddresses() {
        int reads = 0;
        int writes = 0;
        for (Method method : TagController.class.getDeclaredMethods()) {
            if (Modifier.isStatic(method.getModifiers())) {
                continue;
            }
            if (method.isAnnotationPresent(GetMapping.class)) {
                reads++;
            }
            if (method.isAnnotationPresent(PostMapping.class) || method.isAnnotationPresent(PutMapping.class)
                    || method.isAnnotationPresent(PatchMapping.class) || method.isAnnotationPresent(DeleteMapping.class)) {
                writes++;
            }
        }

        assertEquals(4, reads, "GET /tags, GET /tags/notes, GET /tags/ofNotes and GET /tags/inactive - the picker's"
                + " list, the named read stage 1 owed, the chip read stage 2 owes the notes table, and the marked list"
                + " the owner's ask of 2026-11-10 needed (\"I want to see only the active tags and have a checkbox to"
                + " hide/show the 'deleted' ones\"): a marked tag was never sent to any screen before that read existed");
        assertEquals(7, writes, "POST /tags, PATCH /tags/{id}/name, PATCH /tags/{id}/colour, DELETE /tags/{id}, POST"
                + " /tags/notes/{noteId}, DELETE /tags/notes/{noteId} and PATCH /tags/{id}/restore - and NO PUT"
                + " anywhere, because every write of this set carries part of a row and not a whole one. The seventh is"
                + " the owner's word of 2026-11-10 (\"Restore yes, using the revision scheme too, uniform technique\")"
                + " and is the tag twin of PATCH /notes/{noteId}/restore and PATCH /notenodes/{nodeId}/restore");
    }

    /** NO NEW PERMISSION RULE, read out of the shipped gate rather than claimed: {@code config/SecurityConfig} still
     *  permits only {@code /login/**} and ends on one {@code .anyRequest().hasAuthority(...)} rule, and it names no
     *  matcher for {@code /tags} - so the two new addresses ride the rule that already covers everything else and
     *  nothing was widened to let them in. WHAT THIS ROW CANNOT PROVE is named, not implied: the filter chain's own
     *  behaviour is {@code config/SecurityFilterChainAnswers401And403Test}'s reading, and what an anonymous caller
     *  actually gets at {@code /tags} on the running stack is a live reading on a backend the owner has restarted - and
     *  backend 8104 (pid 8104, the owner's) was not touched at this stop and loads no tag class yet. */
    @Test
    void theTwoNewAddressesRideTheOneGateThatAlreadyCoversEveryAddressOfThisServer() {
        String gate = read("backend/src/main/java/com/notenode/backend/config/SecurityConfig.java");

        assertTrue(gate.contains(".requestMatchers(\"/login/**\").permitAll()"), "the one open path, unchanged");
        assertTrue(gate.contains(".anyRequest().hasAuthority("), "one rule for everything else, unchanged");
        assertFalse(gate.contains("/tags"), "no matcher was written for the tag reads and no existing one was widened"
                + " for them - which is the shape docs/P8-PLAN.md section 40's rulings and this act's stage both promise"
                + " and which a later hand that opens a tag WRITE address will have to answer on its own word");
    }

    // ---------------------------------------------------- STAGE 2 (2026-11-09): the six writes, the chip read, the gate

    /* Four new rows and one re-pointed count, all of them answering the SHAPE stage 2 had to decide - a body of one
     * `name`, a body of the whole colour pair, 200 for a write that answers the row it wrote, 204 for the detach that
     * answers nothing, and one flat row per link for the chips. None of them is a ruling the owner gave: docs/P8-PLAN.md
     * section 40 ruled WHAT a tag write must respect (the caps, the per-account uppercase name, open creation, notes
     * only, colour as a stored pair) and never ruled how an address asks for it. WHAT NO ROW HERE CAN PROVE is named:
     * `MockMvcBuilders.standaloneSetup` runs no security filter chain and no persistence unit, so these rows pin the
     * handler half - the verb, the body, the status, the caller read, the refusal for a malformed identifier - and the
     * gate half is pinned as TEXT out of `config/SecurityConfig` the way the row below it already pins it. */

    /** EVERY WRITE ANSWERS WHAT ITS SHAPE PROMISES: 200 with the tag body for the five writes that touch a tag row, 204
     *  with NO body for the detach, and no `owner_id` in any body. */
    @Test
    void eachTagWriteAnswersTheStatusAndTheBodyItsShapePromisesAndTheDetachAnswersNothingAtAll() throws Exception {
        Tag saved = tag();
        when(service.createTag(any(), any())).thenReturn(saved);
        when(service.renameTag(any(), any(), any(), any())).thenReturn(saved);
        when(service.recolourTag(any(), any(), any(), any(), any())).thenReturn(saved);
        when(service.markTagInactive(any(), any(), any())).thenReturn(saved);
        when(service.addTagToNote(any(), any(), any()))
                // RE-POINTED 2026-11-10 (`P8` working session 39, his word, verbatim: "5. Align with notes/nodes"; docs/
                // P8-PLAN.md section 67): THREE components now, not four - the `tagBroughtBack` half of an attach answer
                // went with the revive it described.
                .thenReturn(new TagService.TagLinkOutcome(saved, new NoteTag(NOTE_ID, TAG_ID), false));
        when(service.removeTagFromNote(any(), any(), any(), any())).thenReturn(Boolean.TRUE);

        mvc().perform(post("/tags").principal(caller(CALLER)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"urgent\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("URGENT"))
                .andExpect(jsonPath("$.id").value(TAG_ID.toString()))
                .andExpect(jsonPath("$.active").value(true));

        mvc().perform(patch("/tags/" + TAG_ID + "/name").principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  later  \",\"revision\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(TAG_ID.toString()));

        mvc().perform(patch("/tags/" + TAG_ID + "/colour").principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"colorDay\":\"#AABBCC\",\"colorNight\":\"#1d1d1d\",\"revision\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.colorDay").value("#AABBCC"))
                .andExpect(jsonPath("$.colorNight").value("#1d1d1d"));

        mvc().perform(delete("/tags/" + TAG_ID).principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"revision\":0}"))
                .andExpect(status().isOk())
                // the ROW is answered and not an empty body: the marked row is what the picker needs, to drop its chip
                // while still reading the flag the row now carries.
                .andExpect(jsonPath("$.active").value(true))
                // The counter travels back on the row: the next write on that row has to name it, which is the whole of
                // the guarded-write technique and the reason this body carries seven values and not six.
                .andExpect(jsonPath("$.revision").value(0));

        mvc().perform(post("/tags/notes/" + NOTE_ID).principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"urgent\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("URGENT"));

        mvc().perform(delete("/tags/notes/" + NOTE_ID).principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"urgent\",\"revision\":0}"))
                .andExpect(status().isNoContent())
                // the only tag write that answers nothing: the fact it reports is the ABSENCE of a link, and there is no
                // row left to describe.
                .andExpect(content().string(""));
    }

    /** THE DETACH NAMES ITS COUNTER NOW (2026-11-10, `P8` STAGE D, docs/P8-PLAN.md section 63; the owner's word,
     *  verbatim: "Follow recommendation" on the shape section 62 named - carry the number on the chip read, guard the
     *  detach only), and this row pins the HANDLER half of that: the number in the body arrives at the service as the
     *  number the guarded write will compare, and a body that names none arrives as {@code null} - which is what lets
     *  {@code TagService} answer {@code RevisionGuard#required}'s own 400 sentence instead of a controller guessing a 0
     *  for a caller that said nothing. WHAT THIS ROW CANNOT PROVE is said beside it: the refusal itself, its status and
     *  its sentence, belong to {@code service/TagServiceTest} and to {@code web/ApiProblemAdvice}, and neither a 400 nor
     *  a 409 for a detach has been asked of a running backend by this repository. */
    @Test
    void theDetachHandsItsCounterToTheServiceAndANumberNobodyNamedArrivesAsNull() throws Exception {
        when(service.removeTagFromNote(any(), any(), any(), any())).thenReturn(Boolean.TRUE);

        mvc().perform(delete("/tags/notes/" + NOTE_ID).principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"urgent\",\"revision\":4}"))
                .andExpect(status().isNoContent());

        mvc().perform(delete("/tags/notes/" + NOTE_ID).principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"urgent\"}"))
                .andExpect(status().isNoContent());

        ArgumentCaptor<Long> claimed = ArgumentCaptor.forClass(Long.class);
        verify(service, org.mockito.Mockito.times(2)).removeTagFromNote(eq(NOTE_ID), eq("urgent"),
                claimed.capture(), eq(CALLER));
        assertEquals(java.util.Arrays.asList(4L, null), claimed.getAllValues(),
                "TWO bodies, two answers. The number in the first body is the number the guarded statement is compared"
                        + " against - read through the handler and not re-typed by it. The second body names no"
                        + " `revision` key at all, and it travels as null: that is the fact `RevisionGuard#required"
                        + "` refuses with its own 400 sentence, and the handler invented no 0 for it - a 0 would be a"
                        + " counter this application made up");
    }

    /** THE TAG BODY IS HANDED TO THE SERVICE AS TYPED, and the CALLER is the credentials - a write whose credentials name
     *  nobody is handed `null` and NOT an invented name, which is what lets {@code TagService} answer that case with its
     *  own 401 instead of a controller guessing. */
    @Test
    void aTagWriteCarriesTheNameAsTypedAndTheCallerOutOfTheCredentialsAndInventsNeither() throws Exception {
        when(service.createTag(any(), any())).thenReturn(tag());

        mvc().perform(post("/tags").principal(caller(CALLER)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"  urgent  \"}")).andExpect(status().isOk());

        ArgumentCaptor<String> typed = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> callerRead = ArgumentCaptor.forClass(String.class);
        verify(service).createTag(typed.capture(), callerRead.capture());
        assertEquals("  urgent  ", typed.getValue(),
                "the normalisation belongs to TagService's ONE name rule; a controller that pre-stripped would be a"
                        + " second copy of it");
        assertEquals(CALLER, callerRead.getValue());

        mvc().perform(post("/tags").principal(noNameAtAll()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"urgent\"}")).andExpect(status().isOk());

        ArgumentCaptor<String> nobody = ArgumentCaptor.forClass(String.class);
        verify(service).createTag(eq("urgent"), nobody.capture());
        assertNull(nobody.getValue(), "credentials that authenticate somebody and name nobody are handed on as NO caller"
                + " - the service answers that with 401, and a controller that filled in a name here would hide it");
    }

    /** A malformed identifier is refused with the sentence this API already uses for it, BEFORE the service is reached -
     *  so the service's sentences stay reserved for facts about real rows. */
    @Test
    void aPathSegmentThatIsNotAUUIDIsRefusedAt400AndReachesNoTagServiceMethod() throws Exception {
        MvcResult badTag = mvc().perform(patch("/tags/not-a-uuid/name").principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"LATER\"}")).andReturn();
        assertEquals(400, badTag.getResponse().getStatus());
        assertTrue(badTag.getResponse().getContentAsString(StandardCharsets.UTF_8).contains("Invalid UUID format"),
                "the shipped wording, the same one NoteController answers for the same shape");

        MvcResult badNote = mvc().perform(post("/tags/notes/nope").principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"urgent\"}")).andReturn();
        assertEquals(400, badNote.getResponse().getStatus());

        MvcResult badChipId = mvc().perform(get("/tags/ofNotes").param("notes", "nope").principal(caller(CALLER)))
                .andReturn();
        assertEquals(400, badChipId.getResponse().getStatus());

        // THE RESTORE IS NO EXCEPTION TO THAT RULE: a path segment that is not an identifier is refused by the handler,
        // at 400, with the sentence this API already uses for it, and the service is never reached - so the service's
        // "a tag the database does not have" sentence stays reserved for a real row.
        MvcResult badRestore = mvc().perform(patch("/tags/not-a-uuid/restore").principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"revision\":0}")).andReturn();
        assertEquals(400, badRestore.getResponse().getStatus());
        assertTrue(badRestore.getResponse().getContentAsString(StandardCharsets.UTF_8).contains("Invalid UUID format"),
                "the shipped wording, the same one NoteController answers for the same shape");

        verifyNoInteractions(service);
    }

    /** THE CHIP READ answers one flat row per LINK, FIVE fields and no owner column and no flag - the shape
     *  {@code dto/TagNoteLinkDTO}'s header promises - and an ask that names no note reaches the service as an EMPTY
     *  list, which is the half that keeps a table with no rows from asking two statements. RE-POINTED 2026-11-10 (`P8`
     *  STAGE D, docs/P8-PLAN.md section 63): the promise now counts SIX fields, because the owner's "Follow
     *  recommendation" ruled that THE CHIP CARRIES THE LINK'S COUNTER - and a guarded detach that no read answers is a
     *  guard a caller can only meet as a refusal. The five fields below stand as they were written and the sixth is read
     *  beside them; "no more" is what moved, and it moved with a reason. */
    @Test
    @SuppressWarnings("unchecked")
    void theChipReadAnswersFlatLinkRowsOfSixFieldsAndANotePageWithNoRowsAsksForNothing() throws Exception {
        when(service.findTagLinksOfNotes(any(), any())).thenReturn(
                List.of(TagNoteLinkDTO.fromLink(new NoteTag(NOTE_ID, TAG_ID), tag())));

        mvc().perform(get("/tags/ofNotes").param("notes", NOTE_ID.toString()).param("notes", FOLDER_ID.toString())
                .principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].noteId").value(NOTE_ID.toString()))
                .andExpect(jsonPath("$[0].tagId").value(TAG_ID.toString()))
                .andExpect(jsonPath("$[0].name").value("URGENT"))
                .andExpect(jsonPath("$[0].colorDay").value("#AABBCC"))
                .andExpect(jsonPath("$[0].colorNight").value("#1d1d1d"))
                .andExpect(jsonPath("$[0].revision").value(0));

        String body = mvc().perform(get("/tags/ofNotes").param("notes", NOTE_ID.toString()).principal(caller(CALLER)))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        var firstRow = new ObjectMapper().readTree(body).get(0);
        TreeSet<String> keys = new TreeSet<>();
        java.util.Iterator<String> fieldNames = firstRow.fieldNames();
        while (fieldNames.hasNext()) {
            keys.add(fieldNames.next());
        }
        assertEquals(new TreeSet<>(List.of("colorDay", "colorNight", "name", "noteId", "revision", "tagId")), keys,
                "SIX fields and no more: no `active` (this read answers ACTIVE tags only), no `createDate` (no chip"
                        + " draws it), no `owner_id` (the caller is who asked) - and the one number it now carries is"
                        + " the LINK's counter, which is the number a detach must name");

        when(service.findTagLinksOfNotes(any(), any())).thenReturn(List.of());
        mvc().perform(get("/tags/ofNotes").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        ArgumentCaptor<List<UUID>> ids = ArgumentCaptor.forClass(List.class);
        verify(service, org.mockito.Mockito.times(3)).findTagLinksOfNotes(ids.capture(), eq(CALLER));
        assertEquals(List.of(List.of(NOTE_ID, FOLDER_ID), List.of(NOTE_ID), List.<UUID>of()), ids.getAllValues(),
                "the repeated query parameter is PARSED into UUIDs (two ids in one URL, then one), and an ask that names"
                        + " no note reaches the service as an EMPTY list - the half that keeps a table holding no rows"
                        + " from asking two statements it cannot answer");
    }

    /** THE WRITES RIDE THE SAME ONE GATE the reads ride, read out of the shipped file rather than claimed: no matcher
     *  was opened for any tag address, write included. */
    @Test
    void noMatcherWasOpenedInTheGateForAnyOfTheTagWrites() {
        String gate = read("backend/src/main/java/com/notenode/backend/config/SecurityConfig.java");

        assertTrue(gate.contains(".requestMatchers(\"/login/**\").permitAll()"), "the one open path, unchanged");
        assertTrue(gate.contains(".anyRequest().hasAuthority("), "one rule for everything else, unchanged");
        assertFalse(gate.contains("/tags"), "six tag WRITE addresses landed and the gate still names none of them: a"
                + " write is covered by the same rule as a read, and nothing was widened to let a write in");
    }

    /** THE MARKED LIST (2026-11-10, the owner's ask, verbatim: "I want to see only the active tags and have a checkbox
     *  to hide/show the 'deleted' ones") - its own address, its own page, the caller out of the same credentials, and
     *  the counter on every row so a Restore button has a number it can name back. What this row pins is the SHAPE: a
     *  page in the eleven-key shape every list of this application already answers, the shipped default size, the page
     *  number honoured, the refused sort, and the marked flag carried rather than inferred from an absence. */
    @Test
    void theMarkedListAnswersAPageOfItsOwnShapeWithTheCounterOnTheRowAndHonoursTheShippedPaging() throws Exception {
        Tag marked = tag();
        marked.setActive(Boolean.FALSE);
        marked.setRevision(3L);

        when(service.findInactiveTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(TagDTO.fromTag(marked)), 0, DEFAULT_SIZE, 1));

        mvc().perform(get("/tags/inactive").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].id").value(TAG_ID.toString()))
                .andExpect(jsonPath("$.content[0].name").value("URGENT"))
                // THE FLAG TRAVELS ON THE ROW. The address says which half it is; the row says what it is.
                .andExpect(jsonPath("$.content[0].active").value(false))
                // THE COUNTER IS THE POINT OF THIS ANSWER: a marked row a screen cannot name a number for is a row it
                // cannot restore without guessing, and guessing is what the guard exists to refuse.
                .andExpect(jsonPath("$.content[0].revision").value(3))
                .andExpect(jsonPath("$.totalElements").value(1));

        ArgumentCaptor<Pageable> captured = ArgumentCaptor.forClass(Pageable.class);
        verify(service).findInactiveTagsOfCaller(captured.capture(), eq(CALLER));
        assertEquals(DEFAULT_SIZE, captured.getValue().getPageSize(),
                "the same shipped default the picker's list answers, because a tick that shows marked tags is a page of"
                        + " the same dialog and not a second kind of list");
        assertEquals(0, captured.getValue().getPageNumber());
        assertTrue(captured.getValue().getSort().isUnsorted(),
                "and the same refused sort: the marked half carries its ORDER BY in the statement behind it, spelled"
                        + " the same way the picker's half spells its own (repository/TagReadsCarryTheirOwnerTheirFlag"
                        + "AndTheirOrderTest), so two halves of one tag list cannot be handed two orders");

        when(service.findInactiveTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(2, 10, 25));
        mvc().perform(get("/tags/inactive").param("page", "2").param("size", "10").param("sort", "name")
                .principal(caller(CALLER))).andExpect(status().isOk());

        ArgumentCaptor<Pageable> paged = ArgumentCaptor.forClass(Pageable.class);
        verify(service, org.mockito.Mockito.times(2)).findInactiveTagsOfCaller(paged.capture(), eq(CALLER));
        Pageable asked = paged.getAllValues().get(1);
        assertEquals(2, asked.getPageNumber());
        assertEquals(10, asked.getPageSize());
        assertTrue(asked.getSort().isUnsorted(), "a page number is honoured and a sort is dropped, exactly as the two"
                + " reads above behave - no new paging rule was invented for the marked half");
    }

    /** IT IS A SECOND ADDRESS AND NOT A FLAG ON THE PICKER'S READ, measured by what a request to it does NOT ask. The
     *  ruling that hides a marked tag from the picker lives in the applied file's own comment on the flag, and a
     *  `?includeInactive=` style parameter would put marked rows one query-string tweak from the control that ruling
     *  exists to keep them out of. Credentials that name nobody are handed on as nothing and answered an empty page,
     *  the shape every list of this application carries. */
    @Test
    void theMarkedListIsASecondAddressAndNotAFlagOnThePickersReadAndAnswersNothingToCredentialsThatNameNobody()
            throws Exception {
        when(service.findInactiveTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, 50, 0));

        mvc().perform(get("/tags/inactive").principal(noNameAtAll()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.totalPages").value(0));

        verify(service).findInactiveTagsOfCaller(any(), isNull());
        verify(service, never()).findTagsOfCaller(any(), any());

        // AND THE OTHER WAY ROUND: the picker's own read does not reach the marked statement, so "the checkbox is off"
        // costs no request change and cannot leak a marked row into a filter control.
        when(service.findTagsOfCaller(any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, 50, 0));
        mvc().perform(get("/tags").principal(caller(CALLER))).andExpect(status().isOk());
        verify(service).findTagsOfCaller(any(), eq(CALLER));
        verify(service, never()).findInactiveTagsOfCaller(any(), eq(CALLER));
    }

    /** THE RESTORE (2026-11-10, the owner's word, verbatim: "Restore yes, using the revision scheme too, uniform
     *  technique"), AND ITS TWO ANSWERS, which are the two the note and folder restores already give and the reason
     *  {@code service/RestoreOutcome} exists at all: 200 with the row when this call wrote the mark-off - the row as the
     *  write left it, its counter raised by one - and 204 with NO BODY at all when the tag was already active, because
     *  `active = true` is the value BOTH cases answer with and an answer that cannot tell "I changed it" from "it already
     *  was" is a half a screen cannot act on. THE COUNTER IS CAPTURED OUT OF THE BODY here rather than assumed to
     *  travel: the number a caller names is the number the handler hands to the guard. */
    @Test
    void aTagRestoreAnswersTwentyWithTheRowItWroteAndTwoHundredFourWithNothingWhenTheTagWasAlreadyActive()
            throws Exception {
        // THE ROW AS THE WRITE LEFT IT: active again, its counter one higher than the 4 the caller named, its name and
        // its pair untouched - which is the SET list TagRepository's `restoreTag` statement writes and nothing else
        // (repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest).
        Tag broughtBack = tag();
        broughtBack.setRevision(5L);

        // THE TWO ANSWERS OF ONE ADDRESS, stubbed as the two facts `RestoreOutcome` was built to tell apart - and stubbed
        // ONCE, because re-stubbing a mock whose current stub THROWS makes the `when(...)` call itself raise (measured
        // on this file's first run of this row: the second `when` invoked the first stub, and the refusal landed in the
        // test and not in the answer). `any()` covers the no-body case and the filled-body case, which is what lets one
        // stub answer both requests of this row.
        when(service.restoreTag(any(), any(), any()))
                .thenAnswer(invocation -> {
                    Long claim = invocation.getArgument(1);
                    return Long.valueOf(4L).equals(claim)
                            ? RestoreOutcome.restored(broughtBack)
                            : RestoreOutcome.alreadyActive(broughtBack);
                });

        mvc().perform(patch("/tags/" + TAG_ID + "/restore").principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"revision\":4}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(TAG_ID.toString()))
                .andExpect(jsonPath("$.name").value("URGENT"))
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.revision").value(5))
                .andExpect(jsonPath("$.ownerId").doesNotExist());

        // THE SAME ADDRESS, THE SAME BODY SHAPE, THE OTHER FACT: the tag was already active, so nothing was written - no
        // guarded statement, no counter moved, no history row behind it. `active = true` is the value the OTHER answer
        // carries too, which is exactly why `service/RestoreOutcome` exists and why a 200 here would be a lie a screen
        // could not act on.
        mvc().perform(patch("/tags/" + TAG_ID + "/restore").principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"revision\":5}"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        ArgumentCaptor<Long> claimed = ArgumentCaptor.forClass(Long.class);
        verify(service, org.mockito.Mockito.times(2)).restoreTag(eq(TAG_ID), claimed.capture(), eq(CALLER));
        assertEquals(List.of(4L, 5L), claimed.getAllValues(),
                "THE COUNTERS, OUT OF THE TWO BODIES, IN THE ORDER THEY WERE ASKED: each caller named the view it wrote"
                        + " from and neither number is the one the first answer carried (5 is one higher than 4), which"
                        + " is the whole of the guarded-write technique - the browser reads the number with the row and"
                        + " names it back, and the server owns the next one. The no-op still has to NAME a counter to be"
                        + " told it is a no-op, the same order the note restore keeps, where a stale window is refused"
                        + " for its counter BEFORE it is told anything else about the row");
    }

    /** A BODYLESS RESTORE IS ANSWERED BY THIS APPLICATION'S OWN SENTENCE AND NOT BY A FRAMEWORK ERROR. The body is
     *  optional at the handler ({@code @RequestBody(required = false)}) for the standing reason {@code
     *  dto/RevisionRequest}'s header gives: a caller that names nothing should be told the truth about the number it
     *  did not name, in the same voice as the refusal for a number that is out of date. THE SENTENCE IS BUILT HERE BY
     *  ASKING THE SHIPPED GUARD FOR IT (`RevisionGuard.required(null, "tag", "restore")`) rather than typing it out,
     *  so this row pins the one voice instead of quoting one window's copy of it. WHAT THIS ROW CANNOT PROVE is named:
     *  the refusal is raised by the guard and mapped by {@code web/ApiProblemAdvice}, and this row installs the shipped
     *  advice over a MOCKED service - the guard's own behaviour against a real row is pinned in
     *  service/TagServiceTest, and a live answer belongs to the owner's restart of backend 21140. */
    @Test
    void aRestoreThatNamesNoCounterReachesTheGuardAsNothingAndIsRefusedInThisApplicationsOwnWords() throws Exception {
        when(service.restoreTag(any(), any(), any()))
                .thenThrow(missingCounterRefusalOfTheShippedGuard());

        MvcResult noBody = mvc().perform(patch("/tags/" + TAG_ID + "/restore").principal(caller(CALLER)))
                .andReturn();
        assertEquals(400, noBody.getResponse().getStatus());
        assertTrue(noBody.getResponse().getContentAsString(StandardCharsets.UTF_8)
                        .contains("A tag restore must name the revision it writes from: this request carries none."),
                "one voice for both refusals of one guard, which is why the requirement is not a @NotNull on the body");

        MvcResult nullCounter = mvc().perform(patch("/tags/" + TAG_ID + "/restore").principal(caller(CALLER))
                .contentType(MediaType.APPLICATION_JSON).content("{\"revision\":null}")).andReturn();
        assertEquals(400, nullCounter.getResponse().getStatus(),
                "a body that carries a null counter and no body at all end at the same refusal for the same reason");
        assertTrue(nullCounter.getResponse().getContentAsString(StandardCharsets.UTF_8)
                        .contains("A tag restore must name the revision it writes from: this request carries none."),
                "the same sentence, the same voice, for the same missing fact spelled two different ways");

        ArgumentCaptor<Long> claimed = ArgumentCaptor.forClass(Long.class);
        verify(service, org.mockito.Mockito.times(2)).restoreTag(eq(TAG_ID), claimed.capture(), eq(CALLER));
        assertNull(claimed.getAllValues().get(0), "a request that named nothing is handed on as NOTHING and not as a zero"
                + " the server invented - `Long` and not `long`, the way dto/RevisionRequest.revision is spelled");
        assertNull(claimed.getAllValues().get(1), "and the two nulls are the same fact: an absent key and a null value"
                + " both bind to nothing, which is dto/RevisionRequest's own reading of what a guard may not guess a"
                + " value for");
    }

    // --------------------------------------------------------------------------------------------- the helper

    /** THE SHIPPED SENTENCE, TAKEN OUT OF THE GUARD AND NOT TYPED HERE (2026-11-10, `P8` STAGE B). {@code
     *  RevisionGuard#required} RETURNS a `long` and REFUSES with {@code MissingRevisionException}, so the only way to
     *  quote its words in a harness that mocks the service is to ask the guard for them and catch what it raises. A
     *  copy of the sentence typed into this file would be a second window holding a rule one guard owns - the drift
     *  every other row of this suite exists to catch - and if the guard ever stops refusing a null counter this helper
     *  says so out loud instead of passing quietly. */
    private static Throwable missingCounterRefusalOfTheShippedGuard() {
        try {
            RevisionGuard.required(null, "tag", "restore");
        } catch (Throwable refusal) {
            return refusal;
        }
        throw new AssertionError("RevisionGuard.required(null, \"tag\", \"restore\") raised nothing, so the refusal this"
                + " row pins no longer exists - the guard's own words are the whole claim of the row that calls this"
                + " helper, and a refusal that vanished is a change to a ruling and not a tidy-up");
    }

    /** A shipped source file, read as TEXT by walking up from the directory the build runs in - the same reading {@code
     *  model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest} takes for the applied script. A copy of a rule typed
     *  into a test is the drift this row exists to catch, so the file itself is read and a missing file is an explicit
     *  failure naming what it looked for. */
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

    /** THE TWO NUMBERS the paging rows above stand on, said once instead of assumed: the default a list answers with
     *  when nobody asks and the ceiling no answer may pass are two different numbers in the shipped file, and every
     *  paging row in this file is only meaningful if they are. */
    @Test
    void theDefaultAndTheCeilingAreTwoDifferentNumbersAndBothComeFromTheShippedFile() {
        assertTrue(DEFAULT_SIZE < CEILING, "50 and 200 as application.yaml writes them - read, not written here");
        assertEquals(50, DEFAULT_SIZE);
        assertEquals(200, CEILING);
    }
}
