#!/usr/bin/env node
// Compiled: reads your local Claude logs and writes compiled.json (schema compiled/1).
// Nothing leaves your computer. Totals are minimums: old transcripts auto-delete.
//
//   node compile.mjs [--year 2026] [--out compiled.json]   write stats + print a fact sheet for Claude
//   node compile.mjs --check compiled.json                  check the words Claude wrote against the limits
//   node compile.mjs --open compiled.json                   make compiled.html next to it and open it (all offline)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const HOME = os.homedir();
const LIMITS = { headline: 46, comment: 40, warning: 41, personaLine: 10, personaLines: 3, blurb: 120, comment04: 18 };
// widths, not characters: Korean, Chinese, Japanese and emoji render about 1.7x as wide as Latin letters
const WIDE = /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]|[\u{1F000}-\u{1FAFF}]|[\u{20000}-\u{3FFFD}]/u;
const width = s => [...String(s)].reduce((a, c) => a + (WIDE.test(c) ? 1.7 : 1), 0);


const YEAR = +arg('--year', new Date().getFullYear());
const OUT = arg('--out', 'compiled.json');

/* ---------- helpers ---------- */
const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;   // local time on purpose
const inYear = d => d && !isNaN(d) && d.getFullYear() === YEAR;
function walk(dir, test, out = []) {
  let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, test, out); else if (test(p)) out.push(p); }
  return out;
}
const readLines = f => { try { return fs.readFileSync(f, 'utf8').split('\n'); } catch { return []; } };
const readJSON = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const exists = p => { try { fs.accessSync(p); return true; } catch { return false; } };
const glob1 = (base, sub) => { try { return fs.readdirSync(base).map(n => path.join(base, n, sub)).filter(exists); } catch { return []; } };
if (argv.includes('--check')) process.exit(check(arg('--check')));
if (argv.includes('--open')) process.exit(openCards(arg('--open')));

/* ---------- where things live ---------- */
const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(HOME, '.claude');
const LOCAL = process.env.LOCALAPPDATA || '';
const APPDATA = process.env.APPDATA || '';
const MAC_SUPPORT = path.join(HOME, 'Library', 'Application Support');
const desktopLogDirs = [
  LOCAL && path.join(LOCAL, 'Claude', 'logs'), ...(LOCAL ? glob1(path.join(LOCAL, 'Claude-Data'), 'logs') : []),
  path.join(HOME, 'Library', 'Logs', 'Claude'), ...glob1(path.join(MAC_SUPPORT, 'Claude-Data'), 'logs'),   // macOS: verify
  path.join(HOME, '.config', 'Claude', 'logs'),
].filter(p => p && exists(p));
const desktopDataDirs = [
  ...(LOCAL ? glob1(path.join(LOCAL, 'Claude-Data'), '') : []), APPDATA && path.join(APPDATA, 'Claude'),
  ...glob1(path.join(MAC_SUPPORT, 'Claude-Data'), ''), path.join(MAC_SUPPORT, 'Claude'),              // macOS: verify
].filter(p => p && exists(p));

/* ---------- 1. Claude Code transcripts ---------- */
const tPrompts = [];                 // Date of every human prompt
const sessions = new Map();          // sessionId -> {title, prompts, cwd, first}
const seen = new Set(), seenTools = new Set(), workDays = new Set();
const tokens = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 };
const tools = new Map(), shell = new Map(), models = new Map();
let replies = 0, interrupts = 0, please = 0, thanks = 0;
const fillers = new Map();
// "uh", "um", "er" and friends, said in your own words: not inside code, quotes, identifiers or pasted keys.
// A filler stands alone: start of message or a space before it; a space, punctuation or "..." after it.
const FILLER = /(?<=^|\s)(u+h+m*|u+m+|e+r+m+|e+r+|h+m+)(?=$|\s|[,!?…]|\.(?:\.|\s|$))/gi;
const ownWords = t => t.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ').replace(/(["“‘'])[^"”’'\n]{0,40}?\1/g, ' ');
const fillerKey = w => { w = w.toLowerCase(); return /^u+h+$/.test(w) ? 'uh' : /^u+h+m+$|^u+m+$/.test(w) ? 'um' : /^e+r+m+$/.test(w) ? 'erm' : /^e+r+$/.test(w) ? 'er' : 'hmm'; };
const files = walk(path.join(CLAUDE_DIR, 'projects'), p => p.endsWith('.jsonl'));

const textOf = c => typeof c === 'string' ? c : Array.isArray(c) ? c.filter(x => x.type === 'text').map(x => x.text).join(' ') : '';
const toolName = n => { const short = n.includes('__') ? n.split('__').pop() : n; return short.replace(/_tool$/, ''); };
const toolKind = n => /^(Bash|PowerShell)$/.test(n) ? 'shell'
  : /^(Read|Edit|Write|MultiEdit|NotebookEdit|Glob|Grep|LS)$/.test(n) ? 'files'
  : /^(WebSearch|WebFetch|web_fetch|web_search)$/i.test(n) ? 'web'
  : /browser|navigate|computer|javascript|read_page|find|form_input|screenshot|tabs_|click|playwright|chrome/i.test(n) ? 'browser'
  : /^(TodoWrite|update_plan|ExitPlanMode|EnterPlanMode|Task|Agent)$/.test(n) ? 'plan' : 'other';
function countShell(cmd) {
  for (const seg of String(cmd).split('\n')[0].split(/&&|\|\||;/)) {
    const words = seg.trim().split(/\s+/).filter(w => !/^\w+=/.test(w));
    let w = (words[0] || '').replace(/^["'(]+/, '').split(/[\\/]/).pop().toLowerCase().replace(/\.exe$/, '');
    if (!w || /^(cd|echo|set|export|then|do|done|fi|if|else|for|while|true|false|\$|#.*|\{|\}|\(|\))$/.test(w) || !/^[a-z][\w.+-]*$/.test(w)) continue;
    shell.set(w, (shell.get(w) || 0) + 1);
  }
}

for (const f of files) {
  for (const line of readLines(f)) {
    if (!line) continue; let r; try { r = JSON.parse(line); } catch { continue; }
    const sid = r.sessionId; const s = sid && (sessions.get(sid) || sessions.set(sid, { title: '', prompts: 0, cwd: '', first: null }).get(sid));
    if (r.type === 'custom-title' && s) s.title = r.customTitle || s.title, s.custom = true;
    else if (r.type === 'ai-title' && s && !s.custom) s.title = r.aiTitle || s.title;
    else if (r.type === 'summary' && s && !s.title) s.title = r.summary;
    if (r.cwd && s && !s.cwd) s.cwd = r.cwd;
    const ts = r.timestamp ? new Date(r.timestamp) : null;
    if ((r.type === 'file-history-delta' || r.type === 'file-history-snapshot') && inYear(ts || new Date(r.snapshot?.timestamp))) workDays.add(dayKey(ts || new Date(r.snapshot.timestamp)));
    if (r.type === 'assistant' && r.message) {
      if (!inYear(ts)) continue;
      for (const c of Array.isArray(r.message.content) ? r.message.content : []) {
        if (c.type !== 'tool_use' || !c.name || seenTools.has(c.id)) continue; seenTools.add(c.id); const n = toolName(c.name);
        tools.set(n, (tools.get(n) || 0) + 1);
        if (/^(Bash|PowerShell)$/.test(c.name) && c.input?.command) countShell(c.input.command);
      }
      const key = (r.message.id || r.uuid) + ':' + (r.requestId || '');
      if (seen.has(key)) continue; seen.add(key);                       // one reply is logged as several lines
      const u = r.message.usage || {};
      tokens.input += u.input_tokens || 0; tokens.output += u.output_tokens || 0;
      tokens.cacheWrite += u.cache_creation_input_tokens || 0; tokens.cacheRead += u.cache_read_input_tokens || 0;
      const m = r.message.model; if (m && !m.startsWith('<')) { models.set(m, (models.get(m) || 0) + 1); replies++; }
    } else if (r.type === 'user' && r.message && !r.isSidechain && !r.isMeta) {
      const c = r.message.content;
      if (Array.isArray(c) && c.some(x => x.type === 'tool_result')) continue;
      if (r.promptSource === 'system' || /notification/.test(r.origin?.kind || '')) continue;
      const t = textOf(c).trim(); if (!t || !inYear(ts)) continue;
      if (t.startsWith('[Request interrupted by user')) { interrupts++; continue; }
      if (t.startsWith('<')) continue;                                  // slash-command echoes, reminders, notifications
      tPrompts.push(ts);
      if (/\b(please|pls|plz)\b/i.test(t)) please++;
      if (/\b(thanks|thank you|thank u|thx|ty|cheers|ta)\b/i.test(t)) thanks++;
      for (const m of ownWords(t).matchAll(FILLER)) { const k = fillerKey(m[1]); fillers.set(k, (fillers.get(k) || 0) + 1); }
      if (s) { s.prompts++; if (!s.first || ts < s.first) s.first = ts; }
    }
  }
}

/* ---------- 2. Claude desktop app: prompt log + session list ---------- */
const logPrompts = [], logBySession = new Map(), logSeen = new Set();
const LOG_RE = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) \[info\] (?:LocalSessions|LocalAgentModeSessions)\.sendMessage: sessionId=(local_[\w-]+)/;
for (const dir of desktopLogDirs) for (const f of walk(dir, p => /main\d*\.log$/.test(p))) for (const line of readLines(f)) {
  const m = LOG_RE.exec(line); if (!m) continue;
  const key = m[1] + m[2] + m[3]; if (logSeen.has(key)) continue; logSeen.add(key);
  const d = new Date(`${m[1]}T${m[2]}`);                                 // the log is already in local time
  if (!inYear(d)) continue;
  logPrompts.push(d); logBySession.set(m[3], (logBySession.get(m[3]) || 0) + 1);
}
const chats = new Map();             // key -> {title, turns, project, created}
const projectOf = (cwd, agent) => {
  if (agent) return 'cowork';
  if (!cwd) return 'other';
  const norm = cwd.replace(/[\\/]+$/, '');
  if (path.resolve(norm).toLowerCase() === path.resolve(HOME).toLowerCase()) return 'home';
  return path.basename(norm).toLowerCase().replace(/\s+/g, '-').slice(0, 24) || 'other';
};
for (const base of desktopDataDirs) {
  for (const [sub, agent] of [['claude-code-sessions', false], ['local-agent-mode-sessions', true]]) {
    for (const f of walk(path.join(base, sub), p => /local_[\w-]+\.json$/.test(p))) {
      const j = readJSON(f); if (!j) continue;
      // read only what the cards need: never prompts, emails or system prompts
      for (const t of [j.createdAt, j.lastActivityAt]) { const d = t ? new Date(t) : null; if (inYear(d)) workDays.add(dayKey(d)); }
      const created = j.createdAt ? new Date(j.createdAt) : null; if (!inYear(created)) continue;
      const id = j.sessionId || path.basename(f, '.json');
      const t = j.cliSessionId && sessions.get(j.cliSessionId);
      const turns = Math.max(j.completedTurns || 0, logBySession.get(id) || 0, t ? t.prompts : 0);
      if (t) t.claimed = true;
      const folder = agent ? (j.userSelectedFolders?.[0] || '') : (j.originCwd || j.cwd);
      chats.set(id, { title: j.title || 'untitled chat', turns, project: projectOf(folder, agent), created: dayKey(created) });
    }
  }
}
for (const [sid, s] of sessions) {
  if (s.claimed || !s.prompts || !s.first) continue;
  chats.set(sid, { title: s.title || 'untitled chat', turns: s.prompts, project: projectOf(s.cwd, false), created: dayKey(s.first) });
}

/* ---------- 3. file-history: days you worked even when the transcript is gone ---------- */
const fhDays = workDays;
// the CLI's own prompt history (survives transcript clean-up)
const hPrompts = [];
for (const line of readLines(path.join(CLAUDE_DIR, 'history.jsonl'))) {
  if (!line) continue; let r; try { r = JSON.parse(line); } catch { continue; }
  const d = new Date(r.timestamp); const t = String(r.display || '').trim();
  if (inYear(d) && t && !t.startsWith('/')) hPrompts.push(d);
}

/* ---------- merge: for each day, trust whichever source saw more prompts ---------- */
const byDay = list => { const m = new Map(); for (const d of list) { const k = dayKey(d); (m.get(k) || m.set(k, []).get(k)).push(d); } return m; };
const tDays = byDay(tPrompts), lDays = byDay(logPrompts), hDays = byDay(hPrompts);
const allDays = new Set([...tDays.keys(), ...lDays.keys(), ...hDays.keys(), ...fhDays]);
const promptsPerDay = {}; const hours = Array(24).fill(0); const weekHour = Array.from({ length: 7 }, () => Array(24).fill(0));
let latestNight = null;
for (const k of [...allDays].sort()) {
  const use = [tDays.get(k) || [], lDays.get(k) || [], hDays.get(k) || []].reduce((x, y) => y.length > x.length ? y : x);
  promptsPerDay[k] = use.length;
  for (const d of use) {
    const h = d.getHours(); hours[h]++; weekHour[(d.getDay() + 6) % 7][h]++;
    if (h < 5) { const t = `${pad(h)}:${pad(d.getMinutes())}`; if (!latestNight || t > latestNight) latestNight = t; }
  }
}
const days = Object.keys(promptsPerDay).sort();
if (!days.length) { console.error(`No Claude activity found for ${YEAR}. Looked in ${path.join(CLAUDE_DIR, 'projects')} and the Claude desktop app's logs.`); process.exit(1); }
const prompts = Object.values(promptsPerDay).reduce((a, b) => a + b, 0);

// streaks and breaks
const DAY = 864e5, t0 = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8));
const iso = t => new Date(t).toISOString().slice(0, 10);
let best = { days: 1, from: days[0], to: days[0] }, run = 1, brk = { days: 0, from: null, to: null };
for (let i = 1; i < days.length; i++) {
  const gap = (t0(days[i]) - t0(days[i - 1])) / DAY;
  if (gap === 1) { run++; if (run > best.days) best = { days: run, from: days[i - run + 1], to: days[i] }; } else run = 1;
  if (gap - 1 > brk.days) brk = { days: gap - 1, from: iso(t0(days[i - 1]) + DAY), to: iso(t0(days[i]) - DAY) };
}

const total = tokens.input + tokens.output + tokens.cacheWrite + tokens.cacheRead;
const weightClass = total < 10e9 ? 'Baby Vibecoder' : total < 100e9 ? 'Agent Handler' : 'Agentic God';
const sortDesc = m => [...m.entries()].sort((a, b) => b[1] - a[1]);
const out = {
  schema: 'compiled/1', year: YEAR, generatedAt: new Date().toISOString(),
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  range: { from: days[0], to: days[days.length - 1] },
  stats: {
    activeDays: days.length, bestStreak: best, longestBreak: brk, promptsPerDay, hours, weekHour, prompts, replies,
    tokens: { ...tokens, total }, toolCalls: [...tools.values()].reduce((a, b) => a + b, 0),
    tools: sortDesc(tools).slice(0, 12).map(([name, count]) => ({ name, count, kind: toolKind(name) })),
    shell: sortDesc(shell).slice(0, 5).map(([command, count]) => ({ command, count })),
    models: sortDesc(models).map(([id, replies]) => ({ id, replies })),
    chats: [...chats.values()].filter(c => c.turns > 0).sort((a, b) => a.created.localeCompare(b.created)),
    interrupts, please, thanks, latestNight, weightClass,
    fillers: { total: [...fillers.values()].reduce((a, b) => a + b, 0), words: Object.fromEntries(sortDesc(fillers)) },
  },
  words: { persona: [], personaBlurb: '', cards: {} },
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));

/* ---------- fact sheet for Claude (stdout) ---------- */
const MONTHS_LONG = b => { const f = ['January','February','March','April','May','June','July','August','September','October','November','December']; const a = +b.from.slice(5, 7) - 1, z = +b.to.slice(5, 7) - 1; return a === z ? `all in ${f[a]}` : `mostly ${f[((t0(b.to) + t0(b.from)) / 2 - t0(b.from.slice(0, 7) + '-01')) / DAY > 31 ? z : a]}, ${f[a]}–${f[z]}`; };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const months = {}; for (const [k, v] of Object.entries(promptsPerDay)) months[k.slice(5, 7)] = (months[k.slice(5, 7)] || 0) + v;
const pm = Object.entries(months).sort((a, b) => b[1] - a[1])[0];
const busiest = Object.entries(promptsPerDay).sort((a, b) => b[1] - a[1])[0];
const dayTot = weekHour.map(r => r.reduce((a, b) => a + b, 0)), pd = dayTot.indexOf(Math.max(...dayTot));
const ph = hours.indexOf(Math.max(...hours)), dayShare = Math.round(hours.slice(9, 18).reduce((a, b) => a + b, 0) / (prompts || 1) * 100);
const fmtB = v => v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : (v / 1e6).toFixed(1) + 'M';
const longest = out.stats.chats.slice().sort((a, b) => b.turns - a.turns)[0];
const active = m => Object.keys(promptsPerDay).filter(k => k.slice(5, 7) === m).length;
console.log(`Wrote ${OUT}. Facts for the words (every number below is real; use only these):
- range: ${days[0]} to ${days[days.length - 1]} · ${days.length} active days
- best streak: ${best.days} days, ${best.from} to ${best.to}
- longest break: ${brk.days} days off, ${brk.from} to ${brk.to} (${brk.from && brk.to ? MONTHS_LONG(brk) : ''}; a separate time from the streak unless the dates touch)
- prompts: ${prompts} · replies: ${replies} · busiest day: ${busiest[0]} (${busiest[1]} prompts)
- peak month: ${MONTHS[+pm[0] - 1]} (${pm[1]} prompts, ${active(pm[0])} active days) · months: ${Object.entries(months).map(([m, v]) => MONTHS[+m - 1] + ' ' + v).join(', ')}
- by weekday: ${DN.map((d, i) => d + ' ' + dayTot[i]).join(', ')} · busiest weekday: ${DN[pd]}
- peak hour: ${pad(ph)}:00 · ${dayShare}% between 9am and 6pm · latest night prompt: ${latestNight || 'none after midnight'}
- tool calls: ${out.stats.toolCalls} · top: ${out.stats.tools.slice(0, 5).map(t => `${t.name} ${t.count}`).join(', ')} · shell: ${out.stats.shell.map(s => `${s.command} ${s.count}`).join(', ') || 'none'}
- models: ${out.stats.models.length} · top: ${out.stats.models.slice(0, 3).map(m => `${m.id} ${m.replies}`).join(', ')}
- chats: ${out.stats.chats.length} · longest: "${longest?.title}" (${longest?.turns} turns, ${longest?.project})
- tokens: ${fmtB(total)} total · ${Math.round(tokens.cacheRead / (total || 1) * 100)}% cache re-reads · weight class: ${weightClass}
- interrupts: ${interrupts} · please: ${please} · thank-yous: ${thanks} · fillers (uh/um/er/hmm): ${out.stats.fillers.total}${out.stats.fillers.total ? ' (' + Object.entries(out.stats.fillers.words).map(([w, n]) => `${w} ${n}`).join(', ') + ')' : ''}
Chat titles that will appear on cards (08: longest chats; 09: your year as a git log). Ask before sharing:
${shownTitles().map(t => '  - ' + t).join('\n') || '  (none)'}
Sources: ${files.length} transcripts, ${desktopLogDirs.length} desktop log folders, ${chats.size} sessions. All totals are minimums (old transcripts auto-delete).`);

function shownTitles() {
  const c = out.stats.chats, byTurns = c.slice().sort((a, b) => b.turns - a.turns).slice(0, 8);
  let log = c.filter(x => x.created); if (log.length > 16) { const step = (log.length - 1) / 15; log = Array.from({ length: 16 }, (_, i) => log[Math.round(i * step)]); }
  return [...new Set([...byTurns, ...log].map(x => `"${x.title}" (${x.project})`))];
}

/* ---------- --check ---------- */
function check(file) {
  const d = readJSON(file); if (!d) { console.error(`Can't read ${file}.`); return 1; }
  const errs = [], w = d.words || {};
  if (d.schema !== 'compiled/1') errs.push('schema must be "compiled/1"');
  const p = w.persona || [];
  if (!p.length) errs.push('words.persona is empty');
  if (p.length > LIMITS.personaLines) errs.push(`words.persona has ${p.length} lines (max ${LIMITS.personaLines})`);
  p.forEach((l, i) => width(l) > LIMITS.personaLine && errs.push(`words.persona[${i}] "${l}" is too wide (${width(l)} of ${LIMITS.personaLine})`));
  if (!w.personaBlurb) errs.push('words.personaBlurb is empty');
  else if (width(w.personaBlurb) > LIMITS.blurb) errs.push(`words.personaBlurb is too long (${width(w.personaBlurb)} of ${LIMITS.blurb})`);
  for (let i = 1; i <= 12; i++) {
    const n = pad(i), c = (w.cards || {})[n];
    if (!c?.headline) { errs.push(`words.cards.${n}.headline is missing`); continue; }
    for (const k of ['headline', 'comment', 'warning']) { const max = n === '04' && k === 'comment' ? LIMITS.comment04 : LIMITS[k]; if (c[k] && width(c[k]) > max) errs.push(`words.cards.${n}.${k} is too long (${width(c[k])} of ${max}): "${c[k]}"`); }
    if (c.warning && !['08', '10'].includes(n)) errs.push(`words.cards.${n}.warning: warnings are only allowed on cards 08 and 10`);
  }
  if (errs.length) { console.log('Fix these, then run --check again:\n- ' + errs.join('\n- ')); return 2; }
  console.log('All words fit. Next: node compile.mjs --open ' + file);
  return 0;
}

/* ---------- --open: a one-file copy of the page with the data inside, opened from disk ---------- */
function openCards(file) {
  const d = readJSON(file); if (!d) { console.error(`Can't read ${file}.`); return 1; }
  const here = path.dirname(fileURLToPath(import.meta.url));
  let tpl; try { tpl = fs.readFileSync(path.join(here, '..', 'page', 'compiled.template.html'), 'utf8'); } catch { console.error('The page template is missing from the plugin. Reinstall the plugin.'); return 1; }
  const json = JSON.stringify(d).replace(/</g, '\\u003c');          // nothing in the data can close the <script>
  const out = path.join(path.dirname(path.resolve(file)), 'compiled.html');
  fs.writeFileSync(out, tpl.replace('__COMPILED_DATA__', () => json));
  if (argv.includes('--no-browser')) { console.log(`Wrote ${out}.`); return 0; }
  const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', `"${out}"`]] : process.platform === 'darwin' ? ['open', [out]] : ['xdg-open', [out]];
  try { spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore', windowsVerbatimArguments: process.platform === 'win32' }).unref(); } catch {}
  console.log(`Opened ${out} in your browser. It runs entirely from this file: nothing is uploaded.`);
  return 0;
}
