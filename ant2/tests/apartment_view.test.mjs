// 움직이는 평단 아파트(apartment_view) 순수 기하: 연속 층·보여 줄 8줄 창·엘리베이터 칸 위치·직전/현재 종가
import test from 'node:test';
import assert from 'node:assert/strict';
import { contFloor, viewWindow, carBottom, rideFloors, shortFloor, VIEW_ROWS, ROW_H, CAR_H } from '../src/apartment_view.js';

test('apartment_view: 층 라벨 — 42F · 로비 · 지하 B2', () => {
  assert.equal(shortFloor(42), '42F');
  assert.equal(shortFloor(0), '로비');
  assert.equal(shortFloor(-2), 'B2');
  assert.equal(shortFloor(10), '10F');
});

test('apartment_view: 연속 층은 기준가 0층·1% 한 층(apartmentOf 의 floorOf 와 같은 눈금)', () => {
  const base = 1_000_000;
  const p4 = Math.round(base * 1.01 ** 42);
  assert.ok(Math.abs(contFloor(p4, base) - 42) < 0.01, contFloor(p4, base));
  assert.ok(Math.abs(contFloor(base, base)) < 1e-9);
  assert.equal(contFloor(0, base), null);
  assert.equal(contFloor(NaN, base), null);
});

test('apartment_view: 8줄 창 — 현재 층 위 4층 기준, 직전 종가가 5층 안이면 함께 보이게 위를 올린다', () => {
  const w = viewWindow(48, 50);
  assert.equal(w.top, 52); assert.equal(w.bottom, 45); assert.equal(w.top - w.bottom + 1, VIEW_ROWS);
  assert.ok(w.top >= 50 && w.bottom <= 48, '직전 종가 50F 와 현재 48F 모두 창 안');
  const far = viewWindow(48, 61);      // 13층 위 → 함께 보여 줄 수 없음
  assert.equal(far.top, 52); assert.equal(far.bottom, 45);
  const low = viewWindow(48, 30);
  assert.equal(low.top, 52); assert.equal(low.bottom, 45);
});

test('apartment_view: 엘리베이터 칸 — 행 중앙 정렬·샤프트 안으로 잘림·연속 이동', () => {
  const bottom = 45;
  assert.equal(carBottom(bottom, bottom), -(CAR_H - ROW_H) / 2);                       // 맨 아래 층
  assert.equal(carBottom(bottom + VIEW_ROWS - 1, bottom), VIEW_ROWS * ROW_H - (CAR_H + ROW_H) / 2);   // 맨 위 층
  assert.equal(carBottom(bottom + 99, bottom), carBottom(bottom + VIEW_ROWS - 1, bottom));           // 위로 벗어나면 꼭대기
  assert.equal(carBottom(bottom - 99, bottom), carBottom(bottom, bottom));                            // 아래로 벗어나면 바닥
  assert.ok(carBottom(bottom + 2.5, bottom) > carBottom(bottom + 2, bottom));           // 소수 층도 미세 이동
  assert.equal(carBottom(null, bottom), 0);
});

test('apartment_view: 직전 종가 → 현재 종가(분할 의심 날은 직전=현재로 둔다)', () => {
  const base = 1_000_000;            // p4 기준가($100)
  const cur = 100 * 1.01 ** 48;      // 원 가격(달러)
  const prev = 100 * 1.01 ** 50.5;
  const rf = rideFloors(prev, cur, base, 'SOXL');
  assert.ok(Math.abs(rf.cur - 48) < 0.05, rf.cur); assert.ok(Math.abs(rf.prev - 50.5) < 0.05, rf.prev);
  const sp = rideFloors(cur / 2, cur, base, 'NVDA');   // 2배 분할처럼 보이는 날 → 직전 종가 무시
  assert.equal(sp.prev, sp.cur);
});
