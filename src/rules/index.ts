import type { Rule } from "../core/types.js";
import { assetRules } from "./assets.js";
import { environmentRules } from "./environment.js";
import { flutterRules } from "./flutter.js";
import { projectRules } from "./project.js";
import { securityRules } from "./security.js";
import { webRules } from "./web.js";

export const rules: Rule[] = [
  ...projectRules,
  ...securityRules,
  ...flutterRules,
  ...webRules,
  ...assetRules,
  ...environmentRules
];
