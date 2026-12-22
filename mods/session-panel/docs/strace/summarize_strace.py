import collections
import json
import os
import re
import shlex
import sys

LINE = re.compile(r"^(\d+)\s+([\d.]+)\s+(\w+)\((.*)$")
COMMAND = re.compile(r"&& eval (.*) < /dev/null && pwd -P >\| \S+\s*$", re.S)
INET = re.compile(r'sin6?_port=htons\((\d+)\).*?inet(?:6)?_(?:addr|pton)\((?:AF_INET6?, )?"?([0-9a-fA-F.:]+)"?')
SECRETS = [
    (re.compile(r"(?i)(authorization:\s*(?:bearer|basic|token)\s+)[^\s'\"]+"), r"\1***"),
    (re.compile(r"(?i)(private-token:\s*)[^\s'\"]+"), r"\1***"),
    (re.compile(r"(?i)((?:token|secret|password|passwd|api[_-]?key)=)[^&\s'\"]+"), r"\1***"),
    (re.compile(r"\b(glpat-|gh[pousr]_|xox[abposr]-|ATATT|AKIA)[\w-]+"), r"\1***"),
]
NOISE = [
    ("node_modules", lambda p, line: "/node_modules/" in p or p.startswith("node_modules/")),
    ("dir walk", lambda p, line: "O_DIRECTORY" in line),
    ("shared libs", lambda p, line: re.search(r"\.so(\.|$)|/lib/|ld\.so", p)),
    ("proc/sys/dev", lambda p, line: re.match(r"/(proc|sys|dev)/", p)),
    ("locale", lambda p, line: re.search(r"locale|gconv|/usr/share/", p)),
    ("git internals", lambda p, line: "/.git/" in p or p.startswith(".git/")),
    ("ignore files", lambda p, line: p.endswith((".gitignore", ".prettierignore", ".eslintignore"))),
    ("shell startup", lambda p, line: re.search(r"(bash\.bashrc|\.bashrc|\.profile|nsswitch\.conf|/etc/passwd)$|/shell-snapshots/", p)),
    ("claude cwd file", lambda p, line: re.match(r"/tmp/claude-[0-9a-f]+-cwd$", p)),
]
LIMIT = 50


def mask(text):
    for pattern, replacement in SECRETS:
        text = pattern.sub(replacement, text)
    return text


def command_of(invocation):
    found = COMMAND.search(invocation)
    if not found:
        return ""
    try:
        parts = shlex.split(found.group(1))
    except ValueError:
        return found.group(1)
    if len(parts) == 1:
        return parts[0]
    return " ".join(parts)


def relative(path, cwd):
    if cwd and path.startswith(cwd + "/"):
        return path[len(cwd) + 1:]
    return path


def folder_of(path, depth=5):
    parts = path.split("/")[:-1]
    if path.startswith("/"):
        return "/".join(parts[: depth + 1]) or "/"
    return "/".join(parts[:depth]) or "."


def capped(items):
    unique = sorted(set(items))
    result = {"items": unique[:LIMIT], "more": max(0, len(unique) - LIMIT)}
    if result["more"]:
        folders = collections.Counter(folder_of(path) for path in unique)
        result["folders"] = dict(folders.most_common(8))
    return result


def summarize(trace_path, cwd):
    procs = collections.OrderedDict()
    for line in open(trace_path, errors="replace"):
        match = LINE.match(line)
        if not match:
            continue
        pid, _, call, rest = match.groups()
        if call == "execve":
            if " = -1 " in rest:
                continue
            argv = re.findall(r'"((?:[^"\\]|\\.)*)"', rest.split("], ")[0])
            procs[pid] = {
                "argv": mask(" ".join(argv[1:] or argv))[:160],
                "reads": [],
                "writes": [],
                "connects": [],
                "hidden": collections.Counter(),
                "failedOpens": 0,
            }
            continue
        proc = procs.get(pid)
        if proc is None:
            continue
        if call == "openat":
            found = re.match(r'(?:AT_FDCWD|\d+)(?:<([^>]*)>)?, "([^"]*)"', rest)
            target = found.group(2) if found else ""
            if found and found.group(1) and target and not target.startswith("/"):
                target = found.group(1).rstrip("/") + "/" + target
            if " = -1 " in rest:
                proc["failedOpens"] += 1
                continue
            if not target:
                continue
            if re.search(r"O_WRONLY|O_RDWR|O_CREAT", rest) and not target.startswith("/dev/"):
                proc["writes"].append(relative(target, cwd))
                continue
            label = next((name for name, test in NOISE if test(target, rest)), None)
            if label:
                proc["hidden"][label] += 1
            else:
                proc["reads"].append(relative(target, cwd))
        elif call == "connect":
            found = INET.search(rest)
            if found:
                proc["connects"].append(f"{found.group(2)}:{found.group(1)}")
    processes = []
    for pid, proc in procs.items():
        processes.append({
            "pid": int(pid),
            "argv": proc["argv"],
            "reads": capped(proc["reads"]),
            "writes": capped(proc["writes"]),
            "connects": sorted(set(proc["connects"])),
            "hidden": dict(proc["hidden"]),
            "failedOpens": proc["failedOpens"],
        })
    return processes


def main():
    trace_path, out_path, cwd, started, ended, exit_code, invocation = sys.argv[1:8]
    record = {
        "command": mask(command_of(invocation)),
        "cwd": cwd,
        "startedAt": float(started),
        "endedAt": float(ended),
        "exitCode": int(exit_code),
        "processes": summarize(trace_path, cwd),
    }
    with open(out_path + ".tmp", "w") as out:
        json.dump(record, out)
    os.replace(out_path + ".tmp", out_path)
    if os.environ.get("SESSION_PANEL_TRACE_KEEP_RAW") != "1":
        os.remove(trace_path)


if __name__ == "__main__":
    main()
