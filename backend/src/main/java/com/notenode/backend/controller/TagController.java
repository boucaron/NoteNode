package com.notenode.backend.controller;

import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.notenode.backend.dto.TagDTO;
import com.notenode.backend.model.Note;
import com.notenode.backend.service.CallerLogin;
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
}
