import type { Color, ElementTable, EngineInterface, RenderElement, RenderInput } from "claude-code";

import { cutEnd, cutToRows, joinMeta } from "../common/format";

export type Kit = {
  els: ElementTable;
  isTerminal: boolean;
  isPhone: boolean;
  /** The pane's columns, and at least 20 to count with. */
  columns: number;
  bodyColumns: number;
  /** The rows the pane may take, whatever stands in it. */
  bodyRows: number;
};

type OneRowCut = "truncate-end" | "truncate-middle";

export type Tone = Color | undefined;

type ChoiceOption = {
  value: string;
  label: string;
  hotkey: string;
  badge?: string;
  /** Draws the count dim, where it has the warning colour otherwise. */
  isBadgeDim?: boolean;
};

type ChoiceProps = {
  name: string;
  value: string;
  options: readonly ChoiceOption[];
  /** How many options at the end go to the next line together. None does without it. */
  lastTogether?: number;
  onSelect: (value: string) => Promise<void>;
};

export type SectionProps = {
  foldKey: string;
  title: string;
  metaLead?: string;
  meta: string;
  isFolded: boolean;
  onToggle: () => Promise<void>;
  rows: readonly RenderElement[];
};

type UseRowProps = {
  lead: string;
  mark: string;
  markTone: Tone;
  isStrong: boolean;
  label: string;
  labelTone?: Tone;
  truncate: OneRowCut;
  detail: Detail | null;
  meta: string;
  /** Makes the whole row a button. */
  press?: Press;
};

type Press = { key: string; onPress: () => Promise<void> };

type Detail = {
  text: string;
};

type MeterRowProps = {
  label: string;
  percent: number;
  /** What is left, dim at the right edge: a time or a room. */
  rest: string;
  /** Draws the bar without its colour. */
  isMuted?: boolean;
  /** Makes the label a button. */
  press?: Press;
};

type AsideProps = {
  text: string;
  isDim: boolean;
};

const MIN_COLUMNS = 20;

const WRAP_SEED_WIDTH = 0.01;

export const HEADING_MARGIN = 8;

const MIN_TITLE = 10;

const ROW_MARGIN = 4;

const ERROR_ROWS = 2;

const METER_LABEL_WIDTH = 8;

const PERCENT_WIDTH = 4;

const REST_WIDTH = 7;

const BAR_COLUMNS = 26;

const HIGH_PERCENT = 75;

const CRITICAL_PERCENT = 90;

const THIN_BAR = 0.3;

/**
 * The column that the terminal keeps at the left of a button around a box. A bar stands in it under the pointer.
 */
export const BAR_WIDTH = 1;

export function makeKit($: EngineInterface, e: RenderInput<"Pane">): Kit {
  return {
    els: $.ui.resolve(e),
    isTerminal: e.surface === "terminal",
    isPhone: e.surface === "mobile",
    columns: Math.max(MIN_COLUMNS, e.props.bodyColumns),
    bodyColumns: e.props.bodyColumns,
    bodyRows: e.props.scroll.bodyRows,
  };
}

export function Choice(kit: Kit, props: ChoiceProps): RenderElement {
  const { Box } = kit.els;
  const buttons = props.options.map((option) => choiceButton(kit, props, option));
  const alone = Math.max(0, buttons.length - (props.lastTogether ?? 0));
  return (
    <Box flexDirection="row" flexWrap="wrap" columnGap="sm" rowGap="xs">
      {buttons.slice(0, alone)}
      {onOneLine(kit, buttons.slice(alone))}
    </Box>
  );
}

export function Section(kit: Kit, props: SectionProps): RenderElement {
  const { Box } = kit.els;
  return (
    <Box flexDirection="column">
      {sectionHeading(kit, props)}
      {sectionRows(kit, props)}
    </Box>
  );
}

export function UseRow(kit: Kit, props: UseRowProps): RenderElement {
  const { Box, Text } = kit.els;
  return pressable(
    kit,
    props.press,
    <Box flexDirection="row" flexWrap="nowrap" gap="sm">
      {leadText(kit, props.lead)}
      <Box flexShrink={0}>
        <Text mono color={props.markTone} bold={props.isStrong}>
          {props.mark}
        </Text>
      </Box>
      <Box flexGrow={labelGrowth(props.detail)} flexShrink={1}>
        <Text mono wrap={oneRowCut(kit, props.truncate)} color={props.labelTone}>
          {props.label}
        </Text>
      </Box>
      {detailText(kit, props.detail)}
      {metaText(kit, props.meta)}
    </Box>,
  );
}

/** A share of something limited: its name, a bar, the share, and what is left. */
export function MeterRow(kit: Kit, props: MeterRowProps): RenderElement {
  const { Box, Text } = kit.els;
  return (
    <Box flexDirection="row" flexWrap="nowrap" gap="sm" alignItems="center">
      <Box width={METER_LABEL_WIDTH} flexShrink={0}>
        {pressable(kit, props.press, <Text wrap={oneRowCut(kit, "truncate-end")}>{props.label}</Text>)}
      </Box>
      {meterBar(kit, props)}
      <Box width={PERCENT_WIDTH} flexShrink={0} justifyContent="flex-end">
        <Text tabular color={shareTone(kit, props.percent)}>
          {`${props.percent}%`}
        </Text>
      </Box>
      <Box width={REST_WIDTH} flexShrink={0} justifyContent="flex-end">
        <Text dimColor tabular>
          {props.rest}
        </Text>
      </Box>
    </Box>
  );
}

export function Rows(kit: Kit, rows: readonly RenderElement[]): RenderElement {
  const { Box } = kit.els;
  return <Box flexDirection="column">{rows}</Box>;
}

export function Aside(kit: Kit, props: AsideProps): RenderElement {
  const { Box, Text } = kit.els;
  if (props.isDim) {
    return (
      <Box flexDirection="column" paddingLeft="md">
        <Text mono dimColor wrap={oneRowCut(kit, "truncate-end")}>
          {props.text}
        </Text>
      </Box>
    );
  }
  return (
    <Box flexDirection="column" paddingLeft="md">
      <Text mono wrap="wrap">
        {cutToRows(props.text, rowWidth(kit), ERROR_ROWS).text}
      </Text>
    </Box>
  );
}

/** The rows an `Aside` takes in the terminal. */
export function asideRows(kit: Kit, { text, isDim }: AsideProps): number {
  return isDim ? 1 : cutToRows(text, rowWidth(kit), ERROR_ROWS).text.split("\n").length;
}

export function oneRowCut(kit: Kit, cut: OneRowCut): OneRowCut {
  if (kit.isPhone) {
    return "truncate-middle";
  }
  return cut;
}

export function rowWidth(kit: Kit): number {
  return kit.columns - ROW_MARGIN;
}

export function Note(kit: Kit, text: string): RenderElement {
  const { Text } = kit.els;
  return <Text dimColor>{text}</Text>;
}

export function writeTone(kit: Kit): Tone {
  if (kit.isTerminal) {
    return "warning";
  }
  return "yellow";
}

function meterBar(kit: Kit, { percent, isMuted }: MeterRowProps): RenderElement {
  const { Box } = kit.els;
  if (kit.columns < BAR_COLUMNS) {
    return <Box flexGrow={1} />;
  }
  const height = barHeight(kit);
  const fill = isMuted === true ? "subtle" : (shareTone(kit, percent) ?? "suggestion");
  return (
    <Box
      flexDirection="row"
      flexWrap="nowrap"
      flexGrow={1}
      flexShrink={1}
      height={height}
      backgroundColor={trackTone(kit)}
    >
      <Box width={`${Math.min(100, percent)}%`} height={height} backgroundColor={fill} />
    </Box>
  );
}

/** The colour of a share that runs out: none below 75%. */
export function shareTone(kit: Kit, percent: number): Tone {
  if (percent >= CRITICAL_PERCENT) {
    return "error";
  }
  if (percent >= HIGH_PERCENT) {
    return writeTone(kit);
  }
  return undefined;
}

function trackTone(kit: Kit): Tone {
  if (kit.isTerminal) {
    return "userMessageBackground";
  }
  return "promptBorder";
}

function barHeight(kit: Kit): number {
  if (kit.isTerminal) {
    return 1;
  }
  return THIN_BAR;
}

function leadText(kit: Kit, lead: string): RenderElement | null {
  if (lead === "") {
    return null;
  }
  const { Box, Text } = kit.els;
  return (
    <Box width={lead.length + 1} flexShrink={0}>
      <Text mono dimColor wrap={oneRowCut(kit, "truncate-end")}>
        {lead}
      </Text>
    </Box>
  );
}

export function wholeDetail(text: string): Detail | null {
  if (text === "") {
    return null;
  }
  return { text };
}

function detailText(kit: Kit, detail: Detail | null): RenderElement | null {
  if (detail === null) {
    return null;
  }
  const { Box, Text } = kit.els;
  if (kit.isTerminal) {
    return (
      <Box width={0} flexGrow={1}>
        <Text mono dimColor wrap="truncate-end">
          {detail.text}
        </Text>
      </Box>
    );
  }
  return (
    <Box width={0} flexGrow={1} flexWrap="wrap" height={1} overflow="hidden">
      <Box width={WRAP_SEED_WIDTH} height={1} />
      <Box flexShrink={0}>
        <Text mono dimColor>
          {detail.text}
        </Text>
      </Box>
    </Box>
  );
}

function metaText(kit: Kit, meta: string): RenderElement | null {
  if (meta === "") {
    return null;
  }
  const { Box, Text } = kit.els;
  return (
    <Box flexShrink={0}>
      <Text size="caption" dimColor tabular>
        {meta}
      </Text>
    </Box>
  );
}

function pressable(kit: Kit, press: Press | undefined, content: RenderElement): RenderElement {
  if (press === undefined) {
    return content;
  }
  const { Button } = kit.els;
  return (
    <Button key={press.key} plain onPress={press.onPress}>
      {content}
    </Button>
  );
}

function labelGrowth(detail: Detail | null): number {
  if (detail === null) {
    return 1;
  }
  return 0;
}

function onOneLine(kit: Kit, buttons: readonly RenderElement[]): RenderElement | null {
  if (buttons.length === 0) {
    return null;
  }
  const { Box } = kit.els;
  return (
    <Box flexDirection="row" flexWrap="nowrap" columnGap="sm">
      {buttons}
    </Box>
  );
}

function choiceButton(kit: Kit, props: ChoiceProps, option: ChoiceOption): RenderElement {
  const { Button } = kit.els;
  const isChosen = option.value === props.value;
  return (
    <Button
      key={`${props.name}:${option.value}`}
      plain={plainOn(kit)}
      hotkey={option.hotkey}
      variant={chosenVariant(isChosen)}
      dimColor={!isChosen}
      onPress={() => props.onSelect(option.value)}
    >
      {option.label}
      {badgeText(kit, option)}
    </Button>
  );
}

function badgeText(kit: Kit, { badge, isBadgeDim }: ChoiceOption): RenderElement | null {
  if (badge === undefined) {
    return null;
  }
  const { Text } = kit.els;
  const look = isBadgeDim === true ? { dimColor: true } : { bold: true, color: writeTone(kit) };
  return <Text {...look}>{` ${badge}`}</Text>;
}

export function plainOn(kit: Kit): true | undefined {
  if (kit.isTerminal) {
    return true;
  }
  return undefined;
}

function chosenVariant(isChosen: boolean): "primary" | undefined {
  if (isChosen) {
    return "primary";
  }
  return undefined;
}

function sectionHeading(kit: Kit, props: SectionProps): RenderElement {
  const { Box, Text, Button } = kit.els;
  if (kit.isTerminal) {
    const meta = terminalMeta(kit, props);
    const room = Math.max(MIN_TITLE, kit.columns - meta.length - HEADING_MARGIN);
    return (
      <Button key={props.foldKey} plain onPress={props.onToggle}>
        <Text bold>{`${foldMark(props.isFolded)} ${cutEnd(props.title, room)}`}</Text>
        <Text dimColor>{`  ${meta}`}</Text>
      </Button>
    );
  }
  return (
    <Box flexDirection="row" flexWrap="nowrap" gap="sm">
      <Box flexGrow={1} flexShrink={1}>
        <Text weight="semibold" wrap="truncate-middle">
          {props.title}
        </Text>
      </Box>
      {metaText(kit, joinMeta(props.metaLead ?? "", props.meta))}
    </Box>
  );
}

function terminalMeta(kit: Kit, props: SectionProps): string {
  const whole = joinMeta(props.metaLead ?? "", props.meta);
  const room = kit.columns - whole.length - HEADING_MARGIN;
  if (room >= Math.min(MIN_TITLE, props.title.length)) {
    return whole;
  }
  return props.meta;
}

function sectionRows(kit: Kit, props: SectionProps): readonly RenderElement[] {
  if (kit.isTerminal && props.isFolded) {
    return [];
  }
  return props.rows;
}

function foldMark(isFolded: boolean): string {
  if (isFolded) {
    return "▸";
  }
  return "▾";
}
