import { areas, type Entry, type Item } from "./core.ts";
export const assessmentVersion = 5;
export const defaults = {
  assessmentVersion,
  oldest: { pre: [] as Entry[], post: [] as Entry[] },
  earlier: { pre: [] as Entry[], post: [] as Entry[] },
  previous: { pre: [] as Entry[], post: [] as Entry[] },
  mins: 15,
  size: 18,
  dark: false,
  fixed: 0,
  enabled: areas.map((_, i) => i),
  history: [] as Entry[],
  pre: [] as Entry[],
  post: [] as Entry[],
};
export type State = typeof defaults;
export const key = "gym.v1";
export function validate(v: State, banks: Item[][]) {
  if (
    !v ||
    ![5, 10, 15, 20].includes(v.mins) ||
    ![16, 18, 22, 26].includes(v.size) ||
    typeof v.dark !== "boolean" ||
    ![0, 1, 2, 3, 4, 5].includes(v.fixed) ||
    !Array.isArray(v.enabled) ||
    !v.enabled.length ||
    new Set(v.enabled).size !== v.enabled.length ||
    !v.enabled.every((a) => Number.isInteger(a) && areas[a])
  )
    throw Error("설정 오류");
  for (const [i, list] of [v.history, v.pre, v.post].entries()) {
    const items = new Map(banks[i].map((x) => [x.id, x]));
    if (!Array.isArray(list) || (i > 0 && list.length > 25))
      throw Error("기록 수 오류");
    list.forEach((x, n) => {
      if (
        items.get(x.id)?.level !== x.l ||
        !items.has(x.id) ||
        (x.practice !== undefined &&
          (x.practice !== true || x.a !== 3 || ![0, 1].includes(x.q))) ||
        (x.choice !== undefined && ![0, 1, 2, 3].includes(x.choice)) ||
        !Number.isInteger(x.a) ||
        !areas[x.a] ||
        typeof x.ok !== "boolean" ||
        ![0, 1, 2, 3].includes(x.q) ||
        ![x.sec, x.t, x.cpm, x.session].every(Number.isSafeInteger) ||
        x.sec < 1 ||
        x.sec > 300 ||
        x.cpm < 0 ||
        x.t < 0 ||
        x.t > 8640000000000000 ||
        (i > 0 &&
          (x.a !== 0 || x.id !== banks[i][(n % 5) * 5 + Math.floor(n / 5)].id))
      )
        throw Error("문항 오류");
    });
  }
  if (v.assessmentVersion === 3 || v.assessmentVersion === undefined) {
    // Preserve prior answers separately. Their distractors made scores incomparable.
    if (
      v.assessmentVersion === 3 &&
      (!Array.isArray(v.previous?.pre) || !Array.isArray(v.previous?.post))
    )
      throw Error("이전 평가 형식 오류");
    return {
      ...v,
      history: v.history.map((x) =>
        x.a === 3 && x.q % 3 !== 2 ? { ...x, q: x.q % 3, practice: true } : x,
      ),
      assessmentVersion,
      oldest: defaults.oldest,
      earlier: v.assessmentVersion === 3 ? v.previous : defaults.earlier,
      previous: { pre: v.pre, post: v.post },
      pre: [],
      post: [],
    };
  }
  if (v.assessmentVersion !== assessmentVersion && v.assessmentVersion !== 4)
    throw Error("지원하지 않는 평가 버전");
  if (
    !v.earlier ||
    !Array.isArray(v.earlier.pre) ||
    !Array.isArray(v.earlier.post) ||
    !v.previous ||
    !Array.isArray(v.previous.pre) ||
    !Array.isArray(v.previous.post)
  )
    throw Error("이전 평가 형식 오류");
  if (v.assessmentVersion === 4)
    return {
      ...v,
      assessmentVersion,
      oldest: v.earlier,
      earlier: v.previous,
      previous: { pre: v.pre, post: v.post },
      pre: [],
      post: [],
    };
  if (!Array.isArray(v.oldest?.pre) || !Array.isArray(v.oldest?.post))
    throw Error("이전 평가 형식 오류");
  return v;
}
