#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# NoteNode local stack helper (dev only)
#
# Starts / stops the parts of the stack that are NOT a Windows service:
#   Silo (9000)    Keycloak (8081)   NoteNode backend (8085)
# PostgreSQL 5432 is assumed to already run as a service - this script only checks it.
#
# OBJECT STORE, AND WHY IT IS NOT MINIO ANY MORE (2026-11-04; docs/P7-PLAN.md sections 18-22):
# upstream minio/minio measures as archived (archived: true, pushed_at 2026-04-24, newest release
# RELEASE.2025-10-15T17-29-55Z carrying 0 assets against 48 assets on each of the four releases below it),
# so this stack moves to pgsty/silo RELEASE.2026-10-26T00-00-00Z - "a MinIO fork maintained by PGSTY",
# AGPL-3.0 - which preserves the S3 API, the MINIO_* variable names, the /minio/* routes and the
# .minio.sys storage format. What was measured before this switch (docs/P7-PLAN.md section 21): all 24
# stored objects moved through the S3 API from the running MinIO into a fresh silo instance (1,069,486,284
# bytes in 10.536 s), 23 of 24 hash to their own key name, and the app's 16+13 probe pair did not move.
# The retired minio.exe and its data directory stay on disk untouched as the rollback; nothing was deleted.
# 'minio' is still accepted on the command line as an alias of 'silo' so old muscle memory and old docs
# keep working, and the stop guard answers to BOTH silo.exe and minio.exe while the switch is in flight.
#
# Usage (from the repository root):
#   scripts/stack.sh status              who is listening, and on which port
#   scripts/stack.sh start               Silo -> Keycloak -> backend (waits for each)
#   scripts/stack.sh start backend       one component only (silo | minio(alias) | keycloak | backend)
#   scripts/stack.sh stop [component]    stop what this script started (default: all)
#   scripts/stack.sh logs                tail the captured logs
#
# KEYCLOAK SINCE 12 NOV 2026 (docs/P8-PLAN.md sections 116-119): the container stack's own `keycloak` service
# owns 8081 (`KC_PORT=8081` in deploy/compose.yaml) and the NATIVE `kc.bat` is DOWN and startable by the owner
# only. Consequence for this script, stated where it belongs: `start keycloak` answers "already up" with the
# relay pid and starts nothing; `stop keycloak` answers "NOT stopped" because the holder is `wslrelay.exe` and
# not `java.exe`. Both answers are kept ON PURPOSE and 0 guard line was loosened -- the native Keycloak stays
# the owner's act, and the container half is driven by deploy/compose.yaml + scripts/deploy.sh, not here.
#
# Secrets: this script never prints a credential. The object store's root user/password are read from the
# git-ignored backend/src/main/resources/application-dev.yaml (whose config keys are still spelled
# 'minio:' - the application's own config was not renamed by this switch). Keycloak reads its own DB
# credentials from <kc home>/conf/keycloak.conf. Do not add credentials here.
#
# Gotchas handled: G11 (JAVA_HOME must be exported for ./mvnw), G3 (8080 belongs to an
# unrelated server - NoteNode is on 8085), G13 (Keycloak / the object store are installed but not
# started by default on this machine).
# ---------------------------------------------------------------------------
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="${NOTE_NODE_LOG_DIR:-$REPO_ROOT/logs}"   # 'logs/' is already git-ignored
# SILO_HOME / SILO_DATA are the knobs now. The retired MINIO_HOME / MINIO_DATA names are still read as
# fallbacks so a machine that exports them keeps working. The default data directory is a NEW one
# (Downloads/silo/storage), deliberately NOT the old MinIO directory, so the old bytes stay whole.
SILO_DIR="${SILO_HOME:-${MINIO_HOME:-/c/Users/admin/Downloads/silo}}"
SILO_DATA="${SILO_DATA:-${MINIO_DATA:-$SILO_DIR/storage}}"
KC_DIR="${KEYCLOAK_HOME:-/c/Users/admin/Downloads/keycloak-26.8.4/bin}"   # MOVED 22 Dec 2026 at the owner's word: the default re-taken to the 26.8.4 install (Downloads/keycloak-26.8.4/bin; version.txt re-read, never inherited: "Keycloak - Version 26.8.4"). conf/keycloak.conf + cache-ispn.xml + truststores CARRIED from 26.8.2 (providers/ stood with 0 custom jars in both). The 26.8.2 folder STANDS UNRENAMED: a running instance (pid 23120, start-dev, http-port 8082) still references it and its DB connection is refused (native postgres on 5432 is DOWN) -- stop it and rename to keycloak-26.8.2.RETIRED-20261222 per the 26.0.7 precedent when the owner says so. A native start on 26.8.4 answers the same connection refusal until that DB stands. The 21 Nov note below stands as the record of the prior move.
# PRIOR RECORD, KEPT VERBATIM: MOVED 21 Nov 2026 on the owner's word VERBATIM "Do 1 and 2": the default stood on the 26.0.7 install (finding F26) while 26.8.2 sat unpacked one folder away and was named by 0 script line. The 26.0.7 folder now stands RENAMED as keycloak-26.0.7.RETIRED-20261121 (soft delete: 0 byte removed, reversible by renaming it back). Note the shape of the two installs differs: the old one was NESTED (Downloads/keycloak-26.0.7/keycloak-26.0.7/bin) and this one is FLAT (Downloads/keycloak-26.8.2/bin) -- the path was re-taken from the folder, not copied from the line it replaces. Re-take the version, never inherit it: cat /c/Users/admin/Downloads/keycloak-26.8.2/version.txt
DEV_YAML="$REPO_ROOT/backend/src/main/resources/application-dev.yaml"
BACKEND_PORT="${NOTENODE_SERVER_PORT:-8085}"
JDK_PARENT="${JDK_PARENT:-/c/Program Files/Eclipse Adoptium}"
JDK_GLOB="${JDK_GLOB:-jdk-21*}"   # MOVED 26 Nov 2026 at the owner's word VERBATIM "commit", together with backend/pom.xml's java.version 17 -> 21. This script picks with `head -1` in require_java_home; with a glob naming ONE folder that pick now lands on the same JDK gate.sh names, so the two halves stop splitting. TWO NAMED SIDE EFFECTS, 0 ACT: a native `kc.bat` start inherits this JAVA_HOME, so Keycloak 26.8.2 would run on 21 -- 0 measurement of that pairing stands in this repository, and the native kc.bat is DOWN on this box (its container owns 8081); and a backend restart is what puts a major-65 jar on a 21 JVM, which is the owner's hand.

mkdir -p "$LOG_DIR"

port_pid() {   # windows pid listening on $1; exit 1 if the port is free
  local p
  p=$(netstat -ano | grep -i LISTENING | grep -E "[:.]$1\b" | head -1 | awk '{print $5}')
  if [ -n "$p" ]; then echo "$p"; return 0; fi
  return 1
}

proc_name() {   # image name of pid $1, e.g. java.exe (tasklist CSV: the name is field 2)
  tasklist //FI "PID eq $1" //FO CSV //NH 2>/dev/null | head -1 | cut -d'"' -f2
}

say() { printf '%-10s %s\n' "$1" "$2"; }

require_java_home() {
  if [ -z "${JAVA_HOME:-}" ]; then
    local found
    found="$(ls -d "$JDK_PARENT"/$JDK_GLOB 2>/dev/null | head -1)"
    [ -n "$found" ] || { echo "JAVA_HOME is not set and no JDK matched $JDK_GLOB (gotcha G11)." >&2; return 1; }
    export JAVA_HOME="$(cygpath -w "$found")"
    say "java" "JAVA_HOME=$JAVA_HOME (auto-detected)"
  fi
}

start_silo() {
  [ -x "$SILO_DIR/silo.exe" ] || { say "silo" "SKIP - silo.exe not found in $SILO_DIR (pgsty/silo windows_amd64 zip)"; return 1; }
  if [ -n "$(port_pid 9000)" ]; then
    say "silo" "already up on 9000 (pid $(port_pid 9000), process $(proc_name "$(port_pid 9000)"))"
    return 0
  fi
  [ -f "$DEV_YAML" ] || { say "silo" "SKIP - $DEV_YAML missing (cp application-dev.yaml.example)"; return 1; }
  local ak sk
  ak=$(sed -n '/^minio:/,/^notenode:/p' "$DEV_YAML" | sed -n 's/^[[:space:]]*access-key:[[:space:]]*//p')
  sk=$(sed -n '/^minio:/,/^notenode:/p' "$DEV_YAML" | sed -n 's/^[[:space:]]*secret-key:[[:space:]]*//p')
  # MINIO_ROOT_USER / MINIO_ROOT_PASSWORD are kept on purpose: silo's compatibility contract preserves the
  # existing MINIO_* variables and its server --help names %MINIO_ADDRESS% / %MINIO_CONSOLE_ADDRESS%.
  # The embedded Console is NOT bound here - this stack has never run a console, so 9001 stays closed.
  ( cd "$SILO_DIR" && MINIO_ROOT_USER="$ak" MINIO_ROOT_PASSWORD="$sk" \
      nohup ./silo.exe server "$SILO_DATA" > "$LOG_DIR/silo.log" 2>&1 & )
  for _ in $(seq 1 10); do
    sleep 3
    [ -n "$(port_pid 9000)" ] && { say "silo" "up on 9000 (pid $(port_pid 9000)) data $SILO_DATA"; return 0; }
  done
  say "silo" "FAILED - see $LOG_DIR/silo.log"; return 1
}

start_keycloak() {
  [ -f "$KC_DIR/kc.bat" ] || { say "keycloak" "SKIP - kc.bat not found in $KC_DIR"; return 1; }
  # The name is printed beside the pid on purpose (measured 12 Nov 2026): 8081 may be held by the stack's own
  # `keycloak` container and its Windows-side relay, which is NOT a Keycloak process. Say which one it is.
  if [ -n "$(port_pid 8081)" ]; then
    say "keycloak" "already up (pid $(port_pid 8081), process $(proc_name "$(port_pid 8081)")) - 0 start taken"
    return 0
  fi
  require_java_home || return 1
  ( cd "$KC_DIR" && nohup cmd //c kc.bat start-dev > "$LOG_DIR/keycloak.log" 2>&1 & )
  for _ in $(seq 1 30); do
    sleep 3
    [ -n "$(port_pid 8081)" ] && { say "keycloak" "up on 8081 (pid $(port_pid 8081))"; return 0; }
  done
  say "keycloak" "FAILED - see $LOG_DIR/keycloak.log"; return 1
}

start_backend() {
  if [ -n "$(port_pid "$BACKEND_PORT")" ]; then
    say "backend" "already up on $BACKEND_PORT (pid $(port_pid "$BACKEND_PORT"))"; return 0
  fi
  require_java_home || return 1
  # Maven is always run OFFLINE here (-o). Measured on 2026-10-25: without -o this start hung for more than
  # four minutes and the backend never answered on 8085, while the same start with -o compiled and answered in
  # seconds. Offline also means nothing is fetched from the network while a live process is serving classes out
  # of backend/target.
  # NEW BLOCK, 24 Nov 2026, ON THE OWNER'S WORD VERBATIM "Update to use the app role ! And check that it is
  # working, rebuild and restart the whole thing now !" -- this is the NATIVE half of it, and it is OPT-IN by one
  # name in `deploy/.env`, because a measured failure said why it must be. First shape of this block always fed
  # the pair; the native start then answered `FATAL: password authentication failed for user "notenode_app"`, which
  # proved two things at once: (i) OS environment variables DO beat the literal pair in the git-ignored
  # `application-dev.yaml` (Spring Boot's own order), since the refusal named the new user and not `notenode`; and
  # (ii) the value on `NOTENODE_APP_DB_PASSWORD` did NOT match the password `setup/sql/appRole.SQL` had just set on
  # the database at 5432 -- so an unconditional switch would leave the native backend 0 listening on 8085.
  # WHY NOT TWO PLAIN VARIABLES, WHICH IS WHAT THIS BLOCK FIRST TRIED. The first shape exported
  # `NOTENODE_DB_USER` / `NOTENODE_DB_PASSWORD`, and the start answered `FATAL: password authentication failed for
  # user "notenode_app"`. The reason is a property-resolution fact, measured and not guessed: those two names only
  # ever reach the application through the placeholder at `application.yaml:95` / `:96` (`${NOTENODE_DB_USER:...}`,
  # `${NOTENODE_DB_PASSWORD:}`), and a profile file that carries the KEY ITSELF -- `spring.datasource.username`
  # and `.password` in `application-dev.yaml` -- outranks `application.yaml` whatever the environment holds. So an
  # env pair is 0 pair for the native half. `SPRING_APPLICATION_JSON` is the documented mechanism that DOES outrank
  # a profile file, so that is what is put on the process here: username and password, read out of `deploy/.env` by
  # NAME (`NOTENODE_DB_USER` when present -- 0 such line today, so `notenode_app` -- and
  # `NOTENODE_APP_DB_PASSWORD`, the same name `deploy/compose.yaml:655` feeds the container and the same name
  # `setup/sql/script.bat:161` gates before `setup/sql/appRole.SQL` rotates the role). 0 credential value is printed
  # here or anywhere in this script: the only thing said out loud is the role name and how long the value is. If the
  # value is empty, or holds a `"` or a backslash that this JSON cannot carry, the block says so and starts nothing
  # of the kind -- the application's own config rules instead.
  local env_file="$REPO_ROOT/deploy/.env" db_user db_pass spring_json
  db_user="$(sed -n 's/^NOTENODE_DB_USER=//p' "$env_file" 2>/dev/null | head -1 | tr -d '\r')"; db_user="${db_user:-notenode_app}"
  db_pass="$(sed -n 's/^NOTENODE_APP_DB_PASSWORD=//p' "$env_file" 2>/dev/null | head -1 | tr -d '\r')"
  case "$db_pass" in *'"'*|*'\'*) db_pass="" ; say "backend" "NOTENODE_APP_DB_PASSWORD holds a character this JSON cannot carry -- 0 db identity put on the process" ;; esac
  if [ -n "$db_pass" ]; then
    spring_json="{\"spring\":{\"datasource\":{\"username\":\"$db_user\",\"password\":\"$db_pass\"}}}"
    say "backend" "db identity put on the process as SPRING_APPLICATION_JSON: user $db_user, password read from the name NOTENODE_APP_DB_PASSWORD (${#db_pass} characters, 0 value printed)"
    ( cd "$REPO_ROOT/backend" && SPRING_APPLICATION_JSON="$spring_json" nohup ./mvnw -o spring-boot:run > "$LOG_DIR/backend.log" 2>&1 & )
  else
    say "backend" "db identity 0 touched by this script: the app-role name is empty in deploy/.env, so the application's own config rules"
    ( cd "$REPO_ROOT/backend" && nohup ./mvnw -o spring-boot:run > "$LOG_DIR/backend.log" 2>&1 & )
  fi
  for _ in $(seq 1 40); do
    sleep 3
    [ -n "$(port_pid "$BACKEND_PORT")" ] && { say "backend" "up on $BACKEND_PORT (pid $(port_pid "$BACKEND_PORT"))"; return 0; }
  done
  say "backend" "FAILED - see $LOG_DIR/backend.log"; return 1
}

stop_component() {
  local pid
  case "$1" in
    silo|minio) pid=$(port_pid 9000);;
    keycloak)   pid=$(port_pid 8082);;
    backend)    pid=$(port_pid "$BACKEND_PORT");;
  esac
  if [ -z "$pid" ]; then say "$1" "not running"; return 0; fi
  # Guard: only kill the process we expect on that port, never an unrelated one (G3). While the switch is
  # in flight either object-store binary is accepted, because the retired minio.exe may be the one holding 9000.
  local name expected
  name=$(proc_name "$pid")
  case "$1" in
    silo|minio) expected="silo.exe minio.exe";;
    keycloak)   expected="java.exe";;
    backend)    expected="java.exe";;
  esac
  case " $expected " in
    *" $name "*) : ;;
    *) say "$1" "NOT stopped: pid $pid is $name, expected one of: $expected (a foreign process owns the port)"
       return 1 ;;
  esac
  taskkill //PID "$pid" //F > /dev/null 2>&1 && say "$1" "stopped $name (pid $pid)"
}

status() {
  say "postgres"  "$(port_pid 5432  || echo 'DOWN  (start the PostgreSQL 16 service)')"
  local obj_pid obj_name
  obj_pid=$(port_pid 9000 || true)
  if [ -n "$obj_pid" ]; then
    obj_name=$(proc_name "$obj_pid")
    if [ "$obj_name" = "minio.exe" ]; then
      say "silo" "$obj_pid on 9000 - WARNING: still the retired minio.exe, not silo.exe"
    else
      say "silo" "$obj_pid"
    fi
  else
    say "silo" "down"
  fi
  # THE 8081 LINE NAMES ITS HOLDER, NOT JUST A PID. Measured 12 Nov 2026: the stack's own `keycloak` service
  # (deploy/compose.yaml, `KC_PORT=8081`) publishes 8081 from the container, and the Windows-side listener on
  # that port is `wslrelay.exe` 13348 - not a Keycloak process at all. Printing the bare number is what made
  # this status read as "keycloak 13348", i.e. as if a native Keycloak were up while `kc.bat` stood down.
  # `java.exe` on 8081 is the native `kc.bat`; anything else is the container's relay, and this script's own
  # `start keycloak` / `stop keycloak` must not be run against it. The stop guard already refuses a holder
  # that is not `java.exe` (that is what the guard is for) and 0 line of that guard is moved here.
  # NATIVE DOOR RE-PINNED 22 Nov 2026 ON THE OWNER'S WORD VERBATIM "We should have a set of ports for the
  #   container and another set for the native one without overlap" -- the two sets and the 0 shared number are
  #   written in docs/PUBLISH-PLAN.md section 70. The native `kc.bat` answers on 8082 (its own conf `:43
  #   http-port=8082`, new `:44 http-management-port=9001` because 9000 is silo's door on this box), and 8081
  #   belongs to the CONTAINER half (`KC_PORT`). The two reads below take 8082; the paragraph above them stands
  #   exactly as committed. `start_keycloak` is left UNMOVED on purpose: its `port_pid 8081` guard is what keeps
  #   `start keycloak` answering "already up - 0 start taken" while the container relay holds 8081, and a native
  #   start is the owner's hand alone (measured 22 Nov: a native start reaches the live native keycloak database).
  local kc_pid kc_name
  kc_pid=$(port_pid 8082 || true)
  if [ -z "$kc_pid" ]; then
    say "keycloak" "down - native kc.bat down (container half: 8081, read it by podman ps)"
  else
    kc_name=$(proc_name "$kc_pid")
    if [ "$kc_name" = "java.exe" ]; then
      say "keycloak" "$kc_pid on 8082 - native kc.bat ($kc_name)"
    else
      say "keycloak" "$kc_pid on 8082 - $kc_name: NOT the native kc.bat - 0 start/stop here"
    fi
  fi
  say "backend"   "$(port_pid "$BACKEND_PORT" || echo 'down')"
  say "vite"      "$(port_pid 5173  || echo 'down (cd frontend/notenode-app && npm run dev)')"
  # THE 8086 LINE, ADDED 13 NOV 2026 AFTER THE HOST LANDED (`ASK 207` ruled "1", `ASK 208` ruled "do B"): 8086 is
  # the browser address of the static host that serves the ALREADY-BUILT dist (deploy/Containerfile.frontend +
  # deploy/nginx.conf), declared in deploy/compose.yaml behind `profiles: ["host"]` and reached by scripts/deploy.sh
  # up-host / down-host. Like 8081, the Windows-side listener on it is the container relay and NEVER a process this
  # script may kill: `stop_component` carries no case for it and 0 line of that guard is moved here.
  local fh_pid fh_name
  fh_pid=$(port_pid 8086 || true)
  if [ -z "$fh_pid" ]; then
    say "dist host" "down - 8086 free (scripts/deploy.sh up-host brings it up)"
  else
    fh_name=$(proc_name "$fh_pid")
    say "dist host" "$fh_pid on 8086 - $fh_name: the CONTAINER relay of deploy/compose.yaml frontend_host - 0 start/stop here"
  fi
  local foreign; foreign=$(port_pid 8080)
  [ -n "$foreign" ] && say "8080" "held by pid $foreign - NOT NoteNode (gotcha G3), leave it alone"
}

case "${1:-status}" in
  status) status ;;
  logs)   tail -n 25 "$LOG_DIR"/*.log ;;
  start)
    case "${2:-all}" in
      silo|minio) start_silo ;;
      keycloak) start_keycloak ;;
      backend)  start_backend ;;
      all)      start_silo; start_keycloak; start_backend; status ;;
      *)        echo "unknown component: $2" >&2; exit 2 ;;
    esac ;;
  stop)
    case "${2:-all}" in
      silo|minio|keycloak|backend) stop_component "$2" ;;
      all) stop_component backend; stop_component keycloak; stop_component silo ;;
      *)   echo "unknown component: $2" >&2; exit 2 ;;
    esac ;;
  *) echo "usage: scripts/stack.sh status|logs|start [silo|minio(alias)|keycloak|backend|all]|stop [component]" >&2; exit 2 ;;
esac
