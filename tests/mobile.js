import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const ctx = await b.newContext({
    viewport: { width: 375, height: 812 },
    permissions: ["microphone"],
  });
  const p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(3500);
  await p.goto("http://localhost:4173");
  const click = (text) => p.getByText(text, { exact: true }).first().click();
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("gym.v1")));
  await p.waitForSelector(".hero");
  await p.screenshot({ path: "/tmp/mobile.png", fullPage: true });
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click("기초 독해 평가 시작");
  for (let i = 0; i < 25; i++) {
    await click("다 읽었어요");
    await p.locator(".choices button").first().click();
    await click("다음으로");
    if (i === 2) {
      await p.reload();
      await click("기초 독해 평가 이어하기");
    }
  }
  assert.equal((await state()).pre.length, 25);
  await click("홈으로");
  await click("오늘의 훈련 시작");
  for (let i = 0; i < 6; i++) {
    if (i === 0) await click("다 읽었어요");
    if (i === 1) {
      const wrong = await p.evaluate(async () => {
        const b = await (await fetch("/train.json")).json();
        const item = b.items.find(
          (x) => x.text === document.querySelector(".passage").textContent,
        );
        return b.questions[item.id][0].other[0];
      });
      await p
        .locator(".choices button")
        .filter({ hasText: wrong })
        .first()
        .click();
    } else if (i < 3) await p.locator(".choices button").first().click();
    if (i === 3) {
      await click("문장 연습 시작");
      const buttons = p.locator(".row:not(.passage) button");
      for (const btn of await buttons.all()) await btn.click();
      await click("정답 확인");
    }
    if (i === 4) {
      await p.fill("textarea", "직접 쓴 답변");
      await click("모범 답안 비교");
      assert(await p.getByText("잘했어요", { exact: true }).isDisabled());
      await p.fill("textarea", "표현을 다시 다듬었습니다.");
      await click("잘했어요");
    }
    if (i === 5) {
      await click("글 가리고 말하기");
      await click("녹음 시작");
      await p.waitForTimeout(1200);
      await p.evaluate(() => {
        const d = Date.now();
        Date.now = () => d + 32000;
      });
      await p.waitForSelector("audio");
      await p.evaluate(() => document.querySelector("audio").play());
      await click("자기 평가하기");
      await click("잘했어요");
    }
    await click("다음으로");
  }
  assert.equal((await state()).history[3].practice, true);
  await p.locator("[aria-label=종료]").click();
  await click("홈으로");
  await click("설정");
  await click("다크 모드 켜기");
  await ctx.setOffline(true);
  await p.reload();
  await click("성장 리포트");
  assert.equal(await p.locator(".readingSplit tbody tr").count(), 6);
  const before = await state();
  await click("훈련실");
  await p.getByText("오답 카드 시작").click();
  const count = await p.locator(".recall progress").evaluate((el) => el.max);
  for (let j = 0; j < count; j++) {
    await click("답안 확인");
    await click(j ? "떠올렸어요" : "다시 볼게요");
  }
  await click("다시 볼 카드만 연습");
  await click("답안 확인");
  await click("떠올렸어요");
  await click("카드 닫기");
  assert.deepEqual(await state(), before);
  await click("성장 리포트");
  assert.equal((await state()).history.length, 6);
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    375,
  );
  await click("설정");
  const backup = await p.locator("a[download]").getAttribute("href");
  p.once("dialog", (d) => d.accept());
  await click("기록 초기화");
  assert.equal((await state()).history.length, 0);
  p.once("dialog", (d) => d.accept());
  await p.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(decodeURIComponent(backup.split(",")[1])),
  });
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem("gym.v1")).history.length === 6,
  );
  // Exercise completion and rearrangement on the next two sentence turns.
  await p.reload();
  await click("훈련실");
  await p.locator(".card.c3").click();
  await click("문장 연습 시작");
  await p.fill("textarea", "직접 완성했습니다.");
  await click("원문과 비교");
  assert.equal((await state()).history.at(-1).practice, true);
  await click("다음으로");
  await click("문장 연습 시작");
  for (const button of await p.locator(".row:not(.passage) button").all())
    await button.click();
  await click("정답 확인");
  assert.equal((await state()).history.at(-1).q, 0);
  await p.addInitScript(() => {
    const real = Date.now;
    Date.now = () => real() + 29 * 86400000;
  });
  await p.reload();
  await p.locator(".recommend").last().click();
  for (let i = 0; i < 25; i++) {
    await click("다 읽었어요");
    await p.locator(".choices button").first().click();
    await click("다음으로");
  }
  assert.equal((await state()).post.length, 25);
  assert((await state()).post.every((x) => x.id.startsWith("post-")));
  assert.deepEqual(errors, []);
  console.log("backup, reset, restore and simulated day 29 posttest OK");
  console.log(
    "mobile assessment, six areas, mock microphone, offline report OK",
  );
} finally {
  console.log(
    (await b.contexts()[0].pages()[0].innerText("body")).slice(0, 190),
  );
  await b.close();
}
