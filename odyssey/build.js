import fs from "node:fs";
import { rolldown } from "rolldown";
const read = (f) => fs.readFileSync(f, "utf8");
// Optional temporary integration-test bundle; normal output never exposes a test hook.
const testOutput = process.env.NOID_MISSION_TEST_HTML;
const localOutput=process.env.NOID_LOCAL_FLIGHT_HTML;
const hostedOutput = process.env.NOID_HOSTED_HTML;
const bundle = await rolldown({
  input: "main.js",
  plugins: [{
      name:"offline-historical-replay",
      resolveId(source){if(source==="virtual:pow-replay-worker")return "\0pow-replay-worker";if(source==="virtual:pow-flight-worker")return "\0pow-flight-worker";},
      load(id){
        if(id==="\0pow-flight-worker"){
          const source=localOutput?"const K="+read("../lab/constants.json")+";\nconst shader="+JSON.stringify(read("../lab/kernel.wgsl"))+";\n"+read("../lab/cpu.js")+"\n"+read("../lab/gpu.js")+"\n"+read("pow-flight-worker.js"):"";
          return "export default "+JSON.stringify(source)+";";
        }
        if(id!=="\0pow-replay-worker")return;
        const source="const K="+read("../lab/constants.json")+";\n"+read("../lab/cpu.js")+
          "\nself.onmessage=({data})=>{if(data!== 'verify')return;const job=prepare(K.tests[3]);const digest=hash(job,job.start);self.postMessage({block:job.name,digest,verified:check(job,digest)});};";
        return "export default "+JSON.stringify(source)+";";
      }
    },
    ...(testOutput ? [{
      name: "mission-acceptance-test",
      transform(code, id) {
        if (id.endsWith("/odyssey/main.js"))
          return code + "\n" + read("mission-test-hook.js.txt");
      }
    }] : []),
    ...(hostedOutput ? [{
      name:"hosted-voice-bank",
      resolveId(source){if(source==="./voice-bank.json")return "\0hosted-voice-bank";},
      load(id){if(id==="\0hosted-voice-bank")return "export default globalThis.__ECHO_VOICE_BANK__??{};";}
    }] : [])
  ],
});
const { output } = await bundle.generate({ format: "iife", minify: true });
await bundle.close();
let page = read("index.html")
  .replaceAll("../docs/icon.png", "data:image/png;base64," + fs.readFileSync("../docs/icon.png").toString("base64"))
  .replace("/*bundle*/", () =>
    output[0].code.replaceAll("</script", "<\\/script"),
  )
  .replace(
    "<!--license-->",
    () =>
      "<!--\n" +
      read("THREE-LICENSE.txt") +
      "\n" +
      read("assets/SpaceGrotesk.txt") + "\n" + read("../lab/NOTICE") +
      "\n-->",
  );
for (const [file, type] of Object.entries({
  "deep-space.webp": "image/webp",
  "haven-surface.webp": "image/webp",
  "haven-weather.webp": "image/webp",
  "type.woff2": "font/woff2",
  "score.mp3": "audio/mpeg",
}))
  page = page.replaceAll(
    "assets/" + file,
    "data:" +
      type +
      ";base64," +
      fs.readFileSync("assets/" + file).toString("base64"),
  );
if(hostedOutput){
  const start="<script>";
  const at=page.indexOf(start);
  if(at<0)throw Error("No script marker");
  page=page.slice(0,at)+'<script src="/echo-voice/bank.js"></script>'+page.slice(at);
}
if(localOutput)page=page.replace('<meta name="echo-api"', '<meta name="flight-pow-key" content="LOCAL_FLIGHT_KEY_PLACEHOLDER"><meta name="echo-api"');
fs.writeFileSync(testOutput || hostedOutput || localOutput || "NOID-Galaxy-Odyssey.html", page);
