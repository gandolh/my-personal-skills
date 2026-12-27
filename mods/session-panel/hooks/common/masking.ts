import { parseJson } from "./json";

const MASK = "****";

const SECRET_WORD =
  "(?:token|secret|password|passwd|api[_-]?key|authorization|private[_-]?key|access[_-]?key|credential|cookie|session[_-]?id|webhook(?:[_-]?url)?(?![\\w-])|(?<![a-z])pass(?![\\w.-])|(?<=[a-z0-9][_.-])pwd(?![\\w.-]))";

const NAME_END = "(?<!(?:id|ids|arn|type|name|count|ttl|tokens|length|policy|enabled|required))";

const VALUE_REFERENCE = `(?!["']?\\$[({])`;

const HEADER_NAME =
  "Authorization|Proxy-Authorization|PRIVATE-TOKEN|JOB-TOKEN|Cookie|Set-Cookie|X-[\\w-]{0,40}?(?:token|auth|key|secret|session|bypass)[\\w-]{0,20}|[\\w-]{1,40}-(?:token|secret|api-?key|session-?id)|api[-_]?key|access[-_]?token|auth[-_]?token|refresh[-_]?token|session[-_]?(?:id|token)|client[-_]?secret|(?<=(?:-H|--header)[ \\t=]{0,4}[\"']?)(?:token|secret|auth|session|authentication)";

const HEADER = new RegExp(
  `\\b(${HEADER_NAME})([ \\t]*(?::|=(?!=))[ \\t]*)(?!["']?\\$\\()(?:"[^"]*"|'[^']*'|(?:Bearer|Basic|token)\\s+[^\\s'"]+|[^\\s'",}&]+)`,
  "gi",
);

const AUTH_HEADER = /\b((?:Proxy-)?Authorization)([ \t]*:[ \t]*)[^\r\n'"]+/gi;

const COOKIE_HEADER = /\b((?:Set-)?Cookie)([ \t]*:[ \t]*)[^\r\n'"]+/gi;

const INI_FIELD = new RegExp(
  `(^[\\t ]*[\\w.-]{0,64}?${SECRET_WORD}[\\w.-]{0,64}${NAME_END}(?:[\\t ]+=(?!=)[\\t ]*|=[\\t ]+))(?!["']?\\$\\()[^\\s#][^\\n]*`,
  "gim",
);

const QUERY =
  /([?&](?:[\w.-]{0,64}(?:token|secret|password|passwd|passphrase|pwd|signature|key)(?<![?&][\w.-]{0,64}(?:space|issue|project|parent|board|epic|sort|group|cache|partition|idempotency)[_-]?key)|(?:[\w.-]{0,64}[_.-])?pass|sig)=)[^&\s'"#]+/gi;

const JSON_FIELD = new RegExp(
  `("[\\w.-]{0,64}?${SECRET_WORD}[\\w.-]{0,64}${NAME_END}"\\s*:\\s*)"(?:[^"\\\\]|\\\\.)*"`,
  "gi",
);

const ESCAPED_JSON_FIELD = new RegExp(
  `(\\\\"[\\w.-]{0,64}?${SECRET_WORD}[\\w.-]{0,64}${NAME_END}\\\\"\\s*:\\s*)\\\\"(?:[^"\\\\]|\\\\[^"])*\\\\"`,
  "gi",
);

const YAML_FIELD = new RegExp(
  `(^[\\t ]*[\\w.-]{0,64}?${SECRET_WORD}[\\w.-]{0,64}${NAME_END}[\\t ]*:[\\t ]+)${VALUE_REFERENCE}(?![{\\[|>])[^\\s#][^\\n]*`,
  "gim",
);

const YAML_NAMED_VALUE = new RegExp(
  `(\\bname:[\\t ]*["']?[\\w.-]{0,64}?${SECRET_WORD}[\\w.-]{0,64}["']?[\\t ]*\\r?\\n[\\t ]*(?:- )?value:[\\t ]+)${VALUE_REFERENCE}[^\\s#][^\\n]*`,
  "gi",
);

const SECURE_STRING = /("Type"\s*:\s*"SecureString"[^{}]{0,500}?"Value"\s*:\s*)"(?:[^"\\]|\\.)*"/g;

const SECURE_STRING_BEFORE = /("Value"\s*:\s*)"(?:[^"\\]|\\.)*"(?=[^{}]{0,500}?"Type"\s*:\s*"SecureString")/g;

const SECRET_NAME_FIELD = `"(?:key|name)"\\s*:\\s*"[^"\\\\]{0,128}?${SECRET_WORD}[^"\\\\]{0,128}"`;

const VALUE_AFTER_SECRET_NAME = new RegExp(
  `(${SECRET_NAME_FIELD}[^{}]{0,500}?"value"\\s*:\\s*)"(?:[^"\\\\]|\\\\.)*"`,
  "gi",
);

const VALUE_BEFORE_SECRET_NAME = new RegExp(
  `("value"\\s*:\\s*)"(?:[^"\\\\]|\\\\.)*"(?=[^{}]{0,500}?${SECRET_NAME_FIELD})`,
  "gi",
);

const ESCAPED_SECRET_NAME_FIELD = `\\\\"(?:key|name)\\\\"\\s*:\\s*\\\\"[^"\\\\]{0,128}?${SECRET_WORD}[^"\\\\]{0,128}\\\\"`;

const ESCAPED_VALUE_AFTER_SECRET_NAME = new RegExp(
  `(${ESCAPED_SECRET_NAME_FIELD}[^{}]{0,500}?\\\\"value\\\\"\\s*:\\s*\\\\")(?:[^"\\\\]|\\\\[^"])*`,
  "gi",
);

const ESCAPED_VALUE_BEFORE_SECRET_NAME = new RegExp(
  `(\\\\"value\\\\"\\s*:\\s*\\\\")(?:[^"\\\\]|\\\\[^"])*(?=\\\\"[^{}]{0,500}?${ESCAPED_SECRET_NAME_FIELD})`,
  "gi",
);

const SECRET_NAME = new RegExp(SECRET_WORD, "i");

const WEBHOOK_URL =
  /((?:\bhooks\.slack\.com\/(?:services|triggers|workflows)|\.webhook\.office\.com\/webhookb2|\bdiscord(?:app)?\.com\/api\/webhooks|\bhooks\.zapier\.com\/hooks\/catch)\/)[^\s'"<>`]+/gi;

const BEARER = /\b(Bearer)\s+[A-Za-z0-9._~+/-]+=*/g;

const KNOWN_TOKENS =
  /\b(gl(?:pat|dt|rt|ptt|cbt|ft|soat|oas)-|gh[pousr]_|github_pat_|xox[abprs]-|ATATT|AKIA|ASIA|sk-ant-|sk-|[sr]k_(?:live|test)_|AIza|ya29\.|npm_(?=[A-Za-z0-9]{36}))[A-Za-z0-9_\-=]{8,}/g;

const JWT = /(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;

const PEM =
  // eslint-disable-next-line no-restricted-syntax -- A key's text is that long, and the pattern starts only at the fixed words in front of a key.
  /(-----BEGIN [A-Z ]{0,40}PRIVATE KEY(?: BLOCK)?-----)[\s\S]{0,20000}?(-----END [A-Z ]{0,40}PRIVATE KEY(?: BLOCK)?-----)/g;

const SECRET_ASSIGNMENT =
  /(?<![-.\w?&])([A-Za-z0-9_]{0,64}(?:TOKEN|SECRET|PASSWORD|PASSWD|PASS|KEY|PWD|REDISCLI_AUTH)[A-Za-z0-9_]{0,64}=(?!=))(?!["']?\$\()("[^"]*"|'[^']*'|[^\s'"&]+)/gi;

const SECRET_FLAG =
  /(--(?!with-token(?![\w-]))[\w-]{0,40}?(?:token|password|passwd|passphrase|pass|secret-string|secret-binary|secret|bearer|api-?key|access-key)(?:=|\s+))("(?:[^"\\]|\\.)*"|'[^']*'|[^\s'"]+)/gi;

const AWS_SEGMENT = /(?<![^\s;&|(`/])(?:aws|awslocal)\s(?:[^;&|\n\\'"]|\\[\s\S]|'[^']*'|"(?:[^"\\]|\\.)*")*/g;

const AWS_VALUE_FLAG = /(\s--(?:value|plaintext)(?:=|\s+))("(?:[^"\\]|\\.)*"|'[^']*'|[^\s'"]+)/g;

const AWS_CONFIGURE_SET =
  /(\baws\s+configure\s+set\s+[\w.-]*(?:secret|token|key)[\w.-]*\s+)("[^"]*"|'[^']*'|[^\s'"]+)/gi;

const PACKAGE_CONFIG_SET =
  /(\b(?:npm|yarn|pnpm)\s+config\s+set\s+\S*(?:auth|token|password)\S*\s+)("[^"]*"|'[^']*'|[^\s'"]+)/gi;

const GH_SECRET_SET =
  /(\bgh\s+secret\s+set\b[^\n;&|]{0,300}?\s(?:-b|--body)(?:=|\s+))("(?:[^"\\]|\\.)*"|'[^']*'|[^\s'"]+)/g;

const STDIN_LOGIN = /--(?:password-stdin|with-token|token-stdin)\b/;

const PRINTED_WORDS =
  /(\b(?:echo|printf)\s)((?:[^|;&\n\\'"]|\\[\s\S]|'[^']*'|"(?:[^"\\]|\\.)*")*)\|(?!\|)((?:[^;&\n\\]|\\[\s\S])*)/g;

const HERE_STRING_LOGIN =
  /(--(?:password-stdin|with-token|token-stdin)\b[^\n;&|<]*<<<[ \t]*)("(?:[^"\\]|\\.)*"|'[^']*'|[^\s'";&|]+)/g;

const PRINT_FLAG = /^-(?:-|[neE]+)$/;

const PRINT_FORMAT = /^(?:%[-+ #0-9.]*[a-zA-Z]|\\[a-z])+$/;

const COMMAND_SUBSTITUTION = /\$\(|`/;

const OUTER_QUOTES = /^["']|["']$/g;

const SHORT_PASSWORD =
  /(\b(?:mysql\w{0,20}|mariadb\w{0,20}|sshpass|docker\s+login|podman\s+login)\b[^;&|\n]{0,300}?\s-p)(\s*)(?=[^\s-])[^\s;&|]+/g;

const REDIS_PASSWORD = /(\bredis-cli\b[^;&|\n]{0,300}?\s-a\s+)("[^"]*"|'[^']*'|[^\s'"]+)/g;

const USER_PASSWORD = /((?:^|\s)(?:-u|--user|--proxy-user)(?:=|\s*)[^\s:'"]{1,256}:)[^\s'"]+/g;

const CURL_COOKIE = /(\bcurl\b[^;&|\n]{0,300}?\s(?:-b|--cookie)(?:=|\s+))("[^"]*"|'[^']*'|[^\s'"]+)/g;

const LOGICAL_LINE = /(?:[^\n\\]|\\[\s\S])+/g;

const VARIABLES_PATH = /\bvariables\b/;

const VARIABLE_FIELD =
  /(\s(?:-f|-F|-d|--field|--raw-field|--form|--form-string|--data|--data-raw|--data-urlencode)(?:\s+|=))(?:(")value=(?:[^"\\]|\\.)*|(')value=[^']*|value=(?:"(?:[^"\\]|\\.)*"|'[^']*'|[^\s"']+))/g;

const VARIABLE_QUERY = /([?&]value=)[^&\s'"#]+/g;

const GLAB_VARIABLE_WRITE =
  /(\bglab\s+variable\s+(?:set|update)\b)((?:[^\n;&|<>"'\\]|\\[\s\S]|"(?:[^"\\]|\\.)*"|'[^']*')*)/g;

const SHELL_ARG = /(?:"(?:[^"\\]|\\.)*"|'[^']*'|\\[^\n]|[^\s"'\\])+/g;

const GLAB_VARIABLE_FLAGS_WITH_VALUE = new Set([
  "-d",
  "--description",
  "-g",
  "--group",
  "-R",
  "--repo",
  "-s",
  "--scope",
  "-t",
  "--type",
]);

const URL_PASSWORD = /(\b[a-z][a-z0-9+.-]{0,31}:\/\/[^\s/:@]{0,256}:)[^\s/@]{1,256}@/gi;

const NAMED_SECRET_MIN_LENGTH = 8;

const MAX_JSON_DEPTH = 64;

/** Replaces token values in a command or a body with `****`. Runs before a value is stored or drawn. */
export const mask = (text: string): string =>
  maskNamedJsonValues(text)
    .replace(PEM, `$1${MASK}$2`)
    .replace(WEBHOOK_URL, `$1${MASK}`)
    .replace(AUTH_HEADER, `$1$2${MASK}`)
    .replace(COOKIE_HEADER, `$1$2${MASK}`)
    .replace(HEADER, (_all, name: string, sep: string) => `${name}${sep}${MASK}`)
    .replace(QUERY, `$1${MASK}`)
    .replace(JSON_FIELD, `$1"${MASK}"`)
    .replace(ESCAPED_JSON_FIELD, `$1\\"${MASK}\\"`)
    .replace(SECURE_STRING, `$1"${MASK}"`)
    .replace(SECURE_STRING_BEFORE, `$1"${MASK}"`)
    .replace(VALUE_AFTER_SECRET_NAME, `$1"${MASK}"`)
    .replace(VALUE_BEFORE_SECRET_NAME, `$1"${MASK}"`)
    .replace(ESCAPED_VALUE_AFTER_SECRET_NAME, `$1${MASK}`)
    .replace(ESCAPED_VALUE_BEFORE_SECRET_NAME, `$1${MASK}`)
    .replace(YAML_NAMED_VALUE, `$1${MASK}`)
    .replace(YAML_FIELD, `$1${MASK}`)
    .replace(INI_FIELD, `$1${MASK}`)
    .replace(BEARER, `$1 ${MASK}`)
    .replace(KNOWN_TOKENS, `$1${MASK}`)
    .replace(JWT, MASK)
    .replace(SECRET_ASSIGNMENT, maskAssignment)
    .replace(SECRET_FLAG, `$1${MASK}`)
    .replace(AWS_CONFIGURE_SET, `$1${MASK}`)
    .replace(PACKAGE_CONFIG_SET, `$1${MASK}`)
    .replace(GH_SECRET_SET, `$1${MASK}`)
    .replace(LOGICAL_LINE, maskPipedSecrets)
    .replace(SHORT_PASSWORD, `$1$2${MASK}`)
    .replace(REDIS_PASSWORD, `$1${MASK}`)
    .replace(USER_PASSWORD, `$1${MASK}`)
    .replace(CURL_COOKIE, `$1${MASK}`)
    .replace(LOGICAL_LINE, maskLineValues)
    .replace(GLAB_VARIABLE_WRITE, maskGlabVariable)
    .replace(URL_PASSWORD, `$1${MASK}@`);

function maskPipedSecrets(line: string): string {
  if (!STDIN_LOGIN.test(line)) {
    return line;
  }
  return line.replace(PRINTED_WORDS, maskPrintedWords).replace(HERE_STRING_LOGIN, maskHereString);
}

function maskHereString(all: string, login: string, word: string): string {
  if (word.replace(OUTER_QUOTES, "").startsWith("$")) {
    return all;
  }
  return `${login}${MASK}`;
}

function maskPrintedWords(all: string, command: string, args: string, target: string): string {
  if (!STDIN_LOGIN.test(target) || COMMAND_SUBSTITUTION.test(args)) {
    return all;
  }
  return `${command}${args.replace(SHELL_ARG, maskPrintedWord)}|${target}`;
}

function maskPrintedWord(word: string): string {
  const bare = word.replace(OUTER_QUOTES, "");
  if (PRINT_FLAG.test(word) || bare.startsWith("$") || PRINT_FORMAT.test(bare)) {
    return word;
  }
  return MASK;
}

const maskAssignment = (all: string, name: string): string => {
  if (name === "key=") {
    return all;
  }
  return `${name}${MASK}`;
};

const maskNamedJsonValues = (text: string): string => {
  if (!/^\s*[[{]/.test(text) || !text.includes('"value"')) {
    return text;
  }
  const parsed = parseJson(text);
  if (parsed === undefined) {
    return text;
  }
  const secrets = new Set<string>();
  collectNamedValues(parsed, secrets, 0);
  let masked = text;
  for (const secret of secrets) {
    masked = masked.split(JSON.stringify(secret)).join(`"${MASK}"`);
  }
  return masked;
};

const collectNamedValues = (value: unknown, out: Set<string>, depth: number): void => {
  if (depth > MAX_JSON_DEPTH || value === null || typeof value !== "object") {
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectNamedValues(item, out, depth + 1);
    }
    return;
  }
  const fields = new Map(Object.entries(value));
  const secret = fields.get("value");
  if (
    typeof secret === "string" &&
    secret.length >= NAMED_SECRET_MIN_LENGTH &&
    (isSecretName(fields.get("key")) || isSecretName(fields.get("name")) || isCookie(fields))
  ) {
    out.add(secret);
  }
  for (const child of fields.values()) {
    collectNamedValues(child, out, depth + 1);
  }
};

const isSecretName = (name: unknown): boolean => typeof name === "string" && SECRET_NAME.test(name);

function isCookie(fields: ReadonlyMap<string, unknown>): boolean {
  return typeof fields.get("name") === "string" && fields.has("domain");
}

const maskLineValues = (line: string): string => maskAwsValues(maskVariableFields(line));

const maskAwsValues = (line: string): string => line.replace(AWS_SEGMENT, maskAwsSegment);

const maskAwsSegment = (segment: string): string => segment.replace(AWS_VALUE_FLAG, `$1${MASK}`);

const maskVariableFields = (line: string): string => {
  if (!VARIABLES_PATH.test(line)) {
    return line;
  }
  return line.replace(VARIABLE_FIELD, maskVariableField).replace(VARIABLE_QUERY, `$1${MASK}`);
};

const maskVariableField = (
  _all: string,
  flag: string,
  doubleQuote: string | undefined,
  singleQuote: string | undefined,
): string => `${flag}${doubleQuote ?? singleQuote ?? ""}value=${MASK}`;

type GlabVariableArgs = {
  positional: number;
  next: "value" | "flag value" | "";
};

const maskGlabVariable = (_all: string, command: string, args: string): string => {
  const read: GlabVariableArgs = { positional: 0, next: "" };
  return `${command}${args.replace(SHELL_ARG, (arg) => maskGlabVariableArg(arg, read))}`;
};

const maskGlabVariableArg = (arg: string, read: GlabVariableArgs): string => {
  const next = read.next;
  read.next = "";
  if (next === "value") {
    return MASK;
  }
  if (next === "flag value") {
    return arg;
  }
  if (arg === "-v" || arg === "--value") {
    read.next = "value";
    return arg;
  }
  if (arg.startsWith("--value=")) {
    return `--value=${MASK}`;
  }
  if (arg.startsWith("-v")) {
    return `-v${MASK}`;
  }
  if (GLAB_VARIABLE_FLAGS_WITH_VALUE.has(arg)) {
    read.next = "flag value";
    return arg;
  }
  if (arg.startsWith("-")) {
    return arg;
  }
  read.positional++;
  if (read.positional === 1) {
    return arg;
  }
  return MASK;
};
