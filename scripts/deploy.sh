#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# NoteNode deploy runner -- PLAN B1 of docs/DEPLOY-PLAN.md (row `L11a`)
#
# WHAT THIS SCRIPT IS. The pure-script half of the owner's requirement, verbatim 2026-11-11: "no docker
# desktop nanny pure scripts". Every act here is a command line in this repository: no desktop app, no
# sign-in, no updater, no GUI-only step, no named pipe, no host networking, no privileged container.
#
# WHAT IT NEVER DOES. 0 install, 0 pull of its own choosing (scripts/preflight.sh refuses an absent image
# unless the owner wrote ALLOW_PULL=1 in his git-ignored deploy/.env), 0 credential printed, 0 credential
# placed on a command line, 0 read of backend/src/main/resources/application-dev.yaml, 0 `psql`, 0 SQL
# applied, 0 database read, 0 volume removed, 0 process killed other than by asking the compose tool to
# stop the services this stack declared, 0 restart of the native stack (scripts/stack.sh stays the only
# thing that touches it, and scripts/preflight.sh refuses while a native holder stands on a port).
#
# NO RUNTIME IS NAMED IN THIS BODY. Owner requirement: "I don't want to hardcode things for either docker
# or podman". This script never types `docker run` or `podman run`. It asks scripts/preflight.sh --resolve
# for the tool, the compose command and the side of the WSL border they live on, and it refuses when the
# answer is a refusal.
#
# Usage (from the repository root):
#   scripts/deploy.sh preflight     the named-reason report only
#   scripts/deploy.sh status        the resolved plan + who holds each port (read-only)
#   scripts/deploy.sh up            compose up -d for the two B1 services, after preflight passes
#   scripts/deploy.sh down          compose down, and BOTH named volumes are left in place
#   scripts/deploy.sh seed          PRINTS the SQL commands the owner runs; runs none of them
#   scripts/deploy.sh help
#
# The arguments passed to the compose command are literals written below. Nothing read from deploy/.env is
# ever placed on a command line: the compose tool reads that file itself, through --env-file.
#
# Gotchas honoured: G3 (8080 foreign, untouched), G13 (the native stack is up and stays up unless the owner
# stops it), G22 (an archive version a pinned major cannot read -- scripts/deploy.sh seed names it rather
# than letting it arrive as a restore error).
# ---------------------------------------------------------------------------
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="deploy/compose.yaml"     # written relative to the repo root, so it is valid on both sides
ENV_FILE="deploy/.env"
SERVICES="postgres silo"               # B1 only. B2 adds the backend; B3 is Keycloak and is last.

say() { printf '%-12s %s\n' "$1" "$2"; }

usage() { sed -n '3,40p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; }

case "${1:-help}" in
  help|--help|-h) usage; exit 0 ;;
esac

# --- every act starts with the refusal list ----------------------------------

resolve() {
  local out rc
  out="$(bash "$REPO_ROOT/scripts/preflight.sh" --resolve 2>&1)"
  rc=$?
  if [ "$rc" -ne 0 ]; then
    printf '%s\n' "$out"
    say "deploy" "REFUSED - preflight named the reasons above, and 0 act of this script was taken"
    exit 1
  fi
  TOOL="$(sed -n 's/^TOOL=//p' <<<"$out")"
  RUNNER="$(sed -n 's/^RUNNER=//p' <<<"$out")"
  COMPOSE_CMD="$(sed -n 's/^COMPOSE_CMD=//p' <<<"$out")"
  REPO_IN_RUNNER="$(sed -n 's/^REPO_PATH_IN_RUNNER=//p' <<<"$out")"
  say "tool" "$TOOL on $RUNNER"
  say "compose" "$COMPOSE_CMD"
  [ "$RUNNER" = host ] || say "runner path" "$REPO_IN_RUNNER"
}

# Hand a compose act to the side the tool lives on.
#
# Two facts this shape exists for, both measured on this machine 2026-11-12:
#   * MSYS2 has no `wslpath` on this shell (`command -v wslpath` -> NOT FOUND), so the repository path on
#     the distro side is produced by scripts/preflight.sh's /c/... -> /mnt/c/... rule.
#   * Passing a path that STARTS with a slash as its own argument to `wsl.exe` from this shell gets
#     rewritten by MSYS (a probe of `wsl.exe -d Ubuntu -- bash /mnt/c/...` arrived as
#     `C:/Program Files/Git/mnt/c/...`). It is safe when the path sits INSIDE a single quoted command
#     string, which is the shape below: one argument, starting with `cd `.
run_compose() {
  local args="$*" a q=""
  local -a cmd extra
  read -ra cmd <<< "$COMPOSE_CMD"
  read -ra extra <<< "$args"
  if [ "$RUNNER" = host ]; then
    ( cd "$REPO_ROOT" && "${cmd[@]}" "${extra[@]}" )
  else
    for a in "$@"; do q="$q '$a'"; done
    wsl.exe -d "${RUNNER#wsl:}" -- sh -c "cd '$REPO_IN_RUNNER' && $COMPOSE_CMD$q" < /dev/null | tr -d '\r'
  fi
}

port_pid() {
  local p
  p=$(netstat -ano 2>/dev/null | grep -i LISTENING | grep -E "[:.]$1\b" | head -1 | awk '{print $5}')
  [ -n "$p" ] && { echo "$p"; return 0; }
  return 1
}

env_val() {
  [ -f "$REPO_ROOT/$ENV_FILE" ] || { echo ""; return 0; }
  sed -n "s/^[[:space:]]*${1}[[:space:]]*=[[:space:]]*//p" "$REPO_ROOT/$ENV_FILE" | tail -1
}

case "${1:-help}" in

  preflight)
    bash "$REPO_ROOT/scripts/preflight.sh"
    exit $?
    ;;

  status)
    resolve
    dbp="$(env_val NOTENODE_DB_PORT)"; dbp="${dbp:-5432}"
    sp="$(env_val SILO_PORT)";         sp="${sp:-9000}"
    say "port $dbp" "$(port_pid "$dbp" || echo 'free')"
    say "port $sp"  "$(port_pid "$sp"  || echo 'free')"
    say "volumes" "notenode_db_data and notenode_objects are declared in $COMPOSE_FILE and are never removed by any script here"
    echo
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" ps
    ;;

  up)
    resolve
    say "up" "compose up -d for: $SERVICES"
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d $SERVICES
    rc=$?
    echo
    say "exit" "$rc"
    say "next" "the database this stack boots is EMPTY: seeding it is the owner's hand -- scripts/deploy.sh seed prints the commands and runs none of them"
    say "native" "the live stack was not touched: scripts/stack.sh status still answers for postgres / silo / keycloak / backend / vite"
    exit $rc
    ;;

  down)
    case "${2:-}" in
      -v|--volumes|--rmi|--remove-orphans|*-v*)
        echo "REFUSED: '$2' removes data or images. House rule: soft delete only, never purge, and 0 file or volume is deleted from this repository by any script. The named volumes notenode_db_data and notenode_objects stay exactly where they are." >&2
        exit 2 ;;
    esac
    resolve
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" down
    rc=$?
    echo
    say "exit" "$rc"
    say "left" "volumes notenode_db_data and notenode_objects are STILL PRESENT. Removing one is the owner's act"
    exit $rc
    ;;

  seed)
    # PRINT ONLY. This half never runs: `psql` is not even on this shell's PATH (measured 2026-11-12:
    # psql, pg_dump and pg_restore all NOT FOUND; the binaries live in 'C:/Program Files/PostgreSQL/16/bin').
    echo "SEED -- the commands below are TEXT. Every one of them is the owner's hand, his psql, his database."
    echo "They are the order setup/sql/script.bat already writes, with the container's published port in place of 5432."
    echo
    echo "  0. The gate the file itself refuses on:"
    echo "       setup/sql/script.bat exits 1 with 'ERROR: NOTENODE_DB_PASSWORD is not set' when that name is"
    echo "       empty, and again for NOTENODE_APP_DB_PASSWORD before appRole.SQL. No default credential exists."
    echo
    dbp="$(env_val NOTENODE_DB_PORT)"; dbp="${dbp:-5432}"
    echo "  1. The build chain, in the order its own file writes it (run from setup/sql, against the published port $dbp):"
    echo "       psql -U postgres -h localhost -p $dbp -c \"create database notenode;\""
    echo "       psql -U postgres -h localhost -p $dbp -d notenode -f createSchema.SQL"
    echo "       psql -U postgres -h localhost -p $dbp -d notenode -v notenode_password=\"%NOTENODE_DB_PASSWORD%\" -f user.SQL"
    echo "       psql -U postgres -h localhost -p $dbp -d notenode -f attachmentsSchema.SQL"
    echo "     then the p5_18, p5_19, p5_20, p5_21, p5_22, p5_17, p5_23, p5_26, p5_24, p5_27, p5_28, p5_29 lines,"
    echo "     then the tag chain p8_30 -> p8_31 -> p8_32 -> p8_33 -> p8_34, then appRole.SQL (its own header says"
    echo "     it is LAST because it grants table by table, so all nine tables must already exist), then"
    echo "     attachmentActiveFlag.SQL. Read setup/sql/script.bat: its comments carry the reason each line sits"
    echo "     where it sits, and several files say plainly that on an EXISTING database they are run once alone."
    echo
    echo "  2. The second role, and the second secret it is. appRole.SQL reads the variable name and never a"
    echo "     value; docs/SECRETS.md (86 lines) is the owner's pen, not this script. As it stands, a second run"
    echo "     of appRole.SQL is a PASSWORD ROTATION -- the file says so in its own words."
    echo
    echo "  3. VERSION, BEFORE ANY RESTORE (gotcha G22). setup/README.md:69-77 records that the four 14 May files"
    echo "     in setup/dumps/ were written by pg_dump 17.5 / archive version 1.16 and that 16.x tools refuse them"
    echo "     ('unsupported version (1.16) in file header'). This stack pins postgres:16 -- the owner's word, and"
    echo "     setup/docker/postgresql.dockerfile:2. So: no 1.16 archive goes into this container. The dump this"
    echo "     machine made on 2026-11-12 measures Dump Version 1.15-0, dumped from and by 16.8 -- and the 14 May"
    echo "     files remain UNOPENED on the owner's word (docs/P8-PLAN.md section 113)."
    echo
    echo "  4. What a freshly seeded container does NOT carry: the scratch rows the harness needs. exportZip.spec.ts"
    echo "     and uiRead.spec.ts REQUIRE live rows (their requireLiveScratch rule creates nothing), so on an empty"
    echo "     database those two spec files go RED for missing data, which reads like an app failure and is not one"
    echo "     (docs/DEPLOY-PLAN.md section 5, row 2)."
    echo
    say "ran" "0 psql, 0 SQL, 0 database read, 0 container touched by this script"
    ;;

  *)
    echo "usage: scripts/deploy.sh preflight|status|up|down|seed|help" >&2
    echo "and 'down -v' is refused by design: nothing in this repository removes a volume" >&2
    exit 2
    ;;
esac
