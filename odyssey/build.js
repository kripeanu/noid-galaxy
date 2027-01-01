import fs from "node:fs";
import { rolldown } from "rolldown";
const read = (f) => fs.readFileSync(f, "utf8");
// Optional temporary integration-test bundle; normal output never exposes a test hook.
const testOutput = process.env.NOID_MISSION_TEST_HTML;
const bundle = await rolldown({
  input: "main.js",
  plugins: testOutput ? [{
    name: "mission-acceptance-test",
    transform(code, id) {
      if (id.endsWith("/odyssey/main.js"))
        return code + "\n" + read("mission-test-hook.js.txt");
    }
  }] : [],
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
      read("assets/SpaceGrotesk.txt") +
      "\n-->",
  );
for (const [file, type] of Object.entries({
  "deep-space.webp": "image/webp",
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
fs.writeFileSync(testOutput || "NOID-Galaxy-Odyssey.html", page);
