export const TERMINAL_COMMANDS = [
  'help',
  'whoami',
  'neofetch',
  'ls projects',
  'open',
  'skills',
  'git log',
  'api health',
  'contact',
  'theme',
  'clear',
];

/**
 * Autocompletes command names or project slugs for `open <slug>`.
 *
 * @param {string} input
 * @param {Array<{ slug: string }>} [projects]
 * @returns {string}
 */
export function autocompleteCommand(input, projects = []) {
  const trimmed = input.trimStart();
  if (!trimmed) return input;

  if (trimmed.startsWith('open ')) {
    const partialSlug = trimmed.slice(5).trim().toLowerCase();
    const match = projects.find((project) =>
      project.slug.toLowerCase().startsWith(partialSlug)
    );
    return match ? `open ${match.slug}` : input;
  }

  const lower = trimmed.toLowerCase();
  const cmdMatch = TERMINAL_COMMANDS.find((cmd) => cmd.startsWith(lower));
  return cmdMatch || input;
}

/**
 * Evaluates a synchronous shell command against the loaded profile bundle.
 * Async network commands (e.g. `api health`) are flagged for the caller to run.
 *
 * @param {string} rawInput
 * @param {{ bundle: any }} context
 */
export function evaluateTerminalCommand(rawInput, { bundle } = {}) {
  const input = String(rawInput || '').trim();
  if (!input) {
    return { kind: 'noop', lines: [] };
  }

  const [head, ...rest] = input.split(/\s+/);
  const cmd = head.toLowerCase();
  const args = rest;
  const fullLower = input.toLowerCase();

  if (cmd === 'clear' || cmd === 'cls') {
    return { kind: 'clear', lines: [] };
  }

  if (cmd === 'help' || cmd === '?') {
    return {
      kind: 'output',
      tone: 'info',
      lines: [
        'Available commands:',
        '  whoami                  Show identity, role, and availability',
        '  neofetch                Print system-style developer summary',
        '  ls projects [--featured] List portfolio builds and slugs',
        '  open <slug>             Open a project case study modal',
        '  skills [category]       Filter stack (core|frontend|backend|data|tooling)',
        '  git log                 Inspect experience commit timeline',
        '  api health              Ping live Node.js /api/health endpoint',
        '  theme <dark|light|system> Switch color scheme',
        '  contact                 Print social and email links',
        '  clear                   Clear terminal buffer',
      ],
    };
  }

  if (!bundle || !bundle.identity) {
    return {
      kind: 'output',
      tone: 'warn',
      lines: ['Profile data is still loading from the Node.js API. Try again in a moment.'],
    };
  }

  const { identity, projects = [], skills = [], experience = [] } = bundle;

  if (cmd === 'whoami') {
    return {
      kind: 'output',
      tone: 'success',
      lines: [
        `${identity.handle}@${identity.promptHost || 'portfolio'} — ${identity.name}`,
        `Role:         ${identity.role}`,
        `Status:       ${identity.availability?.label || 'Available'}`,
        `Location:     ${identity.location} (${identity.timezone || 'UTC'})`,
        `Headline:     ${identity.headline}`,
      ],
    };
  }

  if (cmd === 'neofetch' || fullLower === 'cat about.md') {
    const stackList = (identity.configSnippet?.primaryStack || []).join(', ');
    return {
      kind: 'output',
      tone: 'info',
      lines: [
        `  ╭──────────────────────────────────────────╮`,
        `  │  ${identity.name.padEnd(10)} @ ${(identity.promptHost || 'portfolio').padEnd(26)}│`,
        `  ├──────────────────────────────────────────┤`,
        `  │  Role     : ${identity.role}`,
        `  │  Shell    : ${identity.configSnippet?.shell || 'geo-sh v1.0'}`,
        `  │  Runtime  : ${identity.configSnippet?.runtime || 'Node.js + React'}`,
        `  │  Stack    : ${stackList}`,
        `  │  Projects : ${projects.length} builds | ${skills.length} skills`,
        `  ╰──────────────────────────────────────────╯`,
        ...(identity.summary || []),
      ],
    };
  }

  if (fullLower.startsWith('ls projects') || cmd === 'projects') {
    const featuredOnly = args.includes('--featured') || args.includes('-f');
    const filtered = featuredOnly
      ? projects.filter((project) => project.featured)
      : projects;

    if (filtered.length === 0) {
      return {
        kind: 'output',
        tone: 'warn',
        lines: ['No matching projects found.'],
      };
    }

    const lines = filtered.map(
      (project) =>
        `• ${project.slug.padEnd(19)} [${project.year}] ${project.title} (${project.stack.slice(0, 3).join(', ')})`
    );
    lines.push('', 'Tip: run `open <slug>` (e.g. `open pulse-gateway`) to inspect architecture details.');

    return {
      kind: 'output',
      tone: 'success',
      lines,
      suggestedSlugs: filtered.slice(0, 3).map((project) => project.slug),
    };
  }

  if (cmd === 'open') {
    const slug = (args[0] || '').toLowerCase();
    if (!slug) {
      return {
        kind: 'output',
        tone: 'warn',
        lines: [
          'Usage: open <project-slug>',
          `Available slugs: ${projects.map((p) => p.slug).join(', ')}`,
        ],
      };
    }

    const match = projects.find((project) => project.slug.toLowerCase() === slug);
    if (!match) {
      return {
        kind: 'output',
        tone: 'error',
        lines: [
          `Project "${slug}" not found.`,
          `Try one of: ${projects.map((p) => p.slug).join(', ')}`,
        ],
      };
    }

    return {
      kind: 'action',
      tone: 'success',
      lines: [`Opening case study dialog for "${match.title}"...`],
      action: { type: 'openProject', slug: match.slug },
    };
  }

  if (cmd === 'skills' || fullLower === 'cat stack.json') {
    const category = cmd === 'skills' && args[0] ? args[0].toLowerCase() : 'all';
    const matching =
      category === 'all'
        ? skills
        : skills.filter((skill) => String(skill.category).toLowerCase() === category);

    if (matching.length === 0) {
      return {
        kind: 'output',
        tone: 'warn',
        lines: [
          `No skills found in category "${category}".`,
          'Try: skills core | frontend | backend | data | tooling',
        ],
      };
    }

    return {
      kind: 'output',
      tone: 'info',
      lines: matching.map(
        (skill) =>
          `[${skill.category.padEnd(8)}] ${skill.name.padEnd(22)} (${skill.level}) — ${skill.summary}`
      ),
    };
  }

  if (fullLower === 'git log' || cmd === 'experience') {
    return {
      kind: 'output',
      tone: 'info',
      lines: experience.flatMap((entry) => [
        `* ${entry.commit} (${entry.ref}) ${entry.role} @ ${entry.organization} [${entry.period}]`,
        `  ${entry.summary}`,
      ]),
    };
  }

  if (cmd === 'contact') {
    const links = identity.links || {};
    return {
      kind: 'output',
      tone: 'success',
      lines: [
        `Email   : ${links.email || 'hello@geo.dev'}`,
        `GitHub  : ${links.github || '—'}`,
        `LinkedIn: ${links.linkedin || '—'}`,
        `Website : ${links.website || '—'}`,
      ],
    };
  }

  if (cmd === 'theme') {
    const target = (args[0] || '').toLowerCase();
    if (!['dark', 'light', 'system'].includes(target)) {
      return {
        kind: 'output',
        tone: 'warn',
        lines: ['Usage: theme <dark|light|system>'],
      };
    }
    return {
      kind: 'action',
      tone: 'success',
      lines: [`Color scheme set to "${target}".`],
      action: { type: 'setTheme', theme: target },
    };
  }

  if (fullLower === 'api health' || fullLower === 'curl /api/health') {
    return { kind: 'async-health' };
  }

  return {
    kind: 'output',
    tone: 'error',
    lines: [`geo-sh: command not found: ${input}`, 'Type `help` to list available commands.'],
  };
}
