#!/usr/bin/env python3
"""
NoteNode dependency vulnerability probe — keyless STOPGAP for OWASP dependency-check.

WHY THIS EXISTS
  P1 gate 1 is `./mvnw clean verify`, which runs org.owasp:dependency-check-maven 13.0.0 with
  failBuildOnCVSS=7. That plugin needs an NVD data feed; without NVD_API_KEY the first run has to
  download the whole NVD dataset and gets rate limited (gotcha G8). This script is NOT a replacement:
  it asks OSV.dev (which aggregates GitHub Security Advisories, GHSA, and several other sources)
  about the exact coordinates Maven resolved, which takes seconds and needs no key. Use it as a
  pre-flight; the OWASP run stays the gate, and P6 wires it in CI with the key.

INPUT
  a `mvn dependency:list` output file (the format Maven writes with -DoutputFile), or "-" for stdin:
      cd backend && ./mvnw -o dependency:list -DincludeScope=runtime -DoutputFile=/tmp/deps.txt
      python ../scripts/osv-scan.py /tmp/deps.txt

WHAT IT DOES
  For every resolved coordinate+version it POSTs {"package": {...}, "version": ...} to
  https://api.osv.dev/v1/query and decides whether THIS version falls inside an affected range
  (explicit `affected[].versions`, otherwise introduced/fixed event pairs).

GATE
  GitHub severity labels are CVSS bands, so HIGH and CRITICAL mean CVSS >= 7 — the same threshold as
  failBuildOnCVSS=7. Exit code 1 if any AFFECTED dependency has HIGH/CRITICAL severity, 0 otherwise.
  Entries with only a CVSS vector and no label are printed with the vector for manual review.
"""
import json
import re
import sys
import time
import urllib.request

OSV = "https://api.osv.dev/v1/query"
LABELS_HIGH = {"HIGH", "CRITICAL"}


def parse_deps(text):
    """group:artifact:jar:version:scope  (with an optional trailing '-- module ...')."""
    out = {}
    for line in text.splitlines():
        line = line.split("--")[0].strip()
        parts = line.split(":")
        if len(parts) < 5:
            continue
        group, artifact, packaging, version = parts[0], parts[1], parts[2], parts[3]
        if packaging not in ("jar", "pom"):
            continue
        out[f"{group}:{artifact}"] = version
    return sorted(out.items())


def vkey(v):
    """Comparable key for Maven-ish versions: numeric tuples first, qualifier as tiebreaker."""
    core = re.split(r"[^0-9]+", v.strip())
    nums = tuple(int(x) for x in core if x != "")
    qual = re.sub(r"^[0-9.]+", "", v.strip()).strip().lower()
    return (nums, qual)


def leq(a, b):
    ka, kb = vkey(a), vkey(b)
    n = max(len(ka[0]), len(kb[0]))
    ta = ka[0] + (0,) * (n - len(ka[0]))
    tb = kb[0] + (0,) * (n - len(kb[0]))
    return (ta, ka[1]) <= (tb, kb[1])


def affected_for(coord, version, entry):
    """Is `version` inside one of this advisory's affected ranges for this coordinate?"""
    for aff in entry.get("affected", []):
        pkg = aff.get("package", {})
        if f"{pkg.get('name', '')}" != coord:
            continue
        if version in aff.get("versions", []):
            return True
        for rng in aff.get("ranges", []):
            events = rng.get("events", [])
            introduced = None
            for ev in events:
                if "introduced" in ev:
                    introduced = ev["introduced"]
                fixed = ev.get("fixed") or ev.get("last")
                if introduced and fixed and leq(introduced, version) and leq(version, fixed):
                    if ev.get("last"):          # last = affected up to and including
                        return True
                    return leq(version, fixed) and not leq(fixed, version)
            if introduced and not any("fixed" in ev or "last" in ev for ev in events):
                if leq(introduced, version):    # never fixed
                    return True
        # affected listed but no range information at all -> assume our version is not proven safe
        if not aff.get("ranges") and not aff.get("versions"):
            return True
    return False


def severity(entry):
    ds = entry.get("database_specific") or {}
    label = (ds.get("severity") or "").upper()
    vectors = [s for s in entry.get("severity", []) if s.get("score")]
    return label, [s["score"] for s in vectors]


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "-"
    text = sys.stdin.read() if path == "-" else open(path, encoding="utf-8", errors="replace").read()
    deps = parse_deps(text)
    if not deps:
        print("no dependencies parsed — feed me a `mvn dependency:list` output file")
        return 2
    print(f"# OSV.dev probe — {len(deps)} resolved coordinates — {time.strftime('%Y-%m-%d %H:%M:%S')}")
    print("# stopgap only: the P1 gate is OWASP dependency-check with NVD_API_KEY (gotcha G8)\n")

    hits, unknown, failures = [], 0, 0
    for coord, version in deps:
        body = json.dumps({"package": {"name": coord, "ecosystem": "Maven"}, "version": version}).encode()
        req = urllib.request.Request(OSV, data=body, headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                data = json.loads(r.read().decode())
        except Exception as e:                                  # noqa: BLE001 - report, do not crash
            failures += 1
            print(f"QUERY-FAIL {coord}:{version}  {e}")
            continue
        for v in data.get("vulns", []):
            if not affected_for(coord, version, v):
                continue
            label, vectors = severity(v)
            if label:
                unknown += label in ("", "UNKNOWN")
            hits.append((label or "UNLABELED", coord, version, v["id"], v.get("aliases", [])[:1],
                         (v.get("summary") or "")[:80], vectors))
        time.sleep(0.15)

    order = {"CRITICAL": 0, "HIGH": 1, "MODERATE": 2, "LOW": 3, "UNLABELED": 4, "": 5}
    hits.sort(key=lambda h: (order.get(h[0], 6), h[1]))
    if not hits:
        print("no OSV advisory affects any resolved version")
    for label, coord, version, gid, alias, summary, vectors in hits:
        print(f"{label:<9} {coord}:{version}  {gid} {alias[0] if alias else ''}")
        print(f"          {summary}")
        for s in vectors:
            print(f"          vector {s}")

    blocking = [h for h in hits if h[0] in LABELS_HIGH]
    unlabeled = [h for h in hits if h[0] == "UNLABELED"]
    print("\n--- gate: CVSS >= 7 equivalent (GitHub HIGH/CRITICAL labels are the >=7 bands) ---")
    print(f"affecting our exact versions : {len(hits)}")
    print(f"blocking (HIGH/CRITICAL)     : {len(blocking)}")
    print(f"needs manual CVSS reading    : {len(unlabeled)}")
    print(f"query failures               : {failures}")
    if blocking:
        print("RESULT: FAIL — a resolved dependency has a known HIGH/CRITICAL vulnerability at this version")
        return 1
    print("RESULT: no HIGH/CRITICAL finding — but this is not the OWASP gate, run that with NVD_API_KEY")
    return 0


if __name__ == "__main__":
    sys.exit(main())
