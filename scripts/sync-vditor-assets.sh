#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# scripts/sync-vditor-assets.sh -- P7 row 1 (`ASK 45` ruled "(c)"), 2026-11-04.
#
# WHAT IT DOES, in one sentence: it copies Vditor's whole runtime asset tree out of node_modules and into the app's
# own public directory, so every asset URL Vditor builds (cdn + "/dist/js/...") resolves against this application
# instead of against a public CDN.
#
# WHY IT EXISTS: docs/P7-PLAN.md section 9 measured that EVERY editor mount fetches three files from unpkg.com
# (js/lute/lute.min.js 3,739,251 B, js/i18n/en_US.js 2,419 B, js/icons/ant.js 42,983 B) and that this app set no
# `cdn` option at all. MASTER_PLAN P7.1 asks for the vendoring and P7.2 asks for a version lock to the installed
# vditor version; this file is one script doing both. P7.2 named a script with this exact name and it did not
# exist before this file -- `ls scripts/` said so.
#
# WHAT IT REFUSES TO DO, each refusal an exit 1 with the reason printed and never a silent fallback:
#   1. run when node_modules/vditor/dist is absent -- a fresh clone must `npm install` first;
#   2. run when the installed vditor version is not the version package.json pins -- that IS the P7.2 lock;
#   3. run on a destination that exists but does not carry this script's own stamp file -- it never deletes a
#      directory it did not create;
#   4. finish when the copied tree disagrees with the source in file count or in byte count.
#
# NOTHING COPIED BY THIS SCRIPT IS COMMITTED: frontend/notenode-app/public/vditor/ is git-ignored. The committed
# parts of the mechanism are this script, the `cdn` line in useMarkdownEditor.ts and the ignore line.
# ---------------------------------------------------------------------------
set -eu

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_DIR="$REPO_ROOT/frontend/notenode-app"
SRC="$APP_DIR/node_modules/vditor"
DEST_ROOT="$APP_DIR/public/vditor"
DEST="$DEST_ROOT/dist"
STAMP="$DEST_ROOT/.p7-vditor-sync.stamp"

pin=$(sed -n 's/^[[:space:]]*"vditor":[[:space:]]*"\([0-9][^"]*\)".*/\1/p' "$APP_DIR/package.json" | head -1)
inst=$(sed -n 's/^[[:space:]]*"version":[[:space:]]*"\([0-9][^"]*\)".*/\1/p' "$SRC/package.json" 2>/dev/null | head -1)

if [ ! -d "$SRC/dist" ]; then
  echo "REFUSED: $SRC/dist is absent. Run 'npm install' in $APP_DIR first." >&2
  exit 1
fi

if [ -z "$pin" ] || [ -z "$inst" ]; then
  echo "REFUSED: could not read both versions -- package.json vditor pin='$pin', installed='$inst'." >&2
  exit 1
fi

if [ "$pin" != "$inst" ]; then
  echo "REFUSED: version lock (MASTER_PLAN P7.2). package.json pins vditor $pin; node_modules holds $inst." >&2
  exit 1
fi

if [ -e "$DEST_ROOT" ] && [ ! -e "$STAMP" ]; then
  echo "REFUSED: $DEST_ROOT exists without this script's stamp ($STAMP). Nothing here removes a directory it did not create." >&2
  exit 1
fi

if [ -e "$DEST_ROOT" ]; then
  # Only reachable when STAMP proves this script made DEST_ROOT.
  rm -rf "$DEST_ROOT"
fi

mkdir -p "$DEST_ROOT"
cp -R "$SRC/dist" "$DEST"
printf 'vditor %s synced by scripts/sync-vditor-assets.sh\n' "$pin" > "$STAMP"

src_files=$(find "$SRC/dist" -type f | wc -l)
dst_files=$(find "$DEST" -type f | wc -l)
src_bytes=$(find "$SRC/dist" -type f -exec cat {} + | wc -c)
dst_bytes=$(find "$DEST" -type f -exec cat {} + | wc -c)

if [ "$src_files" != "$dst_files" ] || [ "$src_bytes" != "$dst_bytes" ]; then
  echo "REFUSED: the copy disagrees with the source -- source $src_files files / $src_bytes bytes, copy $dst_files files / $dst_bytes bytes." >&2
  exit 1
fi

echo "OK vditor $pin: $dst_files files / $dst_bytes bytes copied into ${DEST#"$REPO_ROOT/"}/ (git-ignored)."
echo "   runtime cdn base: /vditor  (set in useMarkdownEditor.ts), so Vditor asks this app for /vditor/dist/js/<group>/..."
echo "   nothing was fetched; the source is the installed package at node_modules/vditor/dist."