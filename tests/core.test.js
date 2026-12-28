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
      assert(qs[0].why.includes(i.model));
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
import { defaults, validate } from "../src/storage.ts";
import { speed } from "../src/core.ts";
const banks = [train, pre, post];
test("assessment upgrade preserves history and archives prior scores once", () => {
  const items = banks.map((b) => b.items);
  const row = { ...entry, cpm: 500 };
  const old = {
    ...defaults,
    assessmentVersion: undefined,
    history: [row],
    pre: [{ ...row, id: pre.items[0].id }],
  };
  const next = validate(old, items);
  assert.deepEqual(next.previous.pre, old.pre);
  assert.deepEqual(next.pre, []);
  assert.deepEqual(next.history, old.history);
  assert.deepEqual(validate(JSON.parse(JSON.stringify(next)), items), next);
  assert.equal(speed([row]), null);
  assert.equal(speed([row, { ...row, l: 2, cpm: 300 }]), 300);
});
test("reading choices are independent and grammar is tied to each passage", () => {
  const answers = new Set(
    banks.flatMap((b) => Object.values(b.questions).map((q) => q[0].answer)),
  );
  const grammar = new Set();
  let compare = 0;
  for (const b of banks)
    for (const i of b.items) {
      const q = b.questions[i.id];
      for (const x of q[0].other) assert(!answers.has(x), i.id);
      assert(q[0].why.includes(q[0].answer));
      if (i.level === 3 && q[0].prompt.includes("두 상황")) compare++;
      assert.equal(i.text.split(i.word).length, 2);
      assert.equal(q[4].prompt.split("\n")[1].replace("____", i.word), i.text);
      if (q[3].prompt.includes("대조"))
        assert(
          !q[3].other.some((x) =>
            [i.word, q[1].answer, q[2].answer].includes(x),
          ),
        );
      assert.equal(
        q[7].prompt.split("\n")[1].replace("( )", q[7].answer),
        i.text,
      );
      grammar.add(q[7].prompt);
    }
  assert.equal(grammar.size, 500);
  assert(compare >= 30);
  assert(
    new Set(train.items.filter((i) => i.level === 1).map((i) => i.word)).size >=
      40,
  );
});
