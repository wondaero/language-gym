import { useState } from "react";
import { Speak } from "./Quiz";
import verses from "./verses.json";
const lessons = [
  [
    "창세기 1:1",
    "창조의 대상으로 나온 것은?",
    "하늘과 땅",
    "빛과 어둠",
    "낮과 밤",
    "태초",
    "맨 처음",
    "마지막 날",
    "맨 처음에 하나님이 하늘과 땅을 지으셨다.",
  ],
  [
    "시편 23:1",
    "여호와를 무엇에 비유했나요?",
    "양을 돌보는 사람",
    "포도원 주인",
    "길을 떠난 나그네",
    "목자",
    "양을 치는 사람",
    "곡식을 거두는 사람",
    "여호와가 나를 양처럼 돌보시니 내게 부족한 것이 없다.",
  ],
  [
    "잠언 15:1",
    "두 말투의 차이를 가장 잘 설명한 것은?",
    "부드러운 대답은 화를 누그러뜨린다",
    "거친 말이 화를 가라앉힌다",
    "말투는 분노와 관계없다",
    "유순한",
    "부드럽고 온화한",
    "거칠고 사나운",
    "부드럽게 대답하면 화가 가라앉지만 거친 말은 화를 돋운다.",
  ],
  [
    "잠언 16:9",
    "사람이 계획하는 일과 대비되는 것은?",
    "여호와가 걸음을 이끄는 일",
    "사람이 계획을 포기하는 일",
    "다른 사람이 길을 막는 일",
    "인도",
    "길을 이끌어 줌",
    "계획을 취소함",
    "사람이 앞길을 계획해도 그 발걸음을 이끄시는 분은 여호와다.",
  ],
  [
    "전도서 3:1",
    "두 구절이 공통으로 강조하는 것은?",
    "일마다 알맞은 때가 있다",
    "모든 목적은 한꺼번에 이뤄진다",
    "기한을 정할 수 없다",
    "범사",
    "모든 일",
    "급한 일",
    "세상 모든 일에는 정해진 때가 있고 목적마다 이뤄질 때가 있다.",
  ],
  [
    "마태복음 5:14",
    "빛의 특성을 설명하기 위해 든 예는?",
    "산 위의 마을",
    "들판의 꽃",
    "등잔 아래의 그늘",
    "숨기우지",
    "감추어지지",
    "드러나지",
    "너희는 세상의 빛이다. 산 위에 있는 마을은 감출 수 없다.",
  ],
  [
    "마태복음 7:7",
    "요청하는 행동이 어떤 순서로 나오나요?",
    "구하기 → 찾기 → 두드리기",
    "찾기 → 두드리기 → 구하기",
    "두드리기 → 구하기 → 찾기",
    "구하라",
    "달라고 청하라",
    "위험에서 건져라",
    "청하면 받고 찾으면 찾게 되며 문을 두드리면 열릴 것이다.",
  ],
  [
    "요한복음 8:32",
    "자유롭게 하는 것으로 제시된 것은?",
    "진리",
    "시간",
    "재물",
    "자유케",
    "자유롭게",
    "얽매이게",
    "너희가 진리를 알게 되고 그 진리가 너희를 자유롭게 할 것이다.",
  ],
  [
    "로마서 12:15",
    "두 상황에 공통된 태도는?",
    "다른 사람의 감정에 동참하기",
    "슬픈 감정을 숨기기",
    "기쁜 일만 나누기",
    "함께",
    "더불어",
    "따로",
    "기뻐하는 이와 같이 기뻐하고 우는 이와 같이 울어라.",
  ],
  [
    "야고보서 1:19",
    "가장 먼저 서두르라고 한 행동은?",
    "듣기",
    "말하기",
    "화내기",
    "더디",
    "서두르지 않고",
    "재빨리",
    "사랑하는 형제들이여, 잘 알다시피 누구나 듣는 데는 빠르고 말하거나 화내는 데는 신중해야 한다.",
  ],
  [
    "갈라디아서 6:2",
    "서로 짐을 지는 행동의 목적은?",
    "그리스도의 법을 이루기",
    "자신의 능력을 보여 주기",
    "남에게 짐을 모두 넘기기",
    "성취",
    "뜻한 바를 이룸",
    "뜻을 바꿈",
    "서로 짐을 나누어 지며 그리스도의 법을 실천하라.",
  ],
  [
    "고린도전서 13:4",
    "사랑의 특징으로 긍정한 태도는?",
    "오래 참고 온화하게 대하기",
    "자기 자랑하기",
    "남을 시기하기",
    "투기",
    "남이 잘되는 것을 시기함",
    "이익을 노리고 투자함",
    "사랑은 인내하고 부드러우며 남을 시기하거나 자신을 내세우거나 거만하게 굴지 않는다.",
  ],
];
type Log = {
  i: number;
  ok: boolean;
  vocab: boolean;
  speed: number;
  writing: boolean;
  speech: boolean;
};
const key = "gym.bible.1";
export function Bible() {
  const [logs, store] = useState<Log[]>(() =>
    JSON.parse(localStorage.getItem(key) || "[]"),
  );
  const [i, open] = useState(-1),
    [step, next] = useState(0),
    [start, time] = useState(0),
    [speed, setSpeed] = useState(0),
    [draft, write] = useState(""),
    [ok, mark] = useState(false),
    [vocab, check] = useState(false),
    [writing, rate] = useState(false),
    [seed, roll] = useState(0);
  const done = new Set(logs.map((x) => x.i));
  const weak = [...done].filter(
    (n) => !logs.filter((x) => x.i === n).at(-1)?.vocab,
  );
  function begin(n: number) {
    open(n);
    time(Date.now());
    next(0);
    write("");
    roll(Math.floor(Math.random() * 6));
  }
  if (i < 0)
    return (
      <>
        <h1>성경 훈련</h1>
        <article>
          <b>개역한글판 · 선별 본문 {done.size}/12</b>
          <progress max={12} value={done.size} />
          <p>
            한 절을 읽고 핵심을 짚은 뒤, 오늘 쓰는 말로 바꾸고 소리 내어 설명해
            보세요.
          </p>
          <button
            className="primary"
            onClick={() =>
              begin(
                weak[0] ??
                  Math.max(
                    0,
                    lessons.findIndex((_, n) => !done.has(n)),
                  ),
              )
            }
          >
            {weak.length ? "틀린 어휘 복습" : "읽기 시작"}
          </button>
          <small>
            일반 훈련과 별도로 이 브라우저에 저장됩니다. 일반 기록 백업에는
            포함되지 않습니다.
          </small>
        </article>
        {lessons.map(([ref], n) => (
          <button
            key={ref}
            className="recommend between"
            onClick={() => begin(n)}
          >
            {ref}
            <span>
              {weak.includes(n)
                ? "어휘 복습"
                : done.has(n)
                  ? "완료 ✓"
                  : "읽기 →"}
            </span>
          </button>
        ))}
        <small>
          성경전서 개역한글판 · 대한성서공회 · 전자 본문 대조 자료
          @scoynim/bible 0.1.1
        </small>
        <button
          onClick={() => {
            if (confirm("성경 훈련 기록만 삭제할까요?")) {
              localStorage.removeItem(key);
              store([]);
            }
          }}
        >
          성경 기록 초기화
        </button>
      </>
    );
  const [ref, prompt, answer, b, c, word, meaning, other, model] = lessons[i];
  const text = verses[i];
  const choices = step === 1 ? [answer, b, c] : [meaning, other];
  const offset = seed % choices.length;
  function finish(speech: boolean) {
    const list = [...logs, { i, ok, vocab, speed, writing, speech }];
    localStorage.setItem(key, JSON.stringify(list));
    store(list);
    next(8);
  }
  return (
    <>
      <div className="between">
        <h2>{ref}</h2>
        <button onClick={() => open(-1)}>목록</button>
      </div>
      <progress value={step} max={8} />
      <article>
        <small>개역한글판 · {i + 1} / 12</small>
        {![1, 6, 7].includes(step) && <p className="passage">{text}</p>}
        {step === 0 ? (
          <button
            className="primary"
            onClick={() => {
              setSpeed(
                Math.round(
                  (text.replace(/\s/g, "").length * 60000) /
                    Math.max(Date.now() - start, 1000),
                ),
              );
              next(1);
            }}
          >
            다 읽었어요
          </button>
        ) : step === 1 || step === 3 ? (
          <>
            <h2>{step === 1 ? prompt : "‘" + word + "’의 문맥상 뜻은?"}</h2>
            <div className="choices">
              {choices.map((_, j) => {
                const n = (j + offset) % choices.length;
                return (
                  <button
                    key={j}
                    onClick={() => {
                      if (step === 1) mark(n === 0);
                      else check(n === 0);
                      next(step + 1);
                    }}
                  >
                    {choices[n]}
                  </button>
                );
              })}
            </div>
          </>
        ) : step === 2 ? (
          <>
            <h2>{ok ? "정답이에요" : "본문을 다시 확인해 보세요"}</h2>
            <p>
              {answer} · {model}
            </p>
            <button className="primary" onClick={() => next(3)}>
              어휘 풀기
            </button>
          </>
        ) : step === 4 ? (
          <>
            <b>
              {vocab ? "정답" : "복습할 어휘"} · {word} — {meaning}
            </b>
            <h2>지금 쓰는 말로 바꿔 보세요</h2>
            <textarea value={draft} onChange={(e) => write(e.target.value)} />
            <button
              className="primary"
              disabled={!draft.trim()}
              onClick={() => next(5)}
            >
              예시 비교
            </button>
          </>
        ) : step === 6 ? (
          <Speak done={() => next(7)} />
        ) : step === 8 ? (
          <>
            <h2>한 절 훈련 완료</h2>
            <p>
              {speed}자/분 · 독해 {ok ? "정답" : "오답"} · 어휘{" "}
              {vocab ? "정답" : "오답"}
            </p>
            <p>
              자기 평가 · 표현 {writing ? "성공" : "연습 필요"} · 말하기{" "}
              {logs.at(-1)?.speech ? "성공" : "연습 필요"}
            </p>
            <button className="primary" onClick={() => open(-1)}>
              본문 목록
            </button>
          </>
        ) : (
          <>
            {step === 5 && (
              <>
                <p>{draft}</p>
                <b>현대어 표현 예시 · 학습용</b>
                <p>{model}</p>
              </>
            )}
            <h2>자기 평가</h2>
            <p>
              {step === 5
                ? "핵심 뜻을 자연스럽게 옮겼나요? 다음은 본문을 가리고 말하기입니다."
                : "핵심을 내 말로 설명하고 사례를 들었나요?"}
            </p>
            <div className="row">
              {[false, true].map((v) => (
                <button
                  key={String(v)}
                  onClick={() => {
                    if (step === 5) {
                      rate(v);
                      next(6);
                    } else finish(v);
                  }}
                >
                  {v ? "잘했어요" : "더 연습할게요"}
                </button>
              ))}
            </div>
          </>
        )}
      </article>
    </>
  );
}
