export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function createApi(baseUrl, fetchImpl = globalThis.fetch) {
  async function request(method, path, body) {
    let response;
    try {
      response = await fetchImpl(baseUrl + path, {
        method,
        headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(`Не удалось подключиться к серверу ${baseUrl}`);
    }

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      const message = data && data.error ? data.error : `Ошибка сервера (${response.status})`;
      throw new ApiError(message, response.status);
    }
    return data;
  }

  return {
    health: () => request('GET', '/health'),
    getMembers: () => request('GET', '/members'),
    addMember: (name) => request('POST', '/members', { name }),
    deleteMember: (id) => request('DELETE', `/members/${id}`),
    getChores: () => request('GET', '/chores'),
    addChore: (name, periodDays) => request('POST', '/chores', { name, periodDays }),
    deleteChore: (id) => request('DELETE', `/chores/${id}`),
    generate: (startDate, days) => request('POST', '/schedule/generate', { startDate, days }),
    getSchedule: (from, to) => {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const query = params.toString();
      return request('GET', `/schedule${query ? `?${query}` : ''}`);
    },
    setDone: (id, done) => request('PATCH', `/assignments/${id}`, { done }),
    getStats: () => request('GET', '/stats'),
  };
}
