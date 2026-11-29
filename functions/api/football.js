import * as mod from "../../netlify/functions/football.js";
import { run } from "../../cf/adapt.js";
export const onRequestGet = (ctx) => run(mod, ctx);
