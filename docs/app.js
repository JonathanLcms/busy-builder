const $ = id => document.getElementById(id);

const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function dayIndex(day) {
  const i = DAY_ORDER.indexOf(String(day || '').slice(0, 3).toLowerCase());
  if (i !== -1) return i;
  const m = String(day || '').match(/day\s*(\d+)/i);
  return m ? +m[1] : 99;
}

function dayName(day) {
  const d = String(day || '').trim();
  return d ? d[0].toUpperCase() + d.slice(1) : 'Any day';
}

const TABS = {
  today: {
    scope: 'day',
    ids: {
      items: 't-items', prefs: 't-prefs', organize: 't-organize', status: 't-status',
      result: 't-result', message: 't-message', schedule: 't-schedule',
      question: 't-question', reply: 't-reply', send: 't-send',
      clear: 't-clear', copy: 't-copy', lighten: 't-lighten',
    },
    fields: { items: 'today_items', prefs: 'today_prefs', messages: 'today_messages', result: 'today_lastResult' },
    messages: [],
    lastResult: null,
  },
  week: {
    scope: 'week',
    ids: {
      prefs: 'prefs', organize: 'organize', status: 'status',
      result: 'result', message: 'ai-message', schedule: 'schedule',
      question: 'ai-question', reply: 'reply', send: 'send-reply',
      clear: 'w-clear', copy: 'w-copy', lighten: 'w-lighten',
    },
    dayBoxes: { mon: 'w-mon', tue: 'w-tue', wed: 'w-wed', thu: 'w-thu', fri: 'w-fri', sat: 'w-sat', sun: 'w-sun', any: 'w-any' },
    seed: () => Store.sampleWeekDays,
    fields: { items: 'items', prefs: 'prefs', messages: 'messages', result: 'lastResult' },
    messages: [],
    lastResult: null,
  },
  cycle: {
    scope: 'cycle',
    ids: {
      prefs: 'c-prefs', organize: 'c-organize', status: 'c-status',
      result: 'c-result', message: 'c-message', schedule: 'c-schedule',
      question: 'c-question', reply: 'c-reply', send: 'c-send',
      clear: 'c-clear', copy: 'c-copy', lighten: 'c-lighten',
    },
    dayBoxes: null, // built by buildCycleBoxes once the user picks a length
    dayLabel: k => `Day ${k.slice(1)}`,
    fields: { items: 'cycle_items', prefs: 'cycle_prefs', messages: 'cycle_messages', result: 'cycle_lastResult' },
    messages: [],
    lastResult: null,
    cycleDays: 14,
  },
};

const DAY_PREFIX = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };

function collectItems(t) {
  if (!t.dayBoxes) return $(t.ids.items).value.trim();
  const map = {};
  const lines = [];
  Object.keys(t.dayBoxes).forEach(k => {
    const text = $(t.dayBoxes[k]).value.trim();
    map[k] = text;
    text.split('\n').filter(l => l.trim()).forEach(l => {
      const label = t.dayLabel ? t.dayLabel(k) : DAY_PREFIX[k];
      lines.push(k === 'any' ? l.trim() : `${label}: ${l.trim()}`);
    });
  });
  t.pendingDayMap = map;
  return lines.join('\n');
}

function migrateWeekItems(text) {
  const map = {};
  text.split('\n').forEach(line => {
    const m = line.match(/^\s*(mon|tue|wed|thu|fri|sat|sun)[a-z]*\s*:\s*(.+)$/i);
    if (m) {
      const k = m[1].toLowerCase();
      map[k] = (map[k] ? map[k] + '\n' : '') + m[2].trim();
    } else if (line.trim()) {
      map.any = (map.any ? map.any + '\n' : '') + line.trim();
    }
  });
  return map;
}

function fillDayBoxes(t) {
  let data = Store.get(t.fields.items, null);
  if (!data) {
    data = t.seed ? t.seed() : {};
    Store.set(t.fields.items, data);
  } else if (typeof data === 'string') {
    data = t.scope === 'cycle' ? { any: data } : migrateWeekItems(data);
    Store.set(t.fields.items, data);
  }
  Object.keys(t.dayBoxes).forEach(k => {
    $(t.dayBoxes[k]).value = data[k] || '';
  });
}

// Builds "Day 1..N" input boxes plus an "Any day" box, then points the
// cycle tab's dayBoxes at them so the rest of the code works the same.
function buildCycleBoxes(n) {
  const t = TABS.cycle;
  const host = $('c-days');
  host.innerHTML = '';
  const boxes = {};
  const makeBox = (label, key, id, extra) => {
    const div = document.createElement('div');
    div.className = 'day-box' + (extra ? ' ' + extra : '');
    const h = document.createElement('h4');
    h.textContent = label;
    const ta = document.createElement('textarea');
    ta.id = id;
    ta.rows = 4;
    div.appendChild(h);
    div.appendChild(ta);
    host.appendChild(div);
    boxes[key] = id;
  };
  for (let i = 1; i <= n; i++) makeBox(`Day ${i}`, `d${i}`, `c-d${i}`);
  makeBox('Any day', 'any', 'c-any', 'any');
  t.dayBoxes = boxes;
  t.cycleDays = n;
}

function sayHi(name) {
  $('hello').textContent = name ? `Hi ${name}!` : '';
}

let shortcuts = Store.get('shortcuts', null);
if (!shortcuts) {
  shortcuts = [
    { abbr: 'HW', meaning: 'Homework' },
    { abbr: 'SP', meaning: 'Soccer practice' },
  ];
  Store.set('shortcuts', shortcuts);
}

function renderShortcuts() {
  const host = $('sc-list');
  host.innerHTML = '';
  shortcuts.forEach((s, i) => {
    const chip = document.createElement('span');
    chip.className = 'sc-chip';
    chip.textContent = `${s.abbr} = ${s.meaning}`;
    const x = document.createElement('button');
    x.className = 'sc-x';
    x.textContent = '×';
    x.addEventListener('click', () => {
      shortcuts.splice(i, 1);
      Store.set('shortcuts', shortcuts);
      renderShortcuts();
    });
    chip.appendChild(x);
    host.appendChild(chip);
  });
}

function addShortcut() {
  const abbr = $('sc-abbr').value.trim().toUpperCase();
  const meaning = $('sc-mean').value.trim();
  if (!abbr || !meaning || shortcuts.some(s => s.abbr === abbr)) return;
  shortcuts.push({ abbr, meaning });
  Store.set('shortcuts', shortcuts);
  $('sc-abbr').value = '';
  $('sc-mean').value = '';
  renderShortcuts();
}

const FX_DAYS = {
  every: 'Every day', weekdays: 'Weekdays', weekends: 'Weekends',
  mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun',
};

let fixed = Store.get('fixed_times', null);
if (!fixed) {
  fixed = Store.sampleFixed;
  Store.set('fixed_times', fixed);
}

function fmtTime(v) {
  const [h, m] = v.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function toMinutes(t) {
  const m = String(t || '').match(/(\d{1,2}):(\d{2})\s*(am|pm)/i);
  if (!m) return 9999;
  return ((+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + +m[2];
}

function todayKey() {
  return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()];
}

function fixedAppliesTo(b, dayKey) {
  if (b.days === 'every') return true;
  if (b.days === 'weekdays') return ['mon', 'tue', 'wed', 'thu', 'fri'].includes(dayKey);
  if (b.days === 'weekends') return ['sat', 'sun'].includes(dayKey);
  return b.days === dayKey;
}

function fixedSlotsFor(dayKey, dayLabel) {
  return fixed.filter(b => fixedAppliesTo(b, dayKey)).map(b => ({
    start: b.start, end: b.end, activity: b.name,
    note: 'Fixed — never moves', fixed: true, day: dayLabel,
  }));
}

function refreshResults() {
  Object.values(TABS).forEach(t => {
    if (t.lastResult) showResult(t, t.lastResult);
  });
}

function renderFixed() {
  const host = $('fx-list');
  host.innerHTML = '';
  fixed.forEach(b => {
    const row = document.createElement('div');
    row.className = 'alarm-row';
    const span = document.createElement('span');
    span.textContent = `${b.name} — ${b.start} to ${b.end} · ${FX_DAYS[b.days] || b.days}`;
    row.appendChild(span);
    const x = document.createElement('button');
    x.className = 'sc-x';
    x.textContent = '×';
    x.addEventListener('click', () => {
      fixed = fixed.filter(f => f.id !== b.id);
      Store.set('fixed_times', fixed);
      renderFixed();
      refreshResults();
    });
    row.appendChild(x);
    host.appendChild(row);
  });
}

function addFixed() {
  const name = $('fx-name').value.trim();
  const start = $('fx-start').value;
  const end = $('fx-end').value;
  if (!name || !start || !end) {
    $('fx-status').textContent = 'Add a name and both times first!';
    return;
  }
  fixed.push({ id: Date.now(), name, start: fmtTime(start), end: fmtTime(end), days: $('fx-days').value });
  Store.set('fixed_times', fixed);
  $('fx-name').value = '';
  $('fx-start').value = '';
  $('fx-end').value = '';
  $('fx-status').textContent = 'Added — the AI will plan around it.';
  renderFixed();
  refreshResults();
}

function fixedLines(t) {
  return fixed
    .filter(b => t.scope !== 'day' || fixedAppliesTo(b, todayKey()))
    .map(b => `${b.name} ${b.start}–${b.end} (${FX_DAYS[b.days] || b.days})`);
}

// "45 min", "1 hour", "4:00 PM", "4pm" — a line mentioning any of these
// already has its own time, so the default length isn't added to it.
const HAS_TIME = /\d+\s*(min|mins|minutes|hr|hrs|hour|hours)|\d{1,2}:\d{2}|\d{1,2}\s*(am|pm)\b/i;

function applyTaskMinutes(items, mins) {
  if (!mins) return items;
  return items.split('\n').map(l =>
    l.trim() && !HAS_TIME.test(l) ? `${l.trim()} - ${mins} min` : l
  ).join('\n');
}

const LIGHTEN = {
  day: "This day feels like too much for me — can you make it lighter? Move or shorten things, or spread some out, and keep it gentle.",
  week: "This week feels overloaded — can you spread things out more gently, or suggest what to move or drop?",
  cycle: "This cycle feels overloaded — can you spread things out more gently across the days, or suggest what to move or drop?",
};

function setBusy(t, busy) {
  $(t.ids.organize).disabled = busy;
  $(t.ids.send).disabled = busy;
  $(t.ids.lighten).disabled = busy;
  $(t.ids.status).textContent = busy ? 'Thinking' : '';
  $(t.ids.status).classList.toggle('thinking', busy);
}

function friendlyError(code) {
  if (code === 'NO_KEY' || code === 'API_ERROR') {
    return "Hmm, the AI couldn't answer. Check that the key in .env is still good, then try again.";
  }
  return "Hmm, the AI couldn't answer. Check your internet connection and that the key in .env is still good.";
}

let serverMode = null;

async function detectServer() {
  try {
    const res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    await res.json();
    return true;
  } catch {
    return false;
  }
}

function maybeShowKeyRow() {
  $('key-row').hidden = !(serverMode === false && !Store.get('openai_key'));
}

async function askAIRequest(payload) {
  if (serverMode === null) serverMode = await detectServer();
  maybeShowKeyRow();
  if (!serverMode) {
    const key = Store.get('openai_key', '');
    if (!key) return { ok: false, code: 'NEED_KEY' };
    return AIClient.ask(key, payload);
  }
  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  return { ...data, ok: res.ok && data.ok };
}

async function ask(t, followUp) {
  const items = collectItems(t);
  const prefs = $(t.ids.prefs).value.trim();
  if (!items) {
    $(t.ids.status).textContent = 'Add at least one thing to do first!';
    return;
  }
  Store.set(t.fields.items, t.dayBoxes ? t.pendingDayMap : items);
  Store.set(t.fields.prefs, prefs);

  if (followUp) {
    t.messages.push({ role: 'user', content: followUp });
  } else {
    t.messages = [];
  }

  setBusy(t, true);
  try {
    const data = await askAIRequest({
      scope: t.scope, preferences: prefs, messages: t.messages, shortcuts,
      items: applyTaskMinutes(items, Number(Store.get('task_minutes', 0)) || 0),
      fixed: fixedLines(t), days: t.cycleDays,
    });
    if (!data.ok) {
      if (data.code === 'NEED_KEY') {
        $(t.ids.status).textContent = 'Live site mode: paste your AI key in the "AI key needed" box first.';
      } else {
        $(t.ids.status).textContent = friendlyError(data.code);
      }
      if (followUp) t.messages.pop();
      return;
    }
    t.messages.push({ role: 'assistant', content: data.raw });
    Store.set(t.fields.messages, t.messages);
    Store.set(t.fields.result, data.result);
    t.lastResult = data.result;
    showResult(t, data.result);
  } catch {
    $(t.ids.status).textContent = friendlyError('NETWORK');
    if (followUp) t.messages.pop();
  } finally {
    setBusy(t, false);
  }
}

function toggleDone(t, slot) {
  slot.done = !slot.done;
  Store.set(t.fields.result, t.lastResult);
  showResult(t, t.lastResult);
}

function buildTable(slots, t) {
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  thead.innerHTML = '<tr><th>Start</th><th>End</th><th>Activity</th><th>Note</th><th>Done</th></tr>';
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  slots.forEach(slot => {
    const tr = document.createElement('tr');
    tr.classList.toggle('done', !!slot.done);
    tr.classList.toggle('fixed', !!slot.fixed);
    const note = slot.done ? 'Done — this time is free now' + (slot.note ? ' · ' + slot.note : '') : slot.note;
    [slot.start, slot.end, slot.activity, note].forEach(cell => {
      const td = document.createElement('td');
      td.textContent = cell || '';
      tr.appendChild(td);
    });
    const td = document.createElement('td');
    if (slot.fixed) {
      const tag = document.createElement('span');
      tag.className = 'fixed-tag';
      tag.textContent = 'fixed';
      td.appendChild(tag);
    } else {
      const btn = document.createElement('button');
      btn.className = 'done-btn';
      btn.textContent = slot.done ? 'Undo' : 'Done';
      btn.addEventListener('click', () => toggleDone(t, slot));
      td.appendChild(btn);
    }
    tr.appendChild(td);
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  return table;
}

function showResult(t, result) {
  $(t.ids.result).hidden = false;
  $(t.ids.message).textContent = result.message || '';
  const host = $(t.ids.schedule);
  host.innerHTML = '';
  const slots = (result.schedule || [])
    .slice()
    .sort((a, b) => dayIndex(a.day) - dayIndex(b.day) || toMinutes(a.start) - toMinutes(b.start));

  if (t.scope !== 'day') {
    const groups = {};
    slots.forEach(slot => {
      const name = dayName(slot.day);
      (groups[name] = groups[name] || []).push(slot);
    });
    host.hidden = Object.keys(groups).length === 0;
    Object.keys(groups).forEach(name => {
      const merged = groups[name]
        .concat(fixedSlotsFor(name.slice(0, 3).toLowerCase(), name))
        .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
      const section = document.createElement('div');
      section.className = 'day-section';
      const h = document.createElement('h3');
      h.textContent = name;
      section.appendChild(h);
      section.appendChild(buildTable(merged, t));
      host.appendChild(section);
    });
  } else {
    const merged = slots
      .concat(fixedSlotsFor(todayKey(), 'Today'))
      .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    host.hidden = merged.length === 0;
    if (merged.length) host.appendChild(buildTable(merged, t));
  }

  $(t.ids.question).textContent = result.question || '';
  $(t.ids.reply).value = '';
}

function slotText(s, indent) {
  const name = s.done ? `FREE TIME (${s.activity} — done)` : s.fixed ? `${s.activity} (fixed)` : s.activity;
  return `${indent}${s.start} - ${s.end}  ${name}${s.note ? ' (' + s.note + ')' : ''}`;
}

function scheduleText(t, result) {
  const lines = [];
  if (t.scope !== 'day') {
    const groups = {};
    (result.schedule || []).forEach(slot => {
      const name = dayName(slot.day);
      (groups[name] = groups[name] || []).push(slot);
    });
    Object.keys(groups).forEach(name => {
      lines.push(name.toUpperCase());
      groups[name]
        .concat(fixedSlotsFor(name.slice(0, 3).toLowerCase(), name))
        .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
        .forEach(s => lines.push(slotText(s, '  ')));
    });
  } else {
    (result.schedule || [])
      .concat(fixedSlotsFor(todayKey(), 'Today'))
      .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
      .forEach(s => lines.push(slotText(s, '')));
  }
  if (result.message) lines.push('', result.message);
  if (result.question) lines.push('', result.question);
  return lines.join('\n');
}

function copySchedule(t) {
  if (!t.lastResult) return;
  const text = scheduleText(t, t.lastResult);
  navigator.clipboard.writeText(text).then(() => {
    $(t.ids.copy).textContent = 'Copied!';
    setTimeout(() => { $(t.ids.copy).textContent = 'Copy schedule'; }, 1500);
  });
}

function clearTab(t) {
  if (t.dayBoxes) {
    Object.keys(t.dayBoxes).forEach(k => { $(t.dayBoxes[k]).value = ''; });
  } else {
    $(t.ids.items).value = '';
  }
  $(t.ids.prefs).value = '';
  $(t.ids.result).hidden = true;
  $(t.ids.status).textContent = '';
  t.messages = [];
  t.lastResult = null;
  Object.values(t.fields).forEach(field => Store.remove(field));
}

const TAB_NAMES = ['today', 'week', 'cycle', 'alarms', 'email'];

function selectTab(name) {
  TAB_NAMES.forEach(n => {
    $('panel-' + n).hidden = n !== name;
    $('tabbtn-' + n).classList.toggle('active', n === name);
  });
  Store.set('tab', name);
}

function emailError(code) {
  if (code === 'API_ERROR') return 'The email service said no — check that the email address is real.';
  return "Couldn't send — check your internet and try again.";
}

async function sendEmailRequest(payload) {
  if (serverMode === null) serverMode = await detectServer();
  if (serverMode) {
    const res = await fetch('/api/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  }
  const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(payload.to)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      name: 'Busy Builder',
      _subject: payload.subject,
      _template: 'box',
      _captcha: 'false',
      message: payload.message,
    }),
    signal: AbortSignal.timeout(20000),
  });
  const data = await r.json().catch(() => ({}));
  const msg = data.message || '';
  if (/activ/i.test(msg)) return { ok: true, needsActivation: true };
  if (r.ok && (data.success === 'true' || data.success === true)) return { ok: true };
  return { ok: false, code: 'API_ERROR', error: msg || `HTTP ${r.status}` };
}

async function emailSchedule() {
  const email = $('em-addr').value.trim();
  if (!email.includes('@')) {
    $('em-status').textContent = 'Enter a real email first.';
    return;
  }
  Store.set('schedule_email', email);
  if (!$('em-today').checked && !$('em-week').checked && !$('em-cycle').checked) {
    $('em-status').textContent = 'Pick at least one schedule to send.';
    return;
  }
  const parts = [];
  if ($('em-today').checked && TABS.today.lastResult) parts.push('TODAY\n' + scheduleText(TABS.today, TABS.today.lastResult));
  if ($('em-week').checked && TABS.week.lastResult) parts.push('THE WEEK\n' + scheduleText(TABS.week, TABS.week.lastResult));
  if ($('em-cycle').checked && TABS.cycle.lastResult) parts.push('MY CYCLE\n' + scheduleText(TABS.cycle, TABS.cycle.lastResult));
  if (!parts.length) {
    $('em-status').textContent = "The checked schedule(s) don't exist yet — organize one first, then come back.";
    return;
  }
  $('em-go').disabled = true;
  $('em-status').textContent = 'Sending...';
  try {
    const data = await sendEmailRequest({
      to: email,
      subject: 'My Busy Builder schedule',
      message: parts.join('\n\n') + '\n\n— sent from Busy Builder',
    });
    if (data.ok) {
      $('em-status').textContent = data.needsActivation
        ? 'Check that inbox! Click the "Activate Form" link in the email we just sent, then press Send again.'
        : 'Sent! Check the inbox.';
    } else {
      $('em-status').textContent = emailError(data.code);
    }
  } catch {
    $('em-status').textContent = emailError('NETWORK');
  } finally {
    $('em-go').disabled = false;
  }
}

function exportSave() {
  const data = Store.load();
  delete data.openai_key;
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'busy-builder-save.json';
  a.click();
  URL.revokeObjectURL(a.href);
  $('sv-status').textContent = 'Save file downloaded!';
}

function importSave(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('bad');
      Store.saveAll(data);
      $('sv-status').textContent = 'Save file loaded — refreshing...';
      setTimeout(() => location.reload(), 800);
    } catch {
      $('sv-status').textContent = "That file isn't a Busy Builder save.";
    }
  };
  reader.readAsText(file);
}

let alarms = Store.get('alarms', []);
let audioCtx = null;

function beep() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.connect(g);
    g.connect(audioCtx.destination);
    o.frequency.value = 880;
    g.gain.value = 0.2;
    o.start();
    o.stop(audioCtx.currentTime + 0.6);
  } catch {}
}

function showAlarmAlert(a) {
  $('al-alert-text').textContent = `Time's up: ${a.note}`;
  $('al-alert').hidden = false;
  beep();
}

function renderAlarms() {
  const host = $('al-list');
  host.innerHTML = '';
  const sorted = alarms.slice().sort((a, b) => new Date(a.time) - new Date(b.time));
  $('al-empty').hidden = sorted.length > 0;
  sorted.forEach(a => {
    const row = document.createElement('div');
    row.className = 'alarm-row' + (a.fired ? ' done' : '');
    const span = document.createElement('span');
    const when = new Date(a.time);
    span.textContent = `${when.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ${when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} — ${a.note}`;
    row.appendChild(span);
    const x = document.createElement('button');
    x.className = 'sc-x';
    x.textContent = '×';
    x.addEventListener('click', () => {
      alarms = alarms.filter(al => al.id !== a.id);
      Store.set('alarms', alarms);
      renderAlarms();
    });
    row.appendChild(x);
    host.appendChild(row);
  });
}

function addAlarm() {
  const time = $('al-time').value;
  const note = $('al-note').value.trim();
  if (!time || !note) {
    $('al-status').textContent = 'Pick a time and write a note first!';
    return;
  }
  alarms.push({ id: Date.now(), time, note, fired: false });
  Store.set('alarms', alarms);
  $('al-time').value = '';
  $('al-note').value = '';
  $('al-status').textContent = 'Alarm set!';
  renderAlarms();
}

function checkAlarms() {
  const now = new Date();
  let changed = false;
  alarms.forEach(a => {
    if (!a.fired && new Date(a.time) <= now) {
      a.fired = true;
      changed = true;
      showAlarmAlert(a);
    }
  });
  if (changed) {
    Store.set('alarms', alarms);
    renderAlarms();
  }
}

function wireTab(t) {
  $(t.ids.organize).addEventListener('click', () => ask(t, null));
  $(t.ids.send).addEventListener('click', () => {
    const text = $(t.ids.reply).value.trim();
    if (text) ask(t, text);
  });
  $(t.ids.reply).addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const text = $(t.ids.reply).value.trim();
      if (text) ask(t, text);
    }
  });
  $(t.ids.clear).addEventListener('click', () => clearTab(t));
  $(t.ids.copy).addEventListener('click', () => copySchedule(t));
  $(t.ids.lighten).addEventListener('click', () => ask(t, LIGHTEN[t.scope]));
}

function init() {
  if (!Store.get('today_items')) {
    Store.set('today_items', Store.sampleTodayItems.join('\n'));
  }
  const savedCycleDays = Math.max(2, Math.min(21, Number(Store.get('cycle_days', 14)) || 14));
  $('c-count').value = savedCycleDays;
  buildCycleBoxes(savedCycleDays);
  $('c-set').addEventListener('click', () => {
    const n = Math.max(2, Math.min(21, Number($('c-count').value) || 14));
    $('c-count').value = n;
    Store.set('cycle_days', n);
    // keep anything already typed before rebuilding the boxes
    const cur = {};
    Object.keys(TABS.cycle.dayBoxes).forEach(k => { cur[k] = $(TABS.cycle.dayBoxes[k]).value; });
    Store.set('cycle_items', cur);
    buildCycleBoxes(n);
    fillDayBoxes(TABS.cycle);
    $('c-setstatus').textContent = `${n}-day cycle set — fill in your days!`;
  });
  Object.values(TABS).forEach(t => {
    t.messages = Store.get(t.fields.messages, []);
    t.lastResult = Store.get(t.fields.result, null);
    if (t.dayBoxes) {
      fillDayBoxes(t);
    } else {
      $(t.ids.items).value = Store.get(t.fields.items, '');
    }
    $(t.ids.prefs).value = Store.get(t.fields.prefs, '');
    if (t.lastResult) showResult(t, t.lastResult);
    wireTab(t);
  });
  const name = Store.get('name', '');
  $('name').value = name;
  sayHi(name);
  $('save-name').addEventListener('click', () => {
    const n = $('name').value.trim();
    Store.set('name', n);
    sayHi(n);
  });
  TAB_NAMES.forEach(n => {
    $('tabbtn-' + n).addEventListener('click', () => selectTab(n));
  });
  selectTab(Store.get('tab', 'today'));
  $('al-add').addEventListener('click', addAlarm);
  $('al-note').addEventListener('keydown', e => {
    if (e.key === 'Enter') addAlarm();
  });
  $('al-dismiss').addEventListener('click', () => { $('al-alert').hidden = true; });
  document.addEventListener('click', () => {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  });
  renderAlarms();
  checkAlarms();
  setInterval(checkAlarms, 15000);
  $('em-addr').value = Store.get('schedule_email', '');
  $('em-go').addEventListener('click', emailSchedule);
  $('key-save').addEventListener('click', () => {
    const k = $('key-input').value.trim();
    if (!k) return;
    Store.set('openai_key', k);
    $('key-input').value = '';
    $('key-row').hidden = true;
  });
  $('key-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') $('key-save').click();
  });
  detectServer().then(v => {
    serverMode = v;
    maybeShowKeyRow();
  });
  $('exp-btn').addEventListener('click', exportSave);
  $('imp-btn').addEventListener('click', () => $('imp-file').click());
  $('imp-file').addEventListener('change', e => {
    if (e.target.files[0]) importSave(e.target.files[0]);
    e.target.value = '';
  });
  $('sc-add').addEventListener('click', addShortcut);
  $('sc-mean').addEventListener('keydown', e => {
    if (e.key === 'Enter') addShortcut();
  });
  $('sc-abbr').addEventListener('keydown', e => {
    if (e.key === 'Enter') $('sc-mean').focus();
  });
  renderShortcuts();
  $('fx-add').addEventListener('click', addFixed);
  renderFixed();
  $('task-mins').value = Store.get('task_minutes', 30);
  $('task-mins').addEventListener('change', () => {
    const v = Math.max(5, Math.min(480, Number($('task-mins').value) || 30));
    $('task-mins').value = v;
    Store.set('task_minutes', v);
  });
}

init();
