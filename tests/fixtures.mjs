// Builds fake Claude logs for made-up people, runs the real compile.mjs on them, and checks every stat
// against answers known in advance. Also writes each result (plus sample words) to tests/out/ for the page tests.
//   node tests/fixtures.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tests', 'out'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// ---------- the people ----------
// days: [isoDate, prompts]; hours: pick list; everything else drives the expected stats
const range = (from, n, step = 1) => Array.from({ length: n }, (_, i) => { const d = new Date(from + 'T12:00:00'); d.setDate(d.getDate() + i * step); return key(d); });
const PEOPLE = [
  { id: 'tiny', name: 'Tiny', days: [['2026-11-02', 5], ['2026-11-03', 4], ['2026-11-20', 3]], hours: [14, 15, 16],
    models: { 'claude-haiku-5-5': 1 }, tools: { Read: 1 }, toolsPerReply: 0.3, tokensPerReply: 4e5, chats: [['say hello to claude code', 7], ['tidy my notes', 5]],
    interrupts: 0, please: 2, thanks: 3 },
  { id: 'owl', name: 'Nyx', days: range('2026-01-01', 340, 1).map(d => [d, 55]), hours: [0, 1, 2, 3, 4, 22, 23, 21],
    models: { 'claude-opus-5-5': 6, 'claude-opus-5': 2, 'claude-sonnet-5-5': 1 }, tools: { Bash: 5, Edit: 3, Read: 2, Grep: 1, mcp__playwright__browser_click: 1 },
    toolsPerReply: 2, tokensPerReply: 9.5e6, chats: [['refactor the entire monorepo build system so that every package compiles in under a minute on CI', 2400], ['night shift', 900], ['fix flaky tests again', 300]],
    interrupts: 410, please: 0, thanks: 0, latest: '04:59' },
  { id: 'weekender', name: 'Sam', days: range('2026-03-07', 30, 7).flatMap(d => { const s = new Date(d + 'T12:00:00'); s.setDate(s.getDate() + 1); return [[d, 18], [key(s), 9]]; }), hours: [9, 10, 11, 13],
    models: { 'claude-sonnet-5': 5, 'claude-fable-5-2': 1 }, tools: { PowerShell: 6, Write: 2, WebFetch: 1 }, toolsPerReply: 1, tokensPerReply: 3e7,
    chats: [['garden planner', 120], ['budget sheet', 40], ['photo sorter', 25]], interrupts: 12, please: 30, thanks: 25, fillerEvery: 9 },
  { id: 'unicode', name: '김하늘', days: range('2026-12-01', 10, 1).map(d => [d, 12]), hours: [10, 11, 12],
    models: { 'claude-opus-5-5': 1 }, tools: { Edit: 2, Bash: 1 }, toolsPerReply: 1, tokensPerReply: 1e6,
    chats: [['증보산림경제 번역 파이프라인 🚀 with a very long title that goes on and on', 140], ['Ünïcödé & <weird> "quotes"', 30], ['😀😀😀', 10]],
    interrupts: 3, please: 1, thanks: 1, folder: 'C:/Users/x/OneDrive/문서/My Project' },
];

// ---------- write fake logs and remember the truth ----------
function build(p) {
  const dir = path.join(OUT, 'home-' + p.id), claude = path.join(dir, '.claude'), proj = path.join(claude, 'projects', 'p1');
  fs.mkdirSync(proj, { recursive: true });
  const truth = { prompts: 0, days: new Set(), hours: Array(24).fill(0), replies: 0, tokens: 0, tools: {}, models: {}, interrupts: p.interrupts, please: p.please, thanks: p.thanks, latest: null, fillers: {} };
  const chats = p.chats.map(([title, turns], i) => ({ title, turns, sid: `s${i}`, lines: [], first: null, left: turns }));
  let promptIdx = 0, msg = 0;
  const all = []; for (const [day, n] of p.days) for (let k = 0; k < n; k++) all.push(day);
  // spread prompts over chats in proportion to their turn counts; any extras go to a filler chat
  const pool = chats.flatMap(c => Array(c.turns).fill(c));
  const filler = { title: 'misc', sid: 'sx', lines: [], first: null, turns: 0 };
  all.forEach((day, i) => {
    const c = pool[i] || filler; if (c === filler) filler.turns++;
    const h = p.hours[i % p.hours.length], m = i % 60;
    const t = new Date(`${day}T${pad(h)}:${pad(m)}:00`);
    const hh = t.getHours(), mm = t.getMinutes();                    // as the computer sees it (clock changes can shift a time)
    truth.prompts++; truth.days.add(key(t)); truth.hours[hh]++; c.count = (c.count || 0) + 1;
    if (hh < 5) { const s = `${pad(hh)}:${pad(mm)}`; if (!truth.latest || s > truth.latest) truth.latest = s; }
    if (!c.first) c.first = t;
    const words = [];
    if (promptIdx < p.please) words.push('please'); if (promptIdx < p.thanks) words.push('thanks');
    promptIdx++;
    const fw = p.fillerEvery && i % p.fillerEvery === 0 ? (i % (2 * p.fillerEvery) ? ' uh, ' : ' umm... ') : '';
    if (fw) { const k = fw.includes('uh') ? 'uh' : 'um'; truth.fillers[k] = (truth.fillers[k] || 0) + 1; }
    const decoy = p.fillerEvery && i % 7 === 0 ? ' catch (err) { throw err; } `err.message` "uh" key=6UM64 umbrella' : '';
    c.lines.push({ type: 'user', sessionId: c.sid, cwd: p.folder || 'C:/work/app', timestamp: t.toISOString(), origin: { kind: 'human' }, promptSource: 'sdk', message: { role: 'user', content: `do the thing ${i} ${words.join(' ')}${fw}${decoy}` } });
    // one reply, logged as two lines (as Claude Code does): usage repeated, tool_use only on the second line
    const model = Object.entries(p.models)[i % Object.keys(p.models).length][0];
    const usage = { input_tokens: 10, output_tokens: 90, cache_creation_input_tokens: 0, cache_read_input_tokens: p.tokensPerReply - 100 };
    const nTools = rnd() < p.toolsPerReply % 1 ? Math.ceil(p.toolsPerReply) : Math.floor(p.toolsPerReply);
    const toolNames = Object.entries(p.tools).flatMap(([n, w]) => Array(w).fill(n));
    const uses = Array.from({ length: nTools }, (_, k) => { const name = toolNames[(i + k) % toolNames.length]; truth.tools[name.split('__').pop()] = (truth.tools[name.split('__').pop()] || 0) + 1;
      return { type: 'tool_use', id: `tu${msg}_${k}`, name, input: /Bash|PowerShell/.test(name) ? { command: 'git status && npm test' } : {} }; });
    const base = { type: 'assistant', sessionId: c.sid, requestId: `r${msg}`, timestamp: t.toISOString() };
    c.lines.push({ ...base, message: { id: `m${msg}`, model, usage, content: [{ type: 'text', text: 'ok' }] } });
    c.lines.push({ ...base, message: { id: `m${msg}`, model, usage, content: uses } });
    truth.replies++; truth.tokens += p.tokensPerReply; truth.models[model] = (truth.models[model] || 0) + 1; msg++;
  });
  // interrupts, and noise the script must ignore (tool results, reminders, a subagent prompt)
  const c0 = chats[0]; const t0 = c0.first.toISOString();
  for (let k = 0; k < p.interrupts; k++) c0.lines.push({ type: 'user', sessionId: c0.sid, timestamp: t0, message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user]' }] } });
  c0.lines.push({ type: 'user', sessionId: c0.sid, timestamp: t0, message: { role: 'user', content: [{ type: 'tool_result', content: 'x' }] } });
  c0.lines.push({ type: 'user', sessionId: c0.sid, timestamp: t0, message: { role: 'user', content: '<system-reminder>ignore me</system-reminder>' } });
  c0.lines.push({ type: 'user', sessionId: c0.sid, isSidechain: true, timestamp: t0, message: { role: 'user', content: 'subagent prompt' } });
  for (const c of [...chats, filler]) {
    if (!c.lines.length) continue;
    c.lines.unshift({ type: 'ai-title', sessionId: c.sid, aiTitle: c.title });
    fs.writeFileSync(path.join(proj, c.sid + '.jsonl'), c.lines.map(l => JSON.stringify(l)).join('\n') + '\n');
  }
  truth.chats = [...chats, filler].filter(c => c.count).map(c => ({ title: c.title, turns: c.count }));
  return { dir, claude, truth };
}

// ---------- run and compare ----------
let failures = 0;
const expect = (p, what, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failures++; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}: ${JSON.stringify(got)}${ok ? '' : ` (expected ${JSON.stringify(want)})`}`); };
const WORDS = p => ({ persona: ['Test', 'Person', p.id.slice(0, 10)], personaBlurb: `${p.name} ran ${p.id}. A line that is long enough to wrap onto a second line of the blurb. Ships anyway.`.slice(0, 120),
  cards: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [pad(i + 1), { headline: 'a headline at the limit of the box '.padEnd(46, 'x'), comment: i === 3 ? 'owl: 18 chars max' : 'a comment at the limit '.padEnd(40, 'y'), ...(i === 7 || i === 9 ? { warning: 'a warning at the limit '.padEnd(41, 'z') } : {}) }])) });

for (const p of PEOPLE) {
  console.log(`\n${p.id}:`);
  const { dir, claude, truth } = build(p);
  const out = path.join(OUT, `${p.id}.json`);
  const env = { ...process.env, CLAUDE_CONFIG_DIR: claude, LOCALAPPDATA: path.join(dir, 'none'), APPDATA: path.join(dir, 'none'), USERPROFILE: dir, HOME: dir };
  execFileSync(process.execPath, [path.join(ROOT, 'plugin/scripts/compile.mjs'), '--year', '2026', '--out', out], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  const s = JSON.parse(fs.readFileSync(out, 'utf8')).stats;
  expect(p, 'prompts', s.prompts, truth.prompts);
  expect(p, 'active days', s.activeDays, truth.days.size);
  expect(p, 'hours', s.hours, truth.hours);
  expect(p, 'replies (deduped)', s.replies, truth.replies);
  expect(p, 'tokens', s.tokens.total, truth.tokens);
  expect(p, 'tool calls', s.toolCalls, Object.values(truth.tools).reduce((a, b) => a + b, 0));
  expect(p, 'top tool', s.tools[0]?.name, Object.entries(truth.tools).sort((a, b) => b[1] - a[1])[0]?.[0]);
  expect(p, 'models', Object.fromEntries(s.models.map(m => [m.id, m.replies])), truth.models);
  expect(p, 'interrupts / please / thanks', [s.interrupts, s.please, s.thanks], [truth.interrupts, truth.please, truth.thanks]);
  expect(p, 'latest night', s.latestNight, truth.latest);
  expect(p, 'fillers', s.fillers.words, Object.fromEntries(Object.entries(truth.fillers).sort((x, y) => y[1] - x[1])));
  expect(p, 'chats', s.chats.map(c => [c.title, c.turns]).sort(), truth.chats.map(c => [c.title, c.turns]).sort());
  const d = JSON.parse(fs.readFileSync(out, 'utf8')); d.name = p.name; d.words = WORDS(p);
  fs.writeFileSync(out, JSON.stringify(d, null, 1));
  execFileSync(process.execPath, [path.join(ROOT, 'plugin/scripts/compile.mjs'), '--check', out], { stdio: 'pipe' });
}
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll stats match.');
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(PEOPLE.map(p => p.id)));
process.exit(failures ? 1 : 0);
