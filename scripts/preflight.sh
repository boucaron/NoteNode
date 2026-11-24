#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# NoteNode deploy preflight -- PLAN B1 of docs/DEPLOY-PLAN.md (row `L11a`)
#
# WHAT THIS SCRIPT DOES. It reads the machine and reads deploy/.env, and it REFUSES WITH A NAMED REASON
# for every thing it cannot answer. That is the house habit of scripts/stack.sh:78 ("SKIP - silo.exe not
# found in ...") and of setup/sql/script.bat's guard ("ERROR: NOTENODE_DB_PASSWORD is not set"), written
# for the container row. A refusal here costs 0 retry and 0 cleanup, because nothing was started.
#
# WHAT IT NEVER DOES. 0 container start, 0 container stop, 0 image pull, 0 network fetch, 0 volume created
# or removed, 0 database read, 0 psql, 0 SQL applied, 0 process killed, 0 restart, 0 file written, 0 install.
# It never prints a credential: a value is read only to answer "is this line empty", and only the NAME is
# ever printed. It never invokes a tool subcommand that could fetch -- the compose probe is a list of
# `command -v` lookups and CLI-plugin path lookups, because podman's own compose lookup resolves a provider
# and choosing a provider is not this script's act.
#
# RUN IT FROM THE REPOSITORY SHELL (MSYS2 / MINGW64), not from inside a distro. Two of its reads are Windows
# reads -- `netstat -ano` for who holds a port and `tasklist` for that pid's process name -- the same two
# reads scripts/stack.sh:65-72 uses. The container runtime on this machine lives on the other side of
# `wsl.exe` (podman 5.7.0 in the Ubuntu distro), so the tool probe crosses that border and reports which
# side it found the tool on.
#
# Gotchas honoured: G3 (8080 belongs to an unrelated server -- reported, never touched), G11 (JAVA_HOME is
# not this script's business and it sets none), G13 (the live stack is up and is not this script's to stop).
#
# Usage (from the repository root):
#   scripts/preflight.sh              the human report: what it found, then every named refusal
#   scripts/preflight.sh --resolve    four machine-readable lines, printed only when nothing was refused
#   scripts/preflight.sh --help
#
# Exit codes: 0 nothing refused, 1 refused (reasons printed numbered), 2 bad call.
# ---------------------------------------------------------------------------
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$REPO_ROOT/deploy/compose.yaml"
ENV_FILE="$REPO_ROOT/deploy/.env"
ENV_EXAMPLE="$REPO_ROOT/deploy/.env.example"

MODE="report"
case "${1:-}" in
  "")        MODE="report" ;;
  --resolve) MODE="resolve" ;;
  --help|-h) sed -n '3,32p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
  *) echo "usage: scripts/preflight.sh [--resolve | --help]" >&2; exit 2 ;;
esac

REFUSALS=()
NOTES=()
TOOL=""        # the tool NAME that answered (podman, docker, or the owner's override)
TOOL_PATH=""   # what `command -v` answered, kept for the report only
RUNNER="host"  # host | wsl:<distro>
WSL_TARGET=""
COMPOSE_CMD=""

say()    { printf '%-12s %s\n' "$1" "$2"; }
refuse() { REFUSALS+=("$1"); say "REFUSE" "$1"; }
note()   { NOTES+=("$1"); say "note" "$1"; }

# --- the reads ---------------------------------------------------------------

# Value of one NAME in deploy/.env, last assignment wins. Never printed.
env_val() {
  [ -f "$ENV_FILE" ] || { echo ""; return 0; }
  sed -n "s/^[[:space:]]*${1}[[:space:]]*=[[:space:]]*//p" "$ENV_FILE" | tail -1
}

# Who listens on port $1 (pid); exit 1 when the port is free. Same read as scripts/stack.sh:65-70.
port_pid() {
  local p
  p=$(netstat -ano 2>/dev/null | grep -i LISTENING | grep -E "[:.]$1\b" | head -1 | awk '{print $5}')
  [ -n "$p" ] && { echo "$p"; return 0; }
  return 1
}

proc_name() {
  tasklist //FI "PID eq $1" //FO CSV //NH 2>/dev/null | head -1 | cut -d'"' -f2
}

# `wsl.exe -l -q` answers UTF-16LE (measured 2026-11-12: `wsl.exe -l -v` arrives as UTF-16, one space
# between characters), so the list is converted before it is used.
wsl_distros() {
  command -v wsl.exe > /dev/null 2>&1 || return 0
  wsl.exe -l -q 2>/dev/null | iconv -f UTF-16LE -t UTF-8 2>/dev/null | tr -d '\r' | sed '/^[[:space:]]*$/d'
}

# Run a PROBE on one side of the border. Only probes are ever passed here: command -v, a test, an inspect.
# stdin is closed on every probe on purpose. A first run of this script proved why: a `wsl.exe` probe
# invoked inside a `while read` loop took the loop's remaining input with it, so the second image line was
# never looked at. Every probe is a one-shot question and gets a closed stdin.
probe() {
  local where="$1" cmd="$2"
  if [ "$where" = host ]; then
    bash -c "$cmd" 2>/dev/null < /dev/null
  else
    wsl.exe -d "${where#wsl:}" -- sh -c "$cmd" 2>/dev/null < /dev/null | tr -d '\r'
  fi
}

# The repository path as the distro sees it. MSYS2 has no `wslpath` on this shell (measured 2026-11-12:
# `command -v wslpath` -> NOT_FOUND), so /c/... becomes /mnt/c/... by the rule WSL documents.
repo_path_in_runner() {
  [ "$RUNNER" = host ] && { echo "$REPO_ROOT"; return 0; }
  echo "$REPO_ROOT" | sed 's#^/\([a-zA-Z]\)/#/mnt/\1/#'
}

check_image() {
  local ref="$1" found
  found=$(probe "$RUNNER" "$TOOL image inspect \"$ref\" > /dev/null 2>&1 && echo present")
  if [ "$found" = present ]; then
    say "image" "$ref is in $RUNNER's local store"
  elif [ "$ALLOW_PULL" = 1 ]; then
    note "image '$ref' is not in the local store and ALLOW_PULL=1 in deploy/.env records your word for the fetch the run will make"
  else
    refuse "image '$ref' is not in $RUNNER's local store and ALLOW_PULL is not 1 -- a fetch is the owner's act, per act (docs/DEPLOY-PLAN.md section 7: pin by tag now, and 0 fetch was made from this repository). Pull it on your word, or set ALLOW_PULL=1 in deploy/.env"
  fi
}

# Resolve one `image:` line from deploy/compose.yaml: a plain reference, or `${NAME}` / `${NAME:-default}`.
resolve_image_ref() {
  local raw="$1" name val
  case "$raw" in
    *'${'*)
      name="${raw#*\$\{}"; name="${name%%\}*}"
      val=""
      case "$name" in
        *:-*) val="$(env_val "${name%%:-*}")" ;;
        *:?*) val="$(env_val "${name%%:?*}")" ;;
        *)    val="$(env_val "$name")" ;;
      esac
      if [ -n "$val" ]; then echo "$val"
      elif [ -n "${name#*:-}" ] && [ "$name" != "${name#*:-}" ]; then echo "${name#*:-}"
      else echo ""; fi
      ;;
    *) echo "$raw" ;;
  esac
}

detect_tool_in() {   # $1 = host | wsl:<distro> ; sets TOOL, TOOL_PATH, RUNNER, WSL_TARGET
  local where="$1" c found list
  if [ -n "$OVERRIDE" ]; then list="$OVERRIDE"; else list="podman docker"; fi
  for c in $list; do
    found=$(probe "$where" "command -v $c")
    if [ -n "$found" ]; then
      TOOL="$c"; TOOL_PATH="$found"; RUNNER="$where"
      [ "$where" = host ] || WSL_TARGET="${where#wsl:}"
      return 0
    fi
  done
  return 1
}

resolve_compose_cmd() {   # needs TOOL and RUNNER already resolved
  local cm c p
  cm="$(env_val COMPOSE_CMD)"
  if [ -n "$cm" ]; then
    if [ -n "$(probe "$RUNNER" "command -v ${cm%% *}")" ]; then
      COMPOSE_CMD="$cm"; say "compose" "COMPOSE_CMD taken from deploy/.env"
    else
      refuse "COMPOSE_CMD in deploy/.env names '$cm', and that command was not found on $RUNNER"
    fi
    return 0
  fi
  for c in "${TOOL}-compose" docker-compose podman-compose; do
    if [ -n "$(probe "$RUNNER" "command -v $c")" ]; then COMPOSE_CMD="$c"; break; fi
  done
  if [ -z "$COMPOSE_CMD" ]; then
    for p in "$HOME/.docker/cli-plugins/docker-compose" /usr/libexec/docker/cli-plugins/docker-compose \
             /usr/lib/docker/cli-plugins/docker-compose /usr/local/lib/docker/cli-plugins/docker-compose; do
      if [ -n "$(probe "$RUNNER" "[ -x \"$p\" ] && echo yes")" ]; then
        COMPOSE_CMD="$TOOL compose"; note "compose provider found as a CLI plugin at $p"; break
      fi
    done
  fi
  if [ -z "$COMPOSE_CMD" ]; then
    refuse "no compose provider found on $RUNNER: probed 'command -v' for ${TOOL}-compose, docker-compose and podman-compose, plus the four docker CLI-plugin paths. deploy/compose.yaml is a Compose Spec file and nothing on this side can read it. Installing a provider is the owner's act, and 0 package availability has been verified from this repository -- so no install line is printed here either"
  else
    say "compose" "$COMPOSE_CMD"
  fi
}

# --- 1. the files this row is built from -------------------------------------

[ -f "$COMPOSE_FILE" ]  || refuse "deploy/compose.yaml not found next to this script (the plan writes it; nothing is invented in its place)"
[ -f "$ENV_EXAMPLE" ]   || refuse "deploy/.env.example not found (it is the tracked template; deploy/.env is its git-ignored copy)"

# --- 2. the env file, and what it must not leave empty -----------------------

if [ ! -f "$ENV_FILE" ]; then
  refuse "deploy/.env is missing -- copy the template (cp deploy/.env.example deploy/.env) and fill its credential lines at your hand; the template holds no value on purpose"
else
  # KC_DB_PASSWORD joins this loop 2026-11-21 (ASK 232, owner's word "Yes add those"). Before this
  # line the name was checked only by deploy/compose.yaml's own :? refusal, i.e. at bring-up, after
  # images and doors had already been probed; here it is caught before 0 thing is started.
  for v in POSTGRES_ADMIN_PASSWORD MINIO_ROOT_USER MINIO_ROOT_PASSWORD KC_DB_PASSWORD; do
    val="$(env_val "$v")"
    [ -n "$val" ] || refuse "$v is empty in deploy/.env -- no credential is defaulted and none is invented; deploy/compose.yaml carries the same refusal as \${$v:?...}"
    case "$val" in
      \<*\>*|*fill*) refuse "$v in deploy/.env still looks like a placeholder -- a half-filled credential boots a stack that answers with a public default" ;;
    esac
  done
  # Names the seed commands need. Not a container value, so an empty one is a note and not a refusal.
  for v in NOTENODE_DB_PASSWORD NOTENODE_APP_DB_PASSWORD; do
    [ -n "$(env_val "$v")" ] || note "$v is empty in deploy/.env -- scripts/deploy.sh seed only PRINTS the SQL commands that need it, and those commands refuse at your hand until it is filled"
  done
  # KC_PUBLIC_HOST LOSES ITS COMPOSE DEFAULT 2026-11-24, ON THE OWNER'S WORD VERBATIM "fix it" (the ASK that read
  # docs/DEPLOY-PLAN.md section 8 row 1; the hand-off was that file's section 12 and its landing is section 13).
  # Until this line deploy/compose.yaml read `${KC_PUBLIC_HOST:-172.28.171.126}` on its KC_HOSTNAME line -- WSL's
  # own eth0 address carried as a TRACKED default, which section 7 rule 3 forbids VERBATIM ("0 literal IP") and
  # which compose's own comment above that line had already measured as moving with every WSL restart. The name is
  # required there now, and it is refused here too, so the reason is printed before 0 image is probed and 0 door is
  # checked instead of at bring-up. A refusal and not a note: without this name Keycloak's issuer -- and every
  # token minted under KC_HOSTNAME_STRICT -- has no host to name at all. Re-take the address after any WSL
  # restart, never inherit it:
  #   wsl.exe -d Ubuntu -- bash -c "ip -4 addr show eth0 | awk '/inet /{print \$2}' | cut -d/ -f1"
  [ -n "$(env_val KC_PUBLIC_HOST)" ] || refuse "KC_PUBLIC_HOST is empty or missing in deploy/.env -- deploy/compose.yaml names 0 address for Keycloak's own public host on purpose; type today's WSL eth0 address there (re-take it after any WSL restart, 0 hand inherits it) and expect the iss string of every minted token to change with it"
fi

DB_PORT="$(env_val NOTENODE_DB_PORT)";  DB_PORT="${DB_PORT:-5432}"
SILO_P="$(env_val SILO_PORT)";          SILO_P="${SILO_P:-9000}"
# TWO OF THE FOUR HOST PORTS THIS FILE NOW DECLARES WERE INVISIBLE TO THIS SCRIPT UNTIL THIS LINE. Stated
# rather than left as a silent gap: `deploy/compose.yaml` grew `keycloak_db` and `keycloak` on 2026-11-12
# (107 lines added as 98020d2, then the healthcheck as 33f5154 and the hostname family as 31ad433), and a
# preflight that looks at 2 of 4 published ports cannot honestly answer "the ports are free" for a stack of
# four. The defaults below are the file's own defaults, read the same way the two above are.
KC_P="$(env_val KC_PORT)";              KC_P="${KC_P:-8081}"
KC_DB_P="$(env_val KC_DB_PORT)";        KC_DB_P="${KC_DB_P:-5434}"
# THE FIFTH HOST PORT, ADDED WITH THE FRONTEND HOST (`ASK 207` ruled "1", 2026-11-13). It is read the same way the
# four above are and checked the same way, because a script that knows 4 of 5 published ports can no longer honestly
# answer "the ports are free". THE ONE DIFFERENCE, said out loud: this service stands behind `profiles: ["host"]` in
# `deploy/compose.yaml`, so it is NOT part of the standing four this script guards, and the default here is the
# compose file's own default.
FE_P="$(env_val FRONTEND_HOST_PORT)";   FE_P="${FE_P:-8086}"
# THE SIXTH HOST PORT, ADDED 2026-11-13 ON THE OWNER'S WORD VERBATIM "Fix the door issue": the `ports:` line the
# `backend` service of `deploy/compose.yaml` grew. It is read and checked the same way the five above are, for the
# same honesty reason written twice in this file -- a script that knows 5 of 6 published ports cannot answer "the
# ports are free" for the stack. THE ONE DIFFERENCE, said out loud: like `frontend_host`, this service stands behind
# a profile (`profiles: ["backend"]`), so it is NOT part of the standing four this script guards, and the default
# below is the compose file's own default. 8085 stays out of this list on purpose: 8085 is the NATIVE backend's
# Windows address (ASK 192 shape S4, ASK 208 "do B") and the container's 8085 is container-internal.
BE_P="$(env_val BACKEND_HOST_PORT)";     BE_P="${BE_P:-8087}"
ALLOW_PULL="$(env_val ALLOW_PULL)";     ALLOW_PULL="${ALLOW_PULL:-0}"
OVERRIDE="$(env_val CONTAINER_TOOL)"
WANT_DISTRO="$(env_val WSL_DISTRO)"

for p in "$DB_PORT" "$SILO_P" "$KC_P" "$KC_DB_P" "$FE_P" "$BE_P"; do
  case "$p" in
    ''|*[!0-9]*) refuse "a port value in deploy/.env is not a number ($p) -- docs/DEPLOY-PLAN.md section 7: ports come from .env" ;;
    *) [ "$p" -gt 1024 ] || refuse "port $p is at or below 1024 -- docs/DEPLOY-PLAN.md section 7 forbids it, and forbids --privileged as well" ;;
  esac
done
# THE COLLISION CHECK GREW WITH THE PORT LIST: every pair is asked, not one pair.
PORTS=( "$DB_PORT" "$SILO_P" "$KC_P" "$KC_DB_P" "$FE_P" "$BE_P" )
for i in "${!PORTS[@]}"; do
  for j in "${!PORTS[@]}"; do
    [ "$i" -lt "$j" ] || continue
    if [ "${PORTS[$i]}" = "${PORTS[$j]}" ]; then
      refuse "two compose services want host port ${PORTS[$i]} -- one of them must move in deploy/.env (the names are NOTENODE_DB_PORT / SILO_PORT / KC_PORT / KC_DB_PORT / FRONTEND_HOST_PORT / BACKEND_HOST_PORT)"
    fi
  done
done

# --- 3. a runtime, on either side of the WSL border --------------------------

if [ -n "$WANT_DISTRO" ]; then
  detect_tool_in "wsl:$WANT_DISTRO" && note "tool found in the distro named in deploy/.env (WSL_DISTRO=$WANT_DISTRO)"
fi
[ -n "$TOOL" ] || detect_tool_in host
if [ -z "$TOOL" ] && [ -z "$WANT_DISTRO" ]; then
  if command -v wsl.exe > /dev/null 2>&1; then
    for d in $(wsl_distros); do
      if detect_tool_in "wsl:$d"; then
        say "runtime" "found inside the distro '$d' -- the compose run happens there, not on this shell"
        break
      fi
    done
  else
    note "wsl.exe is not on PATH, so no distro was searched"
  fi
fi

if [ -z "$TOOL" ]; then
  refuse "no container runtime found: CONTAINER_TOOL was empty, 'command -v podman' and 'command -v docker' answered nothing on this shell, and the same two probes answered nothing in every distro 'wsl.exe -l -q' named (docs/DEPLOY-PLAN.md section 6 blocker 1). An install is the owner's act and this script installs nothing"
else
  say "runtime" "$TOOL on $RUNNER ($TOOL_PATH)"
fi

# --- 4. a compose provider ---------------------------------------------------

[ -n "$TOOL" ] && resolve_compose_cmd

# --- 5. the images this stack would use, read from the compose file itself ----

if [ -n "$TOOL" ]; then
  while IFS= read -r line; do
    ref="$(resolve_image_ref "$line")"
    if [ -z "$ref" ]; then
      note "image reference '$line' has no value: its \${...} name is empty in deploy/.env and it carries no default"
      continue
    fi
    check_image "$ref"
  done < <(grep -E '^[[:space:]]*image:' "$COMPOSE_FILE" 2>/dev/null | sed 's/^[[:space:]]*image:[[:space:]]*//' | tr -d '\r')
fi

# --- 6. the ports, and who already holds them --------------------------------

# Is host port $1 published by THIS STACK'S OWN container? If yes the holder is not a foreign process
# and the port line is a NOTE, not a refusal.
#
# WHY THIS FUNCTION EXISTS -- A BUG OF THIS SCRIPT'S OWN, FOUND AT THE FIRST BRING-UP 2026-11-12. After
# `scripts/deploy.sh up` brought postgres + silo up on the spare ports 5433 / 9100, `scripts/deploy.sh
# status` REFUSED with 2 named reasons naming pid 13348 `wslrelay.exe` on 5433 and on 9100: WSL's own
# port relay for the containers it just started. A guard that refuses its own stack makes status, up AND
# down unusable while the stack is running (every act calls resolve(), which calls this script). The fix
# asks the runtime who publishes the port and only refuses when the answer is not this project.
own_container_for_port() {   # $1 host port; prints the container name when the holder is this stack
  local p="$1" out
  [ -n "$TOOL" ] || return 1
  out="$(probe "$RUNNER" "$TOOL ps --format '{{.Names}} {{.Ports}}'")"
  out="$(awk -v p="$p" '$0 ~ (":" p "->") {print $1; exit}' <<< "$out")"
  [ -n "$out" ] && { echo "$out"; return 0; }
  return 1
}

check_port() {   # $1 port, $2 the .env name that moves it, $3 who owns it on this machine
  local p="$1" var="$2" holder="$3" pid name
  if pid=$(port_pid "$p"); then
    if name=$(own_container_for_port "$p"); then
      note "host port $p is published by this stack's OWN container '$name' (Windows-side relay pid $pid, process $(proc_name "$pid")) -- that is this stack running, not a foreign holder; scripts/deploy.sh down stops it and the named volumes stay"
    else
      refuse "host port $p is already held (pid $pid, process $(proc_name "$pid")) -- PLAN B puts the container on the real port, and stopping what holds it is your hand and not this script's ($holder). Or move the container to a spare port by changing $var in deploy/.env"
    fi
  else
    say "port" "$p free"
  fi
}

check_port "$DB_PORT" NOTENODE_DB_PORT "the holder of 5432 is the Windows PostgreSQL 16 service, which scripts/stack.sh:7 deliberately only checks and never manages"
check_port "$SILO_P" SILO_PORT "the holder of 9000 is the native silo.exe this repository's own scripts/stack.sh starts, and 'scripts/stack.sh stop silo' is an act of your hand"
# THE TWO IDENTITY PORTS, asked the same way. 8081 is the one port on this box whose holder CHANGED during
# 2026-11-12: the native Keycloak was stopped at the owner's explicit word (ASK 189 ruled "B") and the
# container now publishes it, which is exactly the case `own_container_for_port` above was written to tell
# apart from a foreign holder.
check_port "$KC_P" KC_PORT "8081 is the address the app's issuer, the realm's redirect URIs and the captured login all use. The native Keycloak is down and only the owner starts it (scripts/stack.sh start keycloak); while the container publishes this port the native one cannot bind it"
check_port "$KC_DB_P" KC_DB_PORT "5434 is the identity database's published port, opened on purpose so a restore can be run from either side; scripts/deploy.sh down stops the container and the volume keycloak_data stays exactly where it is"
# THE FRONTEND HOST'S PORT, asked the same way. When this stack runs it the holder is this project's own container and
# the line is a note; when anything else holds it, that is your machine and this script refuses instead of moving it.
check_port "$FE_P" FRONTEND_HOST_PORT "8086 is the browser address of the host that serves the built dist (deploy/Containerfile.frontend plus deploy/nginx.conf); it stands behind profiles: [host] in deploy/compose.yaml, so nothing in the standing four brings it up, and 0 line of src was needed for it"
# THE APP CONTAINER'S DOOR, asked the same way (the owner's word "Fix the door issue", 13 Nov 2026). The holder here
# is this project's own container whenever the `backend` profile is up, which `own_container_for_port` reports as a
# note; if anything ELSE holds 8087 this script refuses instead of moving it, because moving it is your machine.
# THE MEASURED LIMIT OF THIS PORT, named so a later hand does not guess it: 8087 reaches the app container's API
# (`/check-auth` answers 401 from Windows), and 8087 signs nobody in -- Keycloak answers its login hop with 400
# because the client's single `redirect_uris` row is `http://localhost:8085/*`, and a realm row is the owner's pen.
check_port "$BE_P" BACKEND_HOST_PORT "8087 is the published door of the app container (deploy/compose.yaml backend service, behind profiles: [backend]); 8085 stays the native backend's address and this script never stops a native process"
if pid=$(port_pid 8080); then
  note "8080 is held by pid $pid ($(proc_name "$pid")) -- foreign to NoteNode (gotcha G3), left alone, and not part of this stack"
fi
for p in 8081 8085 5173; do
  if [ "$p" = "$DB_PORT" ] || [ "$p" = "$SILO_P" ] || [ "$p" = "$KC_P" ] || [ "$p" = "$KC_DB_P" ]; then
    note "a compose port in deploy/.env is set to $p, which is what the live $p service answers -- PLAN B's whole reason is that no address moves, so a swap there is a ruling and not a convenience"
  fi
done

# --- 7. the named volumes -----------------------------------------------------

if [ -n "$TOOL" ]; then
  # The compose tool prefixes a named volume with the PROJECT NAME (`name: notenode` in deploy/compose.yaml),
  # which is measured, not assumed: after the first `up` on 2026-11-12, `podman volume ls` answered
  # notenode_notenode_db_data and notenode_notenode_objects. Asking for the bare name alone would have
  # reported "not created yet" about volumes that existed -- so both spellings are asked here.
  # NEW TEXT 13 Nov 2026: `silo_image_data` joins the list because `deploy/compose.yaml` now NAMES the `/data`
  # mount the silo IMAGE declares for itself (the anonymous volume `e81242ef534c...` it created on 2026-11-12 is
  # measured EMPTY: 0 entry, 4.0K). A declared volume this script does not ask about is a volume no report names.
  for v in notenode_db_data notenode_objects keycloak_data silo_image_data; do
    found=""
    for cand in "$v" "notenode_$v"; do
      if [ -n "$(probe "$RUNNER" "$TOOL volume inspect $cand > /dev/null 2>&1 && echo present")" ]; then found="$cand"; break; fi
    done
    if [ -n "$found" ]; then
      say "volume" "$found exists (0 script in this repository removes a volume)"
    else
      say "volume" "$v not created yet (the first up creates it)"
    fi
  done
fi

# --- report -------------------------------------------------------------------

if [ "${#REFUSALS[@]}" -gt 0 ]; then
  echo
  echo "PREFLIGHT REFUSED -- ${#REFUSALS[@]} named reason(s):"
  i=0
  for r in "${REFUSALS[@]}"; do i=$((i+1)); echo "  $i. $r"; done
  if [ "${#NOTES[@]}" -gt 0 ]; then echo "notes:"; for n in "${NOTES[@]}"; do echo "  - $n"; done; fi
  echo "0 container was started, 0 image pulled, 0 file written, 0 process killed, 0 restart by this script."
  exit 1
fi

if [ "$MODE" = resolve ]; then
  echo "TOOL=$TOOL"
  echo "RUNNER=$RUNNER"
  echo "COMPOSE_CMD=$COMPOSE_CMD"
  echo "REPO_PATH_IN_RUNNER=$(repo_path_in_runner)"
  exit 0
fi

echo
echo "PREFLIGHT READY (0 refusal)"
say "tool" "$TOOL on $RUNNER"
say "compose" "$COMPOSE_CMD"
say "runner path" "$(repo_path_in_runner)"
say "env file" "deploy/.env (git-ignored; its values are never printed)"
# THE COUNTS ARE COUNTED OUT OF THE FILE, WHICH IS WHY THEY ARE NOT A NUMBER TO KEEP UP TO DATE. This line
# used to read "(2 services, 2 named volumes)" as a literal while the file declared four and three -- the
# stale read is why it is now derived.
say "compose" "deploy/compose.yaml ($(awk '/^services:/{f=1;next} /^volumes:/{f=0} f && /^  [A-Za-z0-9_-]+:[[:space:]]*$/ {c++} END{print c+0}' "$COMPOSE_FILE" 2>/dev/null | tr -d '\r') services, $(awk '/^volumes:/{f=1;next} f && /^  [A-Za-z0-9_-]+:[[:space:]]*$/ {c++} END{print c+0}' "$COMPOSE_FILE" 2>/dev/null | tr -d '\r') named volumes) -- counted out of the file, 0 number hardcoded"
if [ "${#NOTES[@]}" -gt 0 ]; then echo "notes:"; for n in "${NOTES[@]}"; do echo "  - $n"; done; fi
echo "The next step is scripts/deploy.sh, and it refuses the same ways."
echo "Whose hand acts: the owner's word of 2026-11-12 (verbatim: \"No problem do it, all the deployment stuff, you don't need to ask the permission you do it\") puts the deployment acts on the assistant;"
echo "what stays the owner's alone is unchanged -- every credential, setup/sql and its psql, both LIVE databases, the dump and export of identity data, the login run, starting or stopping a native process, and tags / branches / push."
exit 0
