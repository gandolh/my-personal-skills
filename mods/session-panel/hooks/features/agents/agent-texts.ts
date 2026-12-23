const SECOND_MS = 1000;

const MINUTE_SECONDS = 60;

const HOUR_SECONDS = 3600;

const DAY_SECONDS = 86_400;

const THOUSAND = 1000;

const MODEL_ID = /^claude-(opus|sonnet|haiku|fable)-(\d+)-(\d+)/i;

const MODEL_ALIAS = /^(opus|sonnet|haiku|fable)$/i;

export function modelName(model: string): string {
  const id = MODEL_ID.exec(model);
  if (id !== null) {
    return `${capitalized(id[1] ?? "")} ${id[2]}.${id[3]}`;
  }
  if (MODEL_ALIAS.test(model)) {
    return capitalized(model);
  }
  return model;
}

export function duration(ms: number): string {
  if (ms < SECOND_MS) {
    return `${Math.max(0, ms)}ms`;
  }
  const seconds = Math.floor(ms / SECOND_MS);
  if (seconds < MINUTE_SECONDS) {
    return `${(ms / SECOND_MS).toFixed(1)}s`;
  }
  if (seconds < HOUR_SECONDS) {
    return `${Math.floor(seconds / MINUTE_SECONDS)}m ${seconds % MINUTE_SECONDS}s`;
  }
  const minutes = Math.floor((seconds % HOUR_SECONDS) / MINUTE_SECONDS);
  return `${Math.floor(seconds / HOUR_SECONDS)}h ${minutes}m`;
}

/** A clock that still runs, in whole seconds: the pane is only drawn every few. */
export function runningTime(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / SECOND_MS));
  return seconds < MINUTE_SECONDS ? `${seconds}s` : duration(ms);
}

export function ago(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / SECOND_MS));
  if (seconds < MINUTE_SECONDS) {
    return `${seconds}s ago`;
  }
  if (seconds < HOUR_SECONDS) {
    return `${Math.floor(seconds / MINUTE_SECONDS)}m ago`;
  }
  if (seconds < DAY_SECONDS) {
    return `${Math.floor(seconds / HOUR_SECONDS)}h ago`;
  }
  return `${Math.floor(seconds / DAY_SECONDS)}d ago`;
}

export function tokensText(tokens: number): string {
  if (tokens <= 0) {
    return "";
  }
  if (tokens < THOUSAND) {
    return `${tokens} tokens`;
  }
  return `${(tokens / THOUSAND).toFixed(1)}k tokens`;
}

function capitalized(word: string): string {
  return `${word.slice(0, 1).toUpperCase()}${word.slice(1).toLowerCase()}`;
}
