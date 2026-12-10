import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  autocompleteCommand,
  evaluateTerminalCommand,
} from '../src/utils/terminalEngine.js';

const SAMPLE_BUNDLE = {
  identity: {
    name: 'Geo',
    handle: 'geo',
    promptHost: 'portfolio',
    role: 'Full-Stack JavaScript Developer',
    headline: 'Building resilient APIs and accessible UI.',
    location: 'Remote',
    timezone: 'UTC',
    availability: { label: 'Open to build' },
    summary: ['Writes clean JS.'],
    configSnippet: {
      shell: 'geo-sh',
      runtime: 'Node + React',
      primaryStack: ['React', 'Node.js'],
    },
    links: {
      email: 'hello@geo.dev',
      github: 'https://github.com/geo-dev',
    },
  },
  projects: [
    {
      slug: 'pulse-gateway',
      title: 'Pulse API Gateway',
      year: '2026',
      featured: true,
      stack: ['Node.js', 'Express'],
    },
    {
      slug: 'querycraft-studio',
      title: 'QueryCraft API Studio',
      year: '2025',
      featured: false,
      stack: ['React', 'Node.js'],
    },
  ],
  skills: [
    { name: 'Node.js', category: 'backend', level: 'Primary', summary: 'APIs' },
    { name: 'React', category: 'frontend', level: 'Primary', summary: 'UI' },
  ],
  experience: [
    {
      commit: 'a94f2c1',
      ref: 'HEAD -> main',
      role: 'Full-Stack Dev',
      organization: 'Open Source',
      period: '2025 — Present',
      summary: 'Built apps.',
    },
  ],
};

describe('terminalEngine', () => {
  it('evaluates whoami and neofetch commands', () => {
    const whoami = evaluateTerminalCommand('whoami', { bundle: SAMPLE_BUNDLE });
    assert.equal(whoami.kind, 'output');
    assert.match(whoami.lines[0], /geo@portfolio/);

    const neofetch = evaluateTerminalCommand('neofetch', { bundle: SAMPLE_BUNDLE });
    assert.equal(neofetch.kind, 'output');
    assert.ok(neofetch.lines.some((line) => line.includes('Full-Stack JavaScript Developer')));
  });

  it('lists featured projects and triggers project modal actions', () => {
    const featured = evaluateTerminalCommand('ls projects --featured', {
      bundle: SAMPLE_BUNDLE,
    });
    assert.equal(featured.kind, 'output');
    assert.ok(featured.lines.some((line) => line.includes('pulse-gateway')));
    assert.ok(!featured.lines.some((line) => line.includes('querycraft-studio')));

    const openValid = evaluateTerminalCommand('open pulse-gateway', {
      bundle: SAMPLE_BUNDLE,
    });
    assert.equal(openValid.kind, 'action');
    assert.deepEqual(openValid.action, {
      type: 'openProject',
      slug: 'pulse-gateway',
    });

    const openInvalid = evaluateTerminalCommand('open unknown', {
      bundle: SAMPLE_BUNDLE,
    });
    assert.equal(openInvalid.tone, 'error');
  });

  it('handles theme switching, async health flag, and autocomplete', () => {
    const themeRes = evaluateTerminalCommand('theme dark', { bundle: SAMPLE_BUNDLE });
    assert.equal(themeRes.kind, 'action');
    assert.deepEqual(themeRes.action, { type: 'setTheme', theme: 'dark' });

    const healthRes = evaluateTerminalCommand('api health', { bundle: SAMPLE_BUNDLE });
    assert.equal(healthRes.kind, 'async-health');

    assert.equal(autocompleteCommand('who', SAMPLE_BUNDLE.projects), 'whoami');
    assert.equal(
      autocompleteCommand('open pul', SAMPLE_BUNDLE.projects),
      'open pulse-gateway'
    );
  });
});
