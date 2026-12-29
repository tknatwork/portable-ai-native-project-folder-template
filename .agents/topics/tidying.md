# The folder tidies itself
The script does this when a chat starts, between messages and at the wrap-up. It moves things, and it never deletes.
- Many notes: when my-project/history/sessions/ holds more than 12 notes, or they get long, the older ones move to history/older/. Their points stay on the piece pages.
- Loose files: a file or folder that was saved outside the places named in my-project/README.md moves to my-project/files/inbox/. Ask the person what it is, then file it with a "Keep file" line.
- Old versions: when a file has more than two filed versions, the older ones move to my-project/files/older-versions/. INDEX.md says which one is the latest.
- Long pages: a page that the script builds keeps its newest part and names the page with the rest, like INDEX-earlier-1.md.
The first time something is moved, say it in one line, and that nothing was deleted.
The person types "tidy up", and no "[project notes]" came with it? Run `node .agents/helper.cjs tidy`, and say what it prints.
