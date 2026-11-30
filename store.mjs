import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const initial = () => ({ schema: 1, workspaces: {}, sessions: {} });

export async function openStore(file) {
  const filename = resolve(file);
  await mkdir(dirname(filename), { recursive: true });
  let state;
  try {
    state = JSON.parse(await readFile(filename, 'utf8'));
    if (state.schema !== 1 || !state.workspaces || !state.sessions) {
      throw new Error('Unsupported data file schema. Keep a backup and configure a new data path.');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    state = initial();
  }
  let queue = Promise.resolve();

  return {
    read: () => state,
    write(action) {
      const next = queue.then(async () => {
        const draft = structuredClone(state);
        const response = action(draft);
        const temporary = `${filename}.${randomUUID()}.tmp`;
        try {
          const handle = await open(temporary, 'wx', 0o600);
          try {
            await handle.writeFile(JSON.stringify(draft));
            await handle.sync();
          } finally {
            await handle.close();
          }
          await rename(temporary, filename);
        } catch (error) {
          await unlink(temporary).catch(() => {});
          throw error;
        }
        state = draft;
        return response;
      });
      queue = next.catch(() => {});
      return next;
    }
  };
}
