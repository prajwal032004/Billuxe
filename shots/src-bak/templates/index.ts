import { CATS, type TemplateDef } from "@/engine/base";
import { one } from "./one";
import { two } from "./two";
import { three } from "./three";
import { four } from "./four";
export const TEMPLATES: TemplateDef[] = [...one, ...two, ...three, ...four].sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat));
export const REG = new Map(TEMPLATES.map((t) => [t.id, t]));
