#!/usr/bin/env bash
# scripts/api-contract.sh -- the API CONTRACT WORKBENCH. P6.2 / row L3, landed 2026-11-12.
#
# WHAT THIS IS FOR. `docs/api/openapi.json` (51,378 B: 36 paths, 39 operations, 27 schemas) is the written shape of
# this application's HTTP surface, and `frontend/notenode-app/src/api/generated/api-types.ts` (1,880 lines) is the
# TypeScript built from it. Before this script existed, both files were produced ONCE by hand (2026-11-10) and nothing
# said how to make them again. This script names the three steps and runs the two of them that need no login.
#
# THE THREE VERBS.
#   status   READ-ONLY. Sizes, hashes and counts of both files, and the counts the guard compares. 0 write.
#   check    RUNS the guard: './mvnw -o test -Dtest=CommittedOpenApiContractStillNamesEveryOperationTheControllersDeclareTest'.
#            0 network, 0 database, 0 application context -- see that file's own header for why.
#   gen      REGENERATES api-types.ts from docs/api/openapi.json with the pinned generator. Writes ONE file.
#   read     PRINTS the one command that re-reads the live document from the running application -- and RUNS NOTHING,
#            because /v3/api-docs answers 401 to an anonymous caller (measured 2026-11-12:
#            'curl http://localhost:8085/v3/api-docs' -> 401, size 0) and the signed-in read is the owner's browser.
#
# WHY THE GENERATOR IS NOT IN package.json, AND WHY THAT IS NOT AN OMISSION. 'npm install --save-dev
# openapi-typescript@7.13.0' was tried at this act and npm REFUSED (exit 1, ERESOLVE): this application carries
# 'typescript@npm:@typescript/typescript6@6.0.2' and openapi-typescript 7.13.0 declares 'peer typescript@"^5.x"'.
# 7.13.0 is also what 'npm view openapi-typescript version' answers today, so no newer release settles the peer.
# The generator therefore runs pinned through 'npx -y openapi-typescript@7.13.0' and 0 line of package.json or
# package-lock.json moves. The pin is measured to be the right one: regenerating with it reproduces the committed
# api-types.ts BYTE FOR BYTE (1,880 lines against 1,880 lines, 'diff' answers 0 differing lines).
#
# HOUSE RULES THIS SCRIPT KEEPS. No 'clean', no '-A', no sudo, no push, no tag, no branch, no restart, no process
# started or stopped, no SQL, no database read, no credential. JAVA_HOME is exported the way scripts/gate.sh does it
# (gotcha G11: an MSYS shell does not carry it).

set -u

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONTRACT="$REPO_ROOT/docs/api/openapi.json"
TYPES_REL="src/api/generated/api-types.ts"
TYPES="$REPO_ROOT/frontend/notenode-app/$TYPES_REL"
GUARD_CLASS="CommittedOpenApiContractStillNamesEveryOperationTheControllersDeclareTest"
GENERATOR="openapi-typescript@7.13.0"

JDK_PARENT="${JDK_PARENT:-/c/Program Files/Eclipse Adoptium}"
JDK_GLOB="${JDK_GLOB:-jdk-21*}"   # MOVED 26 Nov 2026 at the owner's word VERBATIM "commit", together with backend/pom.xml's java.version 17 -> 21. This script picks with `sort | tail -1`, the same shape gate.sh uses at :138, so both now name the JDK the pom names.

say()  { printf '%-14s %s\n' "$1" "$2"; }
hdr()  { printf '\n== %s\n' "$1"; }

need_java() {
  if [ -z "${JAVA_HOME:-}" ]; then
    local dir
    dir=$(ls -d "$JDK_PARENT"/$JDK_GLOB 2>/dev/null | sort | tail -1)
    if [ -n "$dir" ]; then export JAVA_HOME="$dir"; say "JAVA_HOME" "exported $JAVA_HOME (G11)";
    else say "JAVA_HOME" "NOT FOUND under $JDK_PARENT -- the backend run will fail"; fi
  else
    say "JAVA_HOME" "already exported: $JAVA_HOME"
  fi
}

status() {
  hdr "CONTRACT STATUS (read only)"
  if [ -f "$CONTRACT" ]; then
    say "contract" "$CONTRACT"
    say "bytes" "$(wc -c < "$CONTRACT")"
    say "sha256" "$(sha256sum "$CONTRACT" | awk '{print $1}')"
    say "paths" "$(python -c "import json,sys;d=json.load(open(sys.argv[1]));print(len(d.get('paths',{})))" "$CONTRACT" 2>/dev/null || echo 'python missing')"
    say "operations" "$(python -c "import json,sys;d=json.load(open(sys.argv[1]));print(sum(1 for p in d['paths'].values() for v in ('get','post','put','patch','delete') if v in p))" "$CONTRACT" 2>/dev/null || echo 'python missing')"
    say "schemas" "$(python -c "import json,sys;d=json.load(open(sys.argv[1]));print(len(d.get('components',{}).get('schemas',{})))" "$CONTRACT" 2>/dev/null || echo 'python missing')"
  else
    say "contract" "MISSING at $CONTRACT"
  fi
  if [ -f "$TYPES" ]; then
    say "types" "$TYPES_REL"
    say "lines" "$(wc -l < "$TYPES")"
    say "operations[]" "$(grep -o 'operations\["' "$TYPES" | wc -l)"
  else
    say "types" "MISSING at $TYPES"
  fi
  say "guard" "backend/src/test/java/com/notenode/backend/web/$GUARD_CLASS.java"
  say "next" "scripts/api-contract.sh check   (then: gen, then: read)"
}

check() {
  hdr "CONTRACT GUARD (offline, 0 database, 0 application context)"
  need_java
  ( cd "$REPO_ROOT/backend" && ./mvnw -o test -Dtest="$GUARD_CLASS" )
  local rc=$?
  echo
  say "exit" "$rc"
  if [ $rc -ne 0 ]; then
    say "what it means" "the committed contract and the code no longer agree, or a schema and the class it names drifted"
    say "the repair" "run 'scripts/api-contract.sh read' for the signed-in re-read, then 'gen'"
  fi
  return $rc
}

gen() {
  hdr "REGENERATE THE TYPESCRIPT HALF (writes one file)"
  say "generator" "npx -y $GENERATOR (pinned; 7.13.0 reproduces the committed file byte for byte)"
  say "why not npm i" "npm refuses: this app is on typescript 6 and openapi-typescript peers typescript ^5.x (ERESOLVE)"
  ( cd "$REPO_ROOT/frontend/notenode-app" && npx -y "$GENERATOR" "$CONTRACT" -o "$TYPES_REL" )
  local rc=$?
  echo
  say "exit" "$rc"
  say "then" "the seven runs are owed by a moved generated file: bash scripts/gate.sh"
  return $rc
}

read_cmd() {
  hdr "RE-READING THE LIVE DOCUMENT (this script runs NOTHING here)"
  say "why" "/v3/api-docs is behind the login: curl http://localhost:8085/v3/api-docs answers 401 anonymously"
  say "one way" "sign in at http://localhost:5173, then open http://localhost:8085/v3/api-docs in that same browser"
  say "and save" "save the answer over docs/api/openapi.json (51,378 B is today's size; compare before overwriting)"
  say "or" "curl -s -b '<the session cookie YOUR browser holds>' http://localhost:8085/v3/api-docs -o docs/api/openapi.json"
  say "never" "no cookie, token or password is read, printed or stored by this script -- the session is the owner's"
  say "then" "scripts/api-contract.sh gen   and then   scripts/api-contract.sh check"
}

case "${1:-status}" in
  status) status ;;
  check)  check ;;
  gen)    gen ;;
  read)   read_cmd ;;
  help|-h|--help)
    echo "usage: scripts/api-contract.sh [status|check|gen|read]"
    echo "  status  read-only counts of docs/api/openapi.json and the generated TypeScript"
    echo "  check   run the offline contract guard (4 tests, 0 database, 0 network)"
    echo "  gen     regenerate the TypeScript from the contract (1 file written)"
    echo "  read    print the signed-in re-read of the live document (runs nothing)"
    ;;
  *) say "unknown" "$1 (try: status | check | gen | read)"; exit 2 ;;
esac
