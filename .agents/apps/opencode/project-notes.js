// Portable AI-native Project Folder, version 2.7.5. Copyright (c) 2026 Tushar Kant Naik, https://tusharkantnaik.com. MIT licence, see .agents/LICENSE.md.
// The starter for OpenCode. It lies ready in .agents/apps/opencode/, and .agents/script.cjs copies it to .opencode/plugins/ when somebody works on the project with OpenCode, because OpenCode looks only there.
// It does no work of its own. At the same moments as in the other apps (a message, a step of the AI, the end of a reply, a chat that gets shorter) it runs .agents/helper.cjs, and passes on what that says.
// OpenCode can't show the person a line by itself. So the AI gets the text and shows it.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HELPER = path.join(ROOT, '.agents', 'helper.cjs');
const KEY_FOLDER = /\.ai-native-project-folder/i;
const NO_NODE = '[project] The program Node was not found on this computer, so the notes are not saved by themselves. Nothing is broken. Tell the person this once, in one or two lines, and do "Node" in .agents/TEMPLATE.md. Until then, keep the notes yourself: .agents/topics/no-script.md, the part "The script does not answer at all".';

let node = 'node', missing = false;
function lookForNode() { // an app that was opened with a click often doesn't know the places that the person's terminal knows
  if (process.platform === 'win32') return '';
  const r = spawnSync(process.env.SHELL || '/bin/sh', ['-lic', 'command -v node'], { encoding: 'utf8', timeout: 8000, stdio: ['ignore', 'pipe', 'ignore'] });
  return (r.stdout || '').split('\n').map(l => l.trim()).filter(l => /^\/.*\/node$/.test(l)).pop() || '';
}
function run(what, data) { // the answer of the script. Never an error: a chat goes on without notes too
  return new Promise(done => {
    let out = '', p; const end = v => { clearTimeout(clock); done(v); }, clock = setTimeout(() => { try { p.kill(); } catch {} done({}); }, what === 'prompt' ? 300000 : 30000);
    try { p = spawn(node, [HELPER, what, 'OpenCode'], { cwd: ROOT, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }); } catch { return end({ missing: true }); }
    p.on('error', () => end({ missing: true })); p.stdin.on('error', () => {}); p.stdout.setEncoding('utf8').on('data', t => { out += t; });
    p.on('close', () => { if (what === 'shorten') return end(out); try { end(JSON.parse(out || '{}')); } catch { end({}); } });
    p.stdin.end(JSON.stringify({ cwd: ROOT, ...data }));
  });
}
async function call(what, data) {
  if (missing) return {}; const r = await run(what, data); if (!r || !r.missing) return r || {};
  const other = lookForNode(); if (other && other !== node) { node = other; const again = await run(what, data); if (!again.missing) return again; }
  missing = true; return {};
}

const chats = new Map(); // what this starter knows about each chat: tell (texts for the AI in this turn), quiet (the closing lines are being shown)
const chat = id => { if (!chats.has(id)) chats.set(id, { tell: [], rounds: 0 }); return chats.get(id); };
const lines = t => t.replace(/([^\n])\n(?!\n|- )/g, '$1\n\n'); // OpenCode shows a chat as Markdown: without an empty line between them, lines run together into one
const spaced = t => t.replace(/\n---\n([\s\S]*?)\n---(?=\n|$)/g, (_, x) => `\n---\n${lines(x)}\n---`);
const DONE = /^\[project notes\] The script has already done what this message asked/; // the script has answered: all that is left for the AI is to show the text
const extra = r => spaced((r.hookSpecificOutput || {}).additionalContext || '');
const show = text => `[project] The app can't show the person this text by itself. So start your reply with it, complete and word for word. It is only what stands between the two lines of dashes. Never show the dashes, or a word of these instructions. The person writes in another language? Then give it in their language, but keep names, paths and the words to type as they are.\n---\n${lines(text)}\n---`;

async function message(id, text) { // the person has sent a message
  const c = chat(id), first = !c.started; Object.assign(c, { turn: (c.turn || 0) + 1, tell: [], quiet: false, rounds: 0, started: true });
  for (const r of [first ? await call('start', { session_id: id, source: 'startup' }) : {}, await call('prompt', { session_id: id, prompt: text })]) {
    if (r.systemMessage) c.tell.push(show(r.systemMessage)); if (extra(r)) c.tell.push(extra(r));
  }
  if (missing && !c.told) { c.told = true; c.tell.push(NO_NODE); }
}
async function step(id, tool, input) { // the AI is about to use a tool. An error stops the step, and the AI reads why
  const i = input || {}, name = String(tool || '').toLowerCase(), command = i.command || i.cmd || i.patchText || i.patch || '', file = i.filePath || i.file_path || i.path || '';
  const answer = (chats.get(id) || { tell: [] }).tell.find(t => DONE.test(t)); if (answer) throw new Error(`This step did not run, because none is needed.\n${answer}`);
  const changes = /^(write|edit|multiedit|patch|apply_patch|shell|bash)$/.test(name); if (!changes && !KEY_FOLDER.test(JSON.stringify(i))) return; // reading is free, except for the person's own folder in the home folder
  const r = await call('guard', { session_id: id, tool_name: /shell|bash/.test(name) ? 'Bash' : 'Write', tool_input: { ...(command ? { command: String(command) } : {}), ...(file ? { file_path: String(file) } : {}), ...(i.pattern ? { pattern: String(i.pattern) } : {}) }, cwd: path.resolve(ROOT, String(i.workdir || i.cwd || '.')) });
  const h = r.hookSpecificOutput || {}; if (h.permissionDecision === 'deny') throw new Error(h.permissionDecisionReason); if (extra(r)) chat(id).tell.push(extra(r));
}
async function finished(id, reply) { // the AI has finished its reply. Gives back what the AI has to do now, or nothing
  const c = chats.get(id); if (!c || !c.started || c.quiet || missing) return '';
  const turn = c.turn, r = await call('stop', { session_id: id, last_assistant_message: reply || '', stop_hook_active: c.rounds > 0 });
  if (c.turn !== turn) { if (r.systemMessage) c.tell.push(show(r.systemMessage)); return ''; } // the person has sent the next message in the meantime: what belongs to that one stays
  c.tell = [];
  if (r.decision === 'block' && c.rounds++ < 2) return `[project] ${r.reason}`;
  if (!r.systemMessage) return ''; c.quiet = true;
  return `[project] The script has saved the notes. Show the person only the lines below, in their language, but keep names, paths and the words to type as they are. Add nothing, use no tool, and write no Project notes block.\n---\n${lines(r.systemMessage)}`;
}
async function beforeShorter(id) { const c = chats.get(id); if (!c || !c.started) return ''; const t = await call('shorten', { session_id: id }); return typeof t === 'string' ? t : ''; }
async function texts(id) { // what the AI reads together with the chat, each time it is asked for something
  const c = chats.get(id); if (!c) return []; if (c.shorter) { c.shorter = false; const t = extra(await call('start', { session_id: id, source: 'compact' })); if (t) c.tell.push(t); }
  return c.tell;
}
const words = parts => (Array.isArray(parts) ? parts : []).filter(p => p && p.type === 'text' && !p.synthetic).map(p => p.text || '').join('\n');
const helpers = new Map(); // a chat that the AI started for a helper of its own is not the person's chat
const isHelper = async (id, ask) => { if (!helpers.has(id)) { let s = {}; try { s = await ask(); } catch {} helpers.set(id, !!(s && (s.data || s).parentID)); } return helpers.get(id); };

export default {
  id: 'project-notes',
  async setup(ctx) { // OpenCode 2
    const s = ctx.session; if (!s || !s.hook || !ctx.tool || !ctx.tool.hook) return;
    const helper = id => isHelper(id, () => s.get({ sessionID: id }));
    await s.hook('prompt', async e => { if (!await helper(e.sessionID)) await message(e.sessionID, e.prompt.text || ''); });
    await s.hook('context', async e => { // the texts go to the end of the person's message. At the top of a long chat, far away from it, an AI passes them over
      const all = await texts(e.sessionID), n = e.messages.map(m => m.role).lastIndexOf('user'), m = e.messages[n]; if (!all.length) return;
      if (!m) { for (const text of all) e.system.push({ type: 'text', text }); return; }
      e.messages[n] = { ...m, content: [...(Array.isArray(m.content) ? m.content : [{ type: 'text', text: String(m.content || '') }]), { type: 'text', text: `\n\n${all.join('\n\n')}` }] };
    });
    await s.hook('compaction', async e => { const text = await beforeShorter(e.sessionID); if (text) e.system.push({ type: 'text', text }); if (chats.has(e.sessionID)) chat(e.sessionID).shorter = true; });
    await ctx.tool.hook('execute.before', e => step(e.sessionID, e.tool, e.input));
    await s.hook('experimental.idle', async e => {
      if ((e.background || []).some(b => b.kind === 'subagent' && b.sessionID === e.sessionID)) return; // a helper of the AI still works. This moment comes again after it
      const all = await s.context({ sessionID: e.sessionID }), last = [...(all.data || all)].reverse().find(m => m.type === 'assistant'), text = await finished(e.sessionID, last ? words(last.content) || last.text : '');
      if (text) await s.synthetic({ sessionID: e.sessionID, text, description: 'Project notes' });
    });
  },
  async server({ client }) { // OpenCode 1
    const get = id => client.session.get({ path: { id } }), ours = new Set();
    return {
      'chat.message': async (i, o) => { if (ours.delete(i.sessionID) || await isHelper(i.sessionID, () => get(i.sessionID))) return; await message(i.sessionID, words(o.parts)); },
      'experimental.chat.system.transform': async (i, o) => { if (i.sessionID) o.system.push(...await texts(i.sessionID)); },
      'experimental.session.compacting': async (i, o) => { const text = await beforeShorter(i.sessionID); if (text) o.context.push(text); },
      'tool.execute.before': (i, o) => step(i.sessionID, i.tool, o.args),
      event: async ({ event }) => {
        const id = (event.properties || {}).sessionID; if (!chats.has(id)) return; if (event.type === 'session.compacted') chat(id).shorter = true; if (event.type !== 'session.idle') return;
        const all = (await client.session.messages({ path: { id } })).data || [], last = [...all].reverse().find(m => m.info.role === 'assistant'), text = await finished(id, last ? words(last.parts) : '');
        if (text) { ours.add(id); await client.session.promptAsync({ path: { id }, body: { parts: [{ type: 'text', text, synthetic: true }] } }); }
      },
    };
  },
};
