import fs from "node:fs";
import { rolldown } from "../odyssey/node_modules/rolldown/dist/index.mjs";
const bundle=await rolldown({input:new URL("./worker.js",import.meta.url).pathname,external:["cloudflare:workers"]});
const {output}=await bundle.generate({format:"es",minify:false});
await bundle.close();
fs.writeFileSync(process.argv[2]??"/tmp/echo-worker.mjs",output[0].code);
