import { expect, test } from "claude-code/testing";

import { mcpAnswersPrivately } from "./mcp-calls";
import { answersPrivately, readsSecrets } from "./private-answers";

test("a command that reads secrets keeps no answer, wherever it sits in the command", () => {
  const cases: readonly (readonly [string, boolean])[] = [
    ["glab variable get DB_PASSWORD && curl -s https://api.example.com/x", true],
    ["sudo -E aws secretsmanager get-secret-value --secret-id x", true],
    ["kubectl get secret db -o yaml", true],
    ["vault kv get secret/db", true],
    ["env", true],
    ["printenv GITLAB_TOKEN", true],
    ["cat .env.local", true],
    ["cat -n .env && curl -s https://api.example.com/x", true],
    ["head -n 5 config/.env; curl -s https://api.example.com/x", true],
    ["grep API_ .env && curl -s https://api.example.com/x", true],
    ["cat ~/.netrc; curl -s https://api.example.com/x", true],
    ["cat .envrc && curl -s https://api.example.com/x", true],
    ["tail -n 20 ~/.aws/credentials", true],
    ["grep -rn env src && curl -s https://api.example.com/x", false],
    ["cat docs/environment.md", false],
    ["curl -s https://api.example.com/x | jq .", false],
    ["env FOO=1 curl -s https://api.example.com/x", false],
    ["cat src/environment.ts", false],
    ["git status", false],
  ];
  for (const [command, isPrivate] of cases) {
    expect([command, readsSecrets(command)]).toEqual([command, isPrivate]);
  }
  expect(answersPrivately("aws kms generate-data-key")).toBe(true);
  expect(answersPrivately("aws codeartifact get-authorization-token")).toBe(true);
  expect(mcpAnswersPrivately("agent_browser_cookies_get")).toBe(true);
  expect(mcpAnswersPrivately("agent_browser_auth_show")).toBe(true);
  expect(mcpAnswersPrivately("getJiraIssue")).toBe(false);
});

test("env file globs, named env files and env dumps read secrets; env templates, set -e and code that names env do not", () => {
  const curl = "curl -s https://api.example.com/x";
  const cases: readonly (readonly [string, boolean])[] = [
    [`cat .env* && ${curl}`, true],
    [`cat config/prod.env; ${curl}`, true],
    [`export -p && ${curl}`, true],
    [`declare -x; ${curl}`, true],
    [`sudo env | sort; ${curl}`, true],
    [`env -0 | tr '\\0' '\\n'; ${curl}`, true],
    [`cat .env.example && ${curl}`, false],
    [`grep -n KEY .env.sample && ${curl}`, false],
    [`grep -rn process.env src && ${curl}`, false],
    [`cat src/env.ts && ${curl}`, false],
    [`cat docs/credentials.md && ${curl}`, false],
    [`set -euo pipefail; ${curl}`, false],
    [`export API_URL=https://api.example.com && ${curl}`, false],
  ];
  for (const [command, isPrivate] of cases) {
    expect([command, readsSecrets(command)]).toEqual([command, isPrivate]);
  }
});
