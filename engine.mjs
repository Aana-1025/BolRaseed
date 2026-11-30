import { randomUUID } from 'node:crypto';

export const roles = ['contractor', 'worker'];
export const materials = ['workType', 'quantity', 'ratePaise'];
export const workTypes = new Set(['embroidery', 'stitching', 'packing', 'assembly', 'beading']);

export class Problem extends Error {
  constructor(status, code, message, field) {
    super(message);
    Object.assign(this, { status, code, field });
  }
}

const conflict = (message = 'This step is no longer available. Refresh and check the current step.') =>
  new Problem(409, 'wrong_stage', message);
const positive = value => Number.isSafeInteger(value) && value > 0;
const nonnegative = value => Number.isSafeInteger(value) && value >= 0;

function safeSum(values) {
  let sum = 0;
  for (const value of values) {
    sum += value;
    if (!Number.isSafeInteger(sum)) throw new Problem(422, 'unsafe_total', 'This amount exceeds the supported range.');
  }
  return sum;
}

export function potential(terms) {
  const result = terms.quantity * terms.ratePaise;
  if (!positive(result)) throw new Problem(422, 'unsafe_total', 'Quantity multiplied by rate exceeds the supported range.', 'ratePaise');
  return result;
}

export function compare(contractor, worker) {
  const totals = { contractor: potential(contractor), worker: potential(worker) };
  return {
    differences: materials.filter(field => contractor[field] !== worker[field]),
    totals,
    deltaPaise: Math.abs(totals.contractor - totals.worker)
  };
}

function makeVersion(number, timestamp, openedBy) {
  return { number, openedAt: timestamp, openedBy, status: 'collecting', statements: {}, approvals: {} };
}

export function newWorkspace(timestamp = new Date().toISOString()) {
  return {
    id: randomUUID(), createdAt: timestamp, revision: 0,
    versions: [makeVersion(1, timestamp, null)],
    receipt: null, transactions: [], history: [], processed: {}
  };
}

export const currentVersion = workspace => workspace.versions.at(-1);
const confirmed = (workspace, kind) =>
  workspace.transactions.filter(event => event.kind === kind && event.status === 'confirmed');
const pendingEvent = workspace => workspace.transactions.find(event => event.status === 'pending');

export function stage(workspace) {
  const version = currentVersion(workspace);
  if (version.status === 'declined') return 'declined';
  if (workspace.receipt) return pendingEvent(workspace) ? 'acknowledgment' : 'ledger';
  if (!version.statements.contractor) return 'proposal';
  if (!version.statements.worker) return 'restatement';
  return version.comparison.differences.length ? 'mismatch' : 'approval';
}

export function allowed(workspace, role) {
  const version = currentVersion(workspace);
  switch (stage(workspace)) {
    case 'proposal': return role === 'contractor' ? ['statement', 'decline'] : ['decline'];
    case 'restatement': return role === 'worker' ? ['statement', 'decline'] : ['revise', 'decline'];
    case 'mismatch': return ['revise', 'decline'];
    case 'approval': return [...(version.approvals[role] ? [] : ['approve']), 'revise', 'decline'];
    case 'ledger': {
      if (role !== 'worker') return ['balance'];
      const summary = balance(workspace);
      return [...(summary.delivered < workspace.receipt.terms.quantity ? ['delivery'] : []), 'payment', 'balance'];
    }
    case 'acknowledgment':
      return role === 'contractor' ? ['acknowledge', 'decline', 'balance'] : ['withdraw', 'balance'];
    default: return [];
  }
}

export function requireAction(workspace, role, task) {
  const permittedRole = {
    delivery: 'worker', payment: 'worker', acknowledge: 'contractor', withdraw: 'worker'
  }[task];
  if (permittedRole && role !== permittedRole) throw new Problem(403, 'wrong_role', 'Switch to the participant who can perform this step.');
  if (!allowed(workspace, role).includes(task)) throw conflict();
}

export function balance(workspace) {
  const deliveries = confirmed(workspace, 'delivery');
  const payments = confirmed(workspace, 'payment');
  const delivered = safeSum(deliveries.map(event => event.values.delivered));
  const accepted = safeSum(deliveries.map(event => event.values.accepted));
  const rejected = safeSum(deliveries.map(event => event.values.rejected));
  const earnedPaise = accepted * (workspace.receipt?.terms.ratePaise ?? 0);
  const paidPaise = safeSum(payments.map(event => event.values.amountPaise));
  return {
    delivered, accepted, rejected, awaitingInspection: delivered - accepted - rejected,
    earnedPaise, paidPaise, outstandingPaise: Math.max(0, earnedPaise - paidPaise),
    overpaidPaise: Math.max(0, paidPaise - earnedPaise), pending: pendingEvent(workspace) ?? null
  };
}

export function validate(workspace, task, values) {
  if (task === 'statement') {
    if (!workTypes.has(values.workType)) throw new Problem(422, 'invalid_field', 'Name a supported work type.', 'workType');
    if (!positive(values.quantity)) throw new Problem(422, 'invalid_field', 'Give a positive whole number of pieces.', 'quantity');
    if (!positive(values.ratePaise)) throw new Problem(422, 'invalid_field', 'Give a positive rate with up to two decimal places.', 'ratePaise');
    potential(values);
  }
  if (task === 'delivery') {
    const { delivered, accepted, rejected } = values;
    const remaining = workspace.receipt.terms.quantity - balance(workspace).delivered;
    if (!positive(delivered) || delivered > remaining) throw new Problem(422, 'invalid_delivery', `Give a delivered count from 1 to ${remaining}.`, 'delivered');
    if (!nonnegative(accepted) || accepted > delivered) throw new Problem(422, 'invalid_delivery', 'Accepted pieces cannot exceed delivered pieces.', 'accepted');
    if (!nonnegative(rejected) || rejected > delivered - accepted) throw new Problem(422, 'invalid_delivery', 'Accepted and rejected pieces together cannot exceed delivered pieces.', 'rejected');
  }
  if (task === 'payment') {
    if (!positive(values.amountPaise)) throw new Problem(422, 'invalid_payment', 'Give a positive payment amount with up to two decimal places.', 'amountPaise');
    if (!Number.isSafeInteger(balance(workspace).paidPaise + values.amountPaise)) {
      throw new Problem(422, 'unsafe_total', 'This payment exceeds the supported total.', 'amountPaise');
    }
  }
}

export function commandPreview(workspace, role, task, values = {}) {
  requireAction(workspace, role, task);
  validate(workspace, task, values);
  const version = currentVersion(workspace);
  if (task === 'approve') return { terms: version.statements.contractor.terms };
  if (task === 'acknowledge' || task === 'withdraw' || task === 'decline' && pendingEvent(workspace)) {
    const { id, kind, values: reported } = pendingEvent(workspace);
    return { eventId: id, kind, ...reported,
      ...(kind === 'payment' ? { exceedsOutstanding: reported.amountPaise > balance(workspace).outstandingPaise } : {}) };
  }
  if (task === 'payment') return { ...values, exceedsOutstanding: values.amountPaise > balance(workspace).outstandingPaise };
  if (task === 'revise') return { nextVersion: version.number + 1 };
  return values;
}

export function change(workspace, role, task, values, timestamp = new Date().toISOString()) {
  requireAction(workspace, role, task);
  validate(workspace, task, values);
  const version = currentVersion(workspace);
  const pending = pendingEvent(workspace);
  const audit = { id: randomUUID(), role, kind: task, version: version.number, timestamp };

  switch (task) {
    case 'statement':
      version.statements[role] = {
        id: audit.id, role, version: version.number, verifiedAt: timestamp,
        terms: Object.fromEntries(materials.map(field => [field, values[field]]))
      };
      if (role === 'worker') {
        version.comparison = compare(version.statements.contractor.terms, version.statements.worker.terms);
        version.status = version.comparison.differences.length ? 'mismatch' : 'awaiting_approvals';
      }
      break;
    case 'approve':
      version.approvals[role] = { version: version.number, approvedAt: timestamp };
      if (roles.every(participant => version.approvals[participant]?.version === version.number)) {
        version.status = 'agreed';
        workspace.receipt = {
          id: randomUUID(), version: version.number, agreedAt: timestamp, status: 'agreed',
          terms: { ...version.statements.contractor.terms }, potentialPaise: version.comparison.totals.contractor,
          approvals: { ...version.approvals }, policy: 'accepted_pieces_only'
        };
      }
      break;
    case 'revise':
      version.status = 'superseded';
      version.closedAt = timestamp;
      version.reason = version.comparison?.differences.length ? 'material_mismatch' : 'participant_requested';
      workspace.versions.push(makeVersion(version.number + 1, timestamp, role));
      break;
    case 'delivery':
    case 'payment': {
      const keys = task === 'delivery' ? ['delivered', 'accepted', 'rejected'] : ['amountPaise'];
      workspace.transactions.push({
        id: audit.id, version: version.number, kind: task, reportedBy: role, reportedAt: timestamp,
        status: 'pending', values: Object.fromEntries(keys.map(key => [key, values[key]]))
      });
      break;
    }
    case 'acknowledge':
    case 'withdraw':
    case 'decline':
      if (pending) {
        if (values.eventId !== pending.id) throw conflict();
        pending.status = { acknowledge: 'confirmed', withdraw: 'withdrawn', decline: 'declined' }[task];
        pending.resolvedBy = role;
        pending.resolvedAt = timestamp;
        audit.transaction = pending.id;
      } else {
        version.status = 'declined';
        version.closedAt = timestamp;
        version.reason = 'participant_declined';
      }
      break;
    default: throw conflict();
  }
  workspace.history.push(audit);
  workspace.revision++;
}

export function displayState(workspace, role) {
  const version = currentVersion(workspace);
  const compared = Boolean(version.statements.worker);
  const statements = Object.fromEntries(Object.entries(version.statements).filter(([actor]) => compared || role === actor));
  return {
    id: workspace.id, role, revision: workspace.revision, version: version.number, stage: stage(workspace),
    actions: allowed(workspace, role), statements, comparison: compared ? version.comparison : null,
    approvals: version.approvals, receipt: workspace.receipt,
    previousVersions: workspace.versions.slice(0, -1).map(item => ({ number: item.number, status: item.status })),
    ...(workspace.receipt ? { balance: balance(workspace), transactions: workspace.transactions } : {})
  };
}
