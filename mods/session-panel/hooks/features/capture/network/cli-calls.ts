import type { CallKind } from "../../../../types";
import type { CallShape } from "./call-shape";
import { kindOfVerb, parseUrl, urlShape } from "./call-shape";
import { AWS_RESOURCE_FLAGS, CLI_TABLE, S3_COMMANDS, S3_URI } from "./cli-rules";
import { commandWords } from "./shell-prefix";
import { splitCommand } from "./shell-split";

const HOST_LIKE = /^(?:localhost|\d{1,3}(?:\.\d{1,3}){3}|[\w-]+(?:\.[\w-]+)+)(?::\d+)?(?:[/?#]|$)/i;

/** The word that names the URL: one with a scheme, else one that looks like a host, else the first. */
const urlWord = (positional: readonly string[]): string => {
  const withScheme = positional.find((word) => /^[a-z][a-z0-9+.-]*:\/\//i.test(word));
  if (withScheme !== undefined) {
    return withScheme;
  }
  const hostLike = positional.find((word) => HOST_LIKE.test(word) && /[:/]/.test(word));
  return hostLike ?? positional[0] ?? "";
};

type ParsedArgs = { flags: Map<string, string[]>; positional: string[] };

const parseArgs = (args: string[], valueFlags: readonly string[]): ParsedArgs => {
  const flags = new Map<string, string[]>();
  const positional: string[] = [];
  const add = (flag: string, value: string) => flags.set(flag, [...(flags.get(flag) ?? []), value]);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? "";
    if (arg.startsWith("--") && arg.includes("=")) {
      const at = arg.indexOf("=");
      add(arg.slice(0, at), arg.slice(at + 1));
    } else if (valueFlags.includes(arg)) {
      add(arg, args[i + 1] ?? "");
      i++;
    } else if (SHORT_CLUSTER.test(arg)) {
      i += readCluster(arg, args[i + 1] ?? "", valueFlags, add);
    } else if (arg.startsWith("-") && arg !== "-") {
      add(arg, "");
    } else {
      positional.push(arg);
    }
  }
  return { flags, positional };
};

const GET_FLAGS = ["-G", "--get"];

const SHORT_CLUSTER = /^-[A-Za-z0-9]./;

const readCluster = (
  arg: string,
  next: string,
  valueFlags: readonly string[],
  add: (flag: string, value: string) => void,
): number => {
  for (let at = 1; at < arg.length; at++) {
    const flag = `-${arg.charAt(at)}`;
    if (valueFlags.includes(flag)) {
      const rest = arg.slice(at + 1);
      if (rest !== "") {
        add(flag, rest);
        return 0;
      }
      add(flag, next);
      return 1;
    }
    add(flag, "");
  }
  return 0;
};

const firstOf = (parsed: ParsedArgs, names: readonly string[] | undefined): string | undefined => {
  for (const name of names ?? []) {
    const values = parsed.flags.get(name);
    if (values?.length) return values[values.length - 1];
  }
  return undefined;
};

const hasAny = (parsed: ParsedArgs, names: readonly string[] | undefined) =>
  (names ?? []).some((name) => parsed.flags.has(name));

function s3Destination(positional: readonly string[]): string {
  return positional[3] ?? positional[positional.length - 1] ?? "";
}

function awsResourceWords(parsed: ParsedArgs): string[] {
  const uris = parsed.positional.slice(2).filter(isS3Uri);
  const named = AWS_RESOURCE_FLAGS.flatMap((flag) => flagWords(parsed, flag));
  return [...uris, ...tailedGroup(parsed), ...named];
}

function tailedGroup(parsed: ParsedArgs): string[] {
  const [service, operation, group] = parsed.positional;
  if (service !== "logs" || operation !== "tail" || group === undefined) {
    return [];
  }
  return [group];
}

function flagWords(parsed: ParsedArgs, flag: string): string[] {
  return (parsed.flags.get(flag) ?? []).map((value) => `${flag} ${value}`);
}

function awsSubject(service: string, parsed: ParsedArgs): string {
  const bucket = s3Bucket(parsed);
  if (bucket !== "") {
    return `s3 ${bucket}`;
  }
  const [group] = tailedGroup(parsed);
  if (group !== undefined) {
    return `logs ${group}`;
  }
  const named = firstOf(parsed, AWS_RESOURCE_FLAGS);
  if (named === undefined || named === "") {
    return "";
  }
  return `${service} ${named}`;
}

function s3Bucket(parsed: ParsedArgs): string {
  const named = firstOf(parsed, ["--bucket"]);
  if (named !== undefined && named !== "") {
    return named;
  }
  const uri = parsed.positional.slice(2).filter(isS3Uri).pop();
  if (uri === undefined) {
    return "";
  }
  return uri.slice(S3_URI.length).split("/")[0] ?? "";
}

function isS3Uri(word: string): boolean {
  return word.startsWith(S3_URI);
}

const GRAPHQL_PATH = /\/graphql$/;

const FIELD_FLAGS = ["-f", "-F", "--field", "--raw-field"];

const graphqlShape = (shape: CallShape, parsed: ParsedArgs): CallShape => {
  if (!GRAPHQL_PATH.test(shape.target)) {
    return shape;
  }
  return { ...shape, kind: graphqlKind(fieldValue(parsed, "query")) };
};

const GRAPHQL_COMMENT = /#[^\n]*/g;

const GRAPHQL_MUTATION = /(?:^|\})\s*mutation\b/;

const GRAPHQL_QUERY = /^(?:query\b|\{)/;

const graphqlKind = (query: string | undefined): CallKind => {
  if (query === undefined) {
    return "?";
  }
  const document = query.replace(GRAPHQL_COMMENT, "").trim();
  if (GRAPHQL_MUTATION.test(document)) {
    return "W";
  }
  if (GRAPHQL_QUERY.test(document)) {
    return "R";
  }
  return "?";
};

const fieldValue = (parsed: ParsedArgs, name: string): string | undefined => {
  for (const flag of FIELD_FLAGS) {
    const found = (parsed.flags.get(flag) ?? []).find((value) => value.startsWith(`${name}=`));
    if (found !== undefined) {
      return found.slice(name.length + 1);
    }
  }
  return undefined;
};

/** Reads one simple command; undefined when it is no CLI in the table. */
export const shapeCliCall = (rawWords: string[]): CallShape | undefined => {
  const words = commandWords(rawWords);
  const name = (words[0] ?? "").split("/").pop() ?? "";
  const rule = CLI_TABLE[name];
  if (!rule) return undefined;
  let args = words.slice(1);
  if (rule.subcommand) {
    if (args[0] !== rule.subcommand) return undefined;
    args = args.slice(1);
  }
  const parsed = parseArgs(args, rule.valueFlags);

  if (rule.host === "url") {
    const url = parseUrl(firstOf(parsed, ["--url"]) ?? urlWord(parsed.positional));
    if (!url) return undefined;
    const method =
      firstOf(parsed, rule.methodFlags)?.toUpperCase() ??
      (hasAny(parsed, rule.headFlags)
        ? "HEAD"
        : hasAny(parsed, rule.putFlags)
          ? "PUT"
          : hasAny(parsed, rule.bodyFlags) && !hasAny(parsed, GET_FLAGS)
            ? "POST"
            : "GET");
    return urlShape(name, method, url);
  }

  if (rule.host === "hostname-flag") {
    const endpoint = parsed.positional[0] ?? "";
    const method =
      firstOf(parsed, rule.methodFlags)?.toUpperCase() ?? (hasAny(parsed, rule.bodyFlags) ? "POST" : "GET");
    const fromUrl = /^https?:\/\//.test(endpoint) ? parseUrl(endpoint) : undefined;
    if (fromUrl) return graphqlShape(urlShape(name, method, fromUrl), parsed);
    const host = firstOf(parsed, ["--hostname"]) ?? rule.defaultHost ?? name;
    const path = endpoint.replace(/^\//, "");
    const url = parseUrl(`${host}${rule.pathPrefix ?? ""}/${path}`);
    return url ? graphqlShape(urlShape(name, method, url), parsed) : undefined;
  }

  if (rule.host === "aws") {
    const [service = "", operation = ""] = parsed.positional;
    if (!service) return undefined;
    const endpointUrl = parseUrl(firstOf(parsed, ["--endpoint-url"]) ?? "");
    const region = firstOf(parsed, ["--region"]);
    const host = endpointUrl?.host ?? (region ? `${service}.${region}.amazonaws.com` : `${service}.amazonaws.com`);
    let kind: CallKind = rule.verbs ? kindOfVerb(operation, rule.verbs) : "?";
    if (service === "s3" && S3_COMMANDS[operation]) {
      const s3 = S3_COMMANDS[operation];
      const destination = s3Destination(parsed.positional);
      kind = s3 === "by-destination" ? (destination.startsWith("s3://") ? "W" : "R") : s3;
    }
    return {
      group: host,
      via: endpointUrl?.port === "4566" ? "aws · local" : "aws",
      method: operation,
      target: `aws ${service} ${operation}`.trim(),
      endpoint: [operation, host, service, ...awsResourceWords(parsed)].join(" "),
      kind,
      subject: awsSubject(service, parsed),
    };
  }

  // A CLI with verbs and no URL (twg): the first word in either verb list decides.
  const verbs = rule.verbs ?? { read: [], write: [] };
  const verb =
    parsed.positional.find((word) => kindOfVerb(word, verbs) !== "?") ??
    parsed.positional[parsed.positional.length - 1] ??
    "";
  const fromArg = parsed.positional
    .filter((word) => /^https?:\/\//.test(word))
    .map(parseUrl)
    .find(Boolean);
  const host = parseUrl(firstOf(parsed, ["--site"]) ?? "")?.host ?? fromArg?.host ?? rule.defaultHost ?? name;
  return {
    group: host,
    via: name,
    method: verb,
    target: `${name} ${parsed.positional.join(" ")}`.trim(),
    endpoint: `${name} ${parsed.positional.join(" ")}`,
    kind: kindOfVerb(verb, verbs),
    subject: "",
  };
};

/** Every CLI call in one Bash command, in the order they appear. */
export const shapeBashCalls = (command: string): CallShape[] =>
  splitCommand(command)
    .map(shapeCliCall)
    .filter((shape): shape is CallShape => shape !== undefined);
