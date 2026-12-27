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
export function Speak({ done }: { done: () => void }) {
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
      <h2>방금 읽은 내용을 내 말로 설명하세요</h2>
      <p>결론 → 근거 → 사례 → 마무리</p>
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
    [draft, write] = useState(""),
    [picked, pick] = useState<number[]>([]),
    [result, mark] = useState<boolean | null>(null);
  const idx = [0, 0, 1 + q, 5 + (q % 3), 0, 0][a],
    question = qs[idx],
    order = idx === 5;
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
    mark(ok);
    save({
      id: i.id,
      l: i.level,
      t: Date.now(),
      a,
      q,
      session,
      ok,
      cpm,
      sec: Math.min(300, Math.max(1, Math.round((Date.now() - start) / 1000))),
    });
  }
  const show =
    phase === "read" ||
    (a !== 0 && a !== 5 && idx !== 4 && idx !== 5 && idx !== 6);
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
        {show && (
          <p className="passage">
            {a === 4 && q === 1
              ? "제가 여기서 말씀드리고자 하는 내용은 다음과 같습니다. " +
                i.text
              : a === 4 && q === 2
                ? "그때 그런 일이 있었다. (상황 자료) " + i.text
                : a === 4 && q === 3
                  ? "있잖아요, 상황은 이래요. " + i.text
                  : i.text}
          </p>
        )}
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
                ? "기억하고 문제 풀기"
                : "글 가리고 말하기"}
            <ArrowRight />
          </button>
        ) : result !== null ? (
          <>
            <h2>
              {a >= 4
                ? "자기 평가를 기록했어요"
                : result
                  ? "정답이에요"
                  : "한 번 더 살펴보세요"}
            </h2>
            {a < 4 && <p>{question.why}</p>}
            {a === 0 && (
              <p>
                {cpm}자/분 ·{" "}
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
                <b>모범 표현</b>
                <p>
                  {q === 3 ? "상황 보고 · " : ""}
                  {i.model}
                </p>
              </>
            )}
            <h2>자기 평가</h2>
            <p>
              핵심 의미가 분명하고{" "}
              {a === 5
                ? "근거와 사례를 순서대로 전달했나요?"
                : "군더더기 없이 자연스러운가요?"}
            </p>
            <div className="row">
              <button onClick={() => answer(false)}>더 연습할게요</button>
              <button className="active" onClick={() => answer(true)}>
                잘했어요
              </button>
            </div>
          </>
        ) : a === 5 ? (
          <Speak done={() => set("compare")} />
        ) : a === 4 ? (
          <>
            <h2>
              {
                [
                  "같은 뜻을 다른 말로 써 보세요",
                  "간결하게 줄여 보세요",
                  "상황 자료로 모호한 말을 구체화하세요",
                  "업무 보고에 맞게 바꿔 보세요",
                ][q]
              }
            </h2>
            <textarea
              value={draft}
              onChange={(e) => write(e.target.value)}
              placeholder="여기에 작성하세요"
            />
            <button
              className="primary"
              disabled={!draft.trim()}
              onClick={() => set("compare")}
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
