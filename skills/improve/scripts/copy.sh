#!/usr/bin/env bash
# Usage: copy.sh <repo> <copy>
# Makes <copy>: the tracked files of the repo's last commit, without .git, and every node_modules folder.
# The dependencies are hard links, so a file changed in place there changes in the repo too. The caches
# that tools rewrite are left out for that reason. Never edit a file or install under node_modules in a copy.
set -euo pipefail
[ $# -eq 2 ] || { echo "usage: copy.sh <repo> <copy>" >&2; exit 2; }
repo="$(cd "$1" && pwd -P)"
copy="$(realpath -m "$2")"
[ -e "$copy" ] && { echo "$copy exists already" >&2; exit 1; }
case "$copy/" in "$repo"/*) echo "the copy can't lie inside the repo" >&2; exit 1 ;; esac
git -C "$repo" rev-parse --verify -q HEAD > /dev/null || { echo "$repo has no commit to copy" >&2; exit 1; }
mkdir -p "$copy"
git -C "$repo" archive HEAD | tar -x -C "$copy"
cd "$repo"
find . -name node_modules -type d -prune -not -path "./.git/*" -print0 | while IFS= read -r -d '' d; do
  mkdir -p "$copy/$(dirname "$d")"
  cp -al "$d" "$copy/$d" || { echo "hard links need the copy on the same filesystem as the repo" >&2; exit 1; }
  rm -rf "$copy/$d/.tmp" "$copy/$d/.vite" "$copy/$d/.vite-temp" "$copy/$d/.cache" "$copy/$d/.vitest"
  find "$copy/$d" -maxdepth 3 -name "*.tsbuildinfo" -delete
done
echo "$copy"
