import { parseJson } from "../../common/json";

/** The library this mod comes from, as Claude Code's record and the library's own `plugin.json` name it. */
const SKILLS = "personal-skills";

const VERSION = /^\d+(?:\.\d+)*$/;

/** The two versions of the skills, when the installed one is older. */
export type VersionsBehind = { installed: string; library: string };

type Fields = Readonly<Record<string, unknown>>;

/** The version in a `plugin.json`. Nothing when it is another plugin's, or can't be read. */
export function libraryVersion(manifest: string): string | undefined {
  const { name, version } = fieldsOf(parseJson(manifest));
  return name === SKILLS && isVersion(version) ? version : undefined;
}

/** Compares with Claude Code's record of installed plugins. The oldest counts when they are installed more than once. */
export function versionsBehind(library: string, record: string): VersionsBehind | null {
  const plugins = Object.entries(fieldsOf(fieldsOf(parseJson(record))["plugins"]));
  const installs = plugins.filter(([key]) => key.split("@")[0] === SKILLS).flatMap(([, list]) => list);
  const versions = installs.map((install) => fieldsOf(install)["version"]);
  if (!versions.every(isVersion)) {
    return null;
  }
  const [installed] = versions.sort(compareVersions);
  return installed !== undefined && compareVersions(installed, library) < 0 ? { installed, library } : null;
}

/** Below 0 when `a` is the older one. A part that is missing counts as 0. */
function compareVersions(a: string, b: string): number {
  const [left, right] = [partsOf(a), partsOf(b)];
  const places = Array.from({ length: Math.max(left.length, right.length) }, (_, place) => place);
  return places.map((place) => (left[place] ?? 0) - (right[place] ?? 0)).find((difference) => difference !== 0) ?? 0;
}

function partsOf(version: string): number[] {
  return version.split(".").map(Number);
}

function isVersion(value: unknown): value is string {
  return typeof value === "string" && VERSION.test(value);
}

function fieldsOf(value: unknown): Fields {
  return { ...Object(value) };
}
