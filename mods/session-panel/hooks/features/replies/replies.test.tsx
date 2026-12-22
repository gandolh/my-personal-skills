import type { Engine } from "claude-code/testing";
import { expect, test } from "claude-code/testing";

const LONG = "word ".repeat(30).trim();

function reply(text: string, props: { isFirstOfReply?: boolean; isSummary?: true } = {}, surface = "terminal") {
  return {
    plugin: "session-panel",
    component: "AssistantMessage",
    requestId: "reply-1",
    surface,
    viewport: { columns: 160, rows: 50 },
    props: { text, isFirstOfReply: true, ...props },
  } as Parameters<Engine["ui"]["mount"]>[0];
}

test("replies: a heading, code and long text get their own look", async ($) => {
  const message = await $.ui.mount(reply(`${LONG}\n\n## Next\n\n\`\`\`sh\nnpm test\n\`\`\``));
  expect(await message.find({ type: "Text", text: /^●$/ })).toBeDefined();
  expect((await message.find({ type: "Text", text: /^Next$/ }))?.props).toMatchObject({ bold: true, color: "claude" });
  expect((await message.find({ type: "Code" }))?.props).toMatchObject({ source: "npm test", language: "sh" });
  expect((await message.find({ type: "Markdown" }))?.props).toMatchObject({ text: LONG });
  const widths = (await message.findAll({ type: "Box" })).map((box) => box.props.width);
  expect(widths).toContain(90);
  await message.unmount();
});

test("replies: a wide line of code gets the room it needs", async ($) => {
  const message = await $.ui.mount(reply(`\`\`\`\n${"x".repeat(120)}\n\`\`\``));
  const widths = (await message.findAll({ type: "Box" })).map((box) => box.props.width);
  expect(widths).toContain(124);
  await message.unmount();
});

test("replies: the bullet stands on the first block of a reply only", async ($) => {
  const message = await $.ui.mount(reply("## Next", { isFirstOfReply: false }));
  expect(await message.find({ type: "Text", text: /●/ })).toBeUndefined();
  await message.unmount();
});

test("replies: a summary, a short message and other surfaces stay as they are", async ($) => {
  for (const props of [reply("## Next", { isSummary: true }), reply("Done."), reply("## Next", {}, "vscode")]) {
    const message = await $.ui.mount(props);
    expect(await message.find({ type: "Text", text: /^●$/ })).toBeUndefined();
    await message.unmount();
  }
});
