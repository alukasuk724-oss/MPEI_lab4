/** Приводит введённый адрес сервера к виду http(s)://host:port без завершающего слэша. */
export function normalizeServerUrl(input) {
  const text = String(input ?? '').trim();
  if (text === '') return null;
  const withProtocol = /^https?:\/\//i.test(text) ? text : `http://${text}`;
  let url;
  try {
    url = new URL(withProtocol);
  } catch {
    return null;
  }
  if (!url.hostname) return null;
  return `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, '')}`;
}

/** Группирует назначения по дате, сохраняя порядок дат. */
export function groupByDate(assignments) {
  const groups = new Map();
  for (const item of assignments) {
    if (!groups.has(item.date)) groups.set(item.date, []);
    groups.get(item.date).push(item);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({ date, items }));
}

const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

/** 2026-12-07 -> «07.12.2026, пн» */
export function formatDate(iso) {
  const [y, m, d] = iso.split('-');
  const weekday = WEEKDAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()];
  return `${d}.${m}.${y}, ${weekday}`;
}

export function todayIso(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function completionPercent(stat) {
  if (!stat.total) return 0;
  return Math.round((stat.done / stat.total) * 100);
}

export function describePeriod(days) {
  if (days === 1) return 'каждый день';
  if (days === 7) return 'раз в неделю';
  return `раз в ${days} дн.`;
}
