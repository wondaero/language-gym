import fs from "node:fs";
const lines = (name) =>
  fs
    .readFileSync("data/" + name, "utf8")
    .trim()
    .split("\n");
const read = (name) =>
  JSON.parse(fs.readFileSync("data/" + name + ".json", "utf8"));
const topics = lines("scenes").map((s) => s.split("|")[0]);
const first = read("level1"),
  third = read("level3"),
  vocab = read("vocabulary");
const details = lines("details"),
  models = lines("paraphrases");
const ideas = lines("ideas").map((s) => s.split("|")),
  passages = lines("passages").map((s) => s.split("|"));
const reading = Array.from({ length: 5 }, (_, k) =>
  lines("reading/" + (k + 1)).map((r) => r.split("|").map((x) => x + ".")),
);
const concise = read("reading/concise");
const notes = {
  "train-1-4":
    "버스를 늘린 뒤에도 세 대가 몰려왔습니다. 대수와 도착 간격을 구별하세요.",
  "train-29-4":
    "두 줄자의 눈금은 일치했습니다. 흙과 화분 가장자리 중 어디서부터 쟀는지가 달랐습니다.",
  "train-49-3":
    "일부의 소득만 크게 올라도 평균은 오릅니다. 평균만으로 얼마나 많은 사람이 더 벌었는지는 알 수 없습니다.",
  "train-7-1":
    "속마음을 털어놓은 사람은 글쓴이이고 그 뒤 손을 내민 사람은 친구입니다.",
};
const Q = (prompt, answer, other, why, accepted = []) => ({
  prompt,
  answer,
  other,
  why,
  accepted,
});
const banks = {
  train: { items: [], questions: {} },
  pre: { items: [], questions: {} },
  post: { items: [], questions: {} },
};
const variants = {
  "train-2-0": ["회의록을 다시 메일로 보냈다.", "회의록을 메일로 다시 보냈다."],
  "train-1-0": ["곧바로 막차 시간을 확인했다."],
  "train-6-0": ["휴대폰을 잠시 충전했다."],
  "train-9-0": [
    "공원을 천천히 한 바퀴 걸었다.",
    "공원을 한 바퀴 천천히 걸었다.",
  ],
  "train-10-0": ["수업 자료를 미리 읽었다."],
  "train-22-0": ["이력서를 다시 썼다."],
  "train-37-0": ["미리 공장 설비를 점검했다."],
  "train-39-0": ["매일 퇴근 시간을 기록했다."],
  "train-89-0": ["컴퓨터를 다시 켰다."],
};
// Only offer contrast questions when there is a clear contextual contrast.
// The groups also keep competing options in the same grammatical form.
const groups = [
  "먼저 미리 곧바로 다시 천천히 매일 잠시 함께 따로 꼼꼼히 조용히 직접 단단히 조심스레 오래 자주 일찍 매번 특히 차츰 정확히 꾸준히 신속히",
  "반납 충전 변경 응답 설치 저장 공개 단축 연장 출입 인하 분리 동의 시작 귀가 익명 휴식 취소 분석 정리 조정 분실 허용 제한 출근 구매 합의 유지 축소 성공 대출",
  "증가 감소 부족 손상 집중 급증 혼잡 일치 불량 확대 분산 결합 방해 불만 핵심 무음 평일 소득 무료 긴장 정오 자정 연착 고정 행복 밀물 유료 임시 직후 직전",
  "나눴다 늘렸다 줄였다 넣었다 붙였다 줄었다 늘었다 지웠다 열었다 사라졌다 올랐다 닫았다 맡겼다 잃어버렸다 비웠다 켰다 건넸다 높였다",
  "긴 다른 어려운 높은 낮은 힘든 짧은 익숙한 젖은 사소한 시급한 오래된 작은 두꺼운",
].map((s) => s.split(" "));
const entries = Object.entries(vocab)
  .filter(([id]) => id.startsWith("train-"))
  .map(([, v]) => v);
const avoid = [
  [
    "먼저",
    "뒤늦게",
    "나중에",
    "미리",
    "곧바로",
    "직전",
    "직후",
    "일찍",
    "신속히",
    "즉시",
    "우선",
  ],
  ["오래", "잠시", "짧게", "길게", "천천히"],
  ["간혹", "가끔", "자주", "매일", "매번", "꾸준히", "계속"],
  ["모두", "전체", "함께", "공동", "공통", "전부", "통일"],
  ["출발", "시작", "개시"],
  ["늘렸다", "확대", "급증", "증가", "연장", "높였다"],
  ["비교", "구분", "분리", "나눴다"],
  ["유지", "그대로", "고정"],
  ["허용", "동의", "합의"],
  ["기록", "저장", "보관", "자료", "정보", "확인", "점검", "검토", "정리"],
  ["중단", "종료", "취소", "제한", "방해"],
];
function exclude(w, x) {
  return (
    w === x || avoid.some((group) => group.includes(w) && group.includes(x))
  );
}
function distract(pool, blocked, seed) {
  const values = [...new Set(pool.filter((x) => x && !blocked.includes(x)))];
  if (values.length < 3) throw Error("Insufficient choices " + blocked);
  const start = seed % values.length;
  return [...values.slice(start), ...values.slice(0, start)].slice(0, 3);
}
function vocabulary(id, text, seed) {
  const [word, meaning, syn, ant] = vocab[id];
  const pos = text.indexOf(word);
  if (
    pos < 0 ||
    (pos && text[pos - 1] !== " ") ||
    text.lastIndexOf(word) !== pos
  )
    throw Error("Check word boundary " + id + " " + word);
  const blank = text.replace(word, "____");
  const blocked = [word, meaning, syn, ant];
  const options = entries.filter(
    ([w, m, s, a]) =>
      !exclude(word, w) && ![w, m, s, a].some((x) => x && blocked.includes(x)),
  );
  const alt = (col) =>
    distract(
      options.map((r) => r[col]),
      blocked,
      seed,
    );
  const group = groups.find((g) => g.includes(word));
  const opposite =
    group && ant
      ? options
          .filter(([w]) => group.includes(w))
          .map((r) => r[3])
          .filter((x) => x && x !== ant && !exclude(x, ant))
      : [];
  const contrast =
    new Set(opposite).size >= 3
      ? Q(
          "문맥에서 ‘" + word + "’와 대조되는 표현은?",
          ant,
          distract(opposite, blocked, seed),
          "‘" +
            word +
            "’는 ‘" +
            meaning +
            "’이라는 뜻으로 여기서는 ‘" +
            ant +
            "’와 대조됩니다.",
        )
      : Q(
          "‘" + meaning + "’에 해당하는 본문 속 표현은?",
          word,
          distract(
            options.map((r) => r[0]).filter((x) => !text.includes(x)),
            blocked,
            seed + 3,
          ),
          word + " · " + syn,
        );
  return [
    Q("‘" + word + "’의 문맥상 뜻은?", meaning, alt(1), word + " · " + meaning),
    Q("‘" + word + "’에 가까운 표현은?", syn, alt(2), syn + " · " + meaning),
    contrast,
    Q(
      "뜻을 참고해 원문의 빈칸을 채우세요.\n" + blank + "\n뜻 · " + meaning,
      word,
      alt(0),
      text,
    ),
  ];
}
const pairs = [
  ["을", "를", "동작의 대상에 붙는 목적격 조사"],
  ["이", "가", "문장의 주어를 나타내는 주격 조사"],
  ["은", "는", "화제나 대조를 나타내는 보조사"],
  ["과", "와", "함께하는 대상이나 나열한 항목을 잇는 조사"],
];

const targets = read("particles");
const otherParticles = {
  에서: "동작이 이루어지는 장소",
  에게: "행위가 향하는 사람",
  께: "행위가 향하는 분을 높이는 말",
  에: "목적지나 위치, 대상",
  까지: "이동이 끝나는 지점",
  로: "전달 수단",
};
function grammar(id, text) {
  const token = targets[id];
  if (!text.split(" ").includes(token)) throw Error(id + " " + token);
  const particle =
    Object.keys(otherParticles).find((p) => token.endsWith(p)) || token.at(-1);
  const stem = token.slice(0, -particle.length);
  const pair = pairs.find((p) => p.includes(particle));
  const role = pair ? pair[2] : otherParticles[particle];
  const final = (stem.charCodeAt(stem.length - 1) - 44032) % 28 !== 0;
  if (!role || (pair && pair[Number(!final)] !== particle))
    throw Error("Invalid particle " + token);
  const choices = pair
    ? [
        ...pair.slice(0, 2),
        ...(pair === pairs[0] ? ["이", "가"] : ["을", "를"]),
      ]
    : ["에", "에서", "에게", "까지", "로", "께"];
  const hint = pair
    ? "빈칸에 알맞은 조사를 고르세요. 단서 · " + role
    : "원문에 쓰인 조사를 고르세요. 단서 · " + role;
  const clue = pair ? role + " · " + (final ? "받침 있음" : "받침 없음") : role;
  const chunks = text.split(" ");
  chunks[chunks.indexOf(token)] = stem + "( )";
  return Q(
    hint + "\n" + chunks.join(" "),
    particle,
    choices.filter((x) => x !== particle).slice(0, 3),
    "‘" + token + "’이 원문의 표현입니다. " + clue,
  );
}
for (let n = 0; n < topics.length; n++) {
  const set = n < 90 ? "train" : n < 95 ? "pre" : "post",
    bank = banks[set];
  for (let k = 0; k < 5; k++) {
    const id = set + "-" + n + "-" + k;
    const [text, model, full = model, custom] = [
      first[id],
      [details[n] + ".", models[n] + "."],
      third[id],
      ideas[n],
      passages[n],
    ][k];
    const answer = concise[id] ?? full;
    const prompts = [
      "글쓴이가 한 일은?",
      "본문과 같은 뜻을 담은 설명은?",
      "본문에서 행동의 이유로 제시한 것은?",
      "글의 요지를 가장 잘 나타낸 것은?",
      "글의 내용을 가장 잘 정리한 것은?",
    ];
    const prompt = custom || prompts[k];
    const word = vocab[id][0];
    const [meaning, syn, contrast, blank] = vocabulary(
      id,
      text,
      n * 7 + k * 13,
    );
    const chunks = text.split(" "),
      sentences = text.split(/(?<=[.!?]) /);
    const parts = k === 4 ? sentences : chunks;
    const seed = n * 5 + k;
    const stop =
      k === 3
        ? chunks
            .slice(
              Math.floor(chunks.length * 0.55),
              Math.floor(chunks.length * 0.55) + 2,
            )
            .join(" ")
        : chunks.at(-1);
    const endings =
      k === 3
        ? ideas.slice(0, 90).map(([t]) => {
            const a = t.split(" "),
              m = Math.floor(a.length * 0.55);
            return a.slice(m, m + 2).join(" ");
          })
        : reading[k]
            .slice(0, 90)
            .flat()
            .map((t) => t.split(" ").at(-1));
    const why =
      [...new Set([answer, model])].join("\n") +
      "\n" +
      (notes[id] ??
        (k === 2 && !custom
          ? "이 상황에서 취한 행동과 그 원인을 구분하세요."
          : k === 3
            ? "조건이나 가능성을 확정된 사실로 바꾸지 않았는지 살펴보세요."
            : k === 4
              ? "다른 보기에는 본문과 다른 사실이나 확인되지 않은 설명이 들어 있습니다."
              : "원문과 보기의 행동, 대상, 시점을 비교해 보세요.")) +
      "\n" +
      text;
    const item = {
      id,
      level: k + 1,
      topic: topics[n],
      text,
      type: sentences.length > 1 ? "문단" : "문장",
      set,
      word,
      model,
      version: 3,
    };
    bank.items.push(item);
    bank.questions[id] = [
      Q(prompt, answer, reading[k][n], why),
      meaning,
      syn,
      contrast,
      blank,
      Q(
        k === 4
          ? "원문의 문장 순서로 배열하세요"
          : "원문의 어절 순서로 배열하세요",
        text,
        parts,
        text,
        variants[id] || [],
      ),
      Q(
        "읽은 원문을 완성하세요.\n" + text.replace(stop, "____"),
        stop,
        distract(endings, [stop], seed),
        text,
      ),
    ];
    bank.questions[id].push(grammar(id, text));
  }
}
for (const [name, bank] of Object.entries(banks))
  fs.writeFileSync("public/" + name + ".json", JSON.stringify(bank));
