package com.notenode.backend.controller;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.notenode.backend.dto.RevisionRequest;
import com.notenode.backend.exception.FolderMoveLoopException;
import com.notenode.backend.exception.MarkedFolderMoveRefusalException;
import com.notenode.backend.exception.RootFolderMoveRefusalException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.MoveOutcome;
import com.notenode.backend.service.NoteNodeMoveService;

/**
 * ITEM 26 (docs/P5-PLAN.md section 2, opened on your word of 2026-10-30 "Start the folder move"): the folder move's
 * own address, ruled by your answer 1 as `PATCH /notenodes/{nodeId}/move/{newParentId}` - the twin of
 * `PATCH /notes/{noteId}/move/{newParentUUID}`, spelled with this controller's own `{nodeId}` rather than the note's
 * `{newParentUUID}` because that is how every other folder address of this application names the folder it acts on.
 * The spelling is written out in full on the method below rather than split across a class-level `@RequestMapping`, so
 * the whole address is readable in the one line the smoke inventory prints.
 *
 * WHY ITS OWN CONTROLLER and not a method on `NoteNodeController`, which already maps `/notenodes`: the same answer the
 * version restore of 2026-10-30 gave (`NoteVersionRestoreController`), and for the same measured reason -
 * `NoteNodeController` stands at 267 lines, inside the band your ruling of 2026-10-30 measures (AIM under 250, ALLOWED
 * to 500, REDESIGN at 500), and the answer to a file in the band is a smaller file rather than an exception. No path is
 * claimed twice: `NoteNodeController` maps the create, the two lists, the rename, the delete and the restore; this one
 * maps the move and nothing else.
 *
 * THE ANSWERS THIS ADDRESS GIVES, each in the one shape every refusal of this application already shares
 * (`web/ApiProblemAdvice` carries the sentence in `detail`, and the count-and-sentence pair `service/RevisionGuard`
 * builds - none of them re-written here):
 *  - 200 with the folder as it now stands, its counter one higher and its who-and-when stamped;
 *  - 204 with NO body for a move to the folder the row ALREADY hangs under (your word of 2026-10-30, answer (b) of the
 *    open question item 26 left): there is nothing to do and nothing is written behind this answer - no guarded
 *    statement, no counter moved, no stamp, no trigger, no history row - which is the same answer the two restore
 *    addresses give for a row that is already active. The claim on the counter is judged first, exactly as those two
 *    twins judge it, so a caller holding an out-of-date number is refused 409 rather than answered 204;
 *  - 404 "Node with ID &lt;nodeId&gt; not found or parent folder not found &lt;newParentId&gt;." - your ruling 2's twin
 *    of the note move's sentence, and it names BOTH identifiers because either half of this request can be the absent
 *    one and a sentence that guesses which would be a sentence this application cannot back up;
 *  - 409 "A folder cannot be moved into itself or into one of its own folders: that move would close a loop the tree
 *    cannot be read past." - your ruling 2, status chosen 409 and not 400 for the reason this controller's own
 *    protected-root refusal already states: nothing about the request is malformed, it conflicts with the state of the
 *    tree;
 *  - 409 for either marked refusal (your answers 5 and 6), each carrying its own sentence about which side is deleted;
 *  - 409 "This folder is a root of the tree and cannot be moved: a root stays at the top level (folder ID ...)" - your
 *    word of 2026-10-30 ("you cannot move the root", the whole of it), 409 for the same reason the loop refusal is 409
 *    and not 400: the request is well-formed, it is the tree that will not take the change. The `Move` menu entry stays
 *    live over a picked root and this sentence is what the person who confirms reads - no browser-side half was added
 *    to that ruling, because your word named no browser half;
 *  - 400 "A folder move must name the revision it writes from: this request carries none." when the body names no
 *    counter, and 409 "This folder has been changed by someone else since it was last seen: the move was refused."
 *    when the counter it named is out of date - both built by `service/RevisionGuard`, per your answer 7;
 *  - 400 "Invalid UUID format: &lt;value&gt;" for a path half that is not an identifier, naming the half the caller
 *    actually sent and never reaching the service (see `identifierOrRefuse`);
 *  - 401 for a caller whose credentials name nobody (`service/CallerLogin`), and 500 for a storage failure
 *    (`exception/StorageFailureException`), both mapped once in `web/ApiProblemAdvice` like everywhere else.
 *
 * NO SUBTREE IS WRITTEN BY THIS ADDRESS and no subtree is read by it either. The moved row keeps its identifier, so
 * every folder and note below it comes with it, and the loop question is answered by walking the parents ABOVE the
 * target - one chain, not a subtree - in `NoteNodeRepository#countMovedFolderOnTheParentsAbove`.
 *
 * WHAT THE CATCH ORDER CARRIES, the weight every neighbour of this controller gives it: a refusal this method raised
 * about the state of the tree or about a deleted folder is re-raised untouched by the first catch, so it cannot be
 * re-described by the identifier catch or by anything below it.
 *
 * WHAT THIS FILE DOES NOT PROVE: it is the MVC layer. No filter chain, no role gate, no database, no trigger, no
 * history row - and the loop guard in particular is a database statement that this layer never runs. Its proof is the
 * statement's text, pinned in `repository/NativeReadProjectionTest`, and a live call on the running stack.
 */
@RestController
public class NoteNodeMoveController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeMoveController.class);

    private final NoteNodeMoveService noteNodeMoveService;

    public NoteNodeMoveController(NoteNodeMoveService noteNodeMoveService) {
        this.noteNodeMoveService = noteNodeMoveService;
    }

    @PatchMapping("/notenodes/{nodeId}/move/{newParentId}")
    public ResponseEntity<?> moveFolder(@PathVariable("nodeId") String nodeId,
            @PathVariable("newParentId") String newParentId,
            @RequestBody(required = false) RevisionRequest body,
            Authentication authentication) {
        LOGGER.info("Request received to move folder {} into folder {}", nodeId, newParentId);
        try {
            // BOTH halves of this address are identifiers and each refusal names the half that failed: one catch over
            // two parses could only ever guess, and a 400 that names the wrong half is a 400 the caller cannot act on.
            UUID folderUUID = identifierOrRefuse(nodeId);
            UUID targetUUID = identifierOrRefuse(newParentId);

            MoveOutcome<NoteNode> outcome = noteNodeMoveService.moveFolder(folderUUID, targetUUID,
                    body == null ? null : body.getRevision(), CallerLogin.loginOf(authentication));

            if (outcome == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Node with ID " + nodeId + " not found or parent folder not found " + newParentId + ".");
            }

            if (!outcome.written()) {
                LOGGER.info("Folder {} already hangs under {}: nothing written, answered 204.", nodeId, newParentId);
                return ResponseEntity.noContent().build();
            }

            return ResponseEntity.ok(outcome.row());
        } catch (ResponseStatusException e) {
            // A refusal this method raised, or one `identifierOrRefuse` raised on its way in, is not an identifier
            // failure and is not a service failure: re-raised exactly as raised.
            throw e;
        } catch (FolderMoveLoopException e) {
            LOGGER.warn("Move refused for folder {}: {}", nodeId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (MarkedFolderMoveRefusalException e) {
            LOGGER.warn("Move refused for folder {}: {}", nodeId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (RootFolderMoveRefusalException e) {
            LOGGER.warn("Move refused for folder {}: {}", nodeId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        }
    }

    /**
     * One identifier, read from the value the caller sent, or a 400 carrying THAT value.
     *
     * The note twin catches `IllegalArgumentException` around the whole method and prints "Invalid UUID format: " with
     * the note's id. That is enough for one identifier and is wrong for two: this address carries a folder and a target
     * and either can be the half that is not an identifier. Refusing at the parse is the smaller statement and it names
     * exactly what the caller sent, which is what the existing pins of the other paths read as "the value the client
     * sent".
     */
    private static UUID identifierOrRefuse(String sent) {
        try {
            return UUID.fromString(sent);
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", sent);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + sent, e);
        }
    }
}
