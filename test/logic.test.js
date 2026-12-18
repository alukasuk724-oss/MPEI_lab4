import test from 'node:test';
import assert from 'node:assert/strict';
import {
  completionPercent,
  describePeriod,
  formatDate,
  groupByDate,
  normalizeServerUrl,
  todayIso,
} from '../src/logic.js';

test('normalizeServerUrl добавляет протокол и убирает слэш в конце', () => {
  assert.equal(normalizeServerUrl('localhost:8080'), 'http://localhost:8080');
  assert.equal(normalizeServerUrl('  http://localhost:8080/  '), 'http://localhost:8080');
  assert.equal(normalizeServerUrl('https://example.com'), 'https://example.com');
  assert.equal(normalizeServerUrl('127.0.0.1:3000/api/'), 'http://127.0.0.1:3000/api');
});

test('normalizeServerUrl отклоняет пустой и некорректный ввод', () => {
  assert.equal(normalizeServerUrl(''), null);
  assert.equal(normalizeServerUrl('   '), null);
  assert.equal(normalizeServerUrl(null), null);
  assert.equal(normalizeServerUrl('http://'), null);
  assert.equal(normalizeServerUrl('http://exa mple.com'), null);
});

test('groupByDate группирует и сортирует по дате', () => {
  const groups = groupByDate([
    { id: 1, date: '2026-12-02' },
    { id: 2, date: '2026-12-01' },
    { id: 3, date: '2026-12-02' },
  ]);
  assert.deepEqual(groups.map((g) => g.date), ['2026-12-01', '2026-12-02']);
  assert.deepEqual(groups[1].items.map((i) => i.id), [1, 3]);
  assert.deepEqual(groupByDate([]), []);
});

test('formatDate выводит дату и день недели', () => {
  assert.equal(formatDate('2026-12-07'), '07.12.2026, пн');
  assert.equal(formatDate('2026-12-13'), '13.12.2026, вс');
});

test('todayIso форматирует дату по локальному времени', () => {
  assert.equal(todayIso(new Date(2026, 0, 5, 23, 30)), '2026-01-05');
});

test('completionPercent считает процент и не делит на ноль', () => {
  assert.equal(completionPercent({ total: 4, done: 1 }), 25);
  assert.equal(completionPercent({ total: 3, done: 1 }), 33);
  assert.equal(completionPercent({ total: 0, done: 0 }), 0);
});

test('describePeriod', () => {
  assert.equal(describePeriod(1), 'каждый день');
  assert.equal(describePeriod(7), 'раз в неделю');
  assert.equal(describePeriod(3), 'раз в 3 дн.');
});
