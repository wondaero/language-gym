import fs from "node:fs";
const rows = fs
  .readFileSync("data/scenes", "utf8")
  .trim()
  .split("\n")
  .map((x) => x.split("|"));
const lines = (f) =>
  fs
    .readFileSync("data/" + f, "utf8")
    .trim()
    .split("\n");
const paraphrases = lines("paraphrases"),
  details = lines("details"),
  terms = lines("terms").map((x) =>
    x.split(" ").map((w) => w.replaceAll("_", " ")),
  ),
  ideas = lines("ideas").map((x) => x.split("|")),
  passages = lines("passages").map((x) => x.split("|"));
const sets = { train: [], pre: [], post: [] },
  questions = {};
const words = [
  ["먼저", "우선", "나중에", "다른 일에 앞서"],
  ["곧바로", "즉시", "뒤늦게", "시간을 끌지 않고"],
  ["다시", "한 차례 더", "처음으로", "한 번 더"],
  ["직접", "스스로", "간접적으로", "남을 통하지 않고"],
  ["천천히", "느긋하게", "급히", "서두르지 않고"],
  ["자주", "빈번하게", "드물게", "횟수가 많게"],
  ["간혹", "때때로", "늘", "이따금씩"],
  ["계속", "줄곧", "일시적으로", "끊이지 않고"],
  ["뜻밖에도", "예상외로", "예상대로", "생각과 달리"],
  ["특히", "유독", "두루", "여럿 중 두드러지게"],
  ["우선", "먼저", "나중에", "순서상 앞서"],
  ["마침내", "드디어", "애초에", "여러 과정을 거친 끝에"],
  ["일단", "우선", "최종적으로", "첫 단계로"],
  ["신속히", "빠르게", "서두르지 않고", "지체하지 않고"],
  ["의도적으로", "일부러", "우연히", "목적을 가지고"],
  ["무시", "외면", "존중", "중요하게 여기지 않음"],
  ["간과", "묵과", "주목", "주의하지 않고 넘김"],
  ["경시", "홀대", "중시", "가볍게 여김"],
  ["배제", "제외", "포함", "고려 대상에서 빼는 일"],
  ["축소", "감축", "확대", "규모를 작게 줄임"],
  ["검토", "검사", "방치", "내용을 자세히 살펴봄"],
  ["분석", "해부", "종합", "요소로 나누어 살핌"],
  ["공개", "개방", "은폐", "여러 사람에게 드러냄"],
  ["확인", "점검", "간과", "사실 여부를 알아봄"],
  ["기록", "기재", "삭제", "나중에 볼 수 있게 적어 둠"],
];
const obj = (s) => ((s.charCodeAt(s.length - 1) - 44032) % 28 ? "을" : "를");
const add = (s) => s + obj(s);

const Q = (prompt, answer, other, why, accepted = []) => ({
  prompt,
  answer,
  other,
  why,
  accepted,
});
const unpack = ([w, m, s, a]) => [w, s, a, m];
const dictionary = [
  ...lines("lexicon").map((line) =>
    unpack(line.split(" ").map((w) => w.replaceAll("_", " "))),
  ),
  ...terms.map(unpack),
  ...words,
];
const used = new Map();
function term(text) {
  const candidates = dictionary.filter(
    ([w]) =>
      text
        .split(" ")
        .some(
          (part) =>
            part.startsWith(w) &&
            (!/[다은한운아어]$/.test(w) ||
              part === w ||
              part === w + "." ||
              part === w + ","),
        ) &&
      ![
        "앞",
        "긴",
        "다리",
        "올라",
        "남아",
        "빈",
        "지원",
        "줄이려고",
        "나왔다",
        "끝난",
        "떼어",
        "마지막",
        "열어",
        "세워",
        "원래",
        "공개했다",
        "남",
        "속",
        "틀리게",
      ].includes(w),
  );
  candidates.sort(
    ([x], [y]) =>
      (used.get(x) || 0) - (used.get(y) || 0) || y.length - x.length,
  );
  if (!candidates.length) throw Error(text);
  const selected = candidates[0];
  used.set(selected[0], (used.get(selected[0]) || 0) + 1);
  return selected;
}
function related(n, d) {
  const start = n < 90 ? 0 : n < 95 ? 90 : 95;
  return start + ((n - start + d) % (start ? 5 : 90));
}
const firstWords = lines("beginnings").map((w) =>
  dictionary.find((x) => x[0] === w),
);
const renderAction = (action, w, n) => {
  const tokens = action.split(" ");
  if (tokens.length > 2 && /(에|에서|에게|와|과)$/.test(tokens[0]) && n % 2)
    tokens.splice(1, 0, w);
  else if (
    (n % 2 ||
      [
        "오래",
        "따로",
        "직접",
        "차분히",
        "조심스레",
        "천천히",
        "잠시",
        "조용히",
      ].includes(w)) &&
    tokens.length > 2 &&
    /[을를]$/.test(tokens.at(-2)) &&
    !tokens.includes("전에") &&
    !tokens.includes("줄을")
  )
    tokens.splice(-1, 0, w);
  else tokens.unshift(w);
  return tokens.join(" ") + ".";
};
for (let n = 0; n < rows.length; n++) {
  const [topic, s, p, a, g] = rows[n],
    set = n < 90 ? "train" : n < 95 ? "pre" : "post";
  const short = firstWords[n];
  const problem = p.slice(0, -1);
  const causal =
    [
      problem + "기 때문에 " + a,
      problem + "다. 그 때문에 " + a,
      problem + "다는 점을 고려해 " + a,
      problem + "기에 " + a,
      a + ". " + problem + "기 때문이다",
      problem + "던 탓에 " + a,
      problem + "다는 걸 알고 " + a,
      problem + "다. 이에 " + a,
      problem + "던 터라 " + a,
      problem + "던 만큼 " + a,
    ][n % 10] + ".";
  const [idea, summary] = ideas[n],
    [passage, lesson] = passages[n];
  const texts = [
    renderAction(s, short[0], n),
    details[n] + ".",
    causal,
    idea,
    passage,
  ];
  for (let k = 0; k < 5; k++) {
    const id = set + "-" + n + "-" + k,
      text = texts[k];
    const [word, syn, ant, meaning] =
      k === 0 ? short : k === 1 ? unpack(terms[n]) : term(text);
    const model = [
      renderAction(s, short[1], n),
      paraphrases[n] + ".",
      p + ". 그래서 " + a + ".",
      summary,
      lesson,
    ][k];
    const responses = (i) =>
      [
        rows[i][1] + ".",
        paraphrases[i] + ".",
        rows[i][2] + ".",
        ideas[i][1],
        passages[i][1],
      ][k];
    const answer = responses(n),
      prompt = [
        "글쓴이가 한 일은?",
        "본문과 같은 뜻을 담은 설명은?",
        "이렇게 행동한 이유는?",
        "글의 주장을 가장 잘 요약한 것은?",
        "본문에서 이끌어 낼 수 있는 결론은?",
      ][k];
    const why =
      k === 4
        ? lesson + "\n\n" + text
        : k === 3
          ? summary + "\n\n" + idea
          : k === 2
            ? p + ". 그래서 " + a + "."
            : answer + "\n" + text;
    const blank = text.replace(word, "____") + " (" + meaning + ")";
    const options = dictionary.filter(
      (x) => x[0] !== word && x[1] !== syn && x[3] !== meaning,
    );
    const alternatives = (col) =>
      [
        ...new Set(
          [1, 2, 3, 4, 5, 6, 7, 8, 9].map(
            (d) => options[(n * 7 + d + k * 11) % options.length][col],
          ),
        ),
      ].slice(0, 3);
    const chunks = text.split(" ");
    const sentences = text.split(/(?<=[.!?]) /);
    const parts = k === 4 ? sentences : chunks;
    const end = text.split(" ").at(-1);
    const endings = Array.from({ length: set === "train" ? 89 : 4 }, (_, d) => {
      const i = related(n, d + 1);
      return [
        rows[i][1] + ".",
        details[i] + ".",
        rows[i][3] + ".",
        ideas[i][0],
        passages[i][0],
      ][k]
        .split(" ")
        .at(-1);
    });
    const choices = [
      ...new Set([...endings, "바뀌었다.", "남았다.", "살폈다."]),
    ]
      .filter((x) => x !== end)
      .slice(0, 3);
    questions[id] = [
      Q(
        prompt,
        answer,
        [1, 2, 3].map((d) => responses(related(n, d))),
        why,
      ),
      Q("‘" + word + "’의 뜻은?", meaning, alternatives(3), word + " ≈ " + syn),
      Q("‘" + word + "’에 가까운 표현은?", syn, alternatives(1), meaning),
      Q(
        "‘" + word + "’의 의미와 대조되는 말은?",
        ant,
        [syn, meaning, word],
        word + " ↔ " + ant,
      ),
      Q("원문 빈칸에 들어갈 말은?\n" + blank, word, alternatives(0), meaning),
      Q(
        k === 4
          ? "원문의 문장 순서로 배열하세요"
          : "원문의 어절 순서로 배열하세요",
        text,
        parts,
        text,
        k === 0 && renderAction(s, word, n + 1) !== text
          ? [renderAction(s, word, n + 1)]
          : [],
      ),
      Q(
        "원문을 완성하세요\n" + text.slice(0, -end.length) + "____",
        end,
        choices,
        text,
      ),
      Q(
        "조사 오류를 바로잡으세요\n" +
          g +
          (obj(g) === "을" ? "를" : "을") +
          " 기대한다.",
        add(g) + " 기대한다.",
        [
          g + (obj(g) === "을" ? "를" : "을") + " 기대한다.",
          g + "에게 기대한다.",
          g + "에서 기대한다.",
        ],
        "기대하는 대상을 목적격 조사 을/를로 표시합니다.",
      ),
    ];
    sets[set].push({
      id,
      level: k + 1,
      topic,
      text,
      type: sentences.length > 1 ? "문단" : "문장",
      set,
      word,
      model,
      version: 2,
    });
  }
}
for (const [name, list] of Object.entries(sets)) {
  fs.writeFileSync(
    "public/" + name + ".json",
    JSON.stringify({
      items: list,
      questions: Object.fromEntries(list.map((i) => [i.id, questions[i.id]])),
    }),
  );
}
