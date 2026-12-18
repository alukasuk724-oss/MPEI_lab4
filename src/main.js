import { createApi } from './api.js';
import { loadServerUrl, saveServerUrl, clearServerUrl } from './settings.js';
import { completionPercent, describePeriod, formatDate, groupByDate, todayIso } from './logic.js';

const $ = (id) => document.getElementById(id);

let api = null;

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const child of children) node.append(child);
  return node;
}

function showMessage(text, isError = false) {
  const box = $('message');
  box.textContent = text;
  box.className = text ? (isError ? 'message error' : 'message ok') : 'message';
}

async function guarded(action) {
  try {
    showMessage('');
    await action();
  } catch (err) {
    showMessage(err.message, true);
  }
}

function renderMembers(members) {
  const list = $('members');
  list.replaceChildren();
  if (members.length === 0) list.append(el('li', { className: 'empty', textContent: 'Пока никого нет' }));
  for (const m of members) {
    const del = el('button', { textContent: '✕', title: 'Удалить', className: 'icon' });
    del.addEventListener('click', () => guarded(async () => {
      await api.deleteMember(m.id);
      await refreshAll();
    }));
    list.append(el('li', {}, el('span', { textContent: m.name }), del));
  }
}

function renderChores(chores) {
  const list = $('chores');
  list.replaceChildren();
  if (chores.length === 0) list.append(el('li', { className: 'empty', textContent: 'Дел пока нет' }));
  for (const c of chores) {
    const del = el('button', { textContent: '✕', title: 'Удалить', className: 'icon' });
    del.addEventListener('click', () => guarded(async () => {
      await api.deleteChore(c.id);
      await refreshAll();
    }));
    list.append(el('li', {},
      el('span', { textContent: `${c.name} — ${describePeriod(c.periodDays)}` }), del));
  }
}

function renderSchedule(assignments) {
  const box = $('schedule');
  box.replaceChildren();
  if (assignments.length === 0) {
    box.append(el('p', { className: 'empty', textContent: 'График пока не составлен' }));
    return;
  }
  for (const group of groupByDate(assignments)) {
    const card = el('div', { className: 'day' }, el('h3', { textContent: formatDate(group.date) }));
    for (const a of group.items) {
      const checkbox = el('input', { type: 'checkbox', checked: a.done });
      checkbox.addEventListener('change', () => guarded(async () => {
        await api.setDone(a.id, checkbox.checked);
        await refreshStats();
        checkbox.closest('label').classList.toggle('done', checkbox.checked);
      }));
      const label = el('label', { className: a.done ? 'done' : '' },
        checkbox, ` ${a.choreName} — `, el('b', { textContent: a.memberName }));
      card.append(label);
    }
    box.append(card);
  }
}

function renderStats(stats) {
  const box = $('stats');
  box.replaceChildren();
  for (const s of stats) {
    box.append(el('li', {}, `${s.name}: ${s.done} из ${s.total} (${completionPercent(s)}%)`));
  }
}

async function refreshStats() {
  renderStats(await api.getStats());
}

async function refreshAll() {
  const [members, chores, schedule] = await Promise.all([
    api.getMembers(), api.getChores(), api.getSchedule(),
  ]);
  renderMembers(members);
  renderChores(chores);
  renderSchedule(schedule);
  await refreshStats();
}

function showApp(serverUrl) {
  api = createApi(serverUrl);
  $('server-section').hidden = true;
  $('app').hidden = false;
  $('current-server').textContent = serverUrl;
  guarded(async () => {
    await api.health();
    await refreshAll();
  });
}

function showSettings() {
  api = null;
  $('app').hidden = true;
  $('server-section').hidden = false;
  $('server-input').value = loadServerUrl(localStorage) ?? '';
}

function init() {
  $('start-date').value = todayIso();

  $('server-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const url = saveServerUrl(localStorage, $('server-input').value);
    if (url === null) {
      showMessage('Введите корректный адрес, например localhost:8080', true);
      return;
    }
    showMessage('');
    showApp(url);
  });

  $('change-server').addEventListener('click', () => {
    clearServerUrl(localStorage);
    showMessage('');
    showSettings();
  });

  $('member-form').addEventListener('submit', (event) => {
    event.preventDefault();
    guarded(async () => {
      await api.addMember($('member-name').value);
      $('member-name').value = '';
      await refreshAll();
    });
  });

  $('chore-form').addEventListener('submit', (event) => {
    event.preventDefault();
    guarded(async () => {
      await api.addChore($('chore-name').value, Number($('chore-period').value));
      $('chore-name').value = '';
      await refreshAll();
    });
  });

  $('generate-form').addEventListener('submit', (event) => {
    event.preventDefault();
    guarded(async () => {
      await api.generate($('start-date').value, Number($('days').value));
      await refreshAll();
      showMessage('График составлен');
    });
  });

  const saved = loadServerUrl(localStorage);
  if (saved) showApp(saved);
  else showSettings();
}

init();
