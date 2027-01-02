import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const output=fileURLToPath(new URL("../lab/Galaxy-Flight.html",import.meta.url));
const build=spawnSync(process.execPath,["build.js"],{cwd:fileURLToPath(new URL(".",import.meta.url)),env:{...process.env,NOID_LOCAL_FLIGHT_HTML:output,NOID_MISSION_TEST_HTML:"",NOID_HOSTED_HTML:""},stdio:"inherit"});
if(build.status!==0)process.exit(build.status??1);
console.log("Local flight edition built. Run node lab/bridge.mjs from repository root.");
