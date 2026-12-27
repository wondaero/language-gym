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
* src/core.ts에서 영역별 시간 비중, 최근 5개 노출 제한, 연속 정답별 복습 간격과 자동 난이도를 계산한다. 자동 단계는 해당 단계 객관 채점 5개마다 조정한다. 한 문제에 최대 300초를 기록하며 마지막 문항 때문에 목표 시간을 넘길 수 있다.
* src/storage.ts에서 localStorage의 gym.v1 형식과 JSON 복구 자료를 검사한다. history, pre, post는 분리된 배열이다. 복습 일정은 기록에서 계산한다. 한 브라우저 한 탭을 권장한다. 다른 주소나 기기로 옮기기 전 설정에서 백업한다.
* public/train.json, pre.json, post.json에 items 배열과 ID별 questions를 저장한다. data/generate.js가 data의 원고와 어휘를 결합한다. npm run content로 재생성할 수 있다. 수동 수정은 재생성 시 덮어쓴다.
* 학습 자료 추가 시 train.json에 기존 항목의 스키마로 새 ID와 문제 8종(이해, 뜻, 유의, 대조, 빈칸, 배열, 완성, 조사)을 추가한다. ID를 재사용하지 않는다. 수량 검사는 초기 500개 기준이므로 확장 시 테스트 기준도 조정한다. 대규모 확장 시 난이도별 파일 분할과 IndexedDB 전환을 권장한다.
* 기초 평가 완료 28일 뒤 사후 평가가 열린다. 단계마다 다섯 문항을 사용한다. 평가용 JSON도 오프라인 캐시되므로 시험 보안용으로 사용할 수 없다. 문항 난이도의 동등성과 실제 학습 효과는 검증 전이다.

## 일반판 원고 2판

`npm run content`로 원고를 반영한 뒤 `npm test`와 `npm run general`을 실행하면 일반판 language-gym.html이 만들어진다. data/scenes와 같은 행 번호의 beginnings, details, terms, paraphrases, ideas, passages가 한 주제에 대응한다. ideas와 passages는 본문과 학습용 요약을 |로 구분한다. lexicon은 어휘, 뜻, 유사 표현, 대조 표현 순이며 밑줄은 공백을 뜻한다. 기존 기록과 연결되는 ID는 그대로 유지했다. 개정 전후에 평가 지문이 달라져 점수 비교에 주의가 필요하다.
