import test from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY, clearServerUrl, loadServerUrl, saveServerUrl } from '../src/settings.js';

function fakeStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

test('адрес сохраняется в localStorage в нормализованном виде и читается обратно', () => {
  const storage = fakeStorage();
  assert.equal(loadServerUrl(storage), null);
  assert.equal(saveServerUrl(storage, 'localhost:8080/'), 'http://localhost:8080');
  assert.equal(storage.getItem(STORAGE_KEY), 'http://localhost:8080');
  assert.equal(loadServerUrl(storage), 'http://localhost:8080');
});

test('некорректный адрес не сохраняется', () => {
  const storage = fakeStorage();
  assert.equal(saveServerUrl(storage, ''), null);
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test('clearServerUrl удаляет адрес', () => {
  const storage = fakeStorage();
  saveServerUrl(storage, 'localhost:1');
  clearServerUrl(storage);
  assert.equal(loadServerUrl(storage), null);
});

test('недоступное хранилище не приводит к исключениям', () => {
  const broken = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
    removeItem() { throw new Error('denied'); },
  };
  assert.equal(loadServerUrl(broken), null);
  assert.equal(saveServerUrl(broken, 'localhost:1'), null);
  assert.doesNotThrow(() => clearServerUrl(broken));
});
