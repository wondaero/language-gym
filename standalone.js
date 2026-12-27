import fs from "node:fs";
const read = (f) => fs.readFileSync("dist/" + f, "utf8");
const html = read("index.html");
const bank = ["train", "pre", "post"].map((n) => JSON.parse(read(n + ".json")));
const bundle = read(html.match(/src="\/(assets\/[^"]+.js)"/)[1]);
const css = read(html.match(/href="\/(assets\/[^"]+.css)"/)[1]);
const inline = (f) =>
  "data:" +
  (f.endsWith("svg") ? "image/svg+xml" : "font/woff2") +
  ";base64," +
  fs.readFileSync("dist/" + f).toString("base64");
const page = html
  .replace(/<link[^>]*>/g, "")
  .replace(
    /<script.*?<\/script>/,
    () =>
      "<style>" +
      css.replace(
        /url\(["']?\/([^"')]+)["']?\)/g,
        (_, f) => "url(" + inline(f) + ")",
      ) +
      '</style><script type="module">const banks=' +
      JSON.stringify(bank) +
      ';const fetch=async path=>({json:async()=>banks.find(b=>path==="/"+b.items[0].set+".json")});\n' +
      bundle
        .replaceAll("/icon.svg", inline("icon.svg"))
        .replaceAll('"serviceWorker"in navigator', "false")
        .replaceAll("</script", "<\\/script") +
      "</script>",
  );
fs.writeFileSync("language-gym.html", page);
