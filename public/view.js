import { copy, hindi, money, sayMoney, versionLabel, whole } from './language.js';

const fields = {
  statement: ['workType', 'quantity', 'ratePaise'],
  delivery: ['delivered', 'accepted', 'rejected'],
  payment: ['amountPaise']
};
const participants = ['contractor', 'worker'];
const $ = id => document.getElementById(id);

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (className) node.className = className;
  return node;
}

export function copyPage(locale) {
  document.documentElement.lang = hindi(locale) ? 'hi' : 'en';
  for (const item of document.querySelectorAll('[data-copy]')) {
    const text = copy(item.dataset.copy, locale);
    if (item.dataset.copy === 'hero') {
      const [first, second] = text.split('\n');
      item.replaceChildren(first, document.createElement('br'), element('em', second));
    } else item.textContent = text;
  }
}

export function stageCopy(state, locale) {
  const worker = state.role === 'worker';
  const steps = {
    proposal: [0, 'contractorTurn', worker ? 'roleWaitTitle' : 'proposalTitle', worker ? 'roleWaitPrompt' : 'proposalPrompt'],
    restatement: [1, worker ? 'privateRestatement' : 'statementSaved', worker ? 'restatementTitle' : 'passTitle', worker ? 'restatementPrompt' : 'passPrompt'],
    mismatch: [2, 'mismatch', 'mismatchTitle', 'mismatchPrompt', 'warning'],
    approval: [2, 'match', 'approvalTitle', 'approvalPrompt'],
    ledger: [3, 'agreed', firstReceipt(state) ? 'receiptReady' : 'ledgerTitle', worker ? 'ledgerWorker' : 'ledgerContractor'],
    acknowledgment: [3, 'pending', 'acknowledgmentTitle', worker ? 'acknowledgmentWorker' : 'acknowledgmentContractor', 'warning'],
    declined: [null, 'declined', 'declinedTitle', 'declinedPrompt', 'danger']
  };
  const [step, badge, title, prompt, tone] = steps[state.stage];
  return { step, badge: copy(badge, locale), title: copy(title, locale), prompt: copy(prompt, locale), tone };
}

const firstReceipt = state => state.stage === 'ledger' && state.receipt && !state.transactions.length;

function valueText(field, value, locale, spoken = false) {
  if (field === 'workType') return copy('work' + value[0].toUpperCase() + value.slice(1), locale);
  if (['ratePaise', 'amountPaise', 'total'].includes(field)) return (spoken ? sayMoney : money)(value, locale);
  return whole(value, locale);
}

function button(label, action, style = 'secondary', value) {
  const node = element('button', label, 'button ' + style);
  node.type = 'button';
  node.dataset.action = action;
  if (value) node.dataset.value = value;
  return node;
}

function buttons(...children) {
  const node = element('div', undefined, 'button-row');
  node.append(...children);
  return node;
}

function facts(items) {
  const list = element('dl', undefined, 'facts');
  for (const [label, value] of items) {
    const entry = element('div');
    entry.append(element('dt', label), element('dd', value));
    list.append(entry);
  }
  return list;
}

function valuesList(values, keys, locale) {
  return keys.filter(key => Object.hasOwn(values, key))
    .map(key => [copy(key, locale), valueText(key, values[key], locale)]);
}

function date(timestamp, locale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(timestamp));
}

function comparison(state, locale) {
  const table = element('div', undefined, 'compare');
  table.setAttribute('role', 'table');
  table.setAttribute('aria-label', copy('phase3', locale));
  const header = element('div', undefined, 'comparison-row comparison-head');
  header.setAttribute('role', 'row');
  const term = element('div', copy('term', locale), 'comparison-field');
  term.setAttribute('role', 'columnheader');
  header.append(term);
  for (const role of participants) {
    const heading = element('div', copy(role, locale));
    heading.setAttribute('role', 'columnheader');
    header.append(heading);
  }
  table.append(header);
  for (const key of [...fields.statement, 'total']) {
    const marked = state.comparison.differences.includes(key);
    const row = element('div', undefined, 'comparison-row' + (marked ? ' marked' : ''));
    row.setAttribute('role', 'row');
    const field = element('div', copy(key, locale), 'comparison-field');
    field.setAttribute('role', 'rowheader');
    if (marked) field.append(element('span', copy('different', locale), 'field-note'));
    row.append(field);
    for (const role of participants) {
      const cell = element('div', undefined, 'comparison-cell');
      cell.setAttribute('role', 'cell');
      const value = key === 'total' ? state.comparison.totals[role] : state.statements[role].terms[key];
      cell.append(element('strong', valueText(key, value, locale)));
      row.append(cell);
    }
    table.append(row);
  }
  return table;
}

function approval(state, locale) {
  const list = element('ul', undefined, 'approvals');
  for (const participant of participants) {
    const line = element('li');
    line.append(element('strong', copy(participant, locale)),
      element('span', copy(state.approvals[participant] ? 'approved' : 'waiting', locale)));
    list.append(line);
  }
  return list;
}

function ledger(state, locale) {
  const { balance, receipt } = state;
  const fragment = document.createDocumentFragment();
  const summary = element('section', undefined, 'balance-card');
  summary.append(
    element('p', copy(balance.overpaidPaise ? 'overpaid' : 'balanceTitle', locale)),
    element('strong', money(balance.overpaidPaise || balance.outstandingPaise, locale)),
    facts([
      [copy('earned', locale), money(balance.earnedPaise, locale)],
      [copy('paid', locale), money(balance.paidPaise, locale)],
      [copy('accepted', locale), whole(balance.accepted, locale)]
    ])
  );
  if (balance.awaitingInspection) {
    summary.append(element('p', `${copy('inspection', locale)} · ${whole(balance.awaitingInspection, locale)}`));
  }
  const formula = `${whole(balance.accepted, locale)} × ${money(receipt.terms.ratePaise, locale)} = ${money(balance.earnedPaise, locale)}`;
  summary.append(element('p', balance.accepted ? `${copy('calculation', locale)} · ${formula}` : copy('noConfirmedEarnings', locale), 'balance-equation'));
  fragment.append(summary);
  if (balance.pending) {
    const { kind, values } = balance.pending;
    const box = element('section', undefined, 'block');
    box.append(element('h2', copy(kind + 'Label', locale)), element('p', copy('pending', locale), 'receipt-meta'),
      facts(valuesList(values, fields[kind], locale)));
    if (kind === 'payment' && values.amountPaise > balance.outstandingPaise) {
      box.append(element('p', copy('exceeded', locale), 'callout warning'));
    }
    if (state.role === 'worker') box.append(handoff('contractor', locale));
    fragment.append(box);
  }
  fragment.append(controls(state, locale, ['delivery', 'payment', 'acknowledge', 'withdraw', 'decline', 'balance']));
  return fragment;
}

function receiptAndHistory(state, locale) {
  const { receipt, transactions } = state;
  const fragment = document.createDocumentFragment();
  const card = element('section', undefined, 'block');
  card.append(element('h2', copy('receipt', locale)),
    element('p', `${versionLabel(receipt.version, locale)} · ${date(receipt.agreedAt, locale)} · ${receipt.id.slice(0, 8).toUpperCase()}`, 'receipt-meta'),
    facts(valuesList({ ...receipt.terms, total: receipt.potentialPaise }, [...fields.statement, 'total'], locale)),
    element('p', copy('policy', locale), 'callout'),
    button(copy('listenReceipt', locale), 'listenReceipt'));
  fragment.append(card);
  if (transactions.length) {
    const details = element('details', undefined, 'history');
    const list = element('ol');
    for (const event of [...transactions].reverse()) {
      const description = valuesList(event.values, fields[event.kind], locale).map(pair => pair.join(' ')).join(' · ');
      const status = event.status === 'pending' ? 'pending' : event.status;
      list.append(element('li', `${copy(event.kind + 'Label', locale)} · ${copy(status, locale)} · ${description} · ${date(event.resolvedAt ?? event.reportedAt, locale)}`));
    }
    details.append(element('summary', copy('history', locale)), list);
    fragment.append(details);
  }
  return fragment;
}

function controls(state, locale, keys) {
  const actions = keys.filter(key => state.actions.includes(key));
  if (!actions.length) return document.createDocumentFragment();
  return buttons(...actions.map((key, index) => button(copy(key, locale), key, key === 'decline' ? 'decline' : index === 0 ? 'primary' : 'secondary')));
}

function handoff(role, locale) {
  return buttons(button(copy(role === 'worker' ? 'continueWorker' : 'continueContractor', locale), 'handoff', 'primary', role));
}

function termGuide(locale) {
  const guide = element('section', undefined, 'terms-guide');
  const list = element('ul');
  const markers = ['◇', '#', '₹'];
  for (const [index, key] of fields.statement.entries()) {
    const item = element('li');
    const mark = element('span', markers[index], 'term-mark');
    mark.setAttribute('aria-hidden', 'true');
    item.append(mark, copy(key, locale));
    list.append(item);
  }
  guide.append(element('h2', copy('whatToSay', locale)), list);
  return guide;
}

export function renderStage(state, locale) {
  const { step, badge, title, prompt, tone } = stageCopy(state, locale);
  $('stageTitle').textContent = title;
  $('prompt').textContent = prompt;
  $('stageBadge').textContent = badge;
  $('stageBadge').className = 'status-chip' + (tone ? ' ' + tone : '');
  $('version').textContent = versionLabel(state.version, locale);
  const voice = $('voicePanel');
  const layout = voice.parentElement;
  if (state.actions.includes('statement')) layout.prepend(voice);
  else layout.append(voice);
  const list = $('steps');
  list.replaceChildren();
  for (let index = 0; index < 4; index++) {
    const item = element('li');
    const completed = step !== null && index < step;
    const number = element('span', completed ? '✓' : String(index + 1), 'step-index');
    number.setAttribute('aria-hidden', 'true');
    item.append(number, element('span', copy(`phase${index + 1}`, locale), 'step-label'));
    if (step === index) item.setAttribute('aria-current', 'step');
    if (completed) item.classList.add('done');
    list.append(item);
  }
  const content = $('stageContent');
  content.replaceChildren();
  const records = $('recordContent');
  records.replaceChildren();
  if (firstReceipt(state)) {
    content.append(receiptAndHistory(state, locale),
      element('p', copy('noConfirmedEarnings', locale), 'receipt-meta'));
    if (state.role === 'contractor') content.append(handoff('worker', locale));
    else content.append(controls(state, locale, ['delivery', 'payment', 'balance']));
  } else if (state.receipt) {
    content.append(ledger(state, locale));
    records.append(receiptAndHistory(state, locale));
  }
  else if (state.stage === 'mismatch') {
    const difference = element('div', undefined, 'difference');
    difference.append(element('strong', money(state.comparison.deltaPaise, locale)), element('span', copy('difference', locale)));
    content.append(difference, comparison(state, locale), controls(state, locale, ['revise', 'decline']),
      button(copy('hearOwn', locale), 'listenStatement', 'link-button'));
  } else if (state.stage === 'approval') {
    content.append(comparison(state, locale), approval(state, locale), element('p', copy('policy', locale), 'callout'));
    if (!state.actions.includes('approve')) {
      content.append(element('p', copy('proceedOther', locale), 'callout'), handoff(state.role === 'worker' ? 'contractor' : 'worker', locale));
    }
    content.append(controls(state, locale, ['approve', 'revise', 'decline']));
  } else if (state.stage === 'restatement' && state.role === 'worker') {
    content.append(element('p', copy('sealed', locale), 'callout sealed'), termGuide(locale));
  } else if (state.stage === 'restatement' && state.statements.contractor) {
    content.append(handoff('worker', locale), controls(state, locale, ['revise', 'decline']));
  } else if (state.stage === 'proposal' && state.role === 'worker') {
    content.append(handoff('contractor', locale), controls(state, locale, ['decline']));
  } else if (state.stage === 'proposal') {
    content.append(termGuide(locale));
  }
  if (state.previousVersions.length) {
    const details = element('details', undefined, 'history');
    const versions = element('ol');
    for (const version of state.previousVersions) {
      versions.append(element('li', `${versionLabel(version.number, locale)} · ${copy(version.status, locale)}`));
    }
    details.append(element('summary', copy('previous', locale)), versions);
    records.append(details);
  }
}

function draftKeys(draft) {
  return fields[draft.task] || fields[draft.fields.kind] || (draft.task === 'approve' ? fields.statement : []);
}

function draftFields(draft) {
  return draft.task === 'approve' ? draft.fields.terms : draft.fields;
}

export function renderDraft(draft, correction, locale) {
  const container = $('draftContent');
  container.replaceChildren();
  if (!draft) return;
  const box = element('section', undefined, 'draft');
  const current = draftFields(draft);
  const keys = draftKeys(draft);
  const values = valuesList(current, keys, locale);
  const issue = correction?.slot ?? draft.issue?.field;
  const heading = draft.task === 'approve' ? 'draftApproval' : draft.task === 'acknowledge' ? 'draftAcknowledgment' : 'draft';
  box.append(element('h2', copy(issue ? 'clarify' : heading, locale)));
  if (values.length) box.append(facts(values));
  if (draft.fields.exceedsOutstanding) box.append(element('p', copy('exceeded', locale), 'callout warning'));
  if (issue) {
    if (draft.issue?.message && !hindi(locale)) box.append(element('p', draft.issue.message, 'callout warning'));
    box.append(element('p', copy(issue + 'Ask', locale), 'draft-question'));
  } else if (correction?.choose) {
    box.append(element('p', copy('chooseField', locale)));
    box.append(buttons(...keys.map(key => button(copy(key, locale), 'slot', 'secondary', key))));
  } else {
    if (['revise', 'decline', 'withdraw'].includes(draft.task)) box.append(element('p', copy(draft.task + 'Draft', locale)));
    if (draft.task === 'approve') box.append(element('p', copy('policy', locale)));
    box.append(element('p', copy('confirmReadback', locale)));
    box.append(buttons(button(copy('confirm', locale), 'confirm', 'primary'),
      ...(fields[draft.task] ? [button(copy('correct', locale), 'correct')] : []),
      button(copy('cancel', locale), 'cancel', 'link-button')));
  }
  if (issue || correction?.choose) {
    box.append(buttons(button(copy('fullStatement', locale), 'restate'), button(copy('cancel', locale), 'cancel', 'link-button')));
  }
  container.append(box);
}

export function sayDraft(draft, correction, locale) {
  const ask = correction?.slot ?? draft.issue?.field;
  if (ask) return copy(ask + 'Ask', locale);
  if (correction?.choose) return copy('chooseField', locale);
  const values = draftFields(draft);
  const parts = draftKeys(draft).filter(key => Object.hasOwn(values, key))
    .map(key => `${copy(key, locale)}. ${valueText(key, values[key], locale, true)}.`);
  if (['revise', 'decline', 'withdraw'].includes(draft.task)) parts.push(copy(draft.task + 'Draft', locale));
  if (draft.task === 'approve') parts.push(copy('policy', locale));
  if (draft.fields.exceedsOutstanding) parts.push(copy('exceeded', locale));
  return [...parts, copy('confirmReadback', locale)].join(' ');
}

export function sayBalance(balance, locale) {
  const due = balance.overpaidPaise ? 'overpaid' : 'balanceTitle';
  const parts = [
    ['earned', balance.earnedPaise], ['paid', balance.paidPaise], [due, balance.overpaidPaise || balance.outstandingPaise]
  ].map(([label, value]) => `${copy(label, locale)}. ${sayMoney(value, locale)}.`);
  if (!balance.accepted) parts.unshift(copy('noConfirmedEarnings', locale));
  if (balance.pending) parts.push(copy('pending', locale) + '.');
  return parts.join(' ');
}

export function sayStatement(statement, locale) {
  const parts = fields.statement.map(key => `${copy(key, locale)}. ${valueText(key, statement.terms[key], locale, true)}.`);
  return [copy('ownStatement', locale) + '.', ...parts].join(' ');
}

export function sayReceipt(receipt, locale) {
  const values = { ...receipt.terms, total: receipt.potentialPaise };
  const terms = [...fields.statement, 'total'].map(key =>
    `${copy(key, locale)}. ${valueText(key, values[key], locale, true)}.`);
  return [copy('receipt', locale) + '.', versionLabel(receipt.version, locale) + '.', ...terms, copy('policy', locale)].join(' ');
}

export function sayStage(state, locale) {
  const { title, prompt } = stageCopy(state, locale);
  if (state.stage === 'mismatch') {
    const { totals, deltaPaise, differences } = state.comparison;
    const terms = differences.map(key => {
      const values = participants.map(role => `${copy(role, locale)}. ${valueText(key, state.statements[role].terms[key], locale, true)}.`);
      return `${copy(key, locale)}. ${values.join(' ')}`;
    });
    return [title + '.', ...terms, `${copy('total', locale)}. ${copy('contractor', locale)}. ${sayMoney(totals.contractor, locale)}. ${copy('worker', locale)}. ${sayMoney(totals.worker, locale)}.`,
      `${copy('difference', locale)}. ${sayMoney(deltaPaise, locale)}.`, prompt].join(' ');
  }
  if (state.stage === 'ledger') {
    const heading = firstReceipt(state) ? `${title}. ` : '';
    return heading + sayBalance(state.balance, locale) + ' ' + prompt;
  }
  return `${title}. ${prompt}`;
}
