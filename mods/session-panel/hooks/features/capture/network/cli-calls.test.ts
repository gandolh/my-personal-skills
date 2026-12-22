import { expect, test } from "claude-code/testing";

import { mask } from "../../../common/masking";
import { shapeBashCalls } from "./cli-calls";
import { answersPrivately } from "./private-answers";

const one = (command: string) => {
  const shapes = shapeBashCalls(command);
  expect(shapes).toHaveLength(1);
  return shapes[0]!;
};

test("curl: a GET reads, a body or -X POST writes, a method it cannot read is unsure", () => {
  expect(one("curl -s https://gitlab.com/api/v4/projects/1")).toMatchObject({
    group: "gitlab.com",
    method: "GET",
    kind: "R",
  });
  expect(
    one("curl -X POST localhost:3000/api/v1/inventory-stock-reports/refresh-all-figures -d @new.json"),
  ).toMatchObject({
    group: "localhost:3000",
    method: "POST",
    kind: "W",
    target: "POST /api/v1/inventory-stock-reports/refresh-all-figures",
  });
  expect(one("curl --data '{\"a\":1}' http://localhost:3000/api/v1/x").kind).toBe("W");
  expect(one('curl -X "$METHOD" https://example.com/a').kind).toBe("?");
});

test("wget: a GET reads, --post-data writes, a method it cannot read is unsure", () => {
  expect(one("wget -qO- https://example.com/a.json")).toMatchObject({
    group: "example.com",
    kind: "R",
  });
  expect(one("wget --post-data a=1 https://example.com/b")).toMatchObject({
    method: "POST",
    kind: "W",
  });
  expect(one('wget --method="$M" https://example.com/c').kind).toBe("?");
});

test("glab api: a path reads, -f or -X POST writes, a method it cannot read is unsure", () => {
  expect(one("glab api projects/:id/merge_requests/4321/discussions")).toMatchObject({
    group: "gitlab.com",
    via: "glab",
    method: "GET",
    kind: "R",
  });
  expect(one("glab api projects/1/merge_requests/4321/notes -f body=hi")).toMatchObject({ method: "POST", kind: "W" });
  expect(one("glab api -X PUT projects/1/merge_requests/4321 -f title=x").kind).toBe("W");
  expect(one('glab api --method "$M" projects/1').kind).toBe("?");
  expect(shapeBashCalls("glab mr view 4321")).toHaveLength(0);
});

test("gh api: a path reads, -f writes, a method it cannot read is unsure", () => {
  expect(one("gh api repos/data-goblin/claude-code-filetree")).toMatchObject({
    group: "api.github.com",
    kind: "R",
  });
  expect(one("gh api repos/o/r/issues -f title=x").kind).toBe("W");
  expect(one('gh api -X "$M" repos/o/r').kind).toBe("?");
});

test("aws: get-, list-, describe- read; put-, create-, delete-, send-, update- write; other verbs are unsure", () => {
  expect(one("aws --endpoint-url http://localhost:4566 sqs list-queues")).toMatchObject({
    group: "localhost:4566",
    via: "aws · local",
    kind: "R",
  });
  expect(one("aws s3api put-object --bucket b --key k --body f")).toMatchObject({
    group: "s3api.amazonaws.com",
    kind: "W",
  });
  expect(one("aws --region eu-west-1 sqs send-message --queue-url q --message-body x")).toMatchObject({
    group: "sqs.eu-west-1.amazonaws.com",
    kind: "W",
  });
  expect(one("aws sqs purge-queue --queue-url q").kind).toBe("?");
  expect(one("aws s3 cp ./a.txt s3://bucket/a.txt").kind).toBe("W");
  expect(one("aws s3 cp s3://bucket/a.txt ./a.txt").kind).toBe("R");
});

test("twg: read verbs read, write verbs write, other verbs are unsure", () => {
  expect(one("twg confluence content get 1300463627 --detail full")).toMatchObject({
    group: "twg",
    method: "get",
    kind: "R",
  });
  expect(one("twg jira issue update AB-1234").kind).toBe("W");
  expect(one("twg jira issue frobnicate AB-1234").kind).toBe("?");
});

test("Bash: other commands stay out; one command can hold several calls", () => {
  expect(shapeBashCalls("ls -la && git status")).toHaveLength(0);
  const shapes = shapeBashCalls("cd /tmp && curl -s https://a.example/x | jq . ; glab api projects/1");
  expect(shapes.map((shape) => shape.group)).toEqual(["a.example", "gitlab.com"]);
  expect(one("FOO=1 sudo curl https://a.example/y").group).toBe("a.example");
});

test("the Bash parser finds calls in loops, wrappers and subshells, takes the URL over a flag value, and skips here-documents", () => {
  const groups = (command: string) => shapeBashCalls(command).map((call) => `${call.method} ${call.group}`);
  expect(groups("curl -D - https://api.example.com/x")).toEqual(["GET api.example.com"]);
  expect(groups("curl --max-filesize 100 https://api.example.com/x")).toEqual(["GET api.example.com"]);
  expect(groups("for id in 1 2; do curl -X DELETE https://api.example.com/x/$id; done")).toEqual([
    "DELETE api.example.com",
  ]);
  expect(groups("timeout 10 curl -X POST https://api.example.com/x")).toEqual(["POST api.example.com"]);
  expect(groups("cat ids | xargs -I {} curl -X POST https://api.example.com/{}")).toEqual(["POST api.example.com"]);
  expect(groups("TOKEN=$(curl -s https://api.example.com/token)")).toEqual(["GET api.example.com"]);
  expect(groups("cat > a.sh <<'EOF'\ncurl -X POST https://api.example.com/x\nEOF\nchmod +x a.sh")).toEqual([]);
});

test("the Bash parser reads $( ) inside double quotes and here-documents a shell runs, and skips the rest", () => {
  const groups = (command: string) => shapeBashCalls(command).map((call) => `${call.method} ${call.group}`);
  expect(groups('RESP="$(curl -s -X POST http://localhost:3000/api/v1/x -d @b.json)"')).toEqual([
    "POST localhost:3000",
  ]);
  expect(groups('echo "id: `curl -s -X POST http://localhost:3000/api/v1/x`"')).toEqual(["POST localhost:3000"]);
  expect(groups("bash <<'EOF'\ncurl -X POST https://api.example.com/x\nEOF")).toEqual(["POST api.example.com"]);
  expect(groups("ssh deploy@host <<EOF\ncurl -X DELETE http://localhost:3000/x/1\nEOF")).toEqual([
    "DELETE localhost:3000",
  ]);
  expect(groups('echo "use cat <<EOF to write"\ncurl -X POST https://api.example.com/x')).toEqual([
    "POST api.example.com",
  ]);
  expect(groups("cat <<\\EOF > a.sh\ncurl -X POST https://api.example.com/x\nEOF")).toEqual([]);
  expect(groups("git commit -m \"$(cat <<'EOF'\nUse curl -X POST https://api.example.com/x\nEOF\n)\"")).toEqual([]);
});

test("the Bash parser reads past a here-document inside $( ), with a quote or a bracket in its body", () => {
  const calls = (command: string) => shapeBashCalls(command).map((call) => `${call.kind} ${call.endpoint}`);
  expect(
    calls("git commit -m \"$(cat <<'EOF'\nFix the user's bug\nEOF\n)\" && curl -X POST localhost:3000/api/v1/x"),
  ).toEqual(["W POST localhost:3000/api/v1/x"]);
  expect(
    calls(
      "glab mr note 12 -m \"$(cat <<'EOF'\nIt's fixed\nEOF\n)\" && glab api -X PUT projects/1/merge_requests/12/discussions/abc -f resolved=true",
    ),
  ).toEqual(["W PUT gitlab.com/api/v4/projects/1/merge_requests/12/discussions/abc"]);
  for (const body of ["It's fixed now", "fix (part 1"]) {
    expect(
      calls(
        `glab api -X POST -f body="$(cat <<'EOF'\n${body}\nEOF\n)" projects/1/merge_requests/2/discussions/abc/notes`,
      ),
    ).toEqual(["W POST gitlab.com/api/v4/projects/1/merge_requests/2/discussions/abc/notes"]);
  }
  expect(calls('echo "$(curl -X POST localhost:3000/api/v1/xy')).toEqual(["W POST localhost:3000/api/v1/xy"]);
});

test("a here-document is read as commands only when a shell runs its body", () => {
  const body = "\ncurl -X DELETE http://localhost:3000/x\nEOF";
  const runs = (command: string) => shapeBashCalls(`${command}${body}`);
  for (const command of [
    "bash <<'EOF'",
    "bash -euo pipefail <<'EOF'",
    "bash -s -- arg <<'EOF'",
    "sudo bash <<'EOF'",
    "ssh -i ~/.ssh/key deploy@host <<EOF",
    "ssh deploy@host 'bash -s' <<'EOF'",
    "cat <<'EOF' | bash",
    "cat <<'EOF' | ssh deploy@host",
    "sudo -u deploy bash <<'EOF'",
    "sudo -E bash -s <<'EOF'",
    "docker exec -i api sh <<'EOF'",
    "docker compose exec -T api bash <<'EOF'",
    "kubectl exec -i pod -- bash <<'EOF'",
    "ssh -p 2222 deploy@host <<EOF",
    "cat <<'EOF' | sudo bash",
  ]) {
    expect([command, runs(command).length]).toEqual([command, 1]);
  }
  for (const command of [
    "ssh deploy@host 'cat > /tmp/run.sh' <<'EOF'",
    "bash -c 'cat > x.sh' <<'EOF'",
    "bash deploy.sh <<EOF",
    "echo ssh <<EOF",
    "git -C /home/u/bash log <<EOF",
    "cat <<'EOF' | bash x.sh",
    "cat <<'EOF' || bash",
    "docker exec -i api tee /tmp/run.sh <<'EOF'",
    "kubectl exec -i pod -- cat <<'EOF'",
  ]) {
    expect([command, runs(command).length]).toEqual([command, 0]);
  }
});

test("the Bash parser skips a # comment, and keeps a # inside a word", () => {
  const calls = (command: string) => shapeBashCalls(command).map((call) => `${call.kind} ${call.endpoint}`);
  expect(
    calls(
      "# Check the reader's queue first\ncurl -s localhost:3000/api/v1/reports/queue\ncurl -X POST localhost:3000/api/v1/reports/1/annotate",
    ),
  ).toEqual(["R GET localhost:3000/api/v1/reports/queue", "W POST localhost:3000/api/v1/reports/1/annotate"]);
  expect(calls('X="$(# it\'s (here\ncurl -X POST localhost:3000/a)" && curl -X PUT localhost:3000/b')).toEqual([
    "W POST localhost:3000/a",
    "W PUT localhost:3000/b",
  ]);
  expect(calls("curl http://localhost:3000/x#frag -X POST")).toEqual(["W POST localhost:3000/x"]);
});

test("deep $( ) nesting does not throw, and a shallow nest still finds its call", () => {
  const nest = (levels: number) => {
    let command = "curl -X POST localhost:3000/a";
    for (let level = 0; level < levels; level++) {
      command = `echo "$(${command})"`;
    }
    return command;
  };
  expect(() => shapeBashCalls(nest(20_000))).not.toThrow();
  expect(shapeBashCalls(nest(10)).map((call) => call.endpoint)).toEqual(["POST localhost:3000/a"]);
});

test("a call whose answer holds secrets keeps no answer", () => {
  const cases: readonly (readonly [string, boolean])[] = [
    ["POST /api/v4/projects/1/variables", true],
    ["PUT /api/v4/projects/1/variables/DB_PASSWORD", true],
    ["aws configure get", true],
    ["aws secretsmanager batch-get-secret-value", true],
    [one("aws ssm get-parameter-history --name /app/db --with-decryption").target, true],
    [one("glab api projects/1/pipeline_schedules/5").target, true],
    ["PUT /api/v4/projects/1/pipeline_schedules/5", true],
    ["GET /api/v4/projects/1/merge_requests", false],
  ];
  for (const [target, isPrivate] of cases) {
    expect([target, answersPrivately(target)]).toEqual([target, isPrivate]);
  }
});

test("curl: a cluster of short flags keeps its method and its body", () => {
  const calls = (command: string) => shapeBashCalls(command).map((call) => `${call.kind} ${call.method}`);
  expect(calls("curl -sX POST https://api.example.com/x")).toEqual(["W POST"]);
  expect(calls("curl -sSX DELETE https://api.example.com/x/1")).toEqual(["W DELETE"]);
  expect(calls("curl -sd '{}' https://api.example.com/x")).toEqual(["W POST"]);
  expect(calls("curl -d@b.json https://api.example.com/x")).toEqual(["W POST"]);
  expect(calls("curl -XPOST https://api.example.com/x")).toEqual(["W POST"]);
  expect(calls("curl -sG --data-urlencode q=x https://api.example.com/x")).toEqual(["R GET"]);
  expect(calls("curl --get --data-urlencode q=x https://api.example.com/x")).toEqual(["R GET"]);
  expect(calls("curl -fsSL https://api.example.com/x")).toEqual(["R GET"]);
});

test("the Bash parser unwraps wrappers that take flags, and a command run in a container", () => {
  const calls = (command: string) => shapeBashCalls(command).map((call) => `${call.method} ${call.group}`);
  for (const wrapper of [
    "sudo -u deploy",
    "sudo -E",
    "env -u HOME",
    "nice -n 10",
    "stdbuf -oL",
    "time -p",
    "docker exec -i api",
    "docker compose exec -T api",
    "kubectl exec -i pod --",
  ]) {
    expect([wrapper, calls(`${wrapper} curl -X POST https://api.example.com/x`)]).toEqual([
      wrapper,
      ["POST api.example.com"],
    ]);
  }
  expect(calls("command -v curl")).toEqual([]);
  expect(calls("kubectl exec pod curl -X POST https://api.example.com/x")).toEqual([]);
});

test("an arithmetic $(( )) is not a here-document", () => {
  const calls = (command: string) => shapeBashCalls(command).map((call) => call.endpoint);
  expect(calls("echo $((1<<n))\ncurl -X POST https://api.example.com/x")).toEqual(["POST api.example.com/x"]);
  expect(calls('echo "$((1<<n))"\ncurl -X POST https://api.example.com/x')).toEqual(["POST api.example.com/x"]);
});

test("GraphQL: a query reads, a mutation writes, a query from a file or a variable is unsure", () => {
  expect(one(`glab api graphql -f query='{ project(fullPath: "a/b") { name } }'`)).toMatchObject({
    method: "POST",
    kind: "R",
  });
  expect(one("glab api graphql -f query='query { currentUser { username } }'").kind).toBe("R");
  expect(one("gh api graphql -f query='mutation { addStar(input: {}) { clientMutationId } }'").kind).toBe("W");
  expect(one("glab api graphql --input q.json").kind).toBe("?");
  expect(one(`gh api graphql -f query="$QUERY"`).kind).toBe("?");
  expect(one(`gh api graphql -f query="$(cat <<'EOF'\nmutation { x }\nEOF\n)"`).kind).not.toBe("R");
  expect(one("gh api graphql -f query='# close it\nmutation { closeIssue }'").kind).toBe("W");
  expect(one("gh api graphql -f query='fragment F on User { id } mutation { follow }'").kind).toBe("W");
});

test("aws: tail, filter, query, scan, batch-get and head read", () => {
  for (const command of [
    "aws logs tail /aws/lambda/x",
    "aws logs filter-log-events --log-group-name x",
    "aws dynamodb query --table-name t",
    "aws dynamodb scan --table-name t",
    "aws dynamodb batch-get-item --request-items file://x.json",
    "aws s3api head-object --bucket b --key k",
  ]) {
    expect([command, one(command).kind]).toEqual([command, "R"]);
  }
  expect(one("aws --cli-binary-format raw-in-base64-out lambda invoke --function-name f out.json").target).toBe(
    "aws lambda invoke",
  );
});

test("a webhook URL's secret path part is masked in the call's target", () => {
  const shape = one("curl -X POST https://hooks.slack.com/services/T0ABCDEF1/B0ABCDEF1/abc123placeholder -d x");
  expect(shape.target).not.toContain("abc123placeholder");
  expect(mask(shape.endpoint)).not.toContain("abc123placeholder");
});

test("aws: calls on two buckets or two tables are two endpoints, and the resource is the subject", () => {
  const local = "aws --endpoint-url http://localhost:4566";
  const bucketA = one(`${local} s3 ls s3://bucket-a`);
  const bucketB = one(`${local} s3 ls s3://bucket-b`);
  expect(bucketA.endpoint).not.toBe(bucketB.endpoint);
  expect(bucketA.subject).toBe("s3 bucket-a");
  expect(one(`${local} s3api put-object --bucket bucket-a --key k`)).toMatchObject({
    kind: "W",
    subject: "s3 bucket-a",
  });
  const table = (operation: string, name: string) => one(`aws dynamodb ${operation} --table-name ${name} --key {}`);
  expect(table("get-item", "orders").endpoint).not.toBe(table("get-item", "users").endpoint);
  expect(table("get-item", "orders").subject).toBe("dynamodb orders");
  expect(one("aws sqs list-queues")).toMatchObject({ subject: "" });
});

test("aws: a value it writes stays out of the endpoint and the subject", () => {
  const shape = one("aws ssm put-parameter --name /app/db --value abc123placeholder --type SecureString");
  expect(shape.endpoint).not.toContain("abc123placeholder");
  expect(shape.subject).toBe("ssm /app/db");
});

test("aws s3 cp: the word after the source decides, whatever flags come before or after it", () => {
  const cases: readonly (readonly [string, string])[] = [
    ["aws s3 cp dist s3://bucket/ --cache-control max-age=60", "W"],
    ["aws s3 sync dist s3://bucket/ --exclude '*.map'", "W"],
    ["aws s3 cp --acl public-read dist s3://bucket/", "W"],
    ["aws s3 cp s3://bucket/x ./local --cache-control y", "R"],
    ["aws s3 cp s3://bucket/x ./local", "R"],
    ["aws s3 cp --checksum-algorithm CRC32 ./f s3://bucket/k", "W"],
    ["aws s3 cp --checksum-mode ENABLED s3://bucket/k ./f", "R"],
    ["aws s3 sync --copy-props none dist s3://bucket/", "W"],
  ];
  for (const [command, kind] of cases) {
    expect([command, one(command).kind]).toEqual([command, kind]);
  }
});

test("aws: parameters, log groups, services and metrics with other names are other endpoints", () => {
  const apart: readonly (readonly [string, string])[] = [
    ["aws ssm get-parameters --names /app/a", "aws ssm get-parameters --names /app/b"],
    ["aws ssm get-parameters-by-path --path /app/a", "aws ssm get-parameters-by-path --path /app/b"],
    ["aws logs tail --since 1h /aws/lambda/a", "aws logs tail /aws/lambda/b --since 1h"],
    ["aws ecs describe-services --cluster c --services api", "aws ecs describe-services --cluster c --services web"],
    [
      "aws cloudwatch get-metric-statistics --namespace AWS/SQS --metric-name Sent",
      "aws cloudwatch get-metric-statistics --namespace AWS/SQS --metric-name Deleted",
    ],
  ];
  for (const [left, right] of apart) {
    expect([left, one(left).endpoint === one(right).endpoint]).toEqual([left, false]);
  }
  expect(one("aws logs tail --since 1h /aws/lambda/a").subject).toBe("logs /aws/lambda/a");
  expect(one("aws ssm get-parameters --names /app/a").subject).toBe(
    one("aws ssm put-parameter --name /app/a --value x").subject,
  );
});
