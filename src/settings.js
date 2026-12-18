import { normalizeServerUrl } from './logic.js';

export const STORAGE_KEY = 'dutySchedule.serverUrl';

export function loadServerUrl(storage) {
  try {
    return storage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Сохраняет адрес сервера. Возвращает нормализованный адрес или null, если ввод некорректен. */
export function saveServerUrl(storage, input) {
  const url = normalizeServerUrl(input);
  if (url === null) return null;
  try {
    storage.setItem(STORAGE_KEY, url);
  } catch {
    return null;
  }
  return url;
}

export function clearServerUrl(storage) {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // хранилище недоступно — игнорируем
  }
}
