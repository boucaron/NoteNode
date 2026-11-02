package com.notenode.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;


import com.notenode.backend.dto.NodeWriteRequest;
import com.notenode.backend.dto.RenameRequest;
import com.notenode.backend.dto.RevisionRequest;
import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.RootNodeUndeletableException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.NoteNodeService;
import com.notenode.backend.service.RestoreOutcome;
import com.notenode.backend.web.Paging;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;

@RestController
@RequestMapping("/notenodes")
public class NoteNodeController {

    
    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeController.class);

    @Autowired
    private NoteNodeService noteNodeService;

    /**
     * P5.8 commit 4 (THE FIX ALONE): @Valid on this body, and NodeWriteRequest.name carries @NotBlank
     * @Size(max = 255), so a blank or oversized node name answers 400 instead of being written through. Commit 3 did
     * the entity-to-DTO move and left this path unannotated ON PURPOSE; the annotation is this commit, alone (D18).
     * Earlier revisions of this comment said the annotation was "the NEXT commit" - re-pointed here so no comment lies
     * about the code it describes (G36 / G50). Not evidenced in the browser until the rung's restart at its END.
     */
    @PostMapping
    public NoteNode insertNoteNode(@Valid @RequestBody NodeWriteRequest body, Authentication authentication) {
        // WHO MADE IT, read here and handed down - the folder twin of `NoteController.createNote`, same one place
        // (`CallerLogin`), same refusal (401 through `CallerLogin.requireName`, in the service) when the credentials
        // name no user. 2026-10-30, docs/P5-PLAN.md section 2 item 28, your answers 2 and 4.
        //
        // THE ONE CATCH THIS PATH DID NOT HAVE (2026-11-02, P5.1 row 5 commit 12, docs/P5.1-PLAN.md section 20 item 2):
        // a create whose PARENT folder the delete has marked is refused by the service, and the exception that carries
        // that fact had no catcher on this address - the restore half below has carried it since ASK 7's answer (b), and
        // `NoteController` gave the create and edit halves of the same fact their 409 at commit 11. Left uncaught it
        // would have answered 500, which is the one answer this ruling is not allowed to produce. 409, this service's own
        // sentence unchanged on the way through, in the one problem shape every refusal of this application shares -
        // measured live at `C:/msys64/tmp/p6_r173_out.txt`.
        //
        // A FOLDER OF ANOTHER ACCOUNT is refused 403 one layer down, by `OwnershipGuard`, and `web/ApiProblemAdvice`
        // already answers that one for every address of this controller - no catch is needed for it here and none is
        // added.
        try {
            return noteNodeService.insertNoteNode(toNoteNodeEntity(body), CallerLogin.loginOf(authentication));
        } catch (ParentFolderMissingException e) {
            LOGGER.warn("Refusing to create a folder under an unusable folder: {}", e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        }
    }

    /**
     * The one place the request shape becomes an entity. active is copied unconditionally to keep the three
     * shipped cases identical (key absent -> true, false -> false, explicit null -> null) - see
     * NodeWriteRequest's header.
     */
    private static NoteNode toNoteNodeEntity(NodeWriteRequest body) {
        NoteNode noteNode = new NoteNode();
        noteNode.setId(body.getId());
        noteNode.setName(body.getName());
        noteNode.setParentId(body.getParentId());
        noteNode.setCreateDate(body.getCreateDate());
        noteNode.setActive(body.getActive());
        // P5.7 (2026-10-30): copied across like every other key, INCLUDING the null a body that named nothing binds to.
        // It is not written to the database from here: `NoteNodeService.insertNoteNode` is the place that rules a new
        // row's first counter 0, whatever the body named, and it does that before the save. Carrying the value this far
        // is what keeps the ruling honest to read - the claim arrives, and the service answers it.
        noteNode.setRevision(body.getRevision());
        return noteNode;
    }

    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): this list is paged - `page` from 0, default size 50, the cap
     * from `application.yaml`, `sort` refused for the reason written in {@link Paging#orderedByTheQuery}. The rows are the
     * same rows this address has always answered, in the same order; what changed is that they arrive a page at a time
     * and the answer now says how many there are. The browser half that builds the tree asks for this address page by
     * page until it is told there is no next page, so the sidebar still shows the whole folder tree - see
     * NoteNodeService#getAllActiveNodesSortedByCreateDate.
     */
    @GetMapping("/active")
    public Page<NoteNode> getActiveNoteNodes(@PageableDefault(size = 50) Pageable pageable,
            Authentication authentication) {
        // P5.1 row 5 commit 9 (2026-11-02, the owner's word on their logged-in tab as `notenodeallowed`): the sidebar
        // read carries the caller. The reading is the one reading (`CallerLogin.loginOf`), and no ownership decision is
        // made in this class - 3.7 Q3 still rules which classes judge ownership, and a controller is not one of them.
        return noteNodeService.getAllActiveNodesSortedByCreateDate(Paging.orderedByTheQuery(pageable),
                CallerLogin.loginOf(authentication));
    }

    /**
     * NEW 2026-10-26, THE TRASH LIST OF FOLDERS (`GET /notenodes/inactive`), the twin of `/notenodes/active` for the
     * folders the marking delete took out of the tree (docs/P5-PLAN.md item 21, ruling (c)1, the user's word).
     *
     * ITS ANSWERS: 200 with a list of whole `NoteNode` rows, newest first, `[]` when nothing is marked - an empty PAGE
     * with `totalElements` 0 since P5.10 (2026-10-29), see the block below this one. Re-measured
     * 2026-10-27 read-only, because the 2026-10-26 sentence below this line had gone stale on the live data: this
     * database holds 7 folders, 1 of them marked (`deletedchild`), so today's honest answer is a ONE-row list. Every
     * row on this list carries `active = false`, because a folder that is active is in the active list and in the tree.
     *
     * WHAT IT DOES NOT DO: it does not list what a marked folder hides. Marking one folder inactive is what takes its
     * whole subtree out of the sidebar while the rows underneath keep their own flags, and the notes among them are
     * answered as the LIVE rows they are by `GET /notes/parent/{id}` when the marked folder is selected - they are NOT
     * answered here and not on the note trash list either, since 2026-10-27 (ask 5 answer (b): the note twin of this
     * pair answers marked rows only, which is what the browser already kept from it).
     */
    /**
     * P5.10 (2026-10-29): paged the same way its twin `/notenodes/active` is paged - `page` from 0, default size 50, the
     * cap from `application.yaml`, `sort` refused for the reason written in {@link Paging#orderedByTheQuery}. It answers
     * 200 with one PAGE of whole `NoteNode` rows, newest first, the totals beside them, and an empty `content` when
     * nothing is marked.
     */
    @GetMapping("/inactive")
    public Page<NoteNode> getInactiveNoteNodes(@PageableDefault(size = 50) Pageable pageable,
            Authentication authentication) {
        LOGGER.debug("getInactiveNoteNodes called");
        // P5.1 row 5 commit 9 (2026-11-02): the trash twin of the sentence above.
        return noteNodeService.getInactiveNodesSortedByCreateDate(Paging.orderedByTheQuery(pageable),
                CallerLogin.loginOf(authentication));
    }


    /**
     * P5.9 commit C2: both refusals of this path are now THROWN instead of hand-written, exactly as the note-side
     * rename does - the null-result 404 keeps "Node with ID ... not found or could not be updated." and the bad-UUID 400
     * keeps "Invalid UUID format: " plus the value the client sent, and {@code ApiProblemAdvice} answers each as the one
     * RFC-9457 ProblemDetail (detail = that sentence verbatim, instance = the refused path, title = the framework's own
     * reason phrase, no type property written). Both pins are RE-POINTED in NoteNodeControllerTest, neither deleted.
     * The catch ORDER carries the same weight as it does note-side: a refusal this method raises about DATA must not
     * fall into the UUID catch, so the ResponseStatusException is re-raised untouched first.
     */
    @PatchMapping("/{nodeId}/rename")
    public ResponseEntity<?> renameNodeTitle(@PathVariable String nodeId, @Valid @RequestBody RenameRequest body,
            Authentication authentication) {
        LOGGER.debug("Renaming node with ID: {} to new title: {}", nodeId, body.getNewTitle());
        try {
            UUID nodeUUID = UUID.fromString(nodeId);
            NoteNode updatedNode = noteNodeService.renameNodeTitle(nodeUUID, body.getNewTitle(), body.getRevision(),
                    CallerLogin.loginOf(authentication));

            if (updatedNode == null) {
                // C2: thrown, not returned, same sentence. Whether a null here means "no such row" is the swallow
                // question C5 owns (ruling 5, "several"); this commit folds SHAPE only.
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Node with ID " + nodeId + " not found or could not be updated.");
            }
            return ResponseEntity.ok(updatedNode);

        } catch (ResponseStatusException e) {
            // A refusal this method raised itself is not a UUID failure: re-raised exactly as raised.
            throw e;
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + nodeId, e);
        }
    }


    /**
     * P5.14 (THE PROTECTED ROOT): the LAST active root answers 409 with this method's own String-body shape, because
     * NoteNodeService now throws RootNodeUndeletableException instead of returning false - returning false here would
     * have answered 404 "not found" for a node the database has, which is a lie about data (see the service's header).
     * 409 and not 400: nothing about the request is malformed, the request conflicts with the state of the tree.
     * ~~Every other error shape on this path (404, 400 Invalid UUID format) is unchanged by this method, and P5.9's one
     * ProblemDetail is what folds all of them together.~~
     *
     * **BEHIND THE FACTS at P5.9 commit C2 and MARKED here, not retyped (G40 / G50): the fold is no longer a promise,
     * it is installed code, and the two clauses above are now HALF false in a way this comment must not smooth over -
     * the 400 half moved in C2 to the ProblemDetail shape, and the 404 half of THIS method is LEFT a String body on
     * purpose because it is C5's commit to move (the swallowed false at NoteNodeService.deleteNodeById :101 and :120).
     * What stands as written: 409 and not 400, and the reason the 409 exists at all - a node the database has must not
     * be reported as missing. The 409 itself now rides the advice too: thrown as a ResponseStatusException with
     * e.getMessage() as its reason, the LOGGER.warn kept server-side, the sentence kept verbatim in detail.**
     *
     * **BEHIND THE FACTS at COMMIT C5 of the same rung and MARKED here, not retyped (G40 / G50): the clause above naming
     * this 404 as LEFT a String body is one commit behind the code it describes - C5 is that commit, and the 404 is
     * thrown now like its neighbours. WHAT STILL STANDS of the C2 paragraph, unchanged: 409 and not 400, the reason the 409
     * exists, and that a node the database has must not be reported as missing. WHAT C5 ADDS to this method's set of
     * answers: a storage failure is no longer reachable as 404 at all - NoteNodeService throws StorageFailureException and
     * ApiProblemAdvice answers it as 500 - so this path now has FOUR distinct answers, each with the same shape: 200 success
     * String body, 400 bad UUID, 404 honest absence, 409 last root, 500 storage failure.**
     */
    @DeleteMapping("/{nodeId}")
    public ResponseEntity<?> deleteNodeById(@PathVariable String nodeId,
            @RequestBody(required = false) RevisionRequest body,
            Authentication authentication) {
        LOGGER.info("Request received to delete node with ID: {}", nodeId);
        try {
            UUID nodeUUID = UUID.fromString(nodeId);
            // P5.7 (2026-10-30, your answers "Both" and "all of them"): the folder twin of the note delete - a body
            // where there was none, carrying the counter the caller read this row at, and the same optional-at-the-
            // handler choice for the same reason: no body at all gets this application's own sentence about the counter
            // it did not name.
            boolean isDeleted = noteNodeService.deleteNodeById(nodeUUID, body == null ? null : body.getRevision(),
                    CallerLogin.loginOf(authentication));

            if (isDeleted) {
                return ResponseEntity.ok("Node with ID " + nodeId + " deleted successfully.");
            } else {
                // C5: THROWN, not written. ~~this is the lying folder 404 C5 fixes in its own commit (NoteNodeService
                // .deleteNodeById swallowing the false at :101 and :120)~~ - that sentence is now this commit's own
                // history and it stays struck rather than retyped (G40 / G50). The service no longer answers a storage
                // failure with a false (it throws StorageFailureException, answered 500 by ApiProblemAdvice), so the
                // false reaching this line now means one thing: the row is absent. The sentence is kept VERBATIM and
                // only its SHAPE moves - the same fold C2 made on the rename and move paths.
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Node with ID " + nodeId + " not found.");
            }
        } catch (ResponseStatusException e) {
            // Same rule as every other path of this controller: a refusal this method raised is not a UUID failure and
            // must not be re-described by one.
            throw e;
        } catch (RootNodeUndeletableException e) {
            LOGGER.warn("Deletion refused for the last root: {}", nodeId);
            // C2: the refusal is THROWN now, carrying the service's own sentence as the reason and keeping the cause.
            // The warn stays - it names the node server-side, detail names the reason client-side.
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + nodeId, e);
        }
    }
    /**
     * NEW 2026-10-25, the folder half of the restore that goes with the ruling that deleting marks a folder inactive
     * instead of removing it. `PATCH /notenodes/{nodeId}/restore` marks one folder active again, and marking it active
     * is what makes everything under it reachable again: the tree walk reaches a child only through an active parent,
     * so one call brings a subtree back and this method has no subtree work of its own.
     *
     * ITS FIVE ANSWERS, same shapes as the note side and as this controller's neighbours:
     *  - 200 with the folder this call actually marked active.
     *  - 204 with NO body for a folder that was already active (ask 8 answer (c1), 2026-10-27, the twin of the note
     *    side): it used to be answered 200 with the whole folder, indistinguishable from a restore that wrote. Nothing
     *    is written behind a 204: no save, no trigger, no history row.
     *  - 404 "Node with ID ... not found." when no such row exists - restore does not create.
     *  - 409 with the service's own sentence when the folder above is absent or still marked inactive.
     *  - 400 "Invalid UUID format: ..." for a path that is not an identifier.
     *
     * P5.7 (2026-10-30, your answer "all of them") ADDS A SIXTH ANSWER to this list, note-side alike: 409 with this
     * piece's own sentence when the counter the request names is not the one the row carries - "This folder has been
     * changed by someone else since it was last seen: the restore was refused." - and a 400 when the request names no
     * counter at all. The body this address used not to take is `RevisionRequest`, and a 204 (nothing written, the row
     * already active) still requires the claim that got it there.
     */
    @PatchMapping("/{nodeId}/restore")
    public ResponseEntity<?> restoreNodeById(@PathVariable String nodeId,
            @RequestBody(required = false) RevisionRequest body,
            Authentication authentication) {
        LOGGER.info("Request received to restore node with ID: {}", nodeId);
        try {
            UUID nodeUUID = UUID.fromString(nodeId);
            RestoreOutcome<NoteNode> outcome = noteNodeService.restoreNodeById(nodeUUID,
                    body == null ? null : body.getRevision(), CallerLogin.loginOf(authentication));
            if (outcome == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Node with ID " + nodeId + " not found.");
            }
            if (!outcome.written()) {
                LOGGER.info("Node with ID {} is already active: nothing written, answered 204.", nodeId);
                return ResponseEntity.noContent().build();
            }
            return ResponseEntity.ok(outcome.row());
        } catch (ResponseStatusException e) {
            throw e;
        } catch (ParentFolderMissingException e) {
            LOGGER.warn("Restore refused for node {}: {}", nodeId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + nodeId, e);
        }
    }
   
}
