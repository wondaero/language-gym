import { questionIndex } from "./review.ts";
import { useState, useEffect, useRef } from "react";
import { areas, type Item, type Entry, type Question } from "./core.ts";
import { Mic, ArrowRight, X } from "lucide-react";
export const clock = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
function shuffle(xs: string[], order: boolean) {
  const arr = xs.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[j], arr[i]] = [arr[i], arr[j]];
  }
  if (order && arr.join() === xs.join() && arr.length > 1)
    arr.push(arr.shift()!);
  return arr;
}
export function Speak({
  done,
  short = false,
}: {
  done: () => void;
  short?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [length, setLength] = useState(30),
    [start, setStart] = useState(0),
    [left, setLeft] = useState(30),
    [audio, setAudio] = useState(""),
    [msg, setMsg] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  function stop() {
    const r = recorder.current;
    if (r?.state === "recording") r.stop();
    r?.stream.getTracks().forEach((t) => t.stop());
  }
  useEffect(
    () => () => {
      stop();
      URL.revokeObjectURL(audio);
    },
    [audio],
  );
  useEffect(() => {
    if (!start) return;
    const id = setInterval(() => {
      const n = Math.max(0, length - Math.floor((Date.now() - start) / 1000));
      setLeft(n);
      if (!n) {
        stop();
        clearInterval(id);
      }
    }, 200);
    return () => clearInterval(id);
  }, [start]);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  async function begin(record: boolean) {
    setPending(true);
    if (record)
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        if (!alive.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        try {
          const r = (recorder.current = new MediaRecorder(stream));
          r.ondataavailable = (e) => {
            if (alive.current) setAudio(URL.createObjectURL(e.data));
          };
          r.start();
        } catch {
          stream.getTracks().forEach((t) => t.stop());
          throw Error();
        }
      } catch {
        setMsg("녹음 권한을 확인하세요. 타이머만 진행합니다.");
      }
    setStart(Date.now());
  }
  return (
    <>
      <h2>
        {short
          ? "읽은 내용을 말하고 그 뒤에 일어날 일을 상상해 보세요"
          : "방금 읽은 내용을 내 말로 설명하세요"}
      </h2>
      <p>
        {short
          ? "원문 내용 → 내가 상상한 다음 장면 → 그렇게 생각한 이유"
          : "결론 → 근거 → 사례 → 마무리"}
      </p>
      {start ? (
        <h1>{clock(left)}</h1>
      ) : (
        <>
          <div className="row">
            {[30, 60].map((n) => (
              <button
                className={length === n ? "active" : ""}
                key={n}
                onClick={() => {
                  setLength(n);
                  setLeft(n);
                }}
              >
                {n}초
              </button>
            ))}
          </div>
          <div className="row">
            <button disabled={pending} onClick={() => begin(false)}>
              타이머 시작
            </button>
            {typeof MediaRecorder !== "undefined" &&
              typeof navigator.mediaDevices?.getUserMedia === "function" && (
                <button disabled={pending} onClick={() => begin(true)}>
                  <Mic />
                  녹음 시작
                </button>
              )}
          </div>
          <small>
            녹음은 기기에서만 재생되며 다음 문제로 넘어가면 사라집니다.
          </small>
        </>
      )}
      {msg}
      {audio && <audio controls src={audio} />}
      {start > 0 && !left && (
        <button className="primary" onClick={done}>
          자기 평가하기
        </button>
      )}
    </>
  );
}
export function Quiz({
  item: i,
  a,
  q,
  qs,
  session,
  save,
  next,
  exit,
  progress,
  title,
}: {
  item: Item;
  a: number;
  q: number;
  qs: Question[];
  session: number;
  save: (x: Entry) => void;
  next: () => void;
  exit: () => void;
  progress: number;
  title: string;
}) {
  const [start] = useState(Date.now),
    [now, tick] = useState(Date.now),
    [phase, set] = useState(
      a === 0 || a === 5 || (a === 3 && q % 3 !== 2) ? "read" : "task",
    ),
    [cpm, speed] = useState(0),
    [selected, selectAnswer] = useState(""),
    [revision, revise] = useState(""),
    [draft, write] = useState(""),
    [picked, pick] = useState<number[]>([]),
    [result, mark] = useState<boolean | null>(null);
  const idx = questionIndex(a, q, qs),
    question = qs[idx],
    order = idx === 5,
    practice = order || idx === 6;
  const [options] = useState(() =>
    shuffle(
      order ? question.other : [question.answer, ...question.other],
      order,
    ),
  );
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  function answer(value: string | boolean) {
    const ok =
      typeof value === "boolean"
        ? value
        : [question.answer, ...question.accepted].includes(value);
    if (typeof value === "string") selectAnswer(value);
    mark(ok);
    save({
      id: i.id,
      l: i.level,
      t: Date.now(),
      a,
      q,
      session,
      ok,
      ...(practice ? { practice: true } : {}),
      ...(!practice && typeof value === "string"
        ? { choice: [question.answer, ...question.other].indexOf(value) }
        : {}),
      cpm,
      sec: Math.min(300, Math.max(1, Math.round((Date.now() - start) / 1000))),
    });
  }
  const summarize = i.level >= 4 || qs[0].prompt.startsWith("두 ");
  const criteria =
    a === 5
      ? i.level <= 3
        ? [
            "원문의 핵심을 먼저 전달했나요?",
            "상상한 상황과 실제 내용을 구별했나요?",
            "끝맺는 말로 정리했나요?",
          ]
        : [
            "결론을 먼저 밝혔나요?",
            "근거와 사례를 연결했나요?",
            "핵심을 다시 짚으며 마무리했나요?",
          ]
      : summarize
        ? [
            "조건이나 가능성을 단정하지 않았나요?",
            "세부 사례보다 요지를 남겼나요?",
            "한 문장으로 정리했나요?",
          ]
        : [
            "누가 무엇을 했는지 그대로인가요?",
            "낱말이나 문장 구조를 바꿨나요?",
            "없는 내용을 덧붙이지 않았나요?",
          ];
  const show =
    phase === "read" ||
    (a !== 0 &&
      a !== 5 &&
      (idx !== 3 || question.prompt.includes("대조")) &&
      idx !== 4 &&
      idx !== 5 &&
      idx !== 6 &&
      idx !== 7);
  return (
    <main className="narrow">
      <div className="between">
        <b>{title}</b>
        <button aria-label="종료" onClick={exit}>
          <X />
        </button>
      </div>
      <progress value={progress} max={1} />
      <article>
        <div className="between">
          <b>
            {areas[a]} · Lv.{i.level} · {i.topic}
          </b>
          <small>{clock((now - start) / 1000)}</small>
        </div>
        {show && <p className="passage">{i.text}</p>}
        {phase === "read" ? (
          <button
            className="primary"
            onClick={() => {
              if (a === 0)
                speed(
                  Math.round(
                    (i.text.replace(/\s/g, "").length * 60000) /
                      Math.max(1000, Date.now() - start),
                  ),
                );
              set("task");
            }}
          >
            {a === 0
              ? "다 읽었어요"
              : a === 3
                ? "문장 연습 시작"
                : "글 가리고 말하기"}
            <ArrowRight />
          </button>
        ) : result !== null ? (
          <>
            <h2>
              {a >= 4
                ? "자기 평가를 기록했어요"
                : idx === 6
                  ? "완성한 문장을 원문과 비교하세요"
                  : result
                    ? "정답이에요"
                    : order
                      ? "원문과 순서를 비교하세요"
                      : "한 번 더 살펴보세요"}
            </h2>
            {order && !result && <p>다른 어순도 자연스러울 수 있어요.</p>}
            {practice && <p>비교 연습 · 정답률과 단계 조절에서 제외됩니다.</p>}
            {idx === 6 && (
              <p>
                {question.prompt.split("\n")[1].replace("____", () => draft)}
              </p>
            )}
            {order && <p>{picked.map((j) => options[j]).join(" ")}</p>}
            {a === 2 && (
              <label>
                응용 연습 · ‘{i.word}’ 표현으로 새 문장을 만들어 보세요.
                <textarea
                  value={draft}
                  onChange={(e) => write(e.target.value)}
                  placeholder="직접 쓴 문장은 채점하지 않습니다"
                />
              </label>
            )}
            {!result && a < 4 && !practice && <p>고른 답 · {selected}</p>}
            {a < 4 && <p style={{ whiteSpace: "pre-line" }}>{question.why}</p>}
            {a === 0 && (
              <p>
                {i.level === 1 ? "짧은 글 · 속도 집계 제외" : cpm + "자/분"} ·{" "}
                {result
                  ? "내용 이해 성공"
                  : "속도보다 정확한 이해에 집중하세요"}
              </p>
            )}
            <button className="primary" onClick={next}>
              다음으로 <ArrowRight />
            </button>
          </>
        ) : phase === "compare" ? (
          <>
            {a === 4 && (
              <>
                <p>{draft}</p>
                <b>{summarize ? "요약 예시" : "바꿔 쓴 예시"}</b>
                <p>{i.model}</p>
              </>
            )}
            <h2>자기 평가</h2>
            <ul>
              {criteria.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {a === 4 && (
              <label>
                예시와 비교해 한 번 더 써 보세요.
                <button onClick={() => revise(draft)}>초안 불러오기</button>
                <textarea
                  value={revision}
                  onChange={(e) => revise(e.target.value)}
                />
              </label>
            )}
            <div className="row">
              <button
                disabled={a === 4 && !revision.trim()}
                onClick={() => answer(false)}
              >
                더 연습할게요
              </button>
              <button
                className="active"
                disabled={a === 4 && !revision.trim()}
                onClick={() => answer(true)}
              >
                잘했어요
              </button>
            </div>
          </>
        ) : a === 5 ? (
          <Speak short={i.level <= 3} done={() => set("compare")} />
        ) : a === 4 ? (
          <>
            <h2>
              {summarize
                ? "핵심 내용을 한 문장으로 요약하세요"
                : "뜻을 유지하며 다른 표현으로 바꿔 보세요"}
            </h2>
            <textarea
              value={draft}
              onChange={(e) => write(e.target.value)}
              placeholder="여기에 작성하세요"
            />
            <button
              className="primary"
              disabled={!draft.trim()}
              onClick={() => {
                revise("");
                set("compare");
              }}
            >
              모범 답안 비교
            </button>
          </>
        ) : (
          <>
            <h2>{question.prompt}</h2>
            {order && (
              <div className="row passage">
                {picked.map((j) => (
                  <button
                    key={j}
                    onClick={() => pick(picked.filter((k) => k !== j))}
                  >
                    {options[j]}
                  </button>
                ))}
              </div>
            )}
            {idx === 6 ? (
              <>
                <textarea
                  value={draft}
                  onChange={(e) => write(e.target.value)}
                  placeholder="빈칸에 들어갈 표현"
                />
                <button
                  className="primary"
                  disabled={!draft.trim()}
                  onClick={() => answer(draft.trim())}
                >
                  원문과 비교
                </button>
              </>
            ) : (
              <div className={order ? "row" : "choices"}>
                {options.map((v, j) => (
                  <button
                    disabled={picked.includes(j)}
                    key={j}
                    onClick={() => (order ? pick([...picked, j]) : answer(v))}
                  >
                    {!order && <small>{j + 1}</small>}
                    {v}
                  </button>
                ))}
              </div>
            )}
            {order && (
              <>
                <button onClick={() => pick([])}>다시 배열</button>
                <button
                  disabled={picked.length !== options.length}
                  className="primary"
                  onClick={() =>
                    answer(picked.map((j) => options[j]).join(" "))
                  }
                >
                  정답 확인
                </button>
              </>
            )}
          </>
        )}
      </article>
    </main>
  );
}
