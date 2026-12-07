# 목표

서울 기온 정보판에 "일별 기록 CSV 내려받기"를 추가한다.

- `public/core.mjs`에 `toCsv(rows)`와 `exportView(rows)`를 만든다.
- `public/index.html`의 "일별 기록" 구역에 `id="btn-csv"` 버튼을 두고, UTF-8(BOM) CSV 파일을 내려받게 한다.
- 세부 동작은 `tests/csv.test.mjs`의 검사 10개(T01~T10)를 따른다. 기존 검사도 계속 통과해야 한다.

# 현재 상태

- 브랜치 `main`, 최신 커밋 `06b696296bd8c5fdc77a98b25f14c394bb0a9283` (push 안 함).
- 완료: `toCsv(rows)` (`public/core.mjs`, 내부 도우미 `csvCell` 포함). CRLF, 날짜 오름차순, 전일 대비는 기존 `compare()` 사용, 수식 주입 방지, 입력 배열을 바꾸지 않는다.
- `toCsv`의 반환값에는 BOM이 **없다**(T01, T02가 정확한 문자열을 비교한다). BOM은 화면에서 파일을 만들 때 붙인다.
- 미착수: `exportView`, 화면 버튼과 내려받기 동작.
- 이 문서(`HANDOFF.md`)는 커밋하지 않은 파일이다.

# 실행 명령

- 검사: `npm test` (`node --test tests/`, Node v26.13.1에서 확인, 설치할 의존성 없음)
- 화면 확인: `index.html`이 모듈과 `./data/state.json`을 불러오므로 `public/`을 정적 서버로 연다. 예: `python3 -m http.server 8000 -d public`

# 통과 검사

마지막 `npm test`: 20개 중 17개 통과, 3개 실패.

- 기존 `tests/core.test.mjs` 10개: 모두 통과
- CSV T01~T07: 통과
- CSV T08, T09: 실패 (`core.exportView is not a function`)
- CSV T10: 실패 (`btn-csv` 버튼 없음)

# 남은 문제

- T08~T10 실패는 계획된 중단 때문이며, 그 밖에 확인된 결함은 없다.
- 브라우저 화면과 실제 파일 내려받기, 스프레드시트에서의 한글·`°C` 표시는 아직 확인하지 않았다.

# 다음 작업

1. `public/core.mjs`에 `exportView(rows)` 추가. 반환값은 `{ disabled, label, filename }`.
   - 0건: `disabled: true`, `label: '내려받을 기록이 없습니다'`, `filename: null`
   - n건: `disabled: false`, `label: 'CSV 내려받기 (n일)'`, `filename: 'seoul-temperature_<첫 날짜>_<마지막 날짜>.csv'` (1건이면 두 날짜가 같다)
   - 입력 순서는 정렬돼 있지 않을 수 있고, 입력 배열을 바꾸면 안 된다.
2. `public/index.html`
   - `<section id="daily">` 안, `<div id="daily-out">` **바깥**에 `<button id="btn-csv" class="btn secondary" type="button">`를 둔다. `renderDaily()`가 `daily-out`의 `innerHTML`을 통째로 바꾼다.
   - 모듈 스크립트의 `./core.mjs` import에 `toCsv`, `exportView`를 추가한다.
   - 기록은 `saved.daily_readings || []`. `renderDaily()`는 0건이면 일찍 `return`하므로 버튼 상태 설정은 그 앞에서 한다.
   - 클릭 시 `new Blob(['﻿' + toCsv(rows)], { type: 'text/csv;charset=utf-8' })`를 `<a download=filename>`으로 내려받는다.
   - 현재 CSS에는 `.btn` 비활성 모양이 없으므로 `:disabled` 스타일을 추가한다(hover 효과도 확인).
3. `npm test`로 20개 모두 통과를 확인하고, 브라우저에서 내려받기를 눌러 본다.

# 변경 금지 범위

- `tests/csv.test.mjs`: 수정, 삭제, 기대값 완화 금지.
- 기존 `tests/core.test.mjs`가 검사하는 동작을 깨지 않는다.
- CSV 기능과 무관한 파일(`api/`, `scripts/`, `public/data/`, `public/fixtures/`)과 기존 화면 디자인은 바꿀 필요가 없다.
- 요청에 없는 의존성이나 기능을 추가하지 않는다.
