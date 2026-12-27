import { expect, test } from "claude-code/testing";

import { mask } from "./masking";

test("token values in a command are masked", () => {
  const command =
    'curl -H "PRIVATE-TOKEN: glpat-abc123placeholder" -H "Authorization: Bearer abc.def" "https://gitlab.com/api/v4/x?private_token=abc123placeholder&page=2"';
  const masked = mask(command);
  expect(masked).not.toContain("abc123placeholder");
  expect(masked).not.toContain("abc.def");
  expect(masked).toContain("page=2");
  expect(mask('{"access_token": "abc123placeholder", "name": "x"}')).toBe('{"access_token": "****", "name": "x"}');
  expect(mask("X-Api-Key: abc123placeholder")).toBe("X-Api-Key: ****");
});

test("secrets in a shell command are masked, and common flags that look alike are kept", () => {
  expect(mask("GITLAB_TOKEN=abc123placeholder glab api user")).toBe("GITLAB_TOKEN=**** glab api user");
  expect(mask("export API_KEY=abc123placeholder")).toBe("export API_KEY=****");
  expect(mask("twg --token=abc123placeholder jira get")).toBe("twg --token=**** jira get");
  expect(mask("twg --password abc123placeholder")).toBe("twg --password ****");
  expect(mask("mysql -uroot -pabc123placeholder shop")).toBe("mysql -uroot -p**** shop");
  expect(mask("curl -u admin:abc123placeholder https://x")).toBe("curl -u admin:**** https://x");
  expect(mask("git clone https://deploy:abc123placeholder@gitlab.com/a/b.git")).toBe(
    "git clone https://deploy:****@gitlab.com/a/b.git",
  );
  const plain = "mkdir -p src && git log -p && docker run -p 8080:80 x";
  expect(mask(plain)).toBe(plain);
});

const FAKE = ["placeholder", "not", "real", "7f3a"].join("-");

/** The first or last line of a key, put together here so that no scanner takes this file for a leak. */
function keyLine(words: string): string {
  return `-----${words} PRIVATE KEY-----`;
}

const FAKE_JWT_HEADER = "eyJ" + "hbGciOiJIUzI1NiJ9";

const FAKE_JWT = [FAKE_JWT_HEADER, "eyJzdWIiOiIxMjM0In0", "c2lnbmF0dXJlZmFrZQ"].join(".");

const HIDDEN: readonly (readonly [string, string])[] = [
  [
    "escaped JSON in a shell string",
    `curl -X POST localhost:3000/api/v1/auth/login -d "{\\"username\\":\\"admin\\",\\"password\\":\\"${FAKE}\\"}"`,
  ],
  ["a JSON key that only contains the word", `{"Credentials": {"AccessKeyId": "x", "SecretAccessKey": "${FAKE}"}}`],
  ["a SecureString value", `{"Parameter": {"Name": "/app/db", "Type": "SecureString", "Value": "${FAKE}"}}`],
  ["a YAML field", `database:\n  password: ${FAKE}\n`],
  ["a cookie header", `curl -H "Cookie: sid=${FAKE}" https://api.example.com/x`],
  ["an auth token header", `curl -H "X-Auth-Token: ${FAKE}" https://api.example.com/x`],
  ["an OAuth bearer flag", `curl --oauth2-bearer ${FAKE} https://api.example.com/x`],
  ["a curl cookie flag", `curl -b "sid=${FAKE}" https://api.example.com/x`],
  ["a wget password flag", `wget --http-password ${FAKE} https://api.example.com/x`],
  ["a docker login password", `docker login -u me -p ${FAKE} registry.example.com`],
  ["an sshpass password", `sshpass -p ${FAKE} ssh deploy@host`],
  ["a bare JWT", `token is ${FAKE_JWT}`],
  ["a CI variable written with glab", `glab api -X POST projects/1/variables -f key=DB_PASSWORD -f value=${FAKE}`],
  ["a clone URL with a password", `git clone https://oauth2:${FAKE}@gitlab.com/a/b.git`],
  ["a private key block", `${keyLine("BEGIN RSA")}\n${FAKE}\n${keyLine("END RSA")}`],
  ["an INI secret", `aws_secret_access_key = ${FAKE}`],
  ["an INI session token", `aws_session_token = ${FAKE}`],
  ["the second pair of a cookie header", `curl -H "Cookie: theme=dark; sid=${FAKE}" https://api.example.com/x`],
  ["a bare token header", `curl -H "token: ${FAKE}" https://api.example.com/x`],
  ["a bare secret header", `curl -H "secret: ${FAKE}" https://api.example.com/x`],
  ["a bare auth header", `curl -H "auth: ${FAKE}" https://api.example.com/x`],
  ["a bare session header", `curl -H "session: ${FAKE}" https://api.example.com/x`],
  ["a bare authentication header", `curl -H "authentication: ${FAKE}" https://api.example.com/x`],
  [
    "a header that opens a protected preview",
    `curl -H "x-vercel-protection-bypass: ${FAKE}" http://localhost:3000/api/v1/x`,
  ],
  ["a quoted CI variable value", `glab api -X POST projects/1/variables -f key=DB_HOST -f value="${FAKE}"`],
  ["a CI variable value before the path", `glab api -X POST -f key=DB_HOST -f value=${FAKE} projects/1/variables`],
  [
    "a CI variable value on a continued line",
    `glab api -X POST projects/1/variables \\\n  -f key=DB_HOST \\\n  -f value=${FAKE}`,
  ],
  ["glab variable set with the value", `glab variable set DB_HOST ${FAKE}`],
  ["glab variable set after a flag", `glab variable set -R grp/proj DB_HOST "${FAKE} x"`],
  ["glab variable set -v", `glab variable set DB_HOST -v ${FAKE}`],
  ["glab variable update --value", `glab variable update DB_HOST --value=${FAKE}`],
  [
    "a CI variable sent as a curl form field",
    `curl --request POST "https://gitlab.com/api/v4/projects/1/variables" --form "key=DB_HOST" --form "value=${FAKE}"`,
  ],
  ["an SSM parameter value", `aws ssm put-parameter --name /app/db --value '${FAKE}' --type SecureString`],
  ["an SSM parameter value after =", `aws ssm put-parameter --name /app/db --value=${FAKE}`],
  ["an SSM parameter value on a continued line", `aws ssm put-parameter \\\n  --name /app/db \\\n  --value ${FAKE}`],
  ["a secret string", `aws secretsmanager put-secret-value --secret-id x --secret-string ${FAKE}`],
  [
    "a secret string of escaped JSON",
    `aws secretsmanager create-secret --name x --secret-string "{\\"user\\":\\"a\\",\\"pwd\\":\\"${FAKE}\\"}"`,
  ],
  ["a secret binary", `aws secretsmanager put-secret-value --secret-id x --secret-binary ${FAKE}`],
  ["a KMS plaintext", `aws kms encrypt --key-id alias/x --plaintext ${FAKE}`],
  ["a value named by its key", `[{"key":"DEPLOY_TOKEN","value":"${FAKE}"}]`],
  ["a value named by its name", `{"name": "DB_PASSWORD", "value": "${FAKE}"}`],
  ["a value before its name", `{"value": "${FAKE}", "name": "DB_PASSWORD"}`],
  ["a value with a brace, named by its key", `{"key":"DEPLOY_TOKEN","value":"a{b${FAKE}"}`],
  ["a named value next to a nested object", `{"tags":{},"name":"DB_PASSWORD","value":"${FAKE}","meta":{}}`],
  ["a Slack webhook URL", `curl -X POST https://hooks.slack.com/services/T000/B000/${FAKE} -d '{"text":"hi"}'`],
  ["a Teams webhook URL", `curl -X POST https://example.webhook.office.com/webhookb2/${FAKE}/IncomingWebhook/a/b`],
  ["a webhook URL in a JSON field", `{"SLACK_WEBHOOK_URL":"https://example.com/${FAKE}"}`],
  ["a JWT with a long payload", `token is ${FAKE_JWT_HEADER}.${"a".repeat(5000)}${FAKE}.c2lnbmF0dXJlZmFrZQ`],
  ["a JSON cookie header", `{"headers": {"Cookie": "sid=${FAKE}"}}`],
  ["a HAR cookie", `[{"name":"Cookie","value":"sid=${FAKE}"}]`],
  ["a session id cookie", `[{"name":"JSESSIONID","value":"${FAKE}"}]`],
  [
    "an escaped value named by its key",
    `curl -d "[{\\"key\\":\\"X_TOKEN\\",\\"value\\":\\"${FAKE}\\"}]" https://api.example.com/x`,
  ],
  [
    "an escaped value before its name",
    `curl -d "{\\"value\\":\\"${FAKE}\\",\\"key\\":\\"X_TOKEN\\"}" https://api.example.com/x`,
  ],
  ["a value, a nested object, then its name", `{"value":"${FAKE}","meta":{"a":1},"key":"X_TOKEN"}`],
  ["a name, a nested object, then its value", `{"key":"X_TOKEN","meta":{"a":1},"value":"${FAKE}"}`],
  ["an Authorization header with another scheme", `curl -H "Authorization: SSWS ${FAKE}" https://api.example.com/x`],
  ["a double-quoted YAML value", `MYSQL_ROOT_PASSWORD: "${FAKE}"`],
  ["a Kubernetes env value", `env:\n  - name: DB_PASSWORD\n    value: "${FAKE}"\n`],
  ["a MySQL password variable", `MYSQL_PWD=${FAKE} mysql -uroot shop`],
  ["a redis-cli auth variable", `REDISCLI_AUTH=${FAKE} redis-cli ping`],
  ["a redis-cli password", `redis-cli -h cache -a ${FAKE} ping`],
  ["a --pass flag", `redis-cli --pass ${FAKE} ping`],
  ["gh secret set --body", `gh secret set DEPLOY_KEY --body ${FAKE}`],
  ["aws configure set of a secret", `aws configure set aws_secret_access_key ${FAKE}`],
  ["npm config set of a token", `npm config set //registry.example.org/:_authToken ${FAKE}`],
  ["a password piped into --password-stdin", `echo ${FAKE} | docker login -u me --password-stdin registry.example.com`],
  ["an Azure signature", `curl "https://a.blob.core.windows.net/c/b?sp=rw&sig=${FAKE}"`],
  ["an AWS signature", `curl "https://b.s3.amazonaws.com/k?X-Amz-Signature=${FAKE}"`],
  ["a Discord webhook URL", `curl -X POST https://discord.com/api/webhooks/123/${FAKE}`],
  ["a GitHub app token", `ghs_${FAKE}`],
  ["a GitLab runner token", `glrt-${FAKE}`],
  ["a Stripe live key", `sk_live_${FAKE}`],
  ["a PGP private key block", `-----BEGIN PGP PRIVATE KEY BLOCK-----\n${FAKE}\n-----END PGP PRIVATE KEY BLOCK-----`],
  [
    "a CI variable value sent with -d",
    `curl -X POST https://gitlab.com/api/v4/projects/1/variables -d key=DB_HOST -d value=${FAKE}`,
  ],
  [
    "a CI variable value in the query",
    `curl -X POST "https://gitlab.com/api/v4/projects/1/variables?key=DB_HOST&value=${FAKE}"`,
  ],
  ["an SSM value through awslocal", `awslocal ssm put-parameter --name /app/db --value ${FAKE}`],
  [
    "a licence key in the query",
    `curl -O "https://download.example.com/geoip?edition_id=City&license_key=${FAKE}&suffix=tar.gz"`,
  ],
  [
    "an application key and a subscription key in the query",
    `curl "https://api.example.com/v1/query?application_key=${FAKE}&subscription-key=${FAKE}"`,
  ],
  ["a password sent as pass", `curl -d "user=dev&pass=${FAKE}" https://a.example/login`],
  [
    "an SSM value with a quoted ampersand",
    `aws ssm put-parameter --name /app/db --type SecureString --value '${FAKE}&2;x|y'`,
  ],
  [
    "an SSM value through aws called by its path",
    `/usr/local/bin/aws ssm put-parameter --name /app/db --value ${FAKE}`,
  ],
];

const KEPT: readonly string[] = [
  "cp -pr a b",
  "mkdir -pv src/x",
  "ssh -p2222 deploy@host",
  "sort --key=2 file.txt",
  `jq '.key=="x"' data.json`,
  "git checkout -b feature-x",
  "TOKEN=$(curl -s https://api.example.com/token)",
  'TOKEN="$(curl -s https://api.example.com/token)"',
  "git log --author=alice",
  `jq ".[] | {iid, author: .author.username}" mrs.json`,
  "curl http://auth-service:8080/users/1",
  "glab api 'projects/1/merge_requests?author_username=alice'",
  `jq '.token=="x"' data.json`,
  "curl http://auth:8080/x",
  "obj.session = load()",
  "auth:\n  user: admin",
  "session_timeout = 30",
  `{"key":"color","value":"red"}`,
  `{"name":"theme","value":"dark"}`,
  "glab variable get DB_HOST",
  "glab api projects/1/variables",
  "aws secretsmanager get-secret-value --secret-id prod/db",
  "curl -s https://hooks.example.com/services/x",
  'git commit -m "auth: fix the login redirect"',
  "redis-cli get session:42",
  "tmux attach -t session:1",
  "cd infra/aws && kubectl set env deploy/x --value=abc",
  "aws sts get-caller-identity; mytool --value 42",
  `{"webhookId":"wh_123"}`,
  "webhook_id: 12",
  `{"name":"webhook-notifications","value":"enabled"}`,
  "max_tokens = 4096",
  "token_ttl = 3600",
  "secret_name = prod/db",
  `{"SecretArn":"arn:aws:secretsmanager:eu-west-1:1:secret:x"}`,
  `{"token_type":"Bearer"}`,
  "glab api -X POST projects/1/variables -f key=DB_HOST",
  'curl "https://api.example.com/x?spaceKey=ENG&issueKey=AB-1"',
  'password: "${DB_PASSWORD}"',
  'echo "$GITLAB_TOKEN" | docker login --password-stdin registry.example.com',
];

test("masking hides each secret shape and keeps commands that only look alike", () => {
  for (const [name, text] of HIDDEN) {
    expect([name, mask(text).includes(FAKE)]).toEqual([name, false]);
  }
  expect(mask(`token is ${FAKE_JWT}`)).not.toContain("eyJ");
  expect(mask(`npm_${"a1".repeat(18)}`)).toBe("npm_****");
  for (const command of KEPT) {
    expect(mask(command)).toBe(command);
  }
});

/**
 * Without a bound, the engine still reads a line fast up to about 300,000 characters, or when the line lacks a text the
 * pattern needs. So the lines are longer than that, and some end with such a text.
 */
const LONG = 400_000;

const LONG_LINES: readonly (readonly [string, (length: number) => string])[] = [
  ["dots without spaces, and an address", (length) => `${fill("a.", length)}x https://y`],
  ["the word key without spaces", (length) => `${fill("key", 4 * length)}=x`],
  ["the start of a token, and a header", (length) => `${fill("eyJ-", length)} x-my-token: y`],
  ["aws --value", (length) => `aws ${fill(" --value", length)}`],
  ["variables with open fields", (length) => `variables ${fill('-f "value=', length)}`],
  ["glab variable set", (length) => fill("glab variable set ", length)],
  ["JSON with open token values", (length) => `{${fill('"key":"token', length)} "value"`],
  ["JSON with open values after a secret's name", (length) => `{"key":"x_token",${fill('"value":"', length)}`],
  // An address alone is read too fast to be measured, so words follow it.
  ["a webhook's address", (length) => `${fill("hooks.slack.com/services/", length)}${fill(" x", length)}`],
  ["lines of a credentials file", (length) => fill("\naws_secret_access_key ", length)],
  ["--secret-string with escapes", (length) => `--secret-string ${fill('"\\\\', length)}`],
  ["a list with open values", (length) => `[${fill('{"key":"X_TOKEN","value":"', length)}]`],
  ["escaped JSON in a body", (length) => `curl -d "${fill('\\"value\\":\\"', length)}"`],
  ["words echoed to a login", (length) => `echo ${fill("x ", length)}| docker login --password-stdin`],
  ["YAML values after a secret's name", (length) => `name: token\n${fill("  value: x\n", length)}`],
  ["many echo commands", (length) => fill("echo w1234 ; ", length)],
];

for (const [name, line] of LONG_LINES) {
  test(`masking a line four times as long takes less than eight times as long: ${name}`, { timeoutMs: 60_000 }, () => {
    let length = LONG;
    let small = fastest(() => quarterTime(line(length / 4)));
    while (small < 1) {
      length *= 2;
      small = fastest(() => quarterTime(line(length / 4)));
    }
    expect(growth(line(length / 4), small, line(length))).toBeLessThan(8);
  });
}

function fill(unit: string, length: number): string {
  return unit.repeat(Math.ceil(length / unit.length));
}

/**
 * How many times as long the whole line takes as its quarter. Beside many busy programs three rounds can all be slow for
 * one of the two, so a result that would fail gets up to six more. Above 32 it stands at once: no pause makes four into
 * that.
 */
function growth(quarter: string, smallest: number, whole: string): number {
  let small = smallest;
  let big = fastest(() => timeOf(whole));
  for (let extra = 0; extra < 6 && big / small >= 8 && big / small <= 32; extra++) {
    small = Math.min(small, quarterTime(quarter));
    big = Math.min(big, timeOf(whole));
  }
  return big / small;
}

/** The best of three: a pause of the machine makes one run slow, and rarely all three. */
function fastest(time: () => number): number {
  return Math.min(time(), time(), time());
}

/**
 * Four reads in a row, so that both sizes keep the processor for about as long. One read of a quarter can end before the
 * machine gives the processor to another program, and the whole line never does.
 */
function quarterTime(line: string): number {
  return (timeOf(line) + timeOf(line) + timeOf(line) + timeOf(line)) / 4;
}

/** Milliseconds. */
function timeOf(line: string): number {
  const started = performance.now();
  mask(line);
  return performance.now() - started;
}

test("a cookie in a saved browser state is masked whatever its name, and its name and domain stay", () => {
  const state = JSON.stringify({
    cookies: [{ name: "connect.sid", value: "abc123placeholder", domain: "localhost" }],
  });
  expect(mask(state)).toBe('{"cookies":[{"name":"connect.sid","value":"****","domain":"localhost"}]}');
});

test("a secret piped into a login is masked", () => {
  expect(mask("echo abc123placeholder | docker login -u x --password-stdin")).toBe(
    "echo **** | docker login -u x --password-stdin",
  );
});

test("a secret piped with printf, through another command or across a line break is masked; a format and a variable stay", () => {
  const cases: readonly (readonly [string, string])[] = [
    [
      "printf '%s' 'abc123placeholder' | docker login -u me --password-stdin",
      "printf '%s' **** | docker login -u me --password-stdin",
    ],
    [
      "echo -n abc123placeholder | base64 -d | docker login --password-stdin",
      "echo -n **** | base64 -d | docker login --password-stdin",
    ],
    ["echo abc123placeholder \\\n  | gh auth login --with-token", "echo **** \\\n  | gh auth login --with-token"],
    [
      'printf "%s" "$CI_JOB_TOKEN" | docker login --password-stdin',
      'printf "%s" "$CI_JOB_TOKEN" | docker login --password-stdin',
    ],
    [
      "echo hi | cat; docker login --password-stdin < token.txt",
      "echo hi | cat; docker login --password-stdin < token.txt",
    ],
  ];
  for (const [text, masked] of cases) {
    expect(mask(text)).toBe(masked);
  }
});

test("a here-string into a login is masked, and an echo before || keeps its words", () => {
  const cases: readonly (readonly [string, string])[] = [
    ["docker login -u me --password-stdin <<< 'abc123placeholder'", "docker login -u me --password-stdin <<< ****"],
    ['gh auth login --with-token <<< "abc123placeholder"', "gh auth login --with-token <<< ****"],
    ['docker login --password-stdin <<< "$CI_JOB_TOKEN"', 'docker login --password-stdin <<< "$CI_JOB_TOKEN"'],
    [
      "echo starting || cat token.txt | docker login --password-stdin",
      "echo starting || cat token.txt | docker login --password-stdin",
    ],
  ];
  for (const [text, masked] of cases) {
    expect(mask(text)).toBe(masked);
  }
});

test("a field named pass or pwd is masked in YAML, INI and name and value JSON; passed and bypass stay", () => {
  const cases: readonly (readonly [string, string])[] = [
    ["DB_PASS: abc123placeholder", "DB_PASS: ****"],
    ["smtp_pass = abc123placeholder", "smtp_pass = ****"],
    ["  admin_pwd: abc123placeholder", "  admin_pwd: ****"],
    ['{"name":"REDIS_PASS","value":"abc123placeholder"}', '{"name":"REDIS_PASS","value":"****"}'],
    ["tests:\n  passed: 12\n  bypass: true", "tests:\n  passed: 12\n  bypass: true"],
  ];
  for (const [text, masked] of cases) {
    expect(mask(text)).toBe(masked);
  }
});

test("a name that only starts with pass, a bare pwd and a password policy keep their values", () => {
  const kept = [
    "pass_rate: 0.95",
    "pass-through: enabled",
    "pwd: /home/me/app",
    '{"pwd":"/home/me/app"}',
    "password_policy: strict",
    "password_required: true",
    '{"name":"PASS_RATE","value":"0.95"}',
  ];
  for (const text of kept) {
    expect(mask(text)).toBe(text);
  }
});

test("masking leaves the text around a secret as it was", () => {
  const cases: readonly (readonly [string, string])[] = [
    ["curl -H 'Cookie: sid=abc123placeholder' https://a.example/x", "curl -H 'Cookie: ****' https://a.example/x"],
    [
      'curl -H "Authorization: Bearer abc123placeholder" https://a.example/x',
      'curl -H "Authorization: ****" https://a.example/x',
    ],
    ['{"user":"ana","password":"abc123placeholder","id":7}', '{"user":"ana","password":"****","id":7}'],
    ["curl 'https://a.example/x?api_key=abc123placeholder&page=2'", "curl 'https://a.example/x?api_key=****&page=2'"],
  ];
  for (const [text, masked] of cases) {
    expect(mask(text)).toBe(masked);
  }
});
