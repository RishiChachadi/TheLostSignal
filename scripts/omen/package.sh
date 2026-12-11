#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
archive="$(realpath -m "${1:-/tmp/TheLostSignal-M10A.1R-Windows.zip}")"
staging="$(mktemp -d)"
trap 'rm -rf "$staging"' EXIT

if [[ -e "$archive" ]]; then
  echo "Choose a new archive path: $archive already exists." >&2
  exit 1
fi

bundle="$staging/TheLostSignal"
mkdir -p "$bundle/game"
cp -R "$root/dist/." "$bundle/game/"
cp "$root/scripts/omen/Start-The-Lost-Signal."{cmd,ps1} "$bundle/"
cp "$root/scripts/cold-storage/benchmark.js" "$bundle/"
cp "$root/docs/OMEN_PLAYTEST.md" "$bundle/README.md"
git -C "$root" rev-parse HEAD > "$bundle/BUILD-COMMIT.txt"
(
  cd "$staging"
  zip -q -r "$archive" TheLostSignal
)
echo "$archive"
