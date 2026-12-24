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

it('keeps valid projects visible when the profile contains invalid project records', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-rows-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'profile.json');
  await fs.writeFile(file, JSON.stringify({
    identity: { name: 'Example Developer' },
    projects: [
      null,
      'draft',
      [],
      { title: 'Missing slug', stack: ['Hidden tag'] },
      { slug: 'missing-title' },
      { slug: 'blank-title', title: ' ' },
      { slug: 'notes', title: 'Notes', featured: true, stack: ['React'] },
    ],
  }));

  const store = createProfileStore(file);
  const { items, total, availableTags } = await store.getProjects({ q: 'notes' });
  assert.deepEqual(items.map(({ slug }) => slug), ['notes']);
  assert.equal(total, 1);
  assert.deepEqual(availableTags, ['React']);
  assert.equal((await store.getProfileSummary()).counts.featuredProjects, 1);
  assert.equal((await store.getProjectBySlug('notes')).title, 'Notes');
  assert.equal(await store.getProjectBySlug('missing-title'), null);
});

it('keeps the skills list and category filter usable with malformed skill entries', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-skills-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'profile.json');
  const goodSkill = { name: 'React', category: 'frontend', level: 'Primary', summary: 'Components' };
  await fs.writeFile(file, JSON.stringify({
    identity: { name: 'Example Developer' },
    skills: [
      null,
      'draft',
      { category: 'frontend' },
      { name: ' ', category: 'frontend' },
      { name: 'Unknown', category: 7 },
      { name: 'Node', category: 'backend', level: {}, summary: null },
      goodSkill,
    ],
  }));

  const store = createProfileStore(file);
  const expected = [
    { name: 'Node', category: 'backend', level: '', summary: '' },
    goodSkill,
  ];
  assert.deepEqual((await store.getSkills()).items, expected);
  assert.deepEqual((await store.getSkills()).categories, ['backend', 'frontend']);
  assert.deepEqual((await store.getSkills({ category: 'FRONTEND' })).items, [goodSkill]);
  assert.deepEqual((await store.getBundle()).skills, expected);
  assert.equal((await store.getProfileSummary()).counts.skills, 2);
});

it('keeps the experience timeline usable with malformed entries', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-experience-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'profile.json');
  const valid = {
    commit: 'a94f2c1', ref: 'HEAD -> main', role: 'Developer',
    organization: 'Example', period: '2026', summary: 'Built apps.',
    highlights: ['Improved reliability'], stack: ['React'],
  };
  await fs.writeFile(file, JSON.stringify({
    identity: { name: 'Example Developer' },
    experience: [
      null,
      'draft',
      { role: 'Missing hash' },
      { commit: 'missing-role' },
      { commit: 'partial', role: 'Engineer', ref: null, organization: {},
        period: 2026, summary: false, highlights: ['Useful', null, {}, ' '],
        stack: 'JavaScript' },
      valid,
    ],
  }));

  const store = createProfileStore(file);
  const expected = [
    { commit: 'partial', role: 'Engineer', ref: '', organization: '',
      period: '', summary: '', highlights: ['Useful'], stack: [] },
    valid,
  ];
  assert.deepEqual((await store.getExperience()).items, expected);
  assert.deepEqual((await store.getBundle()).experience, expected);
  assert.equal((await store.getProfileSummary()).counts.experience, 2);
});
