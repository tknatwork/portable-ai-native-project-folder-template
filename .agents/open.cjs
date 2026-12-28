// AI-native Project Folder, sharing. Copyright (c) 2026 Tushar Kant Naik, https://tusharkantnaik.com. MIT licence.
// This small file only checks that Node is new enough, and then runs share.cjs, which is next to it and does the work.
// It is written in old-style JavaScript on purpose, so that an old Node can still read it and say what is wrong in plain words.
var NEED = 18, have = parseInt(process.versions.node, 10);
if (have >= NEED) process.exitCode = require('./share.cjs').cli(process.argv.slice(2));
else {
  console.log('This needs Node ' + NEED + ' or newer, and Node 24.7 or newer for a Private zip. This computer has Node ' + process.versions.node + '. Nothing is broken and nothing is lost. Install the current Node from nodejs.org, then quit and reopen your AI app, and try again.');
  process.exitCode = 1;
}
