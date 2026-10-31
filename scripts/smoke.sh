#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# NoteNode backend smoke probe  (P0 safety net)
#
# Read-only by design: it never creates, updates or deletes data, so it is safe
# to run against a real database. Run it before and after an upgrade and diff
# the output; a changed status code means a regression.
#
# Usage (run from the repository root — --save writes into docs/baseline/):
#   scripts/smoke.sh                 # probe BASE_URL (default http://localhost:8085)
#   scripts/smoke.sh --save          # also write docs/baseline/smoke-<date>.txt
#   scripts/smoke.sh --auth          # send the session cookie from --cookie (see below)
#   scripts/smoke.sh --cookie "SESSION=abc"   # cookie of an already authenticated browser session
#   scripts/smoke.sh --list          # print the endpoint inventory only
#
# Requires: bash + curl (Git Bash / MSYS on Windows is fine).
# ---------------------------------------------------------------------------
set -uo pipefail

BASE_URL="${BASE_URL:-http://localhost:8085}"
SAVE=0
AUTH=0
COOKIE="${COOKIE:-}"
LIST_ONLY=0

while [ $# -gt 0 ]; do
  case "$1" in
    --save)   SAVE=1 ;;
    --auth)   AUTH=1 ;;
    --cookie) COOKIE="$2"; shift ;;
    --list)   LIST_ONLY=1 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done

ZERO_UUID="00000000-0000-0000-0000-000000000000"

# method|path|expect (expect = the status we consider "correct" for this probe)
# 302 = Spring redirects to Keycloak because the probe is not authenticated.
# THE TWO INACTIVE TWINS JOINED THIS LIST on 2026-10-27 (docs/P5-PLAN.md item 22: "the two probe lists"), for the
# same reason `scripts/shapes.sh` added them: the app asks both on every tree load and every notes load, so an
# inventory that omits them cannot catch one of them going missing. Both anonymous answers stay 302 or 401 - the
# addresses exist and are behind the same filter as their active twins.
# GET /notes/sorted LEFT THIS LIST on 2026-10-29 at P5.6 (docs/P5-PLAN.md item 24, your word "drop"): no reader in the
# browser asks it, so an inventory that keeps it proves nothing about what the application does and its anonymous
# answer was one line of noise. The inventory `--list` prints was re-typed on 2026-10-30 to the 26 handlers the source
# actually maps (counted with grep over the controller package, written out in that list); the 22 it used to claim came
# from REPO_ANALYSIS.md section 3 and counted four demo routes that P3 removed. RE-TYPED THE SAME DAY a SECOND TIME by
# docs/P5-PLAN.md section 2 item 26 (the folder move): 26 -> 27, `PATCH /notenodes/{nodeId}/move/{newParentId}` mapped
# by `NoteNodeMoveController.java`, and the same grep sums 27 today. What THIS probe list holds is not that
# inventory: it is the read-only half of it, the nine GETs the application itself asks for or refuses, plus the route
# that does not exist - and it does NOT take the new write, which is why the anonymous probe output of this piece is
# the output of the piece before it.
ENTRIES=(
  "GET|/check-auth|302 or 401"
  "GET|/notenodes/active|302 or 401"
  "GET|/notenodes/inactive|302 or 401"
  "GET|/notes/inactive|302 or 401"
  "GET|/notes/search?query=smoke|302 or 401"
  "GET|/notes/parent/$ZERO_UUID|302 or 401"
  "GET|/notesHistory/$ZERO_UUID|302 or 401"
  "GET|/notesVersionRestores/$ZERO_UUID|302 or 401"
  "GET|/attachments/list|302 or 401"
  "GET|/attachments/download/$ZERO_UUID|302 or 401"
  "GET|/minio/exists/smoke.txt|302 or 401 (demo endpoint, removed in P3)"
  "GET|/log|302 or 401 (demo endpoint, removed in P3)"
  "GET|/this-route-does-not-exist|401 or 403 or 404"
)

list_inventory() {
  cat <<'EOF'
NoteNode backend endpoint inventory (27 mapped handlers, counted from the source on 2026-10-30:
`grep -cE "@(Get|Post|Put|Patch|Delete)Mapping" backend/src/main/java/com/notenode/backend/controller/*.java`,
summed - 27 (26 before item 26 of docs/P5-PLAN.md section 2 added the folder move on 2026-10-30), and no demo endpoint
among them: /minio/upload, /minio/download, /minio/exists and /log were removed in P3 and are NOT mapped today, which
is what this list used to claim. The four demo lines that used to be printed below were the reason the old count of 22
could not be reconciled with the code. Re-typed as part of the piece that added GET /notesVersionRestores/{noteId}
(docs/P5-PLAN.md section 2 item 28, your word "4b") and again the same day for the folder move (item 26).

  GET    /check-auth                              auth probe + OAuth2 login bootstrap
  GET    /auth/user                               the signed-in identity the app prints in the Session menu
  GET    /notenodes/active                        active node tree (recursive CTE)
  GET    /notenodes/inactive                      soft-deleted folders (the trash read)
  POST   /notenodes                               create node
  PATCH  /notenodes/{id}/rename                   rename node
  DELETE /notenodes/{id}                          delete node (MARKS it inactive - not a hard delete)
  PATCH  /notenodes/{id}/restore                  bring the folder back (un-marking)
  PATCH  /notenodes/{id}/move/{newParentId}       move folder (refuses a loop, a marked side, a root, a stale counter)
  GET    /notenodesHistory/{nodeId}               the folder's saved versions
  GET    /notes/parent/{parentNoteNodeId}         notes of one node
  GET    /notes/inactive                          soft-deleted notes (the trash read)
  POST   /notes                                   create note only (refused 409 if the body names a note that exists)
  PATCH  /notes/{noteId}                          edit note
  PATCH  /notes/{noteId}/rename                   rename note
  PATCH  /notes/{noteId}/move/{newParentUUID}     reparent note (204 already under it; 409 a marked side, a stale counter)
  DELETE /notes/{noteId}                          delete note (MARKS it inactive - not a hard delete)
  PATCH  /notes/{noteId}/restore                  bring the note back (un-marking)
  PATCH  /notes/{noteId}/restoreVersion/{savedId} bring a saved version of the note back (row 8)
  GET    /notes/search?query=                     PostgreSQL full-text search
  GET    /notesHistory/{noteId}                   the note's saved versions (no author: trigger-written)
  GET    /notesVersionRestores/{noteId}           the note's version-restore EVENTS (who, when, which saved state)
  POST   /attachments/upload                      upload -> SHA-256 -> MinIO + metadata
  GET    /attachments/download/{sha256}           stream attachment
  GET    /attachments/list                        active attachments (optional noteId filter since row 7)
  DELETE /attachments/softdelete/{sha256}         mark deleted
  PATCH  /attachments/restore/{sha256}            restore

Write probes are intentionally NOT part of this script: they mutate data.
A write round-trip probe (create/save/delete) is planned for P1 as scripts/smoke-write.sh.
EOF
}

if [ "$LIST_ONLY" = "1" ]; then list_inventory; exit 0; fi

probe() {
  local method="$1" path="$2"
  local args=(-s -o /dev/null -w "%{http_code}" -X "$method" -H 'Accept: application/json')
  [ "$AUTH" = "1" ] && [ -n "$COOKIE" ] && args+=(-H "Cookie: $COOKIE")
  curl "${args[@]}" --max-time 15 "$BASE_URL$path" 2>/dev/null || echo "ERR"
}

# Pre-flight: who actually answers on this port? A listener that answers 404 for everything is
# usually NOT NoteNode (8080/8085 are popular ports - on this machine 8080 belongs to an unrelated
# OpenAI-compatible server, which is why NoteNode listens on 8085) — shout instead of reporting a
# clean run.
SERVER_HEADER=$(curl -s -D - -o /dev/null --max-time 8 "$BASE_URL/" 2>/dev/null \
  | awk -F': ' 'BEGIN{IGNORECASE=1} /^Server:/{print $2; exit}')


echo "NoteNode smoke probe — $BASE_URL  ($(date '+%Y-%m-%d %H:%M:%S'))"
echo "auth mode: $([ "$AUTH" = 1 ] && echo "session cookie" || echo "anonymous")"
echo "listener on '/': ${SERVER_HEADER:-<no Server header / no answer>}"
printf '%-6s %-45s %-12s %s\n' "METHOD" "PATH" "STATUS" "EXPECTED"
echo "------------------------------------------------------------------------------"

report=""
STATUSES=()
unreachable=0
for entry in "${ENTRIES[@]}"; do
  IFS='|' read -r method path expect <<< "$entry"
  status=$(probe "$method" "$path")
  if [ "$status" = "ERR" ]; then unreachable=1; fi
  printf '%-6s %-45s %-12s %s\n' "$method" "$path" "$status" "$expect"
  report+="$method $path $status\n"
  STATUSES+=("$status")
done

all404=1
for s in "${STATUSES[@]}"; do [ "$s" != "404" ] && all404=0; done

echo "------------------------------------------------------------------------------"
if [ "$unreachable" = "1" ]; then
  echo "RESULT: backend not reachable at $BASE_URL — start it (cd backend && mvnw spring-boot:run)"
  echo "        and re-run with:  scripts/smoke.sh --save"
  exit 1
fi

if [ "$all404" = "1" ]; then
  echo "RESULT: SUSPECT — $BASE_URL answered HTTP 404 for every NoteNode route."
  echo "        A non-NoteNode process is probably holding the port (Server header: ${SERVER_HEADER:-unknown})."
  probe_port=$(printf '%s\n' "$BASE_URL" | sed -E 's#^https?://[^/:]+:?##; s#/.*##')
  echo "        Check it with:  netstat -ano | grep \":${probe_port:-8085}\"  tasklist //FI \"PID eq <pid>\""
  echo "        Then free the port, or probe another one:  BASE_URL=http://localhost:<port> scripts/smoke.sh"
  exit 1
fi

if [ "$SAVE" = "1" ]; then
  mkdir -p docs/baseline
  out="docs/baseline/smoke-$(date '+%Y%m%d').txt"
  { echo "# NoteNode smoke baseline — $BASE_URL — $(date '+%Y-%m-%d %H:%M:%S')"
    echo "# auth mode: $([ "$AUTH" = 1 ] && echo 'session cookie' || echo 'anonymous')"
    printf '%b' "$report"
  } > "$out"
  echo "saved: $out"
fi

echo "RESULT: probe completed. Diff this output against the previous run to spot regressions."
