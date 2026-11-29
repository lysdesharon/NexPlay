import * as mod from "../../netlify/functions/news.js";
import { run } from "../../cf/adapt.js";
export const onRequestGet = (ctx) => run(mod, ctx);
