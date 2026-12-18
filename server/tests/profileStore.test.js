import { it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createProfileStore } from '../src/profileStore.js';

it('keeps project search usable when a profile file has incomplete stack fields', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-stack-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'profile.json');
  await fs.writeFile(file, JSON.stringify({
    identity: { name: 'Example Developer' },
    projects: [
      { slug: 'notes', title: 'Notes', category: 'Tools' },
      { slug: 'calendar', title: 'Calendar', stack: 'JavaScript' },
      { slug: 'chart', title: 'Chart', stack: [' React ', null, 42, ''] },
    ],
  }));

  const store = createProfileStore(file);
  const { projects } = await store.getBundle();
  assert.deepEqual(projects.map(({ stack }) => stack), [[], [], ['React']]);
  assert.deepEqual((await store.getProjects({ tag: 'React' })).items.map(({ slug }) => slug), ['chart']);
  assert.deepEqual((await store.getProjects({ tag: 'Tools' })).items.map(({ slug }) => slug), ['notes']);
  assert.deepEqual((await store.getProjects({ q: 'calendar' })).items.map(({ slug }) => slug), ['calendar']);
  assert.deepEqual((await store.getProjects()).availableTags, ['React']);
});
