import { Recall, ReadingReport } from "./Review.tsx";
import { reviewCards } from "./review.ts";
import { Bible } from "./Bible";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Settings,
  ChartNoAxesColumn,
  House,
  Layers,
  Timer,
  Flame,
  ArrowRight,
  ChevronRight,
  Gauge,
  BookOpenText,
  WholeWord,
  Blocks,
  MessageCircle,
  Mic,
  CalendarDays,
  Target,
  Check,
  Play,
} from "lucide-react";
import {
  areas,
  choose,
  day,
  sum,
  speed,
  rate,
  level,
  type Entry,
  type Item,
  type Question,
} from "./core.ts";
import { Quiz, clock } from "./Quiz.tsx";
import "@fontsource-variable/noto-sans-kr";
import "./style.css";
type Bank = { items: Item[]; questions: Record<string, Question[]> };
const [train, pre, post]: Bank[] = await Promise.all(
  ["train", "pre", "post"].map((n) =>
    fetch("/" + n + ".json").then((r) => r.json()),
  ),
);
import { defaults, key, validate, type State } from "./storage.ts";
const read = (): State => {
  try {
    const value = localStorage.getItem(key);
    return value
      ? validate(JSON.parse(value), [train.items, pre.items, post.items])
      : defaults;
  } catch {
    alert("저장된 기록을 읽지 못했습니다. 새 훈련 전에 백업을 복구하세요.");
    return defaults;
  }
};
const icons = [Gauge, BookOpenText, WholeWord, Blocks, MessageCircle, Mic];
const tabs = ["홈", "훈련실", "성장 리포트", "설정"];
const pct = (x: Entry[]) => (rate(x) === null ? "—" : rate(x) + "%");
const obj = (x: Entry[]) => x.filter((e) => e.a < 3 && !e.practice);
const by = (x: Entry[], a: number) => x.filter((e) => e.a === a);
const duration = (xs: Entry[]) =>
  Math.floor(sum(xs) / 60) + "분 " + (sum(xs) % 60) + "초";
const counts = (x: Entry[]) => new Set(x.map((e) => day(e.t))).size;
const date = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  weekday: "long",
});
function Summary({ xs, history = xs }: { xs: Entry[]; history?: Entry[] }) {
  return (
    <div className="metrics">
      {[
        ["소요 시간", duration(xs)],
        ["채점 문항 정답률", pct(obj(xs))],
        ["읽기 속도", (speed(xs, history) ?? "—") + " 자/분"],
        ["읽기 이해도", pct(by(xs, 0))],
        ["독해 정답률", pct(by(xs, 1))],
        ["어휘 정답률", pct(by(xs, 2))],
      ].map(([l, v]) => (
        <div key={l}>
          <small>{l}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
function Report({ s }: { s: State }) {
  const [range, set] = useState(0),
    h = s.history,
    groups = new Map<string, Entry[]>();
  for (const x of h) {
    const d = new Date(x.t);
    if (range === 1) d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const k = day(d.getTime()).slice(0, range === 2 ? 7 : 10);
    groups.set(k, [...(groups.get(k) || []), x]);
  }
  const series = [...groups].slice(-7),
    max = Math.max(1, ...series.map(([, v]) => speed(v, h) || 0));
  return (
    <>
      <h1>성장 리포트</h1>
      <article>
        <h2>
          누적 훈련 · {counts(h)}일 · {h.length}문제
        </h2>
        <Summary xs={h} />
        <small>
          문장 구성은 채점하지 않습니다. 읽기 속도 평균에는 속도 훈련에서 처음
          접한 2단계 이상 지문만 포함합니다. 다른 영역에서 먼저 본 지문은
          제외합니다.
        </small>
      </article>
      <article>
        <div className="between">
          <h2>읽기 속도</h2>
          <div className="row">
            {["일별", "주별", "월별"].map((l, i) => (
              <button
                key={l}
                className={i === range ? "active" : ""}
                onClick={() => set(i)}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <small>최근 7개 학습 기간 · 자/분 · 이해도 · 객관 정답률</small>
        {!series.length && <p>훈련을 마치면 변화가 표시됩니다.</p>}
        {series.map(([k, v]) => (
          <div key={k} className="bar">
            <small>{k.slice(2)}</small>
            <progress value={speed(v, h) || 0} max={max} />
            <b>
              {speed(v, h) || "—"} · {pct(by(v, 0))} · {pct(obj(v))}
            </b>
          </div>
        ))}
      </article>
      <ReadingReport history={h} />
      <article>
        <h2>4주 독해 평가 비교</h2>
        {s.previous.pre.length + s.earlier.pre.length + s.oldest.pre.length >
          0 && (
          <p>
            이전 판의 기초{" "}
            {s.previous.pre.length + s.earlier.pre.length + s.oldest.pre.length}
            개와 사후{" "}
            {s.previous.post.length +
              s.earlier.post.length +
              s.oldest.post.length}
            개 응답은 백업에 따로 보관됩니다. 같은 지문을 전에 읽었다면 기억이
            점수에 영향을 줄 수 있습니다.
          </p>
        )}
        <p>
          독해와 읽기 속도만 평가합니다. 어휘·문장·표현·말하기는 평가 대상에서
          제외됩니다. 단계당 5문항이므로 한 문항으로도 정답률이 20%p 달라집니다.
          1단계 짧은 글은 속도 평균에서 제외합니다. 속도는 공백을 제외한 글자
          수로 계산하며 이해도와 함께 해석하세요. 전후 차이만으로 학습 효과를
          입증할 수 없습니다.
        </p>
        {[s.pre, s.post].map((v, i) => (
          <section key={i}>
            <h3>
              {i ? "사후" : "기초"} 독해 평가 · {v.length}/25
            </h3>
            <Summary xs={v} />
          </section>
        ))}
        <div className="between">
          <b>난이도</b>
          <b>학습</b>
          <b>기초</b>
          <b>사후</b>
        </div>
        {[1, 2, 3, 4, 5].map((l) => (
          <div key={l} className="between">
            <span>Lv. {l}</span>
            {[h, s.pre, s.post].map((v, i) => (
              <span key={i}>{pct(obj(v).filter((x) => x.l === l))}</span>
            ))}
          </div>
        ))}
      </article>
      <article>
        <h2>자기 평가 · 잘했어요</h2>
        {[4, 5].map((a) => (
          <p key={a}>
            {areas[a]}　{by(h, a).filter((x) => x.ok).length} /{" "}
            {by(h, a).length}회
          </p>
        ))}
      </article>
    </>
  );
}
function App() {
  const [s, update] = useState(read),
    [page, go] = useState(0),
    [session, id] = useState(0),
    [mode, modeSet] = useState<"train" | "pre" | "post">("train"),
    [enabled, select] = useState(s.enabled),
    [round, setRound] = useState(0);
  function patch(p: Partial<State>) {
    const v = { ...s, ...p };
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      alert("저장 공간이 부족합니다. 설정에서 기록을 백업하세요.");
    }
    update(v);
  }
  const h = s.history,
    today = h.filter((x) => day(x.t) === day()),
    goal = s.mins * 60,
    progress = Math.min(100, Math.floor((sum(today) / goal) * 100));
  const days = new Set(h.map((x) => day(x.t))),
    d = new Date();
  if (!days.has(day())) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(day(d.getTime()))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  const weakest = (v: Entry[]) =>
    areas
      .map((_, i) => i)
      .filter((i) => rate(by(v, i)) !== null)
      .sort((a, b) => rate(by(v, a))! - rate(by(v, b))!)[0];
  const weak = weakest(h.slice(-60).filter((x) => s.enabled.includes(x.a)));
  const baseline = s.pre.length < 25,
    remaining = Math.max(
      0,
      28 -
        Math.floor((Date.now() - (s.pre.at(-1)?.t || Date.now())) / 86400000),
    );
  const bank = { train, pre, post }[mode],
    assessment = mode !== "train",
    history = assessment ? s[mode] : h;
  const current = assessment
    ? history
    : history.filter((x) => x.session === session);
  const [target, goalSet] = useState(goal);
  function start(a?: number, after = false) {
    modeSet(baseline ? "pre" : after ? "post" : "train");
    select(a === undefined ? s.enabled : [a]);
    id(Date.now());
    setRound(0);
    goalSet(
      a === undefined
        ? sum(today) >= goal
          ? goal
          : goal - sum(today)
        : Math.round(goal / 5),
    );
    go(4);
  }
  const [task, setTask] = useState<ReturnType<typeof choose>>();
  function getTask() {
    if (!task) return null;
    const { item, a, q } = task;
    return (
      <Quiz
        key={session + "-" + round}
        item={item}
        a={a}
        q={q}
        session={session}
        qs={bank.questions[item.id]}
        progress={
          assessment ? history.length / 25 : Math.min(1, sum(current) / target)
        }
        title={
          assessment
            ? (mode === "pre" ? "기초" : "사후") +
              " 독해 평가 · " +
              history.length +
              "/25"
            : "오늘의 훈련 · " + clock(sum(current)) + " / " + clock(target)
        }
        save={(x) =>
          patch(
            assessment ? { [mode]: [...history, x] } : { history: [...h, x] },
          )
        }
        exit={() => {
          setTask(undefined);
          go(current.length ? 5 : 0);
        }}
        next={() => {
          setTask(undefined);
          setRound(round + 1);
          if (assessment ? history.length >= 25 : sum(current) >= target) go(5);
        }}
      />
    );
  }
  if (page === 4 && !task) {
    const n = history.length;
    setTask(
      assessment
        ? { item: bank.items[(n % 5) * 5 + Math.floor(n / 5)], a: 0, q: 0 }
        : choose(train.items, h, enabled, session, s.fixed),
    );
  }
  const prev = h.filter((x) => x.session !== session),
    last = prev.filter((x) => x.session === prev.at(-1)?.session);
  const delta = (rate(obj(current)) ?? 0) - (rate(obj(last)) ?? 0);
  const title = baseline
    ? "기초 독해 평가 시작"
    : progress === 100
      ? "추가 훈련 시작"
      : progress
        ? "이어서 훈련하기"
        : "오늘의 훈련 시작";
  const list = (
    <div className="cards">
      {areas.map((name, a) => {
        const Icon = icons[a],
          v = by(h, a);
        return (
          <button key={a} onClick={() => start(a)} className={"card c" + a}>
            <i>
              <Icon />
            </i>
            <div>
              <b>{name}</b>
              <small>
                {s.fixed ? "" : "Lv." + level(h, a) + " · "}
                {a === 3
                  ? "배열·완성 연습"
                  : (a >= 4 ? "자기 평가　" : "정답률　") + pct(v)}
              </small>
            </div>
            <ChevronRight />
          </button>
        );
      })}
    </div>
  );
  return (
    <div
      className={s.dark ? "app dark" : "app"}
      style={{ "--size": s.size + "px" } as React.CSSProperties}
    >
      {page === 4 ? (
        getTask()
      ) : (
        <>
          <header>
            <div className="wrap between">
              <button className="brand" onClick={() => go(0)}>
                <img width="37" src="/icon.svg" />
                언어짐
              </button>
              <nav>
                {[House, Layers, ChartNoAxesColumn, Settings].map((Icon, i) => (
                  <button
                    key={i}
                    className={page === i ? "selected" : ""}
                    onClick={() => go(i)}
                  >
                    <Icon />
                    {tabs[i]}
                  </button>
                ))}
              </nav>
              <div className="streak">
                <Flame /> {streak}일 연속
              </div>
            </div>
          </header>
          <main className={page === 0 || page === 1 ? "" : "narrow"}>
            {import.meta.env.MODE !== "general" && page === 6 ? (
              <Bible />
            ) : page === 0 ? (
              <>
                <div className="between intro">
                  <h1>오늘의 훈련</h1>
                  <small>
                    <CalendarDays />
                    {date.format(Date.now())}
                  </small>
                </div>
                {import.meta.env.MODE !== "general" && (
                  <button className="recommend" onClick={() => go(6)}>
                    <BookOpen />
                    성경 훈련 · 개역한글 12절
                    <ChevronRight />
                  </button>
                )}
                {baseline &&
                  s.previous.pre.length +
                    s.earlier.pre.length +
                    s.oldest.pre.length >
                    0 && (
                    <article>
                      독해 평가 문항이 바뀌어 기초 독해 평가를 다시 진행합니다.
                      이전 평가 응답과 학습 기록은 보존됩니다.
                    </article>
                  )}
                <section className="hero">
                  <div className="label">
                    <Timer />
                    {s.mins}분 루틴
                  </div>
                  <h1>
                    매일 조금씩,
                    <br />
                    단단해지는 언어 근육
                  </h1>
                  <p>
                    {baseline
                      ? "첫 훈련 전, 25문항으로 출발점을 확인해요."
                      : "오늘도 나만의 속도로 훈련해요."}
                  </p>
                  <button className="primary" onClick={() => start()}>
                    <Play fill="currentColor" />
                    {baseline && s.pre.length
                      ? "기초 독해 평가 이어하기"
                      : title}
                    <ArrowRight />
                  </button>
                </section>
                <article className="stats">
                  {[
                    [Target, "오늘의 진행률", progress + "%"],
                    [Timer, "누적 학습 시간", Math.floor(sum(h) / 60) + "분"],
                    [Check, "완료한 훈련 문제", h.length + "개"],
                  ].map(([I, l, v], i) => {
                    const Icon = I as typeof Timer;
                    return (
                      <div key={i}>
                        <i>
                          <Icon />
                        </i>
                        <div>
                          <small>{String(l)}</small>
                          <strong>{String(v)}</strong>
                        </div>
                        {!i && <progress value={progress} max={100} />}
                      </div>
                    );
                  })}
                </article>
                <div className="between">
                  <h2>영역별 훈련</h2>
                  <button className="link" onClick={() => go(1)}>
                    훈련실 <ChevronRight />
                  </button>
                </div>
                {list}
                <button
                  className="recommend"
                  onClick={() => start(weak ?? s.enabled[0])}
                >
                  추천 훈련　·　{areas[weak ?? s.enabled[0]]}
                  <ArrowRight />
                </button>
              </>
            ) : page === 1 ? (
              <>
                <h1>훈련실</h1>
                <article>
                  <h2>
                    {baseline
                      ? "기초 독해 평가 · " + s.pre.length + "/25"
                      : "오늘의 루틴 · " + s.mins + "분"}
                  </h2>
                  <p>
                    {baseline
                      ? "읽기를 마치면 글이 가려집니다. 내용을 떠올려 답하세요. 평가를 마치면 영역별 훈련이 열립니다."
                      : enabled.length &&
                        "최근 성취도에 따라 각 영역의 시간이 조절됩니다."}
                  </p>
                  <button className="primary" onClick={() => start()}>
                    {title}
                  </button>
                </article>
                {!baseline && <Recall cards={reviewCards(h, train)} />}
                {list}
              </>
            ) : page === 2 ? (
              <Report s={s} />
            ) : page === 3 ? (
              <>
                <h1>설정</h1>
                <article>
                  {(["mins", "size", "fixed"] as const).map((k, i) => (
                    <section key={k}>
                      <h3>
                        {["하루 학습 시간", "본문 글자 크기", "난이도"][i]}
                      </h3>
                      <div className="row">
                        {[
                          [5, 10, 15, 20],
                          [16, 18, 22, 26],
                          [0, 1, 2, 3, 4, 5],
                        ][i].map((n) => (
                          <button
                            key={n}
                            className={s[k] === n ? "active" : ""}
                            onClick={() => patch({ [k]: n })}
                          >
                            {i === 2
                              ? n
                                ? "Lv." + n
                                : "영역별 자동"
                              : n + (i ? "px" : "분")}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                  <h3>루틴 영역</h3>
                  <div className="row">
                    {areas.map((l, i) => {
                      const on = s.enabled.includes(i);
                      return (
                        <button
                          key={i}
                          disabled={on && s.enabled.length === 1}
                          className={on ? "active" : ""}
                          onClick={() =>
                            patch({
                              enabled: on
                                ? s.enabled.filter((n) => n !== i)
                                : [...s.enabled, i],
                            })
                          }
                        >
                          {l}
                        </button>
                      );
                    })}
                  </div>
                  <button onClick={() => patch({ dark: !s.dark })}>
                    다크 모드 {s.dark ? "끄기" : "켜기"}
                  </button>
                </article>
                <article>
                  <h2>이 기기의 기록</h2>
                  <div className="row">
                    <a
                      download="gym.json"
                      href={
                        "data:application/json;charset=utf-8," +
                        encodeURIComponent(JSON.stringify(s))
                      }
                    >
                      백업 저장
                    </a>
                    <label>
                      백업 복구
                      <input
                        hidden
                        type="file"
                        accept=".json"
                        onChange={async (e) => {
                          try {
                            const v = JSON.parse(
                              await e.target.files![0].text(),
                            );
                            const restored = validate(v, [
                              train.items,
                              pre.items,
                              post.items,
                            ]);
                            if (confirm("현재 기록을 백업으로 교체할까요?"))
                              patch(restored);
                          } catch {
                            alert("백업을 읽을 수 없습니다.");
                          }
                        }}
                      />
                    </label>
                    <button
                      onClick={() => {
                        if (confirm("학습과 평가 기록을 모두 삭제할까요?"))
                          patch({
                            history: [],
                            pre: [],
                            post: [],
                            previous: defaults.previous,
                            earlier: defaults.earlier,
                            oldest: defaults.oldest,
                          });
                      }}
                    >
                      기록 초기화
                    </button>
                  </div>
                </article>
              </>
            ) : (
              <>
                <h1>{assessment ? "독해 평가 결과" : "훈련 결과"}</h1>
                <article>
                  <Summary xs={current} history={history} />
                  <p>
                    더 연습할 영역　{areas[weakest(current)] || "—"}{" "}
                    {weakest(current) >= 4 && "(자기 평가)"}
                  </p>
                  {!assessment && last.length > 0 && (
                    <p>
                      {obj(current).length > 0 && obj(last).length > 0 && (
                        <>
                          정답률 변화 {delta > 0 ? "+" : ""}
                          {delta}%p
                          <br />
                        </>
                      )}
                      이전 훈련　{duration(last)} · 정답률 {pct(obj(last))} ·{" "}
                      {speed(last, h) || "—"} 자/분
                    </p>
                  )}
                  <button className="primary" onClick={() => go(0)}>
                    홈으로
                  </button>
                </article>
              </>
            )}
            {(page === 2 || page === 0) && !baseline && s.post.length < 25 && (
              <button
                className="recommend"
                disabled={remaining > 0}
                onClick={() => start(undefined, true)}
              >
                4주 사후 독해 평가{" "}
                {remaining ? "· " + remaining + "일 후 열림" : "시작"}
              </button>
            )}
          </main>
        </>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js");
