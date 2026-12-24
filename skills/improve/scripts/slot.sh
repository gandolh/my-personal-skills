#!/usr/bin/env bash
# Usage: slot.sh <slots> <seconds> <command...>
# Runs one heavy command at nice 10 and ends it after <seconds>. <slots> is a folder that every agent of
# the sweep shares: as many commands run at a time as its file `count` says, one when there is no such file.
# Waiters take turns in the order they came (the turn lock), so a later caller can't pass an earlier one.
# The exit code is the command's, 124 when it ran out of time, 2 when nothing was run.
[ $# -ge 3 ] && [ -d "$1" ] || { echo "usage: slot.sh <slots, a folder that exists> <seconds> <command...>" >&2; exit 2; }
slots="$1"; limit="$2"; shift 2
count=1; [ -f "$slots/count" ] && count="$(tr -d '[:space:]' < "$slots/count")"
case "$count" in '' | *[!0-9]* | 0*) echo "slot.sh: $slots/count must hold a number from 1 up" >&2; exit 2 ;; esac
exec 8> "$slots/turn.lock"; flock 8
told=""
while :; do
  for n in $(seq "$count"); do
    exec 9> "$slots/$n.lock"
    if flock -n 9; then flock -u 8; exec 8>&-; nice -n 10 timeout -k 10 "$limit" "$@" 9>&-; exit $?; fi
  done
  [ -n "$told" ] || { echo "slot.sh: waiting for a free slot ($count at a time)" >&2; told=1; }
  sleep 1
done
