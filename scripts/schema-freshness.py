#!/usr/bin/env python3
# ---------------------------------------------------------------------------
# NoteNode schema freshness check (P6 row 7, opened by ASK 26 ruled "(a)")
#
# WHAT THIS IS. Flyway was parked by the owner's word, and the fear behind Flyway was never
# "who applies the schema" - it is "the schema in the database and the schema in the files stop
# meaning the same thing and nobody notices". This script is the cheap substitute for that fear:
# it reads the live public schema READ-ONLY, reads what setup/sql declares, and says whether the
# two agree on the four kinds of object these files name out loud - tables, named constraints,
# indexes, triggers. Exit 0 means they agree. Exit 1 names every object that is on one side and
# not the other, in both directions.
#
# Usage (from the repository root):
#   python scripts/schema-freshness.py            compare, print, exit 0 or 1
#   python scripts/schema-freshness.py --quiet    verdict lines only
#   python scripts/schema-freshness.py --no-db    parse setup/sql only; proves the parser, not the pair
#   python scripts/schema-freshness.py --setup-dir DIR   read the declared side from another directory
#
# ONE HOOK, AND WHY IT IS THERE. --setup-dir (or SCHEMA_FRESHNESS_SETUP_DIR) points the declared side
# at another directory. It exists so the check can be PROVEN to be able to fail: run it against a
# scratch copy of setup/sql with a declaration cut out and it must name that object and exit 1. A
# check that has only ever answered "agree" is a decoration. setup/sql itself is never written by
# this script. (The environment-variable form was tried first on this machine and did not reach the
# child process - python here starts with a scrubbed environment - so the flag is the form the record
# uses. That is a measurement about this shell, not about the check.)
#
# Rules this script honours, because they are the repository's, not preferences:
#   - READ-ONLY. It issues four catalog SELECTs and nothing else. It never writes, never ALTERs,
#     never applies a file, never restarts anything. Applying setup/sql is the owner's hand alone
#     (ASK 3's standing word, 2026-11-01, restated at P6's opening), and this script does not touch
#     that ruling.
#   - No credential is printed, ever. The user, password, host, port and database are read out of
#     the git-ignored backend/src/main/resources/application-dev.yaml into the child process's own
#     environment and are not echoed.
#   - Nothing installed, nothing fetched, no dependency, no network beyond the local database socket.
#   - Its record lands in logs/schema/<stamp>/ ('logs/' is git-ignored), so a run leaves nothing in
#     the working tree.
#
# WHAT IT COMPARES, and why these four kinds. They are the objects setup/sql NAMES EXPLICITLY:
# CREATE TABLE / DROP TABLE, ADD CONSTRAINT and the named CONSTRAINT clauses inside a CREATE TABLE,
# CREATE INDEX / DROP INDEX, CREATE TRIGGER / DROP TRIGGER. Names are qualified by the table they
# hang off (fk_version on note_history and fk_version on notenode_history are two objects with one
# name, and the live read shows exactly that pair).
#
# WHAT IT DOES NOT COMPARE, named instead of left to inference:
#   - columns, types, nullability, defaults, checks - a column that silently changed is NOT drift
#     this check can see; the read-only column readings in the plans are the tool for that;
#   - grants, roles, the database itself (user.SQL, userKeycloak.SQL);
#   - trigger FUNCTION bodies (the six history triggers and the search trigger are compared by name
#     and by table, not by body);
#   - constraints Postgres names by itself: an inline REFERENCES without a CONSTRAINT name arrives as
#     <table>_<column>_fkey. There are no such constraints in this schema today - all eight foreign
#     keys are named in the files - but if one were added inline the check would show it as an object
#     on the live side that the files do not name, which is the honest answer, not a silence;
#   - KEYCLOAKSCHEMA.SQL, which is committed and NEVER APPLIED BY RULING (docs/ARCHITECTURE.md:95,
#     docs/P5.2-PLAN.md section 24): it declares a public.users table that this database does not
#     have and is excluded on the ruling, not by a filter someone forgot to notice;
#   - user.SQL and userKeycloak.SQL, which create roles and grant - they declare no table, index,
#     trigger or named constraint, so they contribute nothing to compare;
#   - row data, which this check neither reads nor needs.
#
# THE ORDER IT ASSUMES, said out loud. setup/sql is cumulative, so a DROP and a later ADD naming the
# same object must be folded in the order they were applied. script.bat (2026-10-17) is the only
# runner committed here and its order is createSchema, user, attachmentsSchema, p5_18, p5_19, p5_20,
# p5_21, p5_22; the files it does not list (p5_13 to p5_17, p5_23 to p5_29) were applied by the
# owner's hand, in numbered order, over the weeks those phases ran. This script therefore folds
# createSchema.SQL, then attachmentsSchema.SQL, then every p5_NN file in numeric order, then the
# attachment/keycloak/role files that declare nothing compared here. Where that order matters today
# it is named in the report: the two foreign keys that a p5_2x file drops and a later p5_2x file
# re-adds composite with owner_id land as the re-added pair, which is what the live read shows.
#
# ONE PARSE CASE WORTH KNOWING ABOUT. A guarded re-application block - `DO $$ ... IF ... ALTER TABLE
# ... ADD CONSTRAINT ... END $$;` - puts the statement one level down, and this script splits those
# blocks and folds their inner statements too. p5_28_perOwnerRoot.SQL:237 writes its unique key that
# way; a check that read only top-level statements would report the live `notenode.notenode_id_owner_id_key`
# as an object the files do not name, which is a false alarm, and a check that cries wolf gets ignored.
# ---------------------------------------------------------------------------
import datetime
import io
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
SETUP_DIR = os.environ.get("SCHEMA_FRESHNESS_SETUP_DIR") or os.path.join(REPO, "setup", "sql")
DEV_YAML = os.path.join(REPO, "backend", "src", "main", "resources", "application-dev.yaml")
LOG_ROOT = os.path.join(REPO, "logs", "schema")

# The files whose objects this check does not compare, with the reason carried in the report.
EXCLUDED = {
    "keycloakSchema.SQL": "committed and NEVER APPLIED by ruling (docs/ARCHITECTURE.md:95); declares public.users, which this database does not have",
    "user.SQL": "creates the notenode role and grants - declares no table, index, trigger or named constraint",
    "userKeycloak.SQL": "creates the keycloak role and grants - declares no table, index, trigger or named constraint",
}

PSQL_CANDIDATES = [
    "/c/Program Files/PostgreSQL/16/bin/psql.exe",
    "/c/Program Files/PostgreSQL/16/bin/psql",
]

STMT_SPLIT = re.compile(r";")
TABLE_NAME = re.compile(r"^(?:public\.)?([a-z_][a-z0-9_]*)$", re.I)

RE_CREATE_TABLE = re.compile(r"^\s*CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_.]+)", re.I)
RE_DROP_TABLE = re.compile(r"^\s*DROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?([a-zA-Z0-9_.]+)", re.I)
RE_ALTER_TABLE = re.compile(r"\bALTER\s+TABLE\s+(?:ONLY\s+)?([a-zA-Z0-9_.]+)", re.I)
RE_ADD_CONSTRAINT = re.compile(r"\bADD\s+CONSTRAINT\s+([a-zA-Z0-9_]+)", re.I)
RE_DROP_CONSTRAINT = re.compile(r"\bDROP\s+CONSTRAINT\s+(?:IF\s+EXISTS\s+)?([a-zA-Z0-9_]+)", re.I)
RE_INLINE_CONSTRAINT = re.compile(r"\bCONSTRAINT\s+([a-zA-Z0-9_]+)\s+(FOREIGN\s+KEY|PRIMARY\s+KEY|UNIQUE|CHECK)", re.I)
RE_CREATE_TRIGGER = re.compile(r"^\s*CREATE\s+(?:OR\s+REPLACE\s+)?TRIGGER\s+([a-zA-Z0-9_]+)\s+.{0,120}?\bON\s+([a-zA-Z0-9_.]+)", re.I | re.S)
RE_DROP_TRIGGER = re.compile(r"^\s*DROP\s+TRIGGER\s+(?:IF\s+EXISTS\s+)?([a-zA-Z0-9_]+)\s+ON\s+([a-zA-Z0-9_.]+)", re.I)
RE_CREATE_INDEX = re.compile(r"^\s*CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)\s+ON\s+([a-zA-Z0-9_.]+)", re.I)
RE_DROP_INDEX = re.compile(r"^\s*DROP\s+INDEX\s+(?:IF\s+EXISTS\s+)?([a-zA-Z0-9_.]+)", re.I)
RE_INLINE_REFERENCES = re.compile(r"\bREFERENCES\s+([a-zA-Z0-9_.]+)", re.I)


def strip_comments(text):
    """Line comments and block comments go away; statements keep their shape."""
    text = re.sub(r"/\*.*?\*/", " ", text, flags=re.S)
    out = []
    for line in text.splitlines():
        cut = line.find("--")
        out.append(line if cut < 0 else line[:cut])
    return "\n".join(out)


def qualified(table):
    table = table.strip().strip('"')
    return table.split(".")[-1].lower()


# A fragment cut out of a guarded DO block often starts with the control word instead of the DDL
# word - " ELSE\n ALTER TABLE ... ADD CONSTRAINT ..." - and a pattern anchored at the head of the
# fragment would miss the object the database really holds. The control words are peeled off first.
CONTROL_HEAD = re.compile(r"^(?:\s*(?:ELSE|ELSIF|THEN|BEGIN|END|IF|IF\s+EXISTS)\b)+", re.I)


def strip_control_words(stmt):
    return CONTROL_HEAD.sub("", stmt, count=1)


def declared_from_files(setup_dir):
    """Fold setup/sql (or the directory named on the command line) in the order named in this file's header."""
    files = sorted(os.listdir(setup_dir))
    app_files = [f for f in files if f.endswith(".SQL") and f not in EXCLUDED]
    ordered = []
    if "createSchema.SQL" in app_files:
        ordered.append("createSchema.SQL")
    if "attachmentsSchema.SQL" in app_files:
        ordered.append("attachmentsSchema.SQL")
    ordered += [f for f in app_files if f.startswith("p5_") and f not in ordered]
    ordered += [f for f in app_files if f not in ordered]

    tables, constraints, indexes, triggers = set(), set(), set(), set()
    inline_unnamed = []
    per_file = []

    for name in ordered:
        raw = io.open(os.path.join(setup_dir, name), "r", encoding="utf-8", errors="replace").read()
        body = strip_comments(raw)
        # Statements written inside a dollar-quoted DO block are folded too. p5_28_perOwnerRoot.SQL puts
        # its ALTER TABLE ... ADD CONSTRAINT inside a guarded DO block, so the object the database really
        # holds is written one level down; a check that only read top-level statements would report that
        # live object as a surprise, which is the kind of false alarm that makes a check ignored.
        blocks = re.findall(r"DO\s*(?:\$\$|'\\\$')(.*?)(?:\$\$'|\$\$)", body, flags=re.S | re.I)
        body_without_blocks = re.sub(r"DO\s*\$\$.*?\$\$", " ", body, flags=re.S | re.I)
        statements = list(STMT_SPLIT.split(body_without_blocks))
        for block in blocks:
            statements.extend(block.split(";"))
        added, removed = [], []
        for stmt in statements:
            if not stmt.strip():
                continue
            stmt = strip_control_words(stmt)
            m = RE_CREATE_TABLE.match(stmt)
            if m:
                table = qualified(m.group(1))
                tables.add(table)
                added.append("table " + table)
                named = RE_INLINE_CONSTRAINT.findall(stmt)
                for nm, kind in named:
                    key = table + "." + nm.lower()
                    constraints.add(key)
                    added.append("constraint " + key)
                unnamed = len(RE_INLINE_REFERENCES.findall(stmt))
                if unnamed > len(named):
                    inline_unnamed.append("%s in %s: %d inline REFERENCES, %d of them named - Postgres names the rest itself"
                                          % (table, name, unnamed, len(named)))
                continue
            m = RE_DROP_TABLE.match(stmt)
            if m:
                tables.discard(qualified(m.group(1)))
                removed.append("table " + qualified(m.group(1)))
                continue
            m = RE_CREATE_TRIGGER.match(stmt)
            if m:
                triggers.add(qualified(m.group(2)) + "." + m.group(1).lower())
                added.append("trigger " + qualified(m.group(2)) + "." + m.group(1).lower())
                continue
            m = RE_DROP_TRIGGER.match(stmt)
            if m:
                triggers.discard(qualified(m.group(2)) + "." + m.group(1).lower())
                removed.append("trigger " + qualified(m.group(2)) + "." + m.group(1).lower())
                continue
            m = RE_CREATE_INDEX.match(stmt)
            if m:
                indexes.add(qualified(m.group(2)) + "." + m.group(1).lower())
                added.append("index " + qualified(m.group(2)) + "." + m.group(1).lower())
                continue
            m = RE_DROP_INDEX.match(stmt)
            if m:
                target = m.group(1).lower()
                hits = [i for i in indexes if i.endswith("." + target.split(".")[-1])]
                for h in hits:
                    indexes.discard(h)
                    removed.append("index " + h)
                if not hits:
                    indexes.discard(qualified(target) if "." in target else "unknown." + target)
                continue
            m = RE_ALTER_TABLE.search(stmt)
            if m:
                table = qualified(m.group(1))
                dm = RE_DROP_CONSTRAINT.search(stmt)
                if dm:
                    key = table + "." + dm.group(1).lower()
                    constraints.discard(key)
                    removed.append("constraint " + key)
                am = RE_ADD_CONSTRAINT.search(stmt)
                if am:
                    key = table + "." + am.group(1).lower()
                    constraints.add(key)
                    added.append("constraint " + key)
                continue
        per_file.append((name, added, removed))
    return ordered, tables, constraints, indexes, triggers, inline_unnamed, per_file


def live_credentials():
    yaml = io.open(DEV_YAML, "r", encoding="utf-8", errors="replace").read()
    m = re.search(r"url:\s*(jdbc:postgresql://\S+)", yaml)
    if not m:
        raise SystemExit("cannot read a jdbc url from " + DEV_YAML + " - is the dev yaml present?")
    url = m.group(1)
    host = re.sub(r"jdbc:postgresql://([^:/]+).*", r"\1", url)
    port = re.search(r":([0-9]+)/", url).group(1)
    database = re.search(r"/([A-Za-z0-9_]+)$", url).group(1)
    user = re.search(r"^\s*username:\s*(\S+)", yaml, re.M).group(1)
    password = re.search(r"^\s*password:\s*(\S+)", yaml, re.M).group(1)
    return host, port, database, user, password


def psql_query(sql, env):
    exe = None
    for candidate in PSQL_CANDIDATES:
        if os.path.exists(candidate):
            exe = candidate
            break
    if exe is None:
        raise SystemExit("psql.exe not found - this check needs the local PostgreSQL client")
    proc = subprocess.run([exe, "-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", sql],
                          env=env, capture_output=True, text=True)
    if proc.returncode != 0:
        raise SystemExit("psql exited %d: %s" % (proc.returncode, proc.stderr.strip().splitlines()[0] if proc.stderr.strip() else "no message"))
    return [line.strip() for line in proc.stdout.splitlines() if line.strip()]


def live_from_database():
    host, port, database, user, password = live_credentials()
    env = dict(os.environ)
    env.update({"PGHOST": host, "PGPORT": port, "PGDATABASE": database, "PGUSER": user, "PGPASSWORD": password})
    tables = set(r.lower() for r in psql_query(
        "SELECT tablename FROM pg_tables WHERE schemaname='public'", env))
    constraints = set(r.lower() for r in psql_query(
        "SELECT rel.relname || '.' || c.conname FROM pg_constraint c JOIN pg_class rel ON rel.oid=c.conrelid "
        "WHERE c.contype IN ('p','f','u','c') AND c.connamespace='public'::regnamespace", env))
    triggers = set(r.lower() for r in psql_query(
        "SELECT rel.relname || '.' || t.tgname FROM pg_trigger t JOIN pg_class rel ON rel.oid=t.tgrelid "
        "JOIN pg_namespace n ON n.oid=rel.relnamespace WHERE NOT t.tgisinternal AND n.nspname='public'", env))
    indexes = set(r.lower() for r in psql_query(
        "SELECT i.tablename || '.' || i.indexname FROM pg_indexes i WHERE i.schemaname='public' "
        "AND NOT EXISTS (SELECT 1 FROM pg_constraint c JOIN pg_class ci ON ci.oid=c.conindid "
        "WHERE ci.relname=i.indexname)", env))
    return tables, constraints, triggers, indexes


def diff_lines(only_declared, only_live):
    out = []
    for item in sorted(only_declared):
        out.append("   declared, not live : " + item)
    for item in sorted(only_live):
        out.append("   live, not declared : " + item)
    return out


def main():
    quiet = "--quiet" in sys.argv
    no_db = "--no-db" in sys.argv
    setup_dir = SETUP_DIR
    if "--setup-dir" in sys.argv:
        setup_dir = sys.argv[sys.argv.index("--setup-dir") + 1]
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    record = os.path.join(LOG_ROOT, stamp)
    os.makedirs(record, exist_ok=True)

    ordered, d_tables, d_constraints, d_indexes, d_triggers, inline_unnamed, per_file = declared_from_files(setup_dir)

    report = []
    report.append("NoteNode schema freshness check, " + stamp)
    report.append("repo        : " + REPO)
    report.append("declared from: " + setup_dir)
    report.append("fold order  : " + ", ".join(ordered))
    report.append("")
    report.append("EXCLUDED FILES (named, with the reason, not filtered in silence):")
    for name in sorted(EXCLUDED):
        report.append("   " + name + " -- " + EXCLUDED[name])
    if inline_unnamed:
        report.append("")
        report.append("INLINE REFERENCES THAT POSTGRES WOULD NAME BY ITSELF:")
        report.extend("   " + line for line in inline_unnamed)

    if no_db:
        report.append("")
        report.append("--no-db: the live side was not read, so no verdict is given and the exit is 2.")
        report.append("   declared tables     : %d" % len(d_tables))
        report.append("   declared constraints: %d" % len(d_constraints))
        report.append("   declared indexes    : %d" % len(d_indexes))
        report.append("   declared triggers   : %d" % len(d_triggers))
        text = "\n".join(report) + "\n"
        io.open(os.path.join(record, "report.txt"), "w", encoding="utf-8").write(text)
        print(text, end="")
        return 2

    l_tables, l_constraints, l_triggers, l_indexes = live_from_database()

    kinds = [
        ("tables", d_tables, l_tables),
        ("named constraints (primary key, foreign key, unique, check)", d_constraints, l_constraints),
        ("indexes (not backed by a constraint)", d_indexes, l_indexes),
        ("triggers", d_triggers, l_triggers),
    ]

    failed = 0
    report.append("")
    report.append("THE FOUR COMPARISONS (declared side = setup/sql folded in the order above; live side = four catalog SELECTs, read-only):")
    for name, declared, live in kinds:
        ok = declared == live
        if not ok:
            failed += 1
        report.append("   %-56s declared %3d  live %3d  %s" % (name, len(declared), len(live), "AGREE" if ok else "DIFFER"))
        if not ok:
            for line in diff_lines(declared - live, live - declared):
                report.append(line)

    report.append("")
    report.append("WHAT A GREEN ANSWER MEANS AND WHAT IT DOES NOT.")
    report.append("   It means: every table, named constraint, index and trigger that these files declare is in the")
    report.append("   database today, and the database holds none of those four kinds that the files do not name.")
    report.append("   It does NOT mean: the columns match, the nullability matches, the grants match, the trigger")
    report.append("   bodies match, the data is right, or that the newest file was the one applied. Those are outside")
    report.append("   this check by design and are named at the top of this file.")
    report.append("   A rule the schema simply does not have on EITHER side is not drift and this check does not")
    report.append("   report it - the open finding that note_history.parent_notenode_id carries no foreign key while")
    report.append("   notenode_history.parent_id does is absent from both sides and stays an open ruling, not a diff.")
    report.append("")
    report.append("VERDICT: " + ("SCHEMA IS FRESH - the four kinds agree" if failed == 0 else "DRIFT - %d of the four kinds differ" % failed))
    report.append("exit " + str(0 if failed == 0 else 1) + "   record: " + os.path.relpath(record, REPO) + "/")

    text = "\n".join(report) + "\n"
    io.open(os.path.join(record, "declared.txt"), "w", encoding="utf-8").write(
        "\n".join(sorted(d_tables)) + "\n--\n" + "\n".join(sorted(d_constraints)) + "\n--\n"
        + "\n".join(sorted(d_indexes)) + "\n--\n" + "\n".join(sorted(d_triggers)) + "\n")
    io.open(os.path.join(record, "live.txt"), "w", encoding="utf-8").write(
        "\n".join(sorted(l_tables)) + "\n--\n" + "\n".join(sorted(l_constraints)) + "\n--\n"
        + "\n".join(sorted(l_indexes)) + "\n--\n" + "\n".join(sorted(l_triggers)) + "\n")
    io.open(os.path.join(record, "report.txt"), "w", encoding="utf-8").write(text)

    if quiet:
        print("VERDICT: " + ("fresh" if failed == 0 else "drift in %d kind(s)" % failed) + "   record: " + os.path.relpath(record, REPO) + "/")
    else:
        print(text, end="")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
