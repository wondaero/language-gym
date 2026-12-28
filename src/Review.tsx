import { useState } from "react";
import { areas, rate, type Entry } from "./core.ts";
import { readingSplit, reviewCards } from "./review.ts";
import { Layers, RotateCcw, Check } from "lucide-react";

type Cards = ReturnType<typeof reviewCards>;
export function Recall({ cards }: { cards: Cards }) {
  const [offset, move] = useState(0);
  const [round, set] = useState<{
    queue: Cards;
    total: number;
    retry: Cards;
  } | null>(null);
  function start(batch: Cards) {
    set({ queue: batch, total: batch.length, retry: [] });
  }
  const [open, flip] = useState(false);
  const card = round?.queue[0];
  function advance(repeat: boolean) {
    if (!round || !card) return;
    set({
      ...round,
      queue: round.queue.slice(1),
      retry: repeat ? [...round.retry, card] : round.retry,
    });
    flip(false);
  }
  if (!round)
    return (
      <article>
        <h2>오답 카드</h2>
        <p>
          {cards.length
            ? "읽기·독해·어휘에서 틀린 문제를 보기 없이 떠올려 보세요. 최근 오답부터 한 번에 최대 5개씩 연습합니다."
            : "읽기·독해·어휘에서 틀린 문제는 이곳에 모입니다. 정규 훈련에서 다시 맞히면 목록에서 빠집니다."}
        </p>
        {cards.length > 0 && (
          <button
            className="primary"
            onClick={() => {
              move(0);
              start(cards.slice(0, 5));
            }}
          >
            <Layers />
            오답 카드 시작 · {Math.min(5, cards.length)}개
          </button>
        )}
      </article>
    );
  if (!card)
    return (
      <article aria-live="polite">
        <h2>카드 {round.total}개 복습 완료</h2>
        <p>
          다시 볼 카드 {round.retry.length}개 · 정규 훈련에서 다시 맞히면 오답
          목록에서 빠집니다.
        </p>
        {offset + 5 < cards.length && (
          <button
            className="primary"
            onClick={() => {
              move(offset + 5);
              start(cards.slice(offset + 5, offset + 10));
            }}
          >
            다음 카드 묶음
          </button>
        )}
        {round.retry.length > 0 && (
          <button className="primary" onClick={() => start(round.retry)}>
            <RotateCcw />
            다시 볼 카드만 연습
          </button>
        )}
        <button className="link" onClick={() => set(null)}>
          카드 닫기
        </button>
      </article>
    );
  const { item, idx, area, question } = card;
  const prompt =
    idx === 8
      ? "글에서 확인한 사실을 하나 말해 보세요."
      : idx === 0
        ? [
            "글쓴이가 한 일을 말해 보세요.",
            "글의 내용을 내 말로 설명해 보세요.",
            question.prompt.startsWith("두 ")
              ? "본문에서 비교한 두 가지의 차이는?"
              : "어떤 이유로 그런 행동을 했나요?",
            "글의 핵심 주장을 한 문장으로 말해 보세요.",
            "세부 사실을 연결해 글 전체를 요약해 보세요.",
          ][item.level - 1]
        : question.prompt;
  return (
    <article className="recall">
      <div className="between">
        <b>
          오답 카드 · {round.total - round.queue.length + 1} / {round.total}
        </b>
        <button
          className="link"
          onClick={() => {
            set(null);
            flip(false);
          }}
        >
          닫기
        </button>
      </div>
      <progress
        value={round.total - round.queue.length + 1}
        max={round.total}
      />
      <small>
        {areas[area]} · Lv.{item.level} · {item.topic}
      </small>
      <div aria-live="polite">
        {idx !== 4 && (idx !== 3 || question.prompt.includes("대조")) && (
          <p className="passage">{item.text}</p>
        )}
        <h3>{prompt}</h3>
        {open ? (
          <div className="recallAnswer">
            <b>답안 예시</b>
            <p>{question.answer}</p>
            {idx !== 8 && (
              <p>
                {question.why
                  .split("\n")
                  .filter(
                    (line) => line !== question.answer && line !== item.text,
                  )
                  .join("\n")}
              </p>
            )}
            {(idx === 3 || idx === 4) && <p>{item.text}</p>}
          </div>
        ) : null}
      </div>
      {open ? (
        <div className="recallActions">
          <button onClick={() => advance(true)}>
            <RotateCcw />
            다시 볼게요
          </button>
          <button className="active" onClick={() => advance(false)}>
            <Check />
            떠올렸어요
          </button>
        </div>
      ) : (
        <button className="primary" onClick={() => flip(true)}>
          답안 확인
        </button>
      )}
      <small>자기 점검용 · 훈련 시간과 점수에는 반영되지 않습니다.</small>
    </article>
  );
}

export function ReadingReport({ history }: { history: Entry[] }) {
  const { fresh, again } = readingSplit(history);
  return (
    <article className="readingSplit">
      <h2>처음 보는 글과 복습한 글</h2>
      <p>
        읽기 속도와 독해 훈련의 이해도 정답률입니다. 다른 영역에서 먼저 본 글도
        복습으로 분류합니다.
      </p>
      <table>
        <thead>
          <tr>
            <th>난이도</th>
            <th>첫 노출</th>
            <th>복습</th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3, 4, 5].map((l) => (
            <tr key={l}>
              <th scope="row">{l ? "Lv. " + l : "전체"}</th>
              {[fresh, again].map((group, j) => {
                const rows = group.filter((x) => !l || x.l === l);
                return (
                  <td key={j}>
                    {rows.length ? (
                      <>
                        <b>{rate(rows)}%</b>{" "}
                        <small>
                          {rows.filter((x) => x.ok).length}/{rows.length}
                        </small>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        정답 수 / 응답 수 · 기록이 없으면 — 로 표시합니다. 문제 유형과 표본 수에
        따라 차이가 날 수 있습니다.
      </small>
    </article>
  );
}
