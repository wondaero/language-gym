import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { choose, schedule, level, weight } from "../src/core.ts";
const [train, pre, post] = ["train", "pre", "post"].map((n) =>
  JSON.parse(fs.readFileSync("public/" + n + ".json")),
);
test("500 unique texts, split, references and choices", () => {
  const all = [...train.items, ...pre.items, ...post.items];
  for (const field of ["text", "id"])
    assert.equal(new Set(all.map((i) => i[field])).size, 500);
  for (const bank of [train, pre, post]) {
    for (let l = 1; l <= 5; l++)
      assert.equal(
        bank.items.filter((i) => i.level === l).length,
        bank === train ? 90 : 5,
      );
    for (const i of bank.items) {
      assert.equal(
        i.set,
        bank === train ? "train" : bank === pre ? "pre" : "post",
      );
      assert(i.text.includes(i.word));
      const qs = bank.questions[i.id];
      assert.equal(qs.length, 8);
      qs.forEach((q, n) => {
        assert(q.answer && q.why && q.prompt);
        if (n === 5) assert.equal(q.other.join(" "), i.text);
        else assert.equal(new Set([...q.other, q.answer]).size, 4);
      });
    }
  }
});
const entry = {
  a: 0,
  l: 1,
  ok: true,
  t: 10,
  sec: 20,
  q: 0,
  id: train.items[0].id,
  session: 1,
};
const rows = Array(5).fill(entry);
test("intervals and errors", () => {
  for (const [n, v] of [1, 3, 7, 14, 30].entries())
    assert.equal(schedule(rows.slice(0, n + 1)).due, 10 + v * 86400000);
  assert.equal(schedule([...rows, { ...entry, ok: false }]).due, 10);
});
test("level, self exclusion and weight", () => {
  assert.equal(level(rows), 2);
  assert.equal(
    level([...rows, ...rows.map((x) => ({ ...x, l: 2, ok: false }))]),
    1,
  );
  assert.equal(level(rows.map((x) => ({ ...x, a: 4 }))), 1);
  assert(
    weight(
      rows.map((x) => ({ ...x, ok: false })),
      0,
    ) > weight(rows, 0),
  );
});
test("wrong priority and recent suppression", () => {
  const xs = [
    { ...entry, ok: false },
    ...rows.map((x, i) => ({ ...x, id: "x" + i })),
  ];
  assert.equal(choose(train.items, xs, [0], 1, 1).item.id, entry.id);
  assert.notEqual(choose(train.items, [entry], [0], 1, 1).item.id, entry.id);
});
test("edited passages have unique sentences and aligned summaries", () => {
  const seen = new Set();
  for (const bank of [train, pre, post]) {
    for (const i of bank.items.filter((i) => i.level >= 4)) {
      const qs = bank.questions[i.id];
      assert.equal(i.model, qs[0].answer);
      assert.notEqual(i.text, i.model);
      if (i.level === 5) {
        assert(qs[5].other.length >= 3);
        for (const part of qs[5].other) {
          assert(!seen.has(part), part);
          seen.add(part);
        }
      }
    }
  }
});
