// Portable AI-native Project Folder, version 2.6. Copyright (c) 2026 Tushar Kant Naik, https://tusharkantnaik.com. MIT licence, see LICENSE.md.
// The apps and the AI call this small file. It only checks that Node is new enough, and then runs script.cjs, which is next to it and does the work.
// It is written in old-style JavaScript on purpose, so that an old Node can still read it and say what is wrong in plain words.
var NEED = 18, have = parseInt(process.versions.node, 10), what = process.argv[2] || '';
if (have >= NEED) require('./script.cjs');
else {
  var said = 'This project folder needs Node ' + NEED + ' or newer for its automatic notes and tidying. This computer has Node ' + process.versions.node + '. Nothing is broken and nothing is lost. Install the version marked LTS from nodejs.org, then quit and reopen your AI app.';
  var forAI = said + ' Until then, keep the notes yourself: follow "When the app does not run the script by itself" in .agents/HOW-TO.md, the third way. Tell the person this once, in one or two lines.';
  if (what === 'start') console.log(JSON.stringify({ systemMessage: said }));
  else if (what === 'prompt') console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: forAI } }));
  else if (what === 'shorten') console.log('');
  else if (what === 'guard' || what === 'after' || what === 'stop' || what === 'end') console.log('{}'); // these moments stop nothing and say nothing
  else console.log(forAI);
}
