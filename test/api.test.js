import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, createApi } from '../src/api.js';

function mockFetch(status, body) {
  const calls = [];
  const impl = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => (body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body)),
    };
  };
  return { impl, calls };
}

test('addMember отправляет POST с JSON и возвращает ответ', async () => {
  const { impl, calls } = mockFetch(201, { id: 1, name: 'Аня' });
  const api = createApi('http://s:1', impl);
  const result = await api.addMember('Аня');
  assert.deepEqual(result, { id: 1, name: 'Аня' });
  assert.equal(calls[0].url, 'http://s:1/members');
  assert.equal(calls[0].options.method, 'POST');
  assert.deepEqual(JSON.parse(calls[0].options.body), { name: 'Аня' });
  assert.equal(calls[0].options.headers['Content-Type'], 'application/json');
});

test('getSchedule формирует строку запроса', async () => {
  const { impl, calls } = mockFetch(200, []);
  const api = createApi('http://s:1', impl);
  await api.getSchedule();
  await api.getSchedule('2026-12-01', '2026-12-07');
  assert.equal(calls[0].url, 'http://s:1/schedule');
  assert.equal(calls[1].url, 'http://s:1/schedule?from=2026-12-01&to=2026-12-07');
});

test('generate, setDone и delete используют верные методы и пути', async () => {
  const { impl, calls } = mockFetch(200, {});
  const api = createApi('http://s:1', impl);
  await api.generate('2026-12-07', 7);
  await api.setDone(5, true);
  await api.deleteChore(3);
  assert.equal(calls[0].url, 'http://s:1/schedule/generate');
  assert.deepEqual(JSON.parse(calls[0].options.body), { startDate: '2026-12-07', days: 7 });
  assert.equal(calls[1].options.method, 'PATCH');
  assert.equal(calls[1].url, 'http://s:1/assignments/5');
  assert.equal(calls[2].options.method, 'DELETE');
  assert.equal(calls[2].url, 'http://s:1/chores/3');
});

test('204 без тела возвращает null', async () => {
  const { impl } = mockFetch(204);
  const api = createApi('http://s:1', impl);
  assert.equal(await api.deleteMember(1), null);
});

test('сообщение об ошибке берётся из ответа сервера', async () => {
  const { impl } = mockFetch(400, { error: 'Укажите имя' });
  const api = createApi('http://s:1', impl);
  await assert.rejects(api.addMember(''), (err) => {
    assert.ok(err instanceof ApiError);
    assert.equal(err.message, 'Укажите имя');
    assert.equal(err.status, 400);
    return true;
  });
});

test('ошибка без JSON-тела даёт общее сообщение', async () => {
  const { impl } = mockFetch(502, '<html>bad gateway</html>');
  const api = createApi('http://s:1', impl);
  await assert.rejects(api.getMembers(), /Ошибка сервера \(502\)/);
});

test('сетевая ошибка превращается в понятное сообщение', async () => {
  const api = createApi('http://s:1', async () => {
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(api.health(), /Не удалось подключиться к серверу http:\/\/s:1/);
});
