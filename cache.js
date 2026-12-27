import fs from "node:fs";
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((f) => fs.statSync("dist/" + f).isFile() && f !== "sw.js")
  .map((f) => "/" + f);
fs.writeFileSync(
  "dist/sw.js",
  `
const version='gym-${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(["/", ...files])})))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gym-')&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>e.respondWith(caches.open(version).then(c=>c.match(e.request,{ignoreVary:true})).then(r=>r||fetch(e.request)))
`,
);
