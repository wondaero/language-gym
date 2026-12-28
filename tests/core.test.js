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
      assert.equal(qs.length, i.level >= 4 && i.set === "train" ? 9 : 8);
      qs.forEach((q, n) => {
        assert(q.answer && q.why && q.prompt);
        if (n === 5) assert.equal(q.other.join(" "), i.text);
        else if (n === 6) assert.equal(q.other.length, 0);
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
  assert.equal(speed([row, { ...row, id: "train-0-1", l: 2, cpm: 300 }]), 300);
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
      assert.equal(q[7].prompt.split("\n")[1], i.text);
      grammar.add(q[7].prompt);
    }
  assert.equal(grammar.size, 500);
  assert(compare >= 30);
  assert(
    new Set(train.items.filter((i) => i.level === 1).map((i) => i.word)).size >=
      40,
  );
});
import { rate } from "../src/core.ts";
test("sentence practice follows reading, vocabulary stays independent", () => {
  const strong = rows.map((x) => ({ ...x, a: 2 }));
  const weak = rows.map((x) => ({ ...x, a: 1, ok: false }));
  const mixed = [
    ...strong,
    ...weak,
    ...rows.map((x) => ({ ...x, a: 3, q: 2 })),
  ];
  assert.equal(level(mixed, 0), 1);
  assert.equal(level(mixed, 1), 1);
  assert.equal(level(mixed, 2), 2);
  assert.equal(level(mixed, 3), 1);
  assert.equal(level(rows, 3), 2);
  assert.equal(choose(train.items, rows, [3], 2, 0).item.level, 2);
  assert.equal(level(mixed, 5), 1);
  assert.equal(choose(train.items, strong, [1], 2, 0).item.level, 1);
  assert.equal(choose(train.items, strong, [2], 2, 0).item.level, 2);
  const practice = rows.map((x) => ({ ...x, a: 3, practice: true }));
  assert.equal(level(practice, 3), 1);
  assert.equal(rate(practice), null);
  assert.equal(rate([...practice, { ...entry, ok: false }]), 0);
  assert.equal(weight(practice, 3), weight([], 3));
});
test("failed vocabulary repeats, successful vocabulary rotates, practice advances", () => {
  const next = (a, q, ok, practice = false) =>
    choose([train.items[0]], [{ ...entry, a, q, ok, practice }], [a], 2, 1).q;
  for (const [q, n] of [1, 3, 0, 2].entries()) {
    assert.equal(next(2, q, true), n);
    assert.equal(next(2, q, false), q);
  }
  assert.equal(next(3, 0, false, true), 1);
  assert.equal(next(3, 1, false, true), 0);
  assert.notEqual(next(3, 2, false), 2);
});
test("v3 and earlier assessments stay archived independently", () => {
  const items = banks.map((b) => b.items);
  const row = { ...entry, id: pre.items[0].id, cpm: 0 };
  const old = {
    ...defaults,
    assessmentVersion: 3,
    history: [{ ...entry, a: 3, q: 3, cpm: 0 }],
    pre: [row],
    previous: { pre: [{ ...row, t: 1 }], post: [] },
  };
  const state = validate(old, items);
  assert.equal(state.assessmentVersion, 5);
  assert.deepEqual(state.pre, []);
  assert.deepEqual(state.previous.pre, [row]);
  assert.deepEqual(state.earlier, old.previous);
  assert.equal(rate(state.history), null);
  assert.deepEqual(validate(state, items), state);
});
test("context, final blank, balanced comparisons and separate high-level questions", () => {
  for (const b of banks) {
    let comparison = 0;
    for (const i of b.items) {
      const q = b.questions[i.id];
      assert.equal(
        q[6].prompt.split("\n")[1].replace("____", q[6].answer),
        i.text,
        i.id,
      );
      if (i.level !== 4) assert(i.text.endsWith(" " + q[6].answer), i.id);
      else assert(q[5].other.length >= 5 && q[5].other.length <= 7);
      if (i.level === 3 && q[0].prompt.startsWith("두 ")) comparison++;
      if (i.level >= 4 && b === train) {
        assert.notEqual(q[0].answer, q[8].answer);
        assert(!q[8].other.includes(q[0].answer));
      }
      if (q[3].prompt.includes("대조")) {
        const suffix =
          (i.word.charCodeAt(i.word.length - 1) - 44032) % 28 ? "과" : "와";
        assert(q[3].prompt.includes("’" + suffix + " 대조"));
      }
      if (i.word.endsWith("다"))
        assert(q[4].other.every((x) => x.endsWith("다")));
    }
    assert.equal(comparison, b === train ? 30 : 2);
  }
  assert(
    train.questions["train-81-0"][5].accepted.includes(
      "우산을 미리 가방에 넣었다.",
    ),
  );
  assert(!train.questions["train-3-3"][3].other.includes("새로운"));
  assert(!train.questions["train-79-3"][3].other.includes("커다란"));
  for (const id of ["train-69-1", "train-81-4"])
    assert(!train.questions[id][3].prompt.includes("대조"));
});
test("new reading wins over due correct answers, errors retain priority", () => {
  const pool = train.items.filter((i) => i.level === 1).slice(0, 3);
  const gap = rows.map((x, j) => ({ ...x, a: 4, id: "other-" + j }));
  for (const a of [0, 1]) {
    const old = { ...entry, a },
      seen = { ...entry, a: 1 - a, id: pool[1].id };
    const pick = (ok) =>
      choose(pool, [{ ...old, ok }, seen, ...gap], [a], 9, 1).item.id;
    assert.equal(pick(true), pool[2].id);
    assert.equal(pick(false), pool[0].id);
  }
});
test("first exposure is computed before session/date grouping", () => {
  const first = { ...entry, l: 2, cpm: 400 },
    repeat = { ...first, cpm: 900, t: 100 };
  const history = [first, repeat];
  assert.equal(speed(history), 400);
  assert.equal(speed([repeat], history), null);
  assert.equal(speed([{ ...first, a: 2, cpm: 0 }, repeat]), null);
});
test("v4 backup retains three separate past sets, migrates once", () => {
  const row = { ...entry, id: pre.items[0].id, cpm: 0 };
  const prior = (t) => ({ pre: [{ ...row, t }], post: [] });
  const v4 = {
    ...defaults,
    assessmentVersion: 4,
    earlier: prior(1),
    previous: prior(2),
    ...prior(3),
    history: [{ ...entry, a: 3, q: 2, cpm: 0 }],
  };
  delete v4.oldest;
  const upgrade = (x) =>
    validate(
      JSON.parse(JSON.stringify(x)),
      banks.map((b) => b.items),
    );
  const current = upgrade(v4);
  assert.deepEqual(
    [current.oldest, current.earlier, current.previous],
    [prior(1), prior(2), prior(3)],
  );
  assert.deepEqual(current.pre, []);
  assert.deepEqual(current.post, []);
  assert.deepEqual(current.history, v4.history);
  assert.equal(rate(current.history), null);
  assert.deepEqual(upgrade(current), current);
});
test("both assessment sets limit longest-answer clues, including ties", () => {
  for (const bank of [pre, post]) {
    let score = 0;
    for (const qs of Object.values(bank.questions)) {
      const q = qs[0],
        sizes = [q.answer, ...q.other].map((s) => s.replace(/\s/g, "").length);
      const margin = sizes[0] - Math.max(...sizes.slice(1));
      assert(margin <= 2);
      if (margin >= 0) score += 1 / sizes.filter((n) => n === sizes[0]).length;
    }
    assert(score <= 7);
  }
});
import { reviewCards, readingSplit } from "../src/review.ts";
test("recall is limited to unresolved training questions and separates detail from summary", () => {
  const miss = { ...entry, ok: false };
  const vocab = { ...miss, a: 2, q: 1 };
  const extra = { ...miss, id: train.items[4].id, l: 5 };
  const history = [
    miss,
    vocab,
    { ...miss, a: 1, ok: true },
    extra,
    { ...extra, a: 1 },
    { ...miss, a: 5 },
    { ...miss, id: pre.items[0].id },
  ];
  assert.deepEqual(
    reviewCards(history, train).map((c) => c.idx),
    [0, 8, 2],
  );
  assert.equal(reviewCards([{ ...miss, id: pre.items[0].id }], pre).length, 0);
  assert.equal(reviewCards([vocab, { ...vocab, ok: true }], train).length, 0);
});
test("reading split counts first exposure across all training areas", () => {
  const second = { ...entry, a: 1 };
  const other = { ...entry, id: "b" };
  assert.deepEqual(readingSplit([entry, second, { ...other, a: 2 }, other]), {
    fresh: [entry],
    again: [second, other],
  });
});
