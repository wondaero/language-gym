import type { Entry, Item, Question } from "./core.ts";

type Bank = { items: Item[]; questions: Record<string, Question[]> };
export function questionIndex(a: number, q: number, qs: Question[]) {
  return [qs[8] ? 8 : 0, 0, 1 + q, 5 + (q % 3), 0, 0][a];
}

// The latest graded attempt resolves only that specific question.
export function reviewCards(history: Entry[], bank: Bank) {
  const items = new Map(
    bank.items.filter((i) => i.set === "train").map((i) => [i.id, i]),
  );
  const seen = new Set<string>();
  const cards = [];
  for (let j = history.length - 1; j >= 0; j--) {
    const x = history[j],
      item = items.get(x.id);
    if (!item || x.a > 2 || x.practice) continue;
    const qs = bank.questions[x.id];
    const idx = questionIndex(x.a, x.q, qs);
    const key = x.id + "/" + idx;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!x.ok) cards.push({ item, idx, question: qs[idx], area: x.a });
  }
  return cards;
}

export function readingSplit(history: Entry[]) {
  const seen = new Set<string>(),
    fresh: Entry[] = [],
    again: Entry[] = [];
  for (const x of history) {
    if (x.a < 2 && !x.practice) (seen.has(x.id) ? again : fresh).push(x);
    seen.add(x.id);
  }
  return { fresh, again };
}
