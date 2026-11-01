#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# NoteNode local stack helper (dev only)
#
# Starts / stops the parts of the stack that are NOT a Windows service:
#   MinIO (9000)   Keycloak (8081)   NoteNode backend (8085)
# PostgreSQL 5432 is assumed to already run as a service - this script only checks it.
#
# Usage (from the repository root):
#   scripts/stack.sh status              who is listening, and on which port
#   scripts/stack.sh start               MinIO -> Keycloak -> backend (waits for each)
#   scripts/stack.sh start backend       one component only (minio | keycloak | backend)
#   scripts/stack.sh stop [component]    stop what this script started (default: all)
#   scripts/stack.sh logs                tail the captured logs
#
# Secrets: this script never prints a credential. MinIO's root user/password are read
# from the git-ignored backend/src/main/resources/application-dev.yaml. Keycloak reads
# its own DB credentials from <kc home>/conf/keycloak.conf. Do not add credentials here.
#
# Gotchas handled: G11 (JAVA_HOME must be exported for ./mvnw), G3 (8080 belongs to an
# unrelated server - NoteNode is on 8085), G13 (Keycloak / MinIO are installed but not
# started by default on this machine).
# ---------------------------------------------------------------------------
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="${NOTE_NODE_LOG_DIR:-$REPO_ROOT/logs}"   # 'logs/' is already git-ignored
MINIO_DIR="${MINIO_HOME:-/c/Users/admin/Downloads/minio}"
MINIO_DATA="${MINIO_DATA:-$MINIO_DIR/storage}"
KC_DIR="${KEYCLOAK_HOME:-/c/Users/admin/Downloads/keycloak-26.0.7/keycloak-26.0.7/bin}"
DEV_YAML="$REPO_ROOT/backend/src/main/resources/application-dev.yaml"
BACKEND_PORT="${NOTENODE_SERVER_PORT:-8085}"
JDK_PARENT="${JDK_PARENT:-/c/Program Files/Eclipse Adoptium}"
JDK_GLOB="${JDK_GLOB:-jdk-17*}"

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

start_minio() {
  [ -x "$MINIO_DIR/minio.exe" ] || { say "minio" "SKIP - minio.exe not found in $MINIO_DIR"; return 1; }
  if [ -n "$(port_pid 9000)" ]; then say "minio" "already up (pid $(port_pid 9000))"; return 0; fi
  [ -f "$DEV_YAML" ] || { say "minio" "SKIP - $DEV_YAML missing (cp application-dev.yaml.example)"; return 1; }
  local ak sk
  ak=$(sed -n '/^minio:/,/^notenode:/p' "$DEV_YAML" | sed -n 's/^[[:space:]]*access-key:[[:space:]]*//p')
  sk=$(sed -n '/^minio:/,/^notenode:/p' "$DEV_YAML" | sed -n 's/^[[:space:]]*secret-key:[[:space:]]*//p')
  ( cd "$MINIO_DIR" && MINIO_ROOT_USER="$ak" MINIO_ROOT_PASSWORD="$sk" \
      nohup ./minio.exe server "$MINIO_DATA" > "$LOG_DIR/minio.log" 2>&1 & )
  sleep 6
  if [ -n "$(port_pid 9000)" ]; then say "minio" "up on 9000 (pid $(port_pid 9000))"; else say "minio" "FAILED - see $LOG_DIR/minio.log"; return 1; fi
}

start_keycloak() {
  [ -f "$KC_DIR/kc.bat" ] || { say "keycloak" "SKIP - kc.bat not found in $KC_DIR"; return 1; }
  if [ -n "$(port_pid 8081)" ]; then say "keycloak" "already up (pid $(port_pid 8081))"; return 0; fi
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
  ( cd "$REPO_ROOT/backend" && nohup ./mvnw -o spring-boot:run > "$LOG_DIR/backend.log" 2>&1 & )
  for _ in $(seq 1 40); do
    sleep 3
    [ -n "$(port_pid "$BACKEND_PORT")" ] && { say "backend" "up on $BACKEND_PORT (pid $(port_pid "$BACKEND_PORT"))"; return 0; }
  done
  say "backend" "FAILED - see $LOG_DIR/backend.log"; return 1
}

stop_component() {
  local pid
  case "$1" in
    minio)    pid=$(port_pid 9000);;
    keycloak) pid=$(port_pid 8081);;
    backend)  pid=$(port_pid "$BACKEND_PORT");;
  esac
  if [ -z "$pid" ]; then say "$1" "not running"; return 0; fi
  # Guard: only kill the process we expect on that port, never an unrelated one (G3).
  local name expected
  name=$(proc_name "$pid")
  case "$1" in
    minio)    expected="minio.exe";;
    keycloak) expected="java.exe";;
    backend)  expected="java.exe";;
  esac
  if [ "$name" != "$expected" ]; then
    say "$1" "NOT stopped: pid $pid is $name, expected $expected (a foreign process owns the port)"
    return 1
  fi
  taskkill //PID "$pid" //F > /dev/null 2>&1 && say "$1" "stopped $name (pid $pid)"
}

status() {
  say "postgres"  "$(port_pid 5432  || echo 'DOWN  (start the PostgreSQL 16 service)')"
  say "minio"     "$(port_pid 9000  || echo 'down')"
  say "keycloak"  "$(port_pid 8081  || echo 'down')"
  say "backend"   "$(port_pid "$BACKEND_PORT" || echo 'down')"
  say "vite"      "$(port_pid 5173  || echo 'down (cd frontend/notenode-app && npm run dev)')"
  local foreign; foreign=$(port_pid 8080)
  [ -n "$foreign" ] && say "8080" "held by pid $foreign - NOT NoteNode (gotcha G3), leave it alone"
}

case "${1:-status}" in
  status) status ;;
  logs)   tail -n 25 "$LOG_DIR"/*.log ;;
  start)
    case "${2:-all}" in
      minio)    start_minio ;;
      keycloak) start_keycloak ;;
      backend)  start_backend ;;
      all)      start_minio; start_keycloak; start_backend; status ;;
      *)        echo "unknown component: $2" >&2; exit 2 ;;
    esac ;;
  stop)
    case "${2:-all}" in
      minio|keycloak|backend) stop_component "$2" ;;
      all) stop_component backend; stop_component keycloak; stop_component minio ;;
      *)   echo "unknown component: $2" >&2; exit 2 ;;
    esac ;;
  *) echo "usage: scripts/stack.sh status|logs|start [minio|keycloak|backend|all]|stop [component]" >&2; exit 2 ;;
esac
