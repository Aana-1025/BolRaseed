import { createServer } from 'node:http';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  Problem, roles, newWorkspace, currentVersion, change, commandPreview,
  displayState, requireAction, balance
} from './engine.mjs';
import { extract, intent, slots } from './parser.mjs';
import { openStore } from './store.mjs';

const previewLifetime = 10 * 60 * 1000;
const maximumPreviews = 256;
const maximumWorkspaces = 500;
const maximumChanges = 1000;
const maximumTranscript = 500;
const maximumBody = 8192;
const content = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/voice.js': ['voice.js', 'text/javascript; charset=utf-8'],
  '/commands.js': ['commands.js', 'text/javascript; charset=utf-8'],
  '/language.js': ['language.js', 'text/javascript; charset=utf-8'],
  '/view.js': ['view.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/mark.svg': ['mark.svg', 'image/svg+xml']
};
const hash = token => createHash('sha256').update(token).digest('hex');
const headers = {
  'cache-control': 'no-store',
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'microphone=(self), camera=(), geolocation=()'
};

const bad = (code, message) => new Problem(400, code, message);
const stale = () => new Problem(409, 'stale_preview', 'This draft expired or the workspace changed. Refresh and repeat the current step.');
const unavailable = () => new Problem(503, 'storage_unavailable', 'The change could not be saved. Refresh or retry the same confirmation.');
const validId = value => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value);
const own = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);

function reply(response, status, data, type = 'application/json; charset=utf-8') {
  response.writeHead(status, { ...headers, 'content-type': type });
  response.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}

async function body(request) {
  if (request.headers['content-type']?.split(';', 1)[0] !== 'application/json') {
    request.resume();
    throw new Problem(415, 'content_type', 'Use application/json.');
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > maximumBody) {
      request.resume();
      throw new Problem(413, 'body_limit', 'This request is too large.');
    }
    chunks.push(chunk);
  }
  let value;
  try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw bad('invalid_json', 'Send a valid JSON object.'); }
  if (!value || Array.isArray(value) || typeof value !== 'object') throw bad('invalid_json', 'Send a valid JSON object.');
  return value;
}

function checkOrigin(request) {
  if (request.headers['sec-fetch-site'] === 'cross-site') {
    throw new Problem(403, 'cross_origin', 'Open the app directly to use this workspace.');
  }
  const origin = request.headers.origin;
  if (!origin) return;
  try {
    if (new URL(origin).host === request.headers.host) return;
  } catch { /* Reject malformed browser origins. */ }
  throw new Problem(403, 'cross_origin', 'Open the app directly to use this workspace.');
}

function authenticate(snapshot, request) {
  const bearer = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/);
  const session = bearer && snapshot.sessions[hash(bearer[1])];
  if (!session) throw new Problem(401, 'invalid_session', 'Open a demo workspace to continue.');
  return session;
}

function firstUnresolved(task, parsed, fields) {
  const problems = Object.fromEntries([
    ...parsed.missing.map(field => [field, 'missing']),
    ...parsed.invalid.map(field => [field, 'invalid']),
    ...parsed.ambiguities.map(field => [field, 'ambiguous'])
  ]);
  const field = slots[task].find(key => problems[key] || !Object.hasOwn(fields, key));
  return field ? { field, reason: problems[field] || 'missing' } : null;
}

export async function createApp({
  file = process.env.BOLRASEED_DATA_FILE || resolve('.data', 'workspaces.json'),
  now = () => Date.now()
} = {}) {
  const store = await openStore(file);
  const previews = new Map();
  const workspaceTimes = [];
  const timestamp = () => new Date(now()).toISOString();

  function cleanup() {
    for (const [id, preview] of previews) if (preview.expires <= now()) previews.delete(id);
  }
  function remember(session, workspace, task, fields, issue, superseded) {
    cleanup();
    if (superseded) previews.delete(superseded);
    if (previews.size >= maximumPreviews) previews.delete(previews.keys().next().value);
    const id = randomUUID();
    const revision = workspace.revision;
    const version = currentVersion(workspace).number;
    previews.set(id, { ...session, task, fields, issue, revision, version, expires: now() + previewLifetime });
    return { previewId: id, task, fields, revision, version, ...(issue ? { issue } : {}) };
  }
  function checkPreview(session, workspace, id) {
    if (!validId(id)) throw bad('preview_id', 'Send a valid preview ID.');
    cleanup();
    const preview = previews.get(id);
    if (!preview) throw stale();
    if (preview.workspaceId !== session.workspaceId || preview.role !== session.role) {
      throw new Problem(403, 'preview_owner', 'Only the participant who prepared this draft can use it.');
    }
    if (preview.revision !== workspace.revision || preview.version !== currentVersion(workspace).number) throw stale();
    return preview;
  }
  async function durable(action) {
    try { return await store.write(action); }
    catch (error) {
      if (error instanceof Problem) throw error;
      console.error('Workspace storage operation failed.', error.code || error.name);
      throw unavailable();
    }
  }

  function prepare(session, workspace, payload) {
    const { task, text, previousId, slot, expectedRevision, alternatives = [] } = payload;
    if (expectedRevision !== undefined && (!Number.isSafeInteger(expectedRevision) || expectedRevision !== workspace.revision)) {
      throw stale();
    }
    if (!['statement', 'delivery', 'payment', 'approve', 'acknowledge', 'revise', 'decline', 'withdraw', 'balance'].includes(task)) {
      throw bad('invalid_task', 'Select a supported task.');
    }
    requireAction(workspace, session.role, task);
    if (task === 'balance') return { value: balance(workspace) };
    if (!own(slots, task)) return remember(session, workspace, task, commandPreview(workspace, session.role, task));
    if (typeof text !== 'string' || !text.trim() || text.length > maximumTranscript) {
      throw bad('transcript_length', `Enter one statement of 1 to ${maximumTranscript} characters.`);
    }
    if (!Array.isArray(alternatives) || alternatives.length > 2 ||
        alternatives.some(value => typeof value !== 'string' || value.length > maximumTranscript)) {
      throw bad('recognition_alternatives', 'Send up to two short speech alternatives.');
    }
    const previous = previousId !== undefined ? checkPreview(session, workspace, previousId) : null;
    if (previous && previous.task !== task) throw stale();
    if (slot !== undefined && (!previous || !slots[task].includes(slot))) {
      throw bad('invalid_field', 'Choose a field from your current draft.');
    }
    if (intent(text) !== 'statement') {
      throw new Problem(422, 'describe_terms', 'Give the requested details in your own words.');
    }
    const parsed = extract(task, text, slot);
    for (const alternative of alternatives) {
      const { fields: candidate } = extract(task, alternative, slot);
      for (const key of Object.keys(candidate)) {
        if (Object.hasOwn(parsed.fields, key) && parsed.fields[key] !== candidate[key] && !parsed.ambiguities.includes(key)) {
          parsed.ambiguities.push(key);
        }
      }
    }
    const fields = { ...(slot ? previous.fields : {}), ...parsed.fields };
    const unresolved = [...parsed.missing, ...parsed.ambiguities, ...parsed.invalid];
    for (const key of unresolved) delete fields[key];
    let issue = firstUnresolved(task, parsed, fields);
    if (!issue) {
      try { Object.assign(fields, commandPreview(workspace, session.role, task, fields)); }
      catch (error) {
        if (!(error instanceof Problem) || error.status !== 422 || !error.field) throw error;
        delete fields[error.field];
        issue = { field: error.field, reason: 'invalid', message: error.message };
      }
    }
    return remember(session, workspace, task, fields, issue, previousId);
  }

  async function route(request, response) {
    const path = new URL(request.url, 'http://localhost').pathname;
    const method = request.method;
    if (method === 'GET' && path === '/health') return reply(response, 200, { status: 'ok' });
    if (method === 'GET' && own(content, path)) {
      const [name, type] = content[path];
      const file = await readFile(new URL(`./public/${name}`, import.meta.url));
      return reply(response, 200, file, type);
    }
    if (!path.startsWith('/api/')) return reply(response, 404, { error: { code: 'not_found', message: 'Page not found.' } });
    checkOrigin(request);
    if (method === 'POST' && path === '/api/workspace') {
      await body(request);
      const cutoff = now() - 60000;
      while (workspaceTimes[0] < cutoff) workspaceTimes.shift();
      if (workspaceTimes.length >= 20) throw new Problem(429, 'workspace_rate', 'Wait a minute before starting another demo.');
      workspaceTimes.push(now());
      const result = await durable(snapshot => {
        if (Object.keys(snapshot.workspaces).length >= maximumWorkspaces) {
          throw new Problem(503, 'workspace_limit', 'The demo store has reached its workspace limit.');
        }
        const workspace = newWorkspace(timestamp());
        const tokens = {};
        for (const role of roles) {
          const token = randomBytes(32).toString('hex');
          snapshot.sessions[hash(token)] = { workspaceId: workspace.id, role };
          tokens[role] = token;
        }
        snapshot.workspaces[workspace.id] = workspace;
        return { demo: true, tokens, state: displayState(workspace, 'contractor') };
      });
      return reply(response, 201, result);
    }
    const snapshot = store.read();
    const session = authenticate(snapshot, request);
    const workspace = snapshot.workspaces[session.workspaceId];
    if (method === 'GET' && path === '/api/state') return reply(response, 200, displayState(workspace, session.role));
    if (method === 'POST' && path === '/api/preview') {
      const payload = await body(request);
      const result = prepare(session, store.read().workspaces[session.workspaceId], payload);
      return reply(response, result.issue ? 422 : 200, result);
    }
    if (method === 'POST' && path === '/api/commit') {
      const { previewId, confirmation } = await body(request);
      if (typeof confirmation !== 'string' || confirmation.length > 40 || intent(confirmation) !== 'yes') {
        throw bad('explicit_confirmation', 'Give an explicit yes to confirm this readback.');
      }
      if (!validId(previewId)) throw bad('preview_id', 'Send a valid preview ID.');
      const current = store.read().workspaces[session.workspaceId];
      const viewProcessed = (record, item) => {
        if (record.role !== session.role) throw new Problem(403, 'preview_owner', 'Only the participant who confirmed this draft can retry it.');
        return { replayed: true, state: displayState(item, session.role) };
      };
      if (current.processed[previewId]) return reply(response, 200, viewProcessed(current.processed[previewId], current));
      const next = await durable(draft => {
        const item = draft.workspaces[session.workspaceId];
        if (item.processed[previewId]) return viewProcessed(item.processed[previewId], item);
        const preview = checkPreview(session, item, previewId);
        if (preview.issue) throw new Problem(422, 'incomplete_preview', 'Finish the requested clarification before confirming.');
        if (item.revision >= maximumChanges) throw new Problem(409, 'workspace_limit', 'This demo has reached its change limit.');
        change(item, session.role, preview.task, preview.fields, timestamp());
        item.processed[previewId] = { role: session.role, revision: item.revision };
        return { replayed: false, state: displayState(item, session.role) };
      });
      previews.delete(previewId);
      return reply(response, 200, next);
    }
    return reply(response, 404, { error: { code: 'not_found', message: 'API route not found.' } });
  }

  return createServer({ requestTimeout: 12000 }, (request, response) => {
    route(request, response).catch(error => {
      if (response.writableEnded || response.destroyed) return;
      if (error instanceof Problem) {
        return reply(response, error.status, { error: { code: error.code, message: error.message, field: error.field } });
      }
      console.error('Unexpected request error.', error.code || error.name);
      reply(response, 500, { error: { code: 'internal_error', message: 'Something went wrong. Refresh before trying again.' } });
    });
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const app = await createApp();
  app.listen(port, host, () => {
    const browserHost = host === '0.0.0.0' || host === '::'
      ? 'localhost'
      : host.includes(':') ? `[${host}]` : host;
    const browserPort = process.env.BOLRASEED_PUBLISHED_PORT || app.address().port;
    console.log(`Open BolRaseed in your browser at http://${browserHost}:${browserPort}`);
  });
}
