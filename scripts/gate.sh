#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# NoteNode gate runner (P6 row 1, opened by ASK 20 ruled "(a)")
#
# WHAT THIS IS: the seven runs a backend or frontend commit owes, run in one place, with every
# exit read directly instead of hidden behind a pipe, plus the two side-reads a record needs and a
# session otherwise does by hand: the frontend census (four counts that must add up) and the dist
# file list (its hash, and the sha256sum -c line count).
#
# Usage (from the repository root):
#   scripts/gate.sh              all seven runs, then the census, then the dist read
#   scripts/gate.sh frontend     the five frontend runs only (+ census; no dist read unless build ran)
#   scripts/gate.sh backend      the two backend runs only
#   scripts/gate.sh census       counts and dist read only - runs NOTHING, builds nothing
#   scripts/gate.sh --help
#
# The rules this script honours, because they are the repository's, not preferences:
#   - NEVER a 'clean'. Backend is './mvnw -o test' and './mvnw -o -DskipTests verify', always offline.
#   - JAVA_HOME is exported here (gotcha G11: MSYS shells do not carry it).
#   - A run's exit code is read from the command itself, never from the tail of a pipe.
#   - The dist hash is computed ONLY from the folder that holds dist/ (a rule this plan has carried
#     since P4: a hash taken from the wrong folder is not the same hash).
#   - It installs nothing, fetches nothing, restarts nothing, touches no browser, writes no SQL.
#   - Logs land in logs/gate/ ('logs/' is git-ignored), so a run leaves nothing in the working tree.
#
# What a green answer means here: seven exits 0, the census sum holding, and the dist list verifying
# file-for-file. It does NOT mean the baseline pair matches - that is scripts/shapes.sh and
# scripts/smoke.sh, which are a separate act because they talk to a running stack.
# ---------------------------------------------------------------------------
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FE_DIR="$REPO_ROOT/frontend/notenode-app"
BE_DIR="$REPO_ROOT/backend"
STAMP="$(date +%Y%m%d-%H%M%S)"
LOG_DIR="${NOTE_NODE_LOG_DIR:-$REPO_ROOT/logs}"
GATE_DIR="$LOG_DIR/gate/$STAMP"
JDK_PARENT="${JDK_PARENT:-/c/Program Files/Eclipse Adoptium}"
JDK_GLOB="${JDK_GLOB:-jdk-21*}"   # MOVED 26 Nov 2026 at the owner's word VERBATIM "commit", together with backend/pom.xml's java.version 17 -> 21. WHY THE OLD DEFAULT 0 EVER SAW THE 21: this glob was jdk-17*, so the ls at :138 listed one folder and `sort | tail -1` could only land on it. Both JDKs stay on disk and 0 folder is renamed -- name JDK_GLOB='jdk-17*' in the environment to build on 17 again.

FE_RUNS=(test typecheck lint format:check build)
BE_RUNS=("test|-o test" "verify|-o -DskipTests verify")

EXITS=()      # name=code, one per run, in the order run
FAILED=0

say()  { printf '%s\n' "$*"; }
hdr()  { printf '\n=== %s ===\n' "$*"; }

usage() {
  sed -n '2,40p' "${BASH_SOURCE[0]}" | sed -n '/^# Usage/,/^# What a green/p'
}

run_frontend() {  # $1 = npm script name
  local name="$1" log="$GATE_DIR/frontend-$1.log" rc
  say "-- npm run $name"
  ( cd "$FE_DIR" && npm run "$name" ) > "$log" 2>&1
  rc=$?
  EXITS+=("frontend:$name=$rc")
  [ "$rc" -eq 0 ] || FAILED=1
  say "   exit $rc  (log: ${log#"$REPO_ROOT"/})"
}

run_backend() {   # $1 = label, $2 = mvnw arguments
  local name="$1" args="$2" log="$GATE_DIR/backend-$1.log" rc
  say "-- ./mvnw $args"
  ( cd "$BE_DIR" && ./mvnw $args ) > "$log" 2>&1
  rc=$?
  EXITS+=("backend:$name=$rc")
  [ "$rc" -eq 0 ] || FAILED=1
  say "   exit $rc  (log: ${log#"$REPO_ROOT"/})"
}

census() {
  hdr "CENSUS (read-only counts, nothing built)"
  # NEW 2026-12-20 (ordered findings queue, item 4): the census now leaves its own record file in the gate log dir,
  # the way every other run log lands there (`frontend-<run>.log`, `dist-list.txt`, `dist-check.log`). The file holds
  # the same text stdout already carried, in the same order. 0 line of the counts below moved.
  local log="$GATE_DIR/census.log"
  local all tests api sweep total sum
  ( cd "$FE_DIR" || return 1
    all=$(find src -name '*.ts' -o -name '*.vue' | sort | wc -l)
    tests=$(find src -name '*.test.ts' | sort | wc -l)
    api=$(find src -path '*/api/*' \( -name '*.ts' -o -name '*.vue' \) ! -name '*.test.ts' | sort | wc -l)
    sweep=$(find src \( -name '*.ts' -o -name '*.vue' \) ! -path '*/api/*' ! -name '*.test.ts' | sort | wc -l)
    say "   src .ts/.vue files   : $all"
    say "   the sweep (src - src/api - tests): $sweep"
    say "   test files           : $tests"
    say "   src/api non-test     : $api"
    sum=$((sweep + tests + api))
    if [ "$sum" -eq "$all" ]; then
      say "   sum check: $sweep + $tests + $api = $sum == $all  OK"
    else
      say "   sum check: $sweep + $tests + $api = $sum  MISMATCH against $all -- STOP AND LOOK"
      FAILED=1
    fi
    say "   non-test files over 250 lines (the aim, not a limit):"
    find src \( -name '*.ts' -o -name '*.vue' \) ! -name '*.test.ts' -exec wc -l {} + \
      | awk '$1 > 250 && $2 != "total" {print $1, $2}' | sort -rn | head -25
  ) > "$log" 2>&1
  cat "$log"
  say "   census record: ${log#"$REPO_ROOT"/}"
}

dist_read() {
  hdr "DIST FILE LIST (read only from the folder holding dist/)"
  ( cd "$FE_DIR" || return 1
    if [ ! -d dist ]; then say "   no dist/ folder - build was not run in this call"; return 0; fi
    find dist -type f | sort | xargs sha256sum > "$GATE_DIR/dist-list.txt"
    local n; n=$(wc -l < "$GATE_DIR/dist-list.txt")
    sha256sum -c "$GATE_DIR/dist-list.txt" > "$GATE_DIR/dist-check.log" 2>&1
    local ok; ok=$(grep -c ': OK$' "$GATE_DIR/dist-check.log")
    say "   files in the list: $n   sha256sum -c OK: $ok"
    [ "$n" -eq "$ok" ] || FAILED=1
    say "   list hash: $(sha256sum "$GATE_DIR/dist-list.txt" | awk '{print $1}')"
  )
}

summary() {
  hdr "SEVEN EXITS"
  local e
  for e in "${EXITS[@]}"; do say "   $e"; done
  say "   runs taken: ${#EXITS[@]}   failed: $FAILED"
  if [ "$FAILED" -eq 0 ]; then say "GATE GREEN"; else say "GATE NOT GREEN"; fi
}

case "${1:-all}" in
  --help|-h) usage; exit 0 ;;
  census) ;;
  frontend|backend|all) ;;
  *) say "unknown argument: $1 (try: all | frontend | backend | census)"; exit 2 ;;
esac

mkdir -p "$GATE_DIR"

say "NoteNode gate run, $STAMP"
say "repo: $REPO_ROOT"
say "branch: $(cd "$REPO_ROOT" && git rev-parse --abbrev-ref HEAD 2>/dev/null || echo 'git not available')"
say "HEAD:   $(cd "$REPO_ROOT" && git rev-parse --short HEAD 2>/dev/null || echo '-')"
say "logs:   ${GATE_DIR#"$REPO_ROOT"/}/"

if [ "${1:-all}" = "all" ] || [ "${1:-all}" = "backend" ]; then
  if [ -z "${JAVA_HOME:-}" ]; then
    JDK_DIR=$(ls -d "$JDK_PARENT"/$JDK_GLOB 2>/dev/null | sort | tail -1)
    if [ -n "$JDK_DIR" ]; then export JAVA_HOME="$JDK_DIR"; say "JAVA_HOME exported: $JAVA_HOME (G11)";
    else say "JAVA_HOME NOT FOUND under $JDK_PARENT - backend runs will fail"; fi
  else
    say "JAVA_HOME already exported: $JAVA_HOME"
  fi
  hdr "BACKEND (offline -o, no clean)"
  for pair in "${BE_RUNS[@]}"; do run_backend "${pair%%|*}" "${pair#*|}"; done
fi

if [ "${1:-all}" = "all" ] || [ "${1:-all}" = "frontend" ]; then
  hdr "FRONTEND (five runs, exits read directly)"
  for name in "${FE_RUNS[@]}"; do run_frontend "$name"; done
fi

if [ "${1:-all}" != "backend" ]; then census; dist_read; fi

summary
say "run record: ${GATE_DIR#"$REPO_ROOT"/}"
exit "$FAILED"
