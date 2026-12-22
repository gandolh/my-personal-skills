#!/usr/bin/env bash
case "$1" in
  *' && pwd -P >| '*) ;;
  *) exec bash -c "$1" ;;
esac

dir="${SESSION_PANEL_TRACE_DIR:-}"
if [ -z "$dir" ] || ! command -v strace >/dev/null 2>&1; then
  exec bash -c "$1"
fi

calls="execve,connect"
if [ "${SESSION_PANEL_TRACE_OPENS:-}" = "1" ]; then
  calls="execve,openat,connect"
fi

mkdir -p "$dir" && chmod 700 "$dir"
id="$(date +%s%N)-$$"
started="$(date +%s.%N)"
strace -f --seccomp-bpf -qq -ttt -yy -s 256 \
  -e trace="$calls" \
  -o "$dir/$id.st" -- bash -c "$1"
rc=$?
ended="$(date +%s.%N)"

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
setsid -f python3 -I "$here/summarize_strace.py" "$dir/$id.st" "$dir/$id.json" "$PWD" "$started" "$ended" "$rc" "$1" \
  </dev/null >/dev/null 2>&1

exit "$rc"
