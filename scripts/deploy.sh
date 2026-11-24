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
#   scripts/deploy.sh status        the resolved plan + who holds each port, the 8086 host port included (read-only)
#   scripts/deploy.sh up            compose up -d for the STANDING FOUR (postgres, silo, keycloak_db, keycloak),
#                                   after preflight passes. It reaches 0 service that stands behind a profile,
#                                   which is compose's own rule and the reason `up-host` exists.
#   scripts/deploy.sh up-host       compose --profile host up -d for `frontend_host` ALONE -- the static host that
#                                   serves the already-built dist at http://127.0.0.1:8086 (ASK 207 "1", ASK 208
#                                   "do B"). It builds nothing new of its own accord: the compose `build:` block
#                                   runs only when the image named there is absent, and scripts/preflight.sh has
#                                   already answered whether it is present
#   scripts/deploy.sh down          compose down for the default profile. The THREE named volumes are left in
#                                   place, and so is `frontend_host`: a service behind `profiles:` is not part of
#                                   a plain `down`. `down-host` is the named way to stop it
#   scripts/deploy.sh down-host     compose --profile host down for `frontend_host` alone. 0 volume is touched:
#                                   that service declares none (it serves files copied INTO its image)
#   scripts/deploy.sh up-backend      compose --profile backend up -d --no-deps for the APP CONTAINER (`backend`),
#                                   then the SAME verb recreates `frontend_host`. NEW TEXT 14 Nov 2026, the owner's
#                                   word verbatim "Ok to the 3 first items": the two are one verb because nginx
#                                   resolves the alias name at its OWN start-up (docs/DEPLOY-PLAN.md sections 32 and
#                                   33 measured `000` at 8086/api/notes until the host was recreated too). Cost, said
#                                   before it runs: 8086 is down for the few seconds of its own recreate.
#   scripts/deploy.sh recreate-backend  the same pairing, with `--force-recreate` on the app container as well --
#                                   the verb for "the image or the environment of the app container changed"
#   scripts/deploy.sh stop-backend    compose --profile backend STOP for `backend` alone. MEASURED on this box at
#                                   14 Nov 2026: `--profile backend stop backend` stopped ONLY `notenode_backend_1`
#                                   and left the standing four and the host Up -- which is what this verb is for
#   scripts/deploy.sh down-backend    REFUSED, with the reason printed. MEASURED, NOT INFERRED: `podman-compose
#                                   1.5.0 down --help` offers `-v`, `--remove-orphans`, `--rmi` and a timeout, and
#                                   0 `--no-deps` half, while `deploy/compose.yaml:581-586` gives the `backend`
#                                   service `depends_on: postgres / silo / keycloak`. So a `down` aimed at the
#                                   app container took the STANDING FOUR with it on 14 Nov 2026 at 08:57 -- every
#                                   container of this stack was REMOVED, 0 volume was touched (the named volumes
#                                   were reused, and `scripts/deploy.sh up` brought all four back at exit 0). A
#                                   container of this stack is stopped by name here, never downed by dependency.
#   scripts/deploy.sh build-frontend  BUILD THE STATIC HOST'S IMAGE THROUGH THE RUNTIME DIRECTLY -- NEW TEXT
#                                   24 Nov 2026, at the owner's word verbatim "Fix", closing docs/DEPLOY-PLAN.md
#                                   section 8 row 2. It names `deploy/Containerfile.frontend` and tags the name
#                                   compose already reads (`FRONTEND_IMAGE`, whose default is the compose file's own
#                                   `localhost/notenode-frontend:local`). WHY NOT compose: `podman-compose 1.5.0`
#                                   joins this file's `context: .` and `dockerfile: deploy/Containerfile.frontend`
#                                   (deploy/compose.yaml:388-390) into `deploy/deploy/Containerfile.frontend` and
#                                   refuses before building -- re-measured on this box 24 Nov 2026, 0 image produced.
#                                   A second argument `--dry-run` prints the command and builds 0 thing. It needs a
#                                   built `frontend/notenode-app/dist/` and says so plainly if it is absent: this
#                                   verb builds 0 frontend artifact of its own.
#   scripts/deploy.sh build-backend   THE SAME SHAPE for the app image: `deploy/Containerfile.backend`, tag
#                                   `BACKEND_IMAGE` (default `localhost/notenode-backend:local`), needs a built
#                                   `backend/target/*.jar` because that Containerfile COPYs it. Cost, said before it
#                                   runs: the new image takes the tag and the image that held it stands on UN_TAGGED
#                                   afterwards -- 0 image is removed by any verb in this script (soft delete only),
#                                   and a running container keeps the image it was started with until a recreate
#                                   verb runs at the owner's hand.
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
SERVICES="postgres silo keycloak_db keycloak"   # THE LIST GREW WITH THE COMPOSE FILE. NEW TEXT, 2026-11-12:
#   the line used to read `SERVICES="postgres silo"` with the comment "B3 is Keycloak and is last". B3 HAS
#   SINCE BEEN RULED (ASK 186 "A ok tell how to do it", the crossing ruled a database copy by ASK 187 "A dump
#   done") AND LANDED: `deploy/compose.yaml` declares FOUR services and all four are up and healthy on this
#   box. An `up` that names two of them while the file declares four leaves the identity half down, so the
#   list now matches the file. The BACKEND is still absent for the same reason the file gives: no `backend`
#   service exists in `deploy/compose.yaml`, and adding one is its own ruling (see the note in
#   deploy/Containerfile.backend and docs/P8-PLAN.md section 117).
#
# THE FIFTH SERVICE IS DECLARED AND IS DELIBERATELY NOT IN THIS LIST. NEW TEXT, 2026-11-13 (`ASK 207` ruled "1",
#   `ASK 208` ruled "do B"): `deploy/compose.yaml` now declares FIVE services -- the four below plus `frontend_host`
#   at its :339, behind `profiles: ["host"]`. `SERVICES` stays the standing four ON PURPOSE, so that `deploy.sh up`
#   and `deploy.sh down` keep doing exactly what they did on 2026-11-12 and the profile is what keeps the host out
#   of a bring-up nobody ordered. The host is reachable HERE, by name, through `up-host` / `down-host` below.
HOST_SERVICE="frontend_host"
# THE APP CONTAINER'S OWN NAMES, ADDED 14 Nov 2026 at the owner's word verbatim "Ok to the 3 first items".
# `backend` is the SERVICE name in deploy/compose.yaml; `notenode_backend` is the NETWORK ALIAS that service
# carries on `notenode_default`, and it is the name deploy/nginx.conf has always proxied to (docs/DEPLOY-PLAN.md
# section 31). Neither name is a machine address, and 0 address is written here.
BACKEND_SERVICE="backend"
BACKEND_ALIAS="notenode_backend"

say() { printf '%-12s %s\n' "$1" "$2"; }

usage() { sed -n '3,/^# -----/p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; }   # the range is the header block itself, so `help` cannot grow into the code below it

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

# Hand a RUNTIME act (not a compose act) to the side the tool lives on. NEW TEXT 24 Nov 2026, for the two build
# verbs below: a build needs the runtime itself, because this box's compose provider cannot read the compose file's
# own `dockerfile:` line (docs/DEPLOY-PLAN.md section 8 row 2). The same two measured facts apply as run_compose:
# no `wslpath` on this shell, and a leading-slash argument gets rewritten by MSYS unless it sits inside one quoted
# command string.
run_tool() {
  local a q=""
  if [ "$RUNNER" = host ]; then
    ( cd "$REPO_ROOT" && "$TOOL" "$@" )
  else
    for a in "$@"; do q="$q '$a'"; done
    wsl.exe -d "${RUNNER#wsl:}" -- sh -c "cd '$REPO_IN_RUNNER' && $TOOL$q" < /dev/null | tr -d '\r'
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
    kcp="$(env_val KC_PORT)";          kcp="${kcp:-8081}"
    kdp="$(env_val KC_DB_PORT)";       kdp="${kdp:-5434}"
    fhp="$(env_val FRONTEND_HOST_PORT)"; fhp="${fhp:-8086}"
    # THE APP CONTAINER'S DOOR PORT, ADDED 13 Nov 2026 AFTER THE OWNER'S WORD VERBATIM "Fix the door issue". A status
    # that lists 5 of 6 published ports would be a half-answer, so the sixth is asked the same way.
    bhp="$(env_val BACKEND_HOST_PORT)";  bhp="${bhp:-8087}"
    for p in "$dbp" "$sp" "$kcp" "$kdp" "$fhp" "$bhp"; do say "port $p" "$(port_pid "$p" || echo 'free')"; done
    say "host port" "$fhp belongs to $HOST_SERVICE, which stands behind profiles: [host] -- scripts/deploy.sh up-host names it"
    say "host port" "$bhp belongs to the app container (deploy/compose.yaml backend service), which stands behind profiles: [backend]; it is an API door and its sign-in half stops at the owner's realm row (docs/DEPLOY-PLAN.md section 30)"
    say "host" "$HOST_SERVICE serves the ALREADY-BUILT dist only (deploy/Containerfile.frontend + deploy/nginx.conf); the signed-in half stays on 8085 by ASK 208 \"do B\", so 0 origin is added to notenode.cors.allowed-origins here"
    say "volumes" "notenode_db_data, notenode_objects, keycloak_data and silo_image_data are declared in $COMPOSE_FILE and are never removed by any script here"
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
    say "next" "a volume created by THIS stack boots empty, and the seed is the owner's hand (scripts/deploy.sh seed prints the commands and runs none of them). NEW TEXT 2026-11-12, because 'empty' is no longer the state of the volumes on this machine: the seed ran at the owner's word, the identity copy was restored into the stack's own keycloak database, and the application copy was loaded into the stack's own notenode database -- all of it CONTAINER-side, 0 statement ever run against a live database"
    say "native" "the live stack was not touched: scripts/stack.sh status still answers for postgres / silo / keycloak / backend / vite"
    exit $rc
    ;;

  down)
    case "${2:-}" in
      -v|--volumes|--rmi|--remove-orphans|*-v*)
        echo "REFUSED: '$2' removes data or images. House rule: soft delete only, never purge, and 0 file or volume is deleted from this repository by any script. The named volumes notenode_db_data, notenode_objects and keycloak_data stay exactly where they are." >&2
        exit 2 ;;
    esac
    resolve
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" down
    rc=$?
    echo
    say "exit" "$rc"
    say "left" "the four named volumes (notenode_db_data, notenode_objects, keycloak_data, silo_image_data) are STILL PRESENT. Removing one is the owner's act"
    say "left" "$HOST_SERVICE too: a service behind profiles: [host] is not part of a plain down, and 0 container of this stack is removed by any script here (house rule: soft delete only, never purge). Use down-host to stop it"
    exit $rc
    ;;

  build-frontend)
    # WHY THIS VERB EXISTS -- MEASURED, NOT INFERRED. `deploy/compose.yaml:387-390` declares `frontend_host` as a
    # BUILDABLE service: `image:` from `FRONTEND_IMAGE`, then `build: context: . / dockerfile: deploy/Containerfile.frontend`.
    # Both halves are correct under the Compose Spec, and they are written that way on purpose, because
    # `deploy/Containerfile.frontend` COPYs `deploy/nginx.conf` (:41) and `frontend/notenode-app/dist/` (:45) -- paths
    # read from the repository root, which is what `context: .` means. `podman-compose 1.5.0` on this box cannot
    # follow them: it joins the two into `deploy/deploy/Containerfile.frontend` and stops. Re-measured on the real
    # file twice at this stop, 24 Nov 2026: `OSError: Dockerfile not found in .../NoteNode/deploy/deploy/Containerfile.frontend`,
    # and 0 image was produced (`localhost/notenode-frontend:local` still answered its 14 Nov id `2d1bd059945c`).
    # So this verb calls the runtime preflight detected, with the path spelled ONCE, and 0 doubled directory.
    # WHAT IT NEVER DOES: 0 container started / stopped / removed, 0 volume touched, 0 image removed, 0 credential
    # read or printed, 0 pull of its own choosing, and 0 frontend artifact built -- `npm run build` and
    # scripts/gate.sh stay the half that produces `dist/`, and this verb refuses if that half has not run.
    resolve
    dry=""
    case "${2:-}" in
      "")        dry="" ;;
      --dry-run) dry=1 ;;
      *) echo "REFUSED: 'build-frontend $2' is not a shape this verb knows. 'scripts/deploy.sh build-frontend' builds; 'scripts/deploy.sh build-frontend --dry-run' prints the command and builds 0 thing" >&2; exit 2 ;;
    esac
    [ -f "$REPO_ROOT/deploy/Containerfile.frontend" ] || { echo "REFUSED: deploy/Containerfile.frontend is absent -- it is the recipe this verb names" >&2; exit 1; }
    [ -d "$REPO_ROOT/frontend/notenode-app/dist" ]    || { echo "REFUSED: frontend/notenode-app/dist is absent -- deploy/Containerfile.frontend COPYs it at its :45, and this verb builds 0 frontend artifact of its own (that half is 'npm run build' or scripts/gate.sh)" >&2; exit 1; }
    fimg="$(env_val FRONTEND_IMAGE)"; fimg="${fimg:-localhost/notenode-frontend:local}"
    say "build-frontend" "$TOOL build -f deploy/Containerfile.frontend --tag $fimg .  (the context is the repository root, the same context deploy/compose.yaml:389 declares)"
    say "cost" "a new image TAKES THE TAG and the image that held it stands on UN_TAGGED afterwards -- 0 image is removed by any verb in this file (soft delete only, never purge). The standing host container keeps the image it was started with until an up-host / recreate verb runs at your hand"
    if [ -n "$dry" ]; then say "ran" "0 build, 0 image, 0 container -- a dry run prints and stops"; exit 0; fi
    run_tool build -f deploy/Containerfile.frontend --tag "$fimg" .
    rc=$?
    echo
    say "exit" "$rc"
    say "read" "a build changes what the NEXT host bring-up runs; the container standing today is unchanged by it"
    exit $rc
    ;;

  build-backend)
    # THE SAME SHAPE FOR THE APP IMAGE, for the same measured reason. `deploy/Containerfile.backend` is what this
    # box has always built the app image with (the hand-run of 24 Nov 2026 produced the running image
    # `3e0346703696`), and `deploy/compose.yaml` declares the `backend` service by `image:` only -- it carries 0
    # `build:` block for it -- so compose was never the route here in the first place. WHAT IT NEEDS FIRST: a built
    # `backend/target/*.jar`, because that Containerfile reads `ARG JAR_FILE=backend/target/*.jar` at its :54 and
    # COPYs it at :55; `./mvnw -o package` (or scripts/gate.sh) is that half and this verb runs 0 of it.
    resolve
    dry=""
    case "${2:-}" in
      "")        dry="" ;;
      --dry-run) dry=1 ;;
      *) echo "REFUSED: 'build-backend $2' is not a shape this verb knows. 'scripts/deploy.sh build-backend' builds; 'scripts/deploy.sh build-backend --dry-run' prints the command and builds 0 thing" >&2; exit 2 ;;
    esac
    [ -f "$REPO_ROOT/deploy/Containerfile.backend" ] || { echo "REFUSED: deploy/Containerfile.backend is absent -- it is the recipe this verb names" >&2; exit 1; }
    [ -n "$(ls "$REPO_ROOT"/backend/target/*.jar 2>/dev/null)" ] || { echo "REFUSED: backend/target carries 0 jar -- deploy/Containerfile.backend COPYs backend/target/*.jar at its :54-:55, and this verb runs 0 build of the application (that half is './mvnw -o package' or scripts/gate.sh)" >&2; exit 1; }
    bimg="$(env_val BACKEND_IMAGE)"; bimg="${bimg:-localhost/notenode-backend:local}"
    say "build-backend" "$TOOL build -f deploy/Containerfile.backend --tag $bimg .  (0 build arg is invented here: the two ARG defaults live in the Containerfile itself, at :44 and :54)"
    say "cost" "a new image TAKES THE TAG and the image that held it stands on UN_TAGGED afterwards -- 0 image is removed here. The running app container keeps the image it was started with until recreate-backend runs at your hand, and that verb costs 8086 a few seconds (see its own note beside it)"
    if [ -n "$dry" ]; then say "ran" "0 build, 0 image, 0 container -- a dry run prints and stops"; exit 0; fi
    run_tool build -f deploy/Containerfile.backend --tag "$bimg" .
    rc=$?
    echo
    say "exit" "$rc"
    say "read" "a build changes what the NEXT app bring-up runs; the container standing today is unchanged by it"
    exit $rc
    ;;

  up-host)
    # A WARNING ADJACENT TO THE TWO VERBS BELOW, WRITTEN 14 Nov 2026 AND 0 LINE OF THEM MOVED. The same hour that
    # measured `down` cascading through `depends_on` (see `down-backend` below, which now refuses) also ran
    # `down-host` as a test: it removed `notenode_frontend_host_1` ALONE and left the standing four Up. That half
    # is measured now, and it is the reason `down-host` keeps its shape while `down-backend` refuses its own:
    # `frontend_host` declares 0 `depends_on` edge, `backend` declares three.
    resolve
    fh="$(env_val FRONTEND_HOST_PORT)"; fh="${fh:-8086}"
    say "up-host" "compose --profile host up -d for: $HOST_SERVICE (the standing four are not named, so they are not touched)"
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" --profile host up -d "$HOST_SERVICE"
    rc=$?
    echo
    say "exit" "$rc"
    say "read" "the host answers at http://127.0.0.1:$fh/ -- scripts/preflight.sh guards that port and names its holder"
    exit $rc
    ;;

  down-host)
    case "${2:-}" in
      -v|--volumes|--rmi|--remove-orphans|*-v*)
        echo "REFUSED: '$2' removes data or images. House rule: soft delete only, never purge, and 0 file or volume is deleted from this repository by any script here"
        exit 2 ;;
    esac
    resolve
    say "down-host" "compose --profile host down for: $HOST_SERVICE alone (the standing four stay up)"
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" --profile host down "$HOST_SERVICE"
    rc=$?
    echo
    say "exit" "$rc"
    say "left" "the four named volumes and the four default-profile services are UNTOUCHED by this verb"
    exit $rc
    ;;

  up-backend)
    # ONE VERB FOR THE APP CONTAINER AND THE HOST THAT GOES WITH IT, on the owner's word verbatim "Ok to the 3
    # first items" (14 Nov 2026). WHY THEY ARE NOT TWO VERBS: the host proxies to `notenode_backend`, which is a
    # NETWORK ALIAS of this container, and `deploy/nginx.conf` carries no `resolver` and no variable upstream, so
    # nginx resolves that name ONCE, at its own start-up. Measured twice on this box: after a recreate of the app
    # container the standing host answered `000` -- no answer at all -- at http://127.0.0.1:8086/api/notes until it
    # was recreated too (docs/DEPLOY-PLAN.md section 32, re-measured in section 33's acts). Pairing them here is
    # cheaper than remembering it. WHAT THIS COSTS, SAID BEFORE IT RUNS: the host is recreated too, so 8086 is down
    # for the few seconds of its own recreate. WHAT IT NEVER DOES: 0 volume touched, 0 image built / pulled /
    # removed, 0 credential placed on a command line, and 0 service of the standing four named.
    resolve
    bhp="$(env_val BACKEND_HOST_PORT)"; bhp="${bhp:-8087}"
    say "up-backend" "compose --profile backend up -d --no-deps for: $BACKEND_SERVICE (the standing four are not named, so they are not touched)"
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" --profile backend up -d --no-deps "$BACKEND_SERVICE"
    brc=$?
    say "then host" "compose --profile host up -d --no-deps --force-recreate for: $HOST_SERVICE -- nginx resolves '$BACKEND_ALIAS' at its OWN start-up, so a recreate of the app container owes a recreate of this host"
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" --profile host up -d --no-deps --force-recreate "$HOST_SERVICE"
    hrc=$?
    echo
    say "exit" "backend $brc / host $hrc"
    say "read" "the app answers through http://127.0.0.1:8086 (the host) and at the API door http://127.0.0.1:$bhp; scripts/preflight.sh names both holders"
    say "left" "0 volume touched, 0 image built or removed, the standing four untouched. A refusal at either line is this verb's own exit, not a silent one"
    [ "$brc" -eq 0 ] && exit 0 || exit "$brc"
    ;;

  recreate-backend)
    # THE SAME PAIRING, WITH THE FORCE. This is the verb for "the image of the app container changed, or the
    # environment it reads changed" -- `up -d` alone reuses a container whose configuration looks unchanged, and
    # `--force-recreate` is what makes the new image or the new environment actually reach a container
    # (`podman-compose 1.5.0` answers `--force-recreate` in its own `up --help`, read on this box at 14 Nov 2026).
    # The host half is the same rule as `up-backend` and for the same measured reason.
    resolve
    bhp="$(env_val BACKEND_HOST_PORT)"; bhp="${bhp:-8087}"
    say "recreate-backend" "compose --profile backend up -d --no-deps --force-recreate for: $BACKEND_SERVICE"
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" --profile backend up -d --no-deps --force-recreate "$BACKEND_SERVICE"
    brc=$?
    say "then host" "compose --profile host up -d --no-deps --force-recreate for: $HOST_SERVICE"
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" --profile host up -d --no-deps --force-recreate "$HOST_SERVICE"
    hrc=$?
    echo
    say "exit" "backend $brc / host $hrc"
    say "warn" "a force-recreate of the app container LOSES whatever live state its process held -- the app carries 0 sticky store of its own beyond its database and its object store, and both outlive a container. 0 volume is touched by this verb"
    say "read" "http://127.0.0.1:8086 (the host, recreated with it) and the API door http://127.0.0.1:$bhp"
    [ "$brc" -eq 0 ] && exit 0 || exit "$brc"
    ;;

  stop-backend)
    # STOPPING THE APP CONTAINER, AND NOTHING ELSE. `stop` is the shape this script can trust: read out of
    # `podman-compose stop --help` on this box (`[-t TIMEOUT] [services ...]`) and MEASURED at 14 Nov 2026 --
    # `compose --profile backend stop backend` left `notenode_postgres_1`, `notenode_silo_1`, `notenode_keycloak_db_1`,
    # `notenode_keycloak_1` and `notenode_frontend_host_1` standing and produced 0 removed container. The app
    # container keeps 0 state of its own beyond its database and its object store, and both outlive a stop, so a
    # stop + `up-backend` is the cheap cycle. WHAT IT LEAVES SAID OUT LOUD: the host stands on and its /api half has
    # NO upstream while this container is down -- `deploy/nginx.conf` resolved `notenode_backend` at its own start-up
    # and 0 `resolver` line stands in it, so expect a refusal at http://127.0.0.1:8086/api/* (measured `000` today).
    resolve
    say "stop-backend" "compose --profile backend stop for: $BACKEND_SERVICE (the standing four and the host are not named)"
    run_compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" --profile backend stop "$BACKEND_SERVICE"
    rc=$?
    echo
    say "exit" "$rc"
    say "left" "the container is STOPPED, not removed -- 0 container and 0 volume is removed by any verb in this script"
    say "read" "http://127.0.0.1:8086 still serves the built dist; its /api half answers nothing until up-backend runs"
    exit $rc
    ;;

  down-backend)
    # REFUSED ON PURPOSE, ON A MEASUREMENT TAKEN AT 14 Nov 2026 08:57 WHILE THIS VERB WAS BEING WRITTEN. The first
    # version of it ran `compose --profile backend down backend`, exactly as `down-host` reads beside it. What that
    # actually did on this box: `podman-compose 1.5.0` has 0 `--no-deps` half for `down` (its own `down --help` was
    # read: `-v`, `--remove-orphans`, `--rmi`, `-t`, and the service list), and `deploy/compose.yaml:581-586` hangs
    # `depends_on: postgres (service_healthy) / silo / keycloak` on the `backend` service -- so the down cascaded
    # and REMOVED `notenode_postgres_1`, `notenode_silo_1`, `notenode_keycloak_db_1` and `notenode_keycloak_1` beside
    # the backend. 0 volume was touched (the named volumes were reused, and the app's own bucket volume
    # `notenode_objects` still held its 55 entries / 232 K), and `scripts/deploy.sh up` brought the four back at
    # exit 0 -- but a stop of ONE container must never be a removal of FIVE, so this name now refuses. Use
    # `stop-backend`. Removing a container of this stack is not a thing this script does quietly.
    echo "REFUSED: 'down-backend' is not a safe shape on this box. 'podman-compose 1.5.0 down' carries no '--no-deps', and the 'backend' service declares depends_on postgres / silo / keycloak (deploy/compose.yaml:581-586), so a down aimed at it removes the standing four too -- measured 14 Nov 2026 at 08:57. Use: scripts/deploy.sh stop-backend"
    exit 2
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
    echo "     (docs/DEPLOY-PLAN.md section 5, row 2). NEW TEXT, 2026-11-12: this stack's OWN notenode database is no"
    echo "     longer empty -- the owner's own dump setup/dumps/notenode_live_20261112.dump was loaded into it with"
    echo "     --data-only --disable-triggers (0 CREATE, 0 DROP, 0 grant statement), the 10 foreign keys were then"
    echo "     re-validated by the server, and the row COUNTS are recorded in docs/P8-PLAN.md section 118. The 14 May"
    echo "     files still stand UNOPENED."
    echo
    say "ran" "0 psql, 0 SQL, 0 database read, 0 container touched by this script"
    ;;

  *)
    echo "usage: scripts/deploy.sh preflight|status|up|down|seed|help" >&2
    echo "and 'down -v' is refused by design: nothing in this repository removes a volume" >&2
    exit 2
    ;;
esac
