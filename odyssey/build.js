import fs from "node:fs";
import { rolldown } from "rolldown";
const read = (f) => fs.readFileSync(f, "utf8");
const bundle = await rolldown({ input: "main.js" });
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
fs.writeFileSync("NOID-Galaxy-Odyssey.html", page);
