export const areas = [
  "읽기 속도",
  "독해력",
  "어휘력",
  "문장 구성",
  "표현력",
  "말하기",
];
export type Item = {
  id: string;
  level: number;
  topic: string;
  text: string;
  type: string;
  set: string;
  version: number;
  word: string;
  model: string;
};
export type Question = {
  prompt: string;
  answer: string;
  other: string[];
  why: string;
  accepted: string[];
};
export type Entry = {
  id: string;
  a: number;
  l: number;
  t: number;
  sec: number;
  ok: boolean;
  practice?: boolean;
  choice?: number;
  cpm: number;
  session: number;
  q: number;
};
export const self = (x: Entry) => x.a >= 4;
export const sum = (xs: Entry[]) => xs.reduce((s, x) => s + x.sec, 0);
export const rate = (entries: Entry[]) => {
  const xs = entries.filter((x) => x.a !== 3 && !x.practice);
  return xs.length
    ? Math.round((xs.filter((x) => x.ok).length * 100) / xs.length)
    : null;
};
// Compute exposure before grouping by session or date. Keep raw measurements in backups.
function firstTimedReads(history: Entry[]) {
  const seen = new Set<string>();
  return history.filter((x) => {
    if (seen.has(x.id)) return false;
    seen.add(x.id);
    return x.a === 0 && x.l > 1 && x.cpm > 0;
  });
}
export const speed = (xs: Entry[], history = xs) => {
  const group = new Set(xs);
  const r = firstTimedReads(history).filter((x) => group.has(x));
  return r.length
    ? Math.round(r.reduce((n, x) => n + x.cpm, 0) / r.length)
    : null;
};
export const day = (t = Date.now()) =>
  new Date(t - new Date(t).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export const intervals = [1, 3, 7, 14, 30];
export function schedule(xs: Entry[]) {
  let streak = 0;
  for (const x of xs) streak = x.ok ? streak + 1 : 0;
  const last = xs.at(-1)!;
  return {
    streak,
    due:
      last.t +
      (streak
        ? intervals[Math.min(streak - 1, intervals.length - 1)] * 86400000
        : 0),
  };
}
const track = (a: number) => (a === 2 ? 2 : 0);
export function level(xs: Entry[], area = 0) {
  let l = 1,
    b: Entry[] = [];
  for (const x of xs)
    if (x.a < 3 && !x.practice && track(x.a) === track(area) && x.l === l) {
      b.push(x);
      if (b.length === 5) {
        const p = rate(b)!;
        l = Math.min(5, Math.max(1, l + (p >= 80 ? 1 : p < 50 ? -1 : 0)));
        b = [];
      }
    }
  return l;
}
export function weight(xs: Entry[], a: number) {
  if (a === 3) return 0.5;
  const r = xs.filter((x) => x.a === a && !x.practice).slice(-10);
  return (a === 4 ? 0.5 : 1) * (r.length >= 3 ? 1 + (100 - rate(r)!) / 100 : 1);
}
export function choose(
  pool: Item[],
  xs: Entry[],
  enabled: number[],
  session: number,
  fixed: number,
) {
  const current = xs.filter((x) => x.session === session);
  const load = (a: number) =>
    sum(current.filter((x) => x.a === a)) / weight(xs, a);
  // Prioritize incomprehension at high reading speeds, never reward speed alone.
  const reading = firstTimedReads(xs)
    .filter((x) => x.ok)
    .slice(-15);
  const usual = speed(reading);
  const a = enabled.slice().sort((i, j) => load(i) - load(j))[0];
  const stats = new Map<string, Entry[]>(),
    exposures = new Map<string, number>();
  for (const x of xs) {
    exposures.set(x.id, (exposures.get(x.id) || 0) + 1);
    if (x.a === a) {
      if (!stats.has(x.id)) stats.set(x.id, []);
      stats.get(x.id)!.push(x);
    }
  }
  const recent = xs.slice(-5).map((x) => x.id),
    now = Date.now(),
    target = fixed || level(xs, a);
  const seenReading = new Set(xs.filter((x) => x.a < 2).map((x) => x.id));
  const score = (i: Item) => {
    const r = stats.get(i.id),
      last = r?.at(-1);
    let n =
      (exposures.get(i.id) || 0) * 2 +
      Math.abs(i.level - target) * 12 +
      Math.random();
    if (recent.includes(i.id)) n += 1000;
    if (a === 0 && last && last.l > 1 && !last.ok && usual && last.cpm > usual)
      n -= 10;
    if (!r || !last) return n + (a < 2 && seenReading.has(i.id) ? 10 : 0);
    if (a === 3) return n + (last.t + 86400000 > now ? 200 : 5);
    if (a < 2 && last.ok) return n + (schedule(r).due > now ? 200 : 40);
    const graded = r.filter((x) => !x.practice);
    if (schedule(graded).due > now) return n + 200;
    return (
      n +
      (xs.length % 3 === 2 ? 60 : last.ok ? -20 : -80) +
      rate(graded)! / 10 -
      Math.min(8, last.sec / 10)
    );
  };
  const item = pool
    .filter((i) => !fixed || i.level === fixed)
    .map((i) => ({ i, n: score(i) }))
    .sort((x, y) => x.n - y.n)[0].i;
  const previous = stats.get(item.id)?.at(-1);
  const cycle = a === 2 ? [0, 1, 3, 2] : a === 3 ? [0, 1] : [0];
  const initial = cycle[xs.filter((x) => x.a === a).length % cycle.length];
  const q =
    previous && cycle.includes(previous.q)
      ? a === 3 || previous.ok || previous.practice
        ? cycle[(cycle.indexOf(previous.q) + 1) % cycle.length]
        : previous.q
      : initial;
  return { item, a, q };
}
