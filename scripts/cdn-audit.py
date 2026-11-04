#!/usr/bin/env python3
"""
scripts/cdn-audit.py -- P7 row 6 ("no external CDN"), landed 2026-11-05 by the owner's answer to ASK 44:
"check/list all assets retrieved from CDNs, ideally we want something offline".

WHAT IT DOES, in one sentence: it lists EVERY absolute http(s) URL that sits inside the built
frontend bundle, says what each one is used for, and checks whether the asset behind it is already
served by this application itself -- which is the difference between "a host is named in the code"
and "a request is made to it".

WHAT IT READS (four things, all local, nothing fetched):
  1. frontend/notenode-app/dist/            the built application (it BUILDS NOTHING; run the gate first)
  2. frontend/notenode-app/dist/vditor/     the vendored Vditor tree Vite copied out of public/vditor/
  3. frontend/notenode-app/node_modules/vditor/dist/index.js   the code Vite bundled; it is where the
     list of asset paths Vditor can ask for is read FROM, so this check does not carry a hand-written
     asset list that would silently go stale on a version bump
  4. frontend/notenode-app/src/features/editor/useMarkdownEditor.ts   the `cdn` option itself

WHAT IT REFUSES (exit 2, reason printed, never a silent fallback):
  - a dist/ folder that does not exist: this script builds nothing, run `bash scripts/gate.sh frontend`;
  - a missing node_modules/vditor or public/vditor: run `npm install`, then `scripts/sync-vditor-assets.sh`;
  - a vditor version that is not the one package.json pins (the same lock scripts/sync-vditor-assets.sh holds).

THE FOUR RULES THAT DECIDE THE VERDICT (each prints its own number):
  R1 cdn-local       the app's own `cdn` option is a path this server serves, not an outside URL
  R2 cdn-in-bundle   the BUILT bundle carries that same local `cdn` value
  R3 vendor-present  every asset path Vditor can build through `cdn` exists under dist/vditor/
  R4 no-asset-leak   no vendored asset is still handed to the browser as an outside URL
                     (detected as: a URL in a src=/data=/url() position whose path also exists as a
                      file under dist/vditor/ -- i.e. the application already owns the bytes)

WHAT IS PRINTED BUT NOT JUDGED: URLs in a link (`href`), URLs in a content-triggered block (a video
iframe or a PlantUML object, built only when a NOTE contains that block), and URLs that are never
fetched at all (an XML namespace, an error-message string, Vditor's own unused default CDN constant).
Row 6 is about ASSETS, so those are listed with their counts and left to be read, not scored.

EXIT CODES: 0 = all four rules pass.  1 = a rule failed (the normal answer while row 6 stands open).
2 = a precondition refused.  It writes nothing, fetches nothing, installs nothing, rebuilds nothing,
touches no browser, contacts no stack, and exits without changing a byte of the repository.

THE HONEST LIMIT, printed at the end of every run too: a static check over a bundle proves that a host
is or is not NAMED as an asset source. It cannot prove that a browser makes or does not make a request.
Only a browser reading (the owner's hand) or a Playwright run (a new dependency, its own ask) does that.
"""

import os
import re
import sys

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(REPO_ROOT, "frontend", "notenode-app")
DIST = os.path.join(APP, "dist")
VDIST = os.path.join(DIST, "vditor")
VDIST_PUBLIC = os.path.join(APP, "public", "vditor")
VDIST_NODE = os.path.join(APP, "node_modules", "vditor", "dist", "index.js")
EDITOR_SRC = os.path.join(APP, "src", "features", "editor", "useMarkdownEditor.ts")

URL_RE = re.compile(r"""https?://[^\s"'`<>()\\|]+""")
# Position markers, read off the text around each URL. Ordered: the closest marker wins.
FETCH_MARKERS = [("src=\"", "html attribute src="), ("src=`", "html attribute src="),
                 ("src:", "object property src:"), ("data=\"", "object data attribute"),
                 ("url(", "CSS url()")]
LINK_MARKERS = [("href=\"", "html attribute href="), ("href=`", "html attribute href="),
                ("href:", "object property href:"), ("link href=", "link href=")]
REQUEST_MARKERS = [("fetch(", "fetch()"), ("importScripts(", "importScripts()")]
KIND_ORDER = {"FETCH": 0, "REQUEST": 1, "LINK": 2, "VALUE": 3}
KIND_LABEL = {
    "FETCH": "FETCHED BY THE BROWSER (a src=, data= or url() position)",
    "REQUEST": "FETCHED BY CODE (a fetch() or importScripts() position)",
    "LINK": "CLICK-ONLY (an href: a person must click)",
    "VALUE": "NOT IN A FETCH OR LINK POSITION (a string a host could be built from, or never fetched)",
}


def refuse(msg):
    print("REFUSED: " + msg)
    return 2


def local_host(url):
    host = re.sub(r"^https?://", "", url).split("/")[0]
    return host.startswith("localhost") or host.startswith("127.") or host == ""


def url_path(url):
    path = re.sub(r"^https?://[^/]*", "", url).split("?")[0].split("#")[0]
    return path


def vendored_twin(url):
    """A file under the vendored tree that holds the same asset path the outside URL names.
    Tried as: dist + path, dist/vditor + path, and both with the leading /vditor removed and with
    the path trimmed to its /dist/... tail -- the shapes Vditor's own URL building produces."""
    path = url_path(url)
    if not path:
        return None
    bases = [DIST, os.path.join(DIST, "vditor")]
    variants = [path]
    if path.startswith("/vditor/"):
        variants.append(path[len("/vditor"):])
    if "/dist/" in path:
        variants.append(path[path.index("/dist/"):])
    candidates = []
    for base in bases:
        for variant in variants:
            candidates.append(os.path.normpath(os.path.join(base, variant.lstrip("/").replace("/", os.sep))))
    for cand in candidates:
        if os.path.isfile(cand):
            return cand
    return None


def scan_bundle():
    """Every absolute URL in the built bundle, with the position marker that reaches it."""
    found = {}
    scanned = []
    for dirpath, _dirs, files in os.walk(DIST):
        for name in sorted(files):
            p = os.path.join(dirpath, name)
            rel = os.path.relpath(p, DIST).replace("\\", "/")
            if rel.startswith("vditor/"):
                continue  # the vendored tree: read by rule 3, not scanned for URLs
            if not rel.endswith((".js", ".css", ".html")):
                continue
            text = open(p, encoding="utf-8", errors="replace").read()
            scanned.append((rel, p, text))
    for rel, _p, text in scanned:
        for m in URL_RE.finditer(text):
            url = m.group(0).rstrip(".,;:)}")
            before = text[max(0, m.start() - 60):m.start()]
            tail = before[-60:]
            kind, marker = "VALUE", "no src=/href=/data=/url() marker within 60 characters"
            for marker_candidate, label in FETCH_MARKERS:
                if tail.endswith(marker_candidate):
                    kind, marker = "FETCH", label
                    break
            else:
                for marker_candidate, label in LINK_MARKERS:
                    if tail.endswith(marker_candidate):
                        kind, marker = "LINK", label
                        break
                else:
                    for marker_candidate, label in REQUEST_MARKERS:
                        if tail.endswith(marker_candidate):
                            kind, marker = "REQUEST", label
                            break
            rec = found.setdefault((kind, url), {"count": 0, "marker": marker, "files": set()})
            rec["count"] += 1
            rec["files"].add(rel)
    return scanned, found


def required_asset_paths():
    """The /dist/... asset paths the INSTALLED Vditor code builds through `cdn`. Read, not remembered."""
    text = open(VDIST_NODE, encoding="utf-8", errors="replace").read()
    return sorted(set(re.findall(r"/dist/[A-Za-z0-9_./-]+", text)))


def main():
    if "--help" in sys.argv[1:]:
        print(__doc__)
        return 0
    if not os.path.isdir(DIST):
        return refuse("%s is absent. This check builds nothing; run 'bash scripts/gate.sh frontend' first." % DIST)
    if not os.path.isfile(VDIST_NODE):
        return refuse("%s is absent. Run 'npm install' in %s first." % (VDIST_NODE, APP))
    if not os.path.isdir(VDIST_PUBLIC):
        return refuse("%s is absent. Run 'scripts/sync-vditor-assets.sh' first." % VDIST_PUBLIC)

    pkg = open(os.path.join(APP, "package.json"), encoding="utf-8").read()
    nm = open(os.path.join(APP, "node_modules", "vditor", "package.json"), encoding="utf-8").read()
    pin = re.search(r'"vditor":\s*"([^"]+)"', pkg)
    inst = re.search(r'"version":\s*"([^"]+)"', nm)
    if not pin or not inst or pin.group(1) != inst.group(1):
        return refuse("version lock: package.json pins vditor %s, node_modules holds %s."
                      % (pin and pin.group(1), inst and inst.group(1)))
    vditor_version = pin.group(1)

    print("scripts/cdn-audit.py -- built-bundle CDN inventory, run against vditor %s" % vditor_version)
    print("reading: dist/ (built), dist/vditor/ (vendored), node_modules/vditor/dist/index.js (the bundled code)")
    print("fetches nothing, builds nothing, installs nothing, writes nothing.\n")

    scanned, found = scan_bundle()
    print("BUILT FILES SCANNED: %d" % len(scanned))
    for rel, p, _t in scanned:
        print("   %-34s %10d B" % (rel, os.path.getsize(p)))

    # ---- the inventory the owner asked for: every absolute URL, bucketed by position ----
    total = sum(rec["count"] for rec in found.values())
    print("\nABSOLUTE URL LITERALS IN THE BUILT BUNDLE: %d literals, %d distinct"
          % (total, len(found)))
    for kind in ("FETCH", "REQUEST", "LINK", "VALUE"):
        rows = sorted(((u, r) for (k, u), r in found.items() if k == kind), key=lambda x: x[0])
        if not rows:
            print("\n%s: none" % KIND_LABEL[kind])
            continue
        print("\n%s: %d" % (KIND_LABEL[kind], len(rows)))
        for url, rec in rows:
            twin = vendored_twin(url)
            tag = "SAME HOST AS THIS APP" if local_host(url) else "OUTSIDE HOST"
            print("   [%s] %s" % (tag, url))
            print("        %d occurrence(s) in %s; %s" % (rec["count"], ", ".join(sorted(rec["files"])), rec["marker"]))
            if twin:
                print("        ALREADY OWNED LOCALLY: %s (%d B)"
                      % (os.path.relpath(twin, REPO_ROOT).replace("\\", "/"), os.path.getsize(twin)))
            else:
                print("        no local copy of this path under dist/vditor/")

    # ---- rule 1: the app's own cdn option ----
    print("\nR1  cdn-local (the app's own Vditor option, read from source)")
    src = open(EDITOR_SRC, encoding="utf-8").read()
    cdn_option = re.search(r"""cdn:\s*['"]([^'"]+)['"]""", src)
    r1 = 0
    if not cdn_option:
        print("   FAIL: no `cdn` option found in %s -- Vditor's own default is a public CDN" % EDITOR_SRC)
        r1 = 1
    else:
        value = cdn_option.group(1)
        r1 = 1 if value.startswith("http") else 0
        print("   %s: cdn is %s%s" % ("PASS" if r1 == 0 else "FAIL", repr(value),
                                      "" if r1 == 0 else " -- an outside URL"))

    # ---- rule 2: the built bundle carries that same local value ----
    print("\nR2  cdn-in-bundle (the value the BUILT application actually holds)")
    bundle_text = "".join(t for _rel, _p, t in scanned)
    local_cdn = re.findall(r"""cdn[:=]\s*[`"'](/[^`"']*)[`"']""", bundle_text)
    remote_cdn = re.findall(r"""cdn[:=]\s*[`"']https?://[^`"']*[`"']""", bundle_text)
    r2 = 0 if (local_cdn and not remote_cdn) else 1
    print("   %s: local cdn values %d %s, absolute cdn values %d"
          % ("PASS" if r2 == 0 else "FAIL", len(local_cdn), sorted(set(local_cdn)), len(remote_cdn)))

    # ---- rule 3: every asset path Vditor can ask for is present locally ----
    print("\nR3  vendor-present (asset paths read out of node_modules/vditor/dist/index.js)")
    paths = required_asset_paths()
    missing, present = [], 0
    for ap in paths:
        cand = os.path.join(VDIST, ap.lstrip("/").replace("/", os.sep))
        if os.path.isdir(cand):
            present += 1
            n = sum(len(fs) for _d, _dd, fs in os.walk(cand))
            print("   OK  dir    %-45s %4d files" % (ap, n))
        elif os.path.isfile(cand):
            present += 1
            print("   OK  file   %-45s %10d B" % (ap, os.path.getsize(cand)))
        else:
            missing.append(ap)
            print("   MISSING      %-45s (looked for %s)" % (ap, cand))
    r3 = 0 if not missing else 1
    print("   %s: %d of %d asset paths present under dist/vditor/"
          % ("PASS" if r3 == 0 else "FAIL", present, len(paths)))
    n_files = sum(len(fs) for _d, _dd, fs in os.walk(VDIST))
    n_bytes = sum(os.path.getsize(os.path.join(d, f)) for d, _dd, fs in os.walk(VDIST) for f in fs)
    print("   dist/vditor/ holds %d files / %d bytes" % (n_files, n_bytes))

    # ---- rule 4: a vendored asset still handed to the browser as an outside URL ----
    print("\nR4  no-asset-leak (a src=/data=/url() URL whose bytes this app already owns)")
    leaks = []
    for (kind, url), rec in found.items():
        if kind in ("FETCH", "REQUEST") and vendored_twin(url):
            leaks.append((url, vendored_twin(url), rec["count"], rec["marker"]))
    r4 = 0 if not leaks else 1
    for url, twin, count, marker in sorted(leaks):
        print("   LEAK: %s" % url)
        print("         %s, %d occurrence(s); the same asset is served by this app at %s (%d B)"
              % (marker, count, os.path.relpath(twin, REPO_ROOT).replace("\\", "/"), os.path.getsize(twin)))
    print("   %s: %d leaked vendored asset(s)" % ("PASS" if r4 == 0 else "FAIL", len(leaks)))

    # ---- what is listed but not scored ----
    outside = sorted({u for (_k, u) in found if not local_host(u)})
    content = sorted({u for (k, u) in found if k in ("FETCH", "REQUEST") and not vendored_twin(u) and not local_host(u)})
    clicks = sorted({u for (k, u) in found if k in ("LINK", "VALUE") and not local_host(u)})
    print("\nOUTSIDE HOSTS NAMED IN THE BUNDLE (listed, and each one's role is read, not guessed): %d literals"
          % len(outside))
    print("   content-triggered fetches (a request only when a NOTE contains that block): %d" % len(content))
    for u in content:
        print("      " + u)
    print("   click-only links and never-fetched strings: %d" % len(clicks))
    for u in clicks:
        print("      " + u)

    verdict = 0 if (r1 == 0 and r2 == 0 and r3 == 0 and r4 == 0) else 1
    print("\nVERDICT")
    print("   R1 cdn-local %s | R2 cdn-in-bundle %s | R3 vendor-present %s | R4 no-asset-leak %s"
          % (r1, r2, r3, r4))
    print("   STANDING: %s -- row 6 (\"no external CDN\") is %s"
          % ("FAIL" if verdict else "PASS", "NOT met yet" if verdict else "met by these four rules"))
    print("   LIMIT OF THIS CHECK: it proves what host is NAMED as an asset source in the built bundle.")
    print("   It does not prove what a browser requests. Only a DevTools reading (the owner's hand) or a")
    print("   Playwright run (a new dependency, its own ask) can say that.")
    return verdict


if __name__ == "__main__":
    sys.exit(main())
