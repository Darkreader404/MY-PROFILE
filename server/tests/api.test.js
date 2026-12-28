import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { createProfileStore } from '../src/profileStore.js';

describe('Portfolio API', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp({ serveStatic: false });
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });

  it('returns live Node runtime health telemetry', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.service, 'geo-portfolio-api');
    assert.match(body.nodeVersion, /^v\d+/);
    assert.equal(typeof body.uptimeSeconds, 'number');
  });

  it('returns complete profile bundle and summary', async () => {
    const [bundleRes, profileRes] = await Promise.all([
      fetch(`${baseUrl}/api/bundle`),
      fetch(`${baseUrl}/api/profile`),
    ]);

    assert.equal(bundleRes.status, 200);
    assert.equal(profileRes.status, 200);

    const bundle = await bundleRes.json();
    const profile = await profileRes.json();

    assert.equal(bundle.identity.name, 'Geo');
    assert.ok(Array.isArray(bundle.projects) && bundle.projects.length >= 3);
    assert.equal(profile.counts.projects, bundle.projects.length);
  });

  it('filters projects by tag, featured status, and text query', async () => {
    const tagRes = await fetch(`${baseUrl}/api/projects?tag=Express`);
    assert.equal(tagRes.status, 200);
    const tagBody = await tagRes.json();
    assert.ok(tagBody.items.length >= 1);
    assert.ok(
      tagBody.items.every((p) => p.stack.some((s) => s.toLowerCase() === 'express'))
    );

    const queryRes = await fetch(`${baseUrl}/api/projects?q=worker`);
    assert.equal(queryRes.status, 200);
    const queryBody = await queryRes.json();
    assert.ok(queryBody.items.some((p) => p.slug === 'streamline-queue'));

    const featuredRes = await fetch(`${baseUrl}/api/projects?featured=true`);
    assert.equal(featuredRes.status, 200);
    const featuredBody = await featuredRes.json();
    assert.ok(featuredBody.items.every((p) => p.featured === true));
  });

  it('returns single project by slug and 404 for unknown slug or API route', async () => {
    const foundRes = await fetch(`${baseUrl}/api/projects/pulse-gateway`);
    assert.equal(foundRes.status, 200);
    const found = await foundRes.json();
    assert.equal(found.title, 'Pulse API Gateway');

    const missingProject = await fetch(`${baseUrl}/api/projects/non-existent`);
    assert.equal(missingProject.status, 404);
    const missingBody = await missingProject.json();
    assert.equal(missingBody.error, 'Project not found');

    const unknownRoute = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(unknownRoute.status, 404);
  });

  it('returns renderable project details when architecture notes or metrics are malformed', async (t) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-details-'));
    t.after(() => fs.rm(dir, { recursive: true, force: true }));
    const file = path.join(dir, 'profile.json');
    const valid = {
      slug: 'valid', title: 'Valid project', architecture: ['Small services'],
      metrics: [{ label: 'Errors', value: 0 }, { label: 'Latency', value: '20 ms' }],
    };
    await fs.writeFile(file, JSON.stringify({
      identity: { name: 'Example Developer' },
      projects: [
        { slug: 'draft', title: 'Draft', architecture: 'Not a list', metrics: { label: 'Invalid' } },
        { slug: 'partial', title: 'Partial', architecture: ['Useful note', null, {}, ' '],
          metrics: [null, {}, { label: ' ', value: 'bad' }, { label: 'Broken', value: {} },
            { label: 'Users', value: 0 }, { label: 'Time', value: 'Fast' }] },
        valid,
      ],
    }));
    const fixture = createApp({ store: createProfileStore(file), serveStatic: false }).listen(0, '127.0.0.1');
    t.after(() => new Promise((resolve, reject) => fixture.close((err) => err ? reject(err) : resolve())));
    await new Promise((resolve) => fixture.once('listening', resolve));
    const url = `http://127.0.0.1:${fixture.address().port}/api`;
    const expected = [
      { architecture: [], metrics: [] },
      { architecture: ['Useful note'], metrics: [{ label: 'Users', value: 0 }, { label: 'Time', value: 'Fast' }] },
      { architecture: valid.architecture, metrics: valid.metrics },
    ];
    const details = ({ architecture, metrics }) => ({ architecture, metrics });
    for (const [index, slug] of ['draft', 'partial', 'valid'].entries()) {
      const res = await fetch(`${url}/projects/${slug}`);
      assert.equal(res.status, 200);
      assert.deepEqual(details(await res.json()), expected[index]);
    }
    const bundle = await fetch(`${url}/bundle`).then((res) => res.json());
    assert.deepEqual(bundle.projects.map(details), expected);
    const list = await fetch(`${url}/projects`).then((res) => res.json());
    assert.deepEqual(list.items.map(details), expected);
  });

  it('keeps valid overview highlights visible when other cards are malformed', async (t) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-highlights-'));
    t.after(() => fs.rm(dir, { recursive: true, force: true }));
    const file = path.join(dir, 'profile.json');
    const valid = { id: 'projects', label: 'Projects', value: '4', detail: 'Completed' };
    const zero = { id: 'errors', label: 'Errors', value: 0, detail: '' };
    await fs.writeFile(file, JSON.stringify({
      identity: { name: 'Example Developer' },
      highlights: [
        null, 'draft', {}, { id: 'blank', label: ' ', value: '1' },
        { id: 'bad', label: 'Invalid', value: {} },
        { id: 'missing', label: 'Missing value' },
        { id: 'errors', label: 'Errors', value: 0, detail: {} },
        valid,
      ],
    }));
    const fixture = createApp({ store: createProfileStore(file), serveStatic: false }).listen(0, '127.0.0.1');
    t.after(() => new Promise((resolve, reject) => fixture.close((err) => err ? reject(err) : resolve())));
    await new Promise((resolve) => fixture.once('listening', resolve));
    const url = `http://127.0.0.1:${fixture.address().port}/api`;
    for (const endpoint of ['bundle', 'profile']) {
      const res = await fetch(`${url}/${endpoint}`);
      assert.equal(res.status, 200);
      assert.deepEqual((await res.json()).highlights, [zero, valid]);
    }
  });

  it('filters skills by category and lists experience entries', async () => {
    const skillsRes = await fetch(`${baseUrl}/api/skills?category=backend`);
    assert.equal(skillsRes.status, 200);
    const skillsBody = await skillsRes.json();
    assert.ok(skillsBody.items.length >= 2);
    assert.ok(skillsBody.items.every((s) => s.category === 'backend'));

    const expRes = await fetch(`${baseUrl}/api/experience`);
    assert.equal(expRes.status, 200);
    const expBody = await expRes.json();
    assert.ok(expBody.items.length >= 2);
  });

  it('reloads profile.json automatically when file changes on disk', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'geo-profile-test-'));
    const tempProfilePath = path.join(tmpDir, 'profile.json');

    await fs.writeFile(
      tempProfilePath,
      JSON.stringify({
        identity: { name: 'Initial Name', role: 'Dev' },
        projects: [],
        skills: [],
        experience: [],
      })
    );

    const store = createProfileStore(tempProfilePath);
    const first = await store.getProfileSummary();
    assert.equal(first.identity.name, 'Initial Name');

    // Ensure mtime differs cleanly across filesystems.
    await new Promise((r) => setTimeout(r, 25));
    await fs.writeFile(
      tempProfilePath,
      JSON.stringify({
        identity: { name: 'Updated Geo', role: 'Staff Engineer' },
        projects: [],
        skills: [],
        experience: [],
      })
    );

    const second = await store.getProfileSummary();
    assert.equal(second.identity.name, 'Updated Geo');

    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('serves built React SPA HTML in production mode alongside API routes', async () => {
    const tmpDist = await fs.mkdtemp(path.join(os.tmpdir(), 'geo-dist-test-'));
    await fs.writeFile(
      path.join(tmpDist, 'index.html'),
      '<!doctype html><html lang="en"><head><meta name="color-scheme" content="light dark"></head><body><div id="root"></div></body></html>'
    );

    const prodApp = createApp({ clientDistDir: tmpDist, serveStatic: true });
    let prodServer;
    let prodUrl;
    await new Promise((resolve) => {
      prodServer = prodApp.listen(0, '127.0.0.1', () => {
        prodUrl = `http://127.0.0.1:${prodServer.address().port}`;
        resolve();
      });
    });

    try {
      const htmlRes = await fetch(`${prodUrl}/`);
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      assert.match(html, /<meta name="color-scheme" content="light dark">/);
      assert.match(html, /<div id="root"><\/div>/);

      const spaFallbackRes = await fetch(`${prodUrl}/projects/pulse-gateway`);
      assert.equal(spaFallbackRes.status, 200);

      const apiRes = await fetch(`${prodUrl}/api/health`);
      assert.equal(apiRes.status, 200);
    } finally {
      await new Promise((resolve, reject) => {
        prodServer.close((err) => (err ? reject(err) : resolve()));
      });
      await fs.rm(tmpDist, { recursive: true, force: true });
    }
  });
});
