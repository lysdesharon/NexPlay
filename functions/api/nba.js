import * as mod from "../../netlify/functions/nba.js";
import { run } from "../../cf/adapt.js";
export const onRequestGet = (ctx) => run(mod, ctx);
