// Project script, version 2.6. Copyright (c) 2026 Tushar Kant Naik, https://tusharkantnaik.com. MIT licence, see LICENSE.md.
// It is started by helper.cjs, which is next to it and first checks that Node is new enough (18 or newer).
// What it does: asks for your agreement, saves short notes with the date and time, sorts files, tidies the folder, and checks it before a handoff.
// What it never does: use the internet, start another program, delete your files, or touch anything outside this folder.
// The exceptions, each only when the person asks: "I agree. Project: NAME" in the blank template makes your copy next to it.
// "hand over to NAME" makes a numbered copy for that person next to this folder, and "pack my project" makes one zip next to it. This folder stays as it is.
// "make my key", and the first Private zip, make a folder named .ai-native-project-folder in the person's home folder: it holds the private key of this computer. share.cjs, next to this script, does that part.
// Someone passed the folder on without signing off? The next person's typed choice makes their own numbered copy next to it, in the same way.
// In a Git repository no copy is made for these: the folder is marked as passed on, and Git keeps its earlier states. There the script reads .git/HEAD to name the last commit.
// "merge FOLDER" reads the returned folder that you name. "part NAME" and "upgrade FOLDER" make a new folder next to the one they start from.
// Where things are: the person's content in my-project/, this script and the rules in .agents/, the script's own lists in .project-state/.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
let ROOT = path.resolve(__dirname, '..'); // only "upgrade" and "part" change it, to finish the new folder that they made
const at = (...p) => path.join(ROOT, ...p);
const LF = t => t.replace(/\r\n/g, '\n'), read = f => { try { return LF(fs.readFileSync(f, 'utf8')); } catch { return ''; } }; // Git on Windows and some editors end a line with two characters. Here every line ends the same way
const list = d => { try { return fs.readdirSync(at(d)).filter(n => !n.startsWith('.')); } catch { return []; } };
const code = t => crypto.createHash('sha256').update(t).digest('hex');
let clock = 0; const now = () => { const d = clock ? new Date(clock) : new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const clean = t => t.normalize('NFC').replace(/[\s<>:"/\\|?*\x00-\x1f]+/g, '-').replace(/^[.-]+|[.-]+$/g, '');
const real = f => { try { return (/~\d/.test(f) ? fs.realpathSync.native : fs.realpathSync)(f); } catch { return path.dirname(f) === f ? f : path.join(real(path.dirname(f)), path.basename(f)); } };
const BLANK = /^(project-template|portable-ai-native-project-folder)/i; // the names that the blank original comes with: the zip, the download from the Git site
const STARTERS = [{ name: 'OpenCode', is: /^open\s?code\b/i, from: '.agents/apps/opencode/project-notes.js', to: '.opencode/plugins/project-notes.js' }]; // apps whose starter comes with the first use. Claude Code, Codex and Gemini have theirs from the start
const isTemplate = () => BLANK.test(path.basename(ROOT)) && !fs.existsSync(path.join(ROOT, '.git')) && !fs.existsSync(path.join(ROOT, '.project-state', 'agreed.txt')); // the blank original. A Git repository is a project as it is: a copy next to it would be outside the repository
const MINE = 'my-project', TPL = '.agents', STATE = '.project-state', WORK = 'my-project/work', FILES = 'my-project/files', INBOX = 'my-project/files/inbox', UPDATES = 'my-project/updates', PIECES = 'my-project/history/pieces';
// Another program may hold a file for a moment, mostly on Windows: a virus scanner, Word, OneDrive. Nothing can write, move or read it then. So such a step is tried again for up to 5 seconds, and for all steps of one run together no longer than 15, because the app stops this script after 30
const HELD = e => !!e && (e.code === 'EBUSY' || process.platform === 'win32' && /^(EPERM|EACCES)$/.test(e.code)), STARTED = Date.now();
const calm = (step, most = 5000) => { for (const from = Date.now(); ; ) try { return step(); } catch (e) { if (!HELD(e) || Date.now() - from > most || Date.now() - STARTED > 15000) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200); } };
const heldBy = e => `Another program is using a file of this project at the moment${e.path ? `: ${path.relative(ROOT, e.path).split(path.sep).join('/')}` : ''}. Close that program, or wait a moment.`;
const put = (file, text, add) => { fs.mkdirSync(path.dirname(file), { recursive: true }); calm(() => (add ? fs.appendFileSync : fs.writeFileSync)(file, text)); };
const some = (a, n) => a.slice(0, n).join(', ') + (a.length > n ? ` and ${a.length - n} more` : '');
// Notes travel with the folder, and a file's name can give away what the file is about. So files in the owner's own folder are never named in a note or to another person
const quiet = l => { const o = l.filter(f => /^my-project\/owner-only\//.test(f)); return o.length ? [...l.filter(f => !o.includes(f)), o.length > 1 ? `${o.length} files in my-project/owner-only` : 'a file in my-project/owner-only'] : l; };

// What came along with a zip, from share.cjs. sent.json: who sent this copy, and when. opened.json: this folder was opened from a locked zip on this computer, so the person's name is known and the folder is already their own copy
const json = f => { try { const j = JSON.parse(read(at(STATE, f))); return j && typeof j === 'object' ? j : {}; } catch { return {}; } }, plainText = (v, n = 80) => typeof v === 'string' ? v.replace(/[\s|]+/g, ' ').trim().slice(0, n) : '';
const zipInfo = f => { const j = json(f), o = {}; for (const k of ['person', 'by', 'project', 'folder', 'kind', 'time']) o[k] = plainText(j[k]); if (typeof j.old === 'string') o.old = j.old.slice(0, 1000); return o.by ? { ...o, kind: { public: 'Public', invited: 'Invited', private: 'Private' }[o.kind] || '' } : null; };
const sent = () => zipInfo('sent.json'), opened = () => { const o = GIT ? null : zipInfo('opened.json'); return o && o.person ? o : null; };

// ---------- Agreement: one line per person and computer in .project-state/agreed.txt. Only the person's own typed words add one.
const AGREED = at(STATE, 'agreed.txt');
const OLD_TPL = '.template', stateOf = (dir, n) => path.join(dir, !fs.existsSync(path.join(dir, TPL, 'TEMPLATE.md')) && fs.existsSync(path.join(dir, OLD_TPL)) ? `${OLD_TPL}/state` : STATE, n); // a project made with 2.4 or 2.5 keeps these in .template/state/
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
  if (mine && mine[5] === BY_AI && earlier() && /^off for good/.test(getTop(earlier(), 'Automatic notes'))) return null; // "notes off for good" was typed in an app where the AI saves the notes
  return mine ? { choice: mine[1], name: mine[2], how: mine[5] } : null;
}
const declined = () => { const last = {}; for (const l of read(AGREED).split('\n').map(l => l.split(' | '))) if (l[4]) last[l[4]] = l[1]; return Object.values(last).includes('no'); };
const agree = (file, choice, name, how) => put(file, `${now()} | ${choice} | ${name} | terms ${terms()} | computer ${computer}${how ? ` | ${how}` : ''}\n`, true); // it counts on this computer only, and only for these terms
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

// ---------- Every file in the folder, and the list of files that a session record already knows (.project-state/seen.txt)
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
let foreign1; const foreign = f => { try { return (foreign1 = foreign1 || S().foreign)(f); } catch { return ''; } }; // the hidden folder of another program that this file belongs to, like .remember or .gcc. Such a program writes there by itself all the time, so no note is asked for it
const together = a => { const o = a.filter(foreign); return o.length ? [...S().grouped(o), ...a.filter(f => !foreign(f))] : a; }; // ".gcc (12 files)" instead of twelve names
const tracked = f => !STARTERS.some(s => s.to === f) && !/^\.agents\/(?!skills\/)|^\.(project-state|template)\/|^my-project\/(history\/(sessions|older|pieces)|files\/(inbox|left-out))\/|^my-project\/(README\.md|files\/INDEX(-earlier-\d+)?\.md)$|^PASSED-ON\.md$|(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|\.gitkeep|~\$[^/]*)$/.test(f) && (!foreign(f) || STEERS.test(f) && !/(^|\/)\.(agents|claude|codex|gemini)\//i.test(f) && (!/(^|\/)\.(cursor|windsurf)\//i.test(f) || /\/(rules|commands|skills|agents|hooks)\/|\.(mdc|json)$/i.test(f)));
function mark(file, old) { // the code of one file. Unchanged size and time: the old code is used, so large projects stay fast
  try {
    const s = fs.lstatSync(file), time = Math.floor(s.mtimeMs); if (old && old.size === s.size && old.time === time) return old;
    let text; if (s.isSymbolicLink()) text = fs.readlinkSync(file); else if (s.size < 2e7) text = fs.readFileSync(file, 'latin1').replace(/\r/g, '');
    else { const f = fs.openSync(file), b = Buffer.alloc(1e6); fs.readSync(f, b, 0, 1e6, s.size - 1e6); fs.closeSync(f); text = s.size + b.toString('latin1'); }
    return { code: code(text).slice(0, 16), size: s.size, time };
  } catch (e) { return old && HELD(e) ? old : { code: 'unreadable', size: 0, time: 0 }; }
}
function seen() { const t = read(SEEN); return t ? new Map([...t.matchAll(/^([0-9a-z]+) (\d+) (\d+) (.+)$/gm)].map(m => [m[4], { code: m[1], size: +m[2], time: +m[3] }])) : null; }
const snapshot = (old, root = ROOT) => new Map(walk('', [], root).filter(tracked).map(f => [f, mark(path.join(root, f), old && old.get(f))]));
function remember(map, file = SEEN) { const t = file + '.' + process.pid; try { put(t, '# The files in this folder that a session record already mentions. Written by the script.\n' + [...map].map(([f, m]) => `${m.code} ${m.size} ${m.time} ${f}\n`).join('')); calm(() => fs.renameSync(t, file)); } catch (e) { try { fs.rmSync(t, { force: true }); } catch {} if (!HELD(e)) throw e; } } // the old list stays then, and the same files are only named once more
function changes() { // what differs from the list, and the new list
  const old = seen(), map = snapshot(old); if (!old) return { files: [], map, first: true };
  return { map, files: [...[...map].filter(([f, m]) => !old.has(f) || old.get(f).code !== m.code).map(([f]) => f), ...[...old.keys()].filter(f => !map.has(f) && tracked(f)).map(f => f + ' (gone)')] };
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
  for (const f of LICENCES) if (known[f] && !fs.existsSync(at(f)) && !isTemplate()) { known[`.agents/${f}`] = known[f]; delete known[f]; }
  for (const s of STARTERS) if (known[s.from] && fs.existsSync(at(s.to))) known[s.to] = { code: known[s.from].code, kind: 'same' };
  const files = walk(), here = new Set(files), left = skipped, must = Object.keys(known).filter(f => known[f].kind === 'fixed' || isTemplate() || (known[f].kind === 'same' && here.has(f)));
  const same = f => code(read(at(f)).replace(/\r/g, '')) === known[f].code;
  const changed = must.filter(f => here.has(f) && !same(f)), missing = must.filter(f => !here.has(f)), extra = files.filter(f => !known[f] && !/^\.agents\/files\.txt$|^\.project-state\//.test(f));
  const orders = [], keys = [], links = [];
  for (const f of files) {
    if (/^\.agents\//.test(f) && known[f] || known[f] && known[f].kind !== 'yours' && same(f)) continue;
    let s; try { s = fs.lstatSync(at(f)); } catch { continue; }
    if (s.isSymbolicLink()) { if (path.relative(real(ROOT), real(at(f))).startsWith('..')) links.push(f); continue; }
    const text = s.size < 2e6 ? read(at(f)) : ''; if (SECRET.test(f) || text.match(KEYS) || NAMED.test(text)) keys.push(f);
    const o = !text.includes('\0') && !/\.agents\/helper\.cjs$/.test(f) && text.match(ORDERS); if (o) orders.push(`${f} ("${o[0].trim().slice(0, 60)}")`);
  }
  const steers = extra.filter(f => STEERS.test(f) && !f.endsWith('/.gitkeep')), hooks = left.filter(d => /(^|\/)\.git$/.test(d)).flatMap(d => list(d + '/hooks').filter(n => !n.endsWith('.sample')).map(n => `${d}/hooks/${n}`));
  const runs = [...extra.filter(f => RUNS.test(f)), ...hooks], others1 = extra.filter(f => !steers.includes(f) && foreign(f)), hidden = extra.filter(f => /(^|\/)\./.test(f) && !foreign(f) && !steers.includes(f) && !HARMLESS.test(f) && !keys.includes(f)), source = extra.filter(f => SOURCE.test(f));
  const found = [['Files that tell an AI app how to behave or what it may do', steers], ['Programs and scripts that can run', runs], ['Links that lead outside this folder', links], ['Files that may hold passwords or keys', keys],
    ['Text that looks like an order to an AI', orders], ['Hidden files', hidden], ['Template files that were changed', changed], ['Template files that are missing', missing]].filter(([, a]) => a.length);
  const n = found.reduce((s, [, a]) => s + a.length, 0), from = (opened() || sent() || {}).by;
  const right = must.length - changed.length - missing.length, list1 = code(lines.join('\n')).slice(0, 12), page = from ? `You got this folder from ${from}. The code of the original template is on this page: ${S().TEMPLATE_PAGE}` : 'Compare it with the code on the page where you got the template.', more = [
    ...(others1.length ? [`- Hidden folders of other programs: ${some(S().grouped(others1), 6)}. They can hold what was said in a chat. "pack my project" leaves them out, unless the person names one.`] : []),
    ...(source.length ? [`- Source code: ${source.length} ${source.length > 1 ? 'files' : 'file'} in ${some([...new Set(source.map(f => f.split('/').slice(0, 2).join('/')))], 5)}. Not read for harmful code.`] : []),
    ...(left.length ? [`- NOT looked into: ${some(left, 5)}`] : []), ...(files.some(f => CLOSED_FILE.test(f)) ? [`- NOT read inside: ${files.filter(f => CLOSED_FILE.test(f)).length} documents, slides or sheets`] : []), ...(files.length >= MOST ? [`- STOPPED after ${MOST} files. The rest was not checked.`] : [])];
  const first = n ? [`- LOOK AT THIS FIRST: ${n} unexpected ${n > 1 ? 'things' : 'thing'}. If you do not know why ${n > 1 ? 'they are' : 'it is'} here, ask the sender before you go on.`, ...found.map(([name, a]) => `  - ${name}: ${some(a, most)}`)] : [];
  return { changed, missing, keys, unusual: [...steers, ...runs, ...links, ...orders, ...hidden],
    short: ['Checked just now', ...(n ? first : ['- Nothing unexpected']), `- Template files: ${right} of ${must.length} match the list that came with them`, ...more, `- List code: ${list1}. ${page} This is not a virus scan.`].join('\n'), text: [
    ...(n ? first : ['- Nothing unexpected in these checks']), `- Template files compared with the list that came with them: ${right} of ${must.length} match`, ...more, `- List code: ${list1}. ${page}`,
    '- Not checked: viruses, and orders to an AI in other words or languages than the common ones. Use your antivirus. A folder that checks itself can be faked, so the list code matters.'].join('\n') };
}
const inGit = () => GIT ? `This folder is a Git repository, so it is the project itself, whatever its name. Your notes and files become part of the repository, and everyone who can see it can read them: keep it private.${HOSTED ? ' In this cloud session the AI is asked to commit and push the notes after a reply, because nothing else is kept here.' : ''}` : ''; // said with the terms
// Node: 18 is enough for this script. 24.7 or newer is recommended, so the person hears it once, with the terms. Not in a cloud session, where the computer is not theirs to change. The script cannot know the newest version: it never goes online
const NODE = process.versions.node.split('.').map(Number), nodeLine = () => CLOUD || NODE[0] > 24 || (NODE[0] === 24 && NODE[1] >= 7) ? '' : `Node on this computer: version ${process.versions.node}. That is fine for this folder, but too old for Private zips. Recommended is 24.7 or newer. When you have a minute, install the version marked LTS from nodejs.org, or ask your AI to do it for you, then quit and reopen your AI app.`;
const ask = () => [copied(), newcomer(), read(at(TPL, 'TERMS.md')).split('<!-- short -->')[1].trim() + (inGit() ? '\n' + inGit() : ''), look(15).short + (nodeLine() && `\n${nodeLine()}`), isTemplate()
  ? 'To accept and start your project, type this, with your own project name and your own name:\nI agree. Project: PROJECT NAME. Name: YOUR NAME\n\nThis blank template stays as it is, and your project gets its own folder next to it. Already started one? Open the folder with your project\'s name in this app instead. Made with an older version? Type:  upgrade FOLDER  with the place of that folder. It is not changed.'
  : `${opened() ? `To accept, type:  I agree\nYour name here is ${opened().person}. Another name? Type:  I agree. Name: YOUR NAME` : 'To accept, type:  I agree. Name: YOUR NAME'}\nTo work without automatic notes, type:  No thanks`].filter(Boolean).join('\n\n');

// ---------- Session records: one file per session. Only this script writes them, and only for the session that is running.
const SHORT = 'my-project/history/sessions', OLD = 'my-project/history/older';
let moved; // the notes that the script moved to older/: name and folder
const older = () => { if (!moved) { moved = new Map(); for (const m of list(OLD)) for (const n of list(`${OLD}/${m}`)) if (n.endsWith('.md')) moved.set(n, `${OLD}/${m}`); } return moved; };
const where = n => !older().has(n) || fs.existsSync(at(SHORT, n)) ? `${SHORT}/${n}` : `${older().get(n)}/${n}`;
const notes = () => [...new Set([...older().keys(), ...list(SHORT).filter(n => n.endsWith('.md'))])].sort(); // every note, the oldest first
const LABEL = { done: 'Done', decided: 'Decided by the person', suggested: 'Suggested by AI, not decided', idea: 'Idea of the person, not decided', dropped: 'Tried and dropped', learned: 'Learned' };
const TOP = { piece: 'Piece', goal: 'Goal', next: 'Next step', 'not known': 'Not known' };
const ALSO = { done: 'made changed created updated built finished', decided: 'decision decisions agreed decided_by_the_person decided_by_me', suggested: 'suggestion suggestions proposed suggested_by_ai', idea: 'ideas wish wishes idea_of_the_person', dropped: 'rejected tried_and_dropped', learned: 'lesson lessons learnt', next: 'next_step next_steps', 'not known': 'open open_question open_questions unknown', 'keep file': 'keep_files kept_file file', 'leave out': 'left_out', 'wrap up': 'wrapped_up wrapping_up' };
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
  if (n && where(n) !== `${SHORT}/${n}`) { fs.mkdirSync(at(SHORT), { recursive: true }); calm(() => fs.renameSync(at(where(n)), at(SHORT, n))); older().delete(n); } return n; };
const load = n => { const f = at(where(n)); try { return LF(calm(() => fs.readFileSync(f, 'utf8'))); } catch (e) { if (HELD(e)) throw e; return ''; } }; // a note that cannot be read now is not an empty note
const free = (n, most) => { const f = at(where(n)); if (fs.existsSync(f)) calm(() => fs.closeSync(fs.openSync(f, 'r+')), most); }; // before anything is filed: can this note be written?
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

const GAP_OWN = '[left out, it stands in owner-only]'; let ownMask;
function secret(v) { // the same words as in my-project/owner-only/ never get into the notes, because the notes travel with the project
  if (!ownMask) try { ownMask = walk(`${MINE}/owner-only`).some(f => !/\.gitkeep$/.test(f)) ? S().ownWords(ROOT, undefined, [], letIn) : { mask: x => x, near: () => false }; } catch { ownMask = { mask: x => x, near: () => false }; } return ownMask.mask(v, GAP_OWN);
}
const letIn = () => notes().flatMap(n => notesOf(load(n)).filter(l => TYPED.test(l))).join('\n'), TYPED = / \(typed by [^()]+\)$/; // the person put these words into the notes, after the script had left them out
// While a list for a zip waits for its yes, the talk is about the zip. "No word about the pay in the notes" would tell the other person exactly that
const ABOUT_ZIP = /\b(zip|padlock|pack(s|ed|ing)?|number|phone|list)\b|\bnotes?\b|\b(must|should|may|can|shall|do|does|did|will|would)(n['’]t| not| never)\b.{0,40}\b(know|see|read|hear|tell|told|show|find out)\b|\b(send|sent|sends|shared?|shares|goes?|went)\b.{0,30}\b(along|to)\b/iu, OWN_TALK = /\bowner[-_ ]only\b/i;
function aboutZip(v, open1) { secret(''); if (OWN_TALK.test(v) && walk(`${MINE}/owner-only`).some(f => !/\.gitkeep$/.test(f))) return true; if (!open1) return false;
  const w = v.toLowerCase(); return ABOUT_ZIP.test(v) || ownMask.near(v) || /\b(no|not|nothing|never|without|only|nobody)\b|n['’]t\b/i.test(v) && splitNames((open1.l || {}).names || '').some(n => w.includes(n.toLowerCase().split(/\s+/)[0])); }

// Read the "Project notes" block at the end of a reply and add it to the record.
function takeNotes(t, reply, open1, all) { // open1: a list for a zip waits for its yes, and other messages came after it. all: a look back over the chat, so a line that stands anywhere in these notes is not written again
  let wrap = false; const lines = (reply || '').replace(/\r/g, '').replace(/\*\*|__/g, '').split('\n').filter(l => !/^\s*```/.test(l)), label = l => l.match(/^(\s*(?:[>*•–-]|\d+[.)])\s*)*(\p{L}[\p{L} ]{1,30}?)\s*(\([^)]*\))?\s*:\s+(.*)$/u) || l.match(/^(\s*(?:[>*•–-]|\d+[.)])\s*)*(\p{L}[\p{L} ]{1,30}?)\s*(\([^)]*\))?\s*:()$/u);
  const known = l => { const m = l && label(l); return m && meaning(m[2].toLowerCase()); }, told = [], aloud = [], rows = [];
  let from = -1, again = false; lines.forEach((l, i) => { const m = l.match(/^[^\p{L}\p{N}]*project notes\b(.*)$/iu); if (!m) return;
    const rest = m[1].replace(/\([^)]*\)/g, '').replace(/[^\p{L} ]/gu, '').trim().toLowerCase(); if (!rest || rest === 'rewritten' || rest.startsWith('nothing to keep') || known(lines.slice(i + 1).find(x => x.trim()))) { from = i; again = rest.startsWith('rewritten'); } });
  if (from < 0) return { t, found: false, saved: 0, told, aloud };
  const before = t, bare = x => x.replace(/^- [\d-]{10} [\d:]{5} /gm, '- ').split('\n').sort().join('\n'), old = notesOf(t).filter(l => !/^- [\d: -]{16} \[script\]/.test(l)).map(l => l.slice(19));
  const last = +([...t.matchAll(/notes saved: (\d+)/gi)].pop() || [])[1] || 0, latest = all ? old : last ? old.slice(-last) : []; // the lines of the last block. An AI often repeats them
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
    if (k === 'wrap up') { wrap = !/^\W*(no|not|nein|non)\b/i.test(v); continue; } // the person stopped for now in words that the script does not know
    if (k === 'piece') { const p = secret(hide(v)).trim(); if (p && p !== cur) { group(); cur = p; } if (p) top.piece = p; continue; }
    if (!v.trim() || (!TOP[k] && /^[^\p{L}\p{N}]*(none|nothing|no|n\/a)?[^\p{L}\p{N}]*(\||$)/iu.test(v))) continue; // "Keep file: none"
    if (k === 'decided' && /\b(I|the AI) (decided|chose|refused|left|did not|won't|will not)\b/i.test(v)) k = 'suggested';
    const whole = `${{ decided: 'Decided: ', next: 'Next: ', 'not known': 'Not known: ' }[k] || ''}${clip(hide(v), 200)}`; // for the person's screen only, never for a note
    if (k !== 'keep file' && k !== 'leave out' && !old.includes(`${LABEL[k] || 'Note'}: ${v}`) && aboutZip(v, open1)) { told.push(`Left out of the notes: one "${TOP[k] || LABEL[k] || 'Note'}" line that was about packing the project, and not about the project itself.`); // this stands in the note too, so it says no more than that
      if (k === 'decided') aloud.push(`Not in the notes, because it sounds like it is about the zip: "${whole}"\nShould it be in the notes? They go along when you share the project. Then type: put in my notes: ${whole}`); continue; }
    if (k === 'keep file' || k === 'leave out') { const [src, ...why] = v.split('|').map(s => s.trim()), filed = already(t, src); if (filed) continue;
      const r = keep(k, src, ...why.map(x => secret(hide(x)))); if (!r) { told.push('A "Leave out" line named something that is not in this folder, so there was nothing to move. Its name was not written into the notes.'); continue; }
      if (!/^NOT/.test(r) || !t.includes(` ${r}\n`)) t = addTo(t, 'Files', `${now()} ${r}`); told.push(/^NOT/.test(r) ? r : k === 'leave out' ? `Left out: ${r.split(' | ')[0]}. If it is confidential, move it out of this folder. An AI can still find it there.` : 'Filed: ' + r); continue; }
    const seemly = hide(v), safe = secret(seemly), line = `${LABEL[k] || 'Note'}: ${safe}`; if (!TOP[k] && !again && latest.includes(line)) { repeated++; continue; }
    if (seemly !== v) told.push(`Left out of the notes because it looks private: part of the "${TOP[k] || LABEL[k] || 'Note'}" line.`); if (safe !== seemly) { told.push(`Left out of the notes because it stands in ${MINE}/owner-only/: part of the "${TOP[k] || LABEL[k] || 'Note'}" line. The notes go along with the project.`); aloud.push(`A part of this line is not in the notes, because it stands in your folder owner-only: "${whole}"\nShould it be in the notes? They go along when you share the project. Then type: put in my notes: ${whole}`); }
    if (k === 'next' || k === 'not known') { const s = NONE.test(safe) ? 'nothing' : safe; open[k] = open[k] && open[k] !== 'nothing' && s !== 'nothing' ? `${open[k]}; ${s}` : s; }
    else if (TOP[k]) top[k] = top[k] ? `${top[k]}; ${safe}` : safe; else { head(); t = addTo(t, 'Notes', `${now()} ${line}`); added++; }
  }
  group(); for (const k in top) t = setTop(t, TOP[k], top[k]);
  const mine = points(t, ''); if (mine.some(p => p.script)) for (const k of ['Next step', 'Not known']) t = setTop(t, k, inWords(standing(mine), k, 9, 300, named(getTop(t, 'Piece')))); // the top of the note: what stands in this chat, for every piece it worked on
  if (bare(t) === bare(before)) t = before; // nothing new, so a checked record stays checked
  return { t, found: true, wrap, saved: t !== before, count: added + (repeated ? last : 0), told, aloud, refused: told.filter(x => /^(NOT|Left out of)/.test(x)) };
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
  if (from.startsWith(`${MINE}/owner-only/`)) return 'NOT KEPT: a file in owner-only stays there. Filed copies go along with the project';
  if (!dir && k !== 'leave out' && isLock(from)) return `NOT KEPT: ${from} is a padlock file for a Private zip. Leave it where it is. It is used when the person packs for its owner`;
  if (dir && !inbox) return `NOT KEPT: ${src} is a folder. Move it into ${INBOX}/ first, or zip it`;
  if (!dir && !fs.statSync(file).isFile()) return `NOT KEPT: ${src} is not a file`;
  if (from.startsWith(FILES + '/') && !inbox) return `NOT KEPT AGAIN: ${from} is already filed`;
  const inUse = `NOT KEPT: ${from} is in use by another program, so it stays where it is. Is it closed? Then write the same line again`; if (!dir) try { calm(() => fs.closeSync(fs.openSync(file, 'r'))); } catch { return inUse; }
  const risky = f => SECRET.test(f) || (fs.statSync(path.join(ROOT, f)).size < 2e6 && read(path.join(ROOT, f)).match(KEYS));
  if (k !== 'leave out' && (dir ? walk(from, []).slice(0, 2000).some(risky) : risky(from))) return `NOT KEPT: ${from} may hold passwords or keys. Move it out of this folder`;
  const ext = dir ? '' : path.extname(from), kind = ext.slice(1).toLowerCase();
  const type = k === 'leave out' ? 'left-out' : dir ? 'folders' : Object.keys(TYPES).find(x => TYPES[x].split(' ').includes(kind)) || 'other';
  const base = clean(path.basename(from, ext)).replace(/^\d{4}-\d\d-\d\d-/, '') || 'file';
  fs.mkdirSync(at(FILES, type), { recursive: true });
  let n = 1, to; do { to = `${FILES}/${type}/${now().slice(0, 10)}-${base}${n > 1 ? '-' + n : ''}${ext}`; n++; } while (fs.existsSync(at(to)) || fs.existsSync(at(to.replace(FILES, AGED)))); // a name is never used twice, also after the older version has moved away
  try { calm(() => inbox ? fs.renameSync(file, at(to)) : fs.copyFileSync(file, at(to))); } catch (e) { if (HELD(e)) return inUse; throw e; }
  return k === 'leave out' ? `${to} | left out of the project | - | ${piece}` : `${to} | from ${from} | ${piece} | ${why}`;
}
// ---------- Pages that the script builds from the notes: the list of files, one page for each piece, and "my project so far". Nobody edits them.
const RECORD = /^my-project\/history\/(sessions|older\/[^/]+)\/[^/]+\.md$/, DATED = /(^|\/)\d{4}-\d\d-\d\d-\d{4}-[^/]*\.md$/, AGED = 'my-project/files/older-versions';
const nowAt = p => p.replace(/^(files|updates|shared)\//, MINE + '/$1/').replace(/^stages\//, WORK + '/'); // a path in a note that was written before version 2.4
const spot = f => fs.existsSync(at(f)) ? f : f.startsWith(FILES + '/') && fs.existsSync(at(f.replace(FILES, AGED))) ? f.replace(FILES, AGED) : ''; // a filed file, also after the script moved it to older-versions/
const save = (file, text) => { if (read(file) !== text) try { calm(() => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }, 600); } catch (e) { if (!HELD(e)) throw e; } }; // a page that somebody has open is built the next time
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
const NONE = /^[^\p{L}\p{N}]*(none|nothing|no|n\/a|nichts|keine|nada|rien|all (answered|clear|known)|answered|solved)?( (left|open|more|yet|for now))*[^\p{L}\p{N}]*$/iu, HANDING = /notes checked|hand(ed|ing)?[ -]?(it |this )?(over|off)|\bcopy for\b|\bpart for\b|\bPART\.md\b|\bpadlock\b|\b(pack|zip|send|merge|fill in|make|prepare|finish)\b.{0,20}\b(the|a|his|her|their|my|this) part\b|\bpack\b.{0,20}\b(project|folder)\b|\b(private|invited|public) zip\b/i;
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
const signed = (t, who) => t.replace(/\.$/, '').endsWith(`(${who})`) ? t : `${t} (${who})`, NEWEST = 'The newest first. Where two do not go together, the newer one counts.\n'; // the AI may have written the name into the note already
const pageOf = piece => (clean(piece).toLowerCase().replace(/\.md$/, '').slice(0, 60) || 'general') + '.md';
function pages({ lines, tops, open, st }) { // one page for each piece: the lasting points of all its notes, the newest first. Older notes can then move away
  const by = new Map(); for (const l of lines) { const f = pageOf(l.piece); if (!by.has(f)) by.set(f, { name: l.piece, all: [] }); by.get(f).name = l.piece; by.get(f).all.push(l); }
  for (const e of st) if (!by.has(pageOf(e.piece))) by.set(pageOf(e.piece), { name: e.piece, all: [] }); // a piece that has only a next step so far gets its page too
  const made = new Set(), early = (a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0;
  for (const [file, { name, all }] of by) {
    const pts = open.filter(p => pageOf(p.piece) === file), own = st.find(e => pageOf(e.piece) === file) || {}, last = [...all, ...pts, ...tops.filter(t => pageOf(t.piece) === file)].sort(early).at(-1), from = [...new Set([...all, ...pts].map(l => l.note))].sort(), stem = file.slice(0, -3), old = `${stem}-earlier-1.md`;
    const make = scale => { const shown = new Set(), body = SHOW.map(([k, head, n]) => { const a = all.filter(l => l.kind === k).reverse(), most = Math.max(3, Math.round(n * scale)), more = a.length - most; a.slice(0, most).forEach(l => shown.add(l));
      return a.length ? `\n## ${head}\n${k === 'decided' && a.length > 1 ? NEWEST : ''}${a.slice(0, most).map(l => `- ${l.time.slice(0, 10)} ${signed(clip(l.text, 400), l.who)}\n`).join('')}${more > 0 ? `- and ${more} older: ${old}\n` : ''}` : ''; }).join(''); return { body, rest: all.filter(l => !shown.has(l)).reverse() }; };
    let scale = 1, m = make(1); while (m.body.length > PAGE - 2500 && scale > 0.05) { scale /= 1.5; m = make(scale); } // a long piece: fewer points on its page, the rest on the earlier pages
    const more = parts(m.rest.map(l => `- ${l.time.slice(0, 10)} ${LABEL[l.kind] || 'Note'}: ${signed(clip(l.text, 1500), l.who)}\n`), PAGE - 500);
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
    ...(decided.length ? ['', '## Last decisions', ...(decided.length > 1 ? [NEWEST.trim()] : []), ...decided.map(l => `- ${l.time.slice(0, 10)} ${clip(l.text, 240)}${l.piece !== 'general' ? ` (${l.piece})` : ''}`)] : []),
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
- To stop for today, type in the chat: Done. Wrap it up!\n- To share the project, or to take it to another computer or AI app, type "pack my project".
- More help: README.md, one level up.

For an AI app: this is only the content folder. The rules are in AGENTS.md, one level up. Ask the person to open that folder instead of this one.
`);
}
function build() { const g = gather(), rows = filed(); index(rows); pages(g); about(g, rows); }
const isLock = f => { try { return fs.statSync(at(f)).size < 60000 && (/-padlock[^/]*\.txt$/i.test(f) || read(at(f)).includes('-----BEGIN PADLOCK-----')); } catch { return false; } }; // a padlock file for a Private zip. It waits in the inbox until the person packs for its owner, so nobody has to sort it
const padlocks = () => { const all = locks(), real1 = n => read(at(INBOX, n)).replace(/\0/g, '').includes('BEGIN PADLOCK'), good = all.filter(real1), bad = all.filter(n => !good.includes(n)); // for the AI
  return `${good.length ? `In ${INBOX}/ is a padlock file: ${some(good, 4)}. It is for a Private zip. Leave it there and do not file it. Say once: to use it, type: pack my project, private, for NAME. ` : ''}${bad.length ? `In ${INBOX}/ is ${some(bad, 4)}. It is named like a padlock file, but this template did not make it, so it does not work. Say so once. The person types: pack my project, private, for NAME. The script then writes the message that says how to make the right one. ` : ''}`; };
const waiting = () => list(INBOX).filter(n => !isLock(`${INBOX}/${n}`)), locks = () => list(INBOX).filter(n => isLock(`${INBOX}/${n}`));
// The notes of this person that nobody has checked yet. The same name on another computer is the same person, so a packed project can go on there
const says = t => own(t) || /\n## Files\n+- /.test(t) || ['Goal', 'Next step', 'Not known'].some(k => getTop(t, k));
const everyNote = (skip = [], room = 9000) => { // all other lines of the notes, also those that are checked or from other people: they go along when the project is shared
  const a = S().noteLines(notes().filter(n => !skip.includes(n)).map(n => [n, load(n)])), out = []; let size = 0; if (!a.length) return '';
  for (const x of a) { const l = `- ${x.when} ${x.who ? `${x.who}: ` : ''}${x.text.length > 200 ? x.text.slice(0, 199).trimEnd() + '…' : x.text}`; if (out.length && size + l.length > room) break; out.push(l); size += l.length + 1; }
  return `${skip.length ? 'The other notes in this folder' : 'All notes in this folder'}, ${a.length === 1 ? 'one line' : `${a.length} lines, the newest first`}:\n${out.join('\n')}${a.length > out.length ? `\nThese are the newest ${out.length}.` : ''}\nOne file for each chat is in ${SHORT}/, and one page for each piece of work is in ${PIECES}/.`;
};
const nothingToCheck = () => notes().some(n => says(load(n))) ? `Nothing is waiting for your check. ${everyNote() || `One file for each chat is in ${SHORT}/, and one page for each piece of work is in ${PIECES}/.`}` : 'There are no notes in this folder yet, so there is nothing to read, and none go along when you share it.';
const mine = who => notes().filter(n => { const t = load(n); return people(t).includes(who) && !/^checked/.test(getTop(t, 'Status')); });

// ---------- The folder tidies itself. Things are moved, never deleted, and the person hears it in one line.
const LICENCES = ['LICENSE-MIT', 'LICENSE-CC-BY-4.0'], ours = f => { const m = read(at(TPL, 'files.txt')).match(new RegExp(`^([0-9a-f]{64})  \\w+  ${f.replace(/\./g, '\\.')}$`, 'm')); return !!m && code(read(at(f)).replace(/\r/g, '')) === m[1]; }; // the full licence texts lie at the top of the blank template, where GitHub looks for them. In a project they move to .agents/, so that nobody takes them for the licence of the project
const putLicences = () => { if (isTemplate()) return; for (const f of LICENCES) try { if (!fs.existsSync(at(f)) || !ours(f)) continue; if (fs.existsSync(at(TPL, f))) fs.rmSync(at(f)); else fs.renameSync(at(f), at(TPL, f)); reseen([[f, null]]); } catch {} };
const HOME = ['readme.md', 'agents.md', 'my-project', 'copied-from.md', 'passed-on.md', 'part.md'], INSIDE = ['readme.md', 'project.md', 'summary.md', 'work', 'files', 'history', 'updates', 'shared', 'owner-only'];
const isStart = f => /^START-HERE(-FIRST)?\.txt$/.test(f) && read(at(f)).startsWith('START HERE'); // the first page of the zip that this folder came in
const loose = (dir, ok) => { try { return fs.readdirSync(at(dir)).filter(n => !(dir === '' && (isStart(n) || LICENCES.includes(n) && ours(n))) && !n.startsWith('.') && !ok.includes(n.toLowerCase()) && !SKIP.test(n) && !STEERS.test(n) && !/^(Thumbs\.db|desktop\.ini|~\$.*)$/i.test(n)).map(n => path.posix.join(dir, n)); } catch { return []; } };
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
  putLicences();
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
  build(); const l = look(), bad = [], see = [], { files, map, first } = changes(), all = walk(), names = new Set(all.map(f => path.basename(f))), came = read(CAME), merged = broughtIn();
  const records = all.filter(f => RECORD.test(f) && DATED.test(f)), add = (what, a, how) => a.length && bad.push(`${what}: ${some(a, 40)}${how ? `. ${how}` : ''}`);
  for (const f of records) { const t = read(at(f)), s = getTop(t, 'Status') || 'no status', b = path.basename(f);
    if (CLOSED.test(s) || (!CHECKED.test(s) && came.includes(b))) see.push(`${b} (${CLOSED.test(s) ? s : `came with this copy, ${signedOff(t) || sentBy(t) || merged.has(b) ? 'not checked' : 'never signed off'} by ${people(t).at(-1)}`})`); else if (!CHECKED.test(s) && sentBy(t)) see.push(`${b} (sent by ${people(t).at(-1)}, and not marked as checked. A merge takes it anyway)`); else if (!CHECKED.test(s)) bad.push(`${b}: ${s}`); // notes that another person left: named, and they do not stop a handoff
    if (!intact(t)) bad.push(`${b}: changed outside the script`); }
  add('Session notes that are gone. Put them back, or see "Taking a note out" in .agents/HOW-TO.md', everRecord().filter(n => !names.has(n)));
  // Someone said no to the notes: their approved update takes the place of a note, and the files are only named.
  const without = declined(), covered = without && files.some(f => /^my-project\/updates\/[^/]+\.md$/.test(f) && /^\W*Status:\W*approved/im.test(read(at(f)))), paused = records.some(f => /^off/.test(getTop(read(at(f)), 'Automatic notes')));
  if (!covered) add('Changed, and no session note says so. ' + (without ? `Notes are off in this copy, so write what changed in an update in ${UPDATES}/ and approve it` : paused ? 'Type "notes on", so that the script writes them down, then "notes checked"' : 'Tell your AI what changed and why, so that it gets into the notes'), files);
  if (waitingNotes().length) bad.push(`Not in the notes yet: ${stillWaits(waitingNotes())}, because another program held the file. Close that program and type any message, then they go in`);
  add('Updates that nobody has approved yet', drafts(), YES);
  add(`Not sorted yet in ${INBOX}/`, waiting(), SORT);
  add('May hold passwords or keys. Take them out, or out of the copy you send', GIT ? l.keys : l.keys.filter(f => !foreign(f)));
  add('Template files changed or missing', [...l.changed, ...l.missing]);
  add('Blanks left to fill in', all.filter(f => /^my-project\/(PROJECT|SUMMARY)\.md$|^PART\.md$|^my-project\/history\/lessons\.md$|^my-project\/work\/[^/]+\/CONTEXT\.md$/.test(f) && read(at(f)).includes('{{')));
  see.unshift(...l.unusual, ...all.filter(f => /^my-project\/updates\/[^/]+\.md$/.test(f) && !/\/\d{4}-\d\d-\d\d-\d{4}-/.test(f)).map(f => f + ' (no date and time in its name)'));
  if (late()) see.push(`${MINE}/SUMMARY.md (out of date since ${late()})`);
  see.push(...long().map(([f, n, m]) => `${f} (${n} characters: shorten it, the limit is ${m})`));
  see.push(...all.filter(f => /^my-project\/files\/left-out\/(?!\.)/.test(f)).map(f => f + ' (move it out of this folder)'));
  const recent = records.filter(f => !came.includes(path.basename(f)));
  see.push(...recent.filter(f => /as the AI reported/.test(getTop(read(at(f)), 'Status'))).map(f => path.basename(f) + ' (checked in a chat, as the AI reported)'), ...records.filter(f => (merged.has(path.basename(f)) || recent.includes(f)) && byHand(read(at(f)))).map(f => path.basename(f) + ' (written by hand: the script cannot tell by whom)'));
  const closed = all.filter(f => CLOSED_FILE.test(f) && !/^my-project\/files\/(left-out|inbox)\//.test(f));
  const unsure = first ? 'NOT KNOWN YET: the notes have not started in this copy, so changes without a note cannot be found. In a new part that you are about to send, this is normal.' : '';
  return { ok: !bad.length && !first, why: [...bad, ...(unsure ? [unsure] : [])].join(' / '), look: l.text, text: (covered && files.length ? `Notes were off in this copy, so no session note says why these files changed. Read the update, and ask the person: ${some(files, 40)}\n\n` : '') + (see.length ? `Look at these before you send: ${some(see, 40)}\n\n` : '') + (closed.length ? `The script cannot read these. Open them and look for names, speaker notes, comments and hidden sheets: ${some(closed, 20)}\n\n` : '') + (bad.length ? 'NOT READY to hand over\n- ' + [...bad, ...(unsure ? [unsure] : [])].join('\n- ') : unsure || `Ready to hand over. ${records.length ? `${records.length} session ${records.length === 1 ? 'note' : 'notes'}, ${see.some(x => /never signed off|came with this copy, not checked|\(sent by |^.* \(closed by /.test(x)) ? 'yours all checked' : 'all checked'}.` : 'No session notes.'} ${covered && files.length ? 'Changes made with notes off are named above.' : 'Every changed file is in a note.'}`) };
}
// Names of all notes this folder ever had, so that a deleted one is noticed
const RECORDS = at(STATE, 'records.txt'), everRecord = () => read(RECORDS).split(/\r?\n/).filter(n => /\.md$/.test(n)), listed = name => { if (!everRecord().includes(name)) put(RECORDS, name + '\n', true); };

// ---------- The end of a session, a project's own folder, and the copy for the next person
const CAME = at(STATE, 'came-with.txt'), broughtIn = () => new Set(read(CAME).split(/\r?\n/).filter(l => / \| brought in/.test(l)).map(l => l.split(' | ')[0])), FROM = 'COPIED-FROM.md', PASSED = 'PASSED-ON.md'; // in a copy: the notes that were already there, or that a merge brought in, and the page that says where it came from. In a folder that was passed on: which copy was made
const hands = () => { const t = read(at(FROM)); return !t ? 0 : +getTop(t, 'Copy number') || 1 + (t.match(/^- Copied from /gm) || []).length; }; // through how many hands this folder has gone since the original
const copied = () => { const o = opened(), t = read(at(FROM)), g = k => getTop(t, k); return o ? `This is your own copy of the project "${o.project}". You opened it from the ${o.kind} zip of ${o.by}.` : !t ? '' : g('Same folder') ? `This folder was passed on, and it counts as copy ${hands()} of this project. ${g('Made by') === g('Made for') ? `${g('How') || `${g('Made by')} went on with the work`}, on ${g('Made on').slice(0, 10)}` : `${g('Made by')} passed it on to ${g('Made for')} on ${g('Made on').slice(0, 10)}`}.${g('Left off') ? ` ${g('Left off')}.` : ''} No second folder was made${/Git/.test(g('Same folder')) ? ', because the folder is kept in Git, which keeps its earlier states' : ': the folder went on as it was'}.` : `This folder is copy ${hands()} of this project, copied from "${g('Copied from')}". ${g('Made by') === g('Made for') ? `${g('Made by')} made it to go on with the work` : `${g('Made by')} made it for ${g('Made for')}`}.${g('Left off') ? ` ${g('Left off')}.` : ''} The folder it was copied from was not changed.`; };
const passed = () => { const l = read(at(PASSED)).trim().split('\n').pop().replace(/^- /, '').split(' | '); return l[3] ? `This folder was passed on: copy ${l[1]} was made for ${l[2]} on ${l[0]}, in the folder "${l[3]}". The copy with the highest number is the current one, so work there, and here only if you mean to. This folder is kept as history.` : ''; };
const FEEDBACK = (read(at(TPL, 'TEMPLATE.md')).match(/^Feedback: (https:\/\/\S+)/m) || [])[1];
const thanks = () => FEEDBACK ? `\nHow did this folder work for you? Your feedback makes it better: ${FEEDBACK}` : '';
const ASKED = at(STATE, 'asks.json'), ASKS = /[?\uff1f\u061f][\s"'\u201d\u00bb)]*$|^(?:what(?:'?s| is| are| does| do)|how (?:do|does|much|many|can)|where (?:is|are)|who (?:is|said)|why|which)\b[^.,;!\n]{0,120}$/i; // a question is no goodbye, unless the script itself knows it as one
// "Done. Wrap it up!", "wind up" and what people say in their place. Only a whole message, or its last sentence, counts: "wrap up the intro text" is work
const WIND = new RegExp(String.raw`^\W*(?:(?:ok(?:ay)?|great|good|nice|perfect|super|thanks|thank you|all right|alright|right|yes|no|nope|nothing else|so|now|and|then|please|let'?s|go ahead|time to|it'?s time to|(?:you|we|can you|could you|we can|you can|i want to|i'?d like to)|(?:(?:that|this|it|all) )?looks (?:good|great|fine)|that'?s (?:it|all)|(?:(?:i'?m|i am|we'?re|we are|it'?s|all) ){0,2}(?:done|finished)(?: here)?(?: for (?:now|today))?)\W+){0,6}`
  + String.raw`(?:(?:wind|wrap)(?:ing|ping)?[ -]?(?:(?:it|this|that|things|everything|all) ){0,2}(?:up|down)|(?:close|end|finish)(?: the| this| our)? (?:session|chat)|(?:(?:i'?m|i am|we'?re|we are) )?(?:all )?(?:done|finished) for (?:today|the day|tonight)|(?:i'?m|i am|we'?re|we are) (?:all )?(?:done|finished) for now|that'?s (?:a wrap|(?:it|all) for (?:today|now|tonight)))`
  + String.raw`(?: (?:the|this|our) (?:session|chat|day))?(?:,? (?:now|please|then|here|for (?:today|now|the day|tonight))){0,3}(?:\W+(?:thanks|thank you|thx|cheers|bye|goodbye|good ?night|see you(?: soon| later| tomorrow)?)){0,3}\W*$`, 'i');
const LEAVE = new RegExp(String.raw`^\W*(?:(?:ok(?:ay)?|great|good|thanks|thank you|all right|alright|well|so|now|and|then|sorry|i think|no|yes|save (?:everything|all|it|this|that)|(?:(?:i'?m|i am|we'?re|we are|all) ){0,2}(?:done|finished))\W+){0,4}`
  + String.raw`(?:(?:(?:that|this|it)(?:'?s| is) )?(?:it|all|enough)(?: from me)? for (?:today|now|tonight|the day)|(?:that'?s|that is) all from me|(?:(?:i|we) )?(?:have to|need to|got to|gotta|must|should) (?:go|leave|stop|run(?= now\W*$|\W*$))(?: (?:now|here|soon|for (?:today|now|tonight)))?|i(?:'?m| am) (?:leaving|off)(?: now| home)?`
  + String.raw`|(?:let'?s |i(?:'?ll| will) |we(?:'?ll| will)? )?(?:stop (?:here|for (?:today|now|tonight))|call it a day)|(?:let'?s )?save(?: (?:everything|all|it|this))? and close(?: (?:it|this|(?:the|this) (?:chat|session|app)))?|close this|(?:good ?)?bye(?: bye)?|good ?night|see you(?: (?:soon|later|tomorrow|then))?|until tomorrow)`
  + String.raw`(?:,? (?:now|please|then|for (?:today|now|tonight))){0,2}(?:\W+(?:thanks|thank you|thx|cheers|bye|goodbye|good ?night|see you(?: soon| later| tomorrow)?)){0,3}\W*$`, 'i'), ends = x => WIND.test(x) || LEAVE.test(x);
const ONLY_DONE = /^\W*(?:(?:ok(?:ay)?|great|good|all|i[\u2019']?m|i am|it[\u2019']?s|it is)\W+){0,3}(?:done|finished)\W*$/i; // "done" alone can also mean: I did what you asked. So the AI looks which it is
const OFF = /^(?!\W*(?:if|when|whenever|once|before|after|because|unless|in|then|first)\b)[^:]+,\s*(?:(?:so|and|but|sorry)\s+)?(?:i (?:have to|need to|must|gotta|got to)|i'?ve got to|gotta) (?:go|run|leave)(?: now)?\W*$/i; // "my train is here, gotta run"
const winds = said => { // is the person finishing this chat? In the last sentence only without quotes: a poster may say "Wrap it up!" too. "When do I type Done. Wrap it up?" is a question, and "The card says: Done. Wrap it up!" is a text
  const s = said.replace(/[\u2018\u2019\u0060\u00b4]/g, "'").replace(/[^\S\n]+/g, ' ').trim(), cut = x => x.split(/[.!?\n]+/).filter(y => /\w/.test(y)), end = s.slice(-400), all = cut(end), short = cut(end.replace(/(?:[\s,.!-]+(?:thanks|thank you|thx|cheers|bye|goodbye))+\W*$/i, '')), last = short.at(-1) || '';
  if (/\?\W*$/.test(s.slice(-20)) && !/\b(?:can|could|shall|may|will|would) (?:you|we|i)\b/i.test(all.at(-1) || '') || /:\W*(?:(?:ok(?:ay)?|all|it's|i'm|great|good)\W+){0,2}(?:done|finished|great|good|ok(?:ay)?|thanks|that's it)\W*$/i.test(short.at(-2) || '')) return false;
  return s.length < 200 && ends(s) || all.length > 1 && all.at(-1).length < 100 && !/["\u201c\u201d\u00ab\u00bb]/.test(s.slice(-120)) && LEAVE.test(all.at(-1)) || last.length < 200 && !/["\u201c\u201d\u00ab\u00bb]/.test(last) && !/["\u201d\u00bb]\W*$/.test(s.slice(-40)) && (ends(last) || OFF.test(last)); };
const HAND = /^\W*(please\s+)?hand\s+((it|this|the (project|folder))\s+)?over\s+to\s*:?\s+(.{1,60})$/i;
const TIDY = /^\W*(please\s+)?tidy(\s+(it|this|the folder|my project))?(\s+up)?(\s+(now|please))?\W*$/i;
const onBranch = () => { const b = branch(); return !GIT || !b || /^(main|master)$/.test(b) ? '' : HOSTED ? `This work is on the branch "${b}", and not yet on the main branch of the repository. A new session starts from the main branch: after the yes, the AI looks for this work, finds the branch and asks whether to go on from it. To make it the main state for everyone, merge the branch on GitHub: the button "Merge pull request". Is the pull request marked as a draft? Press "Ready for review" first.\n` : `This work is on the Git branch "${b}". Whoever goes on needs that branch, or has it merged into the main branch first.\n`; };
const asksKind = () => !GIT && !CLOUD && !back(), askKind = id => { if (asksKind()) put(OPEN_Q, JSON.stringify({ t: 'kind', wound: true, id, at: Date.now() }) + '\n'); }; // in a repository or a cloud session, sharing goes another way
const wound = (t, who, pushing) => { const bk = back(), n = notesOf(t).filter(l => !l.includes('[script]')).length, open = solve(), them = who ? others(who) : []; // what the person reads at the end of a session
  if (bk) return `This chat is wrapped up, and saved in this folder. But this folder is only the part that ${bk.by} sent back.\nYou can close this chat. Next time, do not open this folder again.\n${bk.go}`;
  const s = sent(), top = `This chat is wrapped up. Everything is saved in this folder: your files, and ${n || 'no'} ${n === 1 ? 'note' : 'notes'} of this chat in ${SHORT}/.${open ? `\nStill open: ${open}` : ''}
Next step: ${getTop(t, 'Next step') || 'not written down'}${them.length ? `\nNot confirmed yet: the part of ${names(them)}. When you know, type:  close as done   or:  close as not finished` : ''}`;
  if (asksKind()) return `${top}
Do you want to pack the project now, to share it or to take it along? Type a number:
1  Public: anyone who gets it can read it
2  Invited: it asks for a name on your list. For example:  2, for Ravi
3  Private: it opens only on the computers of the people you choose. New, so not for real secrets yet. For example:  3, for Ravi
No? Then just close this chat. Next time, open this folder in your app: ${ROOT}
Also possible:${s && !same(s.by, who || '') ? `  send it back  (to ${s.by}),` : ''}  make a backup  (for yourself),  hand over to NAME  (someone else goes on, in a full copy)${thanks()}`;
  return `${top}
${pushing ? 'The AI was asked to commit and push these last notes too, and says above whether that worked. After that you can close this chat. Next time, open the same repository in a new session.' : `${unsaved().trim() ? unsaved().trim() + '\n' : ''}${CLOUD && unsaved() ? 'After that you can close this chat. Next time, open the same repository in a new session.' : `You can close this chat. Next time, open this folder in your app: ${ROOT}`}`}
${onBranch()}A new chat, another AI app or another computer can go on from it. To take it along as one file, or to share it, type:  pack my project${GIT ? '' : '\nA backup for yourself, in case this computer breaks? Type:  make a backup'}
Will someone else continue? Type:  hand over to NAME\n${GIT ? 'The folder then gets a page that says where to start. No second folder is made, because Git keeps this one as it is now.' : 'That person gets a full copy in a new folder, with a page that says where to start. This folder stays as it is.'}${thanks()}`; };
function copyTo(to, leave) { // copies this folder to a new one next to it. Never over something that exists
  const out = []; if (fs.existsSync(to)) throw new Error(`${to} already exists`);
  for (const f of walk()) { if (leave.test(f) || fs.lstatSync(at(f)).isSymbolicLink()) { out.push(f); continue; } fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); calm(() => fs.copyFileSync(at(f), path.join(to, f), fs.constants.COPYFILE_EXCL)); }
  return out;
}
function fill(who) { const p = at(MINE, 'PROJECT.md'), t = read(p), n = path.basename(ROOT), l = at(MINE, 'history', 'lessons.md'), k = read(l); if (/\{\{(PROJECT_NAME|OWNER)\}\}/.test(t)) fs.writeFileSync(p, (BLANK.test(n) ? t : t.replaceAll('{{PROJECT_NAME}}', () => n)).replaceAll('{{OWNER}}', () => who)); if (t.includes('{{OWNER}}') && k.includes('Keeper: {{LEAD}}')) fs.writeFileSync(l, k.replace('Keeper: {{LEAD}}', () => `Keeper: ${who}`)); } // a folder that the person renamed: its name is the project's name. A Git clone that still has the template's name: the AI asks for the name
function project(name, who) { // from the blank template: the project's own folder
  const dir = clean(name), to = path.join(path.dirname(ROOT), dir);
  if (!dir || !who) return { no: 'Please type both, with your own words after the colons, for example:  I agree. Project: Spring campaign. Name: Tom' };
  if (fs.existsSync(to) || BLANK.test(dir)) return { no: `"${dir}" cannot be used as a folder name here, because it already exists or starts like the template. Choose another name.` };
  copyTo(to, /^\.project-state\//);
  const p = path.join(to, MINE, 'PROJECT.md'); fs.writeFileSync(p, read(p).replaceAll('{{PROJECT_NAME}}', () => name).replaceAll('{{OWNER}}', () => who));
  return { to };
}
// A copy for the next pair of hands. Its name and its first page say which copy it is, so that the newest one is easy to find
const SUFFIX = /-(copy-\d+-.+|(for|continued-by)-.+-\d{4}-\d\d-\d\d(-\d+)?|(packed|public|invited|backup)-\d{4}-\d\d-\d\d(-\d+)?)$|(?<=-part-.+)-back(-\d+)?$/;
function since(person) { // for someone who worked here before: where they stopped, and what others did after that
  const g = gather(), tops = [...g.tops].sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0), me = t => same(t.who, person), last = tops.filter(me).at(-1); if (!last) return '';
  const after = tops.filter(t => !me(t) && t.time >= last.time), lines = g.lines.filter(l => after.some(t => t.note === l.note)), part = (k, head) => { const a = lines.filter(l => l.kind === k).slice(-6); return a.length ? `- ${head}: ${a.map(l => `${l.text} (${l.who})`).join('; ')}\n` : ''; };
  const shut = tops.filter(me).map(t => t.status.match(/^closed by (.+?) for .+?, ([\d-]{10} [\d:]{5}), as (done|not finished)/)).filter(m => m && !same(m[1], person));
  return `\n## Since ${person}'s last note\n- ${person} stopped on ${last.time}${last.piece !== 'general' ? `, on ${last.piece}` : ''}. Next step then: ${last.next || 'not written down'}\n${shut.length ? `- ${[...new Set(shut.map(m => m[1]))].join(' and ')} closed ${shut.length === 1 ? 'the open note' : `the ${shut.length} open notes`} of ${person} as ${shut.at(-1)[3]}, on ${shut.at(-1)[2]}, because ${shut.length === 1 ? 'it was' : 'they were'} not signed off. ${person} has not checked that. Is it wrong? ${person} says so in the chat, and it goes into a new note.\n` : ''}` + (after.length ? `- After that: ${[...new Set(after.map(t => t.who))].join(' and ')}, ${after.length} ${after.length === 1 ? 'note' : 'notes'}, the last on ${after.at(-1).time}\n${part('decided', 'Decided since')}${part('done', 'Done since')}${part('dropped', 'Dropped since')}${after.filter(t => t.next).length ? `- Next step in the newest of those notes: ${after.filter(t => t.next).at(-1).next} (${after.filter(t => t.next).at(-1).who})\n` : ''}` : '- Nobody else has written a note since.\n');
}
const heldBack = who => { try { const a = [...new Set(S().keepers(ROOT).map(e => e.name).filter(n => !same(n, who)))].join(' and '); return a && `${a} kept own notes out of this copy. You miss something? Ask ${a}`; } catch { return ''; } }; // said by share.cjs, in every zip that leaves something out
const passOn = (file, n, who, dir) => put(file, `${read(file) ? '' : '# This folder was passed on\nThe copy with the highest number is the current one. Work there. This folder is kept as history.\nWritten by the script. Each line: when, which copy, for whom, its folder.\n'}- ${now()} | ${n} | ${who} | ${dir}\n`, true);
function nextCopy(by, next, record, leave, why, more, o) { const here = GIT; // o: this folder was opened from a locked zip, so it is that copy already, and only its first page and lists are missing
  // makes the copy, its first page and its lists. Returns the folder and what was left out
  const day = now(), n = hands() + 1, base = path.basename(ROOT).replace(SUFFIX, ''), was = read(at(FROM)), sha = GIT ? commit() : ''; let i = 1, dir = path.basename(ROOT);
  if (!here && !o) do { dir = `${base}-copy-${n}-${clean(next)}${i > 1 ? '-' + i : ''}`; i++; } while (fs.existsSync(path.join(path.dirname(ROOT), dir)));
  const cameBy = read(CAME).split(/\r?\n/), src = o ? o.folder || o.project : path.basename(ROOT), to = here ? ROOT : path.join(path.dirname(ROOT), dir), title = (read(at(MINE, 'PROJECT.md')).match(/^#\s*(.+?)\s*$/m) || [])[1] || 'no name', first = notes().filter(x => DATED.test(x))[0];
  const st = standing(gather().open, HANDING), real = x => { const v = getTop(load(x), 'Next step'); return v && !HANDING.test(v); }; // a next step about the handover itself does not help the next person
  const when = x => ([...load(x).matchAll(/^- ([\d-]{10} [\d:]{5}) (?!\[script\])/gm)].pop() || [])[1] || getTop(load(x), 'Started').slice(0, 16), mine = x => people(load(x)).some(q => same(q, by)) === (by !== next) ? 1 : 0; // the newest note first. In the same minute: the one of the person who hands over, or for someone who goes on, the one of the others
  const recent = notes().map(x => [x, when(x), mine(x)]).sort((a, b) => a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : b[2] - a[2] || (a[0] < b[0] ? 1 : -1)).map(x => x[0]);
  const last = [...(record ? [record] : []), ...recent].find(real) || record || recent[0], t = last ? load(last) : '', piece = named(getTop(t, 'Piece')) === 'general' ? '' : getTop(t, 'Piece').trim(), stage = `${WORK}/${piece}/CONTEXT.md`;
  const kept = here ? together(walk().filter(f => leave.test(f) && !/^\.(agents|project-state)\/|^(COPIED-FROM|PASSED-ON)\.md$|(^|\/)(\.DS_Store|Thumbs\.db|settings\.local\.json)$/.test(f))) : []; // what a copy would leave out stays in a repository
  const out = here || o ? [] : [...together(copyTo(to, leave).filter(f => !/^\.(agents|project-state)\/|^COPIED-FROM|^START-HERE|\.DS_Store$|Thumbs\.db$/.test(f))), ...skipped], line = (k, v) => v && !v.includes('{{') ? `- ${k}: ${v}\n` : '';
  const chain = (was.split('\n## The chain so far\n')[1] || `- Original: ${was ? getTop(was, 'Copied from') : src}${!was && first ? `, started by ${people(load(first))[0]}` : ''}\n${was ? `- Copy ${n - 1}: ${src}, made by ${getTop(was, 'Made by')} for ${getTop(was, 'Made for')} on ${getTop(was, 'Made on')}\n` : ''}`).split('\n## ')[0].trimEnd() + (here ? `\n- Copy ${n}: this same folder, ${day}${sha ? `, after commit ${sha}` : ''}: ${by === next ? `${by} went on` : `passed on by ${by} to ${next}`}${why ? ` (${why})` : ''}\n` : `\n- Copy ${n}: ${dir}, made by ${by} for ${next} on ${day}${why ? ` (${why})` : ''}\n`);
  fs.writeFileSync(path.join(to, FROM), `# This folder ${here ? 'was passed on: it counts as' : 'is'} copy ${n}\nCopy number: ${n}\nCopied from: ${src}\nMade by: ${by}\nMade for: ${next}\nMade on: ${day}\n${here ? `Same folder: yes${GIT ? `, a Git repository${sha ? `. Its last commit before this: ${sha}` : ''}` : ''}\n` : ''}${why ? `How: ${why}\n` : ''}${more ? `${more}\n` : ''}${here ? `No second folder was made${GIT ? ', because this folder is a Git repository: Git keeps every earlier state of it, so nothing is lost' : ': the folder went on as it was'}. The number counts through how many hands the project has gone.` : 'The folder it was copied from was not changed. It stays as history, and this copy is the current one. The copy with the highest number is always the one to work in. Did two people get a copy of the same folder? Then the owner brings the work together with the merge command.'}\n\n## Where to start\n${line('Project', title)}${line('Goal', getTop(read(at(MINE, 'PROJECT.md')), 'Goal'))}${line('Where it stands', getTop(read(at(MINE, 'SUMMARY.md')), 'Status'))}${line('Last piece of work', piece)}${line('Next step', inWords(st, 'Next step', 8, 300, piece || 'general'))}${line('Not known yet', inWords(st, 'Not known', 8, 300, piece || 'general'))}${line('Read first', [`${MINE}/PROJECT.md`, `${MINE}/SUMMARY.md`, ...(fs.existsSync(at(stage)) ? [stage] : []), ...(piece && fs.existsSync(at(PIECES, pageOf(piece))) ? [`${PIECES}/${pageOf(piece)}`] : []), ...(last && t.length <= 6000 ? [where(last)] : [])].join(', '))}${line('Kept out', heldBack(next))}${since(next)}\n## The chain so far\n${chain}\n## Not in this copy\n${out.length ? out.slice(0, 40).map(f => `- ${f}\n`).join('') + (out.length > 40 ? `- and ${out.length - 40} more\n` : '') : `- ${here ? 'Nothing was taken out: this is the same folder' : heldBack(next) || 'The script left no file out'}. Something that was never saved in this folder is not in it either.\n`}`);
  put(path.join(to, STATE, 'came-with.txt'), '# The session notes that came with this copy. The next person is asked for their own yes.\n' + [...new Set([...everRecord(), ...notes()])].map(r => (cameBy.find(l => l.startsWith(`${r} | `)) || r) + '\n').join(''));
  remember(snapshot(null, to), path.join(to, STATE, 'seen.txt'));
  if (!here && !o) passOn(at(PASSED), n, next, dir);
  return { to, dir, n, out, kept, sha };
}
const HERE = String.raw`^\.project-state\/((agreed|came-with|to-show)\.txt|(shown|question|opened|back|parts|asks|waiting|catch-up|copilot)\.json|catch-up-\w+\.md|unsaid\.txt|padlocks\/.*)$|^(COPIED-FROM|PASSED-ON)\.md$|^START-HERE(-FIRST)?\.txt$|(^|\/)(\.DS_Store|Thumbs\.db|settings\.local\.json)$`; // belongs to this folder and this computer, not to a copy
function handOver(next, record) { // a full copy for the next person. Only after the check says that the folder is ready
  const by = people(load(record)).at(-1);
  write(record, addTo(setTop(load(record), 'Hand over to', `${next}, copy made ${now()}`), 'Notes', script(`A full copy was made for ${next}`)));
  const leave = new RegExp(`${HERE}|^my-project\\/owner-only\\/held-back\\.md$|^my-project\\/files\\/(inbox|left-out)\\/(?!\\.gitkeep)`), dots = walk().some(f => foreign(f) && !leave.test(f)); // hidden folders of other programs can hold what was said in this person's chats
  const { to, n, out, kept, sha } = nextCopy(by, next, record, { test: f => leave.test(f) || !!foreign(f) });
  if (GIT) return `This folder is ready for ${next}. It counts as copy ${n} now.\nNo second folder was made, because this folder is a Git repository: Git keeps it as it was${sha ? ` (commit ${sha})` : ''}. COPIED-FROM.md says where ${next} starts.\nAsk your AI to commit and push now. Then ${next} opens the repository in an AI app and types:  hello${onBranch() && `\n${onBranch().trim()}`}${kept.length ? `\nMind this: ${next} gets the whole repository, also what a copy would leave out: ${some(kept, 10)}` : ''}${thanks()}`;
  return `Copy ${n} for ${next} is ready: ${to}\nIt has everything ${next} needs to go on, and COPIED-FROM.md says where to start. Send that whole folder, for example as a zip. ${next} opens it in an AI app and types:  hello\nThis folder was not changed. It stays as history: the copy with the highest number is the current one.${beside('copy')}${out.length ? `\nNot in the copy: ${some(out, 10)}${dots ? `. Hidden folders of other programs stay here, because they can hold what was said in your chats. Should ${next} have one of them? Then copy it into the new folder yourself.` : ''}` : ''}${thanks()}`;
}
const pending = t => { const v = getTop(t, 'Hand over to'); return /, copy made /.test(v) ? '' : v; };

// ---------- A folder was passed on without a sign-off. That can be fine: the work may be midway. The next person hears it first, and decides
// Who is "the next person"? Someone with another name. "Riya" and "Riya Test" count as one person, on any computer.
const wasWound = t => /^- [\d: -]{16} (winding up|wound up)/m.test(t), words = s => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), same = (a, b) => { const x = words(a), y = words(b); return x.length && y.length && (x.every(w => y.includes(w)) || y.every(w => x.includes(w))); }, names = a => [...new Set(a.map(n => people(load(n)).at(-1)))].join(' and ');
const endOlder = (name, who) => { for (const n of list(SHORT)) if (n !== name) { const t = load(n); if (/^open/.test(getTop(t, 'Status')) && who && same(people(t).at(-1), who)) write(n, setTop(t, 'Status', `ended ${now()}, not checked by the person yet`)); } }; // this person's older chats, left without a goodbye: whoever wraps up a later chat has finished those too. A chat that still runs in another window opens its own note again with the next message
const signedOff = t => { const m = [...t.matchAll(/^- [\d: -]{16} (winding up|wound up)$/gm)].pop(); return !!m && /^(ended|shown)/.test(getTop(t, 'Status')) && (t.slice(m.index).match(/ message \d+$/gm) || []).length <= 1; }; // the person typed "wind up", and nothing came after it: the session is closed and saved. It means "I stop for now", so the next person is told where they stopped, and is asked nothing
const lastTime = t => ([...t.matchAll(/^- ([\d-]{10} [\d:]{5}) /gm)].pop() || [])[1] || getTop(t, 'Started').slice(0, 16);
const sentBy = t => { const s = sent(); return !!s && same(s.by, people(t).at(-1)) && lastTime(t) <= s.time; }; // the sender packed the project for someone after this note. That says clearly enough: go on from here
const unsigned = (who, all) => { // notes of other people that were left open. A person whose newest session is wound up has closed the older ones too: they came back after them
  const merged = broughtIn(), pool = (all ? notes() : list(SHORT)).filter(n => DATED.test(n)).sort().map(n => { const t = load(n); return { n, by: people(t), when: ([...t.matchAll(/^- ([\d-]{10} [\d:]{5}) /gm)].pop() || [])[1] || getTop(t, 'Started').slice(0, 16), done: merged.has(n) || signedOff(t) || sentBy(t) || !/^(open|ended|shown)/.test(getTop(t, 'Status')) }; });
  return pool.filter(x => !x.done && !x.by.some(p => same(p, who)) && !pool.some(y => y.done && y.when >= x.when && y.by.some(p => x.by.some(q => same(p, q))))).map(x => x.n); };
const tookIt = who => { const l = read(at(PASSED)).trim().split('\n').pop().replace(/^- /, '').split(' | '); return !!l[2] && same(l[2], who); }; // this person already has a copy of this folder
const left = who => { const came = read(CAME); return tookIt(who) ? [] : unsigned(who).filter(n => !came.includes(n)); }; // new here, and not signed off by the one who wrote them
const others = who => unsigned(who, true); // also the ones that came with this copy and are still not confirmed
const ASDONE = /^\W*close\b.{0,30}\bas\s+(done|finished|complete)\W*$/i, NOTDONE = /^\W*close\b.{0,30}\b(as\s+)?(not\s+(done|finished|complete)|unfinished|incomplete|undone)\W*$/i, LATER = /^\W*(go on|continue|carry on)\b[\s,]*(and\s+)?(ask later|without closing)\W*$/i;
const POLITE = '(ok(ay)?|yes|yep|alright|please|pls|plz|then|so|well|now|thanks|thank you|thx|for now)', plainly = said => said.replace(/\s+\([^?]*$/s, '').replace(new RegExp(`^(\\W*\\b${POLITE}\\b)+`, 'i'), '').replace(new RegExp(`(\\b${POLITE}\\b\\W*)+$`, 'i'), ''); // "ok, close as done, please", or the line pasted with its explanation in brackets
const chosen = said => { const s = plainly(said); if (/\?/.test(s) || (s.match(/\b(close|go on|continue|carry on)\b/gi) || []).length > 1) return ''; return NOTDONE.test(s) ? 'unfinished' : ASDONE.test(s) ? 'done' : LATER.test(s) ? 'later' : ''; };
const TAKE = new RegExp(HERE); // what a person's own copy does not take along
const arrived = who => { if (fs.existsSync(at('PART.md')) || read(at(PASSED))) return []; const came = read(CAME), fresh = notes().filter(n => DATED.test(n) && !came.includes(n)); return !fresh.length || (who && fresh.some(n => people(load(n)).some(p => same(p, who)))) ? [] : fresh; }; // notes that are new in this folder, and none of them by this person: someone else worked here last
const newcomer = () => { const fresh = GIT || opened() ? [] : arrived(''); return fresh.length ? `${names(fresh)} worked in this folder last. Is that you? Then agree with the same name, and you go on here. Are you someone else? Then you will work in your own copy of this folder, copy ${hands() + 1}, and this folder stays as it is.` : ''; }; // said with the terms, so that the copy is no surprise
function stopped(fresh) { // one line on where the others stopped. "wind up" means "I stop for now", and not "my part is done"
  const when = n => ([...load(n).matchAll(/^- ([\d-]{10} [\d:]{5}) /gm)].pop() || [])[1] || getTop(load(n), 'Started').slice(0, 16), by = [...fresh].sort((a, b) => when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : a < b ? -1 : 1).reverse();
  const t = load(by[0]), piece = named(getTop(t, 'Piece')), st = gather().st, next = inWords(st, 'Next step', 4, 160, piece), open = inWords(st, 'Not known', 4, 160, piece);
  return `${people(t).at(-1)} ${sentBy(t) ? `sent this project on ${sent().time}. Last note: ${when(by[0])}` : `stopped for now on ${when(by[0])}`}${piece === 'general' ? '' : `, on ${piece}`}. Next step in the notes: ${next || 'not written down'}${open ? `${/[.!?]$/.test(next) ? '' : '.'} Not known yet: ${open}` : ''}`;
}
const comeBack = (dir, who) => { let b; try { b = S().comeBack(dir, who).bring; } catch {} return !b || fs.existsSync(path.join(dir, MINE, 'owner-only')) ? '' : `\nYou kept your folder owner-only out when you sent this project, so it is not in here. Bring it along: copy it, or ask your AI to do it.\nFrom: ${b.from || 'the folder in which you packed the project. There it is my-project/owner-only'}\nTo: ${path.join(dir, MINE)}`; }; // the project came back to the one who kept something out
function settle(o, who, stop, how) { // this folder was opened from a locked zip. It is the person's own copy already, so nothing is copied again: it gets its first page and its number
  fs.rmSync(at(STATE, 'opened.json'), { force: true }); if (same(o.by, who) || fs.existsSync(at('PART.md'))) return null; // the own project on another computer, or a part
  fs.rmSync(at(PASSED), { force: true }); // it was about the sender's folder
  const c = nextCopy(o.by, who, null, TAKE, how || `${who} opened the ${o.kind} zip of ${o.by}`, stop, o);
  if (o.old && path.resolve(o.old) !== path.resolve(ROOT) && fs.existsSync(path.join(o.old, MINE))) try { passOn(path.join(o.old, PASSED), c.n, who, path.basename(ROOT)); } catch {} // the folder in which this person had packed the project: whoever opens it tomorrow hears where the work went
  return c;
}
function arrive(who, typed) { // others worked here last, and each of them wound up. Nothing is asked: the new person hears where they stopped, and works in the next copy. That is a new numbered folder, so that the folder as it came stays untouched. In a Git repository it is the same folder, because Git keeps the earlier state
  const fresh = arrived(who), o = opened(); if (o) { const s = settle(o, who, fresh.length ? `Left off: ${stopped(fresh)}` : ''); return s && { n: s.n }; } if (!fresh.length) return null; // the folder that was opened is the copy: there is no other one to go to
  const them = names(fresh), stop = stopped(fresh), { to, n } = nextCopy(who, who, null, TAKE, `${them} worked here before. ${who} went on`, `Left off: ${stop}`);
  if (GIT) return { n };
  if (typed) agree(path.join(to, STATE, 'agreed.txt'), 'yes', who);
  const own = comeBack(to, who);
  return { n, to, say: `${stop}. Someone else worked in this folder last, so you work in your own copy of it, copy ${n}, in the folder "${to}". Open that folder in your AI app and type: hello${own && ` ${own.trim()}`}`,
    text: `${stop}.\nSomeone else worked in this folder last, so you work in your own copy of it, copy ${n}: ${to}\nOpen that folder in your AI app and type:  hello\nIts first page, COPIED-FROM.md, says where to start. This folder stays as you got it, as history. The copy with the highest number is the current one.${own}${beside('copy')}` };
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
It is your choice. When you want to start, type one of these lines. ${GIT ? `With each one you go on in this same folder, which then counts as copy ${hands() + 1}. No second folder is made: Git keeps the folder as you got it.` : opened() ? 'With each one you go on in this folder. It is your own copy already.' : `Each one makes your own copy of this folder, copy ${hands() + 1}, to work in. This folder stays as you got it.`}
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
  const o = opened(), more = files && `Changed after the last note of ${them}, and no note says why: ${files}`, { to, n, sha } = o ? settle(o, who, more, why) || { to: ROOT, n: hands() } : nextCopy(who, who, null, TAKE, why, more);
  if (how !== 'later') close(who, how, all, to);
  if (GIT) return `You go on in this same folder. It counts as copy ${n} now.\nNo second folder was made, because this folder is a Git repository: Git keeps it as you got it${sha ? ` (commit ${sha})` : ''}.\nIts first page, COPIED-FROM.md, says where things stand. ${how === 'later' ? `Nothing of ${them} was changed. When you know more, type:  close as done   or:  close as not finished` : `The notes of ${them} now say that you closed them as ${how === 'done' ? 'done' : 'not finished'}, and when. They are not marked as checked by ${them}.`}`;
  if (o) return `You go on in this folder. It is your own copy${n ? `, copy ${n} of this project` : ''}.\n${n ? 'Its first page, COPIED-FROM.md, says where things stand. ' : ''}${how === 'later' ? `Nothing of ${them} was changed. When you know more, type:  close as done   or:  close as not finished` : `The notes of ${them} now say that you closed them as ${how === 'done' ? 'done' : 'not finished'}, and when.`}`;
  if (typed) agree(path.join(to, STATE, 'agreed.txt'), 'yes', who);
  return `Your own copy is ready, copy ${n}: ${to}\nOpen that folder in your AI app and type:  hello\nIts first page, COPIED-FROM.md, says where things stand. ${how === 'later' ? `Nothing of ${them} was changed. When you know more, type there:  close as done   or:  close as not finished` : `In your copy, the notes of ${them} now say that you closed them as ${how === 'done' ? 'done' : 'not finished'}.`}\nThis folder stays as you got it, as history. The copy with the highest number is the current one.${beside('copy')}`;
}
function review(who) { // the notes that this person has not checked yet, in parts
  const all = mine(who), shown = []; let text = '';
  for (const n of all) { const t = load(n); if (!says(t)) { shown.push(n); continue; } const part = `${n}\n${t.split('\n## Times')[0].split(/\nStatus: .*/)[1] || t}`; if (text && text.length + part.length > 8000) break; text += (text ? '\n\n' : '') + (part.length > 8000 ? part.slice(0, 8000) + `\n[The rest is in ${where(n)}. Read it there.]` : part); shown.push(n); }
  shown.forEach(n => write(n, setTop(load(n), 'Status', `shown to ${who} ${now()}, not checked yet`)));
  return { all, shown, text };
}

// ---------- A part that came back. It opens in a folder of its own, but the owner's project goes on in the main folder. There they type "bring in the part from NAME"
const mergedOn = (all, id, dir) => { const m = plainText((all[Object.keys(all).find(k => real(k) === id)] || {}).merged); let later = false; if (m) try { const d = path.join(dir, MINE, 'history', 'sessions'); later = fs.readdirSync(d).filter(n => n.endsWith('.md')).some(n => notesOf(read(path.join(d, n)).replace(/\r/g, '')).some(l => !l.includes('[script]') && l.slice(2, 18) > m)); } catch {} return later ? '' : m; }; // when it was brought in. A newer note in it counts as not brought in yet
function back() { // is this folder such a part? Then text is for the person, line for the AI to say, and ai for the AI to know
  const b = json('back.json'), by = plainText(b.by, 40); if (!by || !fs.existsSync(at('PART.md'))) return null;
  const main = S().mainOf(ROOT) || (typeof b.main === 'string' && fs.existsSync(path.join(b.main, MINE)) ? b.main : ''), name = main ? `your main folder "${path.basename(main)}"` : 'your main project folder, the one that this part was made from,'; let all = {}; try { all = JSON.parse(read(stateOf(main, 'parts.json'))) || {}; } catch {}
  const merged = mergedOn(all, real(ROOT), ROOT), go = `Next: open ${name} in your AI app and type there: ${merged ? 'hello' : `bring in the part from ${by}`}${main ? `\nIt is here: ${main}` : ''}`;
  return { by, main, go, line: `This folder is only the part that ${by} sent back${merged ? `, and it is in the main project since ${merged}` : ''}. The project goes on in ${name.replace(/^your/, 'the')}. What to type there is shown above.`,
    text: `This folder is only the part that ${by} sent back.${merged ? ` It was brought into your project on ${merged}, so you do not need this folder any more.` : ' You can look at it here, but your project goes on in your main folder.'}\n${go}\nYou want to change something in this part, and send it to ${by} once more? Then tell your AI app so, here.`,
    ai: `This folder is not the person's project. It is a part that ${by} sent back, and it is here only to look at. The project is ${main ? `in the folder "${main}"` : 'in the main folder, which the script did not find'}. Does the person want something for their project, like a price in the budget? Do not do it from here, and change nothing there: the reason would then stand in this folder's notes, and the project would not know it. Say instead, in their language: Open ${name} in your AI app and type there: ${merged ? 'hello' : `bring in the part from ${by}`}. A question about what ${by} did? Answer it here. Write a Project notes block only when the person changes this part itself, to send it to ${by} once more.\n` };
}
function returned(who) { // in the main project: its parts that came back, the newest last. They lie next to this folder, or where the opener put them
  if (isTemplate() || fs.existsSync(at('PART.md'))) return []; const all = json('parts.json'), start = `${path.basename(ROOT).replace(SUFFIX, '')}-part-`, dirs = new Map([...Object.keys(all), ...besides().filter(n => n.startsWith(start)).map(n => next2(n))].map(d => [real(d), d]));
  return [...dirs].filter(([, d]) => fs.existsSync(path.join(d, 'PART.md')) && fs.existsSync(path.join(d, MINE))).map(([id, dir]) => { let s = {}; try { s = JSON.parse(read(stateOf(dir, 'sent.json'))) || {}; } catch {}
    return { dir, by: plainText(s.by, 40), time: plainText(s.time, 20), merged: mergedOn(all, id, dir) }; }).filter(p => p.by && !(who && same(p.by, who))).sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0);
}
const returnedBy = (name, who) => returned(who).filter(p => same(p.by, name));
const waitingParts = who => { const all = returned(who).filter(p => !p.merged && Date.now() - Date.parse(p.time.replace(' ', 'T')) < 14 * 864e5), by = [...new Set(all.map(p => p.by))]; return by.length ? `${by.length > 1 ? `Parts from ${by.join(' and ')}` : `A part from ${by[0]}`} came back and ${by.length > 1 ? 'are' : 'is'} not in this project yet. To bring ${by.length > 1 ? 'one' : 'it'} in, type: bring in the part from ${by[0]}` : ''; };
const A_NAME = "\\p{L}[\\p{L}\\p{M}'\u2019. -]{0,38}?", BRING = [`(?:bring|take|get|put)\\s+(?:back\\s+)?in|merge(?:\\s+in)?`, `bring|take|get|put|merge`].map((verb, i) => new RegExp(`^\\W*(?:(?:please|ok(?:ay)?|now|yes|hello|hi|then)\\W+)*(?:${verb})\\s+(?:(?:the|that|my|this)\\s+)?(?:returned\\s+)?(?:(${A_NAME})['\u2019]?s\\s+)?part\\b(?:\\s+(?:from|of|by)\\s+(${A_NAME}))?${i ? '\\s+(?:back\\s+)?in' : ''}(?:\\s*(?:in)?to\\s+(?:my|the|this)\\s+(?:main\\s+)?(?:project|folder))?(?:\\W+(?:please|now|thanks))*\\W*$`, 'iu'));
function bringIn(said, who) { // what the AI does when the person types it. The line is the person's yes to the merge
  const m = BRING.map(re => said.match(re)).find(Boolean); if (!m) return ''; const name = (m[1] || m[2] || '').trim(), all = returned(who), of = name ? all.filter(p => same(p.by, name)) : all, wait = of.filter(p => !p.merged), use = wait.length ? wait : of, by = [...new Set(use.map(p => p.by))], p = use.at(-1);
  if (!p) return `The person wants a part that came back in this project. The script finds no ${name ? `part from ${name}` : 'returned part'} next to this folder.${all.length ? ` It finds parts from: ${[...new Set(all.map(x => x.by))].join(', ')}.` : ''} Say so. Is it still a zip? Then the person unpacks it, opens the unpacked folder in the app, as a folder of its own, and types: Read AGENTS.md and open this project. After that they come back here and type the same line again. Is it a folder in another place? Ask where, and run: node .agents/helper.cjs merge "PLACE"\n`;
  if (by.length > 1) return `Parts from ${by.join(' and ')} came back. Ask the person which one to bring in first. They type: bring in the part from NAME\n`; const sent1 = p.dir.replace(/-back(-\d+)?$/, '');
  return `The person wants the part from ${p.by} in this project now. It is in the folder "${p.dir}"${p.merged ? `. It was brought in already, on ${p.merged}: say so, and look only for what is still missing here` : ''}. Do it in this chat:
1. Run: node .agents/helper.cjs merge "${p.dir}"
2. Go on with step 2 of "Merge a part back" in .agents/OWNER.md.${sent1 !== p.dir && fs.existsSync(path.join(sent1, 'PART.md')) ? ` The copy that was sent is in "${sent1}".` : ''} The person's line is their yes to everything that ${p.by} did in the pieces that PART.md allows. Ask only about a file that both sides changed, or that PART.md does not allow.
3. Say in at most five short lines what is in the project now, with the numbers that changed, and what is still open. Nothing open? Say that all of it is in the project, and that the folder "${path.basename(p.dir)}" is not needed any more.
Your Project notes block says what came in, and from whom.
`; }

// ---------- The catch-up. In a long chat the early points can get lost. So every 15 minutes the AI goes back over the chat, and writes down what the notes do not have yet
// No app can wake this script at a set time. So the script looks at the clock whenever the app runs it anyway: with each message, and in a long reply each time the AI changes something
const EVERY = 15 * 6e4, LOOKS = 'They are saved in this folder after each reply, and about every 15 minutes the AI looks back over the chat for anything that is missing.';
const tagOf = n => n.slice(-9, -3), slip = n => `${STATE}/catch-up-${tagOf(n)}.md`; // the file in which the AI hands over notes in the middle of a long reply
const due = n => { const o = json('catch-up.json')[tagOf(n)]; return o && typeof o === 'object' ? o : {}; }; // last: the last look back. asked: it is asked for in this reply. short: the app has shortened the chat since then. middle: asked for in the middle of a reply
const setDue = (n, v) => put(at(STATE, 'catch-up.json'), JSON.stringify(Object.fromEntries([...Object.entries(json('catch-up.json')).filter(([k]) => k !== tagOf(n)).slice(-20), [tagOf(n), v]])) + '\n');
const timeOf = x => new Date(x.replace(' ', 'T')).getTime() || 0, stamp = ms => { clock = ms; try { return now(); } finally { clock = 0; } };
const lookedAt = (n, t) => due(n).last || timeOf(getTop(t, 'Started').slice(0, 16)); // the clock starts with the first message in the project folder
const talked = t => { const x = t.split('\n## Times')[1] || ''; return /^- [\d-]{10} [\d:]{5} reply\./m.test(x.slice(x.lastIndexOf('Catch-up: ') + 1)); }; // was anything said since the last look back?
const asking = id => { const q = json('question.json'); return !!q.t && !q.wound && q.id === id && Date.now() - q.at < 36e5; }; // a question about a zip waits for its answer. The talk is about the zip then
const paused = t => { const l = notesOf(t).map(x => x.match(/^- ([\d-]{10} [\d:]{5}) \[script\] Notes were turned (off|on)/)).filter(Boolean), out = []; l.forEach((m, i) => { if (m[2] === 'off') out.push(`${m[1]} to ${l[i + 1] ? l[i + 1][1] : 'now'}`); }); return out.length ? ` The person had paused the notes from ${out.join(', and from ')}: write nothing about what was said then.` : ''; };
function recap(t, most, from = 0) { // the notes of this chat, for the AI to compare with. Too many? Then what was decided or dropped comes first, and the newest of the rest
  const all = notesOf(t).filter(l => timeOf(l.slice(2, 18)) >= from && (!l.includes('[script]') || /\[script\] (Piece|Next step|Not known): /.test(l))), rank = l => / (Decided by the person|Tried and dropped): /.test(l) ? 0 : 1; let size = 0;
  const in1 = new Set([...all.keys()].sort((a, b) => rank(all[a]) - rank(all[b]) || b - a).filter(i => (size += all[i].length + 1) <= most)), l = all.filter((_, i) => in1.has(i));
  return `${l.join('\n') || '(none)'}${l.length < all.length ? `\n(${all.length - l.length} more lines are not shown here)` : ''}`;
}
const LOOK = 'the person\'s messages and your own replies. What was decided and why, what was made, dropped or learned, and what is open: is all of it in the notes?';
function lookBack(n, t, stopped) { // what the AI is asked for with a message. stopped: it has replied already, and the notes were missing
  const o = due(n), since = stamp(lookedAt(n, t));
  return `Catch-up: ${o.short ? `the app has shortened this chat. Go over the summary that you have of it, and over all that you still see since ${since}` : `the last look back was at ${since}. Go back over this chat since then`}, ${LOOK} Put each point that is missing into the Project notes block ${stopped ? 'now' : 'at the end of this reply, together with what is new now'}. Do not write a point again that is in the notes.${paused(t)}${stopped ? '' : ` Nothing is missing, and nothing is new? Then end with "Project notes" and under it "Nothing to keep". Say nothing to the person about this. In the notes since then:\n${recap(t, 2500, lookedAt(n, t))}\n`}`; // after the reply the app shows these words to the person too, so they stay short
}
function takeSlip(n) { // the notes that the AI wrote in the middle of a long reply go into the record, and its file goes away
  const f = at(slip(n)), x = read(f).slice(0, 20000); if (!x.trim()) return; const t = load(n);
  if (!/^off/.test(getTop(t, 'Automatic notes'))) { const r = takeNotes(t, /^\W*project notes\b/im.test(x) ? x : `Project notes\n${x}`, null, true); write(n, addTo(r.saved ? setTop(r.t, 'Status', 'open') : r.t, 'Notes', script(`Catch-up: in the middle of a long reply, ${r.saved ? 'notes were added' : 'nothing was missing'}`))); for (const l of [...r.told, ...r.aloud]) put(at(STATE, 'unsaid.txt'), `${n}\t${l.replace(/\n/g, ' ')}\n`, true); setDue(n, { last: Date.now() }); }
  fs.rmSync(f, { force: true });
}
function inLongReply(d) { // the AI has worked for more than 15 minutes without a message of the person: it is asked to save its notes now, because the app may shorten the chat before the reply ends
  const a = agreement(), n = a && a.choice === 'yes' && !d.agent_id && !back() && recordOf(d.session_id); if (!n) return ''; takeSlip(n); // a helper of the AI does not know the chat
  const t = load(n), m = body(t).match(/- ([\d-]{10} [\d:]{5}) message \d+$/), o = due(n); if (!m || /^off/.test(getTop(t, 'Automatic notes')) || asking(d.session_id) || Date.now() - Math.max(lookedAt(n, t), timeOf(m[1]), o.middle || 0) < EVERY) return '';
  setDue(n, { ...o, last: lookedAt(n, t), middle: Date.now() });
  return `[project notes] ${now()}. This reply has been going on since ${m[1]}. Save the notes so far, and then go on with your work: the app may shorten this chat before you are done. Write this one file with your file tool: ${at(slip(n))}\nIts first line: Project notes. Under it, with the labels of .agents/HOW-TO.md, one line for each thing that was decided and why, made, dropped or learned since ${stamp(lookedAt(n, t))}, and for what is open, if it is not in the notes yet. The script takes the file into the notes and removes it, so do not write these points again at the end of your reply. Nothing to save? Then write no file. Say nothing to the person about this.${paused(t)}`;
}

// ---------- What happens at each moment of a session
// Who shows the person the script's own words? In a terminal, Claude Code, Codex and Gemini do it. The Claude app and editors fold such a line up or leave it out, and OpenCode and Copilot can't show it. There the AI starts its reply with it.
// A message is never held back: the Claude app shows that as "A hook blocked your prompt" in red, and a beginner takes it for an error
const APP = process.argv[3] || 'Claude Code', SHOWS = /^(Codex|Gemini)$/.test(APP) || APP === 'Claude Code' && /^(cli)?$/.test(process.env.CLAUDE_CODE_ENTRYPOINT || ''), LONG = at(STATE, 'to-show.txt');
const KEEP_WORDS = 'The person writes in another language? Then give it in their language, but keep names, paths and the words to type as they are.';
function aloud(text, first = 'start your reply with') { // Claude Code takes 10,000 characters at a time, so a long text goes through a file
  if (text.length > 7000 && !isTemplate()) { put(LONG, text + '\n'); return `The person has not seen the script's text: the app can't show it, only you can. It is long, so it is in the file .project-state/to-show.txt. Read that file to its end, and ${first} all of it, word for word. Leave nothing out. ${KEEP_WORDS}\n`; }
  return `The person has not seen this text: the app can't show it, only you can. So ${first} it, complete and word for word, as normal text. ${KEEP_WORDS}\n---\n${text}\n---\n`;
}
const context = (d, text) => ({ hookSpecificOutput: { hookEventName: d.hook_event_name, additionalContext: text } });
// A yes that the person typed in a blank project of a Git repository, held back until the AI has looked on the other branches. It counts only in the session that wrote it, and for an hour. The two small files say to Git that they are not part of the project, so no one is asked to commit them
const PEND = at(STATE, 'pending.txt'), NOGIT = at(STATE, '.gitignore'), hold = line => { put(PEND, line); put(NOGIT, 'pending.txt\n.gitignore\n'); }, unhold = () => { fs.rmSync(PEND, { force: true }); if (read(NOGIT) === 'pending.txt\n.gitignore\n') fs.rmSync(NOGIT, { force: true }); }, heldYes = () => { const [name, when, where] = read(PEND).trim().split('\t'); return name && where === computer && Date.now() - Number(when) < 36e5 ? name : ''; };
const elsewhere = (name, again) => { const b = branches(); return `${again ? `The script still holds this person's yes and has started nothing: the project in this folder is still blank. Their message was not blocked. It is their answer to your question about the other branches, or something else they want. You have asked already, and they say which one they want? Do what fits under 4 now, and nothing else. You found no started project? Do 3. You have not looked yet? Start at 1. They ask or want something else? Answer in a line or two, start no work, and ask again: go on with the project you found, or start a new, empty one here? Change no file, and write no notes block.` : `The person has typed their yes. The script holds it and has started nothing yet: the project in this folder is still blank, and this folder is a Git repository, so the project may already have been started on another branch${b.length ? ` (this computer knows these: ${some(b, 8)})` : ''}. A new session often starts from the main branch, where that work is not yet. Do this now, before anything else. Change no file, and write no notes block.`}
1. Run: git ls-remote --heads origin   (no remote? Use the branches that "git branch -a" lists.)
2. For each branch other than this one (more than ten? Only the ten that were changed last): git fetch -q origin BRANCH, then git show origin/BRANCH:my-project/PROJECT.md. A started project has no double curly brackets left in that file.
3. No branch holds a started project, or git does not answer? That is the usual case. Say nothing about it. Run: node .agents/helper.cjs here   and do what it prints.
4. A branch holds a started project? Do not run that command. Several hold it? Take the one that was changed last (git log -1 --format=%cd origin/BRANCH), and say in one line that there are older ones. Tell the person in plain words: the project's name, who works on it (git show origin/BRANCH:.project-state/agreed.txt names them), when it was last changed, and that it is on another branch than the one this session started from. Ask: go on with that project, or start a new, empty one here?
   - Go on: run git merge origin/BRANCH. Nothing was changed here, so it fits. Then ask the person to type once more:  I agree. Name: ${name}
   - Start new: run: node .agents/helper.cjs here   and do what it prints.`; };
const late = () => { const m = read(at(MINE, 'SUMMARY.md')).match(/Out of date after:\s*(\d{4}-\d\d-\d\d)/i); return m && m[1] < now().slice(0, 10) ? m[1] : ''; };
const tooLong = () => { const l = long(); return l.length ? `Longer than an AI app reads well: ${l.map(([f, n, m]) => `${f} (${n} characters, the limit is ${m})`).join(', ')}. Tell the person in one line, and offer to shorten it now: keep on the page what is true today, and move the older part, unchanged, to a page with "-earlier" at the end of its name. For a page in ${WORK}/, put that page next to it. For the others, put it in ${MINE}/history/. ` : ''; };
const overdue = () => (waitingParts((agreement() || {}).name) ? `Tell the person this in one line, with the words to type as they are: ${waitingParts((agreement() || {}).name)}. ` : '') + (late() ? `${MINE}/SUMMARY.md is out of date since ${late()}. Tell the person. ` : '') + tooLong() + (passed() ? `Tell the person this too: ${passed()} ` : ''); // said once, at the start of a session
const ahead = (lo, hello) => `The work of others in this folder is not signed off. Until the person has typed one of the three lines at the end, change no file and write no Project notes block. You may answer questions about the folder. ${hello ? `Start your reply with "${hello}" Then say` : 'Say'} this, in the person's language, and keep the three lines to type as they are. Have you already said it in this chat? Then do not repeat it: answer the question, and end with the three lines.\n${lo}`;
const KEYS_AT = '.ai-native-project-folder', OPENER = /^\s*node(\.exe)?\s+("[^"`;|&<>()]*[\\/]\.ai-native-project-folder[\\/]open\.cjs"|'[^']*[\\/]\.ai-native-project-folder[\\/]open\.cjs'|[^\s"'`;|&<>()]*[\\/]\.ai-native-project-folder[\\/]open\.cjs)\s+open(\s+("[^"`$]*"|'[^']*'|[^\s"'`;|&<>$()]+))*\s*$/i; // the folder with the private key, and the one command that may use it
const LATE = app => /^(Codex|OpenCode|GitHub Copilot)$/.test(app); // these apps have no moment to show something before the first message
const deny = (app, why) => app === 'Gemini' ? { decision: 'deny', reason: why } : { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: why } };
const firstTime = () => { if (!seen() && !notes().length) remember(snapshot()); }; // a part that was made on this computer has the owner's yes already, so the list of files starts with the first message
// The person has not said yes yet, and has written something else than hello. The AI may answer a question about the folder, and starts with nothing else
const beforeYes = said => /^\W*(hello|hi|hey|hallo|hola|bonjour|start)\W*$/i.test(said) ? '' : /\bterms\b/i.test(said) && said.length < 80 ? 'The person wants to read all the terms: read .agents/TERMS.md and show it to them complete, and end with how to accept, as in the text below. That is your whole reply then. ' : 'The person has not accepted the terms yet. Is their message a question about this folder or its terms? Then answer it first, in a few plain lines, from .agents/TERMS.md. Is it a task or anything else? Then do nothing of it yet, and say in one line that you go on with it right after their yes. Did you show the text below in this chat already? Then show only its last lines again, from "To accept" on. ';
// A new project, and the person has said yes already, in the blank template or in an earlier chat: nothing is asked twice
const newHere = who => { const t = read(at(MINE, 'PROJECT.md')); return !t.includes('{{') || fs.existsSync(at('PART.md')) || !fs.existsSync(at(TPL, 'setup')) ? '' : `This project is new. The person has accepted the terms already and has given their name, ${who}${t.includes('{{PROJECT_NAME}}') ? '' : `, and the project's name, ${(t.match(/^#\s*(.+?)\s*$/m) || [])[1] || path.basename(ROOT)}`}. So show no terms, and ask for none of that again. Read .agents/setup/questionnaire.md and ask its three questions now. Is this message a task already, and not only a greeting? Then say in one line that you have understood it, ask only what it leaves open, and do the task right after the answers. `; };
const NOT_YET = 'The person has not accepted the terms of this folder yet, so nothing may be changed or run here. Show them the text of the script, and wait for their answer.';
const on = {
  start(d, app) {
    const a = agreement(), bk = back(); if (d.source === 'compact' && !a) return {};
    if (d.source === 'compact' && !bk && a.choice === 'yes') { const n = recordOf(d.session_id), t = n ? load(n) : ''; if (n && !/^off/.test(getTop(t, 'Automatic notes'))) { // the app has made the chat shorter. The AI gets its notes of this chat back
      takeSlip(n); const x = load(n), top = ['Piece', 'Goal', 'Next step', 'Not known'].map(k => getTop(x, k) && `${k}: ${getTop(x, k)}`).filter(Boolean).join('\n'); setDue(n, { ...due(n), last: lookedAt(n, x), short: true });
      return context(d, `[project notes] ${now()}. The app has just shortened this chat, so earlier details may be gone from what you see now. The project has the notes of this whole chat, in ${where(n)}. Go by them, and not by memory, where they say more than your summary. Is something in your summary that these notes do not have, like a decision, a result or an open point? Put it into the Project notes block at the end of your next reply.${paused(x)} Say nothing to the person about this.\n${clip(top, 1500)}\n${recap(x, 5500)}`); } }
    if (bk && !a) return LATE(app) ? {} : { systemMessage: bk.text }; if (bk && a.choice === 'yes') return { systemMessage: bk.text, ...context(d, bk.ai) };
    if (isTemplate() || !a) return LATE(app) || !SHOWS ? {} : { systemMessage: 'To start, type:  hello' }; // the terms come with the first message
    if (a.choice !== 'yes') return context(d, 'Automatic notes are off: the person said no thanks. Follow "No" in AGENTS.md, and save nothing by yourself.');
    const cur = recordOf(d.session_id), lo = cur ? '' : leftNote(a.name); if (lo) return context(d, ahead(lo));
    const tidied = tidy(cur, true), open = list(SHORT).filter(n => /^open/.test(getTop(load(n), 'Status')) && n !== cur && says(load(n)) && people(load(n)).some(p => same(p, a.name)));
    const waits = waitingParts(a.name); return { systemMessage: [d.source === 'resume' && !SHOWS ? '' : `Automatic notes are on. ${LOOKS} Type "notes off" to pause, "review notes" to read them. Before you close this chat, type: Done. Wrap it up!`, waits, tidied].filter(Boolean).join('\n'), ...context(d, `Automatic notes are on. ${open.length ? 'Notes of this person that are still open: ' + some(open, 10) + '. They are saved, and "Done. Wrap it up!" in this chat ends them too. So the person has nothing to do about them: mention them only when they ask. ' : ''}${overdue()}`) };
  },
  prompt(d, app) {
    const said = (d.prompt || '').trim(), a = agreement(), bk = back(); fs.rmSync(LONG, { force: true });
    const stop = (text, more = '') => context(d, `[project notes] The script answers this message itself. So skip what AGENTS.md says about the terms and about a new chat, use no tool that changes something or runs a command, and write no notes block. ${more}${aloud(text, more ? 'after that, show' : undefined)}Add no line of your own after it, also not "To accept".`);
    const stuck = r => `It is not ready for these reasons: ${clip(r.why, 1500)}\nSay them in plain words, in the person's language, and offer to solve them now, one by one. Change nothing before the person has answered.`; // without this the AI cannot see why, and the person is stuck
    const done = (line, shown) => ({ ...(shown && SHOWS ? { systemMessage: shown } : {}), ...context(d, `${shown && !SHOWS ? '[project notes] ' : ''}The script has already done what the person asked${shown && !SHOWS ? ', so do not do it again' : ''}. Write no notes block. ${shown && !SHOWS ? `${aloud(shown)}After it, in the same reply, say` : 'Say'} only this, in the person's language, but keep the words to type as they are: ${line}`) });
    const push = r => HOSTED && r.changed ? ' After that, commit .project-state/ and push it, because the list of people changed.' : '';
    // The starter for OpenCode knows the words "has already done what this message asked": then it stops every tool of the AI. Is there something left for the AI to read or do? Then other words
    const shown = r => SHOWS ? { systemMessage: r.text, ...context(d, `${helper} Write no notes block.\n---\n${clip(r.text, 6000)}\n---\nSay only this, in the person's language, but keep the words to type as they are: ${r.line}${r.ai ? ` ${r.ai}` : ''} Do they not read English? Then say in their language what is shown above, too.${push(r)}`) }
      : context(d, `[project notes] The script has ${r.text.length > 7000 || r.more || push(r) ? 'answered this message already' : 'already done what this message asked'}, so do not do it again, and look up no rules for it. Write no notes block. ${aloud(r.text)}That is your whole reply. The lines to type in it are for the person: never run or type one yourself.${r.ai ? ` For you, not to show: ${r.ai}` : ''}${push(r)}`);
    // Before the terms are accepted, "I agree" at the start counts, also after text that was left in the box. Later, "I agree" is ordinary talk.
    let key; try { key = keyWords(said, a && a.name || (opened() || {}).person); } catch (e) { key = { no: S().inWords(e) }; }
    if (key) return !isTemplate() && a && a.choice === 'yes' ? shown({ text: key.no || key.text, line: key.no ? 'That did not work yet. What to do is shown above.' : 'Done. What to do next is shown above.' }) : stop((key.no || key.text) + (a ? '' : NO_TERMS));
    const yes = said.match(/^\W*(?:yes\W+)?(?:i\s+)?(?:agree|accept)\b(.*)$/is) || said.match(/\bi agree[\s.,:]+((?:project|name)\s*:.*)$/is);
    if (isTemplate()) {
      const old = said.match(/^\W*(?:please\s+)?upgrade\s*:?\s+(.+?)\s*$/is); if (old) { const r = upgrade(old[1]); return stop(r.no || r.text); }
      if (!yes) return /no thanks\W*$/i.test(said) ? stop('Nothing was saved. To work without the script, copy this folder by hand and rename the copy.') : stop(ask(), beforeYes(said));
      const [who, rest] = field(yes[1], 'name'), { to, no } = project(field(yes[1], 'project')[0], who); if (no) return stop(no);
      agree(path.join(to, STATE, 'agreed.txt'), 'yes', who); remember(snapshot(null, to), path.join(to, STATE, 'seen.txt'));
      return stop(`Thank you, ${who}. Your project folder is ready: ${to}${beside('new folder')}\nThe template was not changed. Now open that folder in your AI app and type:  hello\nNothing is asked twice there. Three short questions about your project come next. The notes start there, with your first message, and so do the 15 minutes until the first look back.${rest ? '\nThe rest of your message was not kept. Type it there.' : ''}`);
    }
    if (a && a.choice === 'yes') firstTime(); let hello = '', who = a && a.name;
    if (!a || a.choice !== 'yes') {
      if (!a && /(^|\W)no thanks\W*$/i.test(said)) { unhold(); agree(AGREED, 'no', '-'); if (!seen()) remember(snapshot()); return done('Automatic notes are off, and nothing you say is recorded. The check before a handoff still names files that changed without a note. What do you want to work on? Changed your mind? Type: I agree. Name: YOUR NAME'); }
      if (!a && !yes && heldYes()) return context(d, elsewhere(heldYes(), true)); // the answer to "go on with that project, or start a new one?" must reach the AI
      if (!yes || (a && !/^\W*i agree\W+(my )?name\s*(:|is\b)/i.test(said))) return a ? {} : bk ? stop(`${bk.text}\nThen this folder first needs your yes to its terms (.agents/TERMS.md). Type: I agree`) : stop(ask(), beforeYes(said));
      const o = opened(), [name, rest] = o && !/[\p{L}\d]/u.test(yes[1]) ? [o.person, ''] : field(yes[1], 'name'), guess = yes[1].replace(/^[\s.,:;!-]+|[\s.,!]+$/g, '');
      if (!name) return stop(`One thing is missing: your name, after the word "Name:". Type:  I agree. Name: ${/^\p{L}[\p{L}'-]*( \p{Lu}[\p{L}'-]*)?$/u.test(guess) ? guess : 'Tom'}`);
      const blank = GIT && !a && !notes().length && !fs.existsSync(at('PART.md')) && read(at(MINE, 'PROJECT.md')).includes('{{'), held = heldYes(); // a second yes in the same session always counts
      if (blank && !held && (HOSTED || branches().length)) { hold(`${name}\t${Date.now()}\t${computer}\n`); return context(d, elsewhere(name)); }
      unhold();
      agree(AGREED, 'yes', who = name); putLicences(); fill(who); if (!seen()) remember(snapshot());
      const before = said.slice(0, yes.index).trim(); hello = `Thank you, ${who}. Automatic notes are on. ${LOOKS}`;
      const fresh = !fs.existsSync(at('PART.md')) && read(at(MINE, 'PROJECT.md')).includes('{{'), lo = leftNote(who); if (lo) return context(d, ahead(lo, hello)); const ar = arrive(who, true); if (ar && ar.to) return done(`${hello} ${ar.say}${rest || before ? ' The rest of your message was not kept. Type it there.' : ''}`, ar.text);
      const own = comeBack(ROOT, who); if (own) hello += ` ${own.trim()}`;
      if (!rest && !before && bk) return done(`${hello} ${bk.line}`, bk.text);
      if (!rest && !before) return copied() ? context(d, `The script has already saved the person's yes. Write no notes block. Say in the person's language: ${hello} ${copied()} Then read ${FROM}, ${MINE}/PROJECT.md and ${MINE}/SUMMARY.md, and say in at most six lines what this project is, where it stands and what the next step is. Does ${FROM} have a part that starts with "Since"? Then this person worked here before: say first what others did since, and then where the person had stopped. Ask what the person wants to start with.`)
        : fresh ? context(d, `The script has already saved the person's yes. Write no notes block. Say in the person's language: ${hello} Then read .agents/setup/questionnaire.md and ask its three questions now, in the same message. Did the person ask for something in this chat before the yes? Then say that you start with it right after the three answers.`) : done(`${hello} What do you want to work on? To see where things stand, type: ready. Before you close this chat, type: Done. Wrap it up! (Did the person ask for something in this chat before the yes? Then do not ask what they want: go on with that now.)`);
    } else if (/^\W*i agree\W+(my\s+)?name\s*:/i.test(said)) { // another person on this computer, or a corrected name
      const [name, rest] = field(said, 'name');
      if (name && name !== who) {
        const n = recordOf(d.session_id); agree(AGREED, 'yes', name); hello = `Thank you, ${name}. Notes are saved under this name from now on.`;
        if (n) write(n, addTo(setTop(load(n), 'Person', !own(load(n)) ? name : people(load(n)).includes(name) ? getTop(load(n), 'Person') : [...people(load(n)), name].join(', then ')), 'Notes', script(`The name was changed from ${who} to ${name}`)));
        who = name; if (!rest) return done(hello);
      }
    }
    const cur = recordOf(d.session_id); if (bk && (!cur && /^\W*(hello|hi|hey|hallo|hola|bonjour|start|ready)\W*$/i.test(said) || BRING.some(re => re.test(said)))) { if (!cur) arrive(who, true); return done(bk.line, bk.text); }
    const lo = cur ? '' : leftNote(who), how = chosen(said);
    const stays = GIT || opened(); if (lo) return how ? done(stays ? `You go on in this same folder, and what that means is shown above. Read ${FROM} now, and say in at most six lines where the project stands and what the next step is. Then ask what the person wants to start with.` : 'Your own copy of this folder is ready. Open it in your AI app and type: hello', takeOver(who, how, true)) : context(d, ahead(lo, hello));
    if (how && tookIt(who)) return done(passed());
    if (!cur) { const ar = arrive(who, true); if (ar && ar.to) return done(`${hello ? hello + ' ' : ''}${ar.say} Your message was not kept. Type it there.`, ar.text); }
    if (how && how !== 'later' && others(who).length) { const open = others(who), them = names(open); close(who, how, open); build(); return done(`The notes of ${them} now say that you closed them as ${how === 'done' ? 'done' : 'not finished'}, and when. They are not marked as checked by ${them}.`); }
    const sh = share(said, who, d.session_id, cur); if (sh && sh.text) return shown(sh);
    if (TIDY.test(said)) return done(tidy(cur, false, true) || 'Everything is in its place already. Nothing was moved.');
    if (/^review notes\W*$/i.test(said)) {
      if (!mine(who).some(n => says(load(n)))) { const t = nothingToCheck(); return done(t.split('. ')[0].replace(/\.$/, '') + (/\n- /.test(t) ? '. All notes are shown above.' : '.'), t); } const { all, shown, text } = review(who), rest = all.length === shown.length ? everyNote(all, 9500 - text.length) : '';
      return done(all.length ? `Your notes are shown above: ${shown.length} of ${all.length} records. Take out anything private in ${SHORT}/, then type: notes checked${all.length > shown.length ? '. After that, type "review notes" again for the next ones' : ''}${rest ? '. Below them are the other notes in this folder, to read' : ''}` : nothingToCheck(), (text || nothingToCheck()) + (rest ? `\n\n${rest}` : ''));
    }
    if (/^notes checked\W*$/i.test(said)) {
      const all = mine(who), shown = all.filter(n => /^shown/.test(getTop(load(n), 'Status'))), pick = shown.length ? shown : all.filter(n => [computer, ''].includes(getTop(load(n), 'Computer'))); // notes from another computer are marked only after they were shown here
      pick.forEach(n => { const t = load(n); write(n, setTop(t, 'Status', `checked by ${who}, ${now()}${intact(t) ? '' : ', after changes made by hand'}`)); if (n === cur) setDue(n, { last: Date.now() }); });
      const r = ready(), left = all.length - pick.length, own = recordOf(d.session_id), next = own && pending(load(own));
      if (next && r.ok) { const made = handOver(next, own); return done(GIT ? `Your notes are checked, and the folder is ready for ${next}. What to do now is shown above.` : `Your notes are checked, and the copy for ${next} is ready. This folder was not changed.`, made); }
      return done(`Marked as checked: ${pick.length} ${pick.length === 1 ? 'record' : 'records'}${pick.length && !shown.length ? ', without showing them here' : ''}.${left ? ` ${left} more not shown yet: type "review notes".` : ''} ${r.ok ? 'The folder is ready to hand over.' : 'The folder is not ready to hand over yet.'}${next ? ` The ${GIT ? 'folder' : 'copy'} for ${next} is not ${GIT ? 'ready' : 'made'} yet. When this is solved, type "notes checked" again.` : ''}${r.ok ? '' : '\n' + stuck(r)}`, r.text);
    }
    const first = !cur && copied() && !notes().some(n => !read(CAME).includes(n)) ? `This is the first chat in this copy. ${copied()} Read ${FROM} now, and start your reply with what it says under "Where to start", in at most six lines. Does it have a part that starts with "Since"? Then say first what others did since, and then where the person had stopped.\n` : '', gone = !cur && tookIt(who) ? `This person has a newer copy of this folder. Say this first, in one line, and go on here only if the person wants that: ${passed()}\n` : '';
    const name = cur || begin(d.session_id, who, app, a && a.how === BY_AI && !yes ? `accepted in an earlier chat, as ${BY_AI} (terms ${terms()})` : 'accepted by the person'), pause = /^notes (off|on)( for good)?\W*$/i.exec(said), tidied = tidy(name, true); takeSlip(name);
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
    if (c.first) t = addTo(t, 'Notes', script('The list of files (.project-state/seen.txt) was missing and was made again. Changes before this moment cannot be found'));
    if (found || c.first) remember(c.map);
    if (found || off || c.first || /^ended/.test(getTop(t, 'Status'))) t = setTop(t, 'Status', 'open');
    const wind = winds(said), o1 = due(name), look = !pause && (wind ? talked(t) : !asking(d.session_id) && (o1.short || talked(t) && Date.now() - lookedAt(name, t) >= EVERY)); if (wind) t = addTo(t, 'Times', `${now()} winding up`);
    if (look || o1.asked) setDue(name, { ...o1, last: lookedAt(name, t), asked: look });
    if (!pause) t = addTo(t, 'Times', `${now()} message ${(t.match(/ message \d+$/gm) || []).length + 1}`);
    write(name, t); listed(name); if (!wind && ASKS.test(said.trim())) put(ASKED, JSON.stringify({ id: d.session_id }) + '\n'); else fs.rmSync(ASKED, { force: true });
    if (pause) { setDue(name, { last: Date.now() }); return done('Notes are on again.'); }
    if (wind) return context(d, `[project notes] ${now()}. Record: ${name}. The person is winding up this session. If the message asks for something else too, do that first. Do "Wrap up" in .agents/HOW-TO.md now, and end with a Project notes block that has Next in it. This is the last look back: go over this whole chat once more, from its first message on, and put what is missing in the notes into that block. The script shows the closing lines after your reply, so do not write them yourself.${HOSTED ? ' In this cloud session the script then asks you to commit and push, and gives you the closing lines to show. Until then, do not say that everything is saved or pushed.' : ''}${paused(t)}\nThe notes of this chat so far:\n${recap(t, 5000)}`);
    const checked = CHECKED.test(getTop(t, 'Status')), reopened = !checked && CHECKED.test(getTop(load0, 'Status'));
    return context(d, `${hello ? `The person has just accepted the terms or changed the name in this message. Start your reply with "${hello}" and then do the rest of the message. ${overdue()}\n` : ''}${bk ? bk.ai : ''}${first}${gone}${!cur && !bk && !first ? newHere(who) : ''}[project notes] ${now()}. Record: ${name}.${tidied ? ` The script tidied the folder. Say this to the person in one line: ${tidied}` : ''}${found && !cut ? ` Changed outside a recorded session: ${some(quiet(c.files), 8)}. If the reason matters and you cannot see it, ask the person once.` : ''}${refused ? ` From your last notes block, the script refused this: ${refused.replace(/\.$/, '')}. Correct it if you told the person something else.` : ''}${waiting().length ? ` Waiting in ${INBOX}/: ${some(waiting(), 8)}. Ask the person what they are, and file each one with a "Keep file" line.` : ''}${reopened ? ' The notes were checked, and are open again because files changed. Tell the person to type "notes checked" again before a handoff.' : ''} ${/\bhand\b.{0,20}\bover to\b/i.test(said) ? 'Does the person want to hand this project over? Do the rest first, then ask them to type "hand over to NAME" as a message of its own. ' : ''}${sh ? sh.hint : wish(said)}${bringIn(said, who)}${ONLY_DONE.test(said) ? 'The person typed only "done". Did you ask them to do something? Then it is done, so go on with that. Otherwise ask in one line: go on with something, or stop here? To stop, they type: Done. Wrap it up!\n' : ''}${/\bmake\s+(a|the)\s+part\s+for\b/i.test(said) ? 'The person wants a part of the project for someone: do "Make a part" in .agents/OWNER.md. ' : ''}${padlocks()}${checked ? 'The person has checked the notes of this session. Write a Project notes block only if this reply decides, makes or drops something new. They must then check again. Only when this message says that the person leaves or stops for now, in any words or language: end your reply with a Project notes block that holds only this line: Wrap up: yes' : 'End your reply with a Project notes block if something in it is worth keeping. A question or a task is not leaving, so do not write "Wrap up" in the block then, also when the block has Next. Only when this message says that the person leaves or stops for now, in any words or language, like "I have to catch my train": a goodbye is not enough, so end with the block, with Next and also with this line: Wrap up: yes'}${HOSTED ? ' Cloud session: the script saves your notes after your reply, and then asks you to commit and push them. So never say before that everything is saved or pushed. When you are asked to commit after a reply, do it and answer in one short line, without repeating the reply.' : ''}${look ? `\n${lookBack(name, t)}` : ''}`);
  },
  guard(d, app) { // Stops the AI from changing notes, filed originals and template files. It reads plain commands only.
    const i = d.tool_input || {}, a = agreement(), cmd = String(i.command || ''), patch = [...cmd.matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)].map(m => m[1]), cwd = d.cwd || ROOT;
    const names = [i.file_path, i.notebook_path, i.path, i.pattern, i.glob, ...patch].filter(Boolean).map(f => `${f} ${path.resolve(cwd, String(f))}`).join('\n'), touches = (cmd + names).toLowerCase().replace(/\bai-nat~\d+/g, KEYS_AT).split(KEYS_AT).length - 1; // AI-NAT~1 is the short name that Windows gives this folder
    if (touches && !(touches === 1 && !names && OPENER.test(cmd))) return deny(app, `The folder ${KEYS_AT} holds the private key of this computer. No AI app opens, copies, changes or deletes anything in it. The person can do that themselves. Only this command may use it, to open a locked zip that the person got: node "$HOME/${KEYS_AT}/open.cjs" open FOLDER`);
    if (/helper\.cjs["']?\s+(share|pack)\b|(share|open)\.cjs["']?\s+(key|number|pack|members|add|remove)\b/.test(cmd)) return deny(app, 'Only the person can do this, by typing the words in the chat. The script then does it by itself. Tell them which words to type: .agents/SHARING.md');
    let why = /helper\.cjs["']?\s+(start|prompt|guard|stop|end|save|copy)\b/.test(cmd) ? (a && a.choice === 'yes' ? 'The script already saves your notes. Put them in a Project notes block.' : 'Only the person can turn the notes on.') : '';
    if (!why && !a && !heldYes()) return deny(app, NOT_YET);
    if (!why && (!a || a.choice !== 'yes')) return {};
    const rec = recordOf(d.session_id), own1 = f => !!rec && path.relative(real(ROOT), real(f)).split(path.sep).join('/').toLowerCase() === slip(rec); // the one file in .agents/ that the AI may write: its notes in the middle of a long reply
    const touched = [...[i.file_path, i.notebook_path, ...patch].filter(Boolean).map(f => ['write', place(cwd, f)]), ...(patch.length ? [] : plain(cmd, cwd, /powershell|pwsh/i.test(d.tool_name) || process.platform === 'win32' && (app === 'GitHub Copilot' || !/bash/i.test(d.tool_name))))]; // on Windows, Codex, Gemini and Copilot run their commands in PowerShell
    for (const [how, file, to] of touched) why = why || (how === 'write' && own1(file) ? '' : refuse(how, file, to));
    const bk = back(), inMain = f => { const r = bk.main && path.relative(real(bk.main), real(f)); return !!r && !r.startsWith('..') && !path.isAbsolute(r); }; if (bk && (/helper\.cjs["']?\s+merge\b/.test(cmd) || touched.some(([, f]) => inMain(f)))) return deny(app, bk.ai.trim());
    if (!why) { let more = ''; if (app !== 'Gemini') try { more = inLongReply(d); } catch {} return more ? context(d, more) : {}; } // Gemini takes no words here, only after the step
    if (/\b(cp|copy|rsync|mv|move|robocopy|xcopy|copy-item|move-item)\b/i.test(cmd)) why += ' To bring in the notes and files of a returned part, run: node .agents/helper.cjs merge FOLDER';
    return deny(app, why);
  },
  after(d) { const more = inLongReply(d); return more ? context(d, more) : {}; }, // Gemini, after a step
  shorten(d) { // Claude Code, just before it shortens the chat: these words go along with the order to write the summary. Plain text, no JSON
    const a = agreement(), n = a && a.choice === 'yes' && !back() && recordOf(d.session_id); if (!n) return ''; takeSlip(n); const t = load(n); if (/^off/.test(getTop(t, 'Automatic notes'))) return '';
    return `Keep in the summary, each with its reason: what the person decided, what was dropped, what was made and where it is saved, what is open, and the next step. Under the heading "Not in the project notes yet", list each of these that you have not written into a Project notes block. The notes themselves are in ${where(n)}, and the script gives them back to you after this.${paused(t)}`; // the app shows this to the person, so it is short
  },
  stop(d) {
    const a = agreement(), name = recordOf(d.session_id); if (!a || a.choice !== 'yes' || !name) return {};
    if (/^off/.test(getTop(load(name), 'Automatic notes')) || !/ message \d+$/.test(body(load(name)))) return {};
    free(name); const swept = tidy(name, false); takeSlip(name); const t = load(name), o1 = due(name); // loose files go to the inbox first, so that the AI is asked about them in this same turn
    const c = changes(), others = busy(name), q = json('question.json'), open1 = q.id === d.session_id && q.t === 'yes' && Date.now() - q.at < 36e5 ? q : null, look = !!(o1.asked || o1.short) && !(open1 && !open1.late), r = open1 && !open1.late ? { t, found: true, saved: false, told: [], aloud: [] } : takeNotes(t, d.last_assistant_message ?? d.prompt_response, open1, look), inbox = waiting(), told = (t.match(/Still in the inbox: .*$/gm) || []).join(), fresh = inbox.filter(n => !told.includes(n)); // each waiting file is asked about once
    const UNSAID = at(STATE, 'unsaid.txt'), unsaid = read(UNSAID).split('\n').filter(l => l.startsWith(name + '\t')).map(l => l.slice(name.length + 1)); // a line for the person that could not be shown, because the AI was asked for its notes first
    if (!r.found && ((c.files.length && !others) || fresh.length || look) && !d.stop_hook_active) { if (swept) put(UNSAID, `${name}\t${swept}\n`, true); return { decision: 'block', reason: `${c.files.length && !others ? 'Files changed in this turn: ' + some(quiet(c.files), 8) + '. ' : ''}${fresh.length ? `Waiting in the inbox: ${some(fresh, 8)}. They are in ${INBOX}/. ` : ''}Reply with only the Project notes block described in .agents/HOW-TO.md, with its English heading and labels, or with "Project notes" and "Nothing to keep" under it.${look ? `\n${lookBack(name, t, true)}` : ''}` }; }
    if (look) setDue(name, { last: Date.now() });
    if (unsaid.length) fs.writeFileSync(UNSAID, read(UNSAID).split('\n').filter(l => l && !l.startsWith(name + '\t')).map(l => l + '\n').join(''));
    const claim = c.files.length && (r.found || !others); let n = r.t;
    if (r.saved || claim) n = setTop(n, 'Status', 'open'); // a record that was checked stays checked when nothing was added
    const reopened = CHECKED.test(getTop(t, 'Status')) && !CHECKED.test(getTop(n, 'Status')) ? ['Your notes were checked, and something new was added. Type "notes checked" again before you hand over.'] : [], tell = [...r.told.filter(x => !/^Left out of the notes: one /.test(x) && !(r.aloud.length && /because it stands in/.test(x))), ...r.aloud, ...reopened];
    write(name, addTo(n, 'Times', `${now()} reply. ${!r.found ? 'No notes' : r.saved ? `Notes saved: ${r.count}` : 'Nothing new'}.${look ? ` Catch-up: ${r.found ? 'done' : 'no answer'}.` : ''}${claim ? ` Changed${others ? ' (another session was working too)' : ''}: ${some(quiet(c.files), 40)}` : ''}${waiting().length ? ` Still in the inbox: ${some(waiting(), 40)}` : ''}${r.refused && r.refused.length ? ` Refused: ${r.refused.join('; ')}` : ''}`));
    const maybe = r.wrap && json('asks.json').id === d.session_id && !/ winding up\n- [\d: -]{16} message \d+$/.test(body(t)); if (maybe) { r.wrap = false; tell.push('Do you want to stop for now? Then type: Done. Wrap it up!'); } // the AI took a question for a goodbye, or the goodbye was a question
    const DID = /^- [\d-]{10} [\d:]{5} Done: /m, wind = / winding up\n- [\d: -]{16} message \d+$/.test(body(t)) || r.wrap; if (!wind && !maybe && !back() && !DID.test(t) && DID.test(n)) tell.push('This is in the notes now. Before you close this chat, type: Done. Wrap it up!'); // once in a chat, when the first piece of work is done
    if (wind) { if (r.wrap && !/ winding up\n- [\d: -]{16} message \d+$/.test(body(t))) write(name, addTo(load(name), 'Times', `${now()} wound up`)); const x = load(name); tell.push(wound(x, a.name, HOSTED)); askKind(d.session_id); if (/^open/.test(getTop(x, 'Status'))) write(name, setTop(x, 'Status', `ended ${now()}, not checked by the person yet`)); endOlder(name, a.name); }
    if (claim || c.first || r.told.length) remember(r.told.length ? snapshot(c.map) : c.map);
    const tidied = [...unsaid, swept, tidy(name, false, true)].filter(Boolean); if (tidied.length) tell.unshift(...tidied); // older notes and versions move after the notes are saved, and the pages are built again
    // In a cloud session only what is pushed stays, and all of this was written after the reply. So the AI is asked once to commit and push, and it passes on the lines for the person. Its short answer is no new message, so the script writes nothing after it, and the folder stays as it was pushed
    if (HOSTED && (r.saved || claim || tell.length)) return { decision: 'block', reason: `The script has just saved the notes of your reply in this folder${wind ? ', and closed the note of this session' : ''}. They are not in a commit yet, and in a cloud session only what is pushed stays. Commit them and push now. Then answer the person with one short line that says whether the notes are saved and pushed too.${tell.length ? ` Below that line, show this to the person as it is, in their language:\n${tell.join('\n')}\n` : ' '}Do not repeat your reply, and write no Project notes block.` };
    return tell.length ? { systemMessage: tell.join('\n') } : {};
  },
  end(d) { const n = recordOf(d.session_id), t = n && load(n); if (t && /^open/.test(getTop(t, 'Status'))) write(n, setTop(t, 'Status', `ended ${now()}, not checked by the person yet`)); return {}; },
};

// ---------- For the guard: which files would a plain command write, move or delete?
// One form for a place on Windows. Git Bash writes /c/Users, Cygwin /cygdrive/c/Users, and \\?\C:\Users is a long way to write C:\Users. A dot, a space or a ":stream" at the end still means the same file
const winPlace = f => f.replace(/^[\\/]{2}[?.][\\/](unc[\\/])?/i, (_, unc) => unc ? '\\\\' : '').replace(/^\/(?:cygdrive\/)?([a-z])(?=\/|$)/i, '$1:').replace(/^[a-z]:$/i, '$&\\').replace(/(?<=[^\\/]{2}):[^\\/]*$/, '').replace(/(?<=[^\\/. ])[. ]+$/, '');
const onWin = process.platform === 'win32' ? winPlace : f => f, place = (cwd, f) => path.resolve(onWin(String(cwd)), onWin(String(f)));
// PowerShell names its words: "Set-Content -Path a.md -Value b -Encoding utf8" writes a.md, and "b" and "utf8" are no files. Which names stand before a place, and which stand alone?
const PARAMS = { path: ['path', 'literalpath', 'lp', 'pspath', 'filepath'], to: ['destination', 'destinationpath', 'newname', 'outfile'], name: ['name'], type: ['itemtype', 'type'], filter: ['filter', 'include'], on: ['force', 'recurse', 'nonewline', 'append', 'noclobber', 'whatif', 'confirm', 'passthru', 'verbose', 'debug', 'container', 'asbytestream', 'usebasicparsing', 'notypeinformation', 'file', 'directory', 'hidden', 'wait', 'rf', 'fr'] };
const paramKind = n => Object.keys(PARAMS).find(k => PARAMS[k].includes(n)) || Object.keys(PARAMS).find(k => PARAMS[k].some(x => x.startsWith(n))) || 'text';
function params(rest) {
  const p = { path: [], to: [], name: [], type: [], filter: [], text: [], free: [], on: '' }; let want = '';
  for (const x of rest) { const m = x.match(/^-([a-z]+)(?::(.*))?$/i); if (!m) { p[want || 'free'].push(x); want = ''; continue; }
    const k = paramKind(m[1].toLowerCase()); want = ''; if (k === 'on') p.on += ` ${m[1].toLowerCase()}`; else if (m[2]) p[k].push(m[2]); else want = k; }
  return p;
}
const ALIAS = { sc: 'set-content', ac: 'add-content', clc: 'clear-content', ni: 'new-item', mi: 'move-item', rni: 'rename-item', cpi: 'copy-item', ri: 'remove-item', gci: 'get-childitem', gi: 'get-item', iwr: 'invoke-webrequest', irm: 'invoke-restmethod', curl: 'invoke-webrequest', wget: 'invoke-webrequest', epcsv: 'export-csv', iex: 'invoke-expression', sl: 'set-location', tee: 'tee-object', cd: 'set-location', chdir: 'set-location', pushd: 'push-location', popd: 'pop-location',
  rm: 'remove-item', rmdir: 'remove-item', del: 'remove-item', erase: 'remove-item', rd: 'remove-item', mv: 'move-item', move: 'move-item', ren: 'rename-item', cp: 'copy-item', copy: 'copy-item', ls: 'get-childitem', dir: 'get-childitem', '?': 'where-object', where: 'where-object', '%': 'foreach-object', foreach: 'foreach-object' }; // what a short word means in PowerShell. In other shells "ac" or "ni" is something else
function plain(cmd, start, ps) { // ps: this is PowerShell
  const quoted = [], groups = [], out = [], vars = new Map([['home', os.homedir()], ['userprofile', os.homedir()], ['claude_project_dir', ROOT], ['gemini_project_dir', ROOT]]), stack = []; let cwd = start, each = null;
  const keep = s => `\u0001${quoted.push(s) - 1}\u0002`, back = s => s.replace(/\u0001(\d+)\u0002/g, (_, n) => quoted[n]);
  const value = s => back(s).replace(/\$\(\s*(?:pwd|get-location|\$pwd(?:\.path)?)\s*\)/gi, '$$PWD').replace(/\$\{(\w+)\}/g, '$$$1').replace(/\$(?:env:)?(\w+)(?:\.(?:path|fullname|providerpath)\b)?|%(\w+)%/gi, (all, a, b) => { const n = (a || b).toLowerCase(); return /^(pwd|cd)$/.test(n) ? cwd : vars.has(n) ? vars.get(n) : all; });
  const full = f => { const s = value(f).replace(/^~(?=[\\/]|$)/, os.homedir()); return place(cwd, ps ? s.replace(/^(microsoft\.powershell\.core\\)?filesystem::/i, '').replace(/\\/g, '/') : s); }; // PowerShell takes both signs, on every system
  // The places that one word stands for. "a, b" in PowerShell are two. A word that only the running shell knows, like $file, stands for none
  const places = x => { const g = x.match(/^[@$]*\u0003(\d+)\u0004$/); if (g) { const t = groups[g[1]].text, [v, ...rest] = split(t), l = listed(verbOf(v), rest); return l || (/^[^$]*$/.test(t) && !/\s\S+\s/.test(t) ? t.split(',').flatMap(y => places(y.trim())) : []); }
    if (/^\$_(\.\w+)?$/.test(x)) return each || []; const all = ps ? x.split(',') : [x]; return all.filter(y => y && value(y) && !/^[$%]|\u0003/.test(value(y))).map(full); };
  const split = t => t.trim().replace(/^(\s*(sudo|command|time|env|nohup|exec|then|do|else|if|elif|while|until|!|\w+=\S*)\s+)+/, '').replace(ps ? /\s*,\s*/g : /^$/, ',').split(/\s+/);
  const verbOf = w => { const v = back(w || '').split(/[\\/]/).pop().toLowerCase().replace(/\.exe$/, ''); return ps && Object.hasOwn(ALIAS, v) ? ALIAS[v] : v; };
  // What a command that lists files hands to the next one: "Get-ChildItem x | Remove-Item", "find x -name y | xargs rm"
  const listed = (v, rest) => { const inIt = (dirs, names, deep) => Object.assign(dirs.flatMap(d => !names.length ? [path.join(d, '*')] : names.map(n => deep && /(\.(md|txt|json|cjs)|[*?])$/i.test(n) && /[*?]/.test(n) ? path.join(d, '*') : path.join(d, n))), { deep });
    if (/^get-(childitem|item)$|^resolve-path$/.test(v)) { const p = params(rest), at1 = [...p.path, ...p.free.slice(0, 1)].flatMap(places); return v === 'get-childitem' ? inIt(at1.length ? at1 : [cwd], p.filter.flatMap(f => value(f).split(',')), / r/.test(p.on)) : at1; }
    if (/^(ls|dir)$/.test(v)) { const a = rest.filter(x => x && !x.startsWith('-')).flatMap(places); return a.length ? inIt(a, [], false) : inIt([cwd], [], false); }
    if (v === 'find') { const i = rest.findIndex(x => /^-i?name$/.test(x)), a = []; for (const x of rest) { if (/^[-!(\\]/.test(x)) break; a.push(...places(x)); } return i < 0 ? a.length ? a : [cwd] : inIt(a.length ? a : [cwd], [value(rest[i + 1] || '*')], true); }
    return /^(echo|printf|write-output)$/.test(v) ? rest.filter(x => x && !x.startsWith('-')).flatMap(places) : null; };
  // Where a copy ends up: "cp a/b.txt c/" writes c/b.txt, "cp -r a/. c" writes all over c
  const lands = (s, to, raw, v) => { let dir = /[\\/]$/.test(raw); try { dir = dir || fs.statSync(to).isDirectory(); } catch {} return !dir || /[*?]|(^|[\\/])\.{1,2}[\\/]?$/.test(s) || (v === 'rsync' && /\/$/.test(s)) ? to : path.join(to, path.basename(s)); };
  const moves = (from, to, raw) => { for (const f of from) { out.push(['delete', f, to]); if (path.relative(ROOT, f).startsWith('..')) out.push(['tree', lands(f, to, raw, 'mv')]); } out.push(['write', to, from]); };
  const inner = (t, isPs) => { for (const x of plain(t, cwd, isPs)) out.push(x); };
  function run(t, src = null) { const bits = t.split(/(&&|\|\||[;|\n]|(?<![<>&])&(?![>&]))/); for (let i = 0; i < bits.length; i += 2) src = step(bits[i], i && bits[i - 1] === '|' ? src : null); }
  function step(part, src) { // one command. src: what the command before it hands over
    const set = part.match(ps ? /^\s*(?:\[[\w.]+\]\s*)?\$(\w+)\s*=\s*(.*?)\s*$/ : /^\s*(?:export\s+|local\s+)?(\w+)=(\S*)\s*$/); if (set) { if (/^\S*$/.test(set[2]) && !/\u0003/.test(set[2])) { vars.set(set[1].toLowerCase(), value(set[2])); return null; } part = set[2]; }
    for (const m of part.matchAll(/\u0003(\d+)\u0004/g)) { const g = groups[m[1]], was = cwd, old = each; each = src || each; run(g.text); each = old; if (!ps && g.round) cwd = was; } // what stands in brackets runs too
    for (const m of part.matchAll(/\[(?:system\.)?io\.(?:file|directory)\]::(\w+)\u0003(\d+)\u0004/gi)) { const [a = '', b = ''] = groups[m[2]].text.split(',').map(x => x.trim()), one = x => places(x)[0]; // [IO.File]::Delete("a.md")
      if (/^(delete|move|replace)/i.test(m[1]) && one(a)) out.push(['delete', one(a), one(b) || '']); if (/^(move|copy|replace)/i.test(m[1]) && one(b)) out.push(['write', one(b)]); if (/^(write|append|create|open(write)?$|set)/i.test(m[1]) && one(a)) out.push(['guess', one(a)]); }
    part = part.replace(/(^|[^<>=&-])(?:\d|&|\*)?>{1,2}\s*(?!&)([^\s<>]+)/g, (_, b, f) => { if (!/^(\$null|nul|\/dev\/\w+)$/i.test(value(f))) places(f).forEach(x => out.push(['write', x])); return b; });
    let words = split(part), v = verbOf(words[0]), rest = words.slice(1).filter(Boolean); const has = re => rest.some(x => re.test(x));
    if (v === 'xargs') { while (rest.length && /^(-|\d+$|\{\}$)/.test(rest[0])) rest.shift(); v = verbOf(rest.shift()); rest = rest.filter(x => x !== '{}'); } // "xargs -n 1 rm"
    if (words.length === 1 && /^\u0001\d+\u0002$/.test(words[0])) return places(words[0]); if (/^\$_?\w*$/.test(words[0]) && words.length === 1) return places(words[0]);
    const list = listed(v, rest); if (list && v !== 'find') return list;
    if (/^(where-object|grep|select-string)$/.test(v)) return src && (src.deep ? src : src.map(f => path.basename(f) === '*' ? path.join(path.dirname(f), '?*') : f)); if (/^(foreach-object|select-object|sort-object|sort|head|tail|uniq)$/.test(v)) return src;
    if (/^(cmd|bash|sh|zsh|dash|powershell|pwsh|eval|invoke-expression)$/.test(v)) { const i = /^(eval|invoke-expression)$/.test(v) ? 0 : rest.findIndex(x => /^([/]c|-\w*c|-c(o(m(m(a(nd?)?)?)?)?)?)$/i.test(x)) + 1, t = rest.slice(i); if ((i || /^(eval|invoke-expression)$/.test(v)) && t.length) inner(back(t.join(' ')), /^(powershell|pwsh|invoke-expression)$/.test(v)); return null; }
    if (ps || /^[a-z]+-[a-z]+$/.test(v)) { // PowerShell
      const p = params(ps ? rest : split(`x ${rest.join(' ').replace(/\s*,\s*/g, ',')}`).slice(1)), first = p.path.length ? p.path : p.free.splice(0, 1), at1 = first.flatMap(places), from = at1.length ? at1 : src || [], raw = p.to[0] || p.free[0] || '', to = places(raw)[0];
      if (/^(set|push)-location$/.test(v)) { if (v[0] === 'p') stack.push(cwd); if (at1[0]) cwd = at1[0]; } else if (v === 'pop-location') cwd = stack.pop() || cwd;
      else if (v === 'remove-item') [...from, ...p.free.flatMap(places)].forEach(f => out.push(['delete', f]));
      else if (v === 'clear-content') from.forEach(f => out.push(['write', f]));
      else if (/^(set-content|add-content|out-file|tee-object|export-(csv|clixml))$/.test(v)) at1.forEach(f => out.push(['write', f]));
      else if (/^invoke-(webrequest|restmethod)$/.test(v)) p.to.flatMap(places).forEach(f => out.push(['write', f]));
      else if (v === 'expand-archive') out.push(['tree', to || cwd]);
      else if (v === 'new-item') { const dir = at1.length ? at1 : [cwd]; if (!/^(d|c|j|sym|hard)/i.test(value(p.type[0] || ''))) (p.name.length ? dir.flatMap(d => p.name.map(n => path.join(d, value(n)))) : at1).forEach(f => out.push(['write', f])); }
      else if (v === 'rename-item') from.forEach(f => { const n = raw && !/^\$|\u0003/.test(value(raw)) ? path.join(path.dirname(f), path.basename(value(raw))) : f; out.push(['delete', f, n], ['write', n, [f]]); });
      else if (v === 'move-item') moves(from, to || cwd, back(raw));
      else if (v === 'copy-item') from.forEach(f => out.push([/ r/.test(p.on) || !at1.length || /[*?]/.test(f) ? 'tree' : 'write', lands(f, to || cwd, back(raw), v)]));
      if (/-/.test(v) || /^(remove|move|copy|rename)/.test(v)) return null;
    }
    const args = rest.filter(x => !x.startsWith('-')), files = args.flatMap(places), given = files.length ? files : src || [];
    if (/^(cd|pushd)$/.test(v)) { if (v === 'pushd') stack.push(cwd); cwd = files[0] || (args.length ? cwd : os.homedir()); } else if (v === 'popd') cwd = stack.pop() || cwd;
    else if (v === 'find') { if (has(/^-delete$|^rm$/)) list.forEach(f => out.push(['delete', f])); return list; }
    else if (/^(rm|rmdir|unlink|shred|truncate|del|erase|rd)$/.test(v)) given.forEach(f => out.push(['delete', f]));
    else if (/^(mv|move|ren)$/.test(v)) { if (files.length > 1) moves(files.slice(0, -1), files.at(-1), back(args.at(-1))); else if (files.length) moves(src || files, files[0], back(args.at(-1))); }
    else if (/^(cp|copy|rsync|install)$/.test(v) && files.length > 1) args.slice(0, -1).forEach(f => out.push([v === 'rsync' || has(/^-(\w*r\w*|a)$|^--(recursive|archive)$/i) || /[*?]/.test(back(f)) ? 'tree' : 'write', lands(back(f), files.at(-1), back(args.at(-1)), v)]));
    else if (/^(robocopy|xcopy)$/.test(v) && files[1]) out.push(['tree', files[1]]);
    else if (/^(tee|touch)$/.test(v)) files.forEach(f => out.push(['write', f]));
    else if (/^(curl|wget)$/.test(v)) { const i = rest.findIndex(x => (v === 'curl' ? /^(-\w*o|--output)$/ : /^(-\w*O|--output-document)$/).test(x)); if (i >= 0 && rest[i + 1]) places(rest[i + 1]).forEach(f => out.push(['write', f])); }
    else if (/^(sed|perl)$/.test(v) && has(/^-\w*i/)) { // the pattern is not a file: it is the word after -e, or for sed without -e the first word
      const E = /^-\w*[ef]$|^--(expression|file)$/; let skip = false, first = v === 'sed' && !has(E);
      for (const x of rest) { if (!back(x)) continue; if (skip) { skip = false; continue; } if (E.test(x)) { skip = true; continue; } if (x.startsWith('-')) continue; if (first) { first = false; continue; } places(x).forEach(f => out.push(['write', f])); }
    }
    else if (v === 'git' && (args[0] === 'clean' || (args[0] === 'reset' && has(/^--hard$/)) || args[0] === 'stash')) out.push(['delete', cwd]);
    else if (/^(python3?|py|node|perl|ruby)$/.test(v) && has(/^-(c|e)$/)) { const s = back(rest.join(' ')); if (/write|unlink|remove|rename|rmtree|\brm\b|,\s*["'][wa]/.test(s)) for (const m of s.matchAll(/["'`]([\w./-]+)["'`]/g)) if (/\//.test(m[1])) out.push(['guess', place(cwd, m[1])]); }
    return null;
  }
  // First everything in quotes becomes one sign, and comments go. Then what stands in brackets, from the inside out
  cmd = cmd.replace(/[\u0001-\u0004]/g, ' '); let text = ps ? cmd.replace(/@(["'])[ \t]*\r?\n([\s\S]*?)\r?\n\1@/g, (_, q, s) => keep(s)).replace(/<#[\s\S]*?#>/g, '').replace(/`\r?\n/g, ' ') : cmd.replace(/<<-?\s*['"]?(\w+)['"]?([^\n]*)\n[\s\S]*?\n\s*\1\b/g, '$2').replace(/\\\r?\n/g, ' ');
  text = text.replace(ps ? /(^|\s)#[^\n]*|"((?:`[\s\S]|""|[^"`])*)"|'((?:''|[^'])*)'/g : /(^|\s)#[^\n]*|"((?:\\[\s\S]|[^"\\])*)"|'([^']*)'/g, (all, c, a, b) => c !== undefined ? c : keep(a === undefined ? ps ? b.replace(/''/g, "'") : b : ps ? a.replace(/`(.)/g, '$1') : a.replace(/\\(["\\$`])/g, '$1')));
  text = text.replace(/[ \t]{2,}/g, ' ').replace(/\$\{(\w+)\}/g, '$$$1').replace(/\$\(\s*(?:pwd|get-location|\$pwd(?:\.path)?)\s*\)/gi, '$$PWD').replace(/\bjoin-path\s+(?:-path\s+)?([^\s()|;,]+)\s+(?:-childpath\s+)?([^\s()|;,]+)/gi, (_, a, b) => keep(`${back(a)}/${back(b)}`)).replace(/(?<![\w\]\u0004])\$?\(\s*(\u0001\d+\u0002)\s*\)/g, '$1');
  for (let n = 0, was; n < 300 && was !== text; n++) { was = text; text = text.replace(/\(([^(){}]*)\)/g, (_, t) => `\u0003${groups.push({ text: t, round: true }) - 1}\u0004`).replace(ps ? /\{([^(){}]*)\}/g : /(?<=^|\s)\{(?=\s)([^(){}]*)\}/g, (_, t) => `\u0003${groups.push({ text: t }) - 1}\u0004`); }
  run(text); return out;
}
function refuse(how, file, to) {
  const rel = f => path.relative(real(ROOT), real(f)).split(path.sep).join('/').toLowerCase(), star = path.basename(file), guess = how === 'guess'; let f = rel(/[*?]/.test(star) ? path.dirname(file) : file); if (guess) how = 'write';
  if (f.startsWith('..') || path.isAbsolute(f) || (/[*?]/.test(star) && star !== '*' && (f === '' || !/^(my-project\/(history|files)|\.agents(?!\/skills)|\.project-state)/.test(f)))) return '';
  const record = /^my-project\/history\/(sessions|older)(\/|$)/, fixed = (read(at(TPL, 'TEMPLATE.md')).match(/^- (?:\S+\.\w+|LICENSE-\S+)(?= |$)/gm) || []).map(l => l.slice(2).toLowerCase()), over = d => how === 'delete' && (f === '' || d === f || d.startsWith(f + '/'));
  if (how === 'tree' && (['', 'my-project', 'my-project/history', 'my-project/history/sessions', 'my-project/history/older', 'my-project/files', '.agents', '.project-state'].includes(f) || fixed.some(d => d.startsWith(f + '/')))) return 'Copying a whole folder over the project can replace notes, originals and template files. Copy only the files you need.';
  if (record.test(f) || over('my-project/history/sessions') || over('my-project/history/older')) return 'Session notes are written only by the script, each for its own session, and are never deleted. Put a change in your Project notes block. The script moves older notes to my-project/history/older/ by itself.';
  if (/^my-project\/(readme\.md|files\/index(-earlier-\d+)?\.md)$|^my-project\/history\/pieces(\/|$)|^(passed-on|copied-from)\.md$/.test(f) || over('my-project/history/pieces')) return 'This page is built by the script. Put a change in your Project notes block, and the page follows.';
  if (/^my-project\/files\/(?!inbox(\/|$)|left-out(\/|$))/.test(f) || over('my-project/files')) return 'Filed originals are not changed or deleted. Work on a copy in output/ of the piece, or use a "Keep file" line.';
  if (fixed.includes(f) || STARTERS.some(s => s.to === f) || /^\.project-state(\/|$)|^\.agents(\/(?!skills(\/|$))|$)/.test(f) || fixed.some(over)) return 'Template files are the same in every project. Pass the idea to the template keeper.';
  const [a, b] = f.split('/'); // a new file or folder that would lie loose: the person could not tell what it is
  if (!guess && how !== 'delete' && a && !a.startsWith('.') && !SKIP.test(a) && !STEERS.test(a) && (!HOME.includes(a) || (a === 'my-project' && b && !b.startsWith('.') && !INSIDE.includes(b)))) return `Do not save loose files here: the person could not tell what they are. Save what you make in ${WORK}/NUMBER-NAME/output/ of its piece (a new piece is a copy of .agents/blank-piece), and what the person gave you in ${INBOX}/.`;
  return '';
}

// ---------- Sharing: "pack my project" makes one zip in three kinds, "make my key" and "show my number" belong to Private, and "add member NAME" changes the list of people. share.cjs, next to this script, does the work
// All of it starts only with words that the person typed. Before each zip for others they see what would go in, and only a plain "yes" as the very next message makes it. The AI never says it for them
let shareCode; const S = () => shareCode = shareCode || require('./share.cjs');
const MEMBERS = at(STATE, 'members.json'), OPEN_Q = at(STATE, 'question.json'), LOCKS = `${STATE}/padlocks`;
const version = () => (read(at(TPL, 'TEMPLATE.md')).match(/^#.*version (\d[\d.]*)/m) || [])[1] || '';
// Is this a list of names, and not a part of an ordinary sentence? "Ravi and Lena" is one, "the meeting on Friday" is not
const splitNames = x => x.split(/\s*[,;&]\s*|\s+and\s+/i).map(s => s.trim()).filter(Boolean), nameish = x => { const a = splitNames(x); return a.length > 0 && a.every(n => n.length <= 40 && n.split(/\s+/).length <= 4 && /\p{L}/u.test(n) && !/(^|\s)(to|the|an?|my|our|your|this|that|these|it|its|of|on|in|at|with|from|into|as|page|list|photos?|section)(\s|$)/i.test(n)); };
const EVERYONE = /^(everyone|everybody|all|all of them|me|myself|only me|just me)$/i, KIND = '(1|2|3|public|invited|private)';
const TAIL = /[\s,;.!]*\b(?:(?:and|then|so)\s+)*(?:please|pls|now|today|asap|thanks|thank you|thx|(?:(?:can|could|will|would) you\s+)?(?:send|mail|e-?mail|share|give|forward|bring|get|hand)\s+(?:it|this|that|him|her|them|the\s+(?:zip|file))\b.*)$/is, FRIEND = /\b(?:[Mm]y|[Oo]ur|[Tt]he)\s+(?:(?:good|best|dear|old|new)\s+)?(?:friend|colleague|co-?worker|boss|client|customer|neighbou?r|partner|team ?mate|brother|sister|cousin|husband|wife|designer|developer|printer)\s+(?=\p{Lu})/gu;
const onlyNames = x => { let a = x, b; do { b = a; a = b.replace(TAIL, '').trim(); } while (a !== b); return a.replace(FRIEND, ''); }; // "Ravi please and send it to him" is Ravi, "my friend Ravi" too
const ODD = /(^|\s)(send|mail|e-?mail|make|pack|zip|lock|open|share|give|tell|ask|call|needs?|wants?|use|put|get|let|show|check|does|is|are|was|has|have|can|could|would|should|must|or|but|not|yes|also|only|just|please|pls|thanks|thank|then|now|later|soon|today|tomorrow|asap|he|she|they|him|her|them|you|me|we|us|who|so|if|when|because|for|by|via|files?|folder|project|copy|everything|nobody|else|safely|quickly|locked|friend|colleague)(\s|$)/i; // a word that is hardly ever a part of a name: the person is asked
function shareLine(kind, x) { // the end of the line, after the kind: "for Ravi and Lena, with my changes", "with .gcc". Null: these are other words
  const { along, rest: rest1 } = S().withDots(x), rest = rest1.replace(S().AS_FOLDER, ''), folder = rest !== rest1; if (folder && !kind) kind = 'public'; if (folder && !/^(1|public)$/i.test(kind)) return null; let who = rest.replace(/[\s,.;:!)]+$/, '').replace(/^[\s,.;:)-]+/, ''); const changes = /\bwith my changes\b/i.test(who); who = onlyNames(who.replace(/[\s,]*(and\s+)?\bwith my changes\b[\s,]*/i, '').replace(/^(please|now)\b[\s,]*/i, ''));
  const said = who.match(/^(?:only\s+|just\s+)?for\s+(.+)$/i), names = said ? said[1] : who; if (names && !EVERYONE.test(names) && !nameish(names) && !(said && kind && splitNames(names).length > 1)) return null; if (!kind && names && !said) return null;
  return { kind: { 1: 'public', 2: 'invited', 3: 'private' }[kind] || kind.toLowerCase(), names, changes, along, folder };
}
const BACKUP = /^\W*(?:(?:please|ok(?:ay)?|now|yes|(?:can|could) you|i want to|i want|i'?d like(?: to)?|let'?s)\W+)*(?:(?:make|create|do|save|take|pack)\s+(?:me\s+)?(?:(?:an?|my|another|the)\s+)?(?:new\s+)?back[ -]?up|(?:an?\s+)?back[ -]?up)(?:\s+(?:copy|zip))?(?:\s+(?:of|for))?(?:\s+(?:my|the|this|our|whole|project|folder|work|everything|all|it|me|myself))*(?:\W+(?:now|please|for me|for myself|today|thanks|thank you))*\W*$/i; // "make a backup", "back up my project"
function packLine(said) { if (BACKUP.test(said)) return { kind: 'public', names: 'me', changes: false }; // "pack my project", "pack my project, private, for Ravi", "please pack this folder as a public zip"
  const m = said.match(/^\W*(?:(?:please|ok(?:ay)?|now|yes)\W+)*(?:pack|zip)(?:\s+up)?\s+(?:my|the|this)\s+(?:project|folder)(?:\s+up)?\b(.*)$/is); if (!m || m[1].length > 400) return null; if (/^[\s,.:;-]*(?:as\s+)?(?:an?\s+)?back[ -]?up(?:\s+for\s+(?:me|myself))?\W*$/i.test(m[1])) return { kind: 'public', names: 'me', changes: false };
  const k = m[1].match(new RegExp(`^[\\s,.:;-]*(?:as\\s+)?(?:an?\\s+)?(?:(?:kind|type|number|option)\\s+)?${KIND}(?:ly)?\\b(?:\\s+(?:zip|copy|kind|version))?(.*)$`, 'is')); return shareLine(k ? k[1] : '', k ? k[2] : m[1]);
}
const answerLine = said => { const m = said.match(new RegExp(`^\\W*(?:(?:please|ok(?:ay)?|i|want|take|choose|would|like|number|kind|type|option|it'?s|it|is|make|the)\\s+)*${KIND}\\b(?:\\s+(?:zip|copy|kind|please|one))?(.*)$`, 'is')); return m && m[2].length < 400 ? shareLine(m[1], m[2]) : null; }; // "3, for Ravi", "private", "2, Ravi and Lena"
const typedLine = l => `pack my project${l.kind ? `, ${l.kind}` : ''}${l.folder ? ', as a folder' : ''}${l.names ? `, for ${l.names}` : ''}${l.changes ? ', with my changes' : ''}${l.along && l.along.length ? `, with ${l.along.join(' and ')}` : ''}`;
const YES1 = /^\W*(yes|yep|yeah|ja|oui|si|sí|sim|(?:it |that |all )?looks (?:good|right|fine|ok(?:ay)?)|ok(ay)?|all right|alright|right|correct|sure|fine|go ahead|do it|pack it|make it|checked|that is right|it is right|that'?s right|the same number|same number)(\W+(yes|go|looks (?:good|right|fine)|ok(ay)?|please|thanks|thank you|all right|correct|go ahead|do it|pack it|make it|checked|it is|the number is right|same number|the same number))*\W*$/i, NO1 = /^\W*(no|nope|nein|non|nee|cancel|stop|never ?mind|not now|leave it|forget it|no thanks)(\W+(thanks|thank you|cancel|stop|not now))*\W*$/i;
const FOLDER1 = /^\W*(?:(?:yes|ok(?:ay)?|please|as|make|i want|i'?d like|take|give me|an?|the|one|in|into)\W+)*(?:(?:open|normal)\s+)?folder(?:\W+(?:please|thanks|thank you|instead))*\W*$/i, ZIP1 = /^\W*(?:(?:yes|ok(?:ay)?|please|as|make|i want|i'?d like|take|give me|an?|the|one|in|into)\W+)*zip(?:\W+(?:please|thanks|thank you|instead|file))*\W*$/i; // the two answers to the list of a Public project
const PICK1 = new RegExp(`^\\W*(?:(?:yes|ok(?:ay)?|please|number|kind|type|option|take|pack|make|it|as|an?)\\W+)*${KIND}\\b(?:\\W+(?:public|invited|private)\\b)?(?:\\s+zip)?((?:\\W+(?:please|now|thanks|thank you))*\\W*$|[\\s,.:;-]*(?:for|as an?|with)\\s+\\S.*$)`, 'is'), pick = said => { const m = said.match(PICK1); return m && said.length < 400 ? shareLine(m[1], m[2].replace(/^(?:\W+(?:please|now|thanks|thank you))*\W*$/i, '')) : null; }; // after "Done. Wrap it up!" the person may also just go on talking, so only a clear answer counts
const NOT_A_NAME = /^(why|what|who|how|where|when|which|wait|help|later|hello|hi|hey|thanks|hm+|sorry|nobody|nothing|none|no one|maybe|idk)$/i;
const NO_TERMS = '\n- You do not have to agree to anything for this, and you do not have to start a project. The page with the terms matters only when you want to work in this folder.';
const KEY_WORDS = /^\W*(?:please\s+)?(?:make|create|renew)\s+(?:me\s+)?(?:my|a|our)\s+(new\s+)?(?:key|padlock)\b(.*)$/is, NUMBER_WORDS = /^\W*(?:please\s+)?(?:show|what\s+is|what'?s|tell)\s+(?:me\s+)?my\s+(?:own\s+)?number\W*$/i;
function keyWords(said, me) { // "make my key", "make a new key", "show my number". They work before the terms too, and in the blank template: the person who gets a Private zip has nothing else
  if (NUMBER_WORDS.test(said)) return S().showNumber(); const m = said.match(KEY_WORDS); if (!m) return null; const rest = m[2].replace(/\b(please|now|thanks)\W*$/i, '').trim(), renew = !!m[1] || /^\W*(please\s+)?renew/i.test(said);
  let name = field(rest, 'name')[0]; if (!name && /[\p{L}\d]/u.test(rest)) { const x = rest.match(/^[\s,.:;-]*(?:for\s+)?(.+?)[\s.!]*$/i); if (!x || !(/^[,.:]/.test(rest) || /^for\s/i.test(rest) || /\bmy\s+(new\s+)?(key|padlock)\b/i.test(said) && /^(\p{Lu}[\p{L}\p{M}'’.-]*)(\s+\p{Lu}[\p{L}\p{M}'’.-]*){0,2}$/u.test(x[1])) || !nameish(x[1]) || splitNames(x[1]).length > 1) return null; name = /^(me|myself)$/i.test(x[1]) ? '' : x[1]; } // "make a key visual for the poster" is something else
  return S().makeKey({ name: name || me || '', renew });
}
const memberLine = said => { // add member NAME, remove member NAME, show members
  if (/^\W*(please\s+)?(show|list)\s+(me\s+)?(the\s+|my\s+|all\s+)?members\W*$|^\W*who\s+is\s+on\s+(my|the)\s+list\W*$/i.test(said)) return { do: 'show' };
  const m = said.match(/^\W*(?:please\s+)?(add|remove|delete)\s+(?:an?\s+|the\s+|new\s+)*members?\b[\s:,-]*(.*?)[\s.!]*$/is); if (!m || m[2].length > 200) return null; const name = onlyNames(m[2]).replace(/^["'“”]+|["'“”]+$/g, ''); return !name || nameish(name) ? { do: /^add$/i.test(m[1]) ? 'add' : 'remove', name } : null; };
// Perhaps about sharing, in the person's own words. Then the AI hears which line to give them. It must not write steps for the other person: they were wrong each time
const THING = '(?:this|it|that|everything|all of (?:it|this)|(?:the|my|this|our|whole)\\s+(?:whole\\s+)?(?:project|folder|zip|copy|files|work|thing)|project|folder)', LOOSE = new RegExp([String.raw`\b(?:add|put)\b.{1,60}\b(?:to|on)\b\s+(?:my|the)\s+list\b`, String.raw`\binvite\s+\p{L}`, String.raw`\b(?:take|remove)\b.{1,60}\b(?:off|from)\b\s+(?:my|the)\s+list\b`, String.raw`\b(?:pack|zip|share|send|lock|encrypt)\b.{0,40}\b(?:project|folder)\b`, String.raw`\b(?:make|create|build|need|want)\b.{0,30}\bzip\b`, String.raw`\b(?:padlock|private zip|invited zip|public zip)\b`,
  String.raw`\b(?:send|mail|e-?mail|give|share|forward|pass|hand|transfer|get)\b\s+(?:\S+\s+){0,3}?${THING}\b.{0,40}\b(?:to|with)\s+\p{L}`, String.raw`\b(?:send|mail|e-?mail|give|forward|show)\s+(?:him|her|them|\p{L}+)\s+${THING}\b`, String.raw`\b(?:zip|pack)\s+(?:\S+\s+){0,2}?${THING}\b`, String.raw`\b(?:needs?|gets?|wants?|should|can|may|must)\b.{0,30}\b(?:see|have|get|open|read|needs?|wants?|gets?)?\s*(?:this|the|my|our|whole)\s+(?:whole\s+)?(?:folder|project)\b`, String.raw`\b(?:nobody|no one|no-one|noone)\s+else\b`, String.raw`\bonly\s+\p{L}+\s+(?:can|may|should|must|is allowed)\b.{0,20}\b(?:see|open|read|get)\b`, String.raw`\b(?:password|passcode)\b.{0,40}\b(?:project|folder|zip|this)\b`].join('|'), 'iu');
const WITHIN = /\bpack\s+(?:my|this|the)\s+(?:project|folder)\b[^\n.!?]*|\bmake\s+(?:my|a\s+new)\s+(?:key|padlock)\b(?:[\s.,]*name\s*:\s*[^\n.,!?]+)?|\bshow\s+my\s+number\b|\b(?:add|remove)\s+member\s+[^\n.!?]+|\b(?:take\s+out\s+of|put\s+in)\s+my\s+notes\b[^\n]*/i;
const OUT_OF = /^\W*(?:please\s+)?(?:take|remove|delete)\s+(?:(?:out\s+(?:of|from)|from|out)\s+my\s+notes\b\s*[:,-]?\s*(.*)|["“'‘](.+)["”'’]\s+(?:out\s+)?(?:of|from)\s+my\s+notes\W*)$/is, UNNOTE = /\b(?:take|remove|delete|erase|cut|get\s+rid|scratch)\b.{0,90}\b(?:notes?|history|records?|memory)\b/is;
function wish(said) { // what the AI hears when the message is not one of the lines, but seems to be about them
  const m = said.match(WITHIN); if (m) return `The words "${clip(m[0].trim(), 120)}" stand in this message, but not alone, so the script did NOTHING with them: no key, no zip, no change. Never say that it is done. Does the person want it? Then they send only these words, as a message of its own: ${clip(m[0].trim(), 120)}\n`;
  if (UNNOTE.test(said)) return 'Does the person want words out of the saved notes? You cannot change notes, and they should not edit the files by hand. They type, as a message of its own: take out of my notes: THE WORDS AS THEY STAND THERE\n';
  if (/\bback[ -]?ups?\b/i.test(said)) return 'Does the person want a copy of the whole project, in case the computer breaks? Then they type, as a message of its own: make a backup\n';
  return LOOSE.test(said) ? `Does the person want to give this project to someone, or change who may open it? Then your whole answer is this, in their language: Type this as a message of its own: pack my project, private, for NAME. You then see what would go in. Nothing is sent, and no zip is made before your yes. (Anyone may read it? pack my project, public. Only the list? add member NAME, or remove member NAME.) They type it now, also when no padlock file is there yet: the script then writes the message for the other person. Never write steps for the other person yourself, and never type or run the line. Only a piece of the project, like the budget? First do "Make a part" in .agents/OWNER.md. A part is sent from its own folder: they open that folder in the app and type the line THERE, not here.${partsHere().length ? ` Parts next to this folder: ${some(partsHere().map(p => p.dir), 5)}.` : ''} Never promise that the other person will not notice what was left out: they can always see that something is missing. The rest is in .agents/SHARING.md.\n` : '';
}
// The person takes words out of their own notes. The AI may not change notes, and nobody should have to edit six pages by hand
const TAKEN = '[taken out]', NO_NOTE = 'A list for a zip is still open. Write no note about the zip, about its list, or about what others must not know, also not that you looked for it: the notes go along.\n';
function takeOut(words, who, cur, sure) {
  const w = words.trim().replace(/^["'“”‘’`]+|["'“”‘’`.]+$/g, '').trim(); if (w.replace(/[^\p{L}\p{N}]/gu, '').length < 3) return { text: w ? `"${clip(w, 40)}" is too short: it would also hit other places. Type one or two of the words around it too, as they stand in the notes: take out of my notes: WORDS` : 'Which words? Type them as they stand in the notes: take out of my notes: WORDS', line: w ? 'That is too short, so nothing was changed. What to type is shown above.' : 'Which words should go? What to type is shown above.' };
  const re = new RegExp(w.split(/\s+/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]")).join('\\s+').replace(/^(?=\w|[À-ӿ])/, '(?<![\\p{L}\\p{N}])').replace(/([\wÀ-ӿ])$/, '$1(?![\\p{L}\\p{N}])'), 'giu'), has = t => { re.lastIndex = 0; return re.test(t); }, ready = []; let n = 0; // whole words only, so "art" does not cut "start". Languages without spaces have no such edges
  const swap = t => t.replace(re, () => { n++; return TAKEN; }), line = l => { const m = l.match(/^(- [\d-]{10} [\d:]{5} )(.*)$/); return m ? m[1] + swap(m[2]) : swap(l); };
  for (const f of notes()) { const t = load(f); if (!has(t) || !people(t).includes(who)) continue; let part = '';
    const x = t.split('\n').map(l => { if (/^## /.test(l)) { part = l; return l; } if (/^(# |Check code:)/.test(l) || !part && /^(Person|Computer|Started|App|Terms|Status|Automatic notes|Hand over to):/.test(l)) return l; if (!/^## Files/.test(part)) return line(l); const a = l.split(' | '); return a.length > 2 ? [...a.slice(0, 2), swap(a.slice(2).join(' | '))].join(' | ') : l; }).join('\n');
    if (x !== t) ready.push([f, x, intact(t)]); }
  if (n > 10 && !sure) return { many: n, words: w, text: `Nothing was changed yet. "${clip(w, 200)}" stands at ${n} places in your notes. All of them would become ${TAKEN}, and this cannot be undone.\nAll right? Then type: yes\nNot all right? Type: no. More words find fewer places.`, line: `These words stand at ${n} places in the notes. Take them out everywhere? Then type: yes` };
  for (const [f, x, whole] of ready) if (whole) write(f, x); else put(at(where(f)), x); // a note that somebody changed by hand keeps its old code, so the check still says so
  const pages = [FROM, PASSED].filter(f => has(read(at(f)))), c = pages.length ? changes() : null; for (const f of pages) put(at(f), read(at(f)).split('\n').map(l => /^(Copy number|Copied from|Made by|Made for|Made on):/.test(l) ? l : swap(l)).join('\n')); if (c && !c.first) remember(new Map([...c.map, ...pages.filter(f => c.map.has(f)).map(f => [f, mark(at(f))])]));
  if (n && cur) write(cur, addTo(load(cur), 'Notes', script(`${who} took words out of the own notes`))); build();
  const still = walk(MINE).filter(f => !f.startsWith(`${MINE}/owner-only/`) && /\.(md|txt|csv|tsv|json|ya?ml|html?|svg)$/i.test(f) && has(read(at(f)))), theirs = [...new Set(still.filter(f => RECORD.test(f)).map(f => people(read(at(f))).at(-1)))].filter(x => x !== who), files = still.filter(f => !RECORD.test(f) && !f.startsWith(PIECES + '/') && f !== `${MINE}/README.md`), zipped = notes().some(f => /\[script\] Packed: /.test(load(f)));
  return { ok: true, changed: n > 0, line: n ? 'The words are out of the notes. What to look at next is shown above.' : 'These words are not in the notes. What to do is shown above.', text: [n ? `Taken out of your notes at ${n} ${n === 1 ? 'place' : 'places'}: ${clip(w, 200)}\n${TAKEN} stands there now. The pages that are built from the notes are made again.` : `These words are not in your own notes, so nothing was changed there: ${clip(w, 200)}\nThey must be written as they stand in the notes. Fewer words find more.`,
    ...(theirs.length ? [`- Still in notes of ${theirs.join(' and ')}. Only ${theirs.length > 1 ? 'they' : theirs[0]} can take it out, in the same way.`] : []), ...(files.length ? [`- Still in: ${some(files, 8)}. Tell your AI app what to change there.`] : []), ...(n && zipped ? ['- Zips and copies that you made before still have the words. Delete them, and pack again.'] : []), ...(n && GIT ? ['- This folder is a Git repository. Git keeps the earlier state of the notes.'] : [])].join('\n') };
}
const INTO = /^\W*(?:please\s+)?(?:put|add|write)\s+(?:back\s+)?(?:in|into|to)\s+my\s+notes\b\s*[:,-]?\s*(.*)$/is;
function putIn(words, who, cur) { // the other way round: words that the script had left out, because they stand in owner-only, or because they sounded like talk about a zip. The person types them, so it is their choice
  const w = clip(hide(words.replace(/\s+/g, ' ').trim().replace(/^["“‘'`]+|["”’'`]+$/g, '')), 400), m = w.match(/^(\p{L}[\p{L} ]{1,30}?)\s*:\s+(.+)$/u), k = m && meaning(m[1].toLowerCase()), kind = LABEL[k] || (/^(next|not known)$/.test(k || '') ? TOP[k] : ''), text = kind ? m[2] : w; if (text.replace(/[^\p{L}\p{N}]/gu, '').length < 3) return { text: 'Which words? Type them all: put in my notes: WORDS', line: 'Which words should go in? What to type is shown above.' };
  const name = cur || list(SHORT).filter(n => n.endsWith('.md') && people(load(n)).at(-1) === who && getTop(load(n), 'Computer') === computer).sort().at(-1); if (!name) return { text: 'There is no note of yours yet to put this in. Say what you work on first, then type it again.', line: 'Nothing was written yet. Why is shown above.' };
  const line = `${kind || 'Note'}: ${text} (typed by ${who.replace(/[()]/g, '')})`; write(name, setTop(addTo(load(name), 'Notes', TOP[k] ? script(line) : `${now()} ${line}`), 'Status', 'open')); build();
  return { ok: true, changed: true, text: `This is in your notes now: ${kind || 'Note'}: ${text}\nThe notes go along when you share the project. Changed your mind? Type: take out of my notes: ${text}`, line: 'It is in the notes now, as you typed it.' };
}
const WHOLE = /^\W*(?:(?:yes|ok(?:ay)?|please|send|give|take|i want|it is|it'?s|he gets|she gets|they get)\W+)*(?:the\s+|my\s+)?(?:whole|full|entire|complete)(?:\s+(?:project|folder|thing|one))?(?:\W+(?:please|thanks|and all notes))*\W*$/i, ONLY_PART = /^\W*(?:(?:yes|ok(?:ay)?|please|send|give|take|i want|it is|it'?s)\W+)*(?:only\s+|just\s+)?(?:the\s+|a\s+|this\s+)?part(?:\s+only)?(?:\W+please)?\W*$/i;
const BACKTO = /^\W*(?:please\s+)?(?:(?:i\s+want\s+to|i(?:['’]d|\s+would)\s+like\s+to|can\s+i|let['’]?s)\s+)?(?:send|pack|give|mail|zip)(?:\s+(?:it|this|that|(?:my|the|this)\s+(?:part|project|folder|copy|work)|everything))?\s+back(?:\s+to\s+([\p{L}][\p{L}\p{M}'’. -]{0,38}?))?(?:\W+(?:please|now|thanks))*\W*$/iu;
const AS_YOU = '"You" in the text above is the person, never you: the script looked into the folders already, and the person compares the number on the phone. So add no warning or doubt of your own about a file or a number. ';
const besides = () => { try { return fs.readdirSync(path.dirname(ROOT), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } }, next2 = (n, ...f) => path.join(path.dirname(ROOT), n, ...f);
function partsHere() { // the parts that were made from this project: folders next to it. words: for whom, from the folder's name and its first page
  if (fs.existsSync(at('PART.md'))) return []; const start = `${path.basename(ROOT).replace(SUFFIX, '')}-part-`;
  return besides().filter(n => n.startsWith(start) && !/-back(-\d+)?$/.test(n) && fs.existsSync(next2(n, 'PART.md')) && fs.existsSync(next2(n, MINE))).map(dir => ({ dir, words: words(`${dir.slice(start.length)} ${((read(next2(dir, 'PART.md')).match(/^For: *(.+?)(?:\. Made by|$)/m) || [])[1] || '').replace(/\{\{.*?\}\}/g, '')}`) }));
}
function mainBoxes() { // in a part: the inbox of the project that it was made from. A padlock file may have been saved there
  if (!fs.existsSync(at('PART.md'))) return []; const i = path.basename(ROOT).lastIndexOf('-part-'), base = i > 0 && path.basename(ROOT).slice(0, i); if (!base) return [];
  return besides().filter(n => n.replace(SUFFIX, '') === base && !fs.existsSync(next2(n, 'PART.md')) && !S().isOpenCopy(next2(n))).map(n => ({ folder: n, inbox: next2(n, MINE, 'files', 'inbox') })).filter(m => fs.existsSync(m.inbox));
}
function share(said, who, id, cur) { // null: this message is about something else. Otherwise { text for the person, line for the AI to say, ok }
  const w = json('question.json'), here1 = w.id === id && Date.now() - w.at < 36e5, wait = here1 && !w.late ? w : {}, whole = here1 && w.t === 'whole' ? w : {}; if (w.id === id || Date.now() - w.at > 36e5) fs.rmSync(OPEN_Q, { force: true }); // only the very next message is an answer
  const next = q => put(OPEN_Q, JSON.stringify({ ...q, id, at: Date.now() }) + '\n'), list1 = r => { for (const f of [r.used || []].flat()) putAway(f); if (r.note && cur) write(cur, addTo(load(cur), 'Notes', script(r.note))); }, by = who;
  const odd = x => { const all = splitNames(x || ''), on = S().people.load(MEMBERS), strange = EVERYONE.test(x || '') ? [] : all.filter(n => ODD.test(n) && !S().people.find(on, n).length); return strange.length && { all, good: all.filter(n => !strange.includes(n)) }; }, sureOf = (o, l, q) => { next({ t: 'names', ...q }); return { text: `Nothing was done yet. I read ${o.all.length > 1 ? 'these names' : 'this name'}: ${o.all.map(n => `"${n}"`).join(', ')}\nRight? Then type: yes\nNot right? Then type the line again, with only the names: ${l(o.good.join(' and ') || 'NAME')}`, line: 'Are these names right? They are shown above. Type yes, or type the line again with only the names.' }; };
  const members = (m, again, sure) => { const o = !sure && m.do === 'add' && odd(m.name); if (o) return sureOf(o, x => `add member ${x}`, { m }); const r = m.do === 'show' ? S().people.show(MEMBERS) : m.do === 'add' ? S().people.add(MEMBERS, { name: m.name, by, again, place: n => (partsHere().find(p => p.words.includes(words(n)[0])) || {}).dir }) : S().people.remove(MEMBERS, { name: m.name, by }); list1(r); if (r.ask) next({ t: 'lock', name: m.name }); return { ok: !r.no, text: r.no || r.text, line: r.no ? 'The list of people was not changed. Why, and what to do, is shown above.' : m.do === 'show' ? 'Your list of people is shown above.' : 'Done. What changed on your list of people is shown above.', changed: !!r.note }; };
  const pack = (l, sure, yes, late, whole) => {
    const o = !sure && odd(l.names); if (o) return sureOf(o, x => typedLine({ ...l, names: x }), { l });
    const parts = partsHere(), to1 = !parts.length || !l.kind || l.kind === 'public' ? [] : l.names && !EVERYONE.test(l.names) ? splitNames(l.names) : S().people.show(MEMBERS).names.filter(n => !same(n, by)), first = n => words(n)[0], hit = parts.filter(p => to1.some(n => p.words.includes(first(n)))), names1 = to1.filter(n => hit.some(p => p.words.includes(first(n)))), key = `whole>${names1.map(first).sort().join('+')}`, dirs = hit.map(p => p.dir).join('|');
    if (hit.length && whole) put(at(STATE, 'shown.json'), JSON.stringify({ ...json('shown.json'), [key]: dirs }) + '\n');
    else if (hit.length && !yes && !late && json('shown.json')[key] !== dirs) { const two = names1.join(' and '), pieces = list(WORK).filter(n => !n.startsWith('.')); next({ t: 'whole', l, two, dir: hit[0].dir, line: typedLine(l) }); // the line is easily typed in the wrong one of two folders
      return { text: `Nothing was done yet. You have made a part for ${two}, and this folder here is the whole project. What should ${two} get?\n- Only the part? Open this folder in your AI app: ${hit.map(p => p.dir).join(', or ')}\n  It is next to this one. Type there: ${typedLine({ ...l, names: two })}\n- The whole project${pieces.length ? `, with ${some(pieces, 5)}` : ''} and all notes? Then type here: the whole project`, line: `Should ${two} get only the part, or the whole project? What to do for each is shown above.` }; }
    tidy(cur, false, true); const base = path.basename(ROOT).replace(SUFFIX, ''), title = (read(at(MINE, 'PROJECT.md')).match(/^#\s*(.+?)\s*$/m) || [])[1] || '', line = typedLine(l);
    const r = S().pack({ root: ROOT, kind: line, by, project: BLANK.test(base) && title && !title.includes('{{') ? title : base, template: version(), folder: !!l.folder, secrets: look().keys, yes, late, more: mainBoxes(), parts: parts.map(p => p.dir), mind: [...(waitingNotes().length ? [`Not in it: ${stillWaits(waitingNotes())}. Another program held the file. Close that program and type any message, then they go in.`] : []), ...(passed() && !tookIt(l.names || '') ? [`This is not the newest folder of this project. ${passed()}`] : []), ...(read(at('PART.md')).includes('{{') ? ['PART.md still has blanks. It is the first page that the other person reads. Ask your AI app to fill it in first.'] : [])] }); list1(r);
    if (r.zip) { const kind = r.names.length ? l.kind[0].toUpperCase() + l.kind.slice(1) : l.names ? 'backup' : 'Public', what = r.folder ? 'open folder' : kind === 'backup' ? 'backup zip' : `${kind} zip`; if (cur) write(cur, addTo(load(cur), 'Notes', script(`Packed: ${/^[Io]/.test(what) ? 'an' : 'a'} ${what}${r.folder ? ' for anyone' : ''}${r.names.length ? ` for ${r.names.join(' and ')}` : ''}`)));
      return { ok: true, zip: r.zip, text: r.text + beside(r.folder ? 'folder' : 'zip file'), line: `The ${what} is ready. Where it is, and what to do with it, is shown above.`, changed: !!r.note, line1: line }; }
    if (r.list) { next({ t: 'yes', l, line, code: r.list, call: r.check.length > 0 }); return { text: r.no, ai: AS_YOU + (late ? 'Was the yes an answer to a question of your own, and not about the zip? Then do that too, and say that no zip was made.' : ''), more: !!late, line: `No zip was made yet. ${late ? 'Other messages came between the list and the yes, so the list is shown above once more.' : 'What would go in is shown above.'}${r.tells.length ? ' Something in it looks like the folder owner-only: read that first.' : ''} Is it all right? Then type: ${l.kind !== 'public' ? 'yes' : l.folder ? 'folder' : 'yes (one zip), or: folder (an open folder)'}`, line1: line, changed: !!r.note }; }
    if (r.whom) { next({ t: 'who', kind: r.whom, changes: l.changes, along: l.along }); return { text: r.no, line: 'No zip was made yet. For whom is it? The names, or what to type, are shown above.' }; }
    if (r.no === S().QUESTION) { next({ t: 'kind', names: l.names, changes: l.changes, along: l.along }); return { text: r.no, line: 'For whom is the zip? The three kinds are shown above. Type the number, for example: 1' }; }
    return { text: r.no, line: r.missing ? `No zip was made yet: a padlock file is still missing. The message to send is shown above.` : 'No zip was made yet. Why, and what to do now, is shown above.', changed: !!r.note };
  };
  const asIt = l => YES1.test(said) ? l : l.kind === 'public' && FOLDER1.test(said) ? { ...l, folder: true } : l.kind === 'public' && ZIP1.test(said) ? { ...l, folder: false } : null; // yes to the list. For Public it also says how: one zip, or an open folder
  try {
    const out = said.match(OUT_OF); if (out) { const o = takeOut(out[1] || out[2] || '', who, cur); if (o.many) next({ t: 'out', words: o.words }); return o; }
    const back = said.match(INTO); if (back) return putIn(back[1], who, cur);
    const home1 = said.match(BACKTO); if (home1) { const s = sent(), n = home1[1] && !/^(him|her|them|you|me)$/i.test(home1[1]) ? home1[1] : s && s.by; if (!s || !s.kind || same(s.by, who)) return { text: 'This folder did not come to you as a zip from somebody else, so the script does not know who should get it back.\nTo send it to someone, type: pack my project', line: 'To whom should it go? What to type is shown above.' }; return pack({ kind: s.kind.toLowerCase(), names: s.kind === 'Public' ? '' : n, changes: false }); }
    if (whole.t && WHOLE.test(said)) return pack(whole.l, true, '', '', true);
    if (whole.t && (!whole.late && YES1.test(said) || ONLY_PART.test(said))) { next({ ...whole, late: false, n: 0 }); return { text: `${ONLY_PART.test(said) ? 'Then the zip is made in the folder of the part, not here.' : 'A yes is not clear here, because there are two folders.'}\n- Only the part? Open this folder in your AI app: ${whole.dir}\n  It is next to this one. Type there: ${typedLine({ ...whole.l, names: whole.two })}\n- The whole project, with all notes? Then type here: the whole project`, line: 'Nothing was done yet. What to do for each is shown above.' }; }
    if (wait.t === 'out' && YES1.test(said)) return takeOut(wait.words, who, cur, true);
    const m = memberLine(said); if (m) return members(m); let l = packLine(said);
    if (!l && wait.wound && YES1.test(said)) { next({ t: 'kind', wound: true }); return { text: 'Which one? Type the number:\n1  Public\n2  Invited. For example:  2, for Ravi\n3  Private. For example:  3, for Ravi\nNothing of that? Then just close this chat.', line: 'Which one? Type 1, 2 or 3. What they mean is shown above.' }; }
    if (!l && wait.wound && NO1.test(said)) return { ok: true, text: 'Nothing was packed. You can close this chat now. Whenever you want to share the project, type: pack my project', line: 'Fine. You can close this chat now.' };
    if (!l && wait.t === 'kind') { l = wait.wound ? pick(said) : answerLine(said); if (l && !l.names) l.names = wait.names || ''; if (l) { l.changes = l.changes || !!wait.changes; l.along = l.along.length ? l.along : wait.along; } }
    if (!l && wait.t === 'who') { const x = onlyNames(said.replace(/^\W*(?:(?:it is|it's|only|just)\s+)*(?:for\s+)?/i, '').replace(/[\s.!]+$/, '')); if (EVERYONE.test(x) || nameish(x) && !NOT_A_NAME.test(x) && !YES1.test(x) && !NO1.test(x) && splitNames(x).every(n => !/\s/.test(n) || /^\p{Lu}/u.test(n))) l = { kind: wait.kind, names: x, changes: !!wait.changes, along: wait.along }; }
    if (!l && wait.t === 'yes' && asIt(wait.l)) return pack(asIt(wait.l), true, wait.code);
    if (!l && wait.t === 'names' && YES1.test(said)) return wait.m ? members(wait.m, undefined, true) : pack(wait.l, true);
    if (!l && wait.t === 'lock' && /^\W*(replace|both)\b.{0,20}$/i.test(said)) return members({ do: 'add', name: wait.name }, /both/i.test(said) ? 'both' : 'replace');
    if (l) return pack(l);
    if (wait.t && NO1.test(said)) return { ok: true, text: wait.t === 'out' ? 'Your notes were not changed.' : wait.t === 'lock' || wait.m ? 'The list of people was not changed.' : `No zip was made.${wait.call ? ' Was a number different? Then delete that padlock file, and ask the person for a new one.' : ''} Whenever you want a zip, type: pack my project`, line: /^(lock|out)$/.test(wait.t) || wait.m ? 'Nothing was changed.' : 'No zip was made.' };
  } catch (e) { return { text: S().inWords(e), line: 'That did not work. Why, and what to do, is shown above.' }; }
  if (whole.t && !NO1.test(said) && (w.n || 0) < 5) put(OPEN_Q, JSON.stringify({ ...w, late: true, n: (w.n || 0) + 1 }) + '\n'); // "what is the difference?" may come first, and then the answer
  if (here1 && w.t === 'yes') { const n = (w.n || 0) + 1; // a yes that comes later never makes the zip. Soon after, it shows the list again. After more messages it is probably about something else
    if (w.late && asIt(w.l)) { if (n < 5) try { return pack(asIt(w.l), true, '', w.code); } catch (e) { return { text: S().inWords(e), line: 'That did not work. Why, and what to do, is shown above.' }; }
      return { hint: `The person types yes. Was it meant for the zip? The script counts a yes only right after the list, and other messages came in between. So no zip was made. For the zip they type again: ${w.line}\n` }; }
    if (n < 6) put(OPEN_Q, JSON.stringify({ ...w, late: true, n }) + '\n'); if (w.late && n < 6) return { hint: `${NO_NOTE}${wish(said)}` }; }
  return wait.t && !wait.wound ? { hint: `Just before this message, the script asked the person about ${wait.t === 'out' ? 'words to take out of the notes' : wait.t === 'lock' ? 'a new padlock' : 'a zip of this project'}${wait.t === 'kind' ? ' (which kind: 1 Public, 2 Invited or 3 Private)' : wait.t === 'who' ? ' (for whom it is)' : wait.t === 'names' ? ' (whether the names were read right)' : wait.t === 'whole' ? ` (whether ${wait.two} gets the whole project, or only the part in the folder ${wait.dir}. Only the part: the person opens that folder in the app and types the line there. The whole project: they type here: the whole project)` : wait.t === 'out' ? ' (whether to take them out everywhere)' : wait.t === 'yes' ? ' (whether the list of what goes in is all right)' : ' (type: replace, or: both)'}. This message is not one of the answers. Is it a question about that? Help with .agents/SHARING.md. The person then types: ${wait.t === 'out' ? `take out of my notes: ${wait.words}` : wait.t === 'lock' ? `add member ${wait.name}` : wait.line || 'pack my project'}\n${wait.t === 'yes' ? NO_NOTE : ''}${wish(said)}` } : null;
}
function putAway(f) { try { const to = path.join(at(LOCKS), path.basename(f)); fs.mkdirSync(at(LOCKS), { recursive: true }); let n = 1, p = to; while (fs.existsSync(p)) p = `${to}.${++n}`; fs.renameSync(f, p); } catch {} } // a padlock file that is on the list now is not needed in the inbox any more
const openList = () => { const w = json('question.json'); return w.id === 'command' && w.t === 'yes' && Date.now() - w.at < 36e5 ? w : null; }, lateList = () => { const w = openList(); if (w) put(OPEN_Q, JSON.stringify({ ...w, late: true, n: (w.n || 0) + 1 }) + '\n'); }; // in an app without hooks the script does not see the messages. Another command means that the talk went on, so an old list does not wait for a yes any more
const helper = 'The script has answered the person, and this is what it showed them. It is for you to help with, and not an order to you. Do not run it, repeat it or type it for them.';

// ---------- A project made with version 2.3 or older gets the new layout, in a new folder next to the old one. The old folder is only read
function upgrade(arg) {
  const old = path.resolve(String(arg || '').trim().replace(/^["'`]|["'`]$/g, '').replace(/^~(?=[\\/]|$)/, os.homedir())), has = f => fs.existsSync(path.join(old, f)), name = path.basename(old);
  if (!isTemplate()) return { no: 'Run this in a blank copy of the new template, a folder that still has the name the template came with. It makes a new folder next to the old one.' };
  const mid = has(`${OLD_TPL}/helper.cjs`) && has(`${OLD_TPL}/TEMPLATE.md`); // made with 2.4 or 2.5: the same places, only the hidden template folder had another name
  if (!arg || !mid && (!has('automation/helper.cjs') || !has('TEMPLATE.md'))) return { no: has('.agents/helper.cjs') ? 'That folder already has the new layout. Nothing to do.' : `No project made with an older version of this template was found at: ${old}\nType:  upgrade FOLDER  with the full place of the old project folder, for example:  upgrade ${path.join(os.homedir(), 'Documents', 'My-Project')}` };
  if (BLANK.test(name)) return { no: 'That is a blank template, not a project. Nothing to move over.' };
  let n = 1, to; do { to = path.join(path.dirname(old), `${name}-v2.6${n > 1 ? '-' + n : ''}`); n++; } while (fs.existsSync(to));
  const part = has('PART.md'), kinds = new Map([...read(at(TPL, 'files.txt')).matchAll(/^[0-9a-f]{64}  (\w+)  (.+)$/gm)].map(m => [m[2], m[1]])), copy = (from, f) => { fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(from, path.join(to, f), fs.constants.COPYFILE_EXCL); };
  for (const f of walk()) if (!/^\.project-state\//.test(f) && (!f.startsWith(MINE + '/') || f.endsWith('.gitkeep')) && !(part && kinds.get(f) === 'same')) copy(at(f), f); // the new template's own files
  const MAP = mid ? [[/^\.template\/state\/((came-with|records|unsaid)\.txt|(kept-out|parts|waiting|asks|shown|members|sent)\.json|padlocks\/.+)$/, '.project-state/$1'], [/^([^]+)$/, '$1']] : [[/^(PROJECT|SUMMARY)\.md$/, 'my-project/$1.md'], [/^memory\/short\/(.+)$/, 'my-project/history/sessions/$1'], [/^archive\/(?:.*\/)?memory-short\/((\d{4}-\d\d)-[^/]+\.md)$/, 'my-project/history/older/$2/$1'], [/^archive\/(.+)$/, 'my-project/history/archive/$1'], [/^memory\/medium\/(.+)$/, 'my-project/history/earlier-pages/$1'], [/^memory\/long\/(.+)$/, 'my-project/history/$1'], [/^memory\/extracts\/(.+)$/, 'my-project/history/extracts/$1'],
    [/^stages\/(.+)$/, 'my-project/work/$1'], [/^(files|updates|shared)\/(.+)$/, 'my-project/$1/$2'], [/^owner-only\/(.+)$/, 'my-project/owner-only/$1'], [/^_config\/(.+)$/, 'my-project/shared/config/$1'], [/^automation\/(records|came-with)\.txt$/, '.project-state/$1.txt'], [/^(COPIED-FROM|PART)\.md$/, '$1.md']];
  const DROP = mid ? /^\.template\/|^(README|AGENTS)\.md$|^LICENSE-|^START-HERE[^/]*\.txt$|^\.claude\/(settings\.json|CLAUDE\.md)$|^\.codex\/hooks\.json$|^\.gemini\/settings\.json$|^my-project\/(README|files\/INDEX[^/]*)\.md$|(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|\.gitkeep)$/ : /^(START-HERE|TERMS|LICENSE|AGENTS|CLAUDE|GEMINI|CONTEXT|TEMPLATE)\.md$|^(automation|setup|\.claude|\.codex|\.gemini)\/|^memory\/HOW-TO\.md$|^stages\/00-blank\/|^owner-only\/(OWNER\.md$|part-template\/)|^files\/INDEX\.md$|^_config\/(brand|handoff-rules)\.md$|(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|\.gitkeep)$/;
  const inbox = [], links = [], own = [], KEPT = 'my-project/history/archive/old-template-files', sha = b => crypto.createHash('sha256').update(b).digest('hex'); let count = 0;
  const was = new Map([...read(path.join(old, mid ? OLD_TPL : 'automation', 'files.txt')).matchAll(/^([0-9a-f]{64})  (?:fixed|same)  (.+)$/gm)].map(m => [m[2], m[1]]));
  const mine = f => { if (!was.has(f) || /^owner-only\/part-template\/|(^|\/)files\.txt$/.test(f)) return false; const b = fs.readFileSync(path.join(old, f)); return ![sha(b), sha(b.toString('latin1').replace(/\r/g, ''))].includes(was.get(f)); }; // a file of the old template that the person changed. The new template has its own, so theirs is kept on the side and named
  for (const f of walk('', [], old)) {
    if (fs.lstatSync(path.join(old, f)).isSymbolicLink()) { links.push(f); continue; }
    const m = MAP.find(([re]) => re.test(f)); if (DROP.test(f) && !(m && /^\.project-state\//.test(f.replace(m[0], m[1])))) { if (mine(f)) { copy(path.join(old, f), `${KEPT}/${f}.txt`); own.push(f); count++; } continue; } // with .txt at the end, so that no AI app takes an old rule file for its rules
    const dest = m ? f.replace(m[0], m[1]) : `${INBOX}/${f}`; if (!m) inbox.push(f);
    if (fs.existsSync(path.join(to, dest))) fs.rmSync(path.join(to, dest)); copy(path.join(old, f), dest); count++; // only a blank file of the new template is replaced here
  }
  const brand = read(path.join(old, '_config', 'brand.md')).replace(/\r/g, '').replace(/^#.*\n/, '').trim(), p = path.join(to, MINE, 'PROJECT.md'), text = read(p);
  if (text && brand && !/^## Look and words/m.test(text)) fs.writeFileSync(p, `${text.trimEnd()}\n\n## Look and words (lasting rules for every piece, the owner edits)\n${brand}\n`);
  const OWN1 = () => `${own.length ? `\nChanged by hand in the old folder: ${own.join(', ')}. The new version has its own files for these, so the changed ones are kept, as they were, in ${KEPT}/, with .txt at the end of each name. What they say is not in force here. AI: read them once, tell the person what was added there, and ask which of it should go on. Write that into my-project/PROJECT.md.\n` : ''}`;
  put(path.join(to, MINE, 'history', 'upgraded.md'), mid ? `# This project was moved over from an older version of the folder\nOn ${now()}, from "${name}", to version 2.6. The old folder was not changed.\nThe template's own hidden folder has another name now. Notes and pages written before that day use the old one:\n\n| Old name | Now |\n|---|---|\n| .template/ | .agents/ |\n| .template/state/ | .project-state/ |\n${OWN1()}` : `# This project was moved over from an older version of the folder\nOn ${now()}, from "${name}", to the layout of version 2.4. The old folder was not changed.\nNotes and pages written before that day use the old names. They mean:\n\n| Old name | Now |\n|---|---|\n| PROJECT.md, SUMMARY.md | my-project/PROJECT.md, my-project/SUMMARY.md |\n| stages/ | my-project/work/ |\n| files/, updates/, shared/ | my-project/files/, my-project/updates/, my-project/shared/ |\n| memory/short/ | my-project/history/sessions/ and my-project/history/older/ |\n| memory/medium/ | my-project/history/earlier-pages/ (written by hand then). The script now builds my-project/history/pieces/ |\n| memory/long/lessons.md | my-project/history/lessons.md |\n| archive/ | my-project/history/older/ and my-project/history/archive/ |\n| _config/brand.md | "Look and words" in my-project/PROJECT.md |\n| owner-only/ | my-project/owner-only/, and the rules in .agents/OWNER.md |\n| automation/, setup/, memory/HOW-TO.md, TERMS.md | .agents/ |\n${OWN1()}`);
  const left = (() => { try { return fs.readdirSync(old).filter(x => SKIP.test(x)); } catch { return []; } })();
  ROOT = to; moved = undefined; putLicences(); build(); remember(snapshot(), path.join(to, STATE, 'seen.txt'));
  return { to, text: `Your project has the new layout now, in a new folder: ${to}\n${count} files were brought over. The old folder "${name}" was not changed. Keep it until you have seen that everything is there.${inbox.length ? `\nNot sure where these belong, so they wait in my-project/files/inbox/: ${some(inbox, 10)}` : ''}${own.length ? `\nYou had changed these files of the old version: ${some(own, 10)}. The new version has its own, so yours are kept in ${KEPT}/. In the new folder, ask your AI which of your own rules should go on.` : ''}${links.length || left.length ? `\nNot brought over: ${some([...links, ...left], 10)}` : ''}${beside('new folder')}\nNow open the new folder in your AI app and type:  hello\nThe terms changed with this version, so you are asked for your yes once more.` };
}

function starter(app, dir = ROOT) { // puts the starter of this app in its place, once, after the person's yes. A file that is there already stays as it is. Gives back the sentence for the person
  const s = STARTERS.find(x => x.is.test(app || '')); if (!s || !fs.existsSync(path.join(dir, s.from)) || fs.existsSync(path.join(dir, s.to))) return '';
  let d = dir; for (const part of path.dirname(s.to).split('/')) { d = path.join(d, part); try { if (!fs.lstatSync(d).isDirectory()) return ''; } catch {} } // a link could lead out of the project
  try { fs.mkdirSync(d, { recursive: true }); fs.copyFileSync(path.join(dir, s.from), path.join(dir, s.to), fs.constants.COPYFILE_EXCL); } catch { return ''; }
  return `The project has the starter for ${s.name} now (the file ${s.to}). With it, ${s.name} saves the notes by itself from the next start on: quit ${s.name}, and open this folder again.`;
}
const given = x => x && !/^(APP|YOUR APP|APP NAME|NAME OF YOUR APP|NAME|PERSON|YOUR NAME)$/.test(x.trim()) ? x.trim() : '', REAL = 'Put the real name of your app there, like Codex or Cursor.'; // an AI sometimes types the example words
const BY_AI = 'reported by the AI', IN_OPENCODE = !!process.env.OPENCODE && !['CLAUDECODE', 'GEMINI_CLI', 'CODEX_THREAD_ID', 'COPILOT_CLI', 'CURSOR_AGENT'].some(k => process.env[k]); // OpenCode says its own name in every command it runs. With a second name there, one app was started inside the other
const appName = (x, ...not) => { const n = given(x); return IN_OPENCODE && !/, by command$/i.test(n) ? 'OpenCode' : n && not.some(o => o && plain1(o) === plain1(n)) ? '' : n; }, plain1 = x => x.toLowerCase().replace(/[-_\s]+/g, ' ').trim(); // an AI sometimes writes the name of the project or of the person where the app belongs
// ---------- Commands you or the AI can run:  node .agents/helper.cjs check | who | copy | save | tidy | share | pack | takeover | merge | part | upgrade
// ---------- Notes that could not be saved, because another program held the note. They wait in .project-state/waiting.json, go in by themselves, and never leave this computer
const waitingNotes = () => { const a = json('waiting.json').notes; return Array.isArray(a) ? a.filter(e => e && [e.id, e.at, e.text].every(x => typeof x === 'string') && /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(e.at)) : []; }, keepWaiting = a => a.length ? put(at(STATE, 'waiting.json'), JSON.stringify({ notes: a.slice(-50) }) + '\n') : fs.rmSync(at(STATE, 'waiting.json'), { force: true });
function putAside(d) { // true: the notes of this reply wait now. false: it had none
  const l = String(d.last_assistant_message ?? d.prompt_response ?? '').split(/\r?\n/), i = l.findLastIndex(x => /^[^\p{L}\p{N}]*project notes\b/iu.test(x)); if (i < 0) return false;
  keepWaiting([...waitingNotes(), { id: d.session_id, at: now(), text: hide(l.slice(i).join('\n')).slice(0, 20000) }]); return true;
}
function saveLater() { // said: lines for the person. left: what still waits
  const a = agreement(), all = waitingNotes(), said = [], left = []; let why = ''; if (!all.length || !a || a.choice !== 'yes') return { said, left, why };
  for (const e of all) try {
    const name = recordOf(e.id), mark = `The notes of the reply from ${e.at} were saved later (${code(e.text).slice(0, 6)}), because another program held this file`; if (!name) continue;
    free(name, 1000); const t = load(name); if (t.includes(mark)) continue;
    const c = changes(); let r; clock = new Date(e.at.replace(' ', 'T')).getTime(); try { r = takeNotes(t, e.text); } finally { clock = 0; }
    write(name, addTo(r.saved ? setTop(r.t, 'Status', 'open') : r.t, 'Notes', script(`${mark}${c.files.length && !c.first ? `. Changed by then: ${some(quiet(c.files), 40)}` : ''}`))); if (!c.first) remember(snapshot(c.map));
    said.push(`The notes of your reply from ${e.at} are saved now.`, ...r.told);
  } catch (x) { left.push(e); why = HELD(x) ? heldBy(x) : x.message; }
  keepWaiting(left); if (said.length) build(); return { said, left, why };
}
const stillWaits = a => `the notes of ${a.length > 1 ? `${a.length} replies, the first` : 'the reply'} from ${a[0].at}`;
const LATER1 = at(STATE, 'unsaid.txt'), tellLater = l => l.length && put(LATER1, l.map(x => `next chat\t${x}\n`).join(''), true); // saved when a chat ended, and nobody was there to read it: the next chat says it
const tellNow = what => { const all = /^(start|prompt)$/.test(what) ? read(LATER1).split('\n').filter(Boolean) : [], mine = all.filter(x => x.startsWith('next chat\t')); if (mine.length) fs.writeFileSync(LATER1, all.filter(x => !mine.includes(x)).map(x => x + '\n').join('')); return mine.map(x => x.slice(10)); };
function withLater(what, o, l) { // the lines about such notes, next to what the script says anyway
  const open = /^(start|prompt)$/.test(what) && l.left.length, lines = [...new Set([...tellNow(what), ...l.said]), ...(open ? [`Not saved yet: ${stillWaits(l.left)}. ${l.why} They go in by themselves later.`] : [])]; if (!lines.length) return o;
  const h = o.hookSpecificOutput; return { ...o, systemMessage: [...lines, o.systemMessage].filter(Boolean).join('\n'), ...(open && h && h.additionalContext ? { hookSpecificOutput: { ...h, additionalContext: `${h.additionalContext} Not in the notes yet: ${stillWaits(l.left)}. They wait in ${STATE}/waiting.json, and the script saves them by itself. Read them there if they matter now, and do not write them again.` } } : {}) };
}
const run = {
  check() { const r = ready(); console.log(`${r.look}\n\n${r.text}${fs.existsSync(at('PART.md')) && fs.existsSync(at(STATE)) ? '\n\nFor you, the AI: .project-state/ is only the memory of this computer, like who agreed to the terms here. "pack my project" never puts it into a zip. So delete nothing in it.' : ''}`); process.exitCode = r.ok ? 0 : 1; },
  index: build,
  // For apps without hooks: has the person at this computer agreed in an earlier chat?  who
  who() {
    const a = agreement(), before = earlier(), name = a ? a.name : before && people(before).at(-1), bk = back(); if (bk) return console.log(`Show this to the person, in their language, but keep names, paths and words to type as they are:\n${bk.text}\n---\nFor you: ${bk.ai}Only then run first: node .agents/helper.cjs save new "${name || 'PERSON'}" "NAME OF YOUR APP"   ${REAL}`);
    console.log(isTemplate() ? 'This is the blank template. It stays as it is, and nothing is saved here. First say: "This is the blank template. Already started a project? It is in the folder with your project\'s name, next to this one. Open that folder in this app." Then show the short part of .agents/TERMS.md, word for word and complete, and close with only this line: To accept, type "I agree. Project: PROJECT NAME. Name: YOUR NAME"\nAfter the yes, run: node .agents/helper.cjs copy "PROJECT NAME" "PERSON" "NAME OF YOUR APP"\nDoes the person want to move over a project made with an older version? Run instead: node .agents/helper.cjs upgrade "OLD FOLDER"'
      : !name ? `Nobody has agreed on this computer yet. Show the short part of .agents/TERMS.md, as AGENTS.md says.${inGit() ? ` Say this right after the terms: ${inGit()}` : ''}${nodeLine() && ` Say this once, after the terms: ${nodeLine()}`}${opened() ? ` Close with this line instead of the usual one: To accept, type "I agree". Their name here is ${opened().person}, so do not ask for it. Is it another name? Then: "I agree. Name: YOUR NAME".` : ''}${copied() ? ` Start with this line: ${copied()}` : ''}${newcomer() ? ` Say this before the terms too: ${newcomer()}` : ''}${passed() ? `\nSay this too: ${passed()}` : ''}`
      : (a && a.choice !== 'yes') || (!a && /^off for good/.test(getTop(before, 'Automatic notes'))) ? 'The person turned the notes off for good on this computer. Do not show the terms again, and save no notes. To turn them on, the person types: I agree. Name: YOUR NAME'
      : `${name} has already agreed on this computer. Do not show the terms again. Do you have a code from "save new" in this same chat? Then go on with save CODE, and stop reading here.\nThis is a new chat: start your reply with this line: I write notes of this chat into the project, under the name ${name}. You are somebody else? Then type: I agree. Name: YOUR NAME\n${newHere(name)}Then do what the person asked. Before you change a file or save a note, run: node .agents/helper.cjs save new "${name}" "NAME OF YOUR APP"\n${REAL}${passed() ? `\nSay this too: ${passed()}` : ''}${waitingParts(name) ? `\nSay this too, with the words to type as they are: ${waitingParts(name)}\nWhen they type it: .agents/OWNER.md, "Merge a part back".` : ''}`);
  },
  // For apps without hooks, in the blank template, after the person typed the yes with a project name:  copy PROJECT PERSON APP
  copy(name, who, app) {
    if (!isTemplate()) return console.log('Use this only in the blank template. This folder is already a project.'); app = appName(app, name, who);
    const { to, no } = project(name === 'Claude Code' ? '' : name, who); if (no) return console.log(`No folder was made. ${no}`); if (given(who)) agree(path.join(to, STATE, 'agreed.txt'), 'yes', given(who), BY_AI); const st = starter(app, to), itself = st ? ` ${STARTERS.find(x => x.is.test(app)).name} then saves the notes by itself.` : '';
    console.log(`The project folder is ready: ${to}${beside('new folder')}\nThe template was not changed. From now on work only in the new folder, also in this chat:\n1. Run there: node .agents/helper.cjs save new "${who}" "${app || 'NAME OF YOUR APP'}"\n2. Ask the three questions in its .agents/setup/questionnaire.md.\nPut this sentence at the top of the same reply as the questions: "Your project has its own folder now: ${to}. Next time, open that folder in your app, not this one.${itself}"`);
  },
  // For apps without hooks: the AI pipes its Project notes block in.  save new NAME APP   or   save CODE
  // The person typed "review notes", "notes checked", "notes off", "notes on", "notes off for good", "wind up" or "hand over to NAME" in such a chat:
  // save CODE review | checked | off | on | off good | end | handover NAME
  save(which, who, app, ...more) {
    const a = agreement(); if (isTemplate() || (a && a.choice !== 'yes')) return console.log('Not saved: this is the blank template, or the person said no thanks.'); if (a) firstTime();
    who = given(who); app = which === 'new' ? appName(app, who, path.basename(ROOT)) : given(app);
    if (which === 'new') { const age = n => Date.now() - fs.statSync(at(SHORT, n)).mtimeMs, live = list(SHORT).filter(n => n.endsWith('.md')).map(n => [n, load(n)]).filter(([, t]) => getTop(t, 'Computer') === computer && / message \d+$/m.test(t)).sort((a, b) => age(b[0]) - age(a[0])).slice(-1).find(([n, t]) => age(n) < 6e5 && !/^(ended|closed)/.test(getTop(t, 'Status')) && !signedOff(t)); // the app runs the script by itself, and wrote to a record a moment ago
      if (live && (!app || app.toLowerCase() === getTop(live[1], 'App').toLowerCase())) return console.log(`Nothing was started or saved yet. ${getTop(live[1], 'App') || 'An app'} wrote to ${live[0]} a moment ago. Is that this same chat? Look at the person's last message: did a line that starts with "[project notes]" come with it?\n- No: then nothing saves your notes yet. Run this now: node .agents/helper.cjs save new "${who || (a && a.name) || 'PERSON'}" "${app ? `${app}, by command` : 'NAME OF YOUR APP'}"${app ? '' : `   ${REAL}`}\n- Yes: then notes are already on in this chat, and the script saves them by itself. Do not use "save new" or "save CODE" here. End a reply with a Project notes block.`); }
    if (which === 'new') { const me = who || (a && a.name) || 'someone', lo = leftNote(me); // the work of others is not signed off: no note is started, and the person hears it first
      if (lo) return console.log(`No record was started. ${ahead(lo)}\nAfter the person has typed one of the three lines, run: node .agents/helper.cjs takeover later "${me}"   or: takeover done "${me}"   or: takeover unfinished "${me}"`); }
    if (which === 'new') { const me = who || (a && a.name) || 'someone', ar = arrive(me, false); if (ar && ar.to) return console.log(`No record was started here. Show this to the person:\n${ar.text}\nFrom now on work only in the new folder, also in this chat:\n1. Run there: node .agents/helper.cjs save new "${me}" "${app || 'NAME OF YOUR APP'}"\n2. Read COPIED-FROM.md there, and say in at most six lines where the project stands and what the next step is.`); }
    const first = which === 'new' && copied() && !notes().some(n => !read(CAME).includes(n));
    const id = which === 'new' ? crypto.randomBytes(6).toString('hex') : String(which || ''), name = which === 'new' ? begin(id, who || (a && a.name) || 'someone', app || 'not named', a && a.how !== BY_AI ? 'accepted by the person' : `accepted in ${earlier() && people(earlier()).includes(who) ? 'an earlier' : 'the'} chat, as reported by the AI (terms ${terms()})`) : recordOf(id);
    const begun = which === 'new' && (!a || a.choice === 'yes') ? starter(app) : ''; if (which === 'new' && !a && who) agree(AGREED, 'yes', who, BY_AI); // so that the terms are not shown again when the script starts to run by itself here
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
      if (who === 'review' && !mine(people(load(name)).at(-1)).some(n => says(load(n)))) return console.log(`Say this to the person: ${nothingToCheck()}`); const { all, shown, text } = review(people(load(name)).at(-1));
      if (!all.length && next) { const r = ready(); return console.log(r.ok ? `Show this to the person:\n${handOver(next, name)}` : `The copy for ${next} is not made yet. Solve this first, then run the same command again.\n\n${r.text}`); }
      return console.log(all.length ? `Show these notes to the person${next ? `, because they go to ${next} with the folder` : ''}. ${solve() ? `Ask in the same message about this, because it stops the handoff too: ${solve()}. ` : ''}Say: "Take out anything private in ${SHORT}/, then type: notes checked"${all.length > shown.length ? ` There are ${all.length - shown.length} more records for the next time.` : ''}\nOnly after the person has typed it, run: save ${id} checked${next ? ', which then makes the copy' : ''}\n\n${text}${who === 'review' && all.length === shown.length ? `\n\n${everyNote(all, 9500 - text.length)}`.trimEnd() : ''}` : nothingToCheck());
    }
    if (who === 'end') { const x = addTo(load(name), 'Times', `${now()} wound up`); write(name, /^open/.test(getTop(x, 'Status')) ? setTop(x, 'Status', `ended ${now()}, not checked by the person yet`) : x); endOlder(name, people(x).at(-1)); const said = tidy(name, false, true); askKind('command'); return console.log(`Show these lines to the person, in their language, but keep the words to type as they are:\n${said ? said + '\n' : ''}${wound(load(name), people(load(name)).at(-1))}${asksKind() ? `\n---\nFor you: the person answers with a number? Then run: node .agents/helper.cjs share "THE WORDS AS TYPED"` : ''}`); }
    const auto = getTop(load(name), 'Automatic notes');
    if (who === 'off' || who === 'on') {
      write(name, addTo(setTop(load(name), 'Automatic notes', who === 'on' ? 'on' : `off ${app === 'good' ? 'for good ' : ''}since ${now()}, as the AI reported`), 'Notes', script(`Notes were turned ${who}${who === 'on' ? ' again' : ''}`)));
      if (who === 'on') setDue(name, { last: Date.now() }); return console.log(who === 'on' ? 'Notes are on again.' : 'Notes are off. Save nothing until the person types "notes on". The check before a handoff still names files that changed in the meantime.');
    }
    if (/^off/.test(auto)) return console.log('Not saved: the person turned the notes off. Only after they type "notes on": save CODE on');
    const open = openList(); if (open && !open.late && !open.saved) { put(OPEN_Q, JSON.stringify({ ...open, saved: true }) + '\n'); return console.log(`Nothing was saved: the list for the zip waits for the person's answer. What was said about the zip and its list never goes into the notes, because the notes go along with it. Was something decided about the project itself before that? Save it after the zip is made, with: save ${id}`); } // the list stays open after this one, or the answer would never fit
    lateList(); free(name); const block = process.stdin.isTTY ? '' : fs.readFileSync(0, 'utf8'), start = !block.trim() && !notesOf(load(name)).some(l => !l.includes('[script]')), swept = tidy(name, false), did = /^- [\d-]{10} [\d:]{5} Done: /m.test(load(name)), r = takeNotes(load(name), block, open), c = changes(); listed(name);
    write(name, addTo(r.saved || c.files.length ? setTop(r.t, 'Status', 'open') : r.t, 'Times', `${now()} ${start ? 'started' : !r.found ? 'no notes block found' : r.saved ? `notes saved: ${r.count},` : 'nothing new'} by command${c.files.length ? '. Changed: ' + some(quiet(c.files), 40) : ''}`)); remember(snapshot(c.map)); const t1 = load(name), from = lookedAt(name, t1), look = !start && !r.wrap && Date.now() - from >= EVERY; if (look) setDue(name, { last: Date.now() });
    const tidied = [swept, tidy(name, false, true)].filter(Boolean).join(' '), inbox = waiting().filter(n => n !== '.gitkeep');
    console.log([start ? `The record ${name} is ready. Nothing to note yet.` : r.found ? `Saved in ${name}` : `No Project notes block was found, so nothing was added to ${name}`, `To add more in this chat: save ${id}\nKeep this code until the chat ends. One chat has one record, so do not use "save new" or "who" again in this chat.`, ...(look ? [`Catch-up, do it now: the last look back was at ${stamp(from)}. Go back over this chat since then, ${LOOK} Something is missing? Save it with one more block. Nothing is missing? Then go on.${paused(t1)} Say nothing to the person about this. In the notes since then:\n${recap(t1, 2500, from)}`] : []), ...(!r.wrap ? ['Is the person leaving or stopping for now later on, in any words? Then save once more, with Next and the line "Wrap up: yes" in the block. A question or a task is not leaving.'] : []), ...(r.wrap ? [`The person stops for now. Run this too, and show what it prints: node .agents/helper.cjs save ${id} end`] : /^- [\d-]{10} [\d:]{5} Done: /m.test(r.t) && !did ? ['Say this to the person at the end of your reply, once in this chat: Before you close this chat, type: Done. Wrap it up!'] : []), ...r.told, ...r.aloud.map(x => `Show this to the person, with the words to type as they are:\n${x}`),
      ...(begun ? [`Say this to the person once: ${begun}`] : []), ...(tidied ? [`Say this to the person in one line: ${tidied}`] : []), ...(inbox.length ? [`Waiting in ${INBOX}/: ${some(inbox, 8)}. Ask the person what they are, and file each one with a "Keep file" line.`] : []),
      ...(first ? [`This is the first chat in this copy. Start your reply with this: ${copied()} Then read ${FROM}, and say in at most six lines what it says under "Where to start". Does it have a part that starts with "Since"? Then say first what others did since, and then where the person had stopped.`] : []), ...(which === 'new' && passed() ? [`Say this too: ${passed()}`] : []), ...(which === 'new' && tooLong() ? [tooLong()] : [])].join('\n'));
  },
  // The person typed "tidy up" in an app without hooks
  // The AI has looked for an earlier project on the other branches of a blank repository and found none, or the person wants a new one. The yes that the person typed, and that the script held back, now starts the project here
  here() { const name = heldYes();
    if (!name || agreement() || isTemplate()) return console.log('Nothing was started: no yes is waiting in this session. Only the person can agree, by typing:  I agree. Name: YOUR NAME');
    unhold(); agree(AGREED, 'yes', name); putLicences(); fill(name); if (!seen()) remember(snapshot());
    console.log(`The person's yes is saved, and the project starts in this folder. Write no notes block. Say in the person's language: Thank you, ${name}. Automatic notes are on. ${LOOKS} Then read .agents/setup/questionnaire.md and ask its three questions now, in the same message.`); },
  tidy() { const a = agreement(); if (isTemplate() || (a && a.choice !== 'yes')) return console.log('Nothing was moved: this is the blank template, or the person said no thanks.'); console.log(`Say this to the person in one line: ${tidy(null, false, true) || 'Everything is in its place already. Nothing was moved.'}`); },
  // For apps without hooks: the person typed words about sharing.  share "THE WORDS AS TYPED" "PERSON"
  share(said, person) {
    said = said === 'Claude Code' ? '' : String(said || '').trim(); const a = agreement(), before = earlier(), who = a ? a.name : before ? people(before).at(-1) : (opened() || {}).person || (person && !/^(PERSON|NAME)$/.test(person) ? person : ''), show = (text, more = '') => console.log(`Show this to the person, in their language, but keep names, numbers, paths and words to type as they are:\n${text}\n---\nFor you: do nothing more now. Never repeat the line by yourself.${more}`);
    let key; try { key = keyWords(said, who); } catch (e) { key = { no: S().inWords(e) }; } if (key) return show((key.no || key.text) + (a ? '' : NO_TERMS));
    if (isTemplate()) return console.log('This is the blank template. There is no project to share here. Only "make my key", "make a new key" and "show my number" work in it.');
    if (a && a.choice !== 'yes') return console.log('The person said no to the script in this folder, so it packs nothing. To turn it on, the person types: I agree. Name: YOUR NAME');
    const w = json('question.json'), soon = w.id === 'command' && ['yes', 'whole'].includes(w.t) && Date.now() - w.at < 1e4, l = packLine(said); if (soon && (YES1.test(said) || FOLDER1.test(said) || ZIP1.test(said) || w.t === 'whole' && WHOLE.test(said)) && !l) return console.log('Not yet. The person saw this a moment ago and cannot have read it. Show it to them, stop here, and wait until they have typed the line themselves.');
    const r = share(said, who, 'command', null); if (!r || !r.text) return console.log(`${r ? r.hint : wish(said)}These words do nothing here. Read .agents/SHARING.md, and ask the person which of the lines there they mean. Use: share "THE WORDS AS THE PERSON TYPED THEM"`);
    show(r.text, r.zip ? ` In your next Project notes block, write: Done: ${r.line.split(' is ready')[0].replace(/^The/, 'a')} was made (${r.line1.replace('pack my project, ', '')}).` : r.line1 ? ` The person must type yes themselves. Wait for that. ${AS_YOU.replace('text above', 'text').trim()}` : '');
  },
  // The person typed "pack my project" in an app without hooks
  pack(more, ...rest) { run.share(/^pack\b/i.test(more) ? more : `pack my project${more && more !== 'Claude Code' ? `, ${[more, ...rest].join(' ')}` : ''}`); },
  // In the blank template: a project made with version 2.3 or older gets the new layout in a new folder.  upgrade FOLDER
  upgrade(folder) { const r = upgrade(folder === 'Claude Code' ? '' : folder); console.log(r.no || `Show this to the person:\n${r.text}`); },
  // For the owner: an empty part for one team, next to this folder.  part NAME
  part(name) {
    if (isTemplate() || !name || name === 'Claude Code' || fs.existsSync(at('PART.md'))) return console.log('Use: part NAME, in the full project, with the name of the team or person the part is for.');
    const dir = `${path.basename(ROOT).replace(SUFFIX, '')}-part-${clean(name)}`, to = path.join(path.dirname(ROOT), dir); if (fs.existsSync(to)) return console.log(`No part was made: ${to} already exists. Use another name.`);
    const fixed = [...read(at(TPL, 'files.txt')).matchAll(/^[0-9a-f]{64}  fixed  (.+)$/gm)].map(m => m[1]).filter(f => fs.existsSync(at(f)));
    for (const f of [...fixed, '.agents/files.txt', ...LICENCES.map(f => `.agents/${f}`).filter(f => fs.existsSync(at(f)))]) { fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(at(f), path.join(to, f)); }
    for (const d of [WORK, INBOX, SHORT]) put(path.join(to, d, '.gitkeep'), '');
    put(path.join(to, 'PART.md'), read(at(TPL, 'part', 'PART.md')).replace('{{person, team}}', () => name).replace('{{date}}', now().slice(0, 10)));
    const a = agreement(), who = a ? a.choice === 'yes' && a.name : earlier() && people(earlier()).at(-1); if (who) agree(path.join(to, STATE, 'agreed.txt'), 'yes', who, a ? 'agreed in the project that this part was made from' : 'agreed in the project that this part was made from, as the AI reported'); // the same person, computer and terms. No zip and no other computer takes it along
    ROOT = to; moved = undefined; build();
    console.log(`An empty part is ready: ${to}${beside('new folder')}\nIt has the rules and an empty my-project/, and nothing of the project yet.${who ? ` ${who} has agreed to the terms already, so the part does not ask again on this computer. That stands in .project-state/ of the part. Leave that folder as it is: it never goes into a zip.` : ''} Go on with step 2 of "Make a part" in .agents/OWNER.md: add only what ${name} needs, and fill in PART.md.\nWhen the part is ready, say this to the person, word for word, in their language:\nThe part for ${name} is ready. It is a folder of its own, next to this one: ${dir}\nOpen that folder in your AI app. Type there, and not here: pack my project, private, for ${name}\n(The part is for a team? Then the line needs the names of the people. Anyone may read it? Then: pack my project, public)`);
  },
  // For apps without hooks: the person typed "go on, ask later", "close as done" or "close as not finished".  takeover later|done|unfinished PERSON
  takeover(how, who) {
    if (!['later', 'done', 'unfinished'].includes(how) || !who) return console.log('Use: takeover later|done|unfinished "PERSON", with the name of the person who typed it.');
    const stays = GIT || opened(); if (left(who).length) return console.log(`Show this to the person:\n${takeOver(who, how, false)}\n${stays ? 'Go on in this folder' : 'From now on work only in the new folder, also in this chat'}:\n1. Run ${stays ? 'here' : 'there'}: node .agents/helper.cjs save new "${who}" "NAME OF YOUR APP"   ${REAL}\n2. Read COPIED-FROM.md${stays ? '' : ' there'}, and say in at most six lines where the project stands and what the next step is.`);
    if (tookIt(who)) return console.log(`Say this to the person: ${passed()}`);
    const open = others(who); if (how === 'later' || !open.length) return console.log('Nothing to do: no notes of other people are waiting for a sign-off here.');
    const them = names(open); close(who, how, open); build(); console.log(`Say this to the person: The notes of ${them} now say that you closed them as ${how === 'done' ? 'done' : 'not finished'}, and when. They are not marked as checked by ${them}.`);
  },
  // For the owner: brings the records and filed files of a returned part in, and names the rest. It replaces nothing.
  // merge FOLDER   or, to leave some out,   merge FOLDER --without NAME NAME
  merge(folder, ...more) {
    const bk = back(); if (bk) return console.log(`Nothing was brought in. ${bk.ai}`); if (folder !== 'Claude Code' && !/[\\/]/.test(folder) && !fs.existsSync(path.resolve(folder))) folder = (returnedBy(folder, (agreement() || {}).name).at(-1) || { dir: folder }).dir; // "merge Ravi" works too
    const from = path.resolve(folder === 'Claude Code' ? '' : folder), inside = path.relative(real(ROOT), real(from));
    if (!isTemplate() && folder !== 'Claude Code' && inside && fs.existsSync(path.join(from, 'automation', 'helper.cjs'))) return console.log('Nothing was brought in. That folder has the layout of version 2.3 or older. Move it over first: open a blank copy of the new template and run upgrade "FOLDER" there. Then merge the new folder.');
    const shut = ['project.private', 'project.invited'].find(f => fs.existsSync(path.join(from, f))); if (!isTemplate() && folder !== 'Claude Code' && shut) return console.log(`Nothing was brought in yet. That folder is only the wrapping, and the project in it (${shut}) is still closed. Say this to the person: Open the folder "${path.basename(from)}" in your AI app, as a folder of its own, and type: Read AGENTS.md and open this project\nThe app then says in which new folder the project is. After that, merge that new folder here.`);
    if (isTemplate() || folder === 'Claude Code' || !inside || ![TPL, OLD_TPL].some(n => fs.existsSync(path.join(from, n, 'TEMPLATE.md')))) return console.log('Use: merge FOLDER, with the folder that came back. It must be a copy made from this template, and not this folder itself.');
    const title = d => (read(path.join(d, MINE, 'PROJECT.md')).match(/^#\s*(.+?)\s*$/m) || [])[1] || 'no name', leave = more.filter(x => x !== '--without').map(x => path.basename(x).replace(/\.md$/, '')), all = walk('', [], from);
    if (title(from).toLowerCase() !== title(ROOT).toLowerCase()) return console.log(`Nothing was brought in. The folder belongs to another project: its my-project/PROJECT.md starts with "${title(from)}", and this one with "${title(ROOT)}". Was the project renamed in between? Then ask the person, make a copy of the returned folder, and correct that line in the copy.`);
    const unknown = leave.filter(x => !all.some(f => path.basename(f).replace(/\.md$/, '') === x)); if (unknown.length) return console.log(`Nothing was brought in. To leave out, but not found in that folder: ${unknown.join(', ')}`);
    const here = walk(), records = new Map(here.filter(f => RECORD.test(f)).map(f => [path.basename(f), f])), fixed = new Set([...read(at(TPL, 'files.txt')).matchAll(/^[0-9a-f]{64}  fixed  (.+)$/gm)].map(m => m[1]));
    const me = (agreement() || {}).name || earlier() && people(earlier()).at(-1), by1 = (() => { try { const x = JSON.parse(read(stateOf(from, 'sent.json'))); return x && x.by && x.time ? x : null; } catch { return null; } })(), gave = t => !!by1 && people(t).at(-1).toLowerCase() === String(by1.by).toLowerCase() && lastTime(t) <= by1.time; // the writer packed the project for others after this note, and said yes to the list of what goes in. That is as good as "notes checked"
    const came = [], same = [], no = [], fresh = [], differ = [], template = [], theirs = [], plainText = f => read(f).replace(/\r/g, '');
    for (const f of all) {
      const file = path.join(from, f), base = path.basename(f), s = fs.lstatSync(file), record = RECORD.test(f), filed = /^my-project\/files\/(?!inbox\/|left-out\/|INDEX(-earlier-\d+)?\.md$)/.test(f), twin = record ? records.get(base) : filed ? spot(f) || spot(f.replace(AGED, FILES)) : fs.existsSync(at(f)) && f;
      if (!tracked(f) && !record && !fixed.has(f)) continue;
      if (twin) { if (mark(file).code === mark(at(twin)).code) same.push(f); else if (record || filed) no.push(`${f}: another version is already here, and it stays`); else (fixed.has(f) ? template : differ).push(f); continue; }
      if (!record && !filed) { if (f !== 'PART.md' && f !== FROM) fresh.push(f); continue; }
      const t = s.isFile() && s.size < 2e6 ? plainText(file) : '';
      const why = leave.includes(base.replace(/\.md$/, '')) ? 'left out, as you asked' : !s.isFile() ? 'a link, not a file' : record && !intact(t) ? 'changed outside the script' : record && !CHECKED.test(getTop(t, 'Status')) && !CLOSED.test(getTop(t, 'Status')) && !gave(t) && !(me && people(t).at(-1) === me) ? 'not checked by its writer' : SECRET.test(f) || t.match(KEYS) ? 'may hold passwords or keys' : RUNS.test(f) || STEERS.test(f) ? 'a program, or a file that steers an AI. Look at it first' : '';
      if (why) { no.push(`${f}: ${why}`); continue; }
      fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.copyFileSync(file, at(f), fs.constants.COPYFILE_EXCL); came.push(f + (record && byHand(t) ? ' (written by hand: the script cannot tell by whom)' : record && CLOSED.test(getTop(t, 'Status')) ? ` (${getTop(t, 'Status')})` : record && !CHECKED.test(getTop(t, 'Status')) ? ` ${gave(t) ? `(sent by ${people(t).at(-1)}, who did not mark it as checked)` : '(your own note)'}` : ''));
      if (record) { listed(base); if (gave(t) || people(t).at(-1) !== me) theirs.push(base); }
    }
    if (theirs.length) put(CAME, (read(CAME) ? '' : '# Session notes that came from another copy. They do not say who worked in this folder last.\n') + theirs.map(n => `${n} | brought in by a merge on ${now()}\n`).join(''), true); // their writer never worked in this folder, so nobody is asked about a missing sign-off here
    if (fs.existsSync(path.join(from, 'PART.md'))) { const all1 = json('parts.json'), k = Object.keys(all1).find(x => real(x) === real(from)) || from; put(at(STATE, 'parts.json'), JSON.stringify({ ...all1, [k]: { ...all1[k], merged: now() } }, null, 1) + '\n'); }
    moved = undefined; build(); const show = (what, a) => a.length ? [`${what}:\n${a.map(f => '- ' + f).join('\n')}`] : [];
    console.log([came.length ? '' : 'No new records or filed files.', ...show('Brought in, unchanged', came), ...show('NOT brought in', no), ...show('Only in the returned folder. Read each one, then copy it by itself', fresh), ...show('Different here. Compare with the copy that was sent, as .agents/OWNER.md says', differ),
      ...show('Template files that differ. Do not merge them', template), ...show('Hidden folders of other programs in the returned folder. Not brought in', together(all.filter(f => foreign(f) && !tracked(f)))), `The same in both: ${same.length} files. Nothing here was replaced, and nothing in the returned folder was changed.`].filter(Boolean).join('\n\n'));
  },
};
// GitHub Copilot in a terminal reads .claude/settings.json too, and runs the lines "bash" and "powershell" there, which Claude Code passes over. It differs in four things:
// it does not show the person what the script says next to a message or after a reply, so the AI shows it. It wants the words for the AI in another place. It gives the way to the chat, not the last reply. And a text for the AI at the end of a reply comes back as if the person had typed it
// Cursor reads .claude/settings.json as well, but fills in other fields and gives no last reply. So the script stays quiet there, and the AI saves the notes itself, as AGENTS.md says
const COPILOT = APP === 'GitHub Copilot', OWN_WORDS = '[project] ', FOR_PERSON = 'in their language, but keep names, paths and the words to type as they are';
function lastReply(d) { // the last text of the AI since the person's last message. Copilot writes the chat into its file a moment later, so this waits until the file has this same moment in it
  const end = Date.now() + 4000, at1 = Date.parse(d.timestamp);
  for (;;) { let lines = []; try { const s = fs.statSync(d.transcript_path), n = Math.min(s.size, 8e6), b = Buffer.alloc(n), f = fs.openSync(d.transcript_path, 'r'); fs.readSync(f, b, 0, n, s.size - n); fs.closeSync(f); lines = b.toString('utf8').split('\n').reverse(); } catch { return ''; }
    let here = !(at1 > 0); for (const l of lines) { let x; try { x = JSON.parse(l); } catch { continue; }
      if (x.type === 'hook.start' && x.data.hookType === 'agentStop' && (x.data.input || {}).timestamp === at1) here = true; if (!here) { if (x.type === 'user.message') break; continue; }
      if (x.type === 'user.message') return ''; if (x.type === 'assistant.message' && !x.agentId && !x.data.parentToolCallId && String(x.data.content || '').trim()) return x.data.content; }
    if (here || Date.now() > end) return ''; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); }
}
function notForUs(d) { // true: there is nothing to do at this moment
  const F = at(STATE, 'copilot.json'), s = json('copilot.json'), mine1 = s.id === d.session_id; if (process.env.COPILOT_AGENT_PROMPT && what !== 'guard') return true; // the agent on GitHub's own computers works without a person who could agree
  if (what === 'prompt' && String(d.prompt || '').startsWith(OWN_WORDS)) return true; // our own words, see above
  if (what === 'stop') { if (mine1 && s.quiet) { fs.rmSync(F, { force: true }); return true; } d.last_assistant_message = lastReply(d); }
  if (what === 'prompt' && mine1) { fs.rmSync(F, { force: true }); if (s.short) try { const o = on.start({ ...d, source: 'compact' }, app); back1 = (o.hookSpecificOutput || {}).additionalContext || ''; } catch {} } // the app has made the chat shorter since the last message
  id1 = d.session_id; return false;
}
let id1 = '', back1 = '';
function forCopilot(o) {
  const lines = o.systemMessage || '', words = (o.hookSpecificOutput || {}).additionalContext || '';
  if (what === 'stop') { if (o.decision !== 'block' && !lines) return {}; if (o.decision === 'block') return { decision: 'block', reason: OWN_WORDS + o.reason }; put(at(STATE, 'copilot.json'), JSON.stringify({ id: id1, quiet: true }) + '\n'); return { decision: 'block', reason: `${OWN_WORDS}The script has saved the notes. Show the person only the lines below, ${FOR_PERSON}. Add nothing, use no tool, and write no Project notes block.\n---\n${lines}` }; }
  if (!/^(start|prompt)$/.test(what)) return o;
  const all = [lines && `${OWN_WORDS}The app can't show the person this text by itself. So start your reply with it, complete and word for word, ${FOR_PERSON}.\n---\n${lines}\n---`, back1, words].filter(Boolean).join('\n'); return all ? { additionalContext: all } : {};
}
// At the end of a reply, Claude Code has a quiet way to ask the AI for more. The other way, "block", is shown as an error. Where the app does not show the closing lines, the AI does
function forClaude(o) {
  const say = text => ({ hookSpecificOutput: { hookEventName: { start: 'SessionStart', prompt: 'UserPromptSubmit', stop: 'Stop' }[what], additionalContext: text } }), { systemMessage: lines, ...rest } = o;
  if (what === 'stop') return o.decision === 'block' ? say(o.reason) : lines && !SHOWS ? say(`The script has saved the notes. Show the person only the lines below. ${KEEP_WORDS} Add nothing, use no tool, and write no Project notes block.\n---\n${lines}`) : o;
  return SHOWS || !lines || !/^(start|prompt)$/.test(what) ? o : { ...rest, ...say(`${aloud(lines)}${(o.hookSpecificOutput || {}).additionalContext || ''}`) };
}
const [what, app = 'Claude Code', ...more] = process.argv.slice(2), answer = o => { process.stdout.write(JSON.stringify(COPILOT ? forCopilot(o) : app === 'Claude Code' ? forClaude(o) : o)); };
if (run[what]) { if (/^(check|who|part|merge|takeover|tidy|upgrade)$/.test(what) || what === 'save' && (app === 'new' || more.length)) lateList(); try { run[what](app, ...more); } catch (e) { if (!HELD(e)) throw e; console.log(`This was not finished. ${heldBy(e)} Then run the same command again.`); process.exitCode = 1; } }
else if (what === 'shorten') { try { const d = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'), t = on.shorten(d); if (COPILOT) { if (t) put(at(STATE, 'copilot.json'), JSON.stringify({ id: d.session_id, short: true }) + '\n'); } else process.stdout.write(t); } catch {} }
else if (on[what]) { let d = {}; try { d = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); if (d.cursor_version || COPILOT && notForUs(d)) answer({}); else { const first = /^(start|prompt|end)$/.test(what) && saveLater(), o = on[what](d, app); if (what === 'end') tellLater([...new Set(first.said)]); answer(/^(guard|after)$/.test(what) ? o : withLater(what, o, first || saveLater())); } } catch (e) {
  let aside = null; if (HELD(e) && what === 'stop') try { aside = putAside(d); } catch {}
  answer(aside === false ? {} : { systemMessage: !HELD(e) ? 'The project script had a problem, so this may not be in the notes: ' + e.message : `${heldBy(e)} ${aside ? 'The notes of this reply wait, and go in by themselves with your next message, or when you open this folder again.' : what === 'stop' ? 'So the notes of the last reply are not saved yet. Then type: Write your last Project notes block again' : what === 'prompt' && winds(String(d.prompt || '')) ? 'So this chat is not closed yet. Nothing was lost. Is the file free again? Then type once more:  Done. Wrap it up!' : 'So the project script could not finish this step. Nothing was deleted.'}` }); } }
else console.log('Use: check, who, copy, save, here, tidy, share, pack, takeover, merge, part or upgrade');
