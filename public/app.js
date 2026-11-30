import { intent } from './commands.js';
import { copy, hindi } from './language.js';
import { speechProvider } from './voice.js';
import { copyPage, renderStage, renderDraft, stageCopy, sayBalance, sayDraft, sayReceipt, sayStatement, sayStage } from './view.js';

const $ = id => document.getElementById(id);
const voice = speechProvider();
const storageKey = 'bolraseed.demo.v2';
const dataTasks = ['statement', 'delivery', 'payment'];
const languages = ['en-IN', 'hi-IN'];
const roleButtons = [...$('roleSwitch').querySelectorAll('[data-role]')];
let saved = {};
try { saved = JSON.parse(sessionStorage.getItem(storageKey)) || {}; } catch { /* Allow a session without storage. */ }
const validLocale = value => languages.includes(value) ? value : 'en-IN';
let tokens = saved.tokens;
let role = saved.role === 'worker' ? 'worker' : 'contractor';
let preferred = { contractor: validLocale(saved.preferred?.contractor), worker: validLocale(saved.preferred?.worker) };
let locale = preferred[role];
let state;
let draft;
let correction;
let selectedTask;
let transcriptMode = false;
const microphoneConsent = new Set();
let busy = false;
let voiceMode = 'ready';
let recovery;
let readback;
let uncertainCount = 0;

const tr = key => copy(key, locale);

function saveSession() {
  try { sessionStorage.setItem(storageKey, JSON.stringify({ tokens, role, preferred })); }
  catch { /* Operate in memory when browser storage is blocked. */ }
}

function clearNotice() { $('notice').hidden = true; }
function notice(message) {
  $('notice').textContent = message;
  $('notice').hidden = false;
}

async function request(path, { token, data } = {}) {
  const response = await fetch('/api/' + path, {
    method: data === undefined ? 'GET' : 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(data !== undefined ? { 'Content-Type': 'application/json' } : {})
    },
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(9000)
  });
  const json = await response.json();
  if (response.ok || json.issue) return json;
  throw Object.assign(new Error(json.error?.message), { status: response.status, code: json.error?.code });
}

function errorMessage(error) {
  if (error.status === 401) return tr('sessionLost');
  if (error.code === 'stale_preview') return tr('stale');
  if (error.code === 'describe_terms') return tr('noDraft');
  return !hindi(locale) && error.status && error.message
    ? error.message : error.status && error.status < 500 ? tr('unavailable') : tr('requestFailed');
}

function updateVoice() {
  const takingSpeech = voiceMode === 'listening' || voiceMode === 'starting';
  const showVoice = Boolean(state && state.stage !== 'declined' && (
    state.actions.some(action => action !== 'decline') || state.role === 'contractor' || state.stage === 'restatement'
  ));
  $('voicePanel').hidden = !showVoice;
  $('voicePanel').parentElement.dataset.voice = String(showVoice);
  $('mic').dataset.mode = voiceMode;
  $('mic').disabled = !voice.available() || busy || transcriptMode || voiceMode === 'playing';
  $('voiceLabel').textContent = takingSpeech ? tr(voiceMode) : tr('tap');
  $('voiceStatus').textContent = recovery ? tr(recovery) : !voice.available() ? tr('unsupported') :
    transcriptMode && voiceMode === 'ready' ? tr('transcriptLabel') : tr(voiceMode);
  $('voiceStatus').dataset.recovery = String(Boolean(recovery));
  $('replay').disabled = busy || takingSpeech;
  $('replay').textContent = tr(voiceMode === 'playing' ? 'pause' : 'replay');
  $('transcriptToggle').disabled = busy;
  $('transcriptToggle').textContent = tr(transcriptMode ? 'closeTranscript' : 'openTranscript');
  $('transcriptToggle').setAttribute('aria-expanded', String(transcriptMode));
  $('transcriptForm').hidden = !transcriptMode;
  $('submitTranscript').disabled = busy || voiceMode === 'playing';
  $('start').disabled = busy;
  $('reset').disabled = busy;
  $('leave').disabled = busy;
  $('locale').disabled = busy;
  for (const button of roleButtons) {
    button.disabled = busy;
    button.setAttribute('aria-pressed', String(button.dataset.role === role));
  }
  for (const button of document.querySelectorAll('[data-action]')) button.disabled = busy;
}

function mode(next, issue) {
  voiceMode = next;
  recovery = issue;
  updateVoice();
}

function redraw() {
  $('welcome').hidden = Boolean(state);
  $('workspace').hidden = !state;
  $('locale').value = locale;
  $('welcomeCapability').textContent = tr(voice.available() ? 'capability' : 'unsupported');
  if (state) {
    renderStage(state, locale);
    renderDraft(draft, correction, locale);
  } else {
    for (const id of ['stageTitle', 'prompt', 'stageContent', 'draftContent', 'recordContent']) {
      $(id).replaceChildren();
    }
  }
  updateVoice();
}

function clearTurn() {
  voice.clear();
  readback = undefined;
  draft = undefined;
  correction = undefined;
  selectedTask = undefined;
  uncertainCount = 0;
  $('liveTranscript').textContent = '';
  $('liveTranscript').hidden = true;
  $('transcript').value = '';
  voiceMode = 'ready';
  recovery = undefined;
}

function showReadback(message, speak = false) {
  readback = message;
  if (!message || !speak) return;
  mode('playing');
  voice.speak(message, locale, {
    end: () => mode('ready'),
    error: reason => mode('ready', reason === 'unavailable' ? 'ttsUnavailable' : 'ttsFailed')
  });
}

async function run(label, action) {
  if (busy) return;
  busy = true;
  clearNotice();
  voice.abort();
  voice.cancel();
  mode(label);
  try { await action(); }
  catch (error) {
    notice(errorMessage(error));
    if (error.status === 401) {
      tokens = undefined;
      state = undefined;
      clearTurn();
      saveSession();
      redraw();
    } else if (error.status === 409) {
      const fresh = await request('state', { token: tokens[role] }).catch(() => null);
      if (fresh) {
        clearTurn();
        state = fresh;
        redraw();
      }
    }
  } finally {
    busy = false;
    if (voiceMode !== 'playing') mode('ready', recovery);
    else updateVoice();
  }
}

async function openWorkspace() {
  await run('loading', async () => {
    const result = await request('workspace', { data: {} });
    const initialLanguage = locale;
    clearTurn();
    transcriptMode = false;
    microphoneConsent.clear();
    tokens = result.tokens;
    state = result.state;
    role = state.role;
    preferred = { contractor: initialLanguage, worker: initialLanguage };
    saveSession();
    redraw();
    $('stageTitle').focus();
  });
}

async function switchRole(next) {
  if (next === role || busy) return;
  clearTurn();
  $('stage').hidden = true;
  await run('loading', async () => {
    const fresh = await request('state', { token: tokens[next] });
    role = next;
    locale = preferred[role];
    state = fresh;
    saveSession();
    copyPage(locale);
  });
  $('stage').hidden = false;
  redraw();
  $('stageTitle').focus();
}

function taskAllowed(task) { return state?.actions.includes(task); }

async function preview(task, text, spoken = false, metadata = {}) {
  if (!taskAllowed(task)) return notice(tr('unavailable'));
  await run('processing', async () => {
    const slot = correction?.slot ?? draft?.issue?.field;
    const replaces = draft?.task === task && text;
    const result = await request('preview', { token: tokens[role], data: {
      task, text, expectedRevision: state.revision,
      ...(replaces ? { previousId: draft.previewId, ...(slot ? { slot } : {}) } : {}),
      ...(metadata.alternatives?.length ? { alternatives: metadata.alternatives.filter(value => value.length <= 500).slice(0, 2) } : {})
    } });
    if (task === 'balance') {
      showReadback(sayBalance(result.value, locale), true);
      return;
    }
    correction = undefined;
    draft = result;
    renderDraft(draft, correction, locale);
    showReadback(sayDraft(draft, correction, locale), spoken || microphoneConsent.has(role));
  });
}

async function confirm(value = 'yes', spoken = false) {
  if (!draft || draft.issue || correction) return notice(tr('noDraft'));
  await run('saving', async () => {
    const result = await request('commit', {
      token: tokens[role], data: { previewId: draft.previewId, confirmation: value }
    });
    clearTurn();
    state = result.state;
    redraw();
    $('stageTitle').focus();
    showReadback(sayStage(state, locale), spoken || microphoneConsent.has(role));
  });
}

function cancelDraft() {
  const oldTask = draft?.task;
  clearTurn();
  if (oldTask && dataTasks.includes(oldTask) && taskAllowed(oldTask)) selectedTask = oldTask;
  $('prompt').textContent = selectedTask && selectedTask !== 'statement' ? tr(selectedTask + 'Ask') : stageCopy(state, locale).prompt;
  renderDraft(draft, correction, locale);
  updateVoice();
}

function selectRecord(task, spoken) {
  cancelDraft();
  selectedTask = task;
  const prompt = tr(task + 'Ask');
  $('prompt').textContent = prompt;
  showReadback(prompt, spoken || microphoneConsent.has(role));
}

function chooseCorrection(spoken) {
  if (!draft || !dataTasks.includes(draft.task)) return notice(tr('unavailable'));
  correction = { choose: true };
  renderDraft(draft, correction, locale);
  showReadback(tr('chooseField'), spoken || microphoneConsent.has(role));
}

function readOwnStatement() {
  const statement = state.statements[role];
  if (!state.comparison || !statement) return notice(tr('unavailable'));
  showReadback(sayStatement(statement, locale), true);
}

function askToLeave() {
  voice.abort();
  voice.cancel();
  mode('ready');
  $('leaveDialog').returnValue = '';
  $('leaveDialog').showModal();
}

async function consume(text, spoken = false, metadata = {}) {
  clearNotice();
  if (!state || busy || !text.trim()) return;
  voice.cancel();
  mode('ready');
  const command = intent(text);
  if (metadata.lowConfidence && (!metadata.alternatives?.length || command !== 'statement')) {
    return retrySpeech('lowConfidence');
  }
  if (spoken && command !== 'statement' && metadata.alternatives?.some(item => intent(item) !== command)) {
    return retrySpeech('lowConfidence');
  }
  uncertainCount = 0;
  if (command === 'repeat' || command === 'help') return showReadback(readback || sayStage(state, locale), true);
  if (command === 'ownStatement') return readOwnStatement();
  if (command === 'leave') return askToLeave();
  if (command === 'cancel' || command === 'decline' && draft) {
    return cancelDraft();
  }
  if (command === 'correct') return chooseCorrection(spoken);
  if (command === 'yes') {
    if (draft) return confirm(text, spoken);
    if (taskAllowed('approve')) return preview('approve', undefined, spoken);
    if (taskAllowed('acknowledge')) return preview('acknowledge', undefined, spoken);
    return notice(tr('noDraft'));
  }
  if (command === 'delivery' || command === 'payment') {
    if (!taskAllowed(command)) return notice(tr('unavailable'));
    return selectRecord(command, spoken);
  }
  if (command !== 'statement') return preview(command, undefined, spoken);
  let task = taskAllowed('statement') ? 'statement' : undefined;
  if (!task) {
    const inferred = /rupee|rupay|rupiy|paise|₹|रुप|पैसे|payment|received|mila|mile|भुगतान/u.test(text.toLowerCase())
      ? 'payment' : 'delivery';
    task = (dataTasks.includes(draft?.task) ? draft.task : undefined) ?? selectedTask ??
      (taskAllowed(inferred) ? inferred : undefined) ??
      dataTasks.find(candidate => taskAllowed(candidate));
  }
  if (!task) return notice(tr('noTask'));
  await preview(task, text, spoken, metadata);
}

function toggleTranscript(open) {
  voice.abort();
  voice.cancel();
  transcriptMode = open;
  mode('ready');
  if (open) $('transcript').focus();
}

function retrySpeech(reason) {
  uncertainCount++;
  if (uncertainCount >= 2) toggleTranscript(true);
  mode('ready', reason);
}

function listen() {
  if (!voice.available() || transcriptMode || busy) return;
  if (voiceMode === 'listening' || voiceMode === 'starting') {
    voice.stop();
    return;
  }
  clearNotice();
  $('liveTranscript').hidden = true;
  $('liveTranscript').textContent = '';
  mode('starting');
  voice.start(locale, {
    onStart: () => mode('listening'),
    onPartial: words => {
      $('liveTranscript').textContent = words;
      $('liveTranscript').hidden = false;
    },
    onFinal: (words, metadata) => {
      $('liveTranscript').textContent = words;
      $('liveTranscript').hidden = false;
      void consume(words, true, metadata);
    },
    onError: code => {
      const key = {
        'not-allowed': 'micDenied', 'service-not-allowed': 'micDenied',
        'audio-capture': 'noMic', network: 'micNetwork', 'language-not-supported': 'unsupported'
      }[code] || 'noSpeech';
      if (key === 'noSpeech') retrySpeech(key);
      else mode('ready', key);
    }
  });
}

$('start').addEventListener('click', openWorkspace);
$('roleSwitch').addEventListener('click', event => {
  const next = event.target.closest('[data-role]')?.dataset.role;
  if (next) void switchRole(next);
});
$('locale').addEventListener('change', () => {
  voice.clear();
  locale = validLocale($('locale').value);
  preferred[role] = locale;
  readback = draft ? sayDraft(draft, correction, locale) : undefined;
  voiceMode = 'ready';
  recovery = undefined;
  clearNotice();
  saveSession();
  copyPage(locale);
  redraw();
});
$('reset').addEventListener('click', () => {
  voice.abort();
  voice.cancel();
  mode('ready');
  $('resetDialog').returnValue = '';
  $('resetDialog').showModal();
});
$('resetDialog').addEventListener('close', () => {
  if ($('resetDialog').returnValue === 'new') void openWorkspace();
});
$('leave').addEventListener('click', askToLeave);
$('leaveDialog').addEventListener('close', () => {
  if ($('leaveDialog').returnValue !== 'leave') return;
  clearNotice();
  clearTurn();
  tokens = undefined;
  state = undefined;
  role = 'contractor';
  locale = preferred[role];
  transcriptMode = false;
  microphoneConsent.clear();
  saveSession();
  copyPage(locale);
  redraw();
  $('start').focus();
});
$('mic').addEventListener('click', () => {
  if (microphoneConsent.has(role)) return listen();
  $('consent').returnValue = '';
  $('consent').showModal();
});
$('consent').addEventListener('close', () => {
  if ($('consent').returnValue !== 'allow') return;
  microphoneConsent.add(role);
  listen();
});
$('replay').addEventListener('click', () => {
  if (voiceMode === 'playing') {
    voice.cancel();
    return mode('ready');
  }
  showReadback(readback || sayStage(state, locale), true);
});
$('transcriptToggle').addEventListener('click', () => toggleTranscript(!transcriptMode));
$('transcriptForm').addEventListener('submit', async event => {
  event.preventDefault();
  const words = $('transcript').value;
  await consume(words);
  if ($('notice').hidden && $('transcript').value === words) $('transcript').value = '';
});
$('stage').addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { action, value } = target.dataset;
  clearNotice();
  if (action === 'handoff') void switchRole(value);
  else if (action === 'listenStatement') readOwnStatement();
  else if (action === 'confirm') void confirm();
  else if (action === 'correct') chooseCorrection(false);
  else if (action === 'cancel' || action === 'restate') cancelDraft();
  else if (action === 'slot') {
    correction = { slot: value };
    renderDraft(draft, correction, locale);
    showReadback(sayDraft(draft, correction, locale), microphoneConsent.has(role));
  } else if (action === 'delivery' || action === 'payment') selectRecord(action, false);
  else if (action === 'listenReceipt') showReadback(sayReceipt(state.receipt, locale), true);
  else void preview(action);
});

copyPage(locale);
redraw();
if (tokens?.[role]) {
  await run('loading', async () => {
    state = await request('state', { token: tokens[role] });
    redraw();
  });
}
