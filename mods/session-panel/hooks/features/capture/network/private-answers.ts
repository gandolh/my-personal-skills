import { baseName } from "../../../common/format";
import { shapeCliCall } from "./cli-calls";
import { commandWords } from "./shell-prefix";
import { splitCommand } from "./shell-split";

const PRIVATE_ANSWERS = [
  /^aws secretsmanager (?:batch-)?get-secret-value$/,
  /^aws ssm get-parameters?(?:-by-path|-history)?$/,
  /^aws kms (?:decrypt|generate-data-key[\w-]*|generate-random)$/,
  /^aws (?:codeartifact|ecr) get-authorization-token$/,
  /^aws sso get-role-credentials$/,
  /^aws rds generate-db-auth-token$/,
  /^aws eks get-token$/,
  /^aws sts (?:get-session-token|assume-role[\w-]*|get-federation-token)$/,
  /^aws configure export-credentials$/,
  /^aws ecr(?:-public)? get-login-password$/,
  /^aws configure get$/,
  /^\S+ \S*\/variables(?:\/|$)/,
  /^\S+ \S*\/secrets(?:\/|$)/,
  /^\S+ \S*\/pipeline_schedules(?:\/|$)/,
];

/** A call whose answer is private by design: its answer is never kept, masked or not. */
export const answersPrivately = (target: string): boolean => PRIVATE_ANSWERS.some((rule) => rule.test(target));

const SECRET_READERS = [
  /^glab variable (?:get|list|export)\b/,
  /^gh variable get\b/,
  /^vault (?:kv )?(?:get|read)\b/,
  /^kubectl get secrets?\b/,
  /^gcloud secrets versions access\b/,
  /^op (?:read|item get)\b/,
  /^printenv\b/,
  /^awslocal (?:secretsmanager (?:batch-)?get-secret-value|ssm get-parameters?)\b/,
  /^(?:cat|less|more|head|tail|bat|grep|rg|sed|awk|strings)(?: \S+)* (?:\S*\/)?(?:\.env(?:rc|\*|[.-](?!(?:example|sample|template|dist)(?: |$))\S+)?|\.netrc|\.npmrc|\.pypirc|\.pgpass|\.git-credentials|\.aws\/credentials)(?= |$)/,
  /^(?:cat|less|more|head|tail|bat|strings)(?: \S+)* \S*[\w-]\.env(?= |$)/,
  /^(?:export(?: -p)?|(?:declare|typeset)(?: -[A-Za-z]+)*|set)$/,
];

export const readsSecrets = (command: string): boolean => splitCommand(command).some(isSecretReader);

const isSecretReader = (rawWords: string[]): boolean => {
  const words = commandWords(rawWords);
  if (words.length === 0) {
    return rawWords.some(isEnvCommand);
  }
  const line = [baseName(words[0] ?? ""), ...words.slice(1)].join(" ");
  if (SECRET_READERS.some((rule) => rule.test(line))) {
    return true;
  }
  const shape = shapeCliCall(rawWords);
  return shape !== undefined && answersPrivately(shape.target);
};

function isEnvCommand(word: string): boolean {
  return baseName(word) === "env";
}
