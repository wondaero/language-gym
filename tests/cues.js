// Descriptive checks, not estimates of learner performance. Use a commit for comparison.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const ref = process.argv[2];
const clean = (s) => s.replace(/[^가-힣0-9a-zA-Z]/g, "");
function grams(text) {
  const s = clean(text);
  return new Set(
    Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2)),
  );
}
const rows = {};
for (const bank of ["train", "pre", "post"]) {
  const path = "public/" + bank + ".json";
  const { items, questions } = JSON.parse(
    ref
      ? execFileSync("git", ["show", ref + ":" + path], {
          maxBuffer: 16 * 1024 * 1024,
        })
      : fs.readFileSync(path),
  );
  for (const item of items) {
    for (const idx of [0, 8]) {
      const q = questions[item.id][idx];
      if (!q) continue;
      const r = (rows[item.level + " / Q" + idx] ??= {
        count: 0,
        most: 0,
        least: 0,
        longest: 0,
        shortest: 0,
        tone: 0,
      });
      const source = grams(item.text);
      const xs = [q.answer, ...q.other];
      const overlaps = xs.map(
        (x) => [...grams(x)].filter((g) => source.has(g)).length,
      );
      const lengths = xs.map((x) => clean(x).length);
      const tone = xs.map((x) =>
        Number(/수 있|수도 있|어렵|달라|구별|필요|해야|가능성/.test(x)),
      );
      const score = (a, f = Math.max) =>
        a[0] === f(...a) ? 1 / a.filter((x) => x === a[0]).length : 0;
      r.count++;
      r.most += score(overlaps);
      r.least += score(overlaps, Math.min);
      r.longest += score(lengths);
      r.shortest += score(lengths, Math.min);
      r.tone += score(tone);
    }
  }
}
for (const r of Object.values(rows))
  for (const k in r)
    if (k !== "count") r[k] = +((100 * r[k]) / r.count).toFixed(1);
console.table(rows);
