import type { Register } from "claude-code";

import { registerApp } from "./app.controller";
import { registerFeatures } from "./features";
import { keepSettings } from "./settings";

export const register: Register = (on, options) => {
  keepSettings(options);
  registerApp(on);
  registerFeatures(on);
};
