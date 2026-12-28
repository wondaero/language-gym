# 언어짐

[일반판 2판 문장 검토 요청서](CONTENT_REVIEW.md)

Node 24에서 `npm ci` 후 `npm run dev`로 실행한다. 백엔드와 API 키는 필요 없다.
`npm run build`로 타입 검사 후 생성되는 dist 전체를 HTTPS 루트에 배포한다.
최초 접속 후 서비스 워커가 캐시를 채워야 오프라인 사용이 가능하다.
`npm run standalone`은 모든 자료를 포함하는 language-gym.html도 만든다.
파일을 직접 열면 브라우저에 따라 저장 및 마이크 권한이 제한될 수 있다.

## 검증

* `npm test`로 데이터 무결성, 복습 간격, 선택 우선순위와 단계 조절을 검사한다.
* 빌드 후 `npm run preview -- --port 4173 --strictPort`를 띄우고 다른 터미널에서 `npm run mobile`을 실행한다. CHROME으로 Chromium 실행 경로를 지정할 수 있다. 기본값은 /usr/bin/chromium이다. 테스트용 마이크와 가상 날짜를 사용한다.

## 구조

* src/main.tsx는 화면과 세션 전환, src/Quiz.tsx는 문제 풀이와 녹음을 담당한다. 녹음은 메모리에만 둔다.
* src/core.ts에서 영역별 시간 비중, 최근 5개 노출 제한, 연속 정답별 복습 간격과 자동 난이도를 계산한다. 자동 단계는 읽기·독해와 어휘 두 그룹에서 각각 해당 단계 채점 5개마다 조정한다. 문장 구성, 표현과 말하기의 지문은 읽기 단계를 따른다. 한 문제에 최대 300초를 기록하며 마지막 문항 때문에 목표 시간을 넘길 수 있다.
* src/storage.ts에서 localStorage의 gym.v1 형식과 JSON 복구 자료를 검사한다. history, pre, post는 분리된 배열이다. 복습 일정은 기록에서 계산한다. 한 브라우저 한 탭을 권장한다. 다른 주소나 기기로 옮기기 전 설정에서 백업한다.
* public/train.json, pre.json, post.json에 items 배열과 ID별 questions를 저장한다. data/generate.js가 data의 원고와 어휘를 결합한다. npm run content로 재생성할 수 있다. 수동 수정은 재생성 시 덮어쓴다.
* 문항 추가 시 기존 ID와 행 순서를 유지하고 data의 원고와 생성기의 세트 구분 및 수량 테스트를 함께 갱신한다. 생성 결과를 직접 편집하면 재생성 때 사라진다.
* 기초 평가 완료 28일 뒤 사후 평가가 열린다. 단계마다 다섯 문항을 사용한다. 평가용 JSON도 오프라인 캐시되므로 시험 보안용으로 사용할 수 없다. 문항 난이도의 동등성과 실제 학습 효과는 검증 전이다.

## 일반판 원고 5판

[검토 결과와 변경 근거](REVIEW_RESPONSE_V4.md)에는 평가 문항 정보가 있다. 평가 전에는 열람에 주의한다.

- `data/scenes`의 주제와 행 번호를 기준으로 1·3단계는 level1.json과 level3.json의 ID별 본문, 모범 표현, 정답, 선택적 질문을 쓴다. 2단계는 details와 paraphrases, 4·5단계는 ideas와 passages를 쓴다.
- reading/1~5에는 행마다 독해 오답 세 개를 |로 구분한다. reading/concise.json은 모범 표현과 다른 짧은 정답을 담는다. vocabulary.json은 핵심어, 뜻, 유사 표현, 대조 표현 또는 null을 담고 particles.json은 조사 문제용 어절을 지정한다.
- beginnings, terms, lexicon은 이전 생성기용 자료이며 evaluation은 평가 상황을 요약한 참고 원고다. 현재 생성기에서는 읽지 않는다.
- `npm run content` → `npm test` → `npm run build` → `npm run general` 순으로 확인한다. 마지막 명령이 일반판 단일 파일 language-gym.html을 만든다.
- 이전 파일의 설정에서 기록을 백업한 뒤 새 파일에서 복원한다. 브라우저에 따라 파일 경로가 바뀌면 저장 공간이 달라진다. 예전 평가 응답은 별도 보존하고 5판 기초 독해 평가를 다시 시작한다.
- 4단계 배열 단위는 phrases.json에, 비교 해설은 reading/comparison.json에 있다. reading/reason4는 오해하기 쉬운 주장과 해설, reading/detail4와 detail5는 속도 훈련의 사실 확인 정답이다. 4·5단계 학습용은 Q8에 사실 확인 문제를 추가했다. 이 두 단계에서 Q0은 첫 오답을 각각 오해하기 쉬운 주장과 부분 사실로 바꾼다. Q8은 reading/4와 reading/5의 원래 오답 세 개를 쓴다.
- Q5 배열과 Q6 직접 완성은 practice로 기록하고 정답률과 단계에서 제외한다. Q7은 이전 기록과 호환되도록 데이터에만 남기고 출제하지 않는다. 객관식 choice 값은 섞기 전 정답 0, 오답 1~3이다. 5판 이전 평가 응답은 previous, earlier, oldest에 분리 보존한다. 읽기 속도 평균은 전 영역의 학습 기록에서 첫 노출이 속도 훈련인 2단계 이상 글만 사용한다.
- 보기 단서 통계는 `node tests/cues.js`로 확인한다. 비교 대상 커밋을 추가 인수로 줄 수 있다.
