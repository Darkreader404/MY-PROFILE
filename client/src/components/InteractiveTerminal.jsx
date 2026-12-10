import { useEffect, useId, useRef, useState } from 'react';
import {
  autocompleteCommand,
  evaluateTerminalCommand,
} from '../utils/terminalEngine.js';

const QUICK_COMMANDS = [
  'whoami',
  'ls projects',
  'skills backend',
  'api health',
  'git log',
  'help',
  'clear',
];

export function InteractiveTerminal({
  bundle,
  inputRef,
  onOpenProject,
  onSetTheme,
  onPingHealth,
}) {
  const inputId = useId();
  const scrollRef = useRef(null);
  const nextEntryId = useRef(2);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState(['whoami', 'ls projects']);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [entries, setEntries] = useState([
    {
      id: 1,
      command: 'whoami',
      tone: 'info',
      lines: [
        'Welcome to geo-sh v1.0 — interactive Node.js + React profile shell.',
        'Click any quick command above or type `help`, `ls projects`, or `api health`.',
      ],
    },
  ]);

  const handle = bundle?.identity?.handle || 'geo';
  const host = bundle?.identity?.promptHost || 'portfolio';
  const projects = bundle?.projects || [];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries]);

  const appendEntry = (entry) => {
    const id = nextEntryId.current++;
    setEntries((prev) => [...prev, { id, ...entry }]);
  };

  const runCommand = async (rawCommand) => {
    const trimmed = String(rawCommand || '').trim();
    if (!trimmed) return;

    setHistory((prev) => [trimmed, ...prev.filter((item) => item !== trimmed)].slice(0, 25));
    setHistoryCursor(-1);
    setInput('');

    const result = evaluateTerminalCommand(trimmed, { bundle });

    if (result.kind === 'clear') {
      setEntries([]);
      return;
    }

    if (result.kind === 'async-health') {
      try {
        const telemetry = await onPingHealth();
        appendEntry({
          command: trimmed,
          tone: 'success',
          lines: [
            `HTTP 200 OK · ${telemetry.latencyMs} ms`,
            `Service  : ${telemetry.service}`,
            `Node.js  : ${telemetry.nodeVersion} (${telemetry.platform}/${telemetry.arch})`,
            `Uptime   : ${telemetry.uptimeSeconds}s | RSS: ${telemetry.memoryRssMb} MB`,
          ],
        });
      } catch (err) {
        appendEntry({
          command: trimmed,
          tone: 'error',
          lines: [`Failed to reach /api/health: ${err.message}`],
        });
      }
      return;
    }

    if (result.kind === 'action') {
      if (result.action?.type === 'openProject') {
        onOpenProject(result.action.slug);
      } else if (result.action?.type === 'setTheme') {
        onSetTheme(result.action.theme);
      }
    }

    appendEntry({
      command: trimmed,
      tone: result.tone || 'info',
      lines: result.lines || [],
      suggestedSlugs: result.suggestedSlugs || [],
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    runCommand(input);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      setInput((prev) => autocompleteCommand(prev, projects));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (history.length === 0) return;
      const nextIndex = Math.min(historyCursor + 1, history.length - 1);
      setHistoryCursor(nextIndex);
      setInput(history[nextIndex]);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyCursor <= 0) {
        setHistoryCursor(-1);
        setInput('');
      } else {
        const nextIndex = historyCursor - 1;
        setHistoryCursor(nextIndex);
        setInput(history[nextIndex]);
      }
    }
  };

  const handleBodyClick = (event) => {
    if (event.target.closest('button, a, input')) return;
    if (window.getSelection()?.toString()) return;
    inputRef.current?.focus();
  };

  return (
    <div className="terminal-window" aria-label="Interactive developer terminal">
      <div className="terminal-titlebar">
        <div className="terminal-dots" aria-hidden="true">
          <span className="term-dot term-dot--red" />
          <span className="term-dot term-dot--amber" />
          <span className="term-dot term-dot--green" />
        </div>
        <span className="terminal-caption">{handle}@{host}: ~/profile (geo-sh)</span>
        <span className="terminal-caption">Tab to complete</span>
      </div>

      <div className="terminal-quickbar" aria-label="Quick terminal commands">
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            className="quick-cmd"
            onClick={() => runCommand(cmd)}
          >
            $ {cmd}
          </button>
        ))}
      </div>

      <div
        ref={scrollRef}
        className="terminal-body"
        aria-live="polite"
        onClick={handleBodyClick}
      >
        {entries.length === 0 ? (
          <p className="term-output">Terminal cleared. Type `help` or click a quick command.</p>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="term-entry">
              <div className="term-cmd-line">
                <span className="term-prompt">{handle}@{host}:~$</span>
                <span>{entry.command}</span>
              </div>
              <pre className={`term-output term-output--${entry.tone}`}>
                {entry.lines.join('\n')}
              </pre>
              {entry.suggestedSlugs?.length > 0 && (
                <div className="term-action-row">
                  {entry.suggestedSlugs.map((slug) => (
                    <button
                      key={slug}
                      type="button"
                      className="term-inline-btn"
                      onClick={() => runCommand(`open ${slug}`)}
                    >
                      open {slug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <form className="terminal-input-row" onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="visually-hidden">
          Terminal command input
        </label>
        <span className="term-prompt" aria-hidden="true">
          {handle}@{host}:~$
        </span>
        <input
          id={inputId}
          ref={inputRef}
          type="text"
          className="terminal-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a command (help, open pulse-gateway, api health)..."
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="quick-cmd">
          Run
        </button>
      </form>
    </div>
  );
}
