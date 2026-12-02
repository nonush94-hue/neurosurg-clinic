#!/bin/sh
# Copies the platform into a test site and swaps in fixture content.
# Usage: tools/prepare-test-site.sh <scratchDir>   (expects <scratchDir>/fixtures/scores/ and guidelines.json)
set -e
SCRATCH="$1"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
test -n "$SCRATCH"
test -d "$SCRATCH/fixtures"
mkdir -p "$SCRATCH/site/platform"
DATA_DIR="$SCRATCH/fixtures" node "$HERE/tools/build-content.mjs" > /dev/null
cp -r "$HERE/." "$SCRATCH/site/platform/"
cp "$SCRATCH/fixtures/content.json" "$SCRATCH/site/platform/data/content.json"
cp "$HERE/../icon-512.png" "$SCRATCH/site/"
