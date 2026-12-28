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
const logic = lines("reading/reason4").map((line) => line.split("|"));
const compare = read("reading/comparison");
const details4 = lines("reading/detail4").map((x) => x + ".");
const details5 = lines("reading/detail5").map((x) => x + ".");
const notes = {
  "train-13-4":
    "화요일 방문은 늘었지만 토요일 입장객 수는 그대로였습니다. 손님이 평일로 옮겨 왔다고 볼 근거가 없습니다.",
  "train-60-4":
    "물 온도 외에도 세제와 말리는 곳이 달라졌습니다. 어느 변화가 색을 지켰는지 분리할 수 없습니다.",
  "train-79-2":
    "인물 사이가 복잡해서 그림을 그렸습니다. 그림 때문에 혼란이 생겼다는 해석은 순서가 바뀌었습니다.",
  "train-83-2":
    "열쇠를 찾는 데 걸리는 시간을 줄이려고 걸어 두었습니다. 걸어 둔 뒤에 못 찾았다는 말은 없습니다.",
  "train-88-2":
    "발표가 가까워질 때 긴장했고 그 뒤 대본을 읽었습니다. 연습이 긴장의 원인이라는 근거는 없습니다.",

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
  "train-81-0": ["우산을 미리 가방에 넣었다.", "우산을 가방에 미리 넣었다."],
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
// Classify the target form rather than guessing from the last letter of nouns.
const forms = [
  "먼저 천천히 곧바로 자주 매번 직접 빠짐없이 매일 함께 솔직하게 잠시 오래 그대로 다시 조용히 모두 드물게 잠깐 차분히 일찍 짧게 조심스레 빨리 정확히 마지막으로 미리 매주 희미하게 일부러 꼼꼼히 길게 단단히 밤늦도록 지나치게 쉽게 잘못 따로 자발적으로 깊이 차츰 꾸준히 계속 원래 특히",
  "익숙한 다른 두꺼운 오래된 불편한 작은 사소한 쉬운 잠든 긴 시급한 열성적인 끝난 젖은 힘든 여러 특정 잃은 짧은 겹치는",
  "좁아 같아도 떼어 멈춰 어두워지자 모여 비어 세워 같게 낮춰 올라 열어 줄이러",
].map((x) => x.split(" "));
const form = (w) =>
  w.endsWith("다") ? 3 : forms.findIndex((g) => g.includes(w));
const closed = (w) => (w.charCodeAt(w.length - 1) - 44032) % 28 !== 0;
const curated = {
  "train-26-3": ["기한", "비중", "순서"],
  "train-45-2": ["생략", "축소", "폐지"],
  "train-1-1": ["넓어", "짧아", "낮아"],
  "train-33-4": ["큰", "두꺼운", "넓은"],
};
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
      form(w) === form(word) &&
      !exclude(word, w) &&
      ![w, m, s, a].some((x) => x && blocked.includes(x)),
  );
  const alt = (col) =>
    distract(
      options
        .filter(
          (r) =>
            col !== 1 ||
            form(word) !== 3 ||
            r[1].endsWith("다") === meaning.endsWith("다"),
        )
        .map((r) => r[col]),
      blocked,
      seed,
    );
  const group = groups.find((g) => g.includes(word));
  const opposite =
    group && ant
      ? options
          .filter(([w]) => group.includes(w))
          .map((r) => r[3])
          .filter(
            (x) =>
              x &&
              x !== ant &&
              !exclude(x, ant) &&
              !["새로운", "커다란"].includes(x),
          )
      : [];
  const contrast =
    new Set(opposite).size >= 3
      ? Q(
          "문맥에서 ‘" +
            word +
            "’" +
            (closed(word) ? "과" : "와") +
            " 대조되는 표현은?",
          ant,
          distract(opposite, blocked, seed),
          word + " · " + meaning + "\n대조 표현 · " + ant,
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
  const following = text[pos + word.length];
  const verbal =
    "요청 동의 확인 충전 변경 응답 설치 저장 공개 단축 연장 출입 인하 분리 시작 귀가 휴식 취소 분석 정리 조정 분실 허용 제한 출근 구매 합의 유지 축소 성공 대출 증가 감소 집중 급증 확대 분산 결합 방해 연착 고정 반납 실시 추가 통일 기록 점검 관찰 갱신 마감 입항 보관 참여 주도 요약 복습 개선 공유 협의 분류 해석 검토 발행 통제 통합 진행 제공".split(
      " ",
    );
  const descriptive =
    "간결 한산 부족 선명 무성 비슷 넉넉 수월 유용 복잡 시급 유리 민감".split(
      " ",
    );
  const family = [verbal, descriptive].find(
    (words) => words.includes(word) && "하한할해했합히".includes(following),
  );

  const matchFinal =
    form(word) === -1 && "이가을를은는과와".includes(following);
  const blanks =
    curated[id] ??
    distract(
      options
        .filter(
          ([w]) =>
            (!family || family.includes(w)) &&
            (!matchFinal || closed(w) === closed(word)),
        )
        .map((r) => r[0]),
      blocked,
      seed,
    );
  return [
    Q("‘" + word + "’의 문맥상 뜻은?", meaning, alt(1), word + " · " + meaning),
    Q("‘" + word + "’에 가까운 표현은?", syn, alt(2), syn + " · " + meaning),
    contrast,
    Q(
      (curated[id] && id !== "train-33-4"
        ? "문맥에 맞는 표현은?"
        : "제시된 뜻과 문맥에 모두 맞는 표현은?") +
        "\n" +
        blank +
        (curated[id] && id !== "train-33-4" ? "" : "\n뜻 · " + meaning),
      word,
      blanks,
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
  const roles = [...pairs.map((p) => p[2]), ...Object.values(otherParticles)];
  const others = pair
    ? roles.slice(0, 4).filter((x) => x !== role)
    : roles.slice(0, 3);
  return Q(
    "‘" + token + "’에서 조사 ‘" + particle + "’의 역할은?\n" + text,
    role,
    others,
    "원문 표현 · " + token + "\n" + particle + " · " + role,
  );
}
const phrases = read("phrases");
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
    const training = set === "train";
    const answer = concise[id] ?? full;
    const alternatives = [...reading[k][n]];
    if (training && k === 3) alternatives[0] = logic[n][0] + ".";
    if (training && k === 4) alternatives[0] = details5[n];
    const prompts = [
      "글쓴이가 한 일은?",
      "본문의 내용과 일치하는 설명은?",
      "본문에서 행동의 이유로 제시한 것은?",
      "글의 요지를 가장 잘 나타낸 것은?",
      "글 전체의 요지를 가장 잘 정리한 것은?",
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
    const parts = k === 4 ? sentences : k === 3 ? phrases[id] : chunks;
    if (parts.join(" ") !== text) throw Error(id);
    // Blank by index, including the final predicate's context for longer texts.
    const start =
      k === 3
        ? Math.floor(parts.length / 2)
        : chunks.length -
          (k === 4 ? Math.min(2, sentences.at(-1).split(" ").length) : 1);
    const units = k === 3 ? parts : chunks;
    const count = k === 3 ? 1 : units.length - start;
    const removed = units.slice(start, start + count).join(" ");
    const gap = [
      ...units.slice(0, start),
      "____",
      ...units.slice(start + count),
    ].join(" ");
    const clue =
      notes[id] ??
      (k === 2 ? compare[n] : undefined) ??
      (training && k === 3
        ? logic[n][1]
        : training && k === 4
          ? "‘" +
            details5[n] +
            "’도 사실이지만 글의 일부입니다. 다음 대목까지 연결해 보세요.\n" +
            sentences.at(-1)
          : k === 2 && !custom
            ? "글에서 제시한 원인 · " +
              answer +
              "\n인과관계를 풀어 쓰면 · " +
              model
            : k === 2
              ? "두 상황을 비교한 결과 · " + model
              : "본문 근거 · " + text);
    const why =
      k === 2 && !custom && !notes[id]
        ? clue
        : [...new Set([answer, model, clue])].join("\n");
    const item = {
      id,
      level: k + 1,
      topic: topics[n],
      text,
      type: sentences.length > 1 ? "문단" : "문장",
      set,
      word,
      model,
      version: training && k !== 3 ? 4 : 5,
    };
    bank.items.push(item);
    bank.questions[id] = [
      Q(prompt, answer, alternatives, why),
      meaning,
      syn,
      contrast,
      blank,
      Q(
        k === 4
          ? "원문의 문장 순서로 배열하세요"
          : "자연스러운 문장이 되도록 배열하세요",
        text,
        parts,
        text,
        variants[id] || [],
      ),
      Q("뜻이 통하도록 빈칸을 직접 완성해 보세요.\n" + gap, removed, [], text),
    ];
    bank.questions[id].push(grammar(id, text));
    if (training && k >= 3) {
      const detail = k === 3 ? details4[n] : details5[n];
      bank.questions[id].push(
        Q(
          "글에서 확인할 수 있는 내용은?",
          detail,
          reading[k][n],
          detail + "\n근거 · " + text,
        ),
      );
    }
  }
}
for (const [name, bank] of Object.entries(banks))
  fs.writeFileSync("public/" + name + ".json", JSON.stringify(bank));
