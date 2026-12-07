// 과제 5 고정 검사 10개 (T01~T10). AI A 시작 전에 고정한다. 이후 삭제·완화·기대값 변경 금지.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as core from '../public/core.mjs';

const HEAD = 'record_date,value,unit,change_from_previous,source_name,source_url,source_time,fetched_at';
const row = (date, value, over = {}) => {
  const { unit = '°C', source_name = 'src', source_time = `${date}T00:00:00.000Z` } = over;
  return {
    signal_id: 's', record_date: date, normalized_value: value, unit,
    reading: { source_name, source_url: 'https://example.com/a', source_time, fetched_at: `${date}T00:00:05.000Z` },
  };
};
const cells = (rows, i) => core.toCsv(rows).split('\r\n')[i].split(',');

test('T01 기록 0건 → 머리글 한 줄과 CRLF만', () => {
  assert.equal(core.toCsv([]), `${HEAD}\r\n`);
});

test('T02 기록 1건 → 8개 칸이 정확히, 전일 대비는 빈칸', () => {
  assert.equal(core.toCsv([row('2026-08-24', 10.1)]),
    `${HEAD}\r\n2026-08-24,10.1,°C,,src,https://example.com/a,2026-08-24T00:00:00.000Z,2026-08-24T00:00:05.000Z\r\n`);
});

test('T03 날짜 역순 입력 105(25일), 90(24일) → 날짜 오름차순, 25일 전일 대비 15', () => {
  const rows = [row('2026-08-25', 105), row('2026-08-24', 90)];
  assert.deepEqual([cells(rows, 1)[0], cells(rows, 2)[0], cells(rows, 2)[3]], ['2026-08-24', '2026-08-25', '15']);
});

test('T04 단위가 바뀐 날은 전일 대비 빈칸, source_time이 null이면 빈칸', () => {
  const rows = [row('2026-08-24', 10), row('2026-08-25', 50, { unit: '°F', source_time: null })];
  assert.deepEqual([cells(rows, 2)[3], cells(rows, 2)[6]], ['', '']);
});

test('T05 쉼표·큰따옴표·줄바꿈이 든 출처명은 따옴표로 감싸고 따옴표는 두 번', () => {
  const out = core.toCsv([row('2026-08-24', 1, { source_name: 'a,"b"\nc' })]);
  assert.ok(out.includes(',"a,""b""\nc",'), out);
});

test('T06 = + - @ 로 시작하는 문자열은 앞에 \' 를 붙이고, 음수 값 -3.2는 그대로', () => {
  for (const bad of ['=1+1', '+1', '-1', '@x']) {
    assert.equal(cells([row('2026-08-24', -3.2, { source_name: bad })], 1)[4], `'${bad}`);
  }
  assert.equal(cells([row('2026-08-24', -3.2)], 1)[1], '-3.2');
});

test('T07 10.1 → 10.4 의 전일 대비는 0.3 (부동소수점 꼬리 없음), 10.4 → 10.4 는 0', () => {
  const rows = [row('2026-08-24', 10.1), row('2026-08-25', 10.4), row('2026-08-26', 10.4)];
  assert.deepEqual([cells(rows, 2)[3], cells(rows, 3)[3]], ['0.3', '0']);
});

test('T08 파일 이름은 첫 날짜와 마지막 날짜, 0건이면 없음', () => {
  const a = row('2026-08-24', 1), b = row('2026-08-25', 2);
  assert.equal(core.exportView([b, a]).filename, 'seoul-temperature_2026-08-24_2026-08-25.csv');
  assert.equal(core.exportView([a]).filename, 'seoul-temperature_2026-08-24_2026-08-24.csv');
  assert.equal(core.exportView([]).filename, null);
});

test('T09 버튼 상태: 0건은 비활성 안내, 2건은 활성 "CSV 내려받기 (2일)", 입력은 바뀌지 않음', () => {
  const none = core.exportView([]);
  assert.deepEqual([none.disabled, none.label], [true, '내려받을 기록이 없습니다']);
  const rows = [row('2026-08-25', 2), row('2026-08-24', 1)];
  const before = structuredClone(rows);
  const two = core.exportView(rows);
  core.toCsv(rows);
  assert.deepEqual([two.disabled, two.label], [false, 'CSV 내려받기 (2일)']);
  assert.deepEqual(rows, before);
});

test('T10 화면의 "일별 기록" 구역에 CSV 버튼이 있고 화면이 exportView·toCsv를 사용', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const daily = html.slice(html.indexOf('<section id="daily"'), html.indexOf('<section id="replay"'));
  assert.match(daily.match(/<button[^>]*id="btn-csv"[^>]*>/)?.[0] ?? '', /type="button"/);
  assert.match(html, /exportView\(/);
  assert.match(html, /toCsv\(/);
});
