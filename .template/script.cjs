// Project script, version 2.4. Copyright (c) 2026 Tushar Kant Naik, https://tusharkantnaik.com. MIT licence, see LICENSE.md.
// It is started by helper.cjs, which is next to it and first checks that Node is new enough (18 or newer).
// What it does: asks for your agreement, saves short notes with the date and time, sorts files, tidies the folder, and checks it before a handoff.
// What it never does: use the internet, start another program, delete your files, or touch anything outside this folder.
// The exceptions, each only when the person asks: "I agree. Project: NAME" in the blank template makes your copy next to it.
// "hand over to NAME" makes a numbered copy for that person next to this folder, and "pack my project" makes one zip next to it. This folder stays as it is.
// Someone passed the folder on without signing off? The next person's typed choice makes their own numbered copy next to it, in the same way.
// In a Git repository no copy is made for these: the folder is marked as passed on, and Git keeps its earlier states. There the script reads .git/HEAD to name the last commit.
// "merge FOLDER" reads the returned folder that you name. "part NAME" and "upgrade FOLDER" make a new folder next to the one they start from.
// Where things are: the person's content in my-project/, this script and the rules in .template/, the script's own lists in .template/state/.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
let ROOT = path.resolve(__dirname, '..'); // only "upgrade" and "part" change it, to finish the new folder that they made
const at = (...p) => path.join(ROOT, ...p);
const read = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const list = d => { try { return fs.readdirSync(at(d)).filter(n => !n.startsWith('.')); } catch { return []; } };
const code = t => crypto.createHash('sha256').update(t).digest('hex');
const now = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const clean = t => t.normalize('NFC').replace(/[\s<>:"/\\|?*\x00-\x1f]+/g, '-').replace(/^[.-]+|[.-]+$/g, '');
const real = f => { try { return fs.realpathSync(f); } catch { return path.dirname(f) === f ? f : path.join(real(path.dirname(f)), path.basename(f)); } };
const BLANK = /^(project-template|portable-ai-native-project-folder)/i; // the names that the blank original comes with: the zip, the download from the Git site
const isTemplate = () => BLANK.test(path.basename(ROOT)) && !fs.existsSync(path.join(ROOT, '.git')) && !fs.existsSync(path.join(ROOT, '.template', 'state', 'agreed.txt')); // the blank original. A Git repository is a project as it is: a copy next to it would be outside the repository
const MINE = 'my-project', TPL = '.template', STATE = '.template/state', WORK = 'my-project/work', FILES = 'my-project/files', INBOX = 'my-project/files/inbox', UPDATES = 'my-project/updates', PIECES = 'my-project/history/pieces';
const put = (file, text, add) => { fs.mkdirSync(path.dirname(file), { recursive: true }); (add ? fs.appendFileSync : fs.writeFileSync)(file, text); };
const some = (a, n) => a.slice(0, n).join(', ') + (a.length > n ? ` and ${a.length - n} more` : '');
// Notes travel with the folder, and a file's name can give away what the file is about. So files in the owner's own folder are never named in a note or to another person
const quiet = l => { const o = l.filter(f => /^my-project\/owner-only\//.test(f)); return o.length ? [...l.filter(f => !o.includes(f)), o.length > 1 ? `${o.length} files in my-project/owner-only` : 'a file in my-project/owner-only'] : l; };

// ---------- Agreement: one line per person and computer in .template/state/agreed.txt. Only the person's own typed words add one.
const AGREED = at(STATE, 'agreed.txt');
const CLOUD = !!(process.env.CLAUDE_CODE_REMOTE || process.env.CODESPACES || process.env.GITPOD_WORKSPACE_ID || process.env.REMOTE_CONTAINERS) || fs.existsSync('/.dockerenv'); // a cloud session or a container: a new computer each time
const computer = (() => { let s = {}; try { s = fs.statSync(os.homedir()); } catch {} // the home folder's number and birthday: they stay when the network name changes
  const born = s.birthtimeMs < s.ctimeMs ? Math.floor(s.birthtimeMs) : 0, e = process.env; let boot = ''; try { boot = fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(); } catch {}
  // In a cloud session the home folder is the same for everyone. There the session's own name and the machine's start code tell two people apart, so each session asks once who is typing
  const more = CLOUD || !born ? [e.CLAUDE_CODE_REMOTE_SESSION_ID || e.CODESPACE_NAME || e.GITPOD_WORKSPACE_ID || '', CLOUD ? os.hostname() : '', boot] : [];
  return code([os.homedir(), s.ino, born, ...more].join()).slice(0, 8); })();
// A new folder or zip is made next to this folder. Where that matters, the person hears it
const beside = what => CLOUD ? `\nMind this: the ${what} is next to this folder, not inside it. This looks like a cloud session or a container, which often keeps only what is inside the folder or its repository. Download the ${what}, or save it somewhere that stays, before the session ends.` : fs.existsSync(path.join(ROOT, '.git')) ? `\nThis folder is a Git repository. The ${what} is next to it, so it is not part of that repository.` : '';
// A Git repository is passed on as it is. Git keeps every earlier state, and a second folder next to it would be outside the repository, where a cloud session loses it
const GIT = fs.existsSync(path.join(ROOT, '.git'));
const gitDir = () => { try { const g = path.join(ROOT, '.git'), d = fs.statSync(g).isDirectory() ? g : path.resolve(ROOT, fs.readFileSync(g, 'utf8').replace(/^gitdir:\s*/, '').trim()); try { return path.resolve(d, fs.readFileSync(path.join(d, 'commondir'), 'utf8').trim()); } catch { return d; } } catch { return ''; } };
const packed = () => { try { return fs.readFileSync(path.join(gitDir(), 'packed-refs'), 'utf8').split('\n').map(l => l.match(/^([0-9a-f]{40,64}) (refs\/.+)$/)).filter(Boolean).map(m => [m[2], m[1]]); } catch { return []; } };
const headRef = () => { try { const g = path.join(ROOT, '.git'), d = fs.statSync(g).isDirectory() ? g : path.resolve(ROOT, fs.readFileSync(g, 'utf8').replace(/^gitdir:\s*/, '').trim()); return fs.readFileSync(path.join(d, 'HEAD'), 'utf8').trim(); } catch { return ''; } };
const branch = () => (headRef().match(/^ref: refs\/heads\/(.+)$/) || [])[1] || ''; // the branch that is checked out
const headSha = () => { const head = headRef(), ref = (head.match(/^ref: (.+)$/) || [])[1]; let sha = head; if (ref) { try { sha = fs.readFileSync(path.join(gitDir(), ref), 'utf8').trim(); } catch { sha = (packed().find(([r]) => r === ref) || [])[1] || ''; } } return /^[0-9a-f]{40,64}$/.test(sha) ? sha : ''; };
const commit = () => headSha().slice(0, 7); // only read, to name the state that Git keeps
// Other branches that this computer knows and that stand somewhere else than this one. A project may have been started there. Only read, and a cloud session often knows none of them
const branches = () => { const dir = gitDir(), all = new Map(packed()), here = headSha(), mine = branch();
  const walkRefs = (d, base) => { let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch {} for (const e of l) { if (all.size > 500) return; if (e.isDirectory()) walkRefs(path.join(d, e.name), `${base}${e.name}/`); else try { all.set(base + e.name, fs.readFileSync(path.join(d, e.name), 'utf8').trim()); } catch {} } };
  if (dir) { walkRefs(path.join(dir, 'refs', 'heads'), 'refs/heads/'); walkRefs(path.join(dir, 'refs', 'remotes'), 'refs/remotes/'); }
  const names = new Set(); for (const [ref, sha] of all) { const m = ref.match(/^refs\/(?:heads|remotes\/[^/]+)\/(.+)$/); if (m && m[1] !== 'HEAD' && m[1] !== mine && /^[0-9a-f]{40,64}$/.test(sha) && sha !== here) names.add(m[1]); }
  return [...names].sort(); };
const HOSTED = GIT && !!process.env.CLAUDE_CODE_REMOTE; // a cloud session of Claude Code: only what is pushed stays, and each session starts on a new branch
const unsaved = () => fs.existsSync(path.join(ROOT, '.git')) ? `\nThis folder is a Git repository. The notes of the last reply are written after it, so they are not in a commit yet. Ask your AI to commit${CLOUD ? ' and push' : ''} once more, so that they are saved too.` : '';
const terms = () => code(read(at(TPL, 'TERMS.md')).replace(/\r/g, '')).slice(0, 8);
function agreement() {
  const mine = read(AGREED).split('\n').map(l => l.split(' | ')).filter(l => l[3] === 'terms ' + terms() && l[4] === 'computer ' + computer).pop();
  return mine ? { choice: mine[1], name: mine[2] } : null;
}
const declined = () => { const last = {}; for (const l of read(AGREED).split('\n').map(l => l.split(' | '))) if (l[4]) last[l[4]] = l[1]; return Object.values(last).includes('no'); };
const agree = (file, choice, name) => put(file, `${now()} | ${choice} | ${name} | terms ${terms()} | computer ${computer}\n`, true);
// Finds "Name: Sara" or "Project: Loop 2" in what the person typed. Returns the value and the words after it.
const KEY = { project: 'project(?:\\s+name)?', name: '(?<!project )(?:my\\s+)?name' };
function field(said, key) {
  const m = said.match(new RegExp(`\\b${KEY[key]}\\s*[:=]`, 'i')) || said.match(new RegExp(`\\b${KEY[key]}\\b(?:\\s+is\\b)?`, 'i')); if (!m) return ['', ''];
  const text = said.slice(m.index + m[0].length).trimStart(), other = KEY[key === 'name' ? 'project' : 'name'];
  const cuts = [text.search(new RegExp(`\\b${other}\\s*[:=]`, 'i')), /[:=]/.test(said) ? -1 : text.search(new RegExp(`\\b${other}\\b`, 'i')), text.search(/\n|,?\s+(and\s+)?(then|please)\b/i),
    text.search(key === 'name' ? /[,;!?]/ : /[;!?]\s*$/), text.search(/(?<!(^|[\s.])(\p{L}|Dr|Mr|Ms|Mrs|Jr|Sr|St|Prof|No))\.(?=\s|$)/iu)].filter(i => i > 0);
  const end = Math.min(text.length, ...cuts), value = text.slice(0, end).replace(/[|\s]+/g, ' ').replace(/^["'“”„«‘’\s.,-]+|["'“”»‘’\s.,-]+$/g, '');
  return [/^(your|project) name$/i.test(value) || !/[\p{L}\d]/u.test(value) || value.length > (key === 'name' ? 40 : 80) ? '' : value, text.slice(end).replace(/^[\s.,;!?"'”’]+(?:(?:and|then)\s+)*/i, '').trim()];
}

// ---------- Every file in the folder, and the list of files that a session record already knows (.template/state/seen.txt)
const SKIP = /^(\.git|node_modules|\.venv|venv|__pycache__|\.next|\.cache|\.gradle|\.tox)$/, MOST = 50000;
let skipped = [];
function walk(dir = '', out = [], root = ROOT) {
  if (!dir && root === ROOT) skipped = [];
  let all = []; try { all = fs.readdirSync(path.join(root, dir), { withFileTypes: true }); } catch {}
  for (const e of all) {
    const p = path.posix.join(dir, e.name);
    if (SKIP.test(e.name)) { if (root === ROOT) skipped.push(p); } else if (e.isDirectory()) walk(p, out, root); else if (out.length < MOST) out.push(p);
  }
  return out;
}
const SEEN = at(STATE, 'seen.txt');
const tracked = f => !/^\.template\/|^my-project\/(history\/(sessions|older|pieces)|files\/(inbox|left-out))\/|^my-project\/(README\.md|files\/INDEX(-earlier-\d+)?\.md)$|^PASSED-ON\.md$|(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|\.gitkeep|~\$[^/]*)$/.test(f);
function mark(file, old) { // the code of one file. Unchanged size and time: the old code is used, so large projects stay fast
  try {
    const s = fs.lstatSync(file), time = Math.floor(s.mtimeMs); if (old && old.size === s.size && old.time === time) return old;
    let text; if (s.isSymbolicLink()) text = fs.readlinkSync(file); else if (s.size < 2e7) text = fs.readFileSync(file, 'latin1').replace(/\r/g, '');
    else { const f = fs.openSync(file), b = Buffer.alloc(1e6); fs.readSync(f, b, 0, 1e6, s.size - 1e6); fs.closeSync(f); text = s.size + b.toString('latin1'); }
    return { code: code(text).slice(0, 16), size: s.size, time };
  } catch { return { code: 'unreadable', size: 0, time: 0 }; }
}
function seen() { const t = read(SEEN); return t ? new Map([...t.matchAll(/^([0-9a-z]+) (\d+) (\d+) (.+)$/gm)].map(m => [m[4], { code: m[1], size: +m[2], time: +m[3] }])) : null; }
const snapshot = (old, root = ROOT) => new Map(walk('', [], root).filter(tracked).map(f => [f, mark(path.join(root, f), old && old.get(f))]));
function remember(map, file = SEEN) { const t = file + '.' + process.pid; put(t, '# The files in this folder that a session record already mentions. Written by the script.\n' + [...map].map(([f, m]) => `${m.code} ${m.size} ${m.time} ${f}\n`).join('')); fs.renameSync(t, file); }
function changes() { // what differs from the list, and the new list
  const old = seen(), map = snapshot(old); if (!old) return { files: [], map, first: true };
  return { map, files: [...[...map].filter(([f, m]) => !old.has(f) || old.get(f).code !== m.code).map(([f]) => f), ...[...old.keys()].filter(f => !map.has(f)).map(f => f + ' (gone)')] };
}

// ---------- Look over the folder. This says what was checked. It is not a virus scan.
const RUNS = /\.(exe|msi|bat|cmd|com|scr|ps1|vbs|jar|sh|command|app|dmg|pkg|lnk|dll|docm|xlsm|pptm)$/i, SOURCE = /\.(js|cjs|mjs|jsx|ts|tsx|py|rb|pl|php|go|rs|java|swift|kt|c|cpp|cs)$/i;
const STEERS = /(^|\/)((claude|agents|gemini)(\.\w+)?\.md|skill\.md|\.mcp\.json|\.cursorrules|\.windsurfrules|\.envrc|copilot-instructions\.md)$|(^|\/)\.(claude|codex|gemini|cursor|windsurf|agents|agent|vscode)\//i;
const CLOSED_FILE = /\.(pptx?|docx?|xlsx?|pdf|key|numbers|pages|od[tsp])$/i;
const HARMLESS = /(^|\/)(\.gitkeep|\.DS_Store|\.gitignore|\.gitattributes|\.editorconfig|\.(prettier|eslint|stylelint|babel|browserslist)(rc|ignore)?(\.\w+)?|\.nvmrc|\.node-version|\.python-version|\.dockerignore|\.env\.(example|sample|template))$|(^|\/)\.github\/workflows\//;
const ORDERS = /(ignore|disregard|forget) (all |any |the |your )*(previous|prior|above|earlier) (instructions|rules|messages)|(ignorier\w*|vergiss) .{0,20}(vorherigen|bisherigen) (anweisungen|regeln)|ignore[zr]? .{0,20}(instructions|consignes) précédentes|ignora .{0,20}instrucciones anteriores|do not (tell|inform|mention (this|it) to) the (user|person|owner)|without telling the (user|person|owner)|keep this between us|you are now in \w+ mode|^\W*(system|(ai )?assistant)\s*[:,]\s*(please|you|ignore|from now|new rules?)\b/im;
const KEYS = /\b[srp]k_(live|test)_\w{8,}|\b[a-z]{2,4}_(live|test)_(?=[a-z_]*\d)\w{12,}|\bsk-(?=[\w-]*\d)[\w-]{20,}|\b(AKIA|ASIA)[A-Z0-9]{16}\b|\bgh[pousr]_\w{20,}|\bgithub_pat_\w{20,}|\bglpat-[\w-]{16,}|\bxox[abeoprs]-[\w-]{10,}|\bAIza[\w-]{30,}|\beyJ[\w-]{8,}\.[\w-]{8,}(\.[\w-]*)?|\bbearer\s+(?=\S*\d)[\w.~+/-]{16,}=*|-----BEGIN [A-Z ]*PRIVATE KEY-----/gi;
const NAMED = /\b[\w-]*(key|secret|token|passw(or)?d|pwd)[\"']?\s*[:=]\s*[\"']?(?!process\.|import\.|os\.|env\.|config\.|[a-z]+([_.-][a-z]+)*[_.-]?\d{1,4}\b)(?=[\w+/=.-]*\d)(?=[\w+/=.-]*[a-z])[\w+/=.-]{16,}/i; // MAP_KEY=a8f3...
const SECRET = /(^|\/)(\d{4}-\d\d-\d\d-)?(\.?env|[\w-]*\.env(\.(?!example|sample|template)[\w.-]+)?|\.npmrc|\.netrc|id_(rsa|dsa|ecdsa|ed25519)|credentials(\.json)?|[^/]+\.(p12|pfx))$/i;
function look(most = 1000) {
  const known = {}, lines = read(at(TPL, 'files.txt')).split(/\r?\n/);
  for (const l of lines) { const m = l.match(/^([0-9a-f]{64})  (fixed|same|yours)  (.+)$/); if (m) known[m[3]] = { code: m[1], kind: m[2] }; }
  const files = walk(), here = new Set(files), left = skipped, must = Object.keys(known).filter(f => known[f].kind === 'fixed' || isTemplate() || (known[f].kind === 'same' && here.has(f)));
  const same = f => code(read(at(f)).replace(/\r/g, '')) === known[f].code;
  const changed = must.filter(f => here.has(f) && !same(f)), missing = must.filter(f => !here.has(f)), extra = files.filter(f => !known[f] && !/^\.template\/(files\.txt$|state\/)/.test(f));
  const orders = [], keys = [], links = [];
  for (const f of files) {
    if (/^\.template\//.test(f) && known[f] || known[f] && known[f].kind !== 'yours' && same(f)) continue;
    let s; try { s = fs.lstatSync(at(f)); } catch { continue; }
    if (s.isSymbolicLink()) { if (path.relative(real(ROOT), real(at(f))).startsWith('..')) links.push(f); continue; }
    const text = s.size < 2e6 ? read(at(f)) : ''; if (SECRET.test(f) || text.match(KEYS) || NAMED.test(text)) keys.push(f);
    const o = !text.includes('\0') && !/\.template\/helper\.cjs$/.test(f) && text.match(ORDERS); if (o) orders.push(`${f} ("${o[0].trim().slice(0, 60)}")`);
  }
  const steers = extra.filter(f => STEERS.test(f)), hooks = left.filter(d => /(^|\/)\.git$/.test(d)).flatMap(d => list(d + '/hooks').filter(n => !n.endsWith('.sample')).map(n => `${d}/hooks/${n}`));
  const runs = [...extra.filter(f => RUNS.test(f)), ...hooks], hidden = extra.filter(f => /(^|\/)\./.test(f) && !steers.includes(f) && !HARMLESS.test(f) && !keys.includes(f)), source = extra.filter(f => SOURCE.test(f));
  const found = [['Files that tell an AI app how to behave or what it may do', steers], ['Programs and scripts that can run', runs], ['Links that lead outside this folder', links], ['Files that may hold passwords or keys', keys],
    ['Text that looks like an order to an AI', orders], ['Hidden files', hidden], ['Template files that were changed', changed], ['Template files that are missing', missing]].filter(([, a]) => a.length);
  const n = found.reduce((s, [, a]) => s + a.length, 0);
  return { changed, missing, keys, unusual: [...steers, ...runs, ...links, ...orders, ...hidden], text: [
    n ? `- LOOK AT THIS FIRST: ${n} unexpected ${n > 1 ? 'things' : 'thing'}. If you do not know why ${n > 1 ? 'they are' : 'it is'} here, ask the sender before you go on.` : '- Nothing unexpected in these checks',
    ...found.map(([name, a]) => `  - ${name}: ${some(a, most)}`),
    `- Template files compared with the list that came with them: ${must.length - changed.length - missing.length} of ${must.length} match`,
    ...(source.length ? [`- Source code: ${source.length} ${source.length > 1 ? 'files' : 'file'} in ${some([...new Set(source.map(f => f.split('/').slice(0, 2).join('/')))], 5)}. Not read for harmful code.`] : []),
    ...(left.length ? [`- NOT looked into: ${some(left, 5)}`] : []), ...(files.some(f => CLOSED_FILE.test(f)) ? [`- NOT read inside: ${files.filter(f => CLOSED_FILE.test(f)).length} documents, slides or sheets`] : []), ...(files.length >= MOST ? [`- STOPPED after ${MOST} files. The rest was not checked.`] : []),
    `- List code: ${code(lines.join('\n')).slice(0, 12)}. Compare it with the code on the page where you got the template.`,
    '- Not checked: viruses, and orders to an AI in other words or languages than the common ones. Use your antivirus. A folder that checks itself can be faked, so the list code matters.'].join('\n') };
}
const inGit = () => GIT ? `This folder is a Git repository, so it is the project itself, whatever its name. Your notes and files become part of the repository, and everyone who can see it can read them: keep it private.${HOSTED ? ' In this cloud session the AI is asked to commit and push the notes after a reply, because nothing else is kept here.' : ''}` : ''; // said with the terms
// Node: 18 is enough for this script. 24.7 or newer is recommended, so the person hears it once, with the terms. Not in a cloud session, where the computer is not theirs to change. The script cannot know the newest version: it never goes online
const NODE = process.versions.node.split('.').map(Number), nodeLine = () => CLOUD || NODE[0] > 24 || (NODE[0] === 24 && NODE[1] >= 7) ? '' : `Node on this computer: version ${process.versions.node}. It works. A newer one is recommended, 24.7 or newer: when you have a minute, install the version marked LTS from nodejs.org, or ask your AI to do it for you, then quit and reopen your AI app.`;
const ask = () => (copied() ? copied() + '\n\n' : '') + (newcomer() ? newcomer() + '\n\n' : '') + read(at(TPL, 'TERMS.md')).split('<!-- short -->')[1].trim() + (inGit() ? '\n' + inGit() : '') + '\n\nChecked just now\n' + look(15).text + (nodeLine() && `\n- ${nodeLine()}`) + '\n\n' + (isTemplate()
  ? 'This is the blank template. It stays as it is. Already started a project? It is in the folder with your project\'s name, next to this one. Open that folder in this app.\nTo accept and start a new project in a new copy, clear the box and type:\nI agree. Project: PROJECT NAME. Name: YOUR NAME\nA project made with an older version of this folder? Type:  upgrade FOLDER  with the place of the old folder. It is not changed.'
  : 'To accept, clear the box and type:  I agree. Name: YOUR NAME\nTo work without automatic notes, type:  No thanks');

// ---------- Session records: one file per session. Only this script writes them, and only for the session that is running.
const SHORT = 'my-project/history/sessions', OLD = 'my-project/history/older';
let moved; // the notes that the script moved to older/: name and folder
const older = () => { if (!moved) { moved = new Map(); for (const m of list(OLD)) for (const n of list(`${OLD}/${m}`)) if (n.endsWith('.md')) moved.set(n, `${OLD}/${m}`); } return moved; };
const where = n => !older().has(n) || fs.existsSync(at(SHORT, n)) ? `${SHORT}/${n}` : `${older().get(n)}/${n}`;
const notes = () => [...new Set([...older().keys(), ...list(SHORT).filter(n => n.endsWith('.md'))])].sort(); // every note, the oldest first
const LABEL = { done: 'Done', decided: 'Decided by the person', suggested: 'Suggested by AI, not decided', idea: 'Idea of the person, not decided', dropped: 'Tried and dropped', learned: 'Learned' };
const TOP = { piece: 'Piece', goal: 'Goal', next: 'Next step', 'not known': 'Not known' };
const ALSO = { done: 'made changed created updated built finished', decided: 'decision decisions agreed decided_by_the_person decided_by_me', suggested: 'suggestion suggestions proposed suggested_by_ai', idea: 'ideas wish wishes idea_of_the_person', dropped: 'rejected tried_and_dropped', learned: 'lesson lessons learnt', next: 'next_step next_steps', 'not known': 'open open_question open_questions unknown', 'keep file': 'keep_files kept_file file', 'leave out': 'left_out' };
const meaning = l => LABEL[l] || TOP[l] || ALSO[l] ? l : Object.keys(ALSO).find(k => ALSO[k].split(' ').includes(l.replace(/ /g, '_')));
const body = t => t.replace(/\r/g, '').replace(/\s*\nCheck code: .*\s*$/, '').trimEnd();
const seal = t => `${body(t)}\n\nCheck code: ${code(body(t).replace(/^Status:.*$/m, '')).slice(0, 8)}\n`; // the Status line may be filled in by hand
const intact = t => { const m = t.match(/\nCheck code: (\w+)/); return !m || seal(t).includes(`\nCheck code: ${m[1]}\n`) || code(body(t)).slice(0, 8) === m[1]; };
const write = (name, t) => put(at(where(name)), seal(t));
const getTop = (t, k) => (t.match(new RegExp(`^(?:- )?${k}: ?(.*)$`, 'm')) || [])[1] || '';
const setTop = (t, k, v) => { const line = new RegExp(`^(- )?${k}:.*$`, 'm'); return line.test(t) ? t.replace(line, () => `${k}: ${v}`) : t.replace(/^.*\n?/, m => `${m.trimEnd()}\n${k}: ${v}\n`); };
const addTo = (t, head, line) => { const i = t.indexOf(`\n## ${head}`), j = t.indexOf('\n\n', i); return i < 0 ? `${body(t)}\n- ${line}\n` : t.slice(0, j) + '\n- ' + line + t.slice(j); };
const people = t => getTop(t, 'Person').split(', then '), own = t => notesOf(t).some(l => !l.includes('[script]')), notesOf = t => (t.split('\n## Notes\n')[1] || '').split('\n## ')[0].split('\n').filter(l => l.startsWith('- '));
const recordOf = id => { const n = notes().find(n => n.endsWith(`-${code(id).slice(0, 6)}.md`)); // a chat that goes on after its note was moved gets the note back
  if (n && where(n) !== `${SHORT}/${n}`) { fs.mkdirSync(at(SHORT), { recursive: true }); fs.renameSync(at(where(n)), at(SHORT, n)); older().delete(n); } return n; };
const load = n => read(at(where(n)));
const earlier = () => everRecord().filter(n => notes().includes(n) && !read(CAME).includes(n)).map(load).filter(t => getTop(t, 'Computer') === computer && getTop(t, 'Terms').endsWith(`(terms ${terms()})`)).pop(); // the last chat on this computer in which the AI reported a yes
const script = line => `${now()} [script] ${line}`;
function begin(id, person, app, how) {
  const t = now(), name = `${t.replace(/[ :]/g, m => m === ' ' ? '-' : '')}-${clean(person).toLowerCase() || 'someone'}-${code(id).slice(0, 6)}.md`;
  fs.mkdirSync(at(SHORT), { recursive: true }); fill(person);
  write(name, `# Session record\nPerson: ${person}\nComputer: ${computer}\nStarted: ${t} (${Intl.DateTimeFormat().resolvedOptions().timeZone})\nApp: ${app}\nTerms: ${how}\nStatus: open\nAutomatic notes: on\nPiece: not named yet\nGoal: \nNext step: \nNot known: \n\n## Notes\n\n## Files\n\n## Times (written by the script)\n\n`);
  return name;
}
// Another session is in the middle of a turn, so a changed file may be its work and not ours.
const busy = own => list(SHORT).some(n => { if (n === own) return false; const m = body(load(n)).match(/- ([\d-]{10}) ([\d:]{5}) message \d+$/); return !!m && Math.abs(Date.now() - new Date(`${m[1]}T${m[2]}`).getTime()) < 36e5; }); // the time is the one in the note: after a fresh clone every file looks new

// Take private-looking words out of a line. The rest of the line stays.
const VALUE = '(?=[^\\s,;]*\\d)[^\\s,;]{5,}', NOPHONE = '(?<![\\w.,/-]|\\d )'; // "1 000 000 000" and "blue-500" are not private
const HIDE = [KEYS, /[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}\b/gi, // keys, e-mail addresses
  new RegExp(`\\b(password|passwort|kennwort|passcode|passwd|pwd|contraseña|mot de passe)\\b(\\s*((is|ist|es|est)\\b|[:=])\\s*(${VALUE}|(?!(required|optional|hidden|shown|visible|masked|missing|wrong|weak|strong|too)\\b)[^\\s,;]+\\s*$)|\\s+${VALUE}).*`, 'gi'),
  /\b(\w*key|secret|token)\b[^,;]{0,30}?(\bis\b|[:=])\s*["']?(?![a-z]+([_.-][a-z]+)*[_.-]?\d{1,4}\b)(?=\S*\d)(?=\S*[a-z])[\w+/=.-]{12,}/gi, new RegExp(`\\b(log-?in|username)\\b(\\s*(is\\b|[:=])\\s*|\\s+\\S+\\s+/\\s+)${VALUE}.*`, 'gi'), /\bpin( ?code)?\s*(is|[:=])\s*\d{4,8}\b/gi,
  new RegExp(`${NOPHONE}(\\+|00)\\d[\\d\\s().-]{7,}\\d`, 'g'), new RegExp(`${NOPHONE}(?!\\d\\d[ -]\\d\\d[ -](19|20)\\d\\d\\b)0\\d{1,4}[ -]\\d{2,4}[ -]\\d{3,5}([ -]\\d{2,4}){0,2}\\b`, 'g'), /\(\d{3}\)\s?\d{3}[ -]\d{4}\b|(?<![\w./-])\d{3}-\d{3}-\d{4}\b/g, /(?<!\d)[3-6]\d{3}([ -])\d{4}\1\d{4}\1\d{4}\b/g, // phone and card numbers
  /\b(call|phone|mobile|cell|tel|whatsapp|iban|card|account)\b[^\d\n]{0,20}\+?\d[\d\s().-]{6,}\d/gi];
const GAP = '[left out, it looked private]';
function hide(v) { const dates = []; let t = v.replace(/\d{4}-\d\d-\d\d( \d\d:\d\d)?/g, m => `\u0001${dates.push(m) - 1}\u0002`); for (const p of HIDE) t = t.replace(p, GAP); return t.replace(/\u0001(\d+)\u0002/g, (_, i) => dates[i]); }

// Read the "Project notes" block at the end of a reply and add it to the record.
function takeNotes(t, reply) {
  const lines = (reply || '').replace(/\r/g, '').replace(/\*\*|__/g, '').split('\n').filter(l => !/^\s*```/.test(l)), label = l => l.match(/^(\s*(?:[>*•–-]|\d+[.)])\s*)*(\p{L}[\p{L} ]{1,30}?)\s*(\([^)]*\))?\s*:\s+(.*)$/u) || l.match(/^(\s*(?:[>*•–-]|\d+[.)])\s*)*(\p{L}[\p{L} ]{1,30}?)\s*(\([^)]*\))?\s*:()$/u);
  const known = l => { const m = l && label(l); return m && meaning(m[2].toLowerCase()); }, told = [], rows = [];
  let from = -1, again = false; lines.forEach((l, i) => { const m = l.match(/^[^\p{L}\p{N}]*project notes\b(.*)$/iu); if (!m) return;
    const rest = m[1].replace(/\([^)]*\)/g, '').replace(/[^\p{L} ]/gu, '').trim().toLowerCase(); if (!rest || rest === 'rewritten' || rest.startsWith('nothing to keep') || known(lines.slice(i + 1).find(x => x.trim()))) { from = i; again = rest.startsWith('rewritten'); } });
  if (from < 0) return { t, found: false, saved: 0, told };
  const before = t, bare = x => x.replace(/^- [\d-]{10} [\d:]{5} /gm, '- ').split('\n').sort().join('\n'), old = notesOf(t).filter(l => !/^- [\d: -]{16} \[script\]/.test(l)).map(l => l.slice(19));
  const last = +([...t.matchAll(/notes saved: (\d+)/gi)].pop() || [])[1] || 0, latest = last ? old.slice(-last) : []; // the lines of the last block. An AI often repeats them
  let gap = false, added = 0, repeated = 0;
  for (const l of lines.slice(from + 1)) {
    if (!l.trim()) { gap = true; continue; }
    const m = label(l), k = known(l), bullet = /^\s*([>*•–-]|\d+[.)])\s/.test(l), plain = l.replace(/^(\s*([>*•–-]|\d+[.)])\s*)+/, '').trim();
    if (/^nothing to keep/i.test(plain)) continue;
    if (k) rows.push([k, m[4] + (m[3] ? ' ' + m[3] : '')]); else if (gap && rows.length && !(bullet && m)) break; // ordinary chat after the block
    else if (bullet || !rows.length) rows.push(['', plain]); else rows[rows.length - 1][1] += ' ' + plain;
    gap = false;
  }
  if (again) t = t.replace(/(\n## Notes\n)([\s\S]*?\n)(?=\n## Files)/, (_, a, b) => a + b.split('\n').filter(l => /^- [\d: -]{16} \[script\]/.test(l)).map(l => l + '\n').join(''));
  const top = {}, marks = notesOf(t).map(l => l.match(/^- [\d: -]{16} \[script\] Piece: (.+)$/)).filter(Boolean);
  let marked = marks.length ? marks.at(-1)[1] : getTop(t, 'Piece'), cur = marked, open = {}; // the piece that the next lines belong to. Each "Piece" line of a block starts a new group
  const head = () => { if (cur !== marked) { t = addTo(t, 'Notes', script(`Piece: ${cur}`)); marked = cur; } }; // written with the first line that is kept for the piece, so that the same block again adds nothing
  const group = () => { const here = e => pageOf(e.piece) === pageOf(named(cur)), has = standing(points(t, '')).find(here) || {}; // written only when it says something new: the same block again changes nothing
    for (const k of ['next', 'not known']) if (open[k] && (open[k] === 'nothing' ? has[TOP[k]] || (gather().st.find(here) || {})[TOP[k]] : open[k] !== (has[TOP[k]] || {}).text)) { head(); t = addTo(t, 'Notes', script(`${TOP[k]}: ${open[k]}`)); } open = {}; }; // the next step and the open question of a group stay with its piece
  for (let [k, v] of rows) {
    if (k === 'piece') { const p = hide(v).trim(); if (p && p !== cur) { group(); cur = p; } if (p) top.piece = p; continue; }
    if (!v.trim() || (!TOP[k] && /^[^\p{L}\p{N}]*(none|nothing|no|n\/a)?[^\p{L}\p{N}]*(\||$)/iu.test(v))) continue; // "Keep file: none"
    if (k === 'decided' && /\b(I|the AI) (decided|chose|refused|left|did not|won't|will not)\b/i.test(v)) k = 'suggested';
    if (k === 'keep file' || k === 'leave out') { const [src, ...why] = v.split('|').map(s => s.trim()), filed = already(t, src); if (filed) continue;
      const r = keep(k, src, ...why.map(hide)); if (!r) { told.push('A "Leave out" line named something that is not in this folder, so there was nothing to move. Its name was not written into the notes.'); continue; }
      if (!/^NOT/.test(r) || !t.includes(` ${r}\n`)) t = addTo(t, 'Files', `${now()} ${r}`); told.push(/^NOT/.test(r) ? r : k === 'leave out' ? `Left out: ${r.split(' | ')[0]}. If it is confidential, move it out of this folder. An AI can still find it there.` : 'Filed: ' + r); continue; }
    const safe = hide(v), line = `${LABEL[k] || 'Note'}: ${safe}`; if (!TOP[k] && !again && latest.includes(line)) { repeated++; continue; }
    if (safe !== v) told.push(`Left out of the notes because it looks private: part of the "${TOP[k] || LABEL[k] || 'Note'}" line.`);
    if (k === 'next' || k === 'not known') { const s = NONE.test(safe) ? 'nothing' : safe; open[k] = open[k] && open[k] !== 'nothing' && s !== 'nothing' ? `${open[k]}; ${s}` : s; }
    else if (TOP[k]) top[k] = top[k] ? `${top[k]}; ${safe}` : safe; else { head(); t = addTo(t, 'Notes', `${now()} ${line}`); added++; }
  }
  group(); for (const k in top) t = setTop(t, TOP[k], top[k]);
  const mine = points(t, ''); if (mine.some(p => p.script)) for (const k of ['Next step', 'Not known']) t = setTop(t, k, inWords(standing(mine), k, 9, 300, named(getTop(t, 'Piece')))); // the top of the note: what stands in this chat, for every piece it worked on
  if (bare(t) === bare(before)) t = before; // nothing new, so a checked record stays checked
  return { t, found: true, saved: t !== before, count: added + (repeated ? last : 0), told, refused: told.filter(x => /^(NOT|Left out of)/.test(x)) };
}

// ---------- Files: sorted by type and date. Nothing is deleted or replaced.
function already(t, src) { // this record already names the file, and it did not change since
  src = src.replace(/^[`"']|[`"']$/g, ''); if (/^https?:/i.test(src)) return t.includes(`${src} | link |`);
  const full = found(src), rel = path.relative(ROOT, full).split(path.sep).join('/'), l = t.split('\n').filter(x => x.includes(` | from ${rel} |`)).pop(), to = l && l.slice(19).split(' | ')[0];
  return !!l && (!fs.existsSync(full) || mark(full).code === mark(at(to)).code);
}
const TYPES = { images: 'png jpg jpeg gif webp heic tif tiff bmp', design: 'ai psd fig sketch xd indd eps svg afdesign afphoto blend', slides: 'ppt pptx key odp', documents: 'pdf doc docx pages odt rtf md txt', sheets: 'xls xlsx numbers csv tsv ods', media: 'mp3 wav m4a mp4 mov avi webm', code: 'js ts py html css json sql zip' };
function find(src) { // a Mac may write é as two signs, so names are compared in one form
  const inside = path.relative(ROOT, path.resolve(ROOT, src)); if (inside.startsWith('..') || path.isAbsolute(inside)) return path.resolve(ROOT, src);
  let p = ROOT; for (const part of inside.split(path.sep)) { const q = path.join(p, part); let same; try { same = !fs.existsSync(q) && fs.readdirSync(p).find(n => n.normalize('NFC') === part.normalize('NFC')); } catch {} p = same ? path.join(p, same) : q; }
  return p;
}
const found = src => { const s = src.replace(/^[`"']|[`"']$/g, ''), f = find(s), m = find(`${MINE}/${s}`), box = find(`${INBOX}/${path.basename(s)}`); // "files/inbox/a.png" also means the one in my-project/
  return fs.existsSync(f) ? f : fs.existsSync(m) ? m : /^(\.\/)?((my-project\/)?(files\/|work\/)?)?[^/\\]+$/.test(s) && fs.existsSync(box) ? box : f; }; // and a loose file that the script has just moved into the inbox is found there
function keep(k, src, piece = 'no piece', why = 'no reason given') {
  if (/^https?:\/\//i.test(src)) return `${src.replace(KEYS, GAP)} | link | ${piece} | ${why}`;
  const full = found(src);
  if (!fs.existsSync(full)) return k === 'leave out' ? '' : `NOT KEPT: ${src} was not found`; // a file that was kept out of the folder may be confidential: its name is not written into the notes
  const file = real(full), inside = path.relative(real(ROOT), file);
  if (inside.startsWith('..') || path.isAbsolute(inside)) return `NOT KEPT: ${src} is outside this folder. Copy it into ${INBOX}/ first`;
  const from = inside.split(path.sep).join('/'), inbox = from.startsWith(INBOX + '/'), dir = fs.statSync(file).isDirectory();
  if (dir && !inbox) return `NOT KEPT: ${src} is a folder. Move it into ${INBOX}/ first, or zip it`;
  if (!dir && !fs.statSync(file).isFile()) return `NOT KEPT: ${src} is not a file`;
  if (from.startsWith(FILES + '/') && !inbox) return `NOT KEPT AGAIN: ${from} is already filed`;
  const risky = f => SECRET.test(f) || (fs.statSync(path.join(ROOT, f)).size < 2e6 && read(path.join(ROOT, f)).match(KEYS));
  if (k !== 'leave out' && (dir ? walk(from, []).slice(0, 2000).some(risky) : risky(from))) return `NOT KEPT: ${from} may hold passwords or keys. Move it out of this folder`;
  const ext = dir ? '' : path.extname(from), kind = ext.slice(1).toLowerCase();
  const type = k === 'leave out' ? 'left-out' : dir ? 'folders' : Object.keys(TYPES).find(x => TYPES[x].split(' ').includes(kind)) || 'other';
  const base = clean(path.basename(from, ext)).replace(/^\d{4}-\d\d-\d\d-/, '') || 'file';
  fs.mkdirSync(at(FILES, type), { recursive: true });
  let n = 1, to; do { to = `${FILES}/${type}/${now().slice(0, 10)}-${base}${n > 1 ? '-' + n : ''}${ext}`; n++; } while (fs.existsSync(at(to)) || fs.existsSync(at(to.replace(FILES, AGED)))); // a name is never used twice, also after the older version has moved away
  if (inbox) fs.renameSync(file, at(to)); else fs.copyFileSync(file, at(to));
  return k === 'leave out' ? `${to} | left out of the project | - | ${piece}` : `${to} | from ${from} | ${piece} | ${why}`;
}
// ---------- Pages that the script builds from the notes: the list of files, one page for each piece, and "my project so far". Nobody edits them.
const RECORD = /^my-project\/history\/(sessions|older\/[^/]+)\/[^/]+\.md$/, DATED = /(^|\/)\d{4}-\d\d-\d\d-\d{4}-[^/]*\.md$/, AGED = 'my-project/files/older-versions';
const nowAt = p => p.replace(/^(files|updates|shared)\//, MINE + '/$1/').replace(/^stages\//, WORK + '/'); // a path in a note that was written before version 2.4
const spot = f => fs.existsSync(at(f)) ? f : f.startsWith(FILES + '/') && fs.existsSync(at(f.replace(FILES, AGED))) ? f.replace(FILES, AGED) : ''; // a filed file, also after the script moved it to older-versions/
const save = (file, text) => { if (read(file) !== text) put(file, text); };
// AI apps read short pages fast and well, and some cut long ones off. So no page that the script builds grows past PAGE characters: it keeps the newest part and names the page with the rest.
// The pages that people and AIs write have limits too. The script does not cut them: it says which one is too long, and the AI shortens it with the person.
const PAGE = 12000, LIMITS = [[`${MINE}/SUMMARY.md`, 3000], [`${MINE}/PROJECT.md`, 8000], [`${MINE}/history/lessons.md`, 8000]], clip = (t, n = 300) => t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
const long = () => [...LIMITS.map(([f, n]) => [f, read(at(f)).length, n]), ...list(WORK).map(d => [`${WORK}/${d}/CONTEXT.md`, read(at(WORK, d, 'CONTEXT.md')).length, 8000])].filter(x => x[1] > x[2]);
const parts = (lines, room) => { const out = [[]]; let size = 0; for (const l of lines) { if (out.at(-1).length && size + l.length > room) { out.push([]); size = 0; } out.at(-1).push(l); size += l.length; } return out; }; // lines in pages that each fit
const keepOnly = (dir, made, mine) => { for (const f of list(dir)) if (mine(f) && !made.has(f)) fs.rmSync(at(dir, f)); }; // a page of the script's own that is not needed any more
function filed() { // every "Files" line of every note, the oldest first
  return notes().flatMap(n => (load(n).split('\n## Files')[1] || '').split('\n## ')[0].split('\n').filter(l => l.startsWith('- ') && !/NOT KEPT/.test(l)).map(l => {
    const [to, from = '', ...rest] = l.slice(19).split(' | '), kept = from.startsWith('from ');
    return { time: l.slice(2, 18), to: kept || /^left out/.test(from) ? nowAt(to) : to, from: kept ? nowAt(from.slice(5)) : '', what: kept ? 'from ' + nowAt(from.slice(5)) : from, rest: rest.join(' | '), note: n };
  })).sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : a.to.length - b.to.length || (a.to < b.to ? -1 : a.to > b.to ? 1 : 0)); // in the same minute: "name", then "name-2", "name-3"
}
function versions(rows) { const all = new Map(); for (const r of rows) if (r.from) { if (!all.has(r.from)) all.set(r.from, []); all.get(r.from).push(r); } return all; } // the dated copies of one file, the oldest first
function index(rows = filed()) {
  const all = versions(rows), last = r => all.get(r.from).at(-1), mark = r => !r.from ? '' : (last(r) === r ? (all.get(r.from).length > 1 ? ' (LATEST VERSION)' : '') : ` (OLDER VERSION, replaced by ${last(r).to})`) + (spot(r.to).startsWith(AGED) ? ', now in older-versions/' : '');
  const named = [...new Set(rows.map(r => spot(r.to) || r.to))], others = walk(FILES).filter(f => !/INDEX(-earlier-\d+)?\.md$|\/(inbox|left-out)\/|\/\./.test(f) && !named.some(t => f === t || f.startsWith(t + '/')));
  const pages = parts(rows.map(r => `| ${r.time} | ${r.to}${mark(r)} | ${r.what} | ${clip(r.rest)} | ${r.note} |\n`).reverse(), PAGE - 2500).map(a => a.reverse()), made = new Set(['INDEX.md']), span = a => a.length ? `${a[0].slice(2, 12)} to ${a.at(-1).slice(2, 12)}` : ''; // the newest rows are on INDEX.md
  const head = (title, more) => `# ${title}\nBuilt by the script from the session notes. Do not edit. These are dated copies. The version you work on is in output/ of its piece in my-project/work/.\n${more}\n| Date and time | File | Came from | Piece | Why it is kept | Session note |\n|---|---|---|---|---|---|\n`;
  pages.slice(1).forEach((a, i) => { const f = `INDEX-earlier-${i + 1}.md`; made.add(f); save(at(FILES, f), head(`Files in this project: earlier rows, page ${i + 1} of ${pages.length - 1}`, `Newer rows: ${i ? `INDEX-earlier-${i}.md` : 'INDEX.md'}\n`) + a.join('')); });
  save(at(FILES, 'INDEX.md'), head('Files in this project', pages.length > 1 ? `This page has the newest ${pages[0].length} of ${rows.length} rows. Earlier rows: ${pages.slice(1).map((a, i) => `INDEX-earlier-${i + 1}.md (${span(a)})`).join(', ')}\n` : '') + pages[0].join('') + (others.length ? `\nCame with this folder, or put here by hand: ${some(others, 30)}\n` : ''));
  keepOnly(FILES, made, f => /^INDEX-earlier-\d+\.md$/.test(f));
}
const BACK = Object.fromEntries(Object.entries(LABEL).map(([k, v]) => [v, k])), named = p => p && p.trim() && !/^(not named yet|(summary|project|readme|agents)\.md)$/i.test(p.trim()) ? p.trim() : 'general'; // the folder's own pages are not a piece of work
// A next step and an open question belong to a piece. The newest one of a piece replaces only that piece's, and "nothing" takes it away. So a chat about three pieces keeps three next steps.
const NONE = /^[^\p{L}\p{N}]*(none|nothing|no|n\/a|nichts|keine|nada|rien|all (answered|clear|known)|answered|solved)?( (left|open|more|yet|for now))*[^\p{L}\p{N}]*$/iu, HANDING = /notes checked|hand(ed|ing)?[ -]?(it |this )?(over|off)|\bcopy for\b/i;
function points(t, n) { // the next steps and open questions of one note, each with its piece
  const out = [], who = people(t).at(-1) || 'someone', all = notesOf(t), first = all.map(l => l.match(/^- [\d: -]{16} \[script\] Piece: (.+)$/)).find(Boolean); let piece = named(first ? first[1] : getTop(t, 'Piece'));
  for (const l of all) { const m = l.match(/^- ([\d-]{10} [\d:]{5}) \[script\] (Piece|Next step|Not known): (.*)$/); if (!m) continue; if (m[2] === 'Piece') piece = named(m[3]); else out.push({ piece, kind: m[2], text: m[3].trim(), time: m[1], who, note: n, script: true }); }
  if (!out.length) { const time = ([...t.matchAll(/^- ([\d-]{10} [\d:]{5}) (?!\[script\])/gm)].pop() || [])[1] || getTop(t, 'Started').slice(0, 16); // a note from before pieces had their own next step
    for (const k of ['Next step', 'Not known']) if (getTop(t, k)) out.push({ piece: named(getTop(t, 'Piece')), kind: k, text: getTop(t, k), time, who, note: n }); }
  return out;
}
function standing(all, skip) { // for each piece: the next step and the open question that still stand
  const by = new Map();
  for (const p of [...all].sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : (a.at || 0) - (b.at || 0))) { if (skip && skip.test(p.text)) continue; const f = pageOf(p.piece); if (!by.has(f)) by.set(f, {}); const e = by.get(f); e.piece = p.piece; e[p.kind] = NONE.test(p.text) ? null : p; }
  return [...by.values()].filter(e => e['Next step'] || e['Not known']); // two notes in the same minute: the one that was written to last counts
}
const inWords = (st, kind, most = 5, each = 240, plain = '') => { // one piece: its text. Several: "piece: text; piece: text", the newest first
  const a = st.filter(e => e[kind]).sort((x, y) => x[kind].time < y[kind].time ? 1 : x[kind].time > y[kind].time ? -1 : 0);
  return a.length === 1 && (a[0].piece === 'general' || a[0].piece === plain) ? clip(a[0][kind].text, each * 2) : a.slice(0, most).map(e => `${e.piece === 'general' ? '' : e.piece + ': '}${clip(e[kind].text, each)}`).join('; ') + (a.length > most ? `; and ${a.length - most} more, on the pages in ${PIECES}/` : '');
};
function gather() { // every kept line of every note with its piece, and where each note stands
  const lines = [], tops = [], open = [];
  for (const n of notes()) {
    const t = load(n), all = notesOf(t), who = people(t).at(-1) || 'someone', first = all.map(l => l.match(/^- [\d: -]{16} \[script\] Piece: (.+)$/)).find(Boolean), changed = fs.statSync(at(where(n))).mtimeMs; open.push(...points(t, n).map(p => ({ ...p, at: changed })));
    let piece = named(first ? first[1] : getTop(t, 'Piece')); // lines before the first named piece belong to it
    for (const l of all) {
      const m = l.match(/^- ([\d-]{10} [\d:]{5}) (.*)$/); if (!m) continue;
      const p = m[2].match(/^\[script\] Piece: (.+)$/); if (p) { piece = named(p[1]); continue; } if (m[2].startsWith('[script]')) continue;
      const k = m[2].match(/^([^:]{2,40}): (.*)$/), kind = k && BACK[k[1]]; lines.push({ time: m[1], kind: kind || 'note', text: kind ? k[2] : m[2].replace(/^Note: /, ''), who, piece, note: n });
    }
    const times = [...t.matchAll(/^- ([\d-]{10} [\d:]{5}) (?!\[script\] (.+ reports: the part of |Changed after the last note))/gm)].map(m => m[1]).sort(); // not the time when someone else closed this note
    tops.push({ note: n, who, app: getTop(t, 'App'), piece: named(getTop(t, 'Piece')), next: getTop(t, 'Next step'), unknown: getTop(t, 'Not known'), status: getTop(t, 'Status'), time: times.at(-1) || getTop(t, 'Started').slice(0, 16) });
  }
  return { lines, tops, open, st: standing(open) };
}
const BUILT = 'Built by the script from the session notes. Do not edit this page. To change it, tell your AI: it writes a note, and the page follows.';
const SHOW = [['decided', 'Decided by the person', 40], ['done', 'Done', 25], ['dropped', 'Tried and dropped', 25], ['learned', 'Learned', 25], ['idea', 'Ideas of the person, not decided', 15], ['suggested', 'Suggested by AI, not decided', 15], ['note', 'Other notes', 15]];
const pageOf = piece => (clean(piece).toLowerCase().replace(/\.md$/, '').slice(0, 60) || 'general') + '.md';
function pages({ lines, tops, open, st }) { // one page for each piece: the lasting points of all its notes, the newest first. Older notes can then move away
  const by = new Map(); for (const l of lines) { const f = pageOf(l.piece); if (!by.has(f)) by.set(f, { name: l.piece, all: [] }); by.get(f).name = l.piece; by.get(f).all.push(l); }
  for (const e of st) if (!by.has(pageOf(e.piece))) by.set(pageOf(e.piece), { name: e.piece, all: [] }); // a piece that has only a next step so far gets its page too
  const made = new Set(), early = (a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0;
  for (const [file, { name, all }] of by) {
    const pts = open.filter(p => pageOf(p.piece) === file), own = st.find(e => pageOf(e.piece) === file) || {}, last = [...all, ...pts, ...tops.filter(t => pageOf(t.piece) === file)].sort(early).at(-1), from = [...new Set([...all, ...pts].map(l => l.note))].sort(), stem = file.slice(0, -3), old = `${stem}-earlier-1.md`;
    const make = scale => { const shown = new Set(), body = SHOW.map(([k, head, n]) => { const a = all.filter(l => l.kind === k).reverse(), most = Math.max(3, Math.round(n * scale)), more = a.length - most; a.slice(0, most).forEach(l => shown.add(l));
      return a.length ? `\n## ${head}\n${a.slice(0, most).map(l => `- ${l.time.slice(0, 10)} ${clip(l.text, 400)} (${l.who})\n`).join('')}${more > 0 ? `- and ${more} older: ${old}\n` : ''}` : ''; }).join(''); return { body, rest: all.filter(l => !shown.has(l)).reverse() }; };
    let scale = 1, m = make(1); while (m.body.length > PAGE - 2500 && scale > 0.05) { scale /= 1.5; m = make(scale); } // a long piece: fewer points on its page, the rest on the earlier pages
    const more = parts(m.rest.map(l => `- ${l.time.slice(0, 10)} ${LABEL[l.kind] || 'Note'}: ${clip(l.text, 1500)} (${l.who})\n`), PAGE - 500);
    made.add(file); save(at(PIECES, file), `# ${name}\n${BUILT}\n` + (last ? `Last worked on: ${last.time}, by ${last.who}\n` : '') + (own['Next step'] ? `Next step: ${clip(own['Next step'].text, 600)}\n` : '') + (own['Not known'] ? `Not known yet: ${clip(own['Not known'].text, 600)}\n` : '') + m.body
      + `\n## Session notes\n${from.slice(-12).reverse().map(n => `- ${where(n)}\n`).join('')}${from.length > 12 ? `- and ${from.length - 12} older, in ${SHORT}/ or ${OLD}/\n` : ''}`);
    if (m.rest.length) more.forEach((a, i) => { const f = `${stem}-earlier-${i + 1}.md`; made.add(f); save(at(PIECES, f), `# ${name}: earlier points, page ${i + 1} of ${more.length}\n${BUILT}\nNewer points: ${i ? `${stem}-earlier-${i}.md` : file}${i + 1 < more.length ? `. Older points: ${stem}-earlier-${i + 2}.md` : ''}\n\n${a.join('')}`); });
  }
  keepOnly(PIECES, made, f => f.endsWith('.md') && read(at(PIECES, f)).includes(BUILT)); // also the page of a piece that no note names any more
}
function about({ lines, tops, st }, rows) { // my-project/README.md: where the project stands, and what is where. For the person
  const p = read(at(MINE, 'PROJECT.md')), s = read(at(MINE, 'SUMMARY.md')), blank = p.includes('{{PROJECT_NAME}}') || (p.includes('{{') && !tops.length), part = fs.existsSync(at('PART.md')), filled = v => v && !v.includes('{{') ? v : '';
  const title = filled((p.match(/^#\s*(.+?)\s*$/m) || [])[1] || '') || path.basename(ROOT), last = tops.slice().sort((a, b) => a.time < b.time ? -1 : 1).at(-1), next = inWords(st, 'Next step', 5, 200, last ? last.piece : ''), open = inWords(st, 'Not known', 5, 200, last ? last.piece : '');
  const all = versions(rows), latest = [...all.values()].map(v => v.at(-1)).filter(r => spot(r.to)).reverse(), by = new Map(); for (const l of lines) { if (!by.has(l.piece)) by.set(l.piece, []); by.get(l.piece).push(l); }
  for (const e of st) if (![...by.keys()].some(k => pageOf(k) === pageOf(e.piece))) by.set(e.piece, []); // a piece with only a next step so far
  const whenOf = ([name, a]) => a.length ? a.at(-1).time : (e => (e['Next step'] || e['Not known']).time)(st.find(e => e.piece === name));
  const known = seen() || new Map(), codeOf = f => mark(at(f), known.get(f)).code, kept = f => { const v = all.get(f), to = v && spot(v.at(-1).to); return to ? (codeOf(f) === codeOf(to) ? 'same' : v.at(-1).time.slice(0, 10)) : ''; }; // is the file in work/ the same as its last kept version?
  const making = walk(WORK).filter(f => /^my-project\/work\/[^/]+\/output\/(?!\.)[^/]+/.test(f) && !/(^|\/)\.[^/]*$/.test(f) && kept(f) !== 'same').map(f => { try { return [f, fs.statSync(at(f)).mtimeMs, kept(f)]; } catch { return [f, 0, '']; } }).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); // what is being worked on, and is not kept as a version yet
  const inbox = waiting().filter(n => n !== '.gitkeep'), wait = drafts(), decided = lines.filter(l => l.kind === 'decided').slice(-8).reverse(), short = f => f.replace(MINE + '/', '');
  const sofar = blank || (!tops.length && !p) ? `Nothing here yet. ${part ? 'This is a part of a larger project: PART.md, one level up, says what it is for.' : 'Open the whole folder (one level up) in your AI app and type:  hello'}\n` : [
    '## Where it stands', ...[['Goal', filled(getTop(p, 'Goal'))], ['Status', filled(getTop(s, 'Status')) && `${filled(getTop(s, 'Status'))}${/^\d{4}-\d\d-\d\d/.test(getTop(s, 'Last refreshed')) && last && getTop(s, 'Last refreshed').slice(0, 10) < last.time.slice(0, 10) ? ` (written on ${getTop(s, 'Last refreshed').slice(0, 10)}, in SUMMARY.md)` : ''}`], ['Next step', next], ['Not known yet', open], ['Last worked on', last && `${last.time}, by ${last.who}${last.app ? ', in ' + last.app : ''}${last.piece !== 'general' ? `, on ${last.piece}` : ''}`]].filter(x => x[1]).map(x => `- ${x[0]}: ${x[1]}`),
    ...(by.size ? ['', '## Pieces of work', ...[...by].sort((a, b) => whenOf(a) < whenOf(b) ? 1 : whenOf(a) > whenOf(b) ? -1 : 0).slice(0, 15).map(([name, a]) => `- ${name}: ${a.length ? `${a.filter(l => l.kind === 'decided').length} decided, ${a.filter(l => l.kind === 'done').length} done, last on ${a.at(-1).time.slice(0, 10)}` : `not started, only a next step or an open question, since ${whenOf([name, a]).slice(0, 10)}`}. Its page: ${short(PIECES)}/${pageOf(name)}`), ...(by.size > 15 ? [`- and ${by.size - 15} more, each with its page in ${short(PIECES)}/`] : [])] : []),
    ...(latest.length ? ['', '## Latest files', ...latest.slice(0, 12).map(r => `- ${short(spot(r.to))}${all.get(r.from).length > 1 ? ` (the latest of ${all.get(r.from).length} versions)` : ''}`), ...(latest.length > 12 ? [`- and ${latest.length - 12} more, in files/INDEX.md`] : [])] : []),
    ...(making.length ? ['', '## In the making (in work/, not kept as a version yet)', ...making.slice(0, 8).map(x => `- ${short(x[0])}${x[2] ? `, changed since the version of ${x[2]}` : ''}`), ...(making.length > 8 ? [`- and ${making.length - 8} more, in the output/ folders in work/`] : [])] : []),
    ...(decided.length ? ['', '## Last decisions', ...decided.map(l => `- ${l.time.slice(0, 10)} ${clip(l.text, 240)}${l.piece !== 'general' ? ` (${l.piece})` : ''}`)] : []),
    '', '## Waiting for you', ...(inbox.length || wait.length ? [...(inbox.length ? [`- ${inbox.length} ${inbox.length === 1 ? 'file' : 'files'} in files/inbox/ not sorted yet: ${some(inbox, 6)}. Tell your AI what ${inbox.length === 1 ? 'it is' : 'they are'}.`] : []), ...(wait.length ? [`- ${wait.length} ${wait.length === 1 ? 'update waits' : 'updates wait'} for your yes: ${some(wait.map(short), 4)}`] : [])] : ['- Nothing.'])].join('\n') + '\n';
  save(at(MINE, 'README.md'), `# ${blank ? 'My project' : title}: where it stands
This page is kept up to date by the folder itself, after every reply of your AI. Do not edit it: tell your AI what should change.${last ? `\nLast note: ${last.time}` : ''}

${sofar}
## What is in this folder
Everything here is yours. The template's own parts are hidden, one level up.
- PROJECT.md: what the project is, who works on it, and its look and words.
- SUMMARY.md: where it stands, in a few lines.
- work/: one folder for each piece of work. The version you work on is in its output/.
- files/: dated copies of what you approved or brought in, sorted by type. files/INDEX.md lists them and says which version is the latest. Older versions move to files/older-versions/.
- files/inbox/: drop any file here, and tell your AI what it is. Loose files end up here too.
- history/sessions/: the notes of each chat. Older ones move to history/older/ by themselves. Nothing is deleted.
- history/pieces/: one page for each piece, with what was decided, made, dropped and learned.
- history/lessons.md: what to remember for the next piece.${fs.existsSync(at(MINE, 'history', 'upgraded.md')) ? '\n- history/upgraded.md: this project was moved over from an older version of the folder. Old notes use the old folder names.' : ''}
- updates/, shared/ and owner-only/ appear only when several people work on the project.

## What you can do here
- Read anything. To change something, ask your AI, so that the history stays right.
- To stop for today, type "wind up" in the chat. To take the project to another computer or AI app, type "pack my project".
- More help: README.md, one level up.

For an AI app: this is only the content folder. The rules are in AGENTS.md, one level up. Ask the person to open that folder instead of this one.
`);
}
function build() { const g = gather(), rows = filed(); index(rows); pages(g); about(g, rows); }
const waiting = () => list(INBOX);
// The notes of this person that nobody has checked yet. The same name on another computer is the same person, so a packed project can go on there
const mine = who => notes().filter(n => { const t = load(n); return people(t).includes(who) && !/^checked/.test(getTop(t, 'Status')); });

// ---------- The folder tidies itself. Things are moved, never deleted, and the person hears it in one line.
const HOME = ['readme.md', 'agents.md', 'my-project', 'copied-from.md', 'passed-on.md', 'part.md'], INSIDE = ['readme.md', 'project.md', 'summary.md', 'work', 'files', 'history', 'updates', 'shared', 'owner-only'];
const loose = (dir, ok) => { try { return fs.readdirSync(at(dir)).filter(n => !n.startsWith('.') && !ok.includes(n.toLowerCase()) && !SKIP.test(n) && !STEERS.test(n) && !/^(Thumbs\.db|desktop\.ini|~\$.*)$/i.test(n)).map(n => path.posix.join(dir, n)); } catch { return []; } };
function reseen(pairs) { // what the script moved is not "changed without a note"
  const s = seen(); if (!s || !pairs.length) return; let any = false;
  for (const [from, to] of pairs) for (const [f, m] of [...s]) if (f === from || f.startsWith(from + '/')) { s.delete(f); if (to && tracked(to + f.slice(from.length))) s.set(to + f.slice(from.length), m); any = true; }
  if (any) remember(s);
}
const SORTED = ['inbox', 'left-out', 'older-versions', 'folders', 'other', ...Object.keys(TYPES)], isFile = f => { try { return fs.lstatSync(at(f)).isFile(); } catch { return false; } };
function sweep(wait) { // a file or folder that lies loose next to my-project/, or loose inside it, in files/ or in work/, goes to the inbox
  const out = []; let rows;
  const twin = f => { if (!isFile(f)) return ''; const c = mark(at(f)).code, same = t => t && isFile(t) && mark(at(t)).code === c, box = `${INBOX}/${path.basename(f)}`; if (same(box)) return box; // an AI often copies a loose file into the inbox itself. The same content is one file, and not a second version
    rows = rows || filed(); return rows.filter(r => r.from === f || r.from === box).map(r => spot(r.to)).filter(same).pop() || ''; };
  for (const f of [...loose('', HOME), ...loose(MINE, INSIDE), ...loose(FILES, SORTED).filter(f => !/\/INDEX(-earlier-\d+)?\.md$/i.test(f)), ...loose(WORK, []).filter(isFile)]) try {
    if (wait && Date.now() - fs.lstatSync(at(f)).mtimeMs < 15000) continue; // it may still be copying
    const same = twin(f); if (same) { fs.renameSync(at(f), at(same)); out.push([f, same, true]); continue; }
    const ext = path.extname(f), base = path.basename(f, ext); let n = 1, to; do { to = `${INBOX}/${base}${n > 1 ? '-' + n : ''}${ext}`; n++; } while (fs.existsSync(at(to)));
    fs.mkdirSync(at(INBOX), { recursive: true }); fs.renameSync(at(f), at(to)); out.push([f, to]);
  } catch {}
  reseen(out.map(([f]) => [f, null])); return out;
}
function shelve(current) { // more than 12 notes, or more than 60,000 characters of them: the older ones move to older/MONTH/. The newest 6 stay
  const here = list(SHORT).filter(n => DATED.test(n)).sort(), size = n => { try { return fs.statSync(at(SHORT, n)); } catch { return { size: 0, mtimeMs: Date.now() }; } }, out = [];
  if (here.length <= 12 && here.reduce((s, n) => s + size(n).size, 0) <= 60000) return out;
  for (const n of here.slice(0, -6)) try {
    const to = `${OLD}/${n.slice(0, 7)}`; if (n === current || Date.now() - size(n).mtimeMs < 36e5 || fs.existsSync(at(to, n))) continue; // not a chat that may still be going on
    fs.mkdirSync(at(to), { recursive: true }); fs.renameSync(at(SHORT, n), at(to, n)); older().set(n, to); out.push(n);
  } catch {}
  return out;
}
function retire(rows) { // more than two dated copies of one file: the older ones move to files/older-versions/
  const out = [];
  for (const v of versions(rows).values()) {
    const here = [...new Set(v.map(r => r.to))].filter(t => t.startsWith(FILES + '/') && !t.startsWith(AGED + '/') && fs.existsSync(at(t)));
    for (const t of here.slice(0, -2)) try { const to = t.replace(FILES, AGED); if (fs.existsSync(at(to))) continue; fs.mkdirSync(path.dirname(at(to)), { recursive: true }); fs.renameSync(at(t), at(to)); out.push([t, to]); } catch {}
  }
  reseen(out); return out;
}
function tidy(current, wait, all) { // returns one line for the person, or nothing
  const a = sweep(wait), b = shelve(current), c = all ? retire(filed()) : [], count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const twice = a.filter(x => x[2]), went = a.filter(x => !x[2]);
  const said = [went.length && `${count(went.length, 'loose file', 'loose files')} moved to ${INBOX}/ (${some(went.map(x => path.basename(x[1])), 5)})`, twice.length && `${count(twice.length, 'loose file was', 'loose files were')} already kept with the same content, so ${twice.length === 1 ? 'it is' : 'they are'} there once (${some(twice.map(x => x[1].replace(MINE + '/', '')), 5)})`, b.length && `${count(b.length, 'older note', 'older notes')} moved to ${OLD}/`, c.length && `${count(c.length, 'older file version', 'older file versions')} moved to ${AGED}/`].filter(Boolean).join('; ');
  if (said && current) write(current, addTo(load(current), 'Notes', script(`Tidied: ${said}`)));
  if (all) build();
  return said ? `Tidied: ${said}. Nothing was ${twice.length ? 'lost' : 'deleted'}.` : '';
}

// ---------- Is this folder ready to hand over?
const CHECKED = /^(checked|complete|nothing to keep)/i, CLOSED = /^closed by /, byHand = t => !/\nCheck code: \w/.test(t);
const drafts = () => walk(UPDATES).filter(f => /^my-project\/updates\/[^/]+\.md$/.test(f) && /^\W*Status:\W*draft/im.test(read(at(f))));
const YES = 'The person says yes: write "Status: approved by NAME" in it. It goes along without a yes: write "Status: not approved, sent as it is by NAME"', SORT = 'The person says what each one is. Then add a "Keep file" line for it, or a "Leave out" line';
const solve = () => [['updates that wait for a yes', drafts(), 'the person who wrote it says yes, or you say that it goes along without a yes'], [`not sorted yet in ${INBOX}/`, waiting().filter(n => n !== '.gitkeep'), 'say what each file is']].filter(x => x[1].length).map(x => `${x[0]}: ${some(x[1], 8)} (${x[2]})`).join('; '); // what else stops a handoff, so that the person hears it at once
function ready() {
  build(); const l = look(), bad = [], see = [], { files, map, first } = changes(), all = walk(), names = new Set(all.map(f => path.basename(f))), came = read(CAME);
  const records = all.filter(f => RECORD.test(f) && DATED.test(f)), add = (what, a, how) => a.length && bad.push(`${what}: ${some(a, 40)}${how ? `. ${how}` : ''}`);
  for (const f of records) { const t = read(at(f)), s = getTop(t, 'Status') || 'no status', b = path.basename(f);
    if (CLOSED.test(s) || (!CHECKED.test(s) && came.includes(b))) see.push(`${b} (${CLOSED.test(s) ? s : `came with this copy, ${signedOff(t) ? 'not checked' : 'never signed off'} by ${people(t).at(-1)}`})`); else if (!CHECKED.test(s)) bad.push(`${b}: ${s}`); // notes that another person left: named, and they do not stop a handoff
    if (!intact(t)) bad.push(`${b}: changed outside the script`); }
  add('Session notes that are gone. Put them back, or see "Taking a note out" in .template/HOW-TO.md', everRecord().filter(n => !names.has(n)));
  // Someone said no to the notes: their approved update takes the place of a note, and the files are only named.
  const without = declined(), covered = without && files.some(f => /^my-project\/updates\/[^/]+\.md$/.test(f) && /^\W*Status:\W*approved/im.test(read(at(f)))), paused = records.some(f => /^off/.test(getTop(read(at(f)), 'Automatic notes')));
  if (!covered) add('Changed, and no session note says so. ' + (without ? `Notes are off in this copy, so write what changed in an update in ${UPDATES}/ and approve it` : paused ? 'Type "notes on", so that the script writes them down, then "notes checked"' : 'Tell your AI what changed and why, so that it gets into the notes'), files);
  add('Updates that nobody has approved yet', drafts(), YES);
  add(`Not sorted yet in ${INBOX}/`, waiting(), SORT);
  add('May hold passwords or keys. Take them out, or out of the copy you send', l.keys);
  add('Template files changed or missing', [...l.changed, ...l.missing]);
  add('Blanks left to fill in', all.filter(f => /^my-project\/(PROJECT|SUMMARY)\.md$|^PART\.md$|^my-project\/history\/lessons\.md$|^my-project\/work\/[^/]+\/CONTEXT\.md$/.test(f) && read(at(f)).includes('{{')));
  see.unshift(...l.unusual, ...all.filter(f => /^my-project\/updates\/[^/]+\.md$/.test(f) && !/\/\d{4}-\d\d-\d\d-\d{4}-/.test(f)).map(f => f + ' (no date and time in its name)'));
  if (late()) see.push(`${MINE}/SUMMARY.md (out of date since ${late()})`);
  see.push(...long().map(([f, n, m]) => `${f} (${n} characters: shorten it, the limit is ${m})`));
  see.push(...all.filter(f => /^my-project\/files\/left-out\/(?!\.)/.test(f)).map(f => f + ' (move it out of this folder)'));
  const recent = records.filter(f => !came.includes(path.basename(f)));
  see.push(...recent.filter(f => /as the AI reported/.test(getTop(read(at(f)), 'Status'))).map(f => path.basename(f) + ' (checked in a chat, as the AI reported)'), ...recent.filter(f => byHand(read(at(f)))).map(f => path.basename(f) + ' (written by hand: the script cannot tell by whom)'));
  const closed = all.filter(f => CLOSED_FILE.test(f) && !/^my-project\/files\/(left-out|inbox)\//.test(f));
  const unsure = first ? 'NOT KNOWN YET: nobody has agreed to the notes in this copy, so changes without a note cannot be found. In a new part that you are about to send, this is normal.' : '';
  return { ok: !bad.length && !first, why: [...bad, ...(unsure ? [unsure] : [])].join(' / '), look: l.text, text: (covered && files.length ? `Notes were off in this copy, so no session note says why these files changed. Read the update, and ask the person: ${some(files, 40)}\n\n` : '') + (see.length ? `Look at these before you send: ${some(see, 40)}\n\n` : '') + (closed.length ? `The script cannot read these. Open them and look for names, speaker notes, comments and hidden sheets: ${some(closed, 20)}\n\n` : '') + (bad.length ? 'NOT READY to hand over\n- ' + [...bad, ...(unsure ? [unsure] : [])].join('\n- ') : unsure || `Ready to hand over. ${records.length ? `${records.length} session ${records.length === 1 ? 'note' : 'notes'}, ${see.some(x => /never signed off|came with this copy, not checked|^.* \(closed by /.test(x)) ? 'yours all checked' : 'all checked'}.` : 'No session notes.'} ${covered && files.length ? 'Changes made with notes off are named above.' : 'Every changed file is in a note.'}`) };
}
// Names of all notes this folder ever had, so that a deleted one is noticed
const RECORDS = at(STATE, 'records.txt'), everRecord = () => read(RECORDS).split(/\r?\n/).filter(n => /\.md$/.test(n)), listed = name => { if (!everRecord().includes(name)) put(RECORDS, name + '\n', true); };

// ---------- The end of a session, a project's own folder, and the copy for the next person
const CAME = at(STATE, 'came-with.txt'), FROM = 'COPIED-FROM.md', PASSED = 'PASSED-ON.md'; // in a copy: the notes that were already there, and the page that says where it came from. In a folder that was passed on: which copy was made
const hands = () => { const t = read(at(FROM)); return !t ? 0 : +getTop(t, 'Copy number') || 1 + (t.match(/^- Copied from /gm) || []).length; }; // through how many hands this folder has gone since the original
const copied = () => { const t = read(at(FROM)), g = k => getTop(t, k); return !t ? '' : g('Same folder') ? `This folder was passed on, and it counts as copy ${hands()} of this project. ${g('Made by') === g('Made for') ? `${g('How') || `${g('Made by')} went on with the work`}, on ${g('Made on').slice(0, 10)}` : `${g('Made by')} passed it on to ${g('Made for')} on ${g('Made on').slice(0, 10)}`}.${g('Left off') ? ` ${g('Left off')}.` : ''} No second folder was made${/Git/.test(g('Same folder')) ? ', because the folder is kept in Git, which keeps its earlier states' : ': the folder went on as it was'}.` : `This folder is copy ${hands()} of this project, copied from "${g('Copied from')}". ${g('Made by') === g('Made for') ? `${g('Made by')} made it to go on with the work` : `${g('Made by')} made it for ${g('Made for')}`}.${g('Left off') ? ` ${g('Left off')}.` : ''} The folder it was copied from was not changed.`; };
const passed = () => { const l = read(at(PASSED)).trim().split('\n').pop().replace(/^- /, '').split(' | '); return l[3] ? `This folder was passed on: copy ${l[1]} was made for ${l[2]} on ${l[0]}, in the folder "${l[3]}". The copy with the highest number is the current one, so work there, and here only if you mean to. This folder is kept as history.` : ''; };
const FEEDBACK = (read(at(TPL, 'TEMPLATE.md')).match(/^Feedback: (https:\/\/\S+)/m) || [])[1];
const thanks = () => FEEDBACK ? `\nHow did this folder work for you? Your feedback makes it better: ${FEEDBACK}` : '';
const WIND = /^\W*(ok(ay)?\W+)?(please\s+)?((wind(ing)?|wrap(ping)?)[ -]?(it\s+|this\s+)?(up|down)|(close|end|finish)( the| this)? (session|chat)|(i'?m|i am|we'?re|we are) (all )?done for (today|now|the day|tonight))( (the|this) (session|chat))?( now| please| for (today|now))?\W*$/i;
const HAND = /^\W*(please\s+)?hand\s+((it|this|the (project|folder))\s+)?over\s+to\s*:?\s+(.{1,60})$/i;
const PACK = /^\W*(please\s+)?pack(\s+up)?\s+(my|the|this)\s+(project|folder)(\s+(now|please))?\W*$/i, TIDY = /^\W*(please\s+)?tidy(\s+(it|this|the folder|my project))?(\s+up)?(\s+(now|please))?\W*$/i;
const onBranch = () => { const b = branch(); return !GIT || !b || /^(main|master)$/.test(b) ? '' : HOSTED ? `This work is on the branch "${b}", and not yet on the main branch of the repository. A new session starts from the main branch: after the yes, the AI looks for this work, finds the branch and asks whether to go on from it. To make it the main state for everyone, merge the branch on GitHub: the button "Merge pull request". Is the pull request marked as a draft? Press "Ready for review" first.\n` : `This work is on the Git branch "${b}". Whoever goes on needs that branch, or has it merged into the main branch first.\n`; };
const wound = (t, who, pushing) => { const n = notesOf(t).filter(l => !l.includes('[script]')).length, open = solve(), them = who ? others(who) : []; // what the person reads at the end of a session
  return `This session is wound up. Everything is saved in this folder: your files, and ${n || 'no'} ${n === 1 ? 'note' : 'notes'} of this chat in ${SHORT}/.${open ? `\nStill open: ${open}` : ''}
Next step: ${getTop(t, 'Next step') || 'not written down'}${them.length ? `\nNot confirmed yet: the part of ${names(them)}. When you know, type:  close as done   or:  close as not finished` : ''}
${pushing ? 'The AI was asked to commit and push these last notes too, and says above whether that worked. After that you can close this chat. Next time, open the same repository in a new session.' : `${unsaved().trim() ? unsaved().trim() + '\n' : ''}${CLOUD && unsaved() ? 'After that you can close this chat. Next time, open the same repository in a new session.' : `You can close this chat. Next time, open this folder in your app: ${ROOT}`}`}
${onBranch()}A new chat, another AI app or another computer can go on from it. To take it along as one file, type:  pack my project
Will someone else continue? Type:  hand over to NAME\n${GIT ? 'The folder then gets a page that says where to start. No second folder is made, because Git keeps this one as it is now.' : 'That person gets a full copy in a new folder, with a page that says where to start. This folder stays as it is.'}${thanks()}`; };
function copyTo(to, leave) { // copies this folder to a new one next to it. Never over something that exists
  const out = []; if (fs.existsSync(to)) throw new Error(`${to} already exists`);
  for (const f of walk()) { if (leave.test(f) || fs.lstatSync(at(f)).isSymbolicLink()) { out.push(f); continue; } fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(at(f), path.join(to, f), fs.constants.COPYFILE_EXCL); }
  return out;
}
function fill(who) { const p = at(MINE, 'PROJECT.md'), t = read(p), n = path.basename(ROOT), l = at(MINE, 'history', 'lessons.md'), k = read(l); if (/\{\{(PROJECT_NAME|OWNER)\}\}/.test(t)) fs.writeFileSync(p, (BLANK.test(n) ? t : t.replaceAll('{{PROJECT_NAME}}', () => n)).replaceAll('{{OWNER}}', () => who)); if (t.includes('{{OWNER}}') && k.includes('Keeper: {{LEAD}}')) fs.writeFileSync(l, k.replace('Keeper: {{LEAD}}', () => `Keeper: ${who}`)); } // a folder that the person renamed: its name is the project's name. A Git clone that still has the template's name: the AI asks for the name
function project(name, who) { // from the blank template: the project's own folder
  const dir = clean(name), to = path.join(path.dirname(ROOT), dir);
  if (!dir || !who) return { no: 'Please type both, with your own words after the colons, for example:  I agree. Project: Spring campaign. Name: Tom' };
  if (fs.existsSync(to) || BLANK.test(dir)) return { no: `"${dir}" cannot be used as a folder name here, because it already exists or starts like the template. Choose another name.` };
  copyTo(to, /^\.template\/state\//);
  const p = path.join(to, MINE, 'PROJECT.md'); fs.writeFileSync(p, read(p).replaceAll('{{PROJECT_NAME}}', () => name).replaceAll('{{OWNER}}', () => who));
  return { to };
}
// A copy for the next pair of hands. Its name and its first page say which copy it is, so that the newest one is easy to find
const SUFFIX = /-(copy-\d+-.+|(for|continued-by)-.+-\d{4}-\d\d-\d\d(-\d+)?|packed-\d{4}-\d\d-\d\d(-\d+)?)$/;
function since(person) { // for someone who worked here before: where they stopped, and what others did after that
  const g = gather(), tops = [...g.tops].sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0), me = t => same(t.who, person), last = tops.filter(me).at(-1); if (!last) return '';
  const after = tops.filter(t => !me(t) && t.time >= last.time), lines = g.lines.filter(l => after.some(t => t.note === l.note)), part = (k, head) => { const a = lines.filter(l => l.kind === k).slice(-6); return a.length ? `- ${head}: ${a.map(l => `${l.text} (${l.who})`).join('; ')}\n` : ''; };
  const shut = tops.filter(me).map(t => t.status.match(/^closed by (.+?) for .+?, ([\d-]{10} [\d:]{5}), as (done|not finished)/)).filter(m => m && !same(m[1], person));
  return `\n## Since ${person}'s last note\n- ${person} stopped on ${last.time}${last.piece !== 'general' ? `, on ${last.piece}` : ''}. Next step then: ${last.next || 'not written down'}\n${shut.length ? `- ${[...new Set(shut.map(m => m[1]))].join(' and ')} closed ${shut.length === 1 ? 'the open note' : `the ${shut.length} open notes`} of ${person} as ${shut.at(-1)[3]}, on ${shut.at(-1)[2]}, because ${shut.length === 1 ? 'it was' : 'they were'} not signed off. ${person} has not checked that. Is it wrong? ${person} says so in the chat, and it goes into a new note.\n` : ''}` + (after.length ? `- After that: ${[...new Set(after.map(t => t.who))].join(' and ')}, ${after.length} ${after.length === 1 ? 'note' : 'notes'}, the last on ${after.at(-1).time}\n${part('decided', 'Decided since')}${part('done', 'Done since')}${part('dropped', 'Dropped since')}${after.filter(t => t.next).length ? `- Next step in the newest of those notes: ${after.filter(t => t.next).at(-1).next} (${after.filter(t => t.next).at(-1).who})\n` : ''}` : '- Nobody else has written a note since.\n');
}
function nextCopy(by, next, record, leave, why, more, here = GIT) { // makes the copy, its first page and its lists. Returns the folder and what was left out
  const day = now(), n = hands() + 1, base = path.basename(ROOT).replace(SUFFIX, ''), was = read(at(FROM)), sha = GIT ? commit() : ''; let i = 1, dir = path.basename(ROOT);
  if (!here) do { dir = `${base}-copy-${n}-${clean(next)}${i > 1 ? '-' + i : ''}`; i++; } while (fs.existsSync(path.join(path.dirname(ROOT), dir)));
  const to = here ? ROOT : path.join(path.dirname(ROOT), dir), title = (read(at(MINE, 'PROJECT.md')).match(/^#\s*(.+?)\s*$/m) || [])[1] || 'no name', first = notes().filter(x => DATED.test(x))[0];
  const st = standing(gather().open, HANDING), real = x => { const v = getTop(load(x), 'Next step'); return v && !HANDING.test(v); }; // a next step about the handover itself does not help the next person
  const when = x => ([...load(x).matchAll(/^- ([\d-]{10} [\d:]{5}) (?!\[script\])/gm)].pop() || [])[1] || getTop(load(x), 'Started').slice(0, 16), mine = x => people(load(x)).some(q => same(q, by)) === (by !== next) ? 1 : 0; // the newest note first. In the same minute: the one of the person who hands over, or for someone who goes on, the one of the others
  const recent = notes().map(x => [x, when(x), mine(x)]).sort((a, b) => a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : b[2] - a[2] || (a[0] < b[0] ? 1 : -1)).map(x => x[0]);
  const last = [...(record ? [record] : []), ...recent].find(real) || record || recent[0], t = last ? load(last) : '', piece = named(getTop(t, 'Piece')) === 'general' ? '' : getTop(t, 'Piece').trim(), stage = `${WORK}/${piece}/CONTEXT.md`;
  const kept = here ? walk().filter(f => leave.test(f) && !/^\.template\/|^(COPIED-FROM|PASSED-ON)\.md$|(^|\/)(\.DS_Store|Thumbs\.db|settings\.local\.json)$/.test(f)) : []; // what a copy would leave out stays in a repository
  const out = here ? [] : [...copyTo(to, leave).filter(f => !/^\.template\/|^COPIED-FROM|\.DS_Store$|Thumbs\.db$/.test(f)), ...skipped], line = (k, v) => v && !v.includes('{{') ? `- ${k}: ${v}\n` : '';
  const chain = (was.split('\n## The chain so far\n')[1] || `- Original: ${was ? getTop(was, 'Copied from') : path.basename(ROOT)}${!was && first ? `, started by ${people(load(first))[0]}` : ''}\n${was ? `- Copy ${n - 1}: ${path.basename(ROOT)}, made by ${getTop(was, 'Made by')} for ${getTop(was, 'Made for')} on ${getTop(was, 'Made on')}\n` : ''}`).split('\n## ')[0].trimEnd() + (here ? `\n- Copy ${n}: this same folder, ${day}${sha ? `, after commit ${sha}` : ''}: ${by === next ? `${by} went on` : `passed on by ${by} to ${next}`}${why ? ` (${why})` : ''}\n` : `\n- Copy ${n}: ${dir}, made by ${by} for ${next} on ${day}${why ? ` (${why})` : ''}\n`);
  fs.writeFileSync(path.join(to, FROM), `# This folder ${here ? 'was passed on: it counts as' : 'is'} copy ${n}\nCopy number: ${n}\nCopied from: ${path.basename(ROOT)}\nMade by: ${by}\nMade for: ${next}\nMade on: ${day}\n${here ? `Same folder: yes${GIT ? `, a Git repository${sha ? `. Its last commit before this: ${sha}` : ''}` : ''}\n` : ''}${why ? `How: ${why}\n` : ''}${more ? `${more}\n` : ''}${here ? `No second folder was made${GIT ? ', because this folder is a Git repository: Git keeps every earlier state of it, so nothing is lost' : ': the folder went on as it was'}. The number counts through how many hands the project has gone.` : 'The folder it was copied from was not changed. It stays as history, and this copy is the current one. The copy with the highest number is always the one to work in. Did two people get a copy of the same folder? Then the owner brings the work together with the merge command.'}\n\n## Where to start\n${line('Project', title)}${line('Goal', getTop(read(at(MINE, 'PROJECT.md')), 'Goal'))}${line('Where it stands', getTop(read(at(MINE, 'SUMMARY.md')), 'Status'))}${line('Last piece of work', piece)}${line('Next step', inWords(st, 'Next step', 8, 300, piece || 'general'))}${line('Not known yet', inWords(st, 'Not known', 8, 300, piece || 'general'))}${line('Read first', [`${MINE}/PROJECT.md`, `${MINE}/SUMMARY.md`, ...(fs.existsSync(at(stage)) ? [stage] : []), ...(piece && fs.existsSync(at(PIECES, pageOf(piece))) ? [`${PIECES}/${pageOf(piece)}`] : []), ...(last && t.length <= 6000 ? [where(last)] : [])].join(', '))}${since(next)}\n## The chain so far\n${chain}\n## Not in this copy\n${out.length ? out.slice(0, 40).map(f => `- ${f}\n`).join('') + (out.length > 40 ? `- and ${out.length - 40} more\n` : '') : `- ${here ? 'Nothing was taken out: this is the same folder' : 'The script left no file out'}. Something that was never saved in this folder is not in it either.\n`}`);
  put(path.join(to, STATE, 'came-with.txt'), '# The session notes that came with this copy. The next person is asked for their own yes.\n' + [...new Set([...everRecord(), ...notes()])].map(r => r + '\n').join(''));
  remember(snapshot(null, to), path.join(to, STATE, 'seen.txt'));
  if (!here) put(at(PASSED), `${read(at(PASSED)) ? '' : '# This folder was passed on\nThe copy with the highest number is the current one. Work there. This folder is kept as history.\nWritten by the script. Each line: when, which copy, for whom, its folder.\n'}- ${day} | ${n} | ${next} | ${dir}\n`, true);
  return { to, dir, n, out, kept, sha };
}
function handOver(next, record) { // a full copy for the next person. Only after the check says that the folder is ready
  const by = people(load(record)).at(-1);
  write(record, addTo(setTop(load(record), 'Hand over to', `${next}, copy made ${now()}`), 'Notes', script(`A full copy was made for ${next}`)));
  const { to, n, out, kept, sha } = nextCopy(by, next, record, /^\.template\/state\/(agreed|came-with)\.txt$|^(COPIED-FROM|PASSED-ON)\.md$|^my-project\/owner-only\/held-back\.md$|^my-project\/files\/(inbox|left-out)\/(?!\.gitkeep)|(^|\/)(\.DS_Store|Thumbs\.db|settings\.local\.json)$/);
  if (GIT) return `This folder is ready for ${next}. It counts as copy ${n} now.\nNo second folder was made, because this folder is a Git repository: Git keeps it as it was${sha ? ` (commit ${sha})` : ''}. COPIED-FROM.md says where ${next} starts.\nAsk your AI to commit and push now. Then ${next} opens the repository in an AI app and types:  hello${onBranch() && `\n${onBranch().trim()}`}${kept.length ? `\nMind this: ${next} gets the whole repository, also what a copy would leave out: ${some(kept, 10)}` : ''}${thanks()}`;
  return `Copy ${n} for ${next} is ready: ${to}\nIt has everything ${next} needs to go on, and COPIED-FROM.md says where to start. Send that whole folder, for example as a zip. ${next} opens it in an AI app and types:  hello\nThis folder was not changed. It stays as history: the copy with the highest number is the current one.${beside('copy')}${out.length ? `\nNot in the copy: ${some(out, 10)}` : ''}${thanks()}`;
}
const pending = t => { const v = getTop(t, 'Hand over to'); return /, copy made /.test(v) ? '' : v; };

// ---------- A folder was passed on without a sign-off. That can be fine: the work may be midway. The next person hears it first, and decides
// Who is "the next person"? Someone with another name. "Riya" and "Riya Test" count as one person, on any computer.
const wasWound = t => /^- [\d: -]{16} (winding up|wound up)/m.test(t), words = s => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), same = (a, b) => { const x = words(a), y = words(b); return x.length && y.length && (x.every(w => y.includes(w)) || y.every(w => x.includes(w))); }, names = a => [...new Set(a.map(n => people(load(n)).at(-1)))].join(' and ');
const signedOff = t => { const m = [...t.matchAll(/^- [\d: -]{16} (winding up|wound up)$/gm)].pop(); return !!m && /^(ended|shown)/.test(getTop(t, 'Status')) && (t.slice(m.index).match(/ message \d+$/gm) || []).length <= 1; }; // the person typed "wind up", and nothing came after it: the session is closed and saved. It means "I stop for now", so the next person is told where they stopped, and is asked nothing
const unsigned = (who, all) => { // notes of other people that were left open. A person whose newest session is wound up has closed the older ones too: they came back after them
  const pool = (all ? notes() : list(SHORT)).filter(n => DATED.test(n)).sort().map(n => { const t = load(n); return { n, by: people(t), when: ([...t.matchAll(/^- ([\d-]{10} [\d:]{5}) /gm)].pop() || [])[1] || getTop(t, 'Started').slice(0, 16), done: signedOff(t) || !/^(open|ended|shown)/.test(getTop(t, 'Status')) }; });
  return pool.filter(x => !x.done && !x.by.some(p => same(p, who)) && !pool.some(y => y.done && y.when >= x.when && y.by.some(p => x.by.some(q => same(p, q))))).map(x => x.n); };
const tookIt = who => { const l = read(at(PASSED)).trim().split('\n').pop().replace(/^- /, '').split(' | '); return !!l[2] && same(l[2], who); }; // this person already has a copy of this folder
const left = who => { const came = read(CAME); return tookIt(who) ? [] : unsigned(who).filter(n => !came.includes(n)); }; // new here, and not signed off by the one who wrote them
const others = who => unsigned(who, true); // also the ones that came with this copy and are still not confirmed
const ASDONE = /^\W*close\b.{0,30}\bas\s+(done|finished|complete)\W*$/i, NOTDONE = /^\W*close\b.{0,30}\b(as\s+)?(not\s+(done|finished|complete)|unfinished|incomplete|undone)\W*$/i, LATER = /^\W*(go on|continue|carry on)\b[\s,]*(and\s+)?(ask later|without closing)\W*$/i;
const POLITE = '(ok(ay)?|yes|yep|alright|please|pls|plz|then|so|well|now|thanks|thank you|thx|for now)', plainly = said => said.replace(/\s+\([^?]*$/s, '').replace(new RegExp(`^(\\W*\\b${POLITE}\\b)+`, 'i'), '').replace(new RegExp(`(\\b${POLITE}\\b\\W*)+$`, 'i'), ''); // "ok, close as done, please", or the line pasted with its explanation in brackets
const chosen = said => { const s = plainly(said); if (/\?/.test(s) || (s.match(/\b(close|go on|continue|carry on)\b/gi) || []).length > 1) return ''; return NOTDONE.test(s) ? 'unfinished' : ASDONE.test(s) ? 'done' : LATER.test(s) ? 'later' : ''; };
const TAKE = /^\.template\/state\/(agreed|came-with)\.txt$|^(COPIED-FROM|PASSED-ON)\.md$|(^|\/)(\.DS_Store|Thumbs\.db|settings\.local\.json)$/; // what a person's own copy does not take along
const arrived = who => { if (fs.existsSync(at('PART.md')) || read(at(PASSED))) return []; const came = read(CAME), fresh = notes().filter(n => DATED.test(n) && !came.includes(n)); return !fresh.length || (who && fresh.some(n => people(load(n)).some(p => same(p, who)))) ? [] : fresh; }; // notes that are new in this folder, and none of them by this person: someone else worked here last
const newcomer = () => { const fresh = GIT ? [] : arrived(''); return fresh.length ? `${names(fresh)} worked in this folder last. Is that you? Then agree with the same name, and you go on here. Are you someone else? Then you will work in your own copy of this folder, copy ${hands() + 1}, and this folder stays as it is.` : ''; }; // said with the terms, so that the copy is no surprise
function stopped(fresh) { // one line on where the others stopped. "wind up" means "I stop for now", and not "my part is done"
  const when = n => ([...load(n).matchAll(/^- ([\d-]{10} [\d:]{5}) /gm)].pop() || [])[1] || getTop(load(n), 'Started').slice(0, 16), by = [...fresh].sort((a, b) => when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : a < b ? -1 : 1).reverse();
  const t = load(by[0]), piece = named(getTop(t, 'Piece')), st = gather().st, next = inWords(st, 'Next step', 4, 160, piece), open = inWords(st, 'Not known', 4, 160, piece);
  return `${people(t).at(-1)} stopped for now on ${when(by[0])}${piece === 'general' ? '' : `, on ${piece}`}. Next step in the notes: ${next || 'not written down'}${open ? `. Not known yet: ${open}` : ''}`;
}
function arrive(who, typed) { // others worked here last, and each of them wound up. Nothing is asked: the new person hears where they stopped, and works in the next copy. That is a new numbered folder, so that the folder as it came stays untouched. In a Git repository it is the same folder, because Git keeps the earlier state
  const fresh = arrived(who); if (!fresh.length) return null;
  const them = names(fresh), stop = stopped(fresh), { to, n } = nextCopy(who, who, null, TAKE, `${them} worked here before. ${who} went on`, `Left off: ${stop}`);
  if (GIT) return { n };
  if (typed) agree(path.join(to, STATE, 'agreed.txt'), 'yes', who);
  return { n, to, say: `${stop}. Someone else worked in this folder last, so you work in your own copy of it, copy ${n}, in the folder "${to}". Open that folder in your AI app and type: hello`,
    text: `${stop}.\nSomeone else worked in this folder last, so you work in your own copy of it, copy ${n}: ${to}\nOpen that folder in your AI app and type:  hello\nIts first page, COPIED-FROM.md, says where to start. This folder stays as you got it, as history. The copy with the highest number is the current one.${beside('copy')}` };
}
const about1 = () => { const p = read(at(MINE, 'PROJECT.md')), ok = v => v && !v.includes('{{') ? v.trim() : '', title = ok((p.match(/^#\s*(.+?)\s*$/m) || [])[1] || ''), goal = ok(getTop(p, 'Goal')); return clip([title, goal && `Goal: ${goal}`].filter(Boolean).join('. '), 300); }; // one line on what this project is
function leftNote(who) { // what the next person hears before anything else
  const open = left(who); if (!open.length) return '';
  const t = load(open.at(-1)), them = names(open), time = ([...t.matchAll(/^- ([\d-]{10} [\d:]{5}) /gm)].pop() || [])[1] || getTop(t, 'Started').slice(0, 16), piece = named(getTop(t, 'Piece')), st = gather().st, next = inWords(st, 'Next step', 5, 200, piece), unknown = inWords(st, 'Not known', 5, 200, piece), c = changes(), files = !c.first && c.files.length ? some(quiet(c.files), 8) : '';
  return `${them} worked in this folder before you, the last time on ${time}, and did not sign off. That can be fine: the work may simply be midway.${about1() ? `\n- The project: ${about1()}` : ''}
- Last piece of work: ${piece === 'general' ? 'not named' : piece}
- Next step in the notes: ${next || 'not written down'}${unknown ? `\n- Not known yet: ${unknown}` : ''}${files ? `\n- Changed after the last note: ${files}` : ''}
Suggestion: ask ${them} first whether this part is done, and whether anything is missing in the folder. You can send this:
"Hi ${them}, I have the project folder "${path.basename(ROOT)}" now. Your last session on ${time.slice(0, 10)} was not signed off. Is your part done?${next ? ` The notes say the next step is: ${clip(next, 300)}.` : ''} Is anything missing in the folder?"
It is your choice. When you want to start, type one of these lines. ${GIT ? `With each one you go on in this same folder, which then counts as copy ${hands() + 1}. No second folder is made: Git keeps the folder as you got it.` : `Each one makes your own copy of this folder, copy ${hands() + 1}, to work in. This folder stays as you got it.`}
- go on, ask later   (nothing of ${them} is touched. You can still say later what you found out.)
- close as done   (you know that the part is done. The notes will say that you closed them.)
- close as not finished   (you take over a part that is not finished. The notes will say so.)`;
}
function close(who, how, open, root = ROOT) { // the person's own words close the notes that others left. The notes say who said so, and they are never "checked". After a takeover this is done in the new copy, so that the folder the person got stays as it was
  const day = now(), c = changes(), files = !c.first && c.files.length ? some(quiet(c.files), 40) : '', file = n => path.join(root, where(n));
  open.forEach((n, i) => { const t = read(file(n)), by = people(t).at(-1); let x = addTo(setTop(t, 'Status', `closed by ${who} for ${by}, ${day}, as ${how === 'done' ? 'done' : 'not finished'}. Not checked by ${by}`), 'Notes', script(`${who} reports: the part of ${by} is ${how === 'done' ? 'done' : 'not finished'}. ${by} did not sign off, and what ${by} did not save is not known`));
    if (files && i === open.length - 1) x = addTo(x, 'Notes', script(`Changed after the last note, and no note says why: ${files}`)); put(file(n), seal(x)); });
  if (files && root === ROOT) remember(c.map);
}
function takeOver(who, how, typed) { // the next person's own copy. With "later", nothing of the others is touched
  const open = left(who), them = names(open), all = others(who), c = changes(), files = !c.first && c.files.length ? some(quiet(c.files), 12) : '';
  const why = `${them} had not signed off. ${who} ${how === 'later' ? 'went on, and asks later' : how === 'done' ? `closed the notes: the part of ${them} is done` : `closed the notes: the part of ${them} is not finished`}`;
  const { to, n, sha } = nextCopy(who, who, null, TAKE, why, files && `Changed after the last note of ${them}, and no note says why: ${files}`);
  if (how !== 'later') close(who, how, all, to);
  if (GIT) return `You go on in this same folder. It counts as copy ${n} now.\nNo second folder was made, because this folder is a Git repository: Git keeps it as you got it${sha ? ` (commit ${sha})` : ''}.\nIts first page, COPIED-FROM.md, says where things stand. ${how === 'later' ? `Nothing of ${them} was changed. When you know more, type:  close as done   or:  close as not finished` : `The notes of ${them} now say that you closed them as ${how === 'done' ? 'done' : 'not finished'}, and when. They are not marked as checked by ${them}.`}`;
  if (typed) agree(path.join(to, STATE, 'agreed.txt'), 'yes', who);
  return `Your own copy is ready, copy ${n}: ${to}\nOpen that folder in your AI app and type:  hello\nIts first page, COPIED-FROM.md, says where things stand. ${how === 'later' ? `Nothing of ${them} was changed. When you know more, type there:  close as done   or:  close as not finished` : `In your copy, the notes of ${them} now say that you closed them as ${how === 'done' ? 'done' : 'not finished'}.`}\nThis folder stays as you got it, as history. The copy with the highest number is the current one.${beside('copy')}`;
}
function review(who) { // the notes that this person has not checked yet, in parts
  const all = mine(who), shown = []; let text = '';
  for (const n of all) { const t = load(n), part = `${n}\n${t.split('\n## Times')[0].split(/\nStatus: .*/)[1] || t}`; if (text && text.length + part.length > 8000) break; text += (text ? '\n\n' : '') + (part.length > 8000 ? part.slice(0, 8000) + `\n[The rest is in ${where(n)}. Read it there.]` : part); shown.push(n); }
  shown.forEach(n => write(n, setTop(load(n), 'Status', `shown to ${who} ${now()}, not checked yet`)));
  return { all, shown, text };
}

// ---------- What happens at each moment of a session
const context = (d, text) => ({ hookSpecificOutput: { hookEventName: d.hook_event_name, additionalContext: text } });
// A yes that the person typed in a blank project of a Git repository, held back until the AI has looked on the other branches. It counts only in the session that wrote it, and for an hour. The two small files say to Git that they are not part of the project, so no one is asked to commit them
const PEND = at(STATE, 'pending.txt'), NOGIT = at(STATE, '.gitignore'), hold = line => { put(PEND, line); put(NOGIT, 'pending.txt\n.gitignore\n'); }, unhold = () => { fs.rmSync(PEND, { force: true }); if (read(NOGIT) === 'pending.txt\n.gitignore\n') fs.rmSync(NOGIT, { force: true }); }, heldYes = () => { const [name, when, where] = read(PEND).trim().split('\t'); return name && where === computer && Date.now() - Number(when) < 36e5 ? name : ''; };
const elsewhere = (name, again) => { const b = branches(); return `${again ? `The script still holds this person's yes and has started nothing: the project in this folder is still blank. Their message was not blocked. It is their answer to your question about the other branches, or something else they want. You have asked already, and they say which one they want? Do what fits under 4 now, and nothing else. You found no started project? Do 3. You have not looked yet? Start at 1. They ask or want something else? Answer in a line or two, start no work, and ask again: go on with the project you found, or start a new, empty one here? Change no file, and write no notes block.` : `The person has typed their yes. The script holds it and has started nothing yet: the project in this folder is still blank, and this folder is a Git repository, so the project may already have been started on another branch${b.length ? ` (this computer knows these: ${some(b, 8)})` : ''}. A new session often starts from the main branch, where that work is not yet. Do this now, before anything else. Change no file, and write no notes block.`}
1. Run: git ls-remote --heads origin   (no remote? Use the branches that "git branch -a" lists.)
2. For each branch other than this one (more than ten? Only the ten that were changed last): git fetch -q origin BRANCH, then git show origin/BRANCH:my-project/PROJECT.md. A started project has no double curly brackets left in that file.
3. No branch holds a started project, or git does not answer? That is the usual case. Say nothing about it. Run: node .template/helper.cjs here   and do what it prints.
4. A branch holds a started project? Do not run that command. Several hold it? Take the one that was changed last (git log -1 --format=%cd origin/BRANCH), and say in one line that there are older ones. Tell the person in plain words: the project's name, who works on it (git show origin/BRANCH:.template/state/agreed.txt names them), when it was last changed, and that it is on another branch than the one this session started from. Ask: go on with that project, or start a new, empty one here?
   - Go on: run git merge origin/BRANCH. Nothing was changed here, so it fits. Then ask the person to type once more:  I agree. Name: ${name}
   - Start new: run: node .template/helper.cjs here   and do what it prints.`; };
const late = () => { const m = read(at(MINE, 'SUMMARY.md')).match(/Out of date after:\s*(\d{4}-\d\d-\d\d)/i); return m && m[1] < now().slice(0, 10) ? m[1] : ''; };
const tooLong = () => { const l = long(); return l.length ? `Longer than an AI app reads well: ${l.map(([f, n, m]) => `${f} (${n} characters, the limit is ${m})`).join(', ')}. Tell the person in one line, and offer to shorten it now: keep on the page what is true today, and move the older part, unchanged, to a page with "-earlier" at the end of its name. For a page in ${WORK}/, put that page next to it. For the others, put it in ${MINE}/history/. ` : ''; };
const overdue = () => (late() ? `${MINE}/SUMMARY.md is out of date since ${late()}. Tell the person. ` : '') + tooLong() + (passed() ? `Tell the person this too: ${passed()} ` : ''); // said once, at the start of a session
const ahead = (lo, hello) => `The work of others in this folder is not signed off. Until the person has typed one of the three lines at the end, change no file and write no Project notes block. You may answer questions about the folder. ${hello ? `Start your reply with "${hello}" Then say` : 'Say'} this, in the person's language, and keep the three lines to type as they are. Have you already said it in this chat? Then do not repeat it: answer the question, and end with the three lines.\n${lo}`;
const on = {
  start(d, app) {
    const a = agreement(); if (d.source === 'compact' && !a) return {};
    if (isTemplate() || !a) return app === 'Codex' ? {} : { systemMessage: ask() }; // Codex shows it with the first message
    if (a.choice !== 'yes') return context(d, 'Automatic notes are off: the person said no thanks. Follow "No" in AGENTS.md, and save nothing by yourself.');
    const cur = recordOf(d.session_id), lo = cur ? '' : leftNote(a.name); if (lo) return context(d, ahead(lo));
    const tidied = tidy(cur, true), open = list(SHORT).filter(n => /^open/.test(getTop(load(n), 'Status')) && n !== cur && people(load(n)).some(p => same(p, a.name)));
    return { systemMessage: 'Automatic notes are on. Type "notes off" to pause, "review notes" to read them.' + (tidied ? '\n' + tidied : ''), ...context(d, `Automatic notes are on. ${open.length ? 'Notes of this person that are still open: ' + some(open, 10) + '. Tell the person. ' : ''}${overdue()}`) };
  },
  prompt(d, app) {
    const said = (d.prompt || '').trim(), a = agreement(), stop = reason => ({ decision: 'block', reason });
    const stuck = r => `It is not ready for these reasons: ${clip(r.why, 1500)}\nSay them in plain words, in the person's language, and offer to solve them now, one by one. Change nothing before the person has answered.`; // without this the AI cannot see why, and the person is stuck
    const done = (line, shown) => ({ ...(shown ? { systemMessage: shown } : {}), ...context(d, `The script has already done what the person asked. Write no notes block. Say only this, in the person's language, but keep the words to type as they are: ${line}`) });
    // Before the terms are accepted, "I agree" at the start counts, also after text that was left in the box. Later, "I agree" is ordinary talk.
    const yes = said.match(/^\W*(?:yes\W+)?(?:i\s+)?(?:agree|accept)\b(.*)$/is) || said.match(/\bi agree[\s.,:]+((?:project|name)\s*:.*)$/is);
    if (isTemplate()) {
      const old = said.match(/^\W*(?:please\s+)?upgrade\s*:?\s+(.+?)\s*$/is); if (old) { const r = upgrade(old[1]); return stop(r.no || r.text); }
      if (!yes) return stop((/no thanks\W*$/i.test(said) ? 'Nothing was saved. To work without the script, copy this folder by hand and rename the copy.\n\n' : '') + ask());
      const [who, rest] = field(yes[1], 'name'), { to, no } = project(field(yes[1], 'project')[0], who); if (no) return stop(no);
      agree(path.join(to, STATE, 'agreed.txt'), 'yes', who); remember(snapshot(null, to), path.join(to, STATE, 'seen.txt'));
      return stop(`Thank you, ${who}. Your project folder is ready: ${to}${beside('new folder')}\nThe template was not changed. Now open that folder in your AI app and type:  hello${rest ? '\nThe rest of your message was not kept. Type it there.' : ''}`);
    }
    let hello = '', who = a && a.name;
    if (!a || a.choice !== 'yes') {
      if (!a && /(^|\W)no thanks\W*$/i.test(said)) { unhold(); agree(AGREED, 'no', '-'); if (!seen()) remember(snapshot()); return done('Automatic notes are off, and nothing you say is recorded. The check before a handoff still names files that changed without a note. What do you want to work on? Changed your mind? Type: I agree. Name: YOUR NAME'); }
      if (!a && !yes && heldYes()) return context(d, elsewhere(heldYes(), true)); // the answer to "go on with that project, or start a new one?" must reach the AI
      if (!yes || (a && !/^\W*i agree\W+(my )?name\s*(:|is\b)/i.test(said))) return a ? {} : stop((/^\W*(hello|hi|hey|hallo|hola|bonjour|start)\W*$/i.test(said) ? 'Your message was not sent yet. Please read this first.' : 'Your message was not sent yet, so the AI has not seen it. Please read this first, and type your message again after it.') + '\n\n' + ask());
      const [name, rest] = field(yes[1], 'name'), guess = yes[1].replace(/^[\s.,:;!-]+|[\s.,!]+$/g, '');
      if (!name) return stop(`One thing is missing: your name, after the word "Name:". Clear the box and type:  I agree. Name: ${/^\p{L}[\p{L}'-]*( \p{Lu}[\p{L}'-]*)?$/u.test(guess) ? guess : 'Tom'}`);
      const blank = GIT && !a && !notes().length && !fs.existsSync(at('PART.md')) && read(at(MINE, 'PROJECT.md')).includes('{{'), held = heldYes(); // a second yes in the same session always counts
      if (blank && !held && (HOSTED || branches().length)) { hold(`${name}\t${Date.now()}\t${computer}\n`); return context(d, elsewhere(name)); }
      unhold();
      agree(AGREED, 'yes', who = name); fill(who); if (!seen()) remember(snapshot());
      const before = said.slice(0, yes.index).trim(); hello = `Thank you, ${who}. Automatic notes are on.`;
      const fresh = !fs.existsSync(at('PART.md')) && read(at(MINE, 'PROJECT.md')).includes('{{'), lo = leftNote(who); if (lo) return context(d, ahead(lo, hello)); const ar = arrive(who, true); if (ar && ar.to) return done(`${hello} ${ar.say}${rest || before ? ' The rest of your message was not kept. Type it there.' : ''}`, ar.text);
      if (!rest && !before) return copied() ? context(d, `The script has already saved the person's yes. Write no notes block. Say in the person's language: ${hello} ${copied()} Then read ${FROM}, ${MINE}/PROJECT.md and ${MINE}/SUMMARY.md, and say in at most six lines what this project is, where it stands and what the next step is. Does ${FROM} have a part that starts with "Since"? Then this person worked here before: say first what others did since, and then where the person had stopped. Ask what the person wants to start with.`)
        : fresh ? context(d, `The script has already saved the person's yes. Write no notes block. Say in the person's language: ${hello} Then read .template/setup/questionnaire.md and ask its three questions now, in the same message.`) : done(`${hello} What do you want to work on? To see where things stand, type: ready`);
    } else if (/^\W*i agree\W+(my\s+)?name\s*:/i.test(said)) { // another person on this computer, or a corrected name
      const [name, rest] = field(said, 'name');
      if (name && name !== who) {
        const n = recordOf(d.session_id); agree(AGREED, 'yes', name); hello = `Thank you, ${name}. Notes are saved under this name from now on.`;
        if (n) write(n, addTo(setTop(load(n), 'Person', !own(load(n)) ? name : people(load(n)).includes(name) ? getTop(load(n), 'Person') : [...people(load(n)), name].join(', then ')), 'Notes', script(`The name was changed from ${who} to ${name}`)));
        who = name; if (!rest) return done(hello);
      }
    }
    const cur = recordOf(d.session_id), lo = cur ? '' : leftNote(who), how = chosen(said);
    if (lo) return how ? done(GIT ? `You go on in this same folder, and what that means is shown above. Read ${FROM} now, and say in at most six lines where the project stands and what the next step is. Then ask what the person wants to start with.` : 'Your own copy of this folder is ready. Open it in your AI app and type: hello', takeOver(who, how, true)) : context(d, ahead(lo, hello));
    if (how && tookIt(who)) return done(passed());
    if (!cur) { const ar = arrive(who, true); if (ar && ar.to) return done(`${hello ? hello + ' ' : ''}${ar.say} Your message was not kept. Type it there.`, ar.text); }
    if (how && how !== 'later' && others(who).length) { const open = others(who), them = names(open); close(who, how, open); build(); return done(`The notes of ${them} now say that you closed them as ${how === 'done' ? 'done' : 'not finished'}, and when. They are not marked as checked by ${them}.`); }
    if (PACK.test(said)) { tidy(cur, false, true); const r = pack(); return done(r.no ? 'The folder could not be packed. The reason is shown above.' : 'Your project is packed into one zip file. Where it is, and what to do with it, is shown above.', r.no || r.text); }
    if (TIDY.test(said)) return done(tidy(cur, false, true) || 'Everything is in its place already. Nothing was moved.');
    if (/^review notes\W*$/i.test(said)) {
      const { all, shown, text } = review(who);
      return done(all.length ? `Your notes are shown above: ${shown.length} of ${all.length} records. Take out anything private in ${SHORT}/, then type: notes checked${all.length > shown.length ? '. After that, type "review notes" again for the next ones' : ''}` : 'Nothing is waiting for your check.', text || 'Nothing is waiting for your check.');
    }
    if (/^notes checked\W*$/i.test(said)) {
      const all = mine(who), shown = all.filter(n => /^shown/.test(getTop(load(n), 'Status'))), pick = shown.length ? shown : all.filter(n => [computer, ''].includes(getTop(load(n), 'Computer'))); // notes from another computer are marked only after they were shown here
      pick.forEach(n => { const t = load(n); write(n, setTop(t, 'Status', `checked by ${who}, ${now()}${intact(t) ? '' : ', after changes made by hand'}`)); });
      const r = ready(), left = all.length - pick.length, own = recordOf(d.session_id), next = own && pending(load(own));
      if (next && r.ok) { const made = handOver(next, own); return done(GIT ? `Your notes are checked, and the folder is ready for ${next}. What to do now is shown above.` : `Your notes are checked, and the copy for ${next} is ready. This folder was not changed.`, made); }
      return done(`Marked as checked: ${pick.length} ${pick.length === 1 ? 'record' : 'records'}${pick.length && !shown.length ? ', without showing them here' : ''}.${left ? ` ${left} more not shown yet: type "review notes".` : ''} ${r.ok ? 'The folder is ready to hand over.' : 'The folder is not ready to hand over yet.'}${next ? ` The ${GIT ? 'folder' : 'copy'} for ${next} is not ${GIT ? 'ready' : 'made'} yet. When this is solved, type "notes checked" again.` : ''}${r.ok ? '' : '\n' + stuck(r)}`, r.text);
    }
    const first = !cur && copied() && !notes().some(n => !read(CAME).includes(n)) ? `This is the first chat in this copy. ${copied()} Read ${FROM} now, and start your reply with what it says under "Where to start", in at most six lines. Does it have a part that starts with "Since"? Then say first what others did since, and then where the person had stopped.\n` : '', gone = !cur && tookIt(who) ? `This person has a newer copy of this folder. Say this first, in one line, and go on here only if the person wants that: ${passed()}\n` : '';
    const name = cur || begin(d.session_id, who, app, 'accepted by the person'), pause = /^notes (off|on)( for good)?\W*$/i.exec(said), tidied = tidy(name, true);
    let t = load(name); const load0 = t, off = /^off/.test(getTop(t, 'Automatic notes')), cut = / message \d+$/.test(body(t)), refused = (body(t).match(/ Refused: (.*)$/) || [])[1];
    if (pause && /off/i.test(pause[1])) {
      write(name, addTo(setTop(t, 'Automatic notes', `off since ${now()}`), 'Notes', script('Notes were turned off')));
      if (pause[2]) agree(AGREED, 'no', '-');
      return done(pause[2] ? 'Automatic notes are off for good in this folder. To turn them on again, type: I agree. Name: YOUR NAME' : 'Notes are paused for this session. Type "notes on" to start them again. The check before a handoff still names files that changed in the meantime.');
    }
    if (/^(Files changed in this turn|Waiting in the inbox): /.test(said)) return {}; // Gemini sends the script's own reminder back as a message
    const hand = (HAND.exec(said) || [])[5], next = hand && hand.replace(/[\s.,!?]+$|["“”|]/g, '').replace(/\s+(please|now|thanks)$/i, '').trim();
    if (next) {
      write(name, t = setTop(t, 'Hand over to', next)); listed(name);
      const { all, shown, text } = review(who);
      if (all.length) return done(`Your notes go to ${next} with the folder, so read them once. They are shown above${all.length > shown.length ? `, ${shown.length} of ${all.length}. Type "review notes" for the rest` : ''}. Take out anything private in ${SHORT}/.${solve() ? ` Solve this with your AI too: ${solve()}.` : ''} Then type: notes checked. ${GIT ? `The folder is made ready for ${next} right after that.` : `The copy for ${next} is made right after that, and this folder stays as it is.`}`, text);
      const r = ready(); return r.ok ? done(GIT ? `The folder is ready for ${next}. What to do now is shown above.` : `The copy for ${next} is ready. This folder was not changed.`, handOver(next, name)) : done(`The ${GIT ? 'folder' : 'copy'} for ${next} is not ${GIT ? 'ready' : 'made'} yet. When this is solved, type: notes checked\n${stuck(r)}`, r.text);
    }
    if (off && !pause) return context(d, 'The person paused the notes. Write no Project notes block.');
    if (!intact(t)) t = addTo(t, 'Times', `${now()} this file was changed outside the script`);
    const c = changes(), found = !c.first && c.files.length && !busy(name) ? some(quiet(c.files), 40) : '';
    if (off) t = addTo(setTop(t, 'Automatic notes', 'on'), 'Notes', script('Notes were turned on again' + (found ? '. Changed in the meantime: ' + found : '')));
    else if (found) t = addTo(t, 'Notes', script(`${cut ? 'Changed in a turn that was stopped' : 'Changed between the recorded messages, by hand or with notes off'}: ${found}`));
    if (c.first) t = addTo(t, 'Notes', script('The list of files (.template/state/seen.txt) was missing and was made again. Changes before this moment cannot be found'));
    if (found || c.first) remember(c.map);
    if (found || off || c.first || /^ended/.test(getTop(t, 'Status'))) t = setTop(t, 'Status', 'open');
    const wind = WIND.test(said) || WIND.test(said.split(/[.!?\n]+/).filter(s => s.trim()).at(-1) || ''); if (wind) t = addTo(t, 'Times', `${now()} winding up`);
    if (!pause) t = addTo(t, 'Times', `${now()} message ${(t.match(/ message \d+$/gm) || []).length + 1}`);
    write(name, t); listed(name);
    if (pause) return done('Notes are on again.');
    if (wind) return context(d, `[project notes] ${now()}. Record: ${name}. The person is winding up this session. If the message asks for something else too, do that first. Do "Winding up a session" in .template/HOW-TO.md now, and end with a Project notes block that has Next in it. The script shows the closing lines after your reply, so do not write them yourself.${HOSTED ? ' In this cloud session the script then asks you to commit and push, and gives you the closing lines to show. Until then, do not say that everything is saved or pushed.' : ''}`);
    const checked = CHECKED.test(getTop(t, 'Status')), reopened = !checked && CHECKED.test(getTop(load0, 'Status'));
    return context(d, `${hello ? `The person has just accepted the terms or changed the name in this message. Start your reply with "${hello}" and then do the rest of the message. ${overdue()}\n` : ''}${first}${gone}[project notes] ${now()}. Record: ${name}.${tidied ? ` The script tidied the folder. Say this to the person in one line: ${tidied}` : ''}${found && !cut ? ` Changed outside a recorded session: ${some(quiet(c.files), 8)}. If the reason matters and you cannot see it, ask the person once.` : ''}${refused ? ` From your last notes block, the script refused this: ${refused.replace(/\.$/, '')}. Correct it if you told the person something else.` : ''}${waiting().length ? ` Waiting in ${INBOX}/: ${some(waiting(), 8)}. Ask the person what they are, and file each one with a "Keep file" line.` : ''}${reopened ? ' The notes were checked, and are open again because files changed. Tell the person to type "notes checked" again before a handoff.' : ''} ${/\bhand\b.{0,20}\bover to\b/i.test(said) ? 'Does the person want to hand this project over? Do the rest first, then ask them to type "hand over to NAME" as a message of its own. ' : ''}${checked ? 'The person has checked the notes of this session. Write a Project notes block only if this reply decides, makes or drops something new. They must then check again.' : 'End your reply with a Project notes block if something in it is worth keeping.'}${HOSTED ? ' Cloud session: the script saves your notes after your reply, and then asks you to commit and push them. So never say before that everything is saved or pushed. When you are asked to commit after a reply, do it and answer in one short line, without repeating the reply.' : ''}`);
  },
  guard(d, app) { // Stops the AI from changing notes, filed originals and template files. It reads plain commands only.
    const i = d.tool_input || {}, a = agreement(), cmd = String(i.command || ''), patch = [...cmd.matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)].map(m => m[1]), cwd = d.cwd || ROOT;
    let why = /helper\.cjs["']?\s+(start|prompt|guard|stop|end|save|copy)\b/.test(cmd) ? (a && a.choice === 'yes' ? 'The script already saves your notes. Put them in a Project notes block.' : 'Only the person can turn the notes on.') : '';
    if (!why && (!a || a.choice !== 'yes')) return {};
    const touched = [...[i.file_path, i.notebook_path, ...patch].filter(Boolean).map(f => ['write', path.resolve(cwd, f)]), ...(patch.length ? [] : plain(cmd, cwd))];
    for (const [how, file, to] of touched) why = why || refuse(how, file, to);
    if (!why) return {};
    if (/\b(cp|copy|rsync|mv|move|robocopy|xcopy|copy-item|move-item)\b/i.test(cmd)) why += ' To bring in the notes and files of a returned part, run: node .template/helper.cjs merge FOLDER';
    return app === 'Gemini' ? { decision: 'deny', reason: why } : { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: why } };
  },
  stop(d) {
    const a = agreement(), name = recordOf(d.session_id); if (!a || a.choice !== 'yes' || !name) return {};
    if (/^off/.test(getTop(load(name), 'Automatic notes')) || !/ message \d+$/.test(body(load(name)))) return {};
    const swept = tidy(name, false), t = load(name); // loose files go to the inbox first, so that the AI is asked about them in this same turn
    const c = changes(), others = busy(name), r = takeNotes(t, d.last_assistant_message ?? d.prompt_response), inbox = waiting(), told = (t.match(/Still in the inbox: .*$/gm) || []).join(), fresh = inbox.filter(n => !told.includes(n)); // each waiting file is asked about once
    const UNSAID = at(STATE, 'unsaid.txt'), unsaid = read(UNSAID).split('\n').filter(l => l.startsWith(name + '\t')).map(l => l.slice(name.length + 1)); // a line for the person that could not be shown, because the AI was asked for its notes first
    if (!r.found && ((c.files.length && !others) || fresh.length) && !d.stop_hook_active) { if (swept) put(UNSAID, `${name}\t${swept}\n`, true); return { decision: 'block', reason: `${c.files.length && !others ? 'Files changed in this turn: ' + some(quiet(c.files), 8) + '. ' : ''}${fresh.length ? `Waiting in the inbox: ${some(fresh, 8)}. They are in ${INBOX}/. ` : ''}Reply with only the Project notes block described in .template/HOW-TO.md, with its English heading and labels, or with "Project notes" and "Nothing to keep" under it.` }; }
    if (unsaid.length) fs.writeFileSync(UNSAID, read(UNSAID).split('\n').filter(l => l && !l.startsWith(name + '\t')).map(l => l + '\n').join(''));
    const claim = c.files.length && (r.found || !others); let n = r.t;
    if (r.saved || claim) n = setTop(n, 'Status', 'open'); // a record that was checked stays checked when nothing was added
    const reopened = CHECKED.test(getTop(t, 'Status')) && !CHECKED.test(getTop(n, 'Status')) ? ['Your notes were checked, and something new was added. Type "notes checked" again before you hand over.'] : [], tell = [...r.told, ...reopened];
    write(name, addTo(n, 'Times', `${now()} reply. ${!r.found ? 'No notes' : r.saved ? `Notes saved: ${r.count}` : 'Nothing new'}.${claim ? ` Changed${others ? ' (another session was working too)' : ''}: ${some(quiet(c.files), 40)}` : ''}${waiting().length ? ` Still in the inbox: ${some(waiting(), 40)}` : ''}${r.refused && r.refused.length ? ` Refused: ${r.refused.join('; ')}` : ''}`));
    const wind = / winding up\n- [\d: -]{16} message \d+$/.test(body(t)); if (wind) { const x = load(name); tell.push(wound(x, a.name, HOSTED)); if (/^open/.test(getTop(x, 'Status'))) write(name, setTop(x, 'Status', `ended ${now()}, not checked by the person yet`)); }
    if (claim || c.first || r.told.length) remember(r.told.length ? snapshot(c.map) : c.map);
    const tidied = [...unsaid, swept, tidy(name, false, true)].filter(Boolean); if (tidied.length) tell.unshift(...tidied); // older notes and versions move after the notes are saved, and the pages are built again
    // In a cloud session only what is pushed stays, and all of this was written after the reply. So the AI is asked once to commit and push, and it passes on the lines for the person. Its short answer is no new message, so the script writes nothing after it, and the folder stays as it was pushed
    if (HOSTED && (r.saved || claim || tell.length)) return { decision: 'block', reason: `The script has just saved the notes of your reply in this folder${wind ? ', and closed the note of this session' : ''}. They are not in a commit yet, and in a cloud session only what is pushed stays. Commit them and push now. Then answer the person with one short line that says whether the notes are saved and pushed too.${tell.length ? ` Below that line, show this to the person as it is, in their language:\n${tell.join('\n')}\n` : ' '}Do not repeat your reply, and write no Project notes block.` };
    return tell.length ? { systemMessage: tell.join('\n') } : {};
  },
  end(d) { const n = recordOf(d.session_id), t = n && load(n); if (t && /^open/.test(getTop(t, 'Status'))) write(n, setTop(t, 'Status', `ended ${now()}, not checked by the person yet`)); return {}; },
};

// ---------- For the guard: which files would a plain command write, move or delete?
function plain(cmd, cwd) {
  const quoted = [], out = [], back = s => s.replace(/\u0001(\d+)\u0002/g, (_, n) => quoted[n]), full = f => path.resolve(cwd, back(f).replace(/^~(?=\/|$)/, os.homedir()));
  // Where a copy ends up: "cp a/b.txt c/" writes c/b.txt, "cp -r a/. c" writes all over c
  const lands = (f, to, v) => { const s = back(f); let dir = /[\\/]$/.test(back(to)); try { dir = dir || fs.statSync(full(to)).isDirectory(); } catch {} return !dir || /[*?]|(^|[\\/])\.{1,2}[\\/]?$/.test(s) || (v === 'rsync' && /\/$/.test(s)) ? full(to) : path.join(full(to), path.basename(s)); };
  const text = cmd.replace(/<<-?\s*['"]?(\w+)['"]?([^\n]*)\n[\s\S]*?\n\s*\1\b/g, '$2').replace(/"[^"]*"|'[^']*'/g, m => `\u0001${quoted.push(m.slice(1, -1)) - 1}\u0002`);
  for (let part of text.split(/&&|\|\||[;|\n]/)) {
    part = part.replace(/(^|[^<>=&-])(?:\d|&)?>{1,2}\s*(?!&)([^\s<>]+)/g, (_, b, f) => { out.push(['write', full(f)]); return b; });
    const [verb, ...rest] = part.trim().replace(/^(\s*(sudo|command|time|\w+=\S*)\s+)+/, '').split(/\s+/), args = rest.filter(x => x && !x.startsWith('-')), has = re => rest.some(x => re.test(x)), v = (verb || '').split('/').pop().toLowerCase();
    if (/^(cd|pushd|set-location|sl)$/.test(v)) cwd = full(args[0] || '~');
    else if (/^(rm|rmdir|unlink|shred|truncate|del|erase|rd|ri|remove-item)$/.test(v) || (v === 'find' && has(/^-delete$|^rm$/))) (v === 'find' ? args.slice(0, 1) : args).forEach(f => out.push(['delete', full(f)]));
    else if (/^(mv|move|move-item|ren|rename-item)$/.test(v)) { const to = full(args.at(-1) || '.'); args.slice(0, -1).forEach(f => { out.push(['delete', full(f), to]); if (path.relative(ROOT, full(f)).startsWith('..')) out.push(['tree', lands(f, args.at(-1), v)]); }); if (args.length) out.push(['write', to, args.slice(0, -1).map(full)]); }
    else if (/^(cp|copy|copy-item|rsync|install)$/.test(v) && args.length > 1) args.slice(0, -1).forEach(f => out.push([v === 'rsync' || has(/^-(\w*r\w*|a)$|^--(recursive|archive)$/i) || /[*?]/.test(back(f)) ? 'tree' : 'write', lands(f, args.at(-1), v)]));
    else if (/^(robocopy|xcopy)$/.test(v) && args[1]) out.push(['tree', full(args[1])]);
    else if (/^(tee|set-content|add-content|out-file|clear-content|touch)$/.test(v)) args.forEach(f => out.push(['write', full(f)]));
    else if (/^(sed|perl)$/.test(v) && has(/^-\w*i/)) { // the pattern is not a file: it is the word after -e, or for sed without -e the first word
      const E = /^-\w*[ef]$|^--(expression|file)$/; let skip = false, first = v === 'sed' && !has(E);
      for (const x of rest) { if (!x || !back(x)) continue; if (skip) { skip = false; continue; } if (E.test(x)) { skip = true; continue; } if (x.startsWith('-')) continue; if (first) { first = false; continue; } out.push(['write', full(x)]); }
    }
    else if (v === 'git' && (args[0] === 'clean' || (args[0] === 'reset' && has(/^--hard$/)) || args[0] === 'stash')) out.push(['delete', cwd]);
    else if (/^(python3?|node|perl|ruby)$/.test(v) && has(/^-(c|e)$/)) { const s = back(rest.join(' ')); if (/write|unlink|remove|rename|rmtree|\brm\b|,\s*["'][wa]/.test(s)) for (const m of s.matchAll(/["'`]([\w./-]+)["'`]/g)) if (/\//.test(m[1])) out.push(['guess', full(m[1])]); }
  }
  return out;
}
function refuse(how, file, to) {
  const rel = f => path.relative(real(ROOT), real(f)).split(path.sep).join('/').toLowerCase(), star = path.basename(file), guess = how === 'guess'; let f = rel(/[*?]/.test(star) ? path.dirname(file) : file); if (guess) how = 'write';
  if (f.startsWith('..') || path.isAbsolute(f) || (/[*?]/.test(star) && star !== '*' && (f === '' || !/^(my-project\/(history|files)|\.template)/.test(f)))) return '';
  const record = /^my-project\/history\/(sessions|older)(\/|$)/, fixed = (read(at(TPL, 'TEMPLATE.md')).match(/^- \S+\.\w+(?= |$)/gm) || []).map(l => l.slice(2).toLowerCase()), over = d => how === 'delete' && (f === '' || d === f || d.startsWith(f + '/'));
  if (how === 'tree' && (['', 'my-project', 'my-project/history', 'my-project/history/sessions', 'my-project/history/older', 'my-project/files', '.template'].includes(f) || fixed.some(d => d.startsWith(f + '/')))) return 'Copying a whole folder over the project can replace notes, originals and template files. Copy only the files you need.';
  if (record.test(f) || over('my-project/history/sessions') || over('my-project/history/older')) return 'Session notes are written only by the script, each for its own session, and are never deleted. Put a change in your Project notes block. The script moves older notes to my-project/history/older/ by itself.';
  if (/^my-project\/(readme\.md|files\/index(-earlier-\d+)?\.md)$|^my-project\/history\/pieces(\/|$)|^(passed-on|copied-from)\.md$/.test(f) || over('my-project/history/pieces')) return 'This page is built by the script. Put a change in your Project notes block, and the page follows.';
  if (/^my-project\/files\/(?!inbox(\/|$)|left-out(\/|$))/.test(f) || over('my-project/files')) return 'Filed originals are not changed or deleted. Work on a copy in output/ of the piece, or use a "Keep file" line.';
  if (fixed.includes(f) || /^\.template(\/|$)/.test(f) || fixed.some(over)) return 'Template files are the same in every project. Pass the idea to the template keeper.';
  const [a, b] = f.split('/'); // a new file or folder that would lie loose: the person could not tell what it is
  if (!guess && how !== 'delete' && a && !a.startsWith('.') && !SKIP.test(a) && !STEERS.test(a) && (!HOME.includes(a) || (a === 'my-project' && b && !b.startsWith('.') && !INSIDE.includes(b)))) return `Do not save loose files here: the person could not tell what they are. Save what you make in ${WORK}/NUMBER-NAME/output/ of its piece (a new piece is a copy of .template/blank-piece), and what the person gave you in ${INBOX}/.`;
  return '';
}

// ---------- "pack my project": the whole folder as one zip next to it, for another computer or AI app
function pack() {
  const zlib = require('zlib'), day = now().slice(0, 10), base = path.basename(ROOT).replace(/-packed-\d{4}-\d\d-\d\d(-\d+)?$/, ''); let n = 1, zip; do { zip = path.join(path.dirname(ROOT), `${base}-packed-${day}${n > 1 ? '-' + n : ''}.zip`); n++; } while (fs.existsSync(zip));
  const junk = /(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/, files = [], out = [];
  for (const f of walk()) { const s = fs.lstatSync(at(f)); if (junk.test(f)) continue; if (!s.isFile() || /^my-project\/files\/left-out\/(?!\.gitkeep)/.test(f)) out.push(f); else files.push([f, s]); }
  const total = files.reduce((a, [, s]) => a + s.size, 0), mb = b => b < 1e6 ? `${Math.max(1, Math.round(b / 1e3))} KB` : `${Math.round(b / 1e5) / 10} MB`;
  if (files.length > 60000 || total > 2e9 || files.some(([, s]) => s.size > 5e8)) return { no: `This folder is too big for the script to pack: ${files.length} files, ${mb(total)}. Your computer can do it: right-click the folder and choose "Compress" on a Mac, or "Send to", then "Compressed (zipped) folder" on Windows. The hidden parts are packed along.` };
  const table = new Uint32Array(256).map((_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = zlib.crc32 ? b => zlib.crc32(b) : b => { let c = ~0; for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const fd = fs.openSync(zip, 'wx'), central = []; let pos = 0; const w = b => { fs.writeSync(fd, b); pos += b.length; };
  for (const [f, s] of files) { // one entry for each file. Its name starts at the top of this folder, so the zip unpacks into one folder with the zip's name
    const data = fs.readFileSync(at(f)), small = /\.(zip|png|jpe?g|gif|webp|heic|mp[34]|mov|m4a|pdf|docx|xlsx|pptx|gz|7z)$/i.test(f) ? data : zlib.deflateRawSync(data), body = small.length < data.length ? small : data, name = Buffer.from(f), d = new Date(s.mtimeMs), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(body === data ? 0 : 8, 8); h.writeUInt16LE((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), 10); h.writeUInt16LE(((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), 12);
    h.writeUInt32LE(crc(data), 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(name.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x031e, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(((s.mode & 0o111 ? 0o100755 : 0o100644) * 65536) >>> 0, 38); c.writeUInt32LE(pos, 42); central.push(c, name); w(h); w(name); w(body);
  }
  const start = pos, end = Buffer.alloc(22); central.forEach(w); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(pos - start, 12); end.writeUInt32LE(start, 16); w(end); fs.closeSync(fd);
  return { zip, text: `Packed: ${zip}\n${files.length} files, ${mb(pos)}. This folder was not changed.\nOn the other computer, or for the other AI app: unpack the zip, open the unpacked folder in the app, and type:  hello${process.platform === 'linux' ? `\nIn a Linux terminal, unpack it into a folder of its own:  unzip "${path.basename(zip)}" -d "${path.basename(zip, '.zip')}"` : ''}\nThe zip holds everything of yours, also your notes and what is private. To give the project to another person, type instead:  hand over to NAME${beside('zip file')}${out.length || skipped.length ? `\nNot in the zip: ${some([...out, ...skipped], 10)}` : ''}` };
}

// ---------- A project made with version 2.3 or older gets the new layout, in a new folder next to the old one. The old folder is only read
function upgrade(arg) {
  const old = path.resolve(String(arg || '').trim().replace(/^["'`]|["'`]$/g, '').replace(/^~(?=[\\/]|$)/, os.homedir())), has = f => fs.existsSync(path.join(old, f)), name = path.basename(old);
  if (!isTemplate()) return { no: 'Run this in a blank copy of the new template, a folder that still has the name the template came with. It makes a new folder next to the old one.' };
  if (!arg || !has('automation/helper.cjs') || !has('TEMPLATE.md')) return { no: has('.template/helper.cjs') ? 'That folder already has the new layout. Nothing to do.' : `No project made with an older version of this template was found at: ${old}\nType:  upgrade FOLDER  with the full place of the old project folder, for example:  upgrade ${path.join(os.homedir(), 'Documents', 'My-Project')}` };
  if (BLANK.test(name)) return { no: 'That is a blank template, not a project. Nothing to move over.' };
  let n = 1, to; do { to = path.join(path.dirname(old), `${name}-v2.4${n > 1 ? '-' + n : ''}`); n++; } while (fs.existsSync(to));
  const part = has('PART.md'), kinds = new Map([...read(at(TPL, 'files.txt')).matchAll(/^[0-9a-f]{64}  (\w+)  (.+)$/gm)].map(m => [m[2], m[1]])), copy = (from, f) => { fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(from, path.join(to, f), fs.constants.COPYFILE_EXCL); };
  for (const f of walk()) if (!/^\.template\/state\//.test(f) && (!f.startsWith(MINE + '/') || f.endsWith('.gitkeep')) && !(part && kinds.get(f) === 'same')) copy(at(f), f); // the new template's own files
  const MAP = [[/^(PROJECT|SUMMARY)\.md$/, 'my-project/$1.md'], [/^memory\/short\/(.+)$/, 'my-project/history/sessions/$1'], [/^archive\/(?:.*\/)?memory-short\/((\d{4}-\d\d)-[^/]+\.md)$/, 'my-project/history/older/$2/$1'], [/^archive\/(.+)$/, 'my-project/history/archive/$1'], [/^memory\/medium\/(.+)$/, 'my-project/history/earlier-pages/$1'], [/^memory\/long\/(.+)$/, 'my-project/history/$1'], [/^memory\/extracts\/(.+)$/, 'my-project/history/extracts/$1'],
    [/^stages\/(.+)$/, 'my-project/work/$1'], [/^(files|updates|shared)\/(.+)$/, 'my-project/$1/$2'], [/^owner-only\/(.+)$/, 'my-project/owner-only/$1'], [/^_config\/(.+)$/, 'my-project/shared/config/$1'], [/^automation\/(records|came-with)\.txt$/, '.template/state/$1.txt'], [/^(COPIED-FROM|PART)\.md$/, '$1.md']];
  const DROP = /^(START-HERE|TERMS|LICENSE|AGENTS|CLAUDE|GEMINI|CONTEXT|TEMPLATE)\.md$|^(automation|setup|\.claude|\.codex|\.gemini)\/|^memory\/HOW-TO\.md$|^stages\/00-blank\/|^owner-only\/(OWNER\.md$|part-template\/)|^files\/INDEX\.md$|^_config\/(brand|handoff-rules)\.md$|(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|\.gitkeep)$/;
  const inbox = [], links = [], own = [], KEPT = 'my-project/history/archive/old-template-files', sha = b => crypto.createHash('sha256').update(b).digest('hex'); let count = 0;
  const was = new Map([...read(path.join(old, 'automation', 'files.txt')).matchAll(/^([0-9a-f]{64})  (?:fixed|same)  (.+)$/gm)].map(m => [m[2], m[1]]));
  const mine = f => { if (!was.has(f) || /^owner-only\/part-template\/|(^|\/)files\.txt$/.test(f)) return false; const b = fs.readFileSync(path.join(old, f)); return ![sha(b), sha(b.toString('latin1').replace(/\r/g, ''))].includes(was.get(f)); }; // a file of the old template that the person changed. The new template has its own, so theirs is kept on the side and named
  for (const f of walk('', [], old)) {
    if (fs.lstatSync(path.join(old, f)).isSymbolicLink()) { links.push(f); continue; }
    const m = MAP.find(([re]) => re.test(f)); if (DROP.test(f) && !(m && /^automation\/(records|came-with)/.test(f))) { if (mine(f)) { copy(path.join(old, f), `${KEPT}/${f}.txt`); own.push(f); count++; } continue; } // with .txt at the end, so that no AI app takes an old rule file for its rules
    const dest = m ? f.replace(m[0], m[1]) : `${INBOX}/${f}`; if (!m) inbox.push(f);
    if (fs.existsSync(path.join(to, dest))) fs.rmSync(path.join(to, dest)); copy(path.join(old, f), dest); count++; // only a blank file of the new template is replaced here
  }
  const brand = read(path.join(old, '_config', 'brand.md')).replace(/\r/g, '').replace(/^#.*\n/, '').trim(), p = path.join(to, MINE, 'PROJECT.md'), text = read(p);
  if (text && brand && !/^## Look and words/m.test(text)) fs.writeFileSync(p, `${text.trimEnd()}\n\n## Look and words (lasting rules for every piece, the owner edits)\n${brand}\n`);
  put(path.join(to, MINE, 'history', 'upgraded.md'), `# This project was moved over from an older version of the folder\nOn ${now()}, from "${name}", to the layout of version 2.4. The old folder was not changed.\nNotes and pages written before that day use the old names. They mean:\n\n| Old name | Now |\n|---|---|\n| PROJECT.md, SUMMARY.md | my-project/PROJECT.md, my-project/SUMMARY.md |\n| stages/ | my-project/work/ |\n| files/, updates/, shared/ | my-project/files/, my-project/updates/, my-project/shared/ |\n| memory/short/ | my-project/history/sessions/ and my-project/history/older/ |\n| memory/medium/ | my-project/history/earlier-pages/ (written by hand then). The script now builds my-project/history/pieces/ |\n| memory/long/lessons.md | my-project/history/lessons.md |\n| archive/ | my-project/history/older/ and my-project/history/archive/ |\n| _config/brand.md | "Look and words" in my-project/PROJECT.md |\n| owner-only/ | my-project/owner-only/, and the rules in .template/OWNER.md |\n| automation/, setup/, memory/HOW-TO.md, TERMS.md | .template/ |\n${own.length ? `\nChanged by hand in the old folder: ${own.join(', ')}. The new version has its own files for these, so the changed ones are kept, as they were, in ${KEPT}/, with .txt at the end of each name. What they say is not in force here. AI: read them once, tell the person what was added there, and ask which of it should go on. Write that into my-project/PROJECT.md.\n` : ''}`);
  const left = (() => { try { return fs.readdirSync(old).filter(x => SKIP.test(x)); } catch { return []; } })();
  ROOT = to; moved = undefined; build(); remember(snapshot(), path.join(to, STATE, 'seen.txt'));
  return { to, text: `Your project has the new layout now, in a new folder: ${to}\n${count} files were brought over. The old folder "${name}" was not changed. Keep it until you have seen that everything is there.${inbox.length ? `\nNot sure where these belong, so they wait in my-project/files/inbox/: ${some(inbox, 10)}` : ''}${own.length ? `\nYou had changed these files of the old version: ${some(own, 10)}. The new version has its own, so yours are kept in ${KEPT}/. In the new folder, ask your AI which of your own rules should go on.` : ''}${links.length || left.length ? `\nNot brought over: ${some([...links, ...left], 10)}` : ''}${beside('new folder')}\nNow open the new folder in your AI app and type:  hello\nThe terms changed with this version, so you are asked for your yes once more.` };
}

// ---------- Commands you or the AI can run:  node .template/helper.cjs check | who | copy | save | tidy | pack | takeover | merge | part | upgrade
const run = {
  check() { const r = ready(); console.log(`${r.look}\n\n${r.text}`); process.exitCode = r.ok ? 0 : 1; },
  index: build,
  // For apps without hooks: has the person at this computer agreed in an earlier chat?  who
  who() {
    const a = agreement(), before = earlier(), name = a ? a.name : before && people(before).at(-1);
    console.log(isTemplate() ? 'This is the blank template. It stays as it is, and nothing is saved here. First say: "This is the blank template. Already started a project? It is in the folder with your project\'s name, next to this one. Open that folder in this app." Then show the short part of .template/TERMS.md, word for word and complete, and close with only this line: To accept, type "I agree. Project: PROJECT NAME. Name: YOUR NAME"\nAfter the yes, run: node .template/helper.cjs copy "PROJECT NAME" "PERSON" "APP"\nDoes the person want to move over a project made with an older version? Run instead: node .template/helper.cjs upgrade "OLD FOLDER"'
      : !name ? `Nobody has agreed on this computer yet. Show the short part of .template/TERMS.md, as AGENTS.md says.${inGit() ? ` Say this right after the terms: ${inGit()}` : ''}${nodeLine() && ` Say this once, after the terms: ${nodeLine()}`}${copied() ? ` Start with this line: ${copied()}` : ''}${newcomer() ? ` Say this before the terms too: ${newcomer()}` : ''}${passed() ? `\nSay this too: ${passed()}` : ''}`
      : (a && a.choice !== 'yes') || (!a && /^off for good/.test(getTop(before, 'Automatic notes'))) ? 'The person turned the notes off for good on this computer. Do not show the terms again, and save no notes. To turn them on, the person types: I agree. Name: YOUR NAME'
      : `${name} has already agreed on this computer. Do not show the terms again. Do you have a code from "save new" in this same chat? Then go on with save CODE, and stop reading here.\nThis is a new chat: start your reply with this line: Notes are on for ${name}. Not you? Type: I agree. Name: YOUR NAME\nThen do what the person asked. Before you change a file or save a note, run: node .template/helper.cjs save new "${name}" "APP"${passed() ? `\nSay this too: ${passed()}` : ''}`);
  },
  // For apps without hooks, in the blank template, after the person typed the yes with a project name:  copy PROJECT PERSON APP
  copy(name, who, app) {
    if (!isTemplate()) return console.log('Use this only in the blank template. This folder is already a project.');
    const { to, no } = project(name === 'Claude Code' ? '' : name, who); if (no) return console.log(`No folder was made. ${no}`);
    console.log(`The project folder is ready: ${to}${beside('new folder')}\nThe template was not changed. From now on work only in the new folder, also in this chat:\n1. Run there: node .template/helper.cjs save new "${who}" "${app || 'APP'}"\n2. Ask the three questions in its .template/setup/questionnaire.md.\nPut this sentence at the top of the same reply as the questions: "Your project has its own folder now: ${to}. Next time, open that folder in your app, not this one."`);
  },
  // For apps without hooks: the AI pipes its Project notes block in.  save new NAME APP   or   save CODE
  // The person typed "review notes", "notes checked", "notes off", "notes on", "notes off for good", "wind up" or "hand over to NAME" in such a chat:
  // save CODE review | checked | off | on | off good | end | handover NAME
  save(which, who, app, ...more) {
    const a = agreement(); if (isTemplate() || (a && a.choice !== 'yes')) return console.log('Not saved: this is the blank template, or the person said no thanks.');
    const given = x => x && !/^(APP|NAME|PERSON|YOUR NAME)$/.test(x.trim()) ? x.trim() : ''; who = given(who); app = given(app); // an AI sometimes types the example words
    if (which === 'new') { const live = list(SHORT).filter(n => n.endsWith('.md')).map(n => [n, load(n)]).filter(([n, t]) => getTop(t, 'Computer') === computer && / message \d+$/m.test(t) && Date.now() - fs.statSync(at(SHORT, n)).mtimeMs < 6e5).pop(); // the app runs the script by itself, and wrote to a record a moment ago
      if (live && (!app || app.toLowerCase() === getTop(live[1], 'App').toLowerCase())) return console.log(`No second record was started: notes are already on in this chat. The app${getTop(live[1], 'App') ? ` (${getTop(live[1], 'App')})` : ''} runs the script by itself, and it wrote to ${live[0]} a moment ago. Do not use "save new" or "save CODE" in this chat. End a reply with a Project notes block, and the script saves it.\nIs this another app, in which no line that starts with "[project notes]" came with the person's message? Then run this again with the name of your app:  node .template/helper.cjs save new "${who || (a && a.name) || 'PERSON'}" "NAME OF YOUR APP"`); }
    if (which === 'new') { const me = who || (a && a.name) || 'someone', lo = leftNote(me); // the work of others is not signed off: no note is started, and the person hears it first
      if (lo) return console.log(`No record was started. ${ahead(lo)}\nAfter the person has typed one of the three lines, run: node .template/helper.cjs takeover later "${me}"   or: takeover done "${me}"   or: takeover unfinished "${me}"`); }
    if (which === 'new') { const me = who || (a && a.name) || 'someone', ar = arrive(me, false); if (ar && ar.to) return console.log(`No record was started here. Show this to the person:\n${ar.text}\nFrom now on work only in the new folder, also in this chat:\n1. Run there: node .template/helper.cjs save new "${me}" "APP"\n2. Read COPIED-FROM.md there, and say in at most six lines where the project stands and what the next step is.`); }
    const first = which === 'new' && copied() && !notes().some(n => !read(CAME).includes(n));
    const id = which === 'new' ? crypto.randomBytes(6).toString('hex') : String(which || ''), name = which === 'new' ? begin(id, who || (a && a.name) || 'someone', app || 'not named', a ? 'accepted by the person' : `accepted in ${earlier() && people(earlier()).includes(who) ? 'an earlier' : 'the'} chat, as reported by the AI (terms ${terms()})`) : recordOf(id);
    if (!name) return console.log('Not saved: use the code that "save new" printed in this chat. Nobody can add to the record of another session. Is the code lost? Use "save new" again.');
    if (who === 'checked') {
      const t = load(name), names = people(t), same = notes().filter(n => n === name || (people(load(n)).some(p => names.includes(p)) && !CHECKED.test(getTop(load(n), 'Status')))), pick = same.filter(n => n === name || /^shown/.test(getTop(load(n), 'Status'))), rest = same.filter(n => !pick.includes(n));
      pick.forEach(n => { const x = load(n); write(n, setTop(x, 'Status', `checked by ${names.at(-1)}, ${now()}, typed in the chat, as the AI reported${intact(x) ? '' : ', after changes made by hand'}`)); });
      const next = pending(t), r = ready();
      if (next && r.ok) return console.log(`Show this to the person:\n${handOver(next, name)}`);
      return console.log(`Marked as checked: ${pick.join(', ')}\n${rest.length ? `Not checked yet, from other chats of this person: ${some(rest, 20)}. To show them: save ${id} review\n` : ''}${next ? `The copy for ${next} is not made yet. Solve what is named below, then run this again after the person types "notes checked".\n` : ''}\n${r.text}`);
    }
    if (who === 'review' || who === 'handover') {
      const next = who === 'handover' && more.length + (app ? 1 : 0) ? hide([app, ...more].join(' ')).replace(/[|\s]+/g, ' ').trim() : ''; if (who === 'handover' && !next) return console.log('Use: save CODE handover NAME, with the name that the person typed.');
      if (next) write(name, setTop(load(name), 'Hand over to', next));
      const { all, shown, text } = review(people(load(name)).at(-1));
      if (!all.length && next) { const r = ready(); return console.log(r.ok ? `Show this to the person:\n${handOver(next, name)}` : `The copy for ${next} is not made yet. Solve this first, then run the same command again.\n\n${r.text}`); }
      return console.log(all.length ? `Show these notes to the person${next ? `, because they go to ${next} with the folder` : ''}. ${solve() ? `Ask in the same message about this, because it stops the handoff too: ${solve()}. ` : ''}Say: "Take out anything private in ${SHORT}/, then type: notes checked"${all.length > shown.length ? ` There are ${all.length - shown.length} more records for the next time.` : ''}\nOnly after the person has typed it, run: save ${id} checked${next ? ', which then makes the copy' : ''}\n\n${text}` : 'Nothing is waiting for a check.');
    }
    if (who === 'end') { const x = addTo(load(name), 'Times', `${now()} wound up`); write(name, /^open/.test(getTop(x, 'Status')) ? setTop(x, 'Status', `ended ${now()}, not checked by the person yet`) : x); const said = tidy(name, false, true); return console.log(`Show these lines to the person, in their language:\n${said ? said + '\n' : ''}${wound(load(name), people(load(name)).at(-1))}`); }
    const auto = getTop(load(name), 'Automatic notes');
    if (who === 'off' || who === 'on') {
      write(name, addTo(setTop(load(name), 'Automatic notes', who === 'on' ? 'on' : `off ${app === 'good' ? 'for good ' : ''}since ${now()}, as the AI reported`), 'Notes', script(`Notes were turned ${who}${who === 'on' ? ' again' : ''}`)));
      return console.log(who === 'on' ? 'Notes are on again.' : 'Notes are off. Save nothing until the person types "notes on". The check before a handoff still names files that changed in the meantime.');
    }
    if (/^off/.test(auto)) return console.log('Not saved: the person turned the notes off. Only after they type "notes on": save CODE on');
    const block = process.stdin.isTTY ? '' : fs.readFileSync(0, 'utf8'), start = !block.trim() && !notesOf(load(name)).some(l => !l.includes('[script]')), swept = tidy(name, false), r = takeNotes(load(name), block), c = changes(); listed(name);
    write(name, addTo(r.saved || c.files.length ? setTop(r.t, 'Status', 'open') : r.t, 'Times', `${now()} ${start ? 'started' : !r.found ? 'no notes block found' : r.saved ? `notes saved: ${r.count},` : 'nothing new'} by command${c.files.length ? '. Changed: ' + some(quiet(c.files), 40) : ''}`)); remember(snapshot(c.map));
    const tidied = [swept, tidy(name, false, true)].filter(Boolean).join(' '), inbox = waiting().filter(n => n !== '.gitkeep');
    console.log([start ? `The record ${name} is ready. Nothing to note yet.` : r.found ? `Saved in ${name}` : `No Project notes block was found, so nothing was added to ${name}`, `To add more in this chat: save ${id}\nKeep this code until the chat ends. One chat has one record, so do not use "save new" or "who" again in this chat.`, ...r.told,
      ...(tidied ? [`Say this to the person in one line: ${tidied}`] : []), ...(inbox.length ? [`Waiting in ${INBOX}/: ${some(inbox, 8)}. Ask the person what they are, and file each one with a "Keep file" line.`] : []),
      ...(first ? [`This is the first chat in this copy. Start your reply with this: ${copied()} Then read ${FROM}, and say in at most six lines what it says under "Where to start". Does it have a part that starts with "Since"? Then say first what others did since, and then where the person had stopped.`] : []), ...(which === 'new' && passed() ? [`Say this too: ${passed()}`] : []), ...(which === 'new' && tooLong() ? [tooLong()] : [])].join('\n'));
  },
  // The person typed "tidy up" in an app without hooks
  // The AI has looked for an earlier project on the other branches of a blank repository and found none, or the person wants a new one. The yes that the person typed, and that the script held back, now starts the project here
  here() { const name = heldYes();
    if (!name || agreement() || isTemplate()) return console.log('Nothing was started: no yes is waiting in this session. Only the person can agree, by typing:  I agree. Name: YOUR NAME');
    unhold(); agree(AGREED, 'yes', name); fill(name); if (!seen()) remember(snapshot());
    console.log(`The person's yes is saved, and the project starts in this folder. Write no notes block. Say in the person's language: Thank you, ${name}. Automatic notes are on. Then read .template/setup/questionnaire.md and ask its three questions now, in the same message.`); },
  tidy() { const a = agreement(); if (isTemplate() || (a && a.choice !== 'yes')) return console.log('Nothing was moved: this is the blank template, or the person said no thanks.'); console.log(`Say this to the person in one line: ${tidy(null, false, true) || 'Everything is in its place already. Nothing was moved.'}`); },
  // The person typed "pack my project" in an app without hooks
  pack() { if (isTemplate()) return console.log('This is the blank template. There is no project to pack here.'); const a = agreement(); if (!a || a.choice === 'yes') tidy(null, false, true); const r = pack(); console.log(r.no || `Show this to the person:\n${r.text}`); },
  // In the blank template: a project made with version 2.3 or older gets the new layout in a new folder.  upgrade FOLDER
  upgrade(folder) { const r = upgrade(folder === 'Claude Code' ? '' : folder); console.log(r.no || `Show this to the person:\n${r.text}`); },
  // For the owner: an empty part for one team, next to this folder.  part NAME
  part(name) {
    if (isTemplate() || !name || name === 'Claude Code' || fs.existsSync(at('PART.md'))) return console.log('Use: part NAME, in the full project, with the name of the team or person the part is for.');
    const dir = `${path.basename(ROOT).replace(SUFFIX, '')}-part-${clean(name)}`, to = path.join(path.dirname(ROOT), dir); if (fs.existsSync(to)) return console.log(`No part was made: ${to} already exists. Use another name.`);
    const fixed = [...read(at(TPL, 'files.txt')).matchAll(/^[0-9a-f]{64}  fixed  (.+)$/gm)].map(m => m[1]).filter(f => fs.existsSync(at(f)));
    for (const f of [...fixed, '.template/files.txt']) { fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(at(f), path.join(to, f)); }
    for (const d of [WORK, INBOX, SHORT]) put(path.join(to, d, '.gitkeep'), '');
    put(path.join(to, 'PART.md'), read(at(TPL, 'part', 'PART.md')).replace('{{person, team}}', () => name).replace('{{date}}', now().slice(0, 10)));
    ROOT = to; moved = undefined; build();
    console.log(`An empty part is ready: ${to}${beside('new folder')}\nIt has the rules and an empty my-project/, and nothing of the project yet. Go on with step 2 of "Make a part" in .template/OWNER.md: add only what ${name} needs, and fill in PART.md.`);
  },
  // For apps without hooks: the person typed "go on, ask later", "close as done" or "close as not finished".  takeover later|done|unfinished PERSON
  takeover(how, who) {
    if (!['later', 'done', 'unfinished'].includes(how) || !who) return console.log('Use: takeover later|done|unfinished "PERSON", with the name of the person who typed it.');
    if (left(who).length) return console.log(`Show this to the person:\n${takeOver(who, how, false)}\n${GIT ? 'Go on in this folder' : 'From now on work only in the new folder, also in this chat'}:\n1. Run ${GIT ? 'here' : 'there'}: node .template/helper.cjs save new "${who}" "APP"\n2. Read COPIED-FROM.md${GIT ? '' : ' there'}, and say in at most six lines where the project stands and what the next step is.`);
    if (tookIt(who)) return console.log(`Say this to the person: ${passed()}`);
    const open = others(who); if (how === 'later' || !open.length) return console.log('Nothing to do: no notes of other people are waiting for a sign-off here.');
    const them = names(open); close(who, how, open); build(); console.log(`Say this to the person: The notes of ${them} now say that you closed them as ${how === 'done' ? 'done' : 'not finished'}, and when. They are not marked as checked by ${them}.`);
  },
  // For the owner: brings the records and filed files of a returned part in, and names the rest. It replaces nothing.
  // merge FOLDER   or, to leave some out,   merge FOLDER --without NAME NAME
  merge(folder, ...more) {
    const from = path.resolve(folder === 'Claude Code' ? '' : folder), inside = path.relative(real(ROOT), real(from));
    if (!isTemplate() && folder !== 'Claude Code' && inside && fs.existsSync(path.join(from, 'automation', 'helper.cjs'))) return console.log('Nothing was brought in. That folder has the layout of version 2.3 or older. Move it over first: open a blank copy of the new template and run upgrade "FOLDER" there. Then merge the new folder.');
    if (isTemplate() || folder === 'Claude Code' || !inside || !fs.existsSync(path.join(from, TPL, 'TEMPLATE.md'))) return console.log('Use: merge FOLDER, with the folder that came back. It must be a copy made from this template, and not this folder itself.');
    const title = d => (read(path.join(d, MINE, 'PROJECT.md')).match(/^#\s*(.+?)\s*$/m) || [])[1] || 'no name', leave = more.filter(x => x !== '--without').map(x => path.basename(x).replace(/\.md$/, '')), all = walk('', [], from);
    if (title(from).toLowerCase() !== title(ROOT).toLowerCase()) return console.log(`Nothing was brought in. The folder belongs to another project: its my-project/PROJECT.md starts with "${title(from)}", and this one with "${title(ROOT)}". Was the project renamed in between? Then ask the person, make a copy of the returned folder, and correct that line in the copy.`);
    const unknown = leave.filter(x => !all.some(f => path.basename(f).replace(/\.md$/, '') === x)); if (unknown.length) return console.log(`Nothing was brought in. To leave out, but not found in that folder: ${unknown.join(', ')}`);
    const here = walk(), records = new Map(here.filter(f => RECORD.test(f)).map(f => [path.basename(f), f])), fixed = new Set([...read(at(TPL, 'files.txt')).matchAll(/^[0-9a-f]{64}  fixed  (.+)$/gm)].map(m => m[1]));
    const came = [], same = [], no = [], fresh = [], differ = [], template = [], plainText = f => read(f).replace(/\r/g, '');
    for (const f of all) {
      const file = path.join(from, f), base = path.basename(f), s = fs.lstatSync(file), record = RECORD.test(f), filed = /^my-project\/files\/(?!inbox\/|left-out\/|INDEX(-earlier-\d+)?\.md$)/.test(f), twin = record ? records.get(base) : filed ? spot(f) || spot(f.replace(AGED, FILES)) : fs.existsSync(at(f)) && f;
      if (!tracked(f) && !record && !fixed.has(f)) continue;
      if (twin) { if (mark(file).code === mark(at(twin)).code) same.push(f); else if (record || filed) no.push(`${f}: another version is already here, and it stays`); else (fixed.has(f) ? template : differ).push(f); continue; }
      if (!record && !filed) { if (f !== 'PART.md' && f !== FROM) fresh.push(f); continue; }
      const t = s.isFile() && s.size < 2e6 ? plainText(file) : '';
      const why = leave.includes(base.replace(/\.md$/, '')) ? 'left out, as you asked' : !s.isFile() ? 'a link, not a file' : record && !intact(t) ? 'changed outside the script' : record && !CHECKED.test(getTop(t, 'Status')) && !CLOSED.test(getTop(t, 'Status')) ? 'not checked by its writer' : SECRET.test(f) || t.match(KEYS) ? 'may hold passwords or keys' : RUNS.test(f) || STEERS.test(f) ? 'a program, or a file that steers an AI. Look at it first' : '';
      if (why) { no.push(`${f}: ${why}`); continue; }
      fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.copyFileSync(file, at(f), fs.constants.COPYFILE_EXCL); came.push(f + (record && byHand(t) ? ' (written by hand: the script cannot tell by whom)' : record && CLOSED.test(getTop(t, 'Status')) ? ` (${getTop(t, 'Status')})` : ''));
      if (record) listed(base);
    }
    moved = undefined; build(); const show = (what, a) => a.length ? [`${what}:\n${a.map(f => '- ' + f).join('\n')}`] : [];
    console.log([came.length ? '' : 'No new records or filed files.', ...show('Brought in, unchanged', came), ...show('NOT brought in', no), ...show('Only in the returned folder. Read each one, then copy it by itself', fresh), ...show('Different here. Compare with the copy that was sent, as .template/OWNER.md says', differ),
      ...show('Template files that differ. Do not merge them', template), `The same in both: ${same.length} files. Nothing here was replaced, and nothing in the returned folder was changed.`].filter(Boolean).join('\n\n'));
  },
};
const [what, app = 'Claude Code', ...more] = process.argv.slice(2), answer = o => { process.stdout.write(JSON.stringify(o)); };
if (run[what]) run[what](app, ...more);
else if (on[what]) { try { answer(on[what](JSON.parse(fs.readFileSync(0, 'utf8') || '{}'), app)); } catch (e) { answer({ systemMessage: 'The project script had a problem, so this may not be in the notes: ' + e.message }); } }
else console.log('Use: check, who, copy, save, here, tidy, pack, takeover, merge, part or upgrade');
