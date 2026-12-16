import { compact, format, parse, split, words } from "./index.js";

console.log(format(1250000));
console.log(compact(125000000));
console.log(parse("N1.5k"));
console.log(words(1250050));
console.log(split(1000000, 3).map((k) => format(k)).join("  "));
