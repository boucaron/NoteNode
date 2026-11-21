#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# NoteNode AUTHENTICATED shape probe (P1 gate 3, authenticated half)
#
# scripts/smoke.sh proves the STATUS CODES. This script proves the PAYLOADS:
# for every authenticated GET it records
#     HTTP code | byte length of the raw body | sha256 of the canonical body | JSON key sets
# "Canonical" =  jq -Sc .   (compact, keys sorted)  with every timestamp replaced by TS,
# hashed with sha256; a body that is not JSON is hashed as-is after the same masking and
# reported as canonical=raw-text. Chosen so that Jackson 3 (Boot 4), which renders keys
# alphabetically and instants as "…Z" where Jackson 2 used declaration order and "+00:00"
# (gotcha G21), still compares equal to Jackson 2 output — and so that re-running the probe
# later on the same data reproduces the same hashes. The method is written into the report
# header; pairs are only ever diffed against a report made with the same script.
#
# Read-only by design: GET only, never a write probe.
#
# Usage (from the repository root):
#   scripts/shapes.sh --cookie "JSESSIONID=..." --save        # session-cookie auth
#   scripts/shapes.sh --token  "$(cat /tmp/access_token)" --save   # Bearer auth instead
#   scripts/shapes.sh --list                                  # show the probe list only
#
# The cookie/token is never written to the report. UUIDs below are the local fixtures
# (node c0b38e2c…, note dba2c8c7…) taken from the restored dump; override with
#   SHAPE_NODE_UUID=… SHAPE_NOTE_UUID=… scripts/shapes.sh …
#
# Requires: bash + curl + jq.
# ---------------------------------------------------------------------------
set -uo pipefail

# BASE_URL default is the NATIVE application door. Measured 2026-11-21: that door answers 401 to
# this probe today, and the door that answered 14 x 200 / 2 x 404 is the CONTAINER door 8087, the
# target the SPA actually uses through the vite proxy (frontend/notenode-app/vite.config.ts reads
# VITE_BACKEND_URL). Run BASE_URL=http://localhost:8087 bash scripts/shapes.sh ... for the live half.
BASE_URL="${BASE_URL:-http://localhost:8085}"
SAVE=0
LIST_ONLY=0
COOKIE="${COOKIE:-}"
TOKEN="${TOKEN:-}"
NODE="${SHAPE_NODE_UUID:-c0b38e2c-b7fb-49f9-a55d-68e876a00d2a}"
NOTE="${SHAPE_NOTE_UUID:-dba2c8c7-367e-4f2e-89e0-5cadc7988825}"
ZERO="00000000-0000-0000-0000-000000000000"
RUN_LABEL="${SHAPE_LABEL:-session}"

# THE TWO INACTIVE TWINS JOINED THIS LIST on 2026-10-27 (docs/P5-PLAN.md item 22's open question "the two probe
# lists", answered yes): /notenodes/inactive and /notes/inactive are read by the app on every tree load and every
# notes load (src/features/trash/useTrashPanel.ts), so a shape probe that skips them proves nothing about what the
# app actually asks for. Both are GET, both are read-only, neither is a write probe. A report made with THIS list is
# diffed only against another report made with this list (14 paths THEN, SIXTEEN since 2026-11-02 - the folder-history
# pair below is the difference; this line used to read "14 paths now" and is marked rather than rewritten: the 12 of the 2026-10-30 close - itself the 11
# of the 2026-10-26 pair plus the two inactive twins, minus GET /notes/sorted, which left on your word "drop" at P5.6 on 2026-10-29 because nothing of this
# application reads it - docs/P5-PLAN.md item 24. A report made with this list is therefore NOT comparable with a
# report made before that day, and every saved pair under docs/baseline/ keeps its /notes/sorted line as the number it
# was when it was taken).
#
# THE VERSION-RESTORE READ JOINED THIS LIST on 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your word "4b"):
# /notesVersionRestores/{noteId} is the only address of this application that answers "who brought a saved version
# back, and when" - the author is not in note_history (a trigger never sees an HTTP caller) and the note row's own
# last_changed_by says "last written", not "last restored". Its pair is taken for the same reason the history pair is:
# one id the database knows, one id it has never heard of, so an empty answer and a refusal stay two different lines.
# A pair taken after this day therefore carries FOUR more blocks than a pair taken before it.
#
# THE FOLDER-HISTORY PAIR JOINED THIS LIST on 2026-11-02 (docs/P5.1-PLAN.md section 28, ASK C5 ruled "(b) =>
# we do just after the folder-history"): /notenodesHistory/{nodeId} is the twin of /notesHistory/{noteId} that
# this probe has NEVER carried, although this phase read it live in the browser (docs/P5.1-PLAN.md section 23:
# the history of a foreign folder answers 200 with an EMPTY page while the table behind it holds rows) and
# re-read it with the client-credentials token at section 28 (an active root, an id the database has never heard
# of and a MARKED folder all answer 200 / 315 B / "content":[] - three different subjects, one payload, which is
# exactly the distinction a shape pair exists to pin and this list could not). Same pairing rule as the note
# history pair: one id the database knows, one id it has never heard of. Read-only, GET, no write probe. IT WAS
# DELIBERATELY ADDED AFTER the `p5.1.ask10sentences` pair and not before it, so that pair keeps its one-payload
# difference against its parent `p5.1.folderreadlive` and this addition enters the NEXT pair: A PAIR TAKEN AFTER
# 2026-11-02 CARRIES SIXTEEN BLOCKS AND IS NOT COMPARABLE BLOCK-FOR-BLOCK WITH A PAIR TAKEN BEFORE THAT DAY.
PATHS=(
  "/check-auth"
  "/notenodes/active"
  "/notenodes/inactive"
  "/notes/inactive"
  "/notes/search?query=documentation"
  "/notes/parent/$NODE"
  "/notes/parent/$ZERO"
  "/notesHistory/$NOTE"
  "/notesHistory/$ZERO"
  "/notenodesHistory/$NODE"
  "/notenodesHistory/$ZERO"
  "/notesVersionRestores/$NOTE"
  "/notesVersionRestores/$ZERO"
  "/attachments/list"
  "/attachments/download/$ZERO"
  "/this-route-does-not-exist"
)

while [ $# -gt 0 ]; do
  case "$1" in
    --save)  SAVE=1 ;;
    --cookie) COOKIE="$2"; shift ;;
    --token)  TOKEN="$2"; shift ;;
    --list)   LIST_ONLY=1 ;;
    -h|--help) sed -n '2,26p' "$0"; exit 0 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done

if [ "$LIST_ONLY" = 1 ]; then printf '%s\n' "${PATHS[@]}"; exit 0; fi
if [ -z "$COOKIE" ] && [ -z "$TOKEN" ]; then
  echo "refusing to run unauthenticated: pass --cookie \"JSESSIONID=…\" or --token …" >&2
  exit 2
fi
command -v jq >/dev/null || { echo "jq is required (canonical JSON comparison, G21)" >&2; exit 2; }

out="docs/baseline/auth-shapes-$(date '+%Y%m%d')-${RUN_LABEL}.txt"
# The name is date + auth label only, so a second run the same day in the same auth mode used to
# CLOBBER the first capture (measured 2026-11-21: a 16 x 401 run was overwritten by a 14 x 200 run
# before either was committed). Now a collision adds -2, -3, ... and 0 capture is ever overwritten.
if [ "$SAVE" = 1 ] && [ -e "$out" ]; then
  n=2
  while [ -e "docs/baseline/auth-shapes-$(date '+%Y%m%d')-${RUN_LABEL}-${n}.txt" ]; do n=$((n+1)); done
  out="docs/baseline/auth-shapes-$(date '+%Y%m%d')-${RUN_LABEL}-${n}.txt"
fi
[ "$SAVE" = 1 ] && { mkdir -p docs/baseline; : > "$out"; }

emit() { printf '%s\n' "$1"; [ "$SAVE" = 1 ] && printf '%s\n' "$1" >> "$out"; }

emit "# NoteNode AUTHENTICATED shape probe - $RUN_LABEL side - $(date '+%Y-%m-%d %H:%M:%S')"
emit "# base=$BASE_URL  auth=$([ -n "$COOKIE" ] && echo 'session cookie' || echo 'bearer token')"
emit "# method: jq -Sc . | s/2[0-9]{3}-[0-9]{2}-[0-9]{2}[T ][0-9:]+(\.[0-9]+)?(Z|\+00:00)?/TS/g | sha256 (first 16 hex)"

body=$(mktemp); tmp=$(mktemp)
for p in "${PATHS[@]}"; do
  code=$(curl -s -o "$body" -w '%{http_code}' -H 'Accept: application/json' \
        ${COOKIE:+-H "Cookie: $COOKIE"} ${TOKEN:+-H "Authorization: Bearer $TOKEN"} \
        --max-time 20 "$BASE_URL$p")
  bytes=$(wc -c < "$body" | tr -d ' ')
  # mask timestamps so a re-run is reproducible (the data rows themselves are not touched)
  if jq -e . < "$body" > /dev/null 2>&1; then
    jq -Sc . < "$body" | sed -E 's/2[0-9]{3}-[0-9]{2}-[0-9]{2}[T ][0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|\+00:00)?/TS/g' > "$tmp"
    sha=$(sha256sum < "$tmp" | cut -c1-16)
    keys=$(jq -Sc '[.. | objects | keys] | unique' < "$body" | tr -d '\n')
    kind="json"
  else
    sed -E 's/2[0-9]{3}-[0-9]{2}-[0-9]{2}[T ][0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|\+00:00)?/TS/g' "$body" > "$tmp"
    sha=$(sha256sum < "$tmp" | cut -c1-16)
    keys="<none>"; kind="raw-text"
  fi
  emit "== $p"
  emit "   code=$code bytes=$bytes canonical_sha256=$sha canonical=$kind"
  emit "   keys=$keys"
done
rm -f "$body" "$tmp"
[ "$SAVE" = 1 ] && echo "saved: $out"
