import * as mod from "../../netlify/functions/live.js";
import { run } from "../../cf/adapt.js";
export const onRequestGet = (ctx) => run(mod, ctx);
